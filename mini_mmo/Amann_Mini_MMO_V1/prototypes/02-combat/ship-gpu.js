/* Amann Assault experimental modular GPU ship renderer (WebGL2).
 * Visual only; never changes simulation/network authority.
 * Each ship class uses a reusable assembled mesh of hull + wings + cockpit + engines.
 * One GPU instanced draw per visible class, no per-ship draw calls.
 */
(function (root) {
  'use strict';
  function makeRenderer(hulls) {
    const canvas = document.createElement('canvas');
    canvas.id = 'shipGpu';
    const gl = canvas.getContext('webgl2', { alpha:true, antialias:false, depth:false, stencil:false, premultipliedAlpha:false, powerPreference:'low-power' });
    if (!gl) return null;
    const vs = `#version 300 es
      precision highp float;
      layout(location=0) in vec2 aVertex;
      layout(location=1) in vec2 aMat;
      layout(location=2) in vec4 aTransform;
      layout(location=3) in vec4 aTint;
      uniform vec2 uSize;
      uniform vec3 uCam; // ox, oy, zoom in CSS pixels
      out vec3 vColor;
      out float vAlpha;
      uniform float uTime;
      void main() {
        float ca=cos(aTransform.z), sa=sin(aTransform.z);
        vec2 xy=aVertex*aTransform.w;
        vec2 world=aTransform.xy+vec2(xy.x*ca-xy.y*sa,xy.x*sa+xy.y*ca);
        vec2 px=world*uCam.z+uCam.xy;
        gl_Position=vec4(px/uSize*2.0-1.0,0.0,1.0)*vec4(1.0,-1.0,1.0,1.0);
        vec3 base=aTint.rgb;
        float kind=aMat.x;
        vec3 metal=base*mix(0.62,1.30,aMat.y);
        if (kind>0.5 && kind<1.5) metal=base*vec3(0.64,0.79,0.91); // wings
        if (kind>1.5 && kind<2.5) metal=vec3(0.22,0.82,0.96); // canopy
        if (kind>2.5 && kind<3.5) metal=vec3(0.25,0.80,0.99); // engines
        if (kind>3.5 && kind<4.5) metal=base*vec3(1.18,1.03,0.78); // weapon hardpoints
        if (kind>4.5) metal=vec3(.17,.72,1.0); // low-cost thruster bloom triangle
        // Simpler crystal material: same ship geometry, no texture or second asset.
        vec3 crystal=vec3(0.67,0.54,1.0)*(0.65+0.7*aMat.y);
        vColor=mix(metal,crystal,clamp(aTint.a,0.0,1.0));
        vAlpha=kind>4.5 ? aMat.y*(.75+.25*sin(uTime*10.0+aTransform.x*.11)) : 1.0;
      }`;
    const fs = `#version 300 es
      precision mediump float;
      in vec3 vColor; in float vAlpha; out vec4 outColor;
      void main(){outColor=vec4(vColor,vAlpha);}`;
    function shader(type, src) { const s=gl.createShader(type); gl.shaderSource(s,src); gl.compileShader(s); if (!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; }
    const prog=gl.createProgram();
    try {gl.attachShader(prog,shader(gl.VERTEX_SHADER,vs)); gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,fs)); gl.linkProgram(prog); if (!gl.getProgramParameter(prog,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog));}
    catch(e){console.warn('Ship GPU shader failed; Canvas fallback',e); return null;}
    const uSize=gl.getUniformLocation(prog,'uSize'), uCam=gl.getUniformLocation(prog,'uCam'), uTime=gl.getUniformLocation(prog,'uTime');
    const fleet={};
    let buffersize=0, instanceArray=null, count=0, drawCalls=0;
    function geometryFor(half, cls) {
      const verts=[];
      function poly(points, material, shading=0.7) {
        // Piece polygons are convex, fan triangulation is intentionally inexpensive.
        for (let i=1;i<points.length-1;i++) for (const pt of [points[0],points[i],points[i+1]]) verts.push(pt[0],pt[1],material,shading);
      }
      const full=half.concat(half.slice().reverse().filter((a,i)=> i>0 && a[1]!==0).map(v=>[v[0],-v[1]]));
      // Primitive fan triangles around the origin keep the silhouette readable.
      // This works for the existing star-like ship hulls and avoids runtime triangulation.
      for(let i=0;i<full.length;i++) {
        const a=full[i],b=full[(i+1)%full.length];
        const shade=(i%3===0)?0.9:(i%3===1)?0.55:0.75;
        verts.push(0,0,0,0.84, a[0],a[1],0,shade, b[0],b[1],0,shade);
      }
      const wide=Math.max(...half.map(p=>p[1]));
      const nose=half[0][0], rear=Math.min(...half.map(p=>p[0]));
      const capital=cls==='capital'||cls==='carrier';
      // Shared reusable building blocks; assembled once into each class mesh.
      for (const sign of [-1,1]) {
        const wing=[[-0.10,sign*0.20],[-0.34,sign*(wide*0.72)],[-0.69,sign*(wide*0.76)],[-0.42,sign*0.24]];
        poly(wing,1,0.68);
        // Two or four thruster rectangles, depending on the hull.
        const ey=sign*(capital?0.38:0.27);
        poly([[rear+0.10,ey-0.09],[rear-0.04,ey-0.09],[rear-0.04,ey+0.09],[rear+0.10,ey+0.09]],3,0.90);
        const wp=capital?0.72:0.38;
        poly([[wp,sign*(wide*0.52-0.08)],[wp+0.20,sign*(wide*0.52)],[wp,sign*(wide*0.52+0.08)]],4,0.90);
        // Engine wash: one tapered triangle with per-vertex alpha, same draw call.
        // No particle objects, textures or second engine renderer.
        const gx=rear+0.02;
        verts.push(gx,ey-0.12,5,0.44, gx-0.65,ey,5,0.0, gx,ey+0.12,5,0.44);
      }
      const canopy=capital?0.20:0.33;
      poly([[nose*0.72,0],[canopy,0.18],[-0.18,0],[canopy,-0.18]],2,0.98);
      return new Float32Array(verts);
    }
    for (const key of Object.keys(hulls)) {
      const mesh=geometryFor(hulls[key],key);
      const vao=gl.createVertexArray(); gl.bindVertexArray(vao);
      const vbo=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,vbo); gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,16,0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1,2,gl.FLOAT,false,16,8);
      const ibo=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,ibo);
      // Per-instance transform: xy world, heading, draw radius; tint rgb, crystal progress.
      for(const [loc,size,offset] of [[2,4,0],[3,4,16]]) {
        gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc,size,gl.FLOAT,false,32,offset); gl.vertexAttribDivisor(loc,1);
      }
      fleet[key]={vao,ibo,vertices:mesh.length/4,capacity:0,array:new Float32Array(0)};
    }
    gl.bindVertexArray(null);
    function hexRgb(hex) { const h=(hex||'#a0c0d0').replace('#',''); if(h.length!==6) return [0.65,0.8,0.9]; return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255); }
    function draw(units, classes, sim, cam, shipBoost, mine, ctl, mode, fleets, shapeOf) {
      const w=canvas.clientWidth,h=canvas.clientHeight,dpr=window.devicePixelRatio||1;
      if(!w||!h)return;
      if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(prog);gl.uniform2f(uSize,w,h);gl.uniform3f(uCam,cam.ox,cam.oy,cam.scale);gl.uniform1f(uTime,performance.now()*.001);
      const byClass=Object.create(null), palette=['#9fd0ff','#ff9f8a'];
      const fleetMap=new Map((fleets||[]).map(f=>[f.ctl,f.color]));
      for(const u of units){
        if(u.state==='crystallized'||u.hidden)continue;
        const cls=classes[u.cls],shape=(shapeOf&&shapeOf(u))||u.cls;if(!cls||!fleet[shape])continue;
        const r=shipBoost*sim.T.unitRadius*cls.size*(u.cls==='bomber'||u.cls==='heavy'||u.cls==='torpedo'?1.3:u.cls==='interceptor'?0.8:1);
        const color=u.held?'#ffffff':mode==='fleet'&&fleetMap.has(u.owner)?fleetMap.get(u.owner):palette[u.team]||palette[0];
        const rgb=hexRgb(color);const faded=mine>=0&&u.team===mine&&u.owner!==ctl?0.53:1;
        const crystal=u.state==='crystallizing'?Math.min(1,0.45+(u.crystallizeTimer/(sim.T.crystallizeSec||1))*0.55):0;
        (byClass[shape]||(byClass[shape]=[])).push(u.x,u.y,u.heading,r,rgb[0]*faded,rgb[1]*faded,rgb[2]*faded,crystal);
      }
      count=0;drawCalls=0;
      for(const [key,values] of Object.entries(byClass)) {
        const ent=fleet[key],n=values.length/8;
        if(ent.array.length<values.length) ent.array=new Float32Array(Math.max(values.length,ent.array.length*2,256));
        ent.array.set(values);
        gl.bindBuffer(gl.ARRAY_BUFFER,ent.ibo);gl.bufferData(gl.ARRAY_BUFFER,ent.array.subarray(0,values.length),gl.DYNAMIC_DRAW);
        gl.bindVertexArray(ent.vao);gl.drawArraysInstanced(gl.TRIANGLES,0,ent.vertices,n);
        count+=n;drawCalls++;
      }
      gl.bindVertexArray(null);
    }
    return {canvas,draw,get stats(){return {ships:count,drawCalls}}};
  }
  root.AmannShipGPU={makeRenderer};
})(window);
