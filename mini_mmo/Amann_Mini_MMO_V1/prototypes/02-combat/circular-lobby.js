'use strict';
const { randomUUID, randomBytes, scryptSync, timingSafeEqual } = require('node:crypto');
// Local-testing login: username + password. Passwords are stored as a salted scrypt hash, never as text.
// Not a production account system: no email, no reset, no TLS (the server is localhost only).
function hashPassword(pw){const salt=randomBytes(16);return salt.toString('hex')+':'+scryptSync(pw,salt,32).toString('hex');}
function checkPassword(pw,stored){if(typeof stored!=='string'||!stored.includes(':'))return false;const [s,h]=stored.split(':');try{const a=scryptSync(pw,Buffer.from(s,'hex'),32),b=Buffer.from(h,'hex');return a.length===b.length&&timingSafeEqual(a,b);}catch{return false;}}
const fs = require('node:fs');
const path = require('node:path');

function createCircularLobby(bus, capacity, options={}) {
  let deployment=options.deployment?{version:1,rooksPerPilot:3,unload:'sequential'}:null;
  const members = new Map();
  const needPassword=options.passwords===true;
  const failures=new Map(); // lower-case name -> {count, until}
  const sameName=(a,b)=>String(a).toLowerCase()===String(b).toLowerCase();
  let phase = 'open';
  let roster = [];
  const store=options.storePath?require('./circular/lobby-store').createLobbyStore(options.storePath):null;
  const tokenKey=key=>store?store.key(key):key;
  const saved=store?.read();
  if(store&&!saved&&options.hasWorld?.())throw Error('Persistent world exists without its roster; restore roster instead of admitting new pilots.');
  if(saved){phase=saved.phase;roster=saved.roster;deployment=saved.deployment;for(const [key,m]of saved.members){if(m.seat<0||m.seat>=capacity)throw Error('Invalid persisted seat');members.set(key,{...m,seen:Date.now(),connected:false});}}
  function persist(){if(store&&phase!=='open')store.write({version:1,phase,roster,deployment,members:[...members].map(([key,{seat,name,ready,pw}])=>[key,{seat,name,ready,...(pw?{pw}:{})}])});}
  let lastRestartAt=0;
  function requestStart(){lastRestartAt=Date.now();bus.publish('ctl',{type:'restart',mode:'circular',dropSeats:roster,...(deployment?{deployment}: {})});}
  // Core NATS does not retain restart messages. Reannounce only if the conductor
  // explicitly reports no circular world, after every initial pilot connects.
  if(store&&typeof bus.subscribe==='function')bus.subscribe('sim.settings',s=>{
    if(!['boarding','active'].includes(phase)||!s)return;
    if(s.mode==='circular'&&Array.isArray(s.dropSeats)){
      if(JSON.stringify([...s.dropSeats].sort((a,b)=>a-b))!==JSON.stringify(roster)){console.error('Persistent roster does not match world; refusing admissions');phase='mismatch';return;}
      if(phase==='boarding'){phase='active';persist();}
    }else if(s.mode==='skirmish'&&[...members.values()].every(p=>p.connected)){if(Date.now()-lastRestartAt>=2000)requestStart();}
  });
  function prune() {
    if (phase === 'open') {
      for (const [key, member] of members) if (Date.now() - member.seen > 45000) members.delete(key);
    }
  }
  function view(member) {
    return {phase, capacity, deployment,persistent:!!store,passwords:needPassword, mining:!!deployment&&options.mining===true, me: member?.seat, players: [...members.values()].map(({seat,name,ready}) => ({seat,name,ready}))};
  }
  function seatFor(team, current) {
    const used = new Set([...members.values()].filter(m => m !== current).map(m => m.seat));
    for (let seat = team; seat < capacity; seat += 2) if (!used.has(seat)) return seat;
    throw Error('That team is full.');
  }
  function action(op, key, data = {}) {
    prune();
    key=tokenKey(key);
    const m = members.get(key);
    if (m) m.seen = Date.now();
    if (op === 'state') return view(m);
    if (op === 'login') {
      const name=String(data.name||'').trim().slice(0,24),password=String(data.password||'');
      const lower=name.toLowerCase(),f=failures.get(lower)||{count:0,until:0};
      if(Date.now()<f.until)throw Error('Too many wrong passwords. Wait 30 seconds.');
      const member=[...members.values()].find(x=>sameName(x.name,name));
      if(!member||!checkPassword(password,member.pw)){f.count+=1;if(f.count>=5){f.count=0;f.until=Date.now()+30000;}failures.set(lower,f);throw Error('Wrong username or password.');}
      failures.delete(lower);
      for(const [k,v] of [...members])if(v===member)members.delete(k);
      const token=randomUUID();member.seen=Date.now();members.set(tokenKey(token),member);persist();
      return {...view(member),token};
    }
    if (phase !== 'open') throw Error('This drop is closed.');
    if (op === 'join') {
      if (m) return view(m);
      const name = String(data.name || '').trim().slice(0,24);
      if (!name) throw Error('Enter a pilot name.');
      const password=String(data.password||'');
      if(needPassword&&password.length<4)throw Error('Enter a password of at least 4 characters.');
      if(needPassword&&[...members.values()].some(x=>sameName(x.name,name)))throw Error('That username is taken. Use Log in.');
      const seat = seatFor(data.team === 1 ? 1 : 0);
      const token = randomUUID();
      const player = {name,seat,ready:false,seen:Date.now(),...(password?{pw:hashPassword(password)}:{})};
      members.set(tokenKey(token),player);
      return {...view(player),token};
    }
    if (!m) throw Error('Join the lobby first.');
    if (op === 'leave') members.delete(key);
    else if (op === 'team') { m.seat = seatFor(data.team === 1 ? 1 : 0,m); m.ready = false; }
    else if(op==='unload'){
      if(!deployment||!['sequential','timed'].includes(data.unload))throw Error('Invalid unloading schedule.');
      deployment={...deployment,unload:data.unload};
      for(const player of members.values())player.ready=false;
    }
    else if (op === 'ready') {
      m.ready = data.ready === true;
      if ([...members.values()].every(p => p.ready)) {
        roster = [...members.values()].map(p => p.seat).sort((a,b) => a-b);
        phase = 'boarding';persist();
      }
    } else throw Error('Unknown lobby action.');
    return view(members.get(key));
  }
  function attach(key) {
    key=tokenKey(key);
    const m = members.get(key);
    if (!m || !['boarding','active'].includes(phase) || m.connected) return -1;
    m.connected = true;
    if (phase === 'boarding' && [...members.values()].every(p => p.connected)) {
      phase = 'active';persist();requestStart();
    }
    return m.seat;
  }
  async function http(req,res,url) {
    try {
      if (url.pathname === '/' && req.method === 'GET') {
        res.setHeader('Content-Type','text/html; charset=utf-8');
        return res.end(fs.readFileSync(path.join(__dirname,'circular-lobby.html')));
      }
      const op = url.pathname.slice('/drop/'.length);
      if (req.method !== (op === 'state' ? 'GET' : 'POST')) throw Error('Invalid request.');
      let body = '';
      for await (const chunk of req) { body += chunk; if (body.length > 1024) throw Error('Request too large.'); }
      const result = action(op,req.headers['x-drop-token'], body ? JSON.parse(body) : {});
      res.setHeader('Cache-Control','no-store');
      res.setHeader('Content-Type','application/json');
      res.end(JSON.stringify(result));
    } catch (err) { res.writeHead(409); res.end(err.message); }
  }
  return {http,action,attach,detach(seat) { for (const m of members.values()) if (m.seat === seat) m.connected = false; }};
}
module.exports = {createCircularLobby};
