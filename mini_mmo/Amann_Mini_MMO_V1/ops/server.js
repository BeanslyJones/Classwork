'use strict';
// Loopback-only service dashboard: never expose process launching to the LAN.
const http=require('http');const fs=require('fs');const path=require('path');
const {Supervisor}=require('./supervisor.js');
const supervisor=new Supervisor();
const port=+(process.env.OPS_PORT||8091);
const gamePort=+(process.env.GAME_PORT||8080);
const page=fs.readFileSync(path.join(__dirname,'dashboard.html'));
const server=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  try{
    const u=new URL(req.url,'http://localhost');
    if(req.method==='GET'&&u.pathname==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(page);return}
    if(req.method==='GET'&&u.pathname==='/api/config')return json(res,200,{gamePort});
    if(req.method==='GET'&&u.pathname==='/api/status')return json(res,200,await supervisor.status());
    if(req.method==='POST'&&/^\/api\/(preset\/(single|sharded|weather|weather-geo|rescue)|stop-all)$/.test(u.pathname)){
      if(req.headers.origin&&!/^http:\/\/127\.0\.0\.1:8091$|^http:\/\/localhost:8091$/.test(req.headers.origin))throw Error('Cross-origin operations are blocked');
      if(u.pathname==='/api/stop-all')return json(res,200,await supervisor.stopAll());
      return json(res,200,await supervisor.launchPreset(u.pathname.split('/').at(-1)));
    }
    const match=/^\/api\/(start|stop)\/([a-z0-9-]+)$/.exec(u.pathname);
    if(req.method==='POST'&&match){
      // Cross-origin browser pages may NOT issue these commands.
      if(req.headers.origin&&!/^http:\/\/127\.0\.0\.1:8091$|^http:\/\/localhost:8091$/.test(req.headers.origin))throw Error('Cross-origin operations are blocked');
      if(!supervisor.services[match[2]])return json(res,404,{error:'Unknown service'});
      return json(res,200,await supervisor[match[1]](match[2]));
    }
    json(res,404,{error:'Not found'});
  }catch(e){supervisor.log('ops','error',e.message);json(res,400,{error:e.message})}
});
function json(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data))}
server.listen(port,'127.0.0.1',()=>console.log(`Operations dashboard: http://127.0.0.1:${port}/ (local PC only)`));
function close(){supervisor.close();server.close(()=>process.exit(0))}
process.on('SIGINT',close);process.on('SIGTERM',close);
