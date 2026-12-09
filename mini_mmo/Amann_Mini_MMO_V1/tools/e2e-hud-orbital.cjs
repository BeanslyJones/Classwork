const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1600,height:900}});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push('pageerror: '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
await p.goto('http://127.0.0.1:8083/');
await p.fill('#name','Tester');await p.fill('#password','secret99');
await p.click('#join');await p.waitForTimeout(500);await p.click('#ready');
await p.waitForURL(/combat\.html/,{timeout:20000});console.log('combat url ok');
await p.waitForSelector('.aa-hud',{timeout:20000});await p.waitForTimeout(2500);
console.log('hud ship name:',await p.innerText('[data-field="ship.name"]'));
console.log('roster:',(await p.innerText('[data-field="roster.ships"]')).replace(/\n+/g,' | ').slice(0,200));
await p.screenshot({path:'./hud.png'});
// open orbital command through the HUD button
await p.click('button[data-action=orbitMenu]');await p.waitForTimeout(6000);
const fr=p.frames().find(f=>f.url().includes('orbital-command'));console.log('orbital frame:',!!fr);
if(fr){console.log('title:',await fr.innerText('#titlebar h1').catch(e=>e.message));console.log('footer:',(await fr.innerText('#footer').catch(e=>e.message)).slice(0,160));
console.log('credits chip:',await fr.innerText('[data-field="player.credits"]').catch(e=>e.message));console.log('ships count:',await fr.innerText('[data-field="ships.count"]').catch(e=>e.message));
console.log('page text:',(await fr.innerText('#page')).replace(/\n+/g,' | ').slice(0,400));
await p.screenshot({path:'./orbital.png'});}
await p.keyboard.press('Escape');await p.waitForTimeout(300);console.log('frame closed:',!p.frames().some(f=>f.url().includes('orbital-command')));
console.log('errors:',errs.slice(0,8));await b.close();})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
