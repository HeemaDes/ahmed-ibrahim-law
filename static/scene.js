/* المجسمات القانونية: ميزان العدالة، ملف القضية، كتاب الدستور. WebGL خالص بدون مكتبات. */
(() => {
  "use strict";
  /* ───────── مصفوفات ───────── */
  const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const X = (...m) => m.reduce(mul);
  const T = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
  const S = (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
  const RX = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
  const RY = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
  const RZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
  const persp = (f, asp, n, r) => { const t = 1 / Math.tan(f / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
  const look = (e, c) => { const z = norm(sub(e, c)), x = norm(cross([0, 1, 0], z)), y = cross(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]), -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]), -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]), 1]; };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => t * t * (3 - 2 * t);
  const soft = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const PI = Math.PI;

  /* ───────── أشكال ───────── */
  class Geo {
    constructor() { this.v = []; this.i = []; this.n = 0; }
    vert(p, n, u = 0, w = 0) { this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], u, w); return this.n++; }
    quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
    add(g, m = I) {
      const o = this.n;
      for (let k = 0; k < g.v.length; k += 8) {
        const [x, y, z, a, b, c, u, w] = g.v.slice(k, k + 8);
        this.vert([m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]],
          norm([m[0] * a + m[4] * b + m[8] * c, m[1] * a + m[5] * b + m[9] * c, m[2] * a + m[6] * b + m[10] * c]), u, w);
      }
      for (const q of g.i) this.i.push(q + o);
      return this;
    }
  }
  function lathe(p, seg = 56) {
    const g = new Geo(), ns = [];
    for (let k = 0; k < p.length - 1; k++) ns.push(norm([p[k + 1][1] - p[k][1], -(p[k + 1][0] - p[k][0]), 0]));
    const soft = (a, b) => a && b && a[0] * b[0] + a[1] * b[1] > .78 ? norm([a[0] + b[0], a[1] + b[1], 0]) : null;
    for (let k = 0; k < p.length - 1; k++) {
      const n0 = soft(ns[k - 1], ns[k]) || ns[k], n1 = soft(ns[k], ns[k + 1]) || ns[k], row = [];
      for (let s = 0; s <= seg; s++) {
        const a = s / seg * PI * 2, c = Math.cos(a), d = Math.sin(a);
        row.push([g.vert([p[k][0] * c, p[k][1], p[k][0] * d], [n0[0] * c, n0[1], n0[0] * d], s / seg, 0), g.vert([p[k + 1][0] * c, p[k + 1][1], p[k + 1][0] * d], [n1[0] * c, n1[1], n1[0] * d], s / seg, 1)]);
      }
      for (let s = 0; s < seg; s++) g.quad(row[s][0], row[s][1], row[s + 1][1], row[s + 1][0]);
    }
    return g;
  }
  // أنبوب على مسار في المستوى XY
  function tube(pts, r, seg = 12, closed = false) {
    const g = new Geo(), N = pts.length, rows = [];
    for (let k = 0; k < N; k++) {
      const a = pts[closed ? (k - 1 + N) % N : Math.max(0, k - 1)], b = pts[closed ? (k + 1) % N : Math.min(N - 1, k + 1)];
      const t = norm([b[0] - a[0], b[1] - a[1], 0]), n = [-t[1], t[0], 0], rad = typeof r === "function" ? r(k / (N - 1)) : r, row = [];
      for (let s = 0; s <= seg; s++) {
        const q = s / seg * PI * 2, c = Math.cos(q), d = Math.sin(q), nn = [n[0] * c, n[1] * c, d];
        row.push(g.vert([pts[k][0] + nn[0] * rad, pts[k][1] + nn[1] * rad, nn[2] * rad], nn, k / N, s / seg));
      }
      rows.push(row);
    }
    for (let k = 0; k < (closed ? N : N - 1); k++) for (let s = 0; s < seg; s++) { const m = (k + 1) % N; g.quad(rows[k][s], rows[m][s], rows[m][s + 1], rows[k][s + 1]); }
    return g;
  }
  const arc = (rx, ry, a0, a1, n) => Array.from({ length: n }, (_, k) => { const a = a0 + (a1 - a0) * k / (n - 1); return [Math.cos(a) * rx, Math.sin(a) * ry]; });
  const ring = (R, r, n = 28, seg = 10, ry = R) => tube(arc(R, ry, 0, PI * 2 * (1 - 1 / n), n), r, seg, true);
  function rbox(w, h, d, r) {
    const g = new Geo(), H = [w / 2, h / 2, d / 2];
    const axis = (s) => [-s, -s + r * .3, -s + r, s - r, s - r * .3, s];
    for (let f = 0; f < 6; f++) {
      const a = f >> 1, b = (a + 1) % 3, c = (a + 2) % 3, sg = f & 1 ? 1 : -1, B = axis(H[b]), C = axis(H[c]), id = [];
      for (const bv of B) for (const cv of C) {
        const p = []; p[a] = sg * H[a]; p[b] = bv; p[c] = cv;
        const inn = p.map((v, k) => clamp(v, -(H[k] - r), H[k] - r)), n = norm(sub(p, inn));
        id.push(g.vert(inn.map((v, k) => v + n[k] * r), n, bv / w + .5, cv / d + .5));
      }
      for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) g.quad(id[x * 6 + y], id[(x + 1) * 6 + y], id[(x + 1) * 6 + y + 1], id[x * 6 + y + 1]);
    }
    return g;
  }
  // مستطيل في XY، وجهه +Z
  function plane(w, h) {
    const g = new Geo(), n = [0, 0, 1];
    g.quad(g.vert([-w / 2, -h / 2, 0], n, 0, 1), g.vert([w / 2, -h / 2, 0], n, 1, 1), g.vert([w / 2, h / 2, 0], n, 1, 0), g.vert([-w / 2, h / 2, 0], n, 0, 0));
    return g;
  }

  /* ───────── الإضاءة والخامات ───────── */
  const VS = `#version 300 es
layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec2 u;
uniform mat4 uVP,uM;out vec3 vP,vN,vO;out vec2 vU;
void main(){vec4 w=uM*vec4(p,1.);vP=w.xyz;vN=mat3(uM)*n;vO=p;vU=u;gl_Position=uVP*w;}`;
  const FS = `#version 300 es
precision highp float;precision highp int;
in vec3 vP,vN,vO;in vec2 vU;out vec4 o;
uniform vec3 uEye,uCol;uniform float uMetal,uRough,uAlpha,uMood;uniform int uKind;uniform sampler2D uA,uB;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float aged(vec3 q,float f){float a=ns(q*.50),b=ns(q*1.7+2.2*a+4.),c=ns(q*4.6+1.6*b+9.),d=ns(q*17.+2.);
return .66+.36*a+.22*b+.10*(c-.5)+f*.075*(d-.5);}
float soft(vec3 d,vec3 L,vec2 sz,float b){vec3 X=normalize(cross(vec3(0,1,.001),L)),Y=cross(L,X);float z=dot(d,L);if(z<=0.02)return 0.;
vec2 q=abs(vec2(dot(d,X),dot(d,Y))/z);vec2 e=smoothstep(sz+b,sz-b*.6,q);return e.x*e.y;}
vec3 env(vec3 d,float r){float b=mix(.04,1.1,r);float k=1./(1.+b*1.5);
vec3 c=mix(vec3(.03,.017,.01),vec3(.26,.15,.085),smoothstep(-.5,1.,d.y));
c+=vec3(.20,.10,.05)*exp(-abs(d.y+.05)*7.)*.8;
c+=vec3(1.,.9,.74)*5.2*k*soft(d,normalize(vec3(-.55,.8,.62)),vec2(.5,.34),b);
c+=vec3(1.,.84,.62)*3.6*k*soft(d,normalize(vec3(.95,.22,.34)),vec2(.12,1.3),b);
c+=vec3(1.,.62,.34)*2.6*k*soft(d,normalize(vec3(-.93,.05,-.2)),vec2(.1,1.1),b);
c+=vec3(1.,.8,.58)*1.1*k*soft(d,normalize(vec3(.1,.15,1.)),vec2(.7,.22),b);
return c;}
vec3 irr(vec3 n){vec3 c=mix(vec3(.10,.06,.038),vec3(.34,.23,.15),n.y*.5+.5);
c+=vec3(1.,.9,.76)*1.5*max(0.,dot(n,normalize(vec3(-.55,.8,.62))));
c+=vec3(1.,.8,.58)*.55*max(0.,dot(n,normalize(vec3(.95,.22,.34))));
c+=vec3(1.,.82,.62)*.4*max(0.,dot(n,normalize(vec3(.1,.15,1.))));return c;}
vec3 tone(vec3 x){x*=.95;return pow(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.),vec3(1./2.2));}
void main(){
if(uKind==8){float r=length(vU-.5)*2.;float a=uAlpha*pow(max(0.,1.-r),1.7);o=vec4(0,0,0,a);return;}
if(uKind==12){vec4 t=texture(uA,vU);float a=t.a*(1.-smoothstep(uRough-.004,uRough+.012,t.r/max(t.a,.01)))*uAlpha;if(a<.01)discard;o=vec4(uCol*a,a);return;}
if(uKind==9){float r=length(vU-.5)*2.;float a=uAlpha*smoothstep(.12,.0,abs(r-.86));o=vec4(uCol*a,a*.2);return;}
vec3 N=normalize(vN),V=normalize(uEye-vP);if(dot(N,V)<0.)N=-N;
vec3 col=uCol;float metal=uMetal,rough=uRough,al=1.;vec3 glow=vec3(0);
if(uKind==1){float s=aged(vO*1.3+4.,1.);col=vec3(.098,.054,.032)*s*s;rough=.58;}
if(uKind==2){vec3 q=vO*46.;float a=ns(q);N=normalize(N+.16*(vec3(ns(q+vec3(.6,0,0)),ns(q+vec3(0,.6,0)),ns(q+vec3(0,0,.6)))-a));col*=.75+.5*ns(vO*5.);rough=.42;}
if(uKind==4){float l=ns(vec3(vO.x*3.,vO.y*140.,vO.z*3.));col*=.72+.36*l;}
if(uKind==5){vec4 t=texture(uA,vU);if(t.a<.03)discard;al=t.a;}
if(uKind==6){vec4 t=texture(uA,vU);float y=1.-vU.y,s=uRough;glow=pow(t.rgb,vec3(2.2))*uCol*mix(.16,1.,smoothstep(s+.03,s-.03,y));
glow+=vec3(1.,.72,.40)*1.3*exp(-abs(y-s)*46.)*step(.005,s)*step(s,.995);col=vec3(.01);rough=.06;}
if(uKind>14){float s=(vO.x*.8+vO.y*.55-uMetal)*10.;glow=vec3(1.,.80,.50)*exp(-s*s)*1.2;metal=uKind==15?1.:0.;}
if(uKind==7){vec4 t=gl_FrontFacing?texture(uA,vU):texture(uB,vec2(1.-vU.x,vU.y));col=pow(t.rgb,vec3(2.2));if(uCol.z<1.)col*=1.-uCol.z*(1.-smoothstep(uCol.x-uCol.y*.3,uCol.x+uCol.y,vU.x));rough=.8;}
if(uKind==14){vec2 q=vP.xy;float row=floor(q.y/.95);vec2 b=vec2(fract(q.x/2.3+.5*mod(row,2.))*2.3,fract(q.y/.95)*.95);
float j=max(smoothstep(.035,.0,min(b.x,2.3-b.x)),smoothstep(.035,.0,min(b.y,.95-b.y)));float g=exp(-q.x*q.x/60.-(q.y-1.9)*(q.y-1.9)/9.);
vec3 c=vec3(.215,.122,.064)*g*(1.-.4*j)*(.9+.12*h3(vec3(floor(q.x/2.3+.5*mod(row,2.)),row,3.))+.12*ns(vec3(q*3.,row)))*uMood*uAlpha;o=vec4(c,c.r);return;}
if(uKind==10){float a=ns(vP*vec3(1.5,.8,1.5)+2.6*ns(vP*1.9)),ve=pow(1.-abs(2.*a-1.),9.);float st=.90+.16*ns(vP*vec3(7.,3.,7.))-.13*ve;
float k=max(dot(N,normalize(vec3(-.66,.40,.64))),0.),rm=pow(max(dot(N,normalize(vec3(.96,.10,-.22))),0.),1.5);
float ao=mix(1.,vU.x,uRough),hg=mix(.13,1.,smoothstep(6.4,.6,vP.y)),sd=mix(.30,1.,exp(-vP.x*vP.x/60.));
if(uMetal>.1)ao*=1.-.55*smoothstep(.022,.004,abs(fract(vP.x/uMetal+.5)-.5)*uMetal);
vec3 c=mix(vec3(.105,.058,.034),vec3(.235,.145,.088),uRough)*st*ao*(vec3(.12,.080,.056)+vec3(1.,.82,.60)*(.98*k+.06*max(N.y,0.))+vec3(1.,.50,.22)*.75*rm);
o=vec4(tone(c*hg*sd*mix(.35,1.,uMood)),1.)*uAlpha;return;}
if(uKind==11){vec2 q=vP.xz;float fade=uAlpha*smoothstep(1.,.25,length(q/vec2(13.,q.y<0.?15.:9.)));float solid=max(fade,uAlpha*smoothstep(-.5,-3.,q.y));
vec2 z=vec2(4.4,2.5),g=q/z+vec2(.5,.36);g.x+=.5*mod(floor(g.y),2.);vec2 id=floor(g),fr=fract(g),e=min(fr,1.-fr)*z;float px=max(length(dFdx(q)),length(dFdy(q))),lo=smoothstep(.4,.03,px);
float k=h3(vec3(id+20.,1.)),wear=ns(vec3(q*2.6,3.)),chip=ns(vec3(q*8.,7.)),j=min(e.x,e.y)-.018*wear*wear-.012*chip*chip;
float s=aged(vec3(q.x*.8+k*9.,k*37.,q.y*.8),lo);
vec3 base=vec3(.160,.091,.054)*s*s*(.88+.24*k)*mix(.76,1.,smoothstep(-.02,.42,j+.14*(wear-.5)));
base*=1.-.66*lo*smoothstep(px*.8+.010,px*.1-.004,j);base+=vec3(.024,.015,.009)*lo*smoothstep(.040,.018,abs(j-.028));
vec3 E=normalize(uEye-vP),R=reflect(-E,vec3(0,1,0));vec2 lp=q-vec2(-.6,.6);float pool=.40+.84*exp(-dot(lp,lp)/28.);
vec3 c=base*vec3(1.,.89,.75)*1.22*pool+env(R,.9)*.008*(1.+4.*pow(1.-max(E.y,0.),4.));
c=c*mix(1.,.55,smoothstep(-2.,-6.,q.y))+vec3(.085,.044,.020)*smoothstep(-6.09,-6.17,q.y);
o=vec4(tone(c*mix(.35,1.,uMood))*fade+vec3(.086,.056,.038)*max(solid-fade,0.),solid);return;}
if(metal>.5)rough+=.05*ns(vO*30.);
float nv=max(dot(N,V),0.);vec3 R=reflect(-V,N);vec3 F0=mix(vec3(.045),col,metal);
vec3 F=F0+(max(vec3(1.-rough),F0)-F0)*pow(1.-nv,5.);
vec3 c=(env(R,rough)*F+(1.-metal)*col*irr(N)*(1.-F))*mix(.62,1.,uMood)+glow;
o=vec4(tone(c)*al,1.)*vec4(1,1,1,al)*uAlpha;}`;

  const BRASS = { col: [.86, .56, .27], metal: 1, rough: .17 }, OLD = { col: [.52, .31, .15], metal: 1, rough: .3 };
  const STEEL = { col: [.62, .59, .56], metal: 1, rough: .16 }, MARBLE = { kind: 1, col: [0, 0, 0] }, SEAL = { col: [.17, .018, .014], rough: .28 };
  const PAPER = { col: [.80, .68, .50], rough: .8 }, EDGE = { kind: 4, col: [.74, .60, .42], rough: .85 };
  const LEATHER = (c) => ({ kind: 2, col: c });

  /* ───────── المسرح ───────── */
  class Stage {
    constructor(canvas, build, opt) {
      const gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: "low-power" });
      if (!gl) throw new Error("no webgl2");
      this.c = canvas; this.gl = gl; this.opt = opt;
      const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
      const p = this.p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      gl.useProgram(p);
      this.u = {};
      for (const k of ["uVP", "uM", "uEye", "uCol", "uMetal", "uRough", "uAlpha", "uKind", "uMood", "uA", "uB"]) this.u[k] = gl.getUniformLocation(p, k);
      gl.uniform1i(this.u.uA, 0); gl.uniform1i(this.u.uB, 1);
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      this.scene = build(this);
      this.seen = false; this.on = true;
      this.ro = new ResizeObserver(() => { this.size(); this.once(); }); this.ro.observe(canvas);
      this.io = new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; this.wake(); }, { rootMargin: "80px" }); this.io.observe(canvas);
      canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.dead = true; });
      this.size(); this.once();
    }
    size() {
      const area = this.c.clientWidth * this.c.clientHeight, d = Math.min(devicePixelRatio || 1, area > 7e5 ? 1.6 : 2), cs = getComputedStyle(this.c);
      this.css = (k, v) => { const n = parseFloat(cs.getPropertyValue(k)); return Number.isFinite(n) ? n : v; };
      const w = Math.round(this.c.clientWidth * d), h = Math.round(this.c.clientHeight * d);
      if (w && h && (w !== this.c.width || h !== this.c.height)) { this.c.width = w; this.c.height = h; }
    }
    mesh(g, dynamic) {
      const gl = this.gl, vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g.v), dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(g.i), gl.STATIC_DRAW);
      [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 32, o); });
      return { vao, vb, count: g.i.length };
    }
    update(m, v) { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, v); }
    tex(w, h, paint, pre = false) {
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      const x = c.getContext("2d"); x.direction = "rtl"; x.textAlign = "center"; paint(x, w, h);
      const gl = this.gl, t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pre);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const an = gl.getExtension("EXT_texture_filter_anisotropic"); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      return t;
    }
    shift(x, y) { this.sx = x; this.sy = y; }
    // شفافية مؤقتة لكل ما يُرسم داخل الدالة
    fade(v, fn) { if (v < .01) return; const d = this.dim || 1; this.dim = d * Math.min(1, v); fn(); this.dim = d; }
    // إضاءة كاملة لما يُرسم داخل الدالة حتى لو كانت القاعة معتمة
    lit(v, fn) { const gl = this.gl; gl.uniform1f(this.u.uMood, Math.max(v, this.mood ?? 1)); fn(); gl.uniform1f(this.u.uMood, this.mood ?? 1); }
    camera(eye, at, fov) { this.eye = eye; this.at = at; this.fov = fov; }
    draw(mesh, model, m, alpha = 1) {
      const gl = this.gl, u = this.u;
      gl.uniformMatrix4fv(u.uM, false, this.world ? mul(this.world, model) : model); gl.uniform3fv(u.uCol, m.col || [1, 1, 1]);
      gl.uniform1f(u.uMetal, m.metal || 0); gl.uniform1f(u.uRough, m.rough ?? .5); gl.uniform1f(u.uAlpha, alpha * (this.dim || 1)); gl.uniform1i(u.uKind, m.kind || 0);
      if (m.a) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, m.a); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, m.b || m.a); }
      const flat = m.kind === 8 || m.kind === 9 || m.kind === 11;
      if (flat) gl.depthMask(false);
      gl.bindVertexArray(mesh.vao); gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0);
      if (flat) gl.depthMask(true);
    }
    render(t, dt) {
      const gl = this.gl, w = this.c.width, h = this.c.height;
      if (!w || !h || this.dead) return false;
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const asp = w / h; this.scene.frame?.(asp);
      const P = this.lens = persp(this.fov, asp, .1, 60); P[8] -= this.sx || 0; P[9] -= this.sy || 0;
      gl.uniformMatrix4fv(this.u.uVP, false, mul(P, look(this.eye, this.at))); gl.uniform3fv(this.u.uEye, this.eye); gl.uniform1f(this.u.uMood, this.mood ?? 1);
      this.scene.paint();
      return true;
    }
    // منظور معماري: خطوط الأعمدة تظل رأسية مهما مالت الكاميرا، والأفق في مكانه
    level(turn, fn) {
      const e = this.eye, a = this.at, P = this.lens.slice();
      P[9] -= P[5] * (e[1] - a[1]) / Math.hypot(a[0] - e[0], a[2] - e[2]);
      this.turned(turn, fn, mul(P, look(e, [a[0], e[1], a[2]])));
    }
    // يدير كل ما يُرسم داخل الدالة حول المحور الرأسي
    turned(turn, fn, view = mul(this.lens, look(this.eye, this.at))) {
      const gl = this.gl, u = this.u, e = this.eye, c = Math.cos(turn), s = Math.sin(turn);
      gl.uniformMatrix4fv(u.uVP, false, mul(view, RY(turn))); gl.uniform3fv(u.uEye, [e[0] * c - e[2] * s, e[1], e[0] * s + e[2] * c]); fn();
      gl.uniformMatrix4fv(u.uVP, false, mul(this.lens, look(e, this.at))); gl.uniform3fv(u.uEye, e);
    }
    once() { this.render(performance.now() / 1000, 0); }
    wake() {
      if (this.running || !this.seen || this.dead || !this.on) return;
      this.running = true; this.last = 0;
      const tick = (ms) => {
        if (!this.seen || this.dead || !this.on) { this.running = false; return; }
        const dt = this.last ? Math.min((ms - this.last) / 1000, .25) : .016;
        this.last = ms;
        // خطوات صغيرة ثابتة حتى تظل الفيزياء مستقرة مهما كان معدل الإطارات
        this.scene.sim && (() => { let left = dt; while (left > 0) { const s = Math.min(left, 1 / 90); this.scene.sim(s); left -= s; } })();
        this.render(ms / 1000, dt);
        if (this.scene.idle?.()) { this.running = false; return; }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
    setMotion(on) { this.on = on; if (!on) this.scene.still?.(); on ? this.wake() : this.once(); }
    destroy() { this.dead = true; this.ro.disconnect(); this.io.disconnect(); this.gl.getExtension("WEBGL_lose_context")?.loseContext(); }
  }

  const HEAD = () => getComputedStyle(document.documentElement).getPropertyValue("--f-head") || "serif";
  function wrapText(x, text, cx, y, width, lh, max = 99) {
    const words = String(text).split(/\s+/); let line = "", n = 0;
    for (const w of words) {
      const next = line ? line + " " + w : w;
      if (x.measureText(next).width > width && line) { x.fillText(line, cx, y); y += lh; line = w; if (++n >= max) return y; } else line = next;
    }
    if (line) { x.fillText(line, cx, y); y += lh; }
    return y;
  }

  // ختم الشمع وعليه الميزان
  const WAX = () => lathe([[0, 0], [.105, 0], [.12, .014], [.112, .032], [.088, .036], [.082, .026], [0, .026]], 40);
  const MARK = (st) => st.tex(160, 160, (x) => { x.strokeStyle = x.fillStyle = "#fff"; x.lineWidth = 7; x.lineCap = "round"; x.beginPath(); x.moveTo(80, 36); x.lineTo(80, 116); x.moveTo(56, 118); x.lineTo(104, 118); x.moveTo(36, 50); x.lineTo(124, 50); x.stroke(); for (const q of [36, 124]) { x.beginPath(); x.arc(q, 80, 17, 0, PI); x.fill(); } });

  // ── الحبر والقلم: مشتركان بين العقد وملف القضية ──
  const INK = (st, TW, TH, strokes, width = 6.5) => {
    const pts = []; let len = 0;
    strokes.forEach((q) => q.forEach((p, k) => { if (k) len += Math.hypot(p[0] - q[k - 1][0], p[1] - q[k - 1][1]); else if (pts.length) len += 46; pts.push([p[0], p[1], len, k > 0]); }));
    const tex = st.tex(TW, TH, (x) => { x.lineWidth = width; x.lineCap = "round"; pts.forEach((p, k) => { if (!p[3]) return; x.strokeStyle = `rgb(${8 + Math.round(p[2] / len * 235)},0,0)`; x.beginPath(); x.moveTo(pts[k - 1][0], pts[k - 1][1]); x.lineTo(p[0], p[1]); x.stroke(); }); }, true);
    return { tex, tip(q) { const L = q * len; let k = 1; while (k < pts.length - 1 && pts[k][2] < L) k++; const a = pts[k - 1], b = pts[k], f = clamp((L - a[2]) / Math.max(1e-3, b[2] - a[2])); return [(a[0] + (b[0] - a[0]) * f) / TW - .5, (a[1] + (b[1] - a[1]) * f) / TH - .5, b[3] ? 0 : Math.sin(f * PI)]; } };
  };
  const words = (x1, x0, y, seed) => { const out = []; let x = x1, k = 0; while (x > x0 + 50) { const len = Math.min(x - x0, 90 + 90 * Math.abs(Math.sin(seed + k * 2.3))), q = []; for (let d = 0; d <= len; d += 5) q.push([x - d + 5 * Math.sin(d / 8), y + 9 * Math.sin((d + seed * 40) / 9) - 20 * Math.max(0, Math.sin((d + k * 47 + seed * 13) / 27)) ** 6 + 14 * Math.max(0, Math.sin((d + k * 29) / 36)) ** 4]); out.push(q); x -= len + 30; k++; } return out; };
  const sign = (x1, y, w, h, seed) => { const q = []; for (let k = 0; k <= 70; k++) { const t = k / 70; q.push([x1 - w * t + w * .07 * Math.sin(t * 24 + seed), y - h * (.55 * Math.sin(t * 13 + seed) + .4 * Math.sin(t * 29)) * (1 - t * .45)]); } for (let k = 1; k <= 24; k++) { const t = k / 24; q.push([x1 - w + w * .95 * t, y + h * (.25 + .5 * Math.sin(t * PI * .9))]); } return q; };
  const PEN = (st) => {
    const mNib = st.mesh(lathe([[0, 0], [.008, .01], [.034, .13], [.038, .19], [.03, .2]], 24)), mGrip = st.mesh(lathe([[.036, .19], [.05, .3], [.058, .46], [.066, .48], [.074, .75], [.072, 1.12], [.058, 1.36], [.03, 1.4], [0, 1.41]], 32));
    const mTrim = st.mesh(new Geo().add(lathe([[.058, .455], [.07, .46], [.071, .49], [.06, .495]], 32)).add(lathe([[.073, .8], [.079, .805], [.079, .835], [.073, .84]], 32)).add(rbox(.02, .4, .018, .006), T(0, 1.06, .082)).add(lathe([[.05, 1.37], [.056, 1.375], [.05, 1.395], [.03, 1.4]], 24)));
    const LACQUER = { col: [.055, .018, .010], rough: .1 };
    return (m) => { st.draw(mNib, m, BRASS); st.draw(mGrip, m, LACQUER); st.draw(mTrim, m, BRASS); };
  };

  /* ───────── ١) ميزان العدالة ───────── */
  function scales(st) {
    const base = lathe([[0, 0], [1.0, 0], [1.05, .03], [1.05, .1], [1.0, .14], [.9, .16], [.88, .2], [.86, .25], [.7, .29], [.5, .34], [.34, .44], [.22, .6], [.15, .78], [.15, .82], [.24, .86], [.26, .91], [.24, .96], [.14, 1.0], [.12, 1.08], [.105, 1.3], [.092, 2.0], [.085, 2.62], [.1, 2.68], [.19, 2.72], [.215, 2.79], [.19, 2.86], [.1, 2.9], [.08, 2.98], [.08, 3.36], [.14, 3.42], [.17, 3.5], [.16, 3.58], [.1, 3.65], [.055, 3.7], [.05, 3.75], [.085, 3.8], [.09, 3.85], [.06, 3.91], [.02, 4.02], [0, 4.12]]);
    const wood = lathe([[0, -.26], [1.24, -.26], [1.3, -.22], [1.3, -.12], [1.22, -.06], [1.14, -.02], [1.1, 0], [0, 0]]);
    // العاتق
    const beam = new Geo(), L = 1.78;
    for (const s of [-1, 1]) {
      const pts = Array.from({ length: 40 }, (_, k) => { const q = k / 39; return [s * L * q, .16 * Math.sin(q * PI) * (1 - q * .3) - .02 * q]; });
      beam.add(tube(pts, (q) => .075 - .042 * q, 14));
      beam.add(tube(arc(.1, .1, -PI * .5, PI * .95, 18).map(([x, y]) => [s * (L + x * .9), y + .08]), .026, 10));
      beam.add(ring(.055, .018, 18, 8), T(s * L, -.045, 0));
      const curl = Array.from({ length: 30 }, (_, k) => { const q = k / 29, a = q * PI * 2.6, r = .16 * (1 - q * .8); return [s * (.42 + Math.cos(a) * r), -.02 - Math.sin(a) * r * .9]; });
      beam.add(tube(curl, (q) => .026 - .012 * q, 8));
    }
    beam.add(lathe([[0, -.13], [.17, -.13], [.21, -.1], [.21, .1], [.17, .13], [0, .13]], 40), RX(PI / 2));
    beam.add(lathe([[0, .13], [.09, .13], [.09, .17], [.05, .2], [0, .2]], 30), RX(PI / 2));
    // لسان الميزان ومدرّجه: يستقر في المنتصف حين يعتدل
    beam.add(tube([[0, -.1], [0, -.3], [0, -.5], [0, -.7]], (q) => .02 - .013 * q, 8), T(0, 0, .2));
    base.add(tube(arc(.76, .76, -PI / 2 - .34, -PI / 2 + .34, 26), .013, 8), T(0, 3.22, .2)).add(rbox(.035, .035, .16, .008), T(0, 2.46, .13));
    for (let k = -3; k <= 3; k++) base.add(rbox(.012, k ? .05 : .085, .014, .003), X(T(0, 3.22, .2), RZ(k * .1), T(0, -.79, 0)));
    // الكفة وسلاسلها
    const pan = new Geo(), D = 1.7, PK = 1.17, PR = .66 * PK;
    pan.add(lathe([[0, -D - .15], [.2, -D - .145], [.42, -D - .1], [.58, -D - .03], [.66, -D + .05], [.695, -D + .06], [.695, -D + .085], [.65, -D + .085], [.56, -D + .005], [.4, -D - .06], [.2, -D - .1], [0, -D - .105]].map(([x, y]) => [x * PK, y])));
    pan.add(lathe([[0, -D - .15], [.05, -D - .16], [.06, -D - .2], [.03, -D - .24], [0, -D - .25]], 24));
    pan.add(ring(.05, .016, 18, 8), T(0, -.1, 0));
    pan.add(lathe([[0, -.2], [.035, -.2], [.06, -.17], [.06, -.15], [.02, -.13], [0, -.13]], 20));
    for (let k = 0; k < 3; k++) {
      const a = k / 3 * PI * 2 + .5, top = [Math.cos(a) * .04, -.17, Math.sin(a) * .04], end = [Math.cos(a) * PR, -D + .08, Math.sin(a) * PR];
      const d = sub(end, top), len = Math.hypot(...d), n = 21, tilt = Math.atan2(Math.hypot(d[0], d[2]), -d[1]);
      const link = ring(.022, .0085, 12, 6, .046);
      for (let q = 0; q < n; q++) { const f = (q + .5) / n; pan.add(link, X(T(top[0] + d[0] * f, top[1] + d[1] * f, top[2] + d[2] * f), RY(-a), RZ(tilt), RY(q % 2 ? PI / 2 : 0), S(1, len / n / .078, 1))); }
      pan.add(ring(.035, .012, 14, 6), X(T(end[0], end[1] + .01, end[2]), RY(-a)));
    }
    const mBase = st.mesh(base), mFoot = st.mesh(wood), mBeam = st.mesh(beam), mPan = st.mesh(pan), mPlane = st.mesh(plane(1, 1));

    // كتب القانون على الكفة اليسرى (ثابتة)
    const cover = st.mesh(new Geo().add(rbox(.74, .028, .54, .012), T(0, .085, 0)).add(rbox(.74, .028, .54, .012), T(0, -.085, 0)).add(rbox(.03, .198, .54, .014), T(-.365, 0, 0)));
    const pages = st.mesh(rbox(.69, .145, .5, .006));
    const spine = (txt) => st.tex(512, 160, (x, w, h) => { x.fillStyle = "#fff"; x.font = `700 74px ${HEAD()}`; x.textBaseline = "middle"; x.fillText(txt, w / 2, h / 2 + 4); x.fillRect(24, 10, w - 48, 5); x.fillRect(24, h - 15, w - 48, 5); });
    const FOIL = { kind: 5, col: [.80, .50, .21], rough: .34 }, tCode = spine("الدستور");
    // كتاب القانون الخاص بالقضية: يقف فوق الدستور وغلافه للزائر
    const BW = .5, BH = .66, BD = .15;
    const mBack = st.mesh(new Geo().add(rbox(BW, BH, .024, .01), T(0, 0, -BD / 2)).add(rbox(.026, BH, BD + .022, .012), T(BW / 2 - .012, 0, 0)));
    const mLid = st.mesh(rbox(BW, BH, .024, .01)), mLeaf = st.mesh(rbox(BW - .05, BH - .045, BD - .02, .005));
    // ورقة من خمس شرائح حتى تنثني وهي تُقلب
    const LW = BW - .055, LH = BH - .05, LN = 5;
    const strips = Array.from({ length: LN }, (_, k) => { const g = new Geo(), n = [0, 0, 1], x0 = -LW / LN, u1 = 1 - k / LN, u0 = 1 - (k + 1) / LN; g.quad(g.vert([x0, -LH / 2, 0], n, u0, 1), g.vert([0, -LH / 2, 0], n, u1, 1), g.vert([0, LH / 2, 0], n, u1, 0), g.vert([x0, LH / 2, 0], n, u0, 0)); return st.mesh(g); });
    const PGW = 560, PGH = Math.round(PGW * LH / LW);
    const paper = (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, "#e6d3ae"); g.addColorStop(.75, "#efe0c0"); g.addColorStop(1, "#c9ae80"); x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = "rgba(150,96,44,.75)"; x.lineWidth = 3; x.strokeRect(30, 30, w - 60, h - 60); };
    const tLines = st.tex(PGW, PGH, (x, w, h) => { paper(x, w, h); x.fillStyle = "rgba(74,42,20,.42)"; for (let k = 0; k < 15; k++) { const d = [0, 24, 0, 60, 12][k % 5]; x.fillRect(74 + d, 92 + k * (h - 170) / 14, w - 148 - d, 8); } });
    const tBlank = st.tex(PGW, PGH, paper);
    // رسم مذهّب للحل الذي يخرج من الكتاب
    const ICON = {
      cuffs: (x) => { x.beginPath(); x.arc(0, -96, 58, 0, 7); x.stroke(); x.beginPath(); x.moveTo(0, -38); x.lineTo(0, 150); x.moveTo(0, 146); x.lineTo(46, 146); x.moveTo(0, 104); x.lineTo(34, 104); x.stroke(); },
      lock: (x) => { x.beginPath(); x.moveTo(0, -146); x.quadraticCurveTo(58, -112, 118, -132); x.bezierCurveTo(124, 10, 82, 104, 0, 156); x.bezierCurveTo(-82, 104, -124, 10, -118, -132); x.quadraticCurveTo(-58, -112, 0, -146); x.stroke(); x.lineWidth *= .72; x.beginPath(); x.moveTo(0, -84); x.lineTo(0, 78); x.moveTo(-30, 80); x.lineTo(30, 80); x.moveTo(-62, -56); x.lineTo(62, -56); for (const k of [-62, 62]) { x.moveTo(k, -56); x.lineTo(k - 26, 6); x.moveTo(k, -56); x.lineTo(k + 26, 6); x.moveTo(k + 28, 6); x.arc(k, 6, 28, 0, PI); } x.stroke(); },
      contract: (x) => { x.beginPath(); x.moveTo(0, 150); x.bezierCurveTo(-16, 84, -66, 44, -54, -14); x.lineTo(-34, -62); x.lineTo(34, -62); x.lineTo(54, -14); x.bezierCurveTo(66, 44, 16, 84, 0, 150); x.stroke(); x.beginPath(); x.moveTo(0, 128); x.lineTo(0, 30); x.stroke(); x.beginPath(); x.arc(0, 14, 13, 0, 7); x.stroke(); x.strokeRect(-40, -96, 80, 34); x.beginPath(); x.moveTo(-32, -100); x.lineTo(-32, -148); x.moveTo(32, -100); x.lineTo(32, -148); x.stroke(); },
      home: (x) => { x.beginPath(); x.moveTo(-128, 0); x.lineTo(0, -118); x.lineTo(128, 0); x.moveTo(-96, -22); x.lineTo(-96, 126); x.lineTo(96, 126); x.lineTo(96, -22); x.stroke(); x.strokeRect(-34, 10, 68, 72); x.beginPath(); x.moveTo(0, 10); x.lineTo(0, 82); x.moveTo(-34, 46); x.lineTo(34, 46); x.stroke(); },
    };
    const emblem = new Map(), verses = new Map();
    const emblemOf = (key) => { if (!emblem.has(key)) emblem.set(key, st.tex(PGW, PGH, (x, w, h) => { paper(x, w, h); x.save(); x.translate(w / 2, h / 2); x.scale(1.3, 1.3); x.strokeStyle = x.fillStyle = "#7d3f10"; x.lineWidth = 15; x.lineCap = x.lineJoin = "round"; ICON[key](x); x.restore(); })); return emblem.get(key); };
    // العبارة تُكتب من اليمين إلى اليسار: قناة اللون تحمل ترتيب الكتابة
    const verse = (text) => {
      if (!verses.has(text)) verses.set(text, st.tex(PGW, PGH, (x, w, h) => {
        const words = String(text).split(/\s+/).filter(Boolean); let size = 128, lines;
        for (; size > 44; size -= 4) { x.font = `700 ${size}px ${HEAD()}`; lines = []; for (const t of words) { const n = lines.length ? lines[lines.length - 1] + " " + t : t; if (lines.length && x.measureText(n).width <= w - 128) lines[lines.length - 1] = n; else lines.push(t); } if (lines.length * size * 1.5 < h - 170 && lines.every((t) => x.measureText(t).width <= w - 110)) break; }
        x.textBaseline = "middle"; const lh = size * 1.5, y0 = h / 2 - (lines.length - 1) * lh / 2, all = lines.length;
        lines.forEach((t, k) => { const g = x.createLinearGradient(w - 60, 0, 60, 0), c = (q) => `rgb(${8 + Math.round((k + q) / all * 235)},0,0)`; g.addColorStop(0, c(0)); g.addColorStop(1, c(1)); x.fillStyle = g; x.fillText(t, w / 2, y0 + k * lh); });
      }, true));
      return verses.get(text);
    };
    const covers = new Map();
    const face = (name) => {
      if (!covers.has(name)) covers.set(name, st.tex(400, 528, (x, w, h) => {
        x.fillStyle = x.strokeStyle = "#fff"; x.lineWidth = 7; x.strokeRect(24, 24, w - 48, h - 48); x.lineWidth = 2.5; x.strokeRect(38, 38, w - 76, h - 76);
        x.lineWidth = 7; x.lineCap = "round"; const cx = w / 2;
        x.beginPath(); x.moveTo(cx, 82); x.lineTo(cx, 172); x.moveTo(cx - 34, 172); x.lineTo(cx + 34, 172); x.moveTo(cx - 62, 100); x.lineTo(cx + 62, 100); x.stroke();
        for (const q of [-62, 62]) { x.lineWidth = 3.5; x.beginPath(); x.moveTo(cx + q, 100); x.lineTo(cx + q - 24, 142); x.moveTo(cx + q, 100); x.lineTo(cx + q + 24, 142); x.stroke(); x.beginPath(); x.arc(cx + q, 142, 24, 0, PI); x.fill(); }
        const words = String(name).split(/\s+/), size = words.length > 4 ? 56 : 68, lh = size * 1.28; x.font = `700 ${size}px ${HEAD()}`; x.textBaseline = "middle";
        const lines = []; for (const word of words) { const t = lines.length ? lines[lines.length - 1] + " " + word : word; if (lines.length && x.measureText(t).width <= w - 104) lines[lines.length - 1] = t; else lines.push(word); }
        const y0 = 342 - (lines.length - 1) * lh / 2; lines.slice(0, 5).forEach((t, k) => x.fillText(t, cx, y0 + k * lh, w - 96));
      }));
      return covers.get(name);
    };

    // ما يوضع على الكفة اليمنى
    // كل قضية تُرسم بحالتها: r = 0 قبل عودة التوازن، و1 بعد الحل
    const CR = .235;
    const jawFix = st.mesh(new Geo().add(tube(arc(CR, CR, -PI * 1.02, .1, 34), .021, 10), T(0, 0, .036)).add(tube(arc(CR, CR, -PI * 1.02, .1, 34), .021, 10), T(0, 0, -.036))
      .add(rbox(.13, .21, .115, .03), T(-CR - .012, -.02, 0)).add(lathe([[0, -.066], [.036, -.066], [.036, .066], [0, .066]], 20), X(T(CR, .02, 0), RX(PI / 2)))
      .add(lathe([[0, 0], [.024, 0], [.024, .012], [.012, .012], [.012, .002], [0, .002]], 18), X(T(-CR - .012, -.045, .057), RX(PI / 2))));
    const jaw = st.mesh(new Geo().add(tube(arc(CR, CR, .06, PI * .97, 34), (q) => .024 - .007 * q, 12), T(-CR, -.02, 0)));
    const chain = new Geo(); for (let k = 0; k < 3; k++) chain.add(ring(.03, .0105, 14, 6, .046), X(T((k - 1) * .064, 0, 0), RZ(PI / 2), RY(k % 2 ? PI / 2 : .25)));
    const mChain = st.mesh(chain);
    // المفتاح يخرج من كتاب القانون، يدخل القفل ويدور، فينفتح القيد في حركة واحدة متصلة
    const mKey = st.mesh(new Geo().add(ring(.088, .0165, 34, 12), X(T(0, 0, .4), RX(PI / 2))).add(tube([[0, 0], [0, .1], [0, .2], [0, .32]], .0165, 14), RX(PI / 2)).add(rbox(.062, .02, .05, .006), T(.036, 0, .025)).add(rbox(.045, .02, .024, .005), T(.028, 0, .078)).add(lathe([[0, -.02], [.03, -.02], [.034, 0], [.03, .02], [0, .02]], 22), X(T(0, 0, .3), RX(PI / 2))));
    const drawCuffs = (m, s, carry) => {
      const q = s.r, shut = ease(clamp(s.hit / .14)), into = soft(clamp(q / .17)), turn = soft(clamp((q - .12) / .22)), lay = soft(clamp((q - .5) / .5));
      const open = (k) => soft(clamp((q - .26 - k * .09) / .52));
      [[1, -.46 - lay * .05, .1, 0], [-1, -.56 - lay * .16, -.05, 1]].forEach(([d, tilt, spin, k]) => {
        const c = X(m, T(d * .355, .245 - lay * .02, k ? .03 : -.03), RX(tilt), RZ(spin + d * lay * -.06), S(d, 1, 1));
        st.draw(jawFix, c, STEEL); st.draw(jaw, X(c, T(CR, .02, 0), RZ(-(open(k) * .86 + (1 - shut) * .55))), STEEL);
        if (!k && s.g > 0) { const hole = X(c, T(-CR - .012, -.045, .02 + (1 - into) * .34), RZ(-PI / 2 * (1 - turn))); st.draw(mKey, carry(hole, s.g, { spin: 2.6, tip: -1.25, big: 1.5 }), BRASS); }
      });
      st.draw(mChain, X(m, T(0, .19 - lay * .02, .06), RX(-.5), S(.86)), STEEL);
    };

    // قفل: عند الاختراق ينخلع قوسه ويدور بعيدًا، ثم يخرج من كتاب القانون درع عليه الميزان، يستقر على وجه القفل فيُغلق
    const IRON = { col: [.30, .235, .185], metal: 1, rough: .27 };
    const mLock = st.mesh(rbox(.66, .54, .22, .06)), mBands = st.mesh(new Geo().add(rbox(.672, .034, .234, .012), T(0, .205, 0)).add(rbox(.672, .034, .234, .012), T(0, -.205, 0)).add(lathe([[0, 0], [.095, 0], [.095, .012], [.078, .02], [.07, .012], [0, .012]], 40), X(T(0, 0, .11), RX(PI / 2))));
    const bow = [[-.19, -.2], [-.19, -.1], [-.19, 0], [-.19, .1], ...arc(.19, .2, PI, 0, 22).map(([x, y]) => [x, y + .12]), [.19, .1], [.19, 0], [.19, -.1], [.19, -.2], [.19, -.32], [.19, -.44]];
    const mBow = st.mesh(new Geo().add(tube(bow, .045, 16), T(-.19, 0, 0)));
    const tHole = st.tex(64, 64, (x) => { x.fillStyle = "#fff"; x.beginPath(); x.arc(32, 24, 12, 0, 7); x.fill(); x.beginPath(); x.moveTo(27, 28); x.lineTo(37, 28); x.lineTo(42, 54); x.lineTo(22, 54); x.fill(); });
    const [mField, mRim] = (() => {
      const half = [], mixp = (P, q) => { while (P.length > 1) P = P.slice(1).map((b, k) => [P[k][0] + (b[0] - P[k][0]) * q, P[k][1] + (b[1] - P[k][1]) * q]); return P[0]; };
      for (let k = 0; k < 10; k++) half.push(mixp([[0, .222], [.1, .168], [.212, .206]], k / 10));
      for (let k = 0; k <= 20; k++) half.push(mixp([[.212, .206], [.226, -.02], [.145, -.175], [0, -.285]], k / 20));
      const out = [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])], N = out.length;
      // سطح محدّب يتبع حدود الدرع: كل مقطع [البعد من المركز، الارتفاع]
      const relief = (g, prof) => {
        const side = out.map((o, k) => { const a = out[(k + N - 1) % N], b = out[(k + 1) % N], d = norm([b[0] - a[0], b[1] - a[1], 0]), n = [-d[1], d[0]], far = o[0] * n[0] + o[1] * n[1]; return prof.slice(1).map((p, j) => { const dl = (p[0] - prof[j][0]) * far, dz = p[1] - prof[j][1]; return norm([-dz * n[0], -dz * n[1], dl]); }); });
        const blend = (a, b) => (a && b && a[0] * b[0] + a[1] * b[1] + a[2] * b[2] > .8 ? norm([a[0] + b[0], a[1] + b[1], a[2] + b[2]]) : null);
        for (let j = 0; j < prof.length - 1; j++) {
          const id = out.map((o, k) => [[j, blend(side[k][j - 1], side[k][j])], [j + 1, blend(side[k][j], side[k][j + 1])]].map(([p, n]) => g.vert([o[0] * prof[p][0], o[1] * prof[p][0], prof[p][1]], n || side[k][j])));
          for (let k = 0; k < N; k++) { const m = (k + 1) % N; g.quad(id[k][0], id[k][1], id[m][1], id[m][0]); }
        }
        return g;
      };
      const field = new Geo(), rim = relief(new Geo(), [[.76, .022], [.785, .046], [.83, .060], [.89, .064], [.95, .054], [1, .030], [1, -.014]]);
      const rows = [0, .3, .6, .82].map((f) => out.map(([x, y]) => field.vert([x * f, y * f, .050 - .45 * f * f * (x * x + y * y)], norm([.9 * x * f, .9 * y * f, 1]))));
      for (let j = 0; j < 3; j++) for (let k = 0; k < N; k++) { const m = (k + 1) % N; field.quad(rows[j][k], rows[j + 1][k], rows[j + 1][m], rows[j][m]); }
      const back = [0, 0, -1], mid = rim.vert([0, 0, -.014], back), id = out.map((o) => rim.vert([o[0], o[1], -.014], back)); id.forEach((a, k) => rim.i.push(mid, a, id[(k + 1) % N]));
      const Z = T(0, 0, .056), arm = .094;
      rim.add(tube([[0, -.125], [0, 0], [0, .105]], .0135, 10), Z).add(tube([[-.052, -.128], [0, -.124], [.052, -.128]], .014, 10), Z).add(lathe([[0, -.02], [.016, -.014], [.022, 0], [.016, .014], [0, .02]], 18), T(0, .112, .056)).add(tube([[-arm, .058], [-.05, .072], [0, .078], [.05, .072], [arm, .058]], .012, 10), Z);
      for (const s of [-1, 1]) for (const d of [-1, 1]) rim.add(tube([[s * arm, .058], [s * arm + d * .032, -.018]], .0062, 8), Z);
      for (const s of [-1, 1]) rim.add(tube(arc(.037, .036, PI, PI * 2, 14).map(([x, y]) => [x + s * arm, y - .018]), .0115, 10), Z);
      return [st.mesh(field), st.mesh(rim)];
    })();
    const drawLock = (m, s, carry) => {
      const q = s.r, h = s.hit, go = (v, a, d) => soft(clamp((v - a) / d)), fall = clamp((q - .55) / .14), kick = q > .69 && q < 1 ? Math.exp(-(q - .69) * 22) * Math.sin((q - .69) * 58) : 0;
      const lift = go(h, .06, .4) * (1 - fall * fall), turn = go(h, .3, .85) * (1 - go(q, .30, .27)), since = q >= 1 ? 9 : s.t - SOLVE, away = go(h, .12, 1) * (1 - go(since, -.5, 1.4)), seat = go(since, -.2, 1), flash = q > .69 && q < 1 ? Math.exp(-(q - .69) * 9) * (1 - Math.exp(-(q - .69) * 60)) : 0;
      const c = X(m, T(0, .33, -.04), RY(-.14 - .5 * away), RX(-.06 * away)), beat = .72 + .28 * Math.sin(h * 3.2);
      if (flash > .02) st.draw(mPlane, X(c, T(0, .02, -.2), S(1.9)), { kind: 12, a: tGlow, rough: 1, col: [.95, .55, .20] }, flash * .5);
      st.draw(mLock, c, IRON); st.draw(mBands, c, BRASS); st.draw(mPlane, X(c, T(0, -.004, .1235), S(.125)), { kind: 12, a: tHole, rough: 1, col: [.03, .012, .006] });
      st.draw(mBow, X(c, T(.19, .33 + .25 * lift + .012 * kick, 0), RY(-2.15 * turn)), STEEL);
      if (away > .01 && !st.world) { st.draw(mPlane, X(c, T(0, -.004, .125), S(.125)), { kind: 12, a: tHole, rough: 1, col: [1, .40, .12] }, away * beat); st.draw(mPlane, X(c, T(0, 0, .13), S(.52)), { kind: 12, a: tGlow, rough: 1, col: [.95, .32, .08] }, away * beat * .5); }
      if (s.g > 0) {
        // الدرع يقف أمام القفل وهو يستدير للزائر، ثم يستقر على وجهه
        const f = carry(X(c, T(0, .024, .52 - .397 * seat), S(.8)), s.g, { spin: 5.4, tip: -.5, big: 1.3 }), glint = q > .7 && q < 1 ? -.42 + .84 * clamp((q - .7) / .27) : 9;
        st.draw(mField, f, { kind: 16, col: [.072, .012, .008], rough: .15, metal: glint }); st.draw(mRim, f, { kind: 15, col: [.92, .62, .31], rough: .22, metal: glint });
      }
    };

    // عقد في حافظة جلدية: تظهر فيه ثغرة، فيخرج القلم من كتاب القانون ويكتب البند الناقص ويوقّع، ثم الختم الذهبي
    const CW = .56, CH = .74, RIM = .15, CTW = 560, CTH = 740, NIB = .5, GILT = { col: [.60, .345, .125], rough: .26 };
    const mFolder = st.mesh(new Geo().add(rbox(CW + RIM, CH + RIM, .034, .014)).add(rbox(.34, CH * .92, .02, .008), X(T(0, -.03, -.15), RX(.42))));
    const mPad = st.mesh(new Geo().add(rbox(CW, CH, .02, .004), T(0, 0, .027)).add(rbox(CW, CH, .008, .003), X(T(.008, -.006, .02), RZ(-.022))));
    const grips = new Geo(); { const X0 = (CW + RIM) / 2 + .003, Y0 = (CH + RIM) / 2 + .003, k = .115, z = .0195, n = [0, 0, 1];
      for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { const x = a * X0, y = b * Y0; grips.i.push(grips.vert([x, y, z], n), grips.vert([x - a * k, y, z], n), grips.vert([x, y - b * k, z], n)); grips.add(rbox(.009, k, .04, .003), T(x, y - b * k / 2, 0)).add(rbox(k, .009, .04, .003), T(x - a * k / 2, y, 0)); }
      // إطار مذهّب رفيع حول الورق
      for (const a of [-1, 1]) grips.add(rbox(.006, CH + .05, .004, .001), T(a * (CW + .044) / 2, 0, .019)).add(rbox(CW + .05, .006, .004, .001), T(0, a * (CH + .044) / 2, .019)); }
    const mGrips = st.mesh(grips), drawPen = PEN(st);
    const tDeed = st.tex(CTW, CTH, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#f0e7d3"); g.addColorStop(1, "#dccdb0"); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.strokeStyle = "#a8743a"; x.lineWidth = 5; x.strokeRect(24, 24, w - 48, h - 48); x.lineWidth = 2; x.strokeRect(34, 34, w - 68, h - 68);
      x.fillStyle = "#34190b"; x.textBaseline = "middle"; x.font = `700 100px ${HEAD()}`; x.fillText("عقد اتفاق", w / 2, 104, w - 110); x.fillStyle = "#a8743a"; x.fillRect(w / 2 - 74, 168, 148, 4);
      x.fillStyle = "rgba(52,25,11,.55)"; for (const y of [204, 446]) for (let k = 0; k < 2; k++) x.fillRect(72 + k * 70, y + k * 34, w - 144 - k * 70, 11);
      x.fillStyle = "rgba(52,25,11,.6)"; x.fillRect(352, 610, 146, 4); x.fillRect(62, 610, 146, 4);
    });
    const tGap = st.tex(CTW, CTH, (x, w) => { x.lineWidth = 9; x.setLineDash([24, 15]); x.strokeRect(58, 276, w - 116, 134); }, true);
    const tClause = st.tex(CTW, CTH, (x, w) => { for (let k = 0; k < 4; k++) x.fillRect(72 + [0, 24, 0, 110][k], 288 + k * 34, w - 144 - [0, 24, 0, 110][k], 11); }, true);
    const fine = (list, k = CTW / 1024) => list.map((q) => q.map((v) => v.map((n) => n * k)));
    const inkC = INK(st, CTW, CTH, fine([...words(884, 140, 588, 2), ...words(884, 260, 690, 4)]), 6.5), inkS = INK(st, CTW, CTH, fine([sign(912, 1046, 250, 84, .4), sign(376, 1046, 250, 90, 2.1)]), 5.5);
    const disc = new Geo(); { const o = disc.vert([0, 0, .016], [0, 0, 1]), n = 56, rim = Array.from({ length: n }, (_, k) => { const a = k / n * PI * 2, d = k % 2 ? .083 : .092; return disc.vert([Math.cos(a) * d, Math.sin(a) * d, .008], norm([Math.cos(a) * .35, Math.sin(a) * .35, 1])); }); rim.forEach((v, k) => disc.i.push(o, v, rim[(k + 1) % n])); disc.add(ring(.066, .005, 44, 8), T(0, 0, .0135)); }
    const mSeal = st.mesh(disc);
    // انتقال بين وضعين مع الحفاظ على شكل الجسم
    const glide = (A, B, f, k) => { const q = A.map((v, i) => v + (B[i] - v) * f), y = norm([q[4], q[5], q[6]]), x = norm(cross(y, [q[8], q[9], q[10]])), z = cross(x, y); return [...x.map((v) => v * k), 0, ...y.map((v) => v * k), 0, ...z.map((v) => v * k), 0, q[12], q[13], q[14], 1]; };
    const drawDeed = (m, s, carry) => {
      const q = s.r, c = X(m, T(-.01, .475, -.06), RY(-.2), RX(-.2), S(.97)), top = (dz) => X(c, T(0, 0, .0375 + dz), S(CW, CH, 1)), flat = (tex, dz, col, rough, al) => st.draw(mPlane, top(dz), { kind: 12, a: tex, col, rough }, al);
      const gone = ease(clamp((s.hit - .22) / .6)), wC = clamp(q / .36), wS = clamp((q - .43) / .2), move = ease(clamp((q - .36) / .07)), lay = ease(clamp((q - .65) / .15)), DARK = [.02, .011, .008];
      st.draw(mFolder, c, LEATHER([.060, .020, .011])); st.draw(mPad, c, { col: [.80, .72, .57], rough: .8 }); st.draw(mPlane, top(0), { kind: 7, a: tDeed }); st.draw(mGrips, c, GILT);
      if (gone < 1 && q === 0) flat(tClause, .001, [.60, .40, .21], 1, .85 * (1 - gone));
      const gap = gone * (1 - ease(clamp((q - .04) / .3))); if (gap > .01) flat(tGap, .0012, [.86, .30, .06], 1, gap * (.72 + .28 * Math.sin(s.t * 5.5)));
      if (wC > 0) flat(inkC.tex, .0014, DARK, (8 + 235 * wC) / 255 + .012); if (wS > 0) flat(inkS.tex, .0014, DARK, (8 + 235 * wS) / 255 + .012);
      if (s.g > 0) {
        const a = inkC.tip(wC), b = inkS.tip(wS), at = [0, 1].map((k) => a[k] + (b[k] - a[k]) * move), up = (move < 1 ? a[2] : b[2]) * .03 + Math.sin(move * PI) * .1, busy = wC > 0 && wC < 1 || wS > 0 && wS < 1 ? Math.sin(s.t * 60) * .03 : 0;
        const write = X(c, T(at[0] * CW, -at[1] * CH, .039 + up), RZ(-.82 + busy), RX(.72 + busy), S(NIB)), down = X(m, T(-.36, .115, .43), RY(.1), RZ(-PI / 2 + .02), S(NIB));
        let pen = carry(write, s.g, { spin: -2.6, tip: 0, big: 1.45 }); if (lay > 0) { pen = glide(write, down, lay, NIB * Math.hypot(m[0], m[1], m[2])); pen[13] += Math.sin(lay * PI) * .16; pen[14] += Math.sin(lay * PI) * .3; }
        drawPen(pen);
      }
      const hit = clamp((q - .79) / .1); if (hit > 0) fade(hit * 4, () => { const w = X(c, T(0, -.268, .038 + (1 - hit * hit) * .4), S(1.12)); st.draw(mSeal, w, GILT); st.draw(mPlane, X(w, T(0, 0, .0172), S(.115)), { kind: 12, a: mMarkInk, rough: 1, col: [.13, .05, .015] }); });
    };
    const mMarkInk = st.tex(160, 160, (x) => { x.lineWidth = 9; x.lineCap = "round"; x.beginPath(); x.moveTo(80, 36); x.lineTo(80, 116); x.moveTo(56, 118); x.lineTo(104, 118); x.moveTo(36, 50); x.lineTo(124, 50); x.stroke(); for (const q of [36, 124]) { x.beginPath(); x.arc(q, 80, 17, 0, PI); x.fill(); } }, true);
    const tGlow = st.tex(96, 96, (x) => { const g = x.createRadialGradient(48, 48, 2, 48, 48, 47); g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(.22, "rgba(0,0,0,.62)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 96, 96); }, true);

    // بيت ودبلتان: يعود الضوء إلى نوافذه
    const prism = (w, h, d) => { const g = new Geo(), a = [-w / 2, 0], b = [w / 2, 0], c = [0, h]; for (const [z, nz] of [[d / 2, 1], [-d / 2, -1]]) { const i = [a, b, c].map((q) => g.vert([q[0], q[1], z], [0, 0, nz])); g.i.push(...i); } for (const [q, t] of [[b, c], [c, a], [a, b]]) { const n = norm([t[1] - q[1], -(t[0] - q[0]), 0]); g.quad(g.vert([q[0], q[1], d / 2], n), g.vert([q[0], q[1], -d / 2], n), g.vert([t[0], t[1], -d / 2], n), g.vert([t[0], t[1], d / 2], n)); } return g; };
    const HW = .6, HH = .36, HD = .42, slope = Math.atan2(.27, HW / 2), eave = Math.hypot(.27, HW / 2) + .07;
    const mWalls = st.mesh(new Geo().add(rbox(HW, HH, HD, .012), T(0, HH / 2, 0)).add(prism(HW - .01, .26, HD - .01), T(0, HH - .004, 0)));
    const roof = new Geo(); for (const d of [-1, 1]) roof.add(rbox(eave, .03, HD + .12, .01), X(T(d * HW / 4 * 1.08, HH + .137, 0), RZ(-d * slope)));
    const mRoof = st.mesh(roof), mTrim = st.mesh(new Geo().add(rbox(HW + .1, .035, HD + .1, .012), T(0, .0, 0)).add(rbox(.085, .2, .085, .01), T(.17, HH + .2, -.06)).add(rbox(.11, .026, .11, .008), T(.17, HH + .31, -.06)));
    const mWin = st.mesh(plane(.125, .15)), mDoor = st.mesh(plane(.135, .235)), mRound = st.mesh(plane(.11, .11));
    const pane = (door) => st.tex(128, 160, (x, w, h) => { const g = x.createRadialGradient(w / 2, h * .62, 8, w / 2, h / 2, h * .75); g.addColorStop(0, "#ffe2ac"); g.addColorStop(1, "#e3934a"); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = "#1a0d06"; x.fillRect(0, 0, w, 9); x.fillRect(0, h - 9, w, 9); x.fillRect(0, 0, 9, h); x.fillRect(w - 9, 0, 9, h); if (door) { x.fillRect(0, h * .42, w, h); x.fillRect(w / 2 - 4, 0, 8, h); x.fillStyle = "#c98f4d"; x.fillRect(w / 2 + 16, h * .66, 9, 16); } else { x.fillRect(w / 2 - 4, 0, 8, h); x.fillRect(0, h / 2 - 4, w, 8); } });
    const tWin = pane(false), tDoor = pane(true);
    const mRings = st.mesh(new Geo().add(ring(.15, .021, 48, 14), X(T(-.085, .155, 0), RY(.3), RX(-.18), S(1, 1, 1.6))).add(ring(.15, .021, 48, 14), X(T(.085, .15, .03), RY(-.42), RX(-.3), S(1, 1, 1.6))));
    const drawHome = (m, s, carry) => {
      const c = X(m, T(.06, .075, -.12), RY(-.34)), way = (k) => clamp((s.b - GIVE) / 1.55 - k * .17), lamp = (k) => { const g = .03 + 2.1 * ease(clamp((way(k) - .9) / .1)); return { kind: 6, a: k === 1 ? tDoor : tWin, rough: 1.2, col: [g, g, g] }; };
      st.draw(mWalls, c, { col: [.27, .165, .092], rough: .6 }); st.draw(mRoof, c, LEATHER([.115, .035, .02])); st.draw(mTrim, c, { col: [.21, .11, .06], rough: .5 });
      st.draw(mWin, X(c, T(-.19, .2, HD / 2 + .002)), lamp(0)); st.draw(mWin, X(c, T(.19, .2, HD / 2 + .002)), lamp(2)); st.draw(mDoor, X(c, T(0, .137, HD / 2 + .002)), lamp(1)); st.draw(mRound, X(c, T(0, HH + .095, HD / 2 - .002)), lamp(3));
      for (const z of [-.1, .1]) st.draw(mWin, X(c, T(-HW / 2 - .002, .2, z), RY(-PI / 2)), lamp(0));
      st.draw(mRings, X(m, T(-.2, .03, .27), RY(.1)), BRASS);
      // نور يخرج من الكتاب ويدخل النوافذ واحدة بعد الأخرى
      [[-.19, .2], [0, .137], [.19, .2], [0, HH + .095]].forEach(([x, y], k) => { const w = way(k); if (w > 0 && w < 1) { const f = carry(X(c, T(x, y, HD / 2 + .03)), w, { spin: 0, tip: 0, big: .6 }), o = T(f[12], f[13], f[14] + .02), v = Math.min(1, w * 6, (1 - w) * 8); st.fade(v, () => { st.draw(mPlane, X(o, S(.5)), { kind: 12, a: tGlow, rough: 1, col: [.95, .50, .16] }, .55); st.draw(mPlane, X(o, T(0, 0, .01), S(.17)), { kind: 12, a: tGlow, rough: 1, col: [1, .88, .62] }); }); } });
    };
    const CASES = {
      cuffs: { key: "cuffs", draw: drawCuffs, law: "قانون الإجراءات الجنائية", page: "المتهم بريء حتى تثبت إدانته", hold: 2.5, skin: [.072, .013, .009] },
      lock: { key: "lock", draw: drawLock, law: "قانون مكافحة جرائم تقنية المعلومات", page: "الدليل الرقمي حجّة متى صحّت شروطه", hold: 2.8, kick: .69, skin: [.024, .018, .014] },
      contract: { key: "contract", draw: drawDeed, law: "القانون المدني", page: "العقد شريعة المتعاقدين", hold: 3.4, kick: .88, skin: [.092, .038, .013] },
      home: { key: "home", draw: drawHome, law: "قوانين الأحوال الشخصية", page: "مصلحة الصغير أولًا", skin: [.036, .029, .012] },
    };
    const fade = (v, fn) => st.fade(v, fn);

    /* كتاب القانون: يخرج من الرف نحو الزائر، يُفتح على عبارته، يعطي الحل، ثم يُغلق ويستقر على الكفة */
    const SHOW = [-.92, 2.36, 2.5], SIZE = 2.2, SWING = 2.78;
    const at3 = (m, p) => [0, 1, 2].map((k) => m[k] * p[0] + m[4 + k] * p[1] + m[8 + k] * p[2] + m[12 + k]);
    const blend = (A, B, f) => A.map((v, k) => v + (B[k] - v) * f);
    const drawBook = (who, b, rest, spot) => {
      if (st.world && b < FLY) return;                   // لا انعكاس له وهو قريب من الزائر
      const come3 = 1 - (1 - clamp(b / .95)) ** 3, shut = ease(clamp((b - 2.72) / .5)), fly = ease(clamp((b - FLY) / .72)), wide = ease(clamp((b - .62) / .7)) * (1 - shut);
      let m = rest;
      if (b < FLY + .72) {
        const bob = Math.sin(b * 1.7) * .02 * (1 - fly);
        const near = X(spot, T(-(1 - come3) * 1.9 - wide * BW / 2 * SIZE, -(1 - come3) * .75 + bob, (1 - come3) * -.6), RY((1 - come3) * -2.3), RZ((1 - come3) * .16), S(SIZE));
        m = fly > 0 ? X(T(0, Math.sin(fly * PI) * .34, 0), blend(near, rest, fly)) : near;
      }
      const skin = LEATHER(who.skin), glow = 1 - fly;
      st.lit(glow, () => {
        st.draw(mBack, m, skin); st.draw(mLeaf, X(m, T(-.012, 0, 0)), EDGE);
        const hinge = X(m, T(BW / 2, 0, BD / 2)), lid = X(hinge, RY(SWING * wide), T(-BW / 2, 0, 0));
        st.draw(mLid, lid, skin); st.draw(mPlane, X(lid, T(-.012, 0, .0128), S(.45, .6, 1)), { ...FOIL, a: face(who.law) });
        if (wide < .004) return;
        st.draw(mPlane, X(lid, T(0, 0, -.0125), RY(PI), S(BW - .03, BH - .03, 1)), { kind: 7, a: tBlank });
        // الصفحة اليسرى وعبارتها
        const page = X(m, T(BW / 2 - .03, 0, BD / 2 - .0085)), left = X(page, T(-LW / 2, 0, 0), S(LW, LH, 1)), w = clamp((b - 1.2) / .95);
        st.draw(mPlane, left, { kind: 7, a: tBlank });
        if (w > 0) st.draw(mPlane, X(left, T(0, 0, .003)), { kind: 12, a: verse(who.page), rough: (8 + 235 * w) / 255 + .012, col: [.20, .085, .03] });
        // أوراق تُقلب وراء الغلاف، وآخرها يحمل رسم الحل
        for (let k = 0; k < 5; k++) {
          const q = clamp(((b - .66 - k * .11) / .62)), open = ease(q) * (1 - shut); if (open < .003) continue;
          const bend = (shut > 0 ? 0 : Math.sin(clamp(open) * PI) * -.24) - .035 * open; let o = X(page, T(0, 0, .003 + (5 - k) * .0008), RY(open * (SWING - .05 - k * .035) - bend * 2));
          for (let j = 0; j < LN; j++) { st.draw(strips[j], o, { kind: 7, a: tLines, b: k === 4 ? emblemOf(who.key) : tLines }); o = X(o, T(-LW / LN, 0, 0), RY(bend)); }
        }
      });
    };

    // قاعة المحكمة خلف الميزان: صف أعمدة رخامية بقواعد كلاسيكية على درج حجري، وجدار يصله ضوء خافت
    const hall = st.opt.court ? (() => {
      const round = (y, h, x) => arc(h / 2, h / 2, -PI / 2, PI / 2, 9).map(([c, s]) => [x + c, y + s]), hollow = (x0, y0, x1, y1, n) => Array.from({ length: n }, (_, k) => { const q = k / (n - 1) * PI / 2; return [x0 + (x1 - x0) * Math.sin(q), y0 + (y1 - y0) * (1 - Math.cos(q))]; });
      // القاعدة: وسادة مربعة، ثم حلقتان بينهما تجويف
      const base = lathe([[1.17, .32], ...round(.49, .34, 1.17), [1.16, .66], [1.16, .71], ...hollow(1.16, .71, 1.05, .9, 6), [1.1, .9], [1.1, .95], ...round(1.05, .2, 1.05), [1.08, 1.15], [1.08, 1.2], ...hollow(1.08, 1.2, 1, 1.4, 6)], 72);
      for (let k = 6; k < base.v.length; k += 8) base.v[k] = 1;
      const plinth = rbox(2.72, .32, 2.72, .03); for (let k = 6; k < plinth.v.length; k += 8) plinth.v[k] = 1;
      // البدن: عشرون قناة مقعرة بينها حواف رفيعة، تبدأ مستديرة من أسفل ويضيق البدن إلى أعلى
      const FN = 20, FW = .39, DEEP = .085, Y0 = 1.72, HW = .13, TOP = 14, cuts = [0, .11, .205, .225, .25, .29, .35, .43, .52, .61, .70, .79, .87, .93, .97, .995];
      const deep = (q, y) => { const f = q / (PI * 2) * FN, u = f - Math.floor(f), a = (u - .61) / FW, b = y < Y0 ? (Y0 - y) / HW : 0; return DEEP * Math.sqrt(Math.max(0, 1 - a * a - b * b)); };
      const rad = (q, y) => 1 - .16 * clamp((y - 3) / (TOP - 3)) ** 1.35 - deep(q, y);
      const rows = [1.4, ...[1.08, 1, .97, .9, .8, .66, .5, .32, .16].map((v) => Y0 - HW * v), Y0, 3, 5, 7, 9, 11, TOP], turns = []; for (let k = 0; k < FN; k++) for (const c of cuts) turns.push((k + c) / FN * PI * 2); turns.push(PI * 2);
      const shaft = new Geo(), id = rows.map((y) => turns.map((q) => { const R = rad(q, y), e = .004, dq = (rad(q + e, y) - rad(q - e, y)) / (2 * e), dy = (rad(q, y + .01) - rad(q, y - .01)) / .02, c = Math.cos(q), s = Math.sin(q); return shaft.vert([c * R, y, s * R], norm([c * R + s * dq, -R * dy, s * R - c * dq]), 1 - .62 * deep(q, y) / DEEP, 0); }));
      for (let k = 0; k < rows.length - 1; k++) for (let s = 0; s < turns.length - 1; s++) shaft.quad(id[k][s], id[k + 1][s], id[k + 1][s + 1], id[k][s + 1]);
      const mCol = st.mesh(new Geo().add(plinth, T(0, .16, 0)).add(base).add(shaft)), low = st.mesh(rbox(90, 1.5, 6, .025)), high = st.mesh(rbox(90, .36, 8, .025));
      const FLOOR = .1, ZC = 10.4, STONE = { kind: 10, rough: 0, metal: 1 };
      return (d) => {
        // كل كفة تقع في منتصف الفراغ بين عمودين، والقائم في الفراغ الأوسط
        const step = L * (d + ZC) / d, R = step * .225, P = st.lens, wide = (d + ZC) / P[0], from = Math.floor((-1 + P[8]) * wide / step) - 1, to = Math.ceil((1 + P[8]) * wide / step) + 1, posts = [];
        for (let k = from; k < to; k++) posts.push((k + .5) * step);
        // من الأقرب إلى الأبعد، حتى لا يُحسب ما تخفيه الأعمدة
        posts.forEach((x) => st.draw(mCol, X(T(x, FLOOR, -ZC), S(R)), { kind: 10, rough: 1 }));
        st.draw(high, T(0, FLOOR - .18, -12.5), { ...STONE, metal: step * .5 });
        st.draw(low, T(0, FLOOR - .35 - .75, -11), { ...STONE, metal: step });
        posts.forEach((x) => st.draw(mPlane, X(T(x + .12, FLOOR + .004, -ZC + .1), RX(-PI / 2), S(R * 4.6, R * 4.2, 1)), { kind: 8 }, .9));
        st.draw(mPlane, X(T(0, 5, -15), S(60, 14, 1)), { kind: 14 });
      };
    })() : null;
    let reach = 9.6;
    // توقيت المشهد بالثواني
    const CASE = .5, DROP = 1.05, LAW = 1.75, GIVE = 2.2, TRIP = 1.45, FLY = 3.0, LAND = LAW + FLY + .72, SOLVE = LAND + .05;
    const FACE = -.12;                                    // زاوية شبه أمامية حتى يظهر الاعتدال
    const BASE = .4, WEIGHT = 1.5;                       // وزن الدستور وحده، ووزن القضية؛ والقانون يكمل الفرق
    // cy/ca موضع القضية وظهورها، la ظهور الكتاب، hit ثوانٍ منذ وصول القضية، b ثوانٍ منذ دخول الكتاب، g رحلة الحل، r الحل
    const REST = { cy: 0, ca: 1, ly: 0, la: 1, hit: 99, b: 99, g: 1, r: 1, t: 0, mL: WEIGHT, mR: WEIGHT }, NONE = { cy: 0, ca: 0, ly: 0, la: 0, hit: 0, b: 99, g: 0, r: 0, t: 0, mL: BASE, mR: 0 };
    let a = 0, va = 0, sl = 0, vl = 0, sr = 0, vr = 0, cur = null, old = null, from = NONE, clock = 99, mood = 1, foc = 0, stamped = true;
    let yaw = FACE, yawT = FACE, pitch = 0, pitchT = 0, quiet = 0;
    const come = (t0) => { const f = clamp((clock - t0) / DROP), q = 1 - f; return [q * q * q * 1.5, ease(clamp(f * 2.4))]; };
    const bear = (t0) => ease(clamp((clock - t0 - DROP * .8) / .4));
    const hold = () => cur?.hold || 1.7, end = () => SOLVE + hold();
    const pose = () => {
      if (clock >= end()) return REST;
      if (clock < CASE) { const q = ease(clamp(clock / (CASE - .05))); return { ...from, cy: from.cy + q * .55, ca: from.ca * (1 - q), ly: from.ly + q * .55, la: from.la * (1 - q), mL: from.mL + (BASE - from.mL) * q, mR: from.mR * (1 - q) }; }
      const [cy, ca] = come(CASE), b = clock - LAW;
      return { cy, ca, ly: 0, la: clamp(b * 3), hit: Math.max(0, clock - CASE - DROP * .82), b, g: clamp((b - GIVE) / TRIP), r: clamp((clock - SOLVE) / hold()), t: clock, mL: BASE + (WEIGHT - BASE) * ease(clamp((clock - LAND + .06) / .35)), mR: WEIGHT * bear(CASE) };
    };
    const settle = () => { clock = end(); a = va = sl = sr = vl = vr = foc = 0; mood = 1; stamped = true; };
    return {
      set(key, instant, law, page) {
        const kase = CASES[key] || CASES.cuffs, next = { ...kase, law: law || kase.law, page: page || kase.page };
        if (cur && cur.draw === next.draw && cur.law === next.law && cur.page === next.page) return;
        from = cur ? pose() : NONE; old = clock < CASE ? old : cur; cur = next; clock = old ? 0 : .3; stamped = false; quiet = 0;
        if (instant || !st.on) settle();
        st.on ? st.wake() : st.once();
      },
      push(side) { va += side * .9; quiet = 0; st.wake(); },
      point(x, y) { yawT = FACE + x * .34; pitchT = y * .12; quiet = 0; st.wake(); },
      still() { settle(); yaw = yawT = FACE; pitch = pitchT = 0; },
      sim(dt) {
        if (clock < end()) clock = Math.min(end(), clock + dt);
        const p = pose(), acc = -8.2 * (a - .17 * (p.mL - p.mR)) - 2.9 * va;
        if (!stamped && cur?.kick && p.r > cur.kick) { stamped = true; vr += .26; }
        va += acc * dt; a = clamp(a + va * dt, -.34, .34);
        vl += (-15 * sl - 2 * vl - acc * .26) * dt; sl += vl * dt; vr += (-15 * sr - 2 * vr - acc * .26) * dt; sr += vr * dt;
        const even = clock < CASE || clock > LAND, look2 = clock >= end() ? 0 : clock < LAW ? .12 : clock < LAW + GIVE ? -.05 : .1;
        mood += ((even ? 1 : .34) - mood) * Math.min(1, dt * (even ? 2.2 : 1.7)); foc += (look2 - foc) * Math.min(1, dt * 1.3);
        yaw += (yawT + foc - yaw) * Math.min(1, dt * 3); pitch += (pitchT - pitch) * Math.min(1, dt * 3);
        quiet = clock >= end() && Math.abs(va) + Math.abs(a) + Math.abs(vl) + Math.abs(vr) + Math.abs(foc) + Math.abs(1 - mood) + Math.abs(yaw - yawT) + Math.abs(pitch - pitchT) < .008 ? quiet + dt : 0;
      },
      idle: () => quiet > .4,
      frame(asp) { st.mood = mood; const z = st.css("--zoom", 1), d = (asp < .92 ? 9.6 * (.92 / asp) : 9.6) / z, p = .13 + pitch; reach = d; st.shift(st.css("--sx", 0), st.css("--sy", 0)); st.camera([Math.sin(yaw) * d * Math.cos(p), 1.98 + Math.sin(p) * d, Math.cos(yaw) * d * Math.cos(p)], [0, 1.92, 0], .52); },
      paint() {
        const gl = st.gl;
        if (hall) {
          st.level(FACE, () => hall(reach)); gl.clear(gl.DEPTH_BUFFER_BIT);
          st.turned(FACE, () => st.draw(mPlane, X(T(0, -.272, 1.9), RX(-PI / 2), S(40, 16.2, 1)), { kind: 11 }));
          st.world = X(T(0, -.544, 0), S(1, -1, 1)); st.dim = .03; this.things(); st.world = null; st.dim = 1; gl.clear(gl.DEPTH_BUFFER_BIT);
        }
        st.draw(mPlane, X(T(0, -.268, 0), RX(-PI / 2), S(5.2)), { kind: 8 }, .75);
        this.things();
      },
      things() {
        st.draw(mFoot, I, MARBLE); st.draw(mBase, I, BRASS);
        const piv = X(T(0, 3.22, 0), RZ(a)); st.draw(mBeam, piv, BRASS);
        const ends = [-1, 1].map((s) => X(T(Math.cos(a) * s * L + Math.sin(a) * .09, 3.22 + Math.sin(a) * s * L - Math.cos(a) * .09, 0), RZ(s < 0 ? sl : sr)));
        ends.forEach((m) => st.draw(mPan, m, BRASS));
        const p = pose(), was = clock < CASE, who = was ? old : cur;
        const shelf = X(ends[0], T(0, -D - .055, 0), S(PK)), code = X(shelf, T(0, .165, -.02), RY(1.5), S(1.12)), g = S(.5, .15, 1);
        st.draw(cover, code, LEATHER([.030, .017, .011])); st.draw(pages, X(code, T(.015, 0, 0)), EDGE); st.draw(mPlane, X(code, T(-.3815, 0, 0), RY(-PI / 2), g), { ...FOIL, a: tCode });
        if (!who) return;
        const rest = X(shelf, T(0, .62 + p.ly, 0), RY(-.06), RX(-.07));
        const spot = X(T(SHOW[0], SHOW[1] + p.ly, SHOW[2]), RY(-.02), RX(-.3)), carry = (M, e, { spin = 0, tip = 0, big = 1 } = {}) => {
          if (e >= 1) return M;
          const f = ease(e), from = at3(spot, [BW * .47 * SIZE, 0, .16]), q = from.map((v, k) => v + (M[12 + k] - v) * f), k = (1 + (big - 1) * (1 - f)) * ease(clamp(e * 5 + .1));
          q[1] += Math.sin(e * PI) * .32; q[2] += Math.sin(e * PI) * .5;
          return X(T(...q), RY((1 - f) * spin), RX((1 - f) * tip), S(k), [...M.slice(0, 12), 0, 0, 0, 1]);
        };
        fade(p.ca, () => who.draw(X(ends[1], T(0, -D - .05, 0), S(PK), T(0, p.cy, 0)), p, carry));
        fade(p.la, () => drawBook(who, p.b, rest, spot));
      },
    };
  }

  /* ───────── ٢) ملف القضية ───────── */
  // أربع خطوات: تدخله المستندات، يُكتب الرأي، يُوقَّع الاتفاق، ثم يُغلق ويُختم
  function file(st) {
    const W = 1.7, H = 2.26, PW = 1.4, PH = 1.9, TW = 1024, TH = 1390, INKC = [.018, .010, .012];
    const HIDE = LEATHER([.074, .027, .012]), LINING = { col: [.080, .036, .019], rough: .8 }, GOLD = { col: [.60, .345, .125], rough: .26 };
    const mBoard = st.mesh(rbox(W, .045, H, .02)), mSpine = st.mesh(rbox(.05, .15, H, .02)), mPlane = st.mesh(plane(1, 1)), mStack = st.mesh(rbox(PW - .02, .036, PH - .02, .006));
    const caps = new Geo();
    for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { const X0 = x * (W / 2 + .004), Z0 = z * (H / 2 + .004), c = .27, n = [0, 1, 0]; caps.i.push(caps.vert([X0, .0255, Z0], n), caps.vert([X0 - x * c, .0255, Z0], n), caps.vert([X0, .0255, Z0 - z * c], n)); caps.add(rbox(.012, .05, c, .004), T(X0, 0, Z0 - z * c / 2)).add(rbox(c, .05, .012, .004), T(X0 - x * c / 2, 0, Z0)); }
    const mCaps = st.mesh(caps);
    // ورقة ترتفع أطرافها قليلًا
    const leaf = new Geo(), N = 10; { const id = []; for (let r = 0; r <= N; r++) { id.push([]); for (let c = 0; c <= N; c++) { const u = c / N, v = r / N, lift = .022 * (Math.abs(u - .5) * 2) ** 5 * (.3 + v); id[r].push(leaf.vert([(u - .5) * PW, lift, (v - .5) * PH], [0, 1, 0], u, v)); } } for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) leaf.quad(id[r + 1][c], id[r + 1][c + 1], id[r][c + 1], id[r][c]); }
    const mLeaf = st.mesh(leaf);

    // ── الغلاف: اسم الملف وصاحب المكتب ──
    const tCover = st.tex(TW, 1370, (x, w, h) => {
      const c = w / 2; x.fillStyle = x.strokeStyle = "#fff"; x.lineWidth = 9; x.strokeRect(40, 40, w - 80, h - 80); x.lineWidth = 3; x.strokeRect(62, 62, w - 124, h - 124);
      x.lineCap = "round"; x.lineWidth = 9; x.beginPath(); x.moveTo(c, 170); x.lineTo(c, 330); x.moveTo(c - 58, 333); x.lineTo(c + 58, 333); x.moveTo(c - 118, 200); x.lineTo(c + 118, 200); x.stroke();
      for (const q of [-118, 118]) { x.lineWidth = 5; x.beginPath(); x.moveTo(c + q, 200); x.lineTo(c + q - 46, 276); x.moveTo(c + q, 200); x.lineTo(c + q + 46, 276); x.stroke(); x.beginPath(); x.arc(c + q, 276, 46, 0, PI); x.fill(); }
      x.textBaseline = "middle"; x.font = `700 176px ${HEAD()}`; x.fillText("ملف القضية", c, 510, w - 200); x.fillRect(c - 120, 632, 240, 5);
      x.font = `700 92px ${HEAD()}`; x.fillText(st.opt.name || "", c, 738, w - 220); x.font = `400 62px ${HEAD()}`; x.fillText(st.opt.title || "", c, 846, w - 220);
    });

    // ── الأوراق ──
    const sheet = (title, draw) => st.tex(TW, TH, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#e9d8b8"); g.addColorStop(1, "#d8c29a"); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.textBaseline = "middle"; x.fillStyle = "#3a1f0f"; if (title) { x.font = `700 118px ${HEAD()}`; x.fillText(title, w / 2, 170, w - 200); x.fillRect(w / 2 - 90, 262, 180, 5); }
      x.fillStyle = "rgba(58,31,15,.5)"; draw?.(x, w, h);
    });
    const lines = (x, y, n, w, seed = 0) => { for (let k = 0; k < n; k++) { const cut2 = k === n - 1 ? 300 : 40 + 50 * Math.abs(Math.sin(k * 7 + seed)); x.fillRect(110 + cut2, y + k * 62, w - 220 - cut2, 13); } };
    const stampOn = (x, cx, cy, text) => { x.save(); x.translate(cx, cy); x.rotate(-.22); x.strokeStyle = x.fillStyle = "rgba(122,24,18,.78)"; x.lineWidth = 9; x.beginPath(); x.arc(0, 0, 118, 0, 7); x.stroke(); x.lineWidth = 4; x.beginPath(); x.arc(0, 0, 98, 0, 7); x.stroke(); x.font = `700 58px ${HEAD()}`; x.fillText(text, 0, 4, 176); x.restore(); };
    const blank = sheet("");
    const docs = [
      sheet("محضر الشرطة", (x, w) => { lines(x, 340, 13, w, 1); stampOn(x, 270, 1180, "صورة طبق الأصل"); }),
      sheet("المستندات", (x, w) => { lines(x, 340, 6, w, 2); x.fillRect(110, 760, 380, 300); x.fillRect(534, 760, 380, 300); lines(x, 1130, 3, w, 5); }),
      sheet("وقائع القضية", (x, w) => { lines(x, 340, 6, w, 3); lines(x, 770, 8, w, 4); }),
    ];
    const tOpinion = sheet("الرأي القانوني", (x, w) => { x.fillStyle = "#6f3a1c"; x.textAlign = "right"; x.font = `700 74px ${HEAD()}`; ["نقاط القوة", "نقاط الضعف", "المسارات المتاحة"].forEach((t, k) => x.fillText(t, w - 110, 372 + k * 318)); });
    const tDeal = sheet("اتفاق الأتعاب", (x, w) => { lines(x, 340, 9, w, 6); x.fillStyle = "#6f3a1c"; x.font = `700 62px ${HEAD()}`; x.fillText("الموكّل", 760, 990); x.fillText("المحامي", 264, 990); x.fillStyle = "rgba(58,31,15,.6)"; x.fillRect(570, 1222, 370, 6); x.fillRect(84, 1222, 370, 6); });

    // ── الحبر: كل جزء من الخط يحمل ترتيبه، فيظهر مع حركة القلم ──
    const ink = (strokes) => INK(st, TW, TH, strokes);
    const inkO = ink([0, 1, 2].flatMap((k) => [...words(900, 120, 462 + k * 318, k + 1), ...words(900, 300 + k * 60, 540 + k * 318, k + 5)]));
    const inkD = ink([sign(920, 1140, 320, 74, .4), sign(430, 1140, 330, 82, 2.1)]);

    // ── القلم الحبر ──
    const drawPen = PEN(st);

    const mBand = st.mesh(rbox(W + .03, .01, .13, .004)), mDrop = st.mesh(rbox(.01, .17, .13, .004)), mWax = st.mesh(WAX()), tMark = MARK(st);
    // [x, y, z, ميل, دوران] مع قوس في الطريق
    const fly = (a, b, q, arch = 0) => { const e = 1 - (1 - q) ** 3, v = a.map((n, k) => n + (b[k] - n) * e); return X(T(v[0], v[1] + arch * Math.sin(e * PI), v[2]), RX(v[3]), RY(v[4])); };
    const part = (t, a, b) => clamp((t - a) / (b - a));
    const at = (m, p) => [0, 1, 2].map((k) => m[k] * p[0] + m[4 + k] * p[1] + m[8 + k] * p[2] + m[12 + k]);
    const LAST = 4, PACE = 2.6;
    let now = 0, goal = 0, yaw = 0, yawT = 0, open = 0;
    return {
      play() { goal = LAST; if (!st.on) this.still(); st.wake(); },
      replay() { if (now < LAST || goal < LAST || !st.on) return; now = 0; st.wake(); },
      point(x) { yawT = x * .2; st.wake(); },
      still() { now = goal = LAST; yaw = yawT = 0; st.once(); },
      sim(dt) { now += clamp(goal - now, 0, dt / PACE); yaw += (yawT - yaw) * Math.min(1, dt * 3); },
      idle: () => now === goal && Math.abs(yaw - yawT) < .002,
      frame(asp) {
        open = ease(part(now, 0, .42)) * (1 - ease(part(now, 3.22, 3.62)));
        const rise = Math.sin(open * PI), d = (5.15 + open * 1.05 + rise * 1.2) * Math.max(1, 1.36 / asp) / st.css("--zoom", 1), a = yaw - .1; st.camera([Math.sin(a) * d * .66, d * .76, Math.cos(a) * d * .66], [0, -.02 + rise * .5, .05], .52);
      },
      paint() {
        const t = now, R = X(RY(.2 * (1 - open)), T(-open * W / 2, 0, 0)), put = (mesh, m, mat, al) => st.draw(mesh, X(R, m), mat, al), hy = .118 * (1 - open);
        put(mPlane, X(T(open * W / 2, -.03, .1), RX(-PI / 2), S(3.6 + open * 2.2, 4.3, 1)), { kind: 8 }, .85);
        put(mBoard, I, HIDE); put(mPlane, X(T(0, .0235, 0), RX(-PI / 2), S(W - .07, H - .07, 1)), LINING);
        put(mSpine, X(T(W / 2 + .012, .06 * (1 - open), 0), RZ(-PI / 2 * open)), HIDE);

        // الأوراق داخل الملف
        const kept = part(t, .5, .95); if (kept > .02) put(mStack, X(T(0, .024 + .018 * kept, 0), S(1, kept, 1)), EDGE);
        const top = .03 + .036 * kept;
        docs.forEach((a, k) => { const q = part(t, .34 + k * .17, .66 + k * .17); if (q > 0) st.fade(q * 5, () => put(mLeaf, fly([-.8 + k * .3, .95, 1.05, .5, .7 - k * .4], [[-.03, .02, 0][k], top + .003 + k * .006, [-.02, .015, 0][k], 0, [.035, -.03, .008][k]], q), { kind: 7, a, b: blank })); });
        // الاتفاق
        const qd = part(t, 2.02, 2.3), mD = fly([-.85, .95, 1.0, .5, .55], [.012, top + .022, .008, 0, -.014], qd), wd = part(t, 2.4, 2.9);
        if (qd > 0) st.fade(qd * 5, () => { put(mLeaf, mD, { kind: 7, a: tDeal, b: blank }); if (wd > 0) put(mLeaf, X(mD, T(0, .0035, 0)), { kind: 12, a: inkD.tex, col: INKC, rough: (8 + 235 * wd) / 255 + .012 }); });
        // الرأي القانوني: على وجه الغلاف المفتوح، ثم ينضم للملف
        const qo = part(t, 1.02, 1.3), back = part(t, 3.0, 3.26), wo = part(t, 1.38, 1.93), side = [W + .01, .032, 0, 0, .012];
        const mO = back > 0 ? fly(side, [-.01, top + .03, -.004, 0, .02], back, .5) : fly([W + .35, .95, 1.0, .5, -.5], side, qo);
        if (qo > 0) st.fade(qo * 5, () => { put(mLeaf, mO, { kind: 7, a: tOpinion, b: blank }); if (wo > 0) put(mLeaf, X(mO, T(0, .0035, 0)), { kind: 12, a: inkO.tex, col: INKC, rough: (8 + 235 * wo) / 255 + .012 }); });

        // الغلاف
        const lid = X(T(W / 2, hy, 0), RZ(-PI * open), T(-W / 2, 0, 0));
        put(mBoard, lid, HIDE); put(mCaps, lid, GOLD); put(mPlane, X(lid, T(0, -.0235, 0), RX(PI / 2), S(W - .07, H - .07, 1)), LINING);
        put(mPlane, X(lid, T(0, .0245, 0), RX(-PI / 2), S(W - .1, H - .1, 1)), { kind: 5, col: [.80, .50, .21], rough: .34, a: tCover });

        // الشريط وختم الشمع
        const rb = ease(part(t, 3.6, 3.78)), sl = part(t, 3.8, 3.93), zb = .66;
        if (rb > .01) { put(mBand, X(T(-W / 2 - .01, hy + .028, zb), S(rb, 1, 1), T(W / 2 + .01, 0, 0)), SEAL); put(mDrop, T(-W / 2 - .014, hy - .05, zb), SEAL); }
        if (sl > .01) st.fade(sl * 4, () => { const w = X(T(0, hy + .03 + (1 - sl * sl) * 1.1, zb), RY(-.12), S(1.75)); put(mWax, w, SEAL); put(mPlane, X(w, T(0, .0272, 0), RX(-PI / 2), S(.155)), { kind: 5, col: [.62, .2, .12], rough: .3, a: tMark }); });

        // القلم: يستقر بجوار الملف المغلق، ويكتب في الخطوتين الثانية والثالثة
        const lie = Math.max(1 - part(t, .02, .2), part(t, 3.62, 3.8)), hold = part(t, 1.2, 1.36) * (1 - part(t, 2.93, 3.05));
        st.fade(lie, () => drawPen(X(R, T(W / 2 + .36, .045, .72), RY(.1), RX(-PI / 2))));
        if (hold > .01) {
          const a = inkO.tip(wo), b = inkD.tip(wd), shift = ease(part(t, 1.95, 2.38)), pa = at(X(R, mO), [a[0] * PW, .006, a[1] * PH]), pb = at(X(R, fly([0, 0, 0, 0, 0], [.012, top + .022, .008, 0, -.014], 1)), [b[0] * PW, .006, b[1] * PH]);
          const p = pa.map((v, k) => v + (pb[k] - v) * shift), lift = (shift < 1 ? a[2] : b[2]) * .05 + Math.sin(shift * PI) * .4 + (1 - hold) * .5, busy = Math.sin(t * 95) * .02 * (wo > 0 && wo < 1 || wd > 0 && wd < 1 ? 1 : 0);
          st.fade(hold * 2, () => { st.draw(mPlane, X(T(p[0] + .24 + lift * .3, .088 + shift * .05, p[2] - .06), RX(-PI / 2), RZ(.5), S(.95, .3, 1)), { kind: 8 }, .5); drawPen(X(T(p[0] - (1 - hold) * .12, p[1] + lift, p[2]), RX(.44 + busy), RZ(-.6 + busy))); });
        }
      },
    };
  }

  /* ───────── ٣) كتاب الدستور ───────── */
  function book(st) {
    const W = 1.5, H = 2.12, N = 26, data = st.opt.articles || [];
    const paper = (x, w, h, right) => {
      x.fillStyle = "#ecdcc0"; x.fillRect(0, 0, w, h);
      for (let k = 0; k < 900; k++) { x.fillStyle = `rgba(120,80,40,${Math.random() * .05})`; x.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 5, 1 + Math.random() * 2); }
      const g = x.createLinearGradient(right ? 0 : w, 0, right ? w * .3 : w * .7, 0); g.addColorStop(0, "rgba(70,40,18,.42)"); g.addColorStop(.35, "rgba(70,40,18,.12)"); g.addColorStop(1, "rgba(70,40,18,0)"); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.strokeStyle = "#8d5e36"; x.lineWidth = 3; x.strokeRect(70, 70, w - 140, h - 140); x.lineWidth = 1.5; x.strokeRect(84, 84, w - 168, h - 168);
    };
    const page = (art, right, no) => st.tex(1024, 1448, (x, w, h) => {
      paper(x, w, h, right); if (!art) return;
      x.fillStyle = "#6f4327"; x.font = `700 92px ${HEAD()}`; x.fillText(art.title, w / 2, 300);
      x.fillRect(w / 2 - 90, 340, 180, 4);
      x.fillStyle = "#2a190f"; let size = 104, lines; do { size -= 4; x.font = `400 ${size}px ${HEAD()}`; lines = Math.ceil(x.measureText(art.text).width / (w - 260) * 1.12); } while (size > 46 && lines * size * 1.7 > h - 640);
      wrapText(x, art.text, w / 2, 410 + Math.max(size, (h - 620 - (lines - 1) * size * 1.7) / 2), w - 240, size * 1.7);
      x.fillStyle = "#8d5e36"; x.font = `400 44px ${HEAD()}`; x.fillText(no, w / 2, h - 118);
    });
    const title = st.tex(1024, 1448, (x, w, h) => {
      paper(x, w, h, true); x.strokeStyle = x.fillStyle = "#6f4327"; x.lineWidth = 9; x.lineCap = "round";
      x.beginPath(); x.moveTo(w / 2, 330); x.lineTo(w / 2, 640); x.moveTo(w / 2 - 80, 645); x.lineTo(w / 2 + 80, 645); x.moveTo(w / 2 - 190, 385); x.lineTo(w / 2 + 190, 385); x.stroke();
      for (const s of [-1, 1]) { x.lineWidth = 4; x.beginPath(); x.moveTo(w / 2 + s * 190, 385); x.lineTo(w / 2 + s * 190 - 78, 540); x.moveTo(w / 2 + s * 190, 385); x.lineTo(w / 2 + s * 190 + 78, 540); x.stroke(); x.beginPath(); x.ellipse(w / 2 + s * 190, 540, 84, 40, 0, 0, PI); x.fill(); }
      x.beginPath(); x.arc(w / 2, 330, 17, 0, 7); x.fill();
      x.fillStyle = "#2a190f"; x.font = `700 132px ${HEAD()}`; x.fillText(st.opt.title || "الدستور", w / 2, 900); x.font = `400 60px ${HEAD()}`; x.fillStyle = "#6f4327"; x.fillText(st.opt.subtitle || "", w / 2, 1010);
    });
    const AR = "٠١٢٣٤٥٦٧٨٩", num = (n) => String(n).replace(/\d/g, (d) => AR[d]);
    const pg = data.slice(0, 7).map((a, k) => page(a, k % 2 === 1, num(k + 1))), blank = page(null, true, ""), at = (k) => (k < 0 ? title : pg[k] || blank);
    const leaves = Math.max(1, Math.floor(pg.length / 2));
    // شكل الورقة المستقرة: ترتفع عند الكعب ثم تنحدر بهدوء
    const rest = (q) => [q * W * .985, .2 * (1 - Math.exp(-7 * q)) * (1 - .42 * q)];
    const sheet = () => { const g = new Geo(), id = []; for (let k = 0; k <= N; k++) id.push([0, 1].map((r) => g.vert([0, 0, 0], [0, 1, 0], k / N, r))); for (let k = 0; k < N; k++) g.quad(id[k][0], id[k][1], id[k + 1][1], id[k + 1][0]); return g; };
    // ميل كل جزء من الورقة المستقرة وطوله. الورقة الطائرة تنتقل بين ميلها على اليسار وميلها على اليمين،
    // فلا تتمدد ولا تنزل تحت الصفحة التي تحتها في أي لحظة
    const bits = Array.from({ length: N }, (_, k) => { const a = rest(k / N), b = rest((k + 1) / N); return [Math.hypot(b[0] - a[0], b[1] - a[1]), Math.atan2(b[1] - a[1], b[0] - a[0])]; });
    const shape = (buf, t, lift) => {
      // t: ٠ = على اليسار، ١ = على اليمين. طرف الورقة يسبق كعبها عند الرفع ويتأخر عنه عند النزول
      const pts = [[0, lift]], curl = .3 * Math.sin(PI * t) * (Math.cos(PI * t) + .35); let x = 0, y = lift;
      bits.forEach(([len, a], k) => { const th = PI - a + (2 * a - PI) * ease(clamp(t + curl * ((k + .5) / N - .5))); x += Math.cos(th) * len; y += Math.sin(th) * len; pts.push([x, y]); });
      let o = 0;
      for (let k = 0; k <= N; k++) {
        const A = pts[Math.max(0, k - 1)], B = pts[Math.min(N, k + 1)], t = norm([B[0] - A[0], B[1] - A[1], 0]);
        for (let r = 0; r < 2; r++) { buf[o++] = pts[k][0]; buf[o++] = pts[k][1]; buf[o++] = (r ? 1 : -1) * H / 2; buf[o++] = -t[1]; buf[o++] = t[0]; buf[o++] = 0; buf[o++] = k / N; buf[o++] = r; }
      }
      return buf;
    };
    const mkSheet = (t, lift) => { const g = sheet(); g.v = [...shape(new Array(g.v.length), t, lift)]; return g; };
    const mR = st.mesh(mkSheet(1, .012)), mL = st.mesh(mkSheet(0, .012));
    const mFly = st.mesh(sheet(), true), sheetV = new Float32Array((N + 1) * 16);
    const block = new Geo();
    for (const s of [-1, 1]) for (const z of [-1, 1]) { const id = []; for (let k = 0; k <= N; k++) { const [x, y] = rest(k / N); id.push([block.vert([s * x, 0, z * H / 2 * .995], [0, 0, z]), block.vert([s * x, y + .008, z * H / 2 * .995], [0, 0, z])]); } for (let k = 0; k < N; k++) block.quad(id[k][0], id[k][1], id[k + 1][1], id[k + 1][0]); }
    for (const s of [-1, 1]) { const [x, y] = rest(1), n = [s, 0, 0], h = H / 2 * .995; block.quad(block.vert([s * x, 0, -h], n), block.vert([s * x, y + .008, -h], n), block.vert([s * x, y + .008, h], n), block.vert([s * x, 0, h], n)); }
    const mBlock = st.mesh(block);
    const mCover = st.mesh(new Geo().add(rbox(W + .1, .05, H + .14, .022), T(W / 2 + .06, -.03, 0)).add(rbox(W + .1, .05, H + .14, .022), T(-W / 2 - .06, -.03, 0)).add(rbox(.2, .05, H + .14, .022), T(0, -.045, 0)));
    const mTape = st.mesh(new Geo().add(rbox(.07, .006, .62, .002), X(T(.1, -.012, H / 2 + .3), RX(.06)))), mPlane = st.mesh(plane(1, 1));
    let goal = 0, now = 0, yaw = 0, yawT = 0;
    return {
      next() { goal = goal >= leaves - .01 ? 0 : Math.min(leaves, Math.floor(goal + .001) + 1); st.on ? st.wake() : (now = goal, st.once()); },
      point(x) { yawT = x * .22; st.wake(); },
      still() { now = goal; yaw = yawT = 0; },
      sim(dt) { const v = (Math.abs(goal - now) > 1 ? 1.5 : .85) * dt; now += clamp(goal - now, -v, v); yaw += (yawT - yaw) * Math.min(1, dt * 3); },
      idle: () => Math.abs(goal - now) < .002 && Math.abs(yaw - yawT) < .002,
      frame(asp) { const d = (asp < 1.35 ? 5.75 * 1.35 / asp : 5.75) / st.css("--zoom", 1); st.camera([Math.sin(yaw - .12) * d * .62, d * .72, Math.cos(yaw - .12) * d * .69], [0, .02, .06], .52); },
      paint() {
        st.draw(mPlane, X(T(0, -.075, .1), RX(-PI / 2), S(5.2, 4.2, 1)), { kind: 8 }, .85);
        st.draw(mCover, I, LEATHER([.085, .028, .016])); st.draw(mBlock, I, EDGE); st.draw(mTape, I, SEAL);
        // الكتاب العربي يُقلب من اليسار إلى اليمين
        const done = Math.floor(now + 1e-4), top = Math.min(leaves, done);
        const right = at(2 * top - 1), leftK = Math.min(leaves, Math.ceil(now - 1e-4)) * 2;
        const k = Math.floor(now), q = now - k, up = q > 1e-4 && q < 1 - 1e-4;
        let tip = 0, far = 1, dark = 0;
        if (up) { const v = shape(sheetV, q, .017), o = N * 16; tip = v[o] / W; far = .05 + .3 * v[o + 1]; dark = .5; st.update(mFly, v); }
        // ظل الورقة المرفوعة على الصفحتين تحتها، يضيق كلما اقتربت
        st.draw(mR, I, { kind: 7, a: right, col: [tip, far, dark] }); st.draw(mL, I, { kind: 7, a: blank, b: at(leftK), col: [-tip, far, dark] });
        if (up) st.draw(mFly, I, { kind: 7, a: at(2 * k + 1), b: at(2 * k) });
      },
    };
  }

  const BUILD = { scales, file, book };
  window.LawScene = {
    async create(canvas, name, opt = {}) {
      try { await Promise.race([Promise.all([document.fonts.load(`700 60px ${HEAD()}`, "الدستور"), document.fonts.load(`400 60px ${HEAD()}`, "الدستور")]), new Promise((r) => setTimeout(r, 2500))]); } catch {}
      try { const st = new Stage(canvas, BUILD[name], opt); st.api = st.scene; return st; } catch (e) { console.warn("LawScene:", e.message); canvas.classList.add("no-gl"); return null; }
    },
  };
})();
