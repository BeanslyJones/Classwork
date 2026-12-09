// Optional GPU weather compositor. Visual only: authoritative weather sampling
// still uses shared/wx/field.js. WebGL2 shades interpolated low-resolution gas
// samples with one full-screen triangle. Canvas2D remains the fallback.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else (root.Wx = root.Wx || {}).gpu = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const VS = `#version 300 es
    precision highp float;
    out vec2 uv;
    void main() {
      vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
      uv = p; // The clipped viewport spans 0..1 of the oversized triangle.
      gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
    }`;
  const FS = `#version 300 es
    precision highp float;
    in vec2 uv;
    uniform sampler2D fieldTex;
    uniform float dim;
    uniform vec2 worldOffset;
    uniform vec2 worldScale;
    out vec4 frag;
    void main() {
      vec4 w = texture(fieldTex, vec2(uv.x, 1.0 - uv.y) * worldScale + worldOffset);
      float a = w.r, b = max(w.g, max(w.b, w.a));
      int owner = 0;
      if (w.g > a) { a = w.g; owner = 1; }
      if (w.b > a) { a = w.b; owner = 2; }
      if (w.a > a) { a = w.a; owner = 3; }
      // second highest gas determines a narrow, crisp boundary band.
      float second = 0.0;
      if (owner != 0) second = max(second, w.r);
      if (owner != 1) second = max(second, w.g);
      if (owner != 2) second = max(second, w.b);
      if (owner != 3) second = max(second, w.a);
      float margin = (a - second) / max(0.001, a + second);
      vec3 colors[4] = vec3[4](vec3(1.0,.478,.271), vec3(.886,.404,.847),
                                 vec3(.247,.788,.627), vec3(.910,.824,.478));
      float seam = 1.0 - smoothstep(0.015, 0.11, margin);
      vec3 rgb = colors[owner] * (0.47 * dim) + vec3(.23,.26,.28) * seam * dim;
      // Opaque behind the transparent 2D game canvas. No multi-layer overdraw.
      frag = vec4(rgb, 1.0);
    }`;
  // A second low-resolution pass hangs ABOVE the ships. It reuses the cached
  // CPU-sampled field texture; no second field sampling or gas simulation.
  const VEIL_FS = `#version 300 es
    precision highp float;
    in vec2 uv;
    uniform sampler2D fieldTex;
    uniform vec2 worldOffset;
    uniform vec2 worldScale;
    uniform float strength;
    out vec4 frag;
    void main() {
      vec4 w = texture(fieldTex, vec2(uv.x, 1.0 - uv.y) * worldScale + worldOffset);
      float a = max(max(w.r,w.g),max(w.b,w.a));
      float second=0.0;
      if (w.r >= w.g && w.r >= w.b && w.r >= w.a) second=max(max(w.g,w.b),w.a);
      else if (w.g >= w.b && w.g >= w.a) second=max(max(w.r,w.b),w.a);
      else if (w.b >= w.a) second=max(max(w.r,w.g),w.a);
      else second=max(max(w.r,w.g),w.b);
      float margin=(a-second)/max(.001,a+second);
      // The field's native RGBA gas channels select the color through mixture.
      vec3 tint=(w.r*vec3(1.0,.45,.25)+w.g*vec3(.90,.38,.87)+
                 w.b*vec3(.24,.83,.65)+w.a*vec3(.94,.83,.40)) /
                 max(.001,dot(w,vec4(1.0)));
      // Two slim border contours: a dark transition and a brighter inner seam.
      float seam=1.0-smoothstep(.045,.15,margin);
      float edge=exp(-pow((margin-.055)*21.0,2.0));
      tint=mix(tint,vec3(.045,.08,.13),seam*.27);
      tint+=edge*vec3(.22,.31,.36);
      float alpha=strength*(.34+.58*clamp(a,0.0,1.0)+seam*.28);
      frag=vec4(tint,clamp(alpha,0.0,.52));
    }`;
  function createRenderer(options) {
    options = options || {};
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: 'low-power' });
    if (!gl) return null;
    function shader(type, source) {
      const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }
    let program;
    try {
      program = gl.createProgram();
      const vs = shader(gl.VERTEX_SHADER, VS), fs = shader(gl.FRAGMENT_SHADER, FS);
      gl.attachShader(program, vs); gl.attachShader(program, fs); gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
      gl.deleteShader(vs); gl.deleteShader(fs);
    } catch (err) { console.warn('GPU weather unavailable:', err); return null; }
    const tex = gl.createTexture(), vao = gl.createVertexArray();
    gl.bindVertexArray(vao); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.useProgram(program);
    gl.uniform1i(gl.getUniformLocation(program, 'fieldTex'), 0);
    gl.uniform1f(gl.getUniformLocation(program, 'dim'), options.dim || .55);
    const stats = { ms: 0, sampleMs: 0, veilMs: 0, samples: 0, draws: 0, veilDraws: 0, resamples: 0, cacheHits: 0, mode: 'WebGL2 cached' };
    // Separate WebGL context is required because the background and translucent
    // atmospheric foreground occupy different positions in the DOM stack.
    let veilGl = null, veilCanvas = null, veilProgram = null, veilTex = null,
        veilVao = null, veilOffsetLoc = null, veilScaleLoc = null, veilStrengthLoc = null;
    let veilStrength = 0.16;
    if (options.veil) try {
      veilCanvas = document.createElement('canvas');veilCanvas.id = 'wxVeil';
      veilGl = veilCanvas.getContext('webgl2', {alpha:true,antialias:false,depth:false,stencil:false,
        premultipliedAlpha:false,powerPreference:'low-power'});
      if (!veilGl) throw new Error('WebGL2 overlay unavailable');
      function sh(type,src){const ss=veilGl.createShader(type);veilGl.shaderSource(ss,src);
        veilGl.compileShader(ss);if(!veilGl.getShaderParameter(ss,veilGl.COMPILE_STATUS))
          throw Error(veilGl.getShaderInfoLog(ss));return ss;}
      veilProgram=veilGl.createProgram();
      const v=sh(veilGl.VERTEX_SHADER,VS),f=sh(veilGl.FRAGMENT_SHADER,VEIL_FS);
      veilGl.attachShader(veilProgram,v);veilGl.attachShader(veilProgram,f);veilGl.linkProgram(veilProgram);
      if(!veilGl.getProgramParameter(veilProgram,veilGl.LINK_STATUS)) throw Error(veilGl.getProgramInfoLog(veilProgram));
      veilGl.deleteShader(v);veilGl.deleteShader(f);
      veilGl.useProgram(veilProgram);
      veilGl.uniform1i(veilGl.getUniformLocation(veilProgram,'fieldTex'),0);
      veilOffsetLoc=veilGl.getUniformLocation(veilProgram,'worldOffset');
      veilScaleLoc=veilGl.getUniformLocation(veilProgram,'worldScale');
      veilStrengthLoc=veilGl.getUniformLocation(veilProgram,'strength');
      veilVao=veilGl.createVertexArray();veilTex=veilGl.createTexture();
      veilGl.bindTexture(veilGl.TEXTURE_2D,veilTex);
      veilGl.texParameteri(veilGl.TEXTURE_2D,veilGl.TEXTURE_MIN_FILTER,veilGl.LINEAR);
      veilGl.texParameteri(veilGl.TEXTURE_2D,veilGl.TEXTURE_MAG_FILTER,veilGl.LINEAR);
      veilGl.texParameteri(veilGl.TEXTURE_2D,veilGl.TEXTURE_WRAP_S,veilGl.CLAMP_TO_EDGE);
      veilGl.texParameteri(veilGl.TEXTURE_2D,veilGl.TEXTURE_WRAP_T,veilGl.CLAMP_TO_EDGE);
    } catch(e) {console.warn('Gas veil disabled, background remains active:',e);veilGl=null;veilCanvas=null;}
    function drawVeil(cam, mapOffsetX, mapOffsetY, mapScaleX, mapScaleY) {
      if(!veilGl||!veilCanvas||!veilStrength)return;
      const start=performance.now();
      // Half-resolution transparent full-screen atmosphere: one triangle, no FBO.
      const quality = 0.5, dpr = window.devicePixelRatio || 1;
      const vw=Math.max(1,Math.round(cam.W*dpr*quality));
      const vh=Math.max(1,Math.round(cam.H*dpr*quality));
      if(veilCanvas.width!==vw||veilCanvas.height!==vh){veilCanvas.width=vw;veilCanvas.height=vh;}
      veilGl.viewport(0,0,vw,vh);
      veilGl.clearColor(0,0,0,0);veilGl.clear(veilGl.COLOR_BUFFER_BIT);
      veilGl.disable(veilGl.BLEND);
      veilGl.useProgram(veilProgram);veilGl.activeTexture(veilGl.TEXTURE0);
      veilGl.bindTexture(veilGl.TEXTURE_2D,veilTex);
      veilGl.uniform2f(veilOffsetLoc,mapOffsetX,mapOffsetY);
      veilGl.uniform2f(veilScaleLoc,mapScaleX,mapScaleY);
      veilGl.uniform1f(veilStrengthLoc,veilStrength);
      veilGl.bindVertexArray(veilVao);veilGl.drawArrays(veilGl.TRIANGLES,0,3);
      stats.veilDraws++;
      stats.veilMs=stats.veilMs*.9+(performance.now()-start)*.1;
    }
    const offsetLoc = gl.getUniformLocation(program, 'worldOffset');
    const scaleLoc = gl.getUniformLocation(program, 'worldScale');
    const spacing = options.spacing || 22; const minResampleMs = options.minResampleMs === undefined ? 33 : options.minResampleMs;
    let data = null, cols = 0, rows = 0, lastCam = null, lastSampleAt = 0;
    let lastClient, lastRevision;
    const out = new Float64Array(12);
    return {
      canvas, veilCanvas, stats,
      setVeilStrength(v) {veilStrength=Math.max(0,Math.min(.45,+v||0));},
      draw(client, cam) {
        const t0 = performance.now();
        const width = Math.max(1, Math.round(cam.W * (window.devicePixelRatio || 1)));
        const height = Math.max(1, Math.round(cam.H * (window.devicePixelRatio || 1)));
        if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
        // Cache in WORLD coordinates and reproject from the camera in the vertex-to-fragment
        // mapping. Camera movement no longer forces expensive CPU sampleLocal() calls.
        // Refresh on a new geographic frame or a camera coverage change.
        // The continuously interpolated compatibility field refreshes at ~5 Hz.
        const now = performance.now();
        const spanX = cam.W * cam.upp, spanY = cam.H * cam.upp;
        const lowDetail = cam.upp > cam.fitUpp * 1.5;
        const step = spacing * (lowDetail ? 1.5 : 1);
        const invalid = !lastCam ||
          (cam.x0 < lastCam.x0 || cam.y0 < lastCam.y0 ||
           cam.x0 + spanX > lastCam.x0 + lastCam.spanX ||
           cam.y0 + spanY > lastCam.y0 + lastCam.spanY) ||
          Math.max(spanX / (lastCam?.spanX || spanX), spanY / (lastCam?.spanY || spanY)) > .86;
        const revision = client.fieldRevision;
        // Re-sampling costs a few ms, so a time-driven field refreshes at most every minResampleMs (30 Hz by default).
        const fieldChanged = revision === undefined ? now - lastSampleAt > 200 : revision !== lastRevision && now - lastSampleAt >= minResampleMs;
        if (invalid || client !== lastClient || fieldChanged) {
          const tSample = performance.now();
          // Add a border around the view so panning can reuse the same field.
          const margin = 0.3, rangeX = spanX * (1 + margin * 2), rangeY = spanY * (1 + margin * 2);
          const x0 = cam.x0 - margin * spanX, y0 = cam.y0 - margin * spanY;
          const nx = Math.ceil(cam.W * (1 + margin * 2) / step) + 1;
          const ny = Math.ceil(cam.H * (1 + margin * 2) / step) + 1;
          if (nx !== cols || ny !== rows) { cols = nx; rows = ny; data = new Uint8Array(cols * rows * 4); }
          for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
            const wx = x0 + x / (cols - 1) * rangeX;
            const wy = y0 + y / (rows - 1) * rangeY;
            client.sampleLocal(wx, wy, out);
            const i = (y * cols + x) * 4;
            for (let k = 0; k < 4; k++) data[i + k] = Math.round(Math.max(0, Math.min(1, out[8 + k])) * 255);
          }
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
          if (veilGl) {
            veilGl.activeTexture(veilGl.TEXTURE0);veilGl.bindTexture(veilGl.TEXTURE_2D,veilTex);
            veilGl.pixelStorei(veilGl.UNPACK_ALIGNMENT,1);
            veilGl.texImage2D(veilGl.TEXTURE_2D,0,veilGl.RGBA,cols,rows,0,veilGl.RGBA,veilGl.UNSIGNED_BYTE,data);
          }
          stats.samples = cols * rows; stats.resamples++;
          stats.sampleMs = stats.sampleMs * .8 + (performance.now() - tSample) * .2;
          lastCam = { x0, y0, spanX: rangeX, spanY: rangeY };
          lastClient = client;
          lastRevision = revision;
          lastSampleAt = now;
        } else stats.cacheHits++;
        gl.useProgram(program);
        // Sampled world-grid endpoints land at the centers of the edge texels.
        const gridX = (cols - 1) / cols / lastCam.spanX, gridY = (rows - 1) / rows / lastCam.spanY;
        const offsetX = (cam.x0 - lastCam.x0) * gridX + 0.5 / cols;
        const offsetY = (cam.y0 - lastCam.y0) * gridY + 0.5 / rows;
        const scaleX = spanX * gridX, scaleY = spanY * gridY;
        gl.uniform2f(offsetLoc, offsetX, offsetY);
        gl.uniform2f(scaleLoc, scaleX, scaleY);
        gl.viewport(0, 0, width, height);
        gl.useProgram(program); gl.bindVertexArray(vao);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        stats.draws++;
        drawVeil(cam, offsetX, offsetY, scaleX, scaleY);
        stats.ms = stats.ms * .9 + (performance.now() - t0) * .1;
      },
      dispose() {
        gl.deleteTexture(tex); gl.deleteVertexArray(vao); gl.deleteProgram(program);
        if(veilGl){veilGl.deleteTexture(veilTex);veilGl.deleteVertexArray(veilVao);veilGl.deleteProgram(veilProgram);}
      }
    };
  }
  return { createRenderer };
});
