// Warm air rising through the letters of the name.
// A two-dimensional incompressible flow solver that runs on the visitor's graphics chip (WebGL 2):
//   move the velocity with itself, add buoyancy and swirl, solve for the pressure that keeps the
//   air from piling up, then carry heat and colour along. The letters are solid walls.
// Units inside: lengths in cells, velocities in cells per second. y points up.

const VERT = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;
const HEAD = `#version 300 es
precision highp float;precision highp sampler2D;
uniform sampler2D V,P,D,W,S;uniform vec2 N,M;uniform float dt,time;out vec4 o;
bool wall(ivec2 c){return texelFetch(S,clamp(c,ivec2(0),ivec2(N)-1),0).r>.5;}
`;
const FRAG = {
  // velocity carried by itself, second-order trace back
  move: `void main(){ivec2 c=ivec2(gl_FragCoord.xy);if(wall(c)){o=vec4(0);return;}
    vec2 p=gl_FragCoord.xy,u=texture(V,p/N).xy;u=texture(V,(p-.5*dt*u)/N).xy;
    o=vec4(texture(V,(p-dt*u)/N).xy*exp(-.12*dt),0,0);}`,
  swirl: `void main(){ivec2 c=ivec2(gl_FragCoord.xy);
    #define T(a,b) texelFetch(V,clamp(c+ivec2(a,b),ivec2(0),ivec2(N)-1),0).xy
    o=vec4(.5*(T(1,0).y-T(-1,0).y-T(0,1).x+T(0,-1).x),0,0,0);}`,
  // buoyancy, a push that keeps small eddies alive, the burner strip and the pointer
  push: `uniform vec4 strip,hand;uniform vec2 drag;uniform float lift,curl;
    void main(){ivec2 c=ivec2(gl_FragCoord.xy);if(wall(c)){o=vec4(0);return;}
    vec2 p=gl_FragCoord.xy,uv=p/N,u=texelFetch(V,c,0).xy;ivec2 m=ivec2(N)-1;
    #define Q(a,b) texelFetch(W,clamp(c+ivec2(a,b),ivec2(0),m),0).r
    float w=Q(0,0);vec2 g=.5*vec2(abs(Q(1,0))-abs(Q(-1,0)),abs(Q(0,1))-abs(Q(0,-1)));
    g/=length(g)+1e-4;u+=dt*curl*vec2(g.y*w,-g.x*w);
    u.y+=dt*lift*texture(D,uv).a;
    float d=(p.y-strip.y)/strip.w,s=exp(-d*d)*step(strip.x,p.x)*step(p.x,strip.z);
    u.y+=s*max(0.,.32*lift-u.y)*min(1.,6.*dt);
    vec2 h=p-hand.xy;float f=exp(-dot(h,h)/(hand.z*hand.z))*hand.w;
    u=mix(u,drag,min(1.,f*9.*dt));
    u*=exp(-2.6*dt*smoothstep(1.5,5.,(strip.y-p.y)/strip.w)*(1.-f));   // still air behind the text below the name
    o=vec4(clamp(u,-900.,900.),0,0);}`,
  gap: `void main(){ivec2 c=ivec2(gl_FragCoord.xy);
    #define T(a,b) texelFetch(V,clamp(c+ivec2(a,b),ivec2(0),ivec2(N)-1),0).xy
    o=vec4(.5*(T(1,0).x-T(-1,0).x+T(0,1).y-T(0,-1).y),0,0,0);}`,
  // one sweep of the pressure equation; open edges, walls that let nothing through
  press: `float q(ivec2 c,float m){if(any(lessThan(c,ivec2(0)))||any(greaterThanEqual(c,ivec2(N))))return 0.;
      return wall(c)?m:texelFetch(P,c,0).r;}
    void main(){ivec2 c=ivec2(gl_FragCoord.xy);float m=texelFetch(P,c,0).r;
    o=vec4(.25*(q(c+ivec2(1,0),m)+q(c-ivec2(1,0),m)+q(c+ivec2(0,1),m)+q(c-ivec2(0,1),m)-texelFetch(W,c,0).r),0,0,0);}`,
  fix: `float q(ivec2 c,float m){if(any(lessThan(c,ivec2(0)))||any(greaterThanEqual(c,ivec2(N))))return 0.;
      return wall(c)?m:texelFetch(P,c,0).r;}
    void main(){ivec2 c=ivec2(gl_FragCoord.xy);if(wall(c)){o=vec4(0);return;}float m=texelFetch(P,c,0).r;
    o=vec4(texelFetch(V,c,0).xy-.5*vec2(q(c+ivec2(1,0),m)-q(c-ivec2(1,0),m),q(c+ivec2(0,1),m)-q(c-ivec2(0,1),m)),0,0);}`,
  // colour (rgb) and heat (a) carried by the air, fed by the burner strip
  carry: `uniform vec4 strip,hand;uniform vec2 drag;
    float h1(float n){return fract(sin(n*127.1)*43758.5453);}
    float n1(float x){float i=floor(x),f=x-i;f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
    vec3 heat(float x){x=clamp(x,0.,1.)*4.;vec3 a=vec3(.02,.09,1.),b=vec3(0.,.55,1.),c=vec3(.52,.2,1.),d=vec3(1.,.36,.05),e=vec3(1.,.06,.17);
      return x<1.?mix(a,b,x):x<2.?mix(b,c,x-1.):x<3.?mix(c,d,x-2.):mix(d,e,x-3.);}
    void main(){vec2 uv=gl_FragCoord.xy/M,p=uv*N;
    vec2 u=texture(V,uv).xy;u=texture(V,uv-.5*dt*u/N).xy;
    vec2 q=uv-dt*u/N;vec4 c=texture(D,q);if(any(lessThan(q,vec2(0)))||any(greaterThan(q,vec2(1))))c=vec4(0);
    float under=smoothstep(1.,4.,(strip.y-p.y)/strip.w);c.rgb*=exp(-(.13+2.4*under)*dt);c.a*=exp(-(.36+2.*under)*dt);
    float x=(p.x-strip.x)/(strip.z-strip.x),d=(p.y-strip.y)/strip.w;
    float puff=.35+.95*n1(x*7.+time*.23)*n1(x*17.-time*.61+9.)+.35*n1(x*41.+time*1.3);
    float s=exp(-d*d)*smoothstep(0.,.03,x)*smoothstep(1.,.97,x);
    float k=1.-exp(-7.*dt*s);
    c=mix(c,vec4(heat(x+.07*sin(time*.21))*puff*1.25,puff),k);
    vec2 h=p-hand.xy;float f=exp(-dot(h,h)/(hand.z*hand.z*.5))*hand.w*min(1.,length(drag)/160.);
    c.rgb+=heat(uv.x)*f*1.6*dt;
    o=texture(S,uv).r>.6?vec4(0):c;}`,
  // light the sheets of smoke from the upper left and roll off the bright parts
  show: `uniform vec2 C;uniform vec3 base;
    float l(vec2 u){vec3 c=texture(D,u).rgb;return dot(c,vec3(.4,.35,.45));}
    void main(){vec2 uv=gl_FragCoord.xy/C,e=1.2/M;vec3 c=texture(D,uv).rgb;
    vec2 g=vec2(l(uv+vec2(e.x,0))-l(uv-vec2(e.x,0)),l(uv+vec2(0,e.y))-l(uv-vec2(0,e.y)));
    vec3 n=normalize(vec3(g*3.2,.42));float k=dot(n,normalize(vec3(.45,-.6,.72)));
    c*=.42+.95*max(k,0.);c+=pow(max(k,0.),26.)*l(uv)*.32;
    c=1.-exp(-2.5*c);
    float r=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
    o=vec4(base+c*(1.-base)+(r-.5)/255.,1);}`
};

