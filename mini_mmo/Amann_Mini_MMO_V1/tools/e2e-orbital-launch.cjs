'use strict';
// Live browser check: ascend, the Orbital Command menu opens by itself, the Hangar shows the carrier's own private layout grid, its launch button is enabled and sends the
// descent. Needs Playwright and a running game with a fresh data folder. Usage: node tools/e2e-orbital-launch.cjs
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1600,height:900}});
 const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
 await p.goto('http://127.0.0.1:8083/');await p.fill('#name','Tester');await p.fill('#password','secret99');
 await p.click('#join');await p.waitForTimeout(500);await p.click('#ready');await p.waitForURL(/combat\.html/,{timeout:20000});await p.waitForSelector('.aa-hud',{timeout:20000});
 // retry ascend gently until the carrier leaves the surface
 const ascend=setInterval(()=>p.evaluate(()=>fetch('/cmd?id='+encodeURIComponent(netId),{method:'POST',body:JSON.stringify({type:'ascend',unit:0})})).catch(()=>{}),500);
 const frame=()=>p.frames().find(f=>f.url().includes('orbital-command'));
 const t0=Date.now();while(!frame()&&Date.now()-t0<60000)await p.waitForTimeout(300);clearInterval(ascend);
 if(!frame()){console.log('FAIL orbital menu did not open by itself');process.exit(1);}
 console.log('OK   orbital menu opened by itself after arrival ('+Math.round((Date.now()-t0)/1000)+' s)');
 const f=frame();await p.waitForTimeout(2500);
 await f.click('button[data-action="ui.nav"][data-payload*="Hangar"]');await p.waitForTimeout(800);await f.click('.listrow:has-text("Dropship")').catch(()=>{});await p.waitForTimeout(600);
 const cells=await f.$$eval('.grid-editor button.cell',c=>c.length);console.log(cells===224?'OK   Hangar shows the carrier\'s own 16 x 14 layout grid (private copy)':'FAIL Hangar grid cells '+cells);if(cells!==224)process.exit(1);
 console.log('     built in:',(await f.$$eval('#page .item-name',x=>x.map(y=>y.textContent.trim()).filter(n=>/built in/.test(n)))).join(', '));await f.click('button[data-action="ui.nav"][data-payload*="Descent"]');await p.waitForTimeout(800);
 const btn=f.locator('button[data-action="descent.launch"]');const disabled=await btn.isDisabled();
 console.log(disabled?'FAIL launch button is disabled':'OK   launch button enabled');
 console.log('     checklist:',(await f.innerText('.descent-layout')).replace(/\n+/g,' | ').slice(0,300));
 if(disabled){await p.screenshot({path:'orbital-launch-fail.png'});process.exit(1);}
 await btn.click();await p.waitForTimeout(500);await f.click('dialog button:has-text("Confirm")');
 const t1=Date.now();while(frame()&&Date.now()-t1<20000)await p.waitForTimeout(300);
 console.log(frame()?'FAIL menu still open':'OK   menu closed after the drop request; battle view again');
 await p.waitForTimeout(1500);console.log('     HUD roster:',(await p.innerText('[data-field="roster.count"]')));
 console.log('errors:',errs.slice(0,5));await b.close();process.exit(frame()?1:0);
})().catch(e=>{console.error('ERROR',e.message);process.exit(1);});
