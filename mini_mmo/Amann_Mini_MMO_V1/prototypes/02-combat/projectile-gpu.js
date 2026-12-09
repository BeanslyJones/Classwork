/* Amann Assault: one-draw-call WebGL2 projectile and impact pass.
 * Presentation ONLY. All projectile integration, hit tests, ownership and damage
 * stay in the authoritative CombatSim / NATS workers. No textures or particles.
 */
(function (root) {
  'use strict';
  function makeRenderer() {
    const canvas = document.createElement('canvas');
    canvas.id = 'fxGpu';
    const gl = canvas.getContext('webgl2', {
      alpha:true, antialias:false, depth:false, stencil:false,
      premultipliedAlpha:false, powerPreference:'low-power'
    });
    if (!gl) return null;
    const VS = `#version 300 es
      precision highp float;
      layout(location=0) in vec4 aPosVel; // x,y,vx,vy (world units)
      layout(location=1) in vec4 aStyle;  // kind,team,opacity,size (CSS px)
      uniform vec2 uSize;
      uniform vec3 uCam;
      out vec2 vUv;
      flat out int vKind;
      flat out int vTeam;
      out float vOpacity;
      void main() {
        // One camera-facing quad per active projectile. No vertex buffer needed.
        int i=gl_VertexID;
        vec2 q=vec2((i==0||i==2)?-1.0:1.0,(i<2)?-1.0:1.0);
        vUv=q;
        vKind=int(aStyle.x+0.5);
        vTeam=int(aStyle.y+0.5);
        vOpacity=aStyle.z;
        vec2 axis=length(aPosVel.zw)>0.00001?normalize(aPosVel.zw):vec2(1.,0.);
        vec2 perp=vec2(-axis.y,axis.x);
        float k=float(vKind);
        float len=k>=4.0?aStyle.w:(k==0.0?10.0:(k==1.0?22.0:(k==2.0?26.0:26.0)));
        float width=k>=4.0?aStyle.w:(k==0.0?5.5:(k==1.0?8.5:(k==2.0?9.5:12.0)));
        // Clamp glowing quads on very small/large zoom; avoid massive fill-rate.
        len=clamp(len*sqrt(max(0.4,uCam.z)),4.0,140.0);
        width=clamp(width*sqrt(max(0.4,uCam.z)),2.5,140.0);
        if (vKind>=4) {len=clamp(aStyle.w,4.0,96.0);width=len;}
        vec2 p=aPosVel.xy*uCam.z+uCam.xy+axis*q.x*len+perp*q.y*width;
        vec2 clip=p/uSize*2.0-1.0;
        gl_Position=vec4(clip.x,-clip.y,0.0,1.0);
      }`;
    const FS = `#version 300 es
      precision mediump float;
      in vec2 vUv;
      flat in int vKind;
      flat in int vTeam;
      in float vOpacity;
      out vec4 frag;
      void main(){
        vec3 color;
        if(vKind>=4){
          float d=length(vUv);
          if(vKind==6){
            float core=exp(-d*d*11.0);
            frag=vec4(vTeam==0?vec3(.63,.91,1.0):vec3(1.0,.74,.41),core*.92*vOpacity);
            return;
          }
          // Tight, antialiased thermal shock ring and soft inner radiance.
          float ring=exp(-pow((d-0.72)*16.0,2.0));
          float glow=exp(-d*d*4.0)*0.16;
          float a=(ring*.85+glow)*vOpacity;
          color=vKind==5?vec3(.80,.95,1.0):vec3(1.0,.61,.26);
          frag=vec4(color*mix(.55,1.0,ring),clamp(a,0.0,1.0));
          return;
        }
        // Tail is toward -X in moving projectile's local coordinates.
        float side=abs(vUv.y);
        float head=exp(-pow((vUv.x-.68)*5.7,2.0)-pow(side*5.2,2.0));
        float tail=exp(-pow(side*3.2,2.0))*smoothstep(-1.0,.45,vUv.x)*(1.0-smoothstep(.58,1.0,vUv.x));
        float aura=exp(-pow((vUv.x-.48)*2.1,2.0)-pow(side*2.2,2.0));
        float a=clamp(head+tail*.58+aura*.17,0.0,1.0)*vOpacity;
        if(vKind==0) color=vTeam==0?vec3(.67,.87,1.0):vec3(1.0,.68,.39);
        else if(vKind==1) color=vec3(.82,.93,1.0);
        else if(vKind==2) color=vec3(1.0,.53,.17);
        else color=vec3(1.0,.31,.16);
        color=mix(color,vec3(1.0),head*.72);
        frag=vec4(color,a);
      }`;
    function makeShader(type,source) {
      const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      return s;
    }
    let program;
    try {
      program=gl.createProgram();
      const v=makeShader(gl.VERTEX_SHADER,VS),f=makeShader(gl.FRAGMENT_SHADER,FS);
      gl.attachShader(program,v);gl.attachShader(program,f);gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
      gl.deleteShader(v);gl.deleteShader(f);
    } catch(e) {console.warn('Projectile GPU unavailable; Canvas fallback',e);return null;}
    const vao=gl.createVertexArray();gl.bindVertexArray(vao);
    const instanceBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,instanceBuffer);
    for(const [loc,offset] of [[0,0],[1,16]]) {
      gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,4,gl.FLOAT,false,32,offset);gl.vertexAttribDivisor(loc,1);
    }
    gl.bindVertexArray(null);
    const uSize=gl.getUniformLocation(program,'uSize'),uCam=gl.getUniformLocation(program,'uCam');
    let array=new Float32Array(4096),count=0,active=0,impactCount=0,frameMs=0;
    function draw(projectiles,flashes,cam,mine) {
      const W=canvas.clientWidth,H=canvas.clientHeight,dpr=window.devicePixelRatio||1;
      if(!W||!H)return;
      const dw=Math.max(1,Math.round(W*dpr)),dh=Math.max(1,Math.round(H*dpr));
      if(canvas.width!==dw||canvas.height!==dh){canvas.width=dw;canvas.height=dh;}
      const t0=performance.now();
      let len=0;active=0;impactCount=0;
      function push(a,b,c,d,e,f,g,h){
        if(len+8>array.length){const next=new Float32Array(array.length*2);next.set(array);array=next;}
        array[len++]=a;array[len++]=b;array[len++]=c;array[len++]=d;
        array[len++]=e;array[len++]=f;array[len++]=g;array[len++]=h;
      }
      for(const p of projectiles){
        if(!p.active)continue;
        const hidden=p.kind===3&&p.arm>0&&p.target<0;
        if(hidden&&p.team!==mine)continue;
        const kind=p.kind===3||p.vsCap>1?3:(p.kind===2?2:(p.kind===1?1:0));
        push(p.x,p.y,p.vx,p.vy,kind,p.team,hidden?.32:1,0);active++;
      }
      for(const f of flashes){
        const life=f.muzzle?.12:(f.big?.6:.35);
        const t=Math.max(0,Math.min(1,f.age/life));
        const radius=f.muzzle?7+7*t:Math.max(5,Math.min(96,f.r*t*cam.scale));
        push(f.x,f.y,1,0,f.muzzle?6:(f.big?5:4),f.team||0,1-t,radius);impactCount++;
      }
      gl.viewport(0,0,dw,dh);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
      count=active+impactCount;
      if(count){
        gl.useProgram(program);gl.uniform2f(uSize,W,H);gl.uniform3f(uCam,cam.ox,cam.oy,cam.scale);
        gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
        gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,instanceBuffer);
        gl.bufferData(gl.ARRAY_BUFFER,array.subarray(0,len),gl.DYNAMIC_DRAW);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,count);
        gl.bindVertexArray(null);
      }
      frameMs=frameMs*.85+(performance.now()-t0)*.15;
    }
    return {canvas,draw,get stats(){return {projectiles:active,impacts:impactCount,drawCalls:count?1:0,ms:frameMs}}};
  }
  root.AmannProjectileGPU={makeRenderer};
})(window);