export function startFlow(canvas, title, { still = false, onstate = () => {} } = {}) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: true });
  if (!gl || !(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"))) return null;

  const make = (kind, src) => { const s = gl.createShader(kind); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; };
  const vert = make(gl.VERTEX_SHADER, VERT), prog = {};
  try {
    for (const name in FRAG) {
      const p = gl.createProgram(); gl.attachShader(p, vert); gl.attachShader(p, make(gl.FRAGMENT_SHADER, HEAD + FRAG[name])); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
      const at = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const u = gl.getActiveUniform(p, i); at[u.name] = [gl.getUniformLocation(p, u.name), u.type]; }
      prog[name] = { p, at };
    }
  } catch (e) { console.warn("The live flow could not start:", e.message); return null; }
  gl.bindVertexArray(gl.createVertexArray());

  let cell = innerWidth < 700 ? 1.7 : 3, g = null, raf = 0, run = !still, seen = true, last = 0, time = 0, slow = [], bad = 0, width = 0;
  const hand = { x: -999, y: -999, u: 0, v: 0, on: 0 };

  const tex = (w, h, inner, fmt, filter, data = null, type = gl.HALF_FLOAT) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    if (data) { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, inner, fmt, type, data); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); return { t, w, h }; }
    gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, fmt, type, null);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    return { t, f, w, h };
  };
  const pair = (...a) => ({ a: tex(...a), b: tex(...a), swap() { [this.a, this.b] = [this.b, this.a]; } });

  // the letters of the heading, drawn where the browser has put them
  function letters(nx, ny, box) {
    const c = document.createElement("canvas"); c.width = nx; c.height = ny;
    const x = c.getContext("2d"), css = getComputedStyle(title), node = title.firstChild, r = document.createRange();
    x.fillStyle = "#000"; x.fillRect(0, 0, nx, ny); x.scale(nx / box.width, ny / box.height);
    x.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`; x.fillStyle = "#fff";
    const up = x.measureText("B").fontBoundingBoxAscent;
    [...node.data].forEach((ch, i) => { r.setStart(node, i); r.setEnd(node, i + 1); const b = r.getBoundingClientRect(); x.fillText(ch, b.left - box.left, b.top - box.top + up); });
    return c;
  }

  function build() {
    if (g) for (const k of ["V", "P", "D"]) for (const s of [g[k].a, g[k].b]) { gl.deleteTexture(s.t); gl.deleteFramebuffer(s.f); }
    if (g) for (const k of ["W", "G", "S"]) { gl.deleteTexture(g[k].t); if (g[k].f) gl.deleteFramebuffer(g[k].f); }
    const box = canvas.getBoundingClientRect(), t = title.getBoundingClientRect(); width = box.width;
    canvas.width = Math.round(box.width); canvas.height = Math.round(box.height);
    const nx = Math.round(box.width / cell), ny = Math.round(box.height / cell), k = Math.min(2.2, 2048 / nx);
    const mx = Math.round(nx * k), my = Math.round(ny * k), L = gl.LINEAR, R = gl.NEAREST;
    const mask = letters(nx, ny, box), size = parseFloat(getComputedStyle(title).fontSize);
    g = {
      N: [nx, ny], M: [mx, my], V: pair(nx, ny, gl.RG16F, gl.RG, L), P: pair(nx, ny, gl.R16F, gl.RED, R), D: pair(mx, my, gl.RGBA16F, gl.RGBA, L),
      W: tex(nx, ny, gl.R16F, gl.RED, R), G: tex(nx, ny, gl.R16F, gl.RED, R), S: tex(nx, ny, gl.RGBA8, gl.RGBA, L, mask, gl.UNSIGNED_BYTE),
      strip: [(t.left - box.left) / cell - size * .05 / cell, (box.bottom - t.bottom + size * .06) / cell, (t.right - box.left) / cell + size * .05 / cell, Math.max(4, size * .05 / cell)],
      lift: box.height / cell * (box.width < 700 ? .55 : .42)
    };
  }

  const unit = { V: 0, P: 1, D: 2, W: 3, S: 4 };
  function pass(name, out, u = {}) {
    const { p, at } = prog[name]; gl.useProgram(p);
    const all = { N: g.N, M: g.M, S: g.S, V: g.V.a, D: g.D.a, P: g.P.a, time, ...u };
    for (const k in at) {
      const [loc, type] = at[k], v = all[k];
      if (type === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + unit[k]); gl.bindTexture(gl.TEXTURE_2D, v.t); gl.uniform1i(loc, unit[k]); }
      else if (type === gl.FLOAT) gl.uniform1f(loc, v); else gl[`uniform${v.length}fv`](loc, v);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.f : null); gl.viewport(0, 0, out ? out.w : canvas.width, out ? out.h : canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function step(dt) {
    time += dt;
    const h = [hand.x / cell, g.N[1] - hand.y / cell, Math.max(14, 62 / cell), hand.on], drag = [hand.u / cell, -hand.v / cell];
    pass("move", g.V.b, { dt }); g.V.swap();
    pass("swirl", g.W);
    pass("push", g.V.b, { dt, W: g.W, strip: g.strip, hand: h, drag, lift: g.lift, curl: 9 }); g.V.swap();
    pass("gap", g.G);
    for (let i = 0; i < 26; i++) { pass("press", g.P.b, { W: g.G }); g.P.swap(); }
    pass("fix", g.V.b); g.V.swap();
    pass("carry", g.D.b, { dt, strip: g.strip, hand: h, drag }); g.D.swap();
    hand.u *= .86; hand.v *= .86; hand.on *= .94;
  }
  const show = () => pass("show", null, { C: [canvas.width, canvas.height], base: [.0235, .0275, .051] });

  function frame(now) {
    raf = 0; if (!run || !seen || document.hidden) { last = 0; return; }
    const gap = last ? now - last : 16.7; last = now;
    step(Math.min(gap / 1000, 1 / 30)); show();
    // on a slow computer use fewer cells; if that is not enough, stop on a finished picture
    if (gap < 400) slow.push(gap);
    if (slow.length === 50) {
      const mid = slow.sort((a, b) => a - b)[25]; slow = [];
      bad = mid > 34 ? bad + 1 : 0;   // one slow second is only the page loading
      if (bad > 2 && cell < 6) { cell *= 1.45; bad = 0; build(); }
      else if (bad > 3 && mid > 110) { run = false; onstate(false); return; }
    }
    raf = requestAnimationFrame(frame);
  }
  const go = () => { if (!raf) raf = requestAnimationFrame(frame); };

  build();
  if (still) { for (let i = 0; i < 260; i++) step(1 / 60); show(); }
  new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) go(); }).observe(canvas);
  document.addEventListener("visibilitychange", go);
  let wait; new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(() => { if (Math.abs(canvas.getBoundingClientRect().width - width) > 2) { build(); if (still) for (let i = 0; i < 260; i++) step(1 / 60); show(); } }, 180); }).observe(canvas);
  canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); run = false; onstate(false); });
  canvas.parentElement.addEventListener("pointermove", e => {
    const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, t = performance.now(), dt = Math.max(8, t - (hand.t || 0)) / 1000;
    if (hand.t && t - hand.t < 200) { const cap = v => Math.max(-1600, Math.min(1600, v)); hand.u = cap((x - hand.x) / dt); hand.v = cap((y - hand.y) / dt); hand.on = 1; }
    hand.x = x; hand.y = y; hand.t = t;
  }, { passive: true });
  if (run) go();

  return {
    get running() { return run; },
    toggle() { run = !run; last = 0; onstate(run); if (run) go(); },
    // for checks: advance n steps without waiting for the screen
    advance(n) { for (let i = 0; i < n; i++) step(1 / 60); show(); return { cells: g.N, dye: g.M, cell, error: gl.getError() }; },
    size: () => ({ cells: g.N, dye: g.M, cell })
  };
}
