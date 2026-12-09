// Run against a running Amann game server. Requires Playwright externally.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
(async () => {
  const args = process.env.AMANN_SWIFTSHADER === '1' ? ['--no-sandbox', '--no-zygote', '--single-process', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [];
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, args });
  try {
    const page = await browser.newPage({ viewport: { width: 1100, height: 740 }, deviceScaleFactor: 1 });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto((process.env.AMANN_TEST_URL || 'http://127.0.0.1:8080') + '/combat.html');
    await page.evaluate(() => { paused = true; gpuOnlyWorld = false; });
    const migration=await page.evaluate(()=>{
      sim=new Sim(4242,null,null,{mode:'stress',count:500,stationaryTest:true});sim.setControllers([0]);sim.human=[true,true];
      selected=0;setCamMode('fit');camState.s=.1;camState.cx=0;camState.cy=0;useGPUShips=true;useGPUProjectiles=true;useGPUWorld=true;
      const before=JSON.stringify(sim.snapshot());let strokes=0;const original=ctx.stroke;ctx.stroke=()=>{strokes++;};
      render(1/60);ctx.stroke=original;
      const after=JSON.stringify(sim.snapshot());
      const result={active:gpuWorldActive,instances:worldGPU.stats.instances,calls:worldGPU.stats.drawCalls,strokes,unchanged:before===after};
      // Stress additional tactical shapes, text, wrecks and missile reticles.
      sim.units[0].ml={lx:30,ly:10,grade:3,target:1,mode:1,sweep:30};
      sim.wrecks.push({x:0,y:0,value:75,ttl:20});floats.push({x:0,y:0,text:'LOCK!',color:'#ffffff',age:0});
      render(1/60);
      result.tacticalCalls=worldGPU.stats.drawCalls;
      useGPUWorld=false;render(1/60);result.fallback=!gpuWorldActive;
      useGPUWorld=true;setCamMode('bubble');render(1/60);result.bubbleFallback=!gpuWorldActive;
      setCamMode('fit');render(1/60);
      return result;
    });
    console.log('GPU world fixture',migration);assert.equal(migration.active,true);assert.equal(migration.calls,1);assert.ok(migration.instances>=1000);
    assert.equal(migration.strokes,0);assert.equal(migration.unchanged,true);assert.equal(migration.tacticalCalls,1);
    assert.ok(migration.fallback&&migration.bubbleFallback);
    console.log('PASS 1000-ship GPU world overlays:',migration);
    const pixels=await page.evaluate(()=>{
      const r=AmannWorldGPU.makeRenderer();r.begin(320,200);const c=r.ctx;
      c.save();c.translate(50,50);c.scale(2,2);c.strokeStyle='#ff0000';c.lineWidth=2;c.beginPath();c.arc(0,0,12,0,7);c.stroke();c.restore();
      c.strokeStyle='#00ff00';c.lineWidth=4;c.beginPath();c.moveTo(10,90);c.lineTo(80,90);c.stroke();
      c.fillStyle='#0000ff';c.beginPath();c.moveTo(120,60);c.lineTo(160,60);c.lineTo(140,80);c.lineTo(160,100);c.lineTo(120,100);c.closePath();c.fill();
      c.fillStyle='#fff';c.font='20px system-ui';c.fillText('GPU 123',180,50);r.end();
      const gl=r.canvas.getContext('webgl2'),p=new Uint8Array(320*200*4);gl.readPixels(0,0,320,200,gl.RGBA,gl.UNSIGNED_BYTE,p);
      const at=(x,y)=>Array.from(p.slice(((199-y)*320+x)*4,((199-y)*320+x)*4+4));
      let glyphs=0;for(let y=20;y<55;y++)for(let x=175;x<280;x++)if(at(x,y)[3]>100)glyphs++;
      return {ring:at(74,50),center:at(50,50),line:at(40,90),poly:at(125,80),notch:at(155,80),glyphs,error:gl.getError()};
    });
    assert.ok(pixels.ring[0]>200&&pixels.ring[3]>100);assert.equal(pixels.center[3],0);assert.ok(pixels.line[1]>200);
    assert.ok(pixels.poly[2]>200);assert.equal(pixels.notch[3],0);assert.ok(pixels.glyphs>30);assert.equal(pixels.error,0);
    console.log('PASS GPU pixel probes: transformed ring, line, concave crystal and glyph atlas');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
