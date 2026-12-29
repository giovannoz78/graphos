// The Connection · Del fuego al píxel — la caverna dentro de la caja · version 2
import * as THREE from 'three';
const A = 2870 / 2712;                                   // alto de la portada (ancho = 1)
const FX = 960 / 2712 - .5, FY = (.5 - 2560 / 2870) * A;  // lugar exacto de la hoguera impresa
const base = new URL('./arte/', import.meta.url).href;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const COMUN = /* glsl */`
precision highp float;
uniform float T,uR,uFue,uFrio,uTem,uM,uL,uK; uniform vec3 uF;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.15;}
// hasta donde llego la luz: ahi empieza el color
float alcance(vec3 p){float d=distance(p,uF);float n=fb(p.xy*9.+p.z*7.);return uR-d+(n-.5)*.34;}
// luz que sale de atras, por las juntas
const vec3 LB=vec3(0.,-.10,-.92);
float halo(vec2 p){vec2 q=(p-vec2(0.,-.10))/vec2(1.,.92);return exp(-dot(q,q)*2.6);}
vec3 atras(vec3 p,vec3 n,float k){vec3 L=LB-p;float d=length(L);return vec3(1.06,.98,.84)*uL*mix(.8,.25+.95*max(dot(n,L/d),0.),k)*1.0/(1.+3.0*d*d);}
vec2 alab(vec2 p,float a){return a*vec2(sin(8.*p.x+1.7*sin(6.*p.y+.6)+.4)+.55*sin(17.*p.y+1.4*sin(11.*p.x)+2.1),sin(7.4*p.y+1.6*sin(6.6*p.x+2.)+1.9)+.55*sin(15.5*p.x+1.5*sin(12.*p.y+.8)));}
vec3 papel(float l){return mix(vec3(.085,.06,.17),vec3(.60,.64,.86),l);}
vec3 luz(vec3 c,vec3 p,vec3 n,float k){
  vec3 L=uF-p;float d=length(L);float nl=mix(1.,.30+.80*max(dot(n,L/d),0.),k);
  float w=uFue*nl*1.95/(1.+2.3*d*d);w=mix(w,floor(w*6.+.5)/6.,.45);
  vec3 G=vec3(0.,.12,-.40)-p;float e=length(G);float f=uFrio*(.45+.55*max(dot(n,G/e),0.))*1.35/(1.+3.2*e*e);
  vec3 cal=mix(vec3(1.20,.92,.66),vec3(1.05,.82,.72),smoothstep(.2,1.4,d));
  return c*(mix(vec3(.20,.17,.30),vec3(.17,.155,.17),uM)+cal*w+vec3(.42,.86,1.30)*f*.55*(1.-uM)+atras(p,n,k));
}
vec4 pinta(vec3 li,vec3 co,vec3 p,vec3 n,float k){
  float a=alcance(p),m=smoothstep(-.02,.05,a);
  vec3 s=papel(li.r)*(.26+1.05*uFue*exp(-2.6*distance(p,uF)));
  vec3 o=mix(s,luz(co,p,n,k),m);
  o+=vec3(1.,.55,.16)*exp(-pow((a-.015)/.030,2.))*.55*step(.02,uR)*li.r;       // el borde de la luz mientras avanza
  return vec4(o,1.);
}`;
const VS = /* glsl */`varying vec2 vU;varying vec3 vP,vN;void main(){vU=uv;vP=position;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

export async function crearCaverna(grupo) {
  const TL = new THREE.TextureLoader();
  const tx = async (n, mip = true) => { const t = await TL.loadAsync(base + n + '?v=4'); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = 4; return t; };
  const bin = async n => new Float32Array(await (await fetch(base + n + '?v=4')).arrayBuffer());
  const [pc, pl, sc, sl, bc, bl, rup, cc, cl, lc, ll, fl, por, gp, gs, mc, mr, lo, de] = await Promise.all([
    tx('pared_color.webp'), tx('pared_linea.webp'), tx('piso_color.webp'), tx('piso_linea.webp'), tx('boca_color.webp'), tx('boca_linea.webp'), tx('rupestre.webp'),
    tx('carlo_color.webp'), tx('carlo_linea.webp'), tx('lena_color.webp'), tx('lena_linea.webp'), tx('llama.webp'), tx('portada.webp'), bin('pared.bin'), bin('piso.bin'), tx('muro_campo.webp'), tx('muro_relieve.webp'), tx('losa_campo.webp'), bin('destinos.bin')]);
  const U = { T: { value: 0 }, uR: { value: 0 }, uFue: { value: 0 }, uFrio: { value: 0 }, uTem: { value: 0 }, uF: { value: new THREE.Vector3(FX, FY + .13, -.16) }, uQ: { value: 0 }, uAn: { value: 0 }, uG: { value: 0 }, uV: { value: 0 }, uRe: { value: 0 }, uM: { value: 0 }, uL: { value: 0 }, uK: { value: 0 } };
  const dentro = { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc };
  const mat = (vs, fs, u = {}, o = {}) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: COMUN + fs, uniforms: { ...U, ...u }, side: THREE.DoubleSide, ...dentro, ...o });
  const add = (g, m, r) => { const o = new THREE.Mesh(g, m); o.renderOrder = r; o.frustumCulled = false; grupo.add(o); return o; };

  // ventana: solo se ve la caverna a traves de la tapa
  const ven = add(new THREE.PlaneGeometry(1, A), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp, side: THREE.DoubleSide }), 0);

  // mallas horneadas
  const malla = (a, nu, nv) => {
    const n = nu * nv, p = new Float32Array(n * 3), q = new Float32Array(n * 2), ix = [];
    for (let i = 0; i < n; i++) { p.set(a.subarray(i * 5, i * 5 + 3), i * 3); q[i * 2] = a[i * 5 + 3]; q[i * 2 + 1] = 1 - a[i * 5 + 4]; }
    for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) { const k = j * nu + i; ix.push(k, k + 1, k + nu, k + 1, k + nu + 1, k + nu); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(q, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
  };
  const gPared = malla(gp, 150, 100), gPiso = malla(gs, 50, 50);
  // normales hacia adentro
  for (const g of [gPared, gPiso]) { const P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { const dx = -P.getX(i), dy = .06 - P.getY(i), dz = -.45 - P.getZ(i); if (N.getX(i) * dx + N.getY(i) * dy + N.getZ(i) * dz < 0) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); } }

  // cada punto de la cueva sabe que lugar del muro va a ocupar
  { const P = gPared.attributes.position, Q = gPared.attributes.uv, m = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const th = Math.PI * Q.getX(i), r = 1.25 * Q.getY(i); m[i * 3] = -Math.cos(th) * r; m[i * 3 + 1] = -.545 + Math.sin(th) * r; m[i * 3 + 2] = -1.10; } gPared.setAttribute('muro', new THREE.BufferAttribute(m, 3)); }
  const VM = /* glsl */`attribute vec3 muro;uniform float uM;varying vec2 vU,vQ;varying vec3 vP,vN;varying float vM;void main(){vU=uv;vQ=muro.xy;
    float r=length(muro.xy-vec2(0.,-.545))/1.25;float m=clamp(uM*1.55-.55*r,0.,1.);m=m*m*(3.-2.*m);vM=m;vP=mix(position,muro,m);vN=mix(normal,vec3(0.,0.,1.),m);gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`;
  // paredes: la pintura rupestre corre desde el fuego hacia el fondo y se vuelve pixel
  add(gPared, mat(VM, /* glsl */`
  varying vec2 vU,vQ;varying vec3 vP,vN;varying float vM;uniform sampler2D tC,tL,tR,tM,tE;uniform float uAn;
  vec2 bicho(vec2 q,float c,float y0,float w,float tipo,float f){   // q=(profundidad,altura)
    float h=tipo<.5?w*.454:w*1.15;vec2 p=vec2((q.x-c)/w+.5,(q.y-y0)/h);
    if(p.x<-.1||p.x>1.1||p.y<-.05||p.y>1.05)return vec2(0.);
    float pie=clamp(1.-p.y/.42,0.,1.),lado=p.x>.5?1.:-1.;
    p.y-=.035*abs(sin(f));p.x+=pie*.085*sin(f+lado*1.1+(fract(p.x*4.)>.5?1.6:0.))+.012*sin(f*.5+p.y*3.);
    if(p.x<0.||p.x>1.||p.y<0.||p.y>1.)return vec2(0.);
    vec2 a=tipo<.5?vec2(8.+p.x*1000.,8.+(1.-p.y)*454.):vec2(8.+p.x*430.,500.+(1.-p.y)*495.);
    return textureLod(tR,vec2(a.x,1024.-a.y)/1024.,.6).rg;}
  float mano(vec2 q,vec2 c,float s,float g){vec2 p=q-c;p=mat2(cos(g),sin(g),-sin(g),cos(g))*p/s+.5;if(p.x<0.||p.x>1.||p.y<0.||p.y>1.)return 0.;return textureLod(tR,vec2(504.+p.x*512.,1024.-(1020.-p.y*512.))/1024.,.6).r;}
  void main(){
    vec3 n=normalize(vN);
    // las grietas se corren hasta quedar rectas
    vec2 al0=alab(vQ,.030),g=vQ+(1.-vM)*al0,h=vQ-vM*alab(vQ-vM*al0,.030);vec2 hp=vec2(h.x,max(h.y+.545,0.));vec2 uw=vec2(atan(hp.y,-hp.x)/3.14159265,length(hp)/1.25);uw=mix(vU,uw,step(.001,vM));
    vec2 dx=dFdx(vU),dy=dFdy(vU);vec3 c=textureGrad(tC,uw,dx,dy).rgb,l=textureGrad(tL,uw,dx,dy).rgb;float tinta=1.-l.r;
    vec3 F=texture2D(tM,vec2(g.x/2.5+.5,(g.y+.545)/1.25)).rgb;float e=F.r*.10,to=F.g,es=step(.5,F.b);
    if(es<.5||e<.0035){float q=es<.5?h2(floor(vQ/.021)):.5;if(vM>.52+.30*q+.1*to)discard;}
    vec2 q=vec2(-vP.z,vP.y);float iz=step(vP.x,0.);
    vec2 w=vec2(min(-vP.z,1.04)+(vP.x+.6)*1.05,vP.y);float px=smoothstep(1.44,1.50,w.x);float b=mix(.010,.030,smoothstep(1.45,2.0,w.x));b=floor(b*250.+.5)/250.;vec2 qq=mix(w,(floor(w/b)+.5)*b,step(.02,px));
    float t=uAn;vec2 r=vec2(0.);
    #define COR(o,v) (mod(o+t*v,3.1)-.40)
    if(vP.x<.47&&vP.y<.45){r=max(r,bicho(qq,COR(.90,.160),-.16,.70,0.,t*5.2));r=max(r,bicho(qq,COR(1.95,.160),-.11,.62,0.,t*5.7+2.));r=max(r,bicho(qq,COR(2.98,.160),-.16,.70,0.,t*5.4+4.));r=max(r,bicho(qq,COR(1.38,.195),.20,.21,1.,t*7.1+1.));r=max(r,bicho(qq,COR(2.5,.195),.17,.23,1.,t*6.7+3.));}
    float gr=.72+.45*fb(vP.zy*42.);
    float al=r.x*clamp(gr,0.,1.);
    vec3 och=mix(vec3(.94,.50,.16),vec3(.30,.09,.08),clamp(r.y,0.,1.));
    float hh=h2(floor(w/b));vec3 azu=mix(mix(vec3(.45,.42,.95),vec3(.22,.80,.78),hh),vec3(.10,.10,.34),clamp(r.y,0.,1.)*.7);
    vec3 pin=mix(och,azu,smoothstep(1.46,1.74,w.x));
    al*=1.-smoothstep(.0,.16,vM+uM*.9);al*=1.-step(hh,smoothstep(.10,.36,vP.x+.12*smoothstep(.1,.4,vP.y))*1.02);
    vec2 ce=abs(fract(w/b)-.5);float jun=step(.02,px)*smoothstep(.36,.46,max(ce.x,ce.y));
    float m=0.;if(iz>.5){m=max(mano(q,vec2(.12,.30),.21,.25),max(mano(q,vec2(.33,.36),.19,-.2),mano(q,vec2(.52,.27),.16,.1)));}else{m=max(mano(q,vec2(.14,.27),.20,-.25),mano(q,vec2(.38,.33),.18,.2));}
    c=mix(c,vec3(.97,.60,.24),m*.80*gr*(1.-smoothstep(.0,.35,vM)));
    c=mix(c,pin,al*.94*(1.-jun*.8));c=mix(c,vec3(.20,.09,.17),tinta*.85);
    vec4 o=pinta(l,c,vP,n,1.);
    float bri=al*smoothstep(1.46,1.8,w.x)*(1.-jun)*(1.-tinta)*smoothstep(0.,.1,alcance(vP));o.rgb+=azu*bri*(.38+.2*sin(T*5.+hh*30.));
    o.rgb+=och*al*(1.-smoothstep(1.46,1.74,w.x))*(1.-tinta)*(.16+.10*uFue)*smoothstep(0.,.1,alcance(vP));
    float kb=smoothstep(.45,.95,vM);
    if(kb>0.){
      // piedra palida, doble borde y la escena tallada, que llega en cuadrados
      float fr=smoothstep(.010,.013,e),in_=smoothstep(.0215,.0235,e);
      float bl=uK<.34?.030:(uK<.6?.015:(uK<.82?.0075:.0));vec2 k=bl>0.?(floor(vQ/bl)+.5)*bl:vQ;float sa=step(h2(floor(vQ/.030)),uK*2.2);
      vec2 ru=vec2(k.x/1.6+.5,(k.y+.545)/1.25);float lod=bl>0.?2.:0.;float s=.0016;
      float r0=textureLod(tE,ru,lod).r,rx=textureLod(tE,ru+vec2(s/1.6,0.),lod).r-textureLod(tE,ru-vec2(s/1.6,0.),lod).r,ry=textureLod(tE,ru+vec2(0.,s/1.25),lod).r-textureLod(tE,ru-vec2(0.,s/1.25),lod).r;
      vec2 dl=normalize(vQ-vec2(0.,-.45)+1e-4);vec2 df=normalize(vQ-uF.xy);vec2 dir=normalize(mix(df,dl,uL)+1e-4);
      float rel=dot(vec2(rx,ry),dir)*in_*sa;r0*=in_*sa;
      float hz=halo(vQ)*uL;
      vec3 pi=mix(vec3(.80,.755,.67),vec3(.93,.90,.83),to)*(.95+.07*fb(vQ*26.));
      vec3 L=uF-vP;float d=length(L);vec3 lu=vec3(.23,.21,.25)+vec3(.12,.11,.09)*uL+vec3(1.15,.80,.55)*uFue*1.5/(1.+2.3*d*d)+vec3(1.04,.95,.80)*hz*(.40+.80*exp(-max(e-.007,0.)/.0042)+.40*exp(-max(e-.007,0.)/.040))+atras(vP,vec3(0.,0.,1.),0.)*.25;
      vec3 b=pi*lu*(1.-.40*r0)*(1.+clamp(rel*(bl>0.?.8:1.5),-.55,.7))*mix(.80,1.,fr)*mix(1.07,1.,in_);
      float li=1.-smoothstep(.0010,.0024,abs(e-.0225));b=mix(b,b*vec3(.42,.34,.40),li*.8);b=mix(mix(vec3(.16,.09,.14),vec3(1.12,1.02,.80),clamp(uL*(.25+1.1*halo(vQ)),0.,1.)),b,smoothstep(.0055,.0085,e));
      o.rgb=mix(o.rgb,b,kb);
    }
    gl_FragColor=o;
  }`, { tC: { value: pc }, tL: { value: pl }, tR: { value: rup }, tM: { value: mc }, tE: { value: mr } }), 1);
  add(gPiso, mat(`uniform float uM;varying vec2 vU;varying vec3 vP,vN;void main(){vU=uv;float m=clamp(uM*1.45-.45*smoothstep(-1.2,0.,position.z),0.,1.);m=m*m*(3.-2.*m);vP=vec3(position.x,mix(position.y,-.505-.03*smoothstep(-.18,-.03,position.z),m),position.z);vN=mix(normal,vec3(0.,1.,0.),m);gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`, /* glsl */`varying vec2 vU;varying vec3 vP,vN;uniform sampler2D tC,tL,tM;void main(){
    float m=clamp(uM*1.45-.45*smoothstep(-1.2,0.,vP.z),0.,1.);m=m*m*(3.-2.*m);vec2 q=vP.xz,a0=alab(q,.034),g=q+(1.-m)*a0,h=q-m*alab(q-m*a0,.034);
    vec2 dx=dFdx(vU),dy=dFdy(vU),uw=vec2(h.x/1.8+.5,1.+(h.y+.022)/1.26);vec3 l=textureGrad(tL,uw,dx,dy).rgb,c=textureGrad(tC,uw,dx,dy).rgb;
    vec4 o=pinta(l,c,vP,normalize(vN),1.);vec3 F=texture2D(tM,vec2(g.x/1.8+.5,1.+(g.y+.022)/1.26)).rgb;float e=F.r*.10,kb=smoothstep(.4,.9,m);
    vec3 ro=F.g>.86?vec3(.90,.80,.70):mix(vec3(.62,.33,.28),vec3(.80,.49,.42),F.g);ro*=.90+.18*fb(q*22.)+.05*F.g;ro=mix(vec3(.26,.12,.14),ro,smoothstep(.002,.0055,e));
    vec3 n=vec3(0.,1.,0.),V=normalize(vec3(0.,.1,1.7)-vP);vec3 b=luz(ro,vP,n,1.);b+=vec3(.95,.85,.70)*uL*.20*exp(-pow(vP.x/.55,2.))*smoothstep(-.35,-1.0,vP.z)*(.7+.6*fb(q*vec2(9.,3.)));o.rgb=mix(o.rgb,b,kb);
    vec2 s=(vP.xz-vec2(.20,-.13))/vec2(.17,.045);o.rgb*=1.-.45*exp(-dot(s,s));gl_FragColor=o;}`, { tC: { value: sc }, tL: { value: sl }, tM: { value: lo } }), 1);

  // el lugar que aparece cuando la cueva se abre: revoque, boveda, dos mensulas
  const pf = []; for (let i = 0; i <= 8; i++) pf.push([-.80, -.56 + .86 * i / 8]); for (let i = 1; i < 28; i++) { const a = Math.PI * i / 28; pf.push([-Math.cos(a) * .80, .30 + .62 * Math.pow(Math.sin(a), .92)]); } for (let i = 8; i >= 0; i--) pf.push([.80, -.56 + .86 * i / 8]);
  const mSala = mat(VS, /* glsl */`varying vec2 vU;varying vec3 vP,vN;void main(){vec3 n=normalize(vN);float f=step(.5,vU.x);
    vec3 c=vec3(.95,.86,.70)*(.94+.10*fb(vP.xy*5.+vP.z*4.));float d2=0.;
    vec3 o=c*(vec3(.20,.18,.20)+vec3(1.1,.78,.52)*uFue*.9/(1.+2.3*dot(uF-vP,uF-vP))+atras(vP,n,1.)*.9);
    if(f>.5){o+=c*vec3(1.04,.95,.78)*uL*halo(vP.xy*.8)*.30;}
    float a=abs(vP.z+.66);float co=(1.-f)*step(.285,vP.y);vec3 pi=vec3(.52,.49,.47)*(.8+.4*vn(vec2(floor(atan(vP.y-.30,vP.x)*9.)*3.,1.)));
    float ju=smoothstep(.03,.06,abs(fract(atan(vP.y-.30,vP.x)*9.)-.5)*0.+min(fract(atan(vP.y-.30,vP.x)*9.),1.-fract(atan(vP.y-.30,vP.x)*9.)));
    vec3 r=mix(vec3(.16,.09,.14),pi,ju)*(vec3(.30,.27,.29)+atras(vP,n,0.)*1.1+vec3(1.,.7,.45)*uFue*.5);o=mix(o,r,co*(1.-step(.030,a)));o=mix(o,vec3(.16,.09,.14),co*(1.-smoothstep(.003,.005,abs(a-.030))));
    float es=f>.5?min(.80-abs(vP.x),1.):vP.z+1.14;o=mix(o,vec3(.20,.12,.16),(1.-smoothstep(.003,.006,es))*step(vP.y,.30));
    gl_FragColor=vec4(o,1.);}`);
  const sala = []; {
    const n = pf.length, p = [], u = [], N = [], ix = []; for (let j = 0; j < 9; j++) for (let i = 0; i < n; i++) { p.push(pf[i][0], pf[i][1], -.06 - 1.08 * j / 8); u.push(0, j / 8); const [x, y] = pf[i], l = Math.hypot(x, y > .3 ? y - .3 : 0); N.push(-x / l, y > .3 ? -(y - .3) / l : 0, 0); }
    for (let j = 0; j < 8; j++) for (let i = 0; i < n - 1; i++) { const k = j * n + i; ix.push(k, k + 1, k + n, k + 1, k + n + 1, k + n); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(ix); sala.push(add(g, mSala, 1));
    const f = new THREE.ShapeGeometry(new THREE.Shape(pf.map(q => new THREE.Vector2(...q)))); f.translate(0, 0, -1.14); const U2 = f.attributes.uv; for (let i = 0; i < U2.count; i++) U2.setXY(i, 1, 0); sala.push(add(f, mSala, 1));
  }
  // estalactitas y piedras, con contorno de tinta
  const R = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(77);
  const roca = (x, y, z, alto, ancho, dir) => {
    const pts = []; for (let i = 0; i <= 9; i++) { const k = i / 9; pts.push(new THREE.Vector2(Math.max(.0006, ancho * Math.pow(1 - k, .82) * (1 + .16 * Math.sin(k * 17 + x * 40)) ), dir * alto * k)); }
    const g = new THREE.LatheGeometry(pts, 14), P = g.attributes.position; const f = R() * 6;
    for (let i = 0; i < P.count; i++) { const px = P.getX(i), pz = P.getZ(i), an = Math.atan2(pz, px), k = Math.abs(P.getY(i)) / alto, w = 1 + .16 * Math.sin(an * 3 + f) + .08 * Math.sin(an * 5 + f * 2 + k * 6); P.setX(i, px * w + .16 * ancho * Math.sin(k * 3 + f) * k); P.setZ(i, pz * w); }
    g.translate(x, y, z); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < P.count; i++) if (N.getX(i) * (P.getX(i) - x) + N.getZ(i) * (P.getZ(i) - z) < 0) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i));
    return g;
  };
  const mRoca = mat(VS, /* glsl */`varying vec2 vU;varying vec3 vP,vN;void main(){float s=fb(vec2(vU.x*13.,vU.y*2.2+vP.x*9.));float e=abs(s-.5);float l=smoothstep(.010,.022,e)*1.;l=max(l,step(vn(vec2(vU.x*9.,vU.y*7.+4.)),.42));
    float z=smoothstep(.3,1.1,-vP.z);vec3 c=mix(mix(vec3(.80,.44,.29),vec3(.46,.42,.76),z),vec3(.55,.52,.50),uM)*(.78+.34*vn(vec2(vU.x*6.,vU.y*3.)));c=mix(vec3(.20,.09,.17),c,l);gl_FragColor=pinta(vec3(l),c,vP,normalize(vN),1.);}`);
  const mHull = mat(`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normal*.0062,1.);}`, `void main(){gl_FragColor=vec4(.17,.08,.15,1.);}`, {}, { side: THREE.FrontSide }), mHull2 = mHull.clone(); mHull2.uniforms = mHull.uniforms; mHull2.side = THREE.BackSide;
  const picos = [];
  for (const [x, y, z, h, w, d] of [[-.42, .60, -.24, .30, .055, -1], [-.33, .60, -.36, .19, .038, -1], [-.24, .58, -.62, .17, .036, -1], [.34, .60, -.22, .20, .042, -1], [.43, .58, -.34, .33, .052, -1], [.16, .50, -.66, .17, .034, -1], [-.10, .46, -.80, .20, .036, -1], [.02, .45, -.95, .13, .028, -1], [-.43, -.51, -.24, .17, .070, 1], [.445, -.51, -.30, .21, .075, 1], [-.31, -.50, -.62, .15, .055, 1], [.33, -.50, -.70, .20, .055, 1]]) {
    const g = roca(x, y, z, h, w, d), par = [add(g, mRoca, 1), add(g, d > 0 ? mHull2 : mHull, 1)]; picos.push({ x, y, z, d, par });
  }

  for (const x of [-.775, .775]) { const g = roca(x, .305, -.66, .12, .055, -1); sala.push(add(g, mRoca, 1), add(g, mHull, 1)); }

  // figuras planas (Carlo y Poldo, lena, boca)
  const VP = /* glsl */`varying vec2 vU;varying vec3 vP;uniform vec3 o3;uniform vec2 tam;void main(){vU=uv;vP=o3+vec3(position.xy*tam,0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`;
  const FP = /* glsl */`varying vec2 vU;varying vec3 vP;uniform sampler2D tC,tL;uniform vec3 nn;uniform float kk;void main(){vec4 c=texture2D(tC,vU),l=texture2D(tL,vU);if(c.a<.02)discard;vec4 o=pinta(l.rgb,c.rgb,vP,nn,0.);
    if(kk>0.){float a=smoothstep(0.,.1,alcance(vP));vec3 k=c.rgb*(vec3(.50,.47,.60)+vec3(.62,.46,.30)*uFue*smoothstep(1.,.0,vU.x*.8)+mix(vec3(.10,.26,.44),vec3(.4,.22,.08),uTem)*uFrio*.6*(1.-uM)+vec3(.05,.045,.05)*uL);
      // contraluz: el borde prendido y el cuerpo en sombra
      float ri=0.;for(int i=1;i<4;i++){float f=float(i)*.0052;ri+=(1.-texture2D(tC,vU+vec2(-f*.9,f)).a)+(1.-texture2D(tC,vU+vec2(f*.5,f)).a)*.5;}ri=clamp(ri/2.6,0.,1.)*uL;
      k=mix(k,(c.rgb*.75+.30)*vec3(1.10,.98,.80),ri*.85);o.rgb=mix(o.rgb,k,a);}
    gl_FragColor=vec4(o.rgb,c.a);}`;
  const q1 = new THREE.PlaneGeometry(1, 1);
  const plano = (x, y, z, w, h, a, b, r, k = 0, ex = {}) => add(q1, mat(VP, FP, { tC: { value: a }, tL: { value: b }, o3: { value: new THREE.Vector3(x, y, z) }, tam: { value: new THREE.Vector2(w, h) }, nn: { value: new THREE.Vector3(0, 0, 1) }, kk: { value: k } }, { transparent: true, depthWrite: false, ...ex }), r);
  const cw = 780 / 2712, ch = cw * 1026 / 768;
  plano(FX, FY, -.16, 660 / 2712 * 1.0, 330 / 2712, lc, ll, 5);
  plano(1900 / 2712 - .5, (.5 - 2740 / 2870) * A + ch / 2 + .006, -.10, cw, ch, cc, cl, 7, 1);
  plano(0, 0, -.004, 1, A, bc, bl, 9);

  // la hoguera: las tres llamas de la portada, cada una con su temblor
  const s1 = 1 / 2712;
  add(q1, mat(/* glsl */`varying vec2 vU;uniform vec3 o3;uniform vec2 tam;uniform float uG,T;void main(){vU=uv;vec3 p=o3+vec3(0.,.052*(1.-uG),0.)+vec3(position.x*tam.x*(.35+.65*uG),(position.y+.5)*tam.y*uG*(1.+.05*sin(T*7.3)+.04*sin(T*11.7)),0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`, /* glsl */`
    varying vec2 vU;uniform sampler2D tF;uniform float uG;
    vec4 cap(float i,vec2 u,float k){float y=u.y;u.x+=((fb(vec2(u.x*2.6+i*9.,y*2.3-T*(1.5+.35*i)))-.5)*.30+.035*sin(T*(4.1+i)+y*5.+i*2.))*pow(max(y-.10,0.),.9)*k;u.y+=(fb(vec2(u.x*5.+i*3.,T*1.7+i))-.5)*.16*y;
      u=clamp(u,.012,.988);return texture2D(tF,vec2((u.x+i)/3.,u.y));}
    void main(){vec4 a=cap(0.,vU,1.),b=cap(1.,vU,.9),c=cap(2.,vU,.8);vec3 o=a.rgb;float al=a.a;o=mix(o,b.rgb,b.a);o=mix(o,c.rgb,c.a);al=max(al,max(b.a,c.a));al*=smoothstep(.02,.16,uG);if(al<.02)discard;o*=1.+.10*(uFue-1.);gl_FragColor=vec4(o,al);}`,
    { tF: { value: fl }, o3: { value: new THREE.Vector3(FX, FY - 143 * s1 - .004, -.155) }, tam: { value: new THREE.Vector2(660 * s1, 843 * s1) } }, { transparent: true, depthWrite: false }), 6);
  // resplandor
  add(q1, mat(VP, /* glsl */`varying vec2 vU;varying vec3 vP;void main(){float d=length(vU-.5)*2.;float a=pow(max(1.-d,0.),2.2)*uFue*.42;gl_FragColor=vec4(vec3(1.,.55,.18)*a,0.);}`, { o3: { value: new THREE.Vector3(FX, FY + .14, -.17) }, tam: { value: new THREE.Vector2(1.0, 1.0) } }, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }), 4);

  // chispas -> pixeles: cada uno cae en una piedra y la talla
  const N = 48, gi = new THREE.InstancedBufferGeometry(); gi.index = q1.index; gi.setAttribute('position', q1.attributes.position); gi.setAttribute('uv', q1.attributes.uv); gi.instanceCount = N;
  const d1 = new Float32Array(N * 4), d2 = new Float32Array(N * 4);
  for (let q = 0; q < N; q++) { d1.set([de[q * 6], de[q * 6 + 1], q < 8 ? q * .05 : .14 + .86 * q / N, R()], q * 4); d2.set([0, R(), R(), 0], q * 4); }
  gi.setAttribute('d1', new THREE.InstancedBufferAttribute(d1, 4)); gi.setAttribute('d2', new THREE.InstancedBufferAttribute(d2, 4));
  add(gi, mat(/* glsl */`
    attribute vec4 d1,d2;uniform vec3 uF;uniform float T,uQ,uV,uRe,uTem;varying vec2 vQ;varying vec4 vD;varying vec3 vM;varying float vA;
    void main(){
      float p=clamp((uQ-d1.z*.72)/.28,0.,1.);float v=clamp((uV-d2.y*.45)/.55,0.,1.);p*=1.-v;float e=p*p*(3.-2.*p);
      vec3 a=uF+vec3((d2.y-.5)*.17,-.03+.06*d2.z,.012+.03*(d2.z-.5));vec3 z=vec3(d1.xy,-1.085);
      float ch=d2.y*6.283;vec3 c1=a+vec3((d2.z-.5)*.30,.34+.16*d2.y,.05+.10*d2.z*(d2.w+.4)),c2=vec3(mix(a.x,z.x,.5)+cos(ch)*.24,z.y+.10*sin(ch),-.62+.22*sin(ch*2.));
      vec3 o=mix(mix(mix(a,c1,e),mix(c1,c2,e),e),mix(mix(c1,c2,e),mix(c2,z,e),e),e);
      float li=(1.-e)*step(.001,e);o.x+=li*.022*sin(T*3.1+ch*3.)*min(1.,e*5.);o.y+=li*.012*sin(T*4.3+ch*5.);
      float m=smoothstep(.34,.70,p);float tr=uTem*e;m*=1.-.85*tr*(.55+.45*sin(T*2.+ch*4.));
      float at=smoothstep(.9,1.,e);
      o.z+=at*(d2.x*(.055+.012*sin(T*1.6))*uRe);o.y+=tr*.007*sin(T*6.+ch*7.);o.x+=tr*.004*sin(T*7.3+ch*11.);
      float s=mix(mix(.026,.040,d2.z)*(1.+d2.w*.45),.024,smoothstep(.45,.95,e))*smoothstep(0.,.10,e)*(1.-smoothstep(.955,1.,e));
      float g=(1.-m)*.35*sin(T*2.6+ch*3.)+(1.-at)*m*.5*sin(T*1.1+ch);g*=1.-at*(1.-tr);
      vec2 q=position.xy*s*1.18;q=mat2(cos(g),sin(g),-sin(g),cos(g))*q;
      vec4 mv=modelViewMatrix*vec4(o,1.);mv.xy+=0.;vec4 wv=modelViewMatrix*vec4(o+vec3(q,0.),1.);
      vQ=(uv-.5)*2.36;vD=vec4(p*.93,d2.x,d2.z,ch);vM=vec3(m,tr,at);vA=step(.002,p)*(1.-step(.999,v));gl_Position=vA<.5?vec4(2.,2.,2.,1.):projectionMatrix*wv;}`, /* glsl */`
    varying vec2 vQ;varying vec4 vD;varying vec3 vM;varying float vA;uniform float uRe;
    vec3 gama(float t){vec3 c=mix(vec3(1.,.89,.48),vec3(1.,.71,.23),smoothstep(0.,.14,t));c=mix(c,vec3(.98,.51,.18),smoothstep(.14,.28,t));c=mix(c,vec3(.93,.31,.24),smoothstep(.28,.42,t));c=mix(c,vec3(.88,.40,.60),smoothstep(.42,.55,t));c=mix(c,vec3(.65,.47,.85),smoothstep(.55,.68,t));c=mix(c,vec3(.36,.56,.88),smoothstep(.68,.82,t));return mix(c,vec3(.21,.76,.71),smoothstep(.82,1.,t));}
    float forma(vec2 p,float m){float y=p.y;float w=y<-.15?1.:mix(1.,.0,pow(clamp((y+.15)/1.12,0.,1.),1.35));vec2 g=vec2(p.x,p.y+.18);float go=y<-.15?length(vec2(g.x/.66,(p.y+.15)/.78))-1.:abs(p.x)/max(.66*w,.001)-1.;go=clamp(go,-1.,1.)*.55;
      vec2 b=abs(p)-.74;float sq=length(max(b,0.))+min(max(b.x,b.y),0.)-.14;return mix(go,sq,m);}
    void main(){float m=vM.x;float d=forma(vQ,m);float w=fwidth(d)*.9+.001;float al=1.-smoothstep(-w,w,d);if(al<.01)discard;
      float mano=vD.y*vM.z,t=vD.x*(.80+.25*vD.z);
      vec3 c=gama(clamp(t,0.,1.));c=mix(gama(t*.30),vec3(.88,.80,.68),smoothstep(.45,.85,t));vec3 fr=mix(vec3(.16,.19,.46),vec3(.27,.25,.60),vD.z),enc=mix(vec3(.30,.86,.84),vec3(.62,.98,.90),vD.z);
      c=mix(c,mix(mix(c,fr,uRe*.86),enc,mano*uRe),vM.z);
      vec3 cal=gama(.02+.40*fract(vD.z*3.+vD.w));c=mix(c,mix(cal*vec3(.42,.24,.26),cal*1.14,mix(1.,vD.y,.85)),vM.y);
      float in_=1.-smoothstep(-w,w,forma(vQ*mix(1.75,1.95,m)+vec2(.10,mix(-.32,-.42,m)*mix(-1.,1.,m)*-.0+mix(.30,-.30,m)),m)+.02);
      c=mix(c,c+vec3(.20,.18,.14)*(.5+.5*mix(1.,vD.y,vM.z)),in_*.8);
      vec3 o=mix(c,vec3(.20,.09,.17),smoothstep(-.17-w,-.17+w,d));gl_FragColor=vec4(o,al);}`), 5).material.transparent = true;
  // la chispa que asoma fuera de la caja
  const nb = 34, gb = new THREE.InstancedBufferGeometry(); gb.index = q1.index; gb.setAttribute('position', q1.attributes.position); gb.setAttribute('uv', q1.attributes.uv); gb.instanceCount = nb; const e1 = new Float32Array(nb * 4); for (let i = 0; i < nb * 4; i++) e1[i] = R(); gb.setAttribute('e1', new THREE.InstancedBufferAttribute(e1, 4));
  add(gb, mat(/* glsl */`attribute vec4 e1;uniform vec3 uF;uniform float T,uG;varying vec2 vU;varying float vL;void main(){vU=uv;float k=fract(T*(.10+.10*e1.x)+e1.y);vec3 o=uF+vec3((e1.z-.5)*.12+.10*sin(k*5.+e1.w*6.)*k,-.03+k*(.55+.4*e1.x),.02+k*(.02+.42*e1.w));vL=(1.-smoothstep(.55,1.,k))*smoothstep(0.,.08,k)*uG;vec2 q=position.xy*(.007+.010*e1.z)*(1.-.4*k);gl_Position=projectionMatrix*modelViewMatrix*vec4(o+vec3(q,0.),1.);}`,
    /* glsl */`varying vec2 vU;varying float vL;void main(){float d=length(vU-.5)*2.;float a=(1.-smoothstep(.55,1.,d))*vL;if(a<.02)discard;gl_FragColor=vec4(mix(vec3(1.,.45,.12),vec3(1.,.92,.55),1.-d),a);}`, {}, { transparent: true, depthWrite: false, stencilWrite: false }), 10);

  // la portada: el fuego impreso la abre desde adentro
  add(new THREE.PlaneGeometry(1, A), mat(VS, /* glsl */`varying vec2 vU;varying vec3 vP;uniform sampler2D tP;uniform float uAb;void main(){
    float d=distance(vP.xy,vec2(${FX.toFixed(4)},${(FY + .10).toFixed(4)}));float n=(fb(vP.xy*7.)-.5)*.30+(fb(vP.xy*26.)-.5)*.07;float a=d+n-uAb;if(a<0.)discard;
    vec3 c=texture2D(tP,vU).rgb;c=mix(vec3(.12,.05,.08),c,smoothstep(.012,.085,a));c+=vec3(1.,.50,.12)*exp(-a/.010)*1.1+vec3(.9,.28,.05)*exp(-a/.045)*.45;gl_FragColor=vec4(c,1.);}`, { tP: { value: por }, uAb: (U.uAb = { value: -.3 }) }, { stencilWrite: false }), 8).position.z = .001;

  let t = 0;
  const api = {
    get tiempo() { return t; }, U, tocar() {}, reiniciar() { t = 0; },
    avanzar(dt) {
      dt = Math.min(dt, .1); U.T.value += dt; const T = U.T.value; t += dt;
      if (t > 58) t = 14;                                 // vuelve al fuego, la caverna ya pintada
      const par = .90 + .07 * Math.sin(T * 9.1) + .05 * Math.sin(T * 13.7 + 1) + .05 * Math.sin(T * 5.3 + 2) + .04 * Math.sin(T * 23.);
      const vu = ss(50, 57, t), M = ss(19, 32, t) * (1 - vu), ap = ss(28.5, 32.5, t) * (1 - ss(51, 55, t));
      U.uAb.value = -.32 + 1.75 * Math.pow(ss(.5, 4.4, t), 1.25);
      U.uG.value = (.52 * ss(.4, 2, t) + .48 * ss(6.5, 9.5, t)) * (1 - ap);
      U.uFue.value = U.uG.value * par * (.55 + .45 * ss(6.5, 9.5, t)) * (1 - .25 * M);
      U.uR.value = 2.35 * Math.pow(ss(7, 14, t), 1.15); U.uAn.value += dt * ss(8, 11, t);
      U.uM.value = M; U.uK.value = ss(24, 34, t) * (1 - ss(49.5, 52.5, t)); U.uL.value = ss(29.6, 36, t) * (1 - ss(49, 53.5, t));
      U.uQ.value = Math.min(1, Math.max(0, (t - 18) / 14)); U.uV.value = t > 34 ? 1 : 0;
      U.uFrio.value = ss(20, 24, t) * (1 - ss(31, 35, t));                                     // el pulso acompana la talla y despues calla
      U.uF.value.set(FX + .010 * Math.sin(T * 7.7) + .006 * Math.sin(T * 12.1), FY + .13 + .008 * Math.sin(T * 9.3), -.15);
      for (const p of picos) { const q = Math.max(.0001, 1 - ss(.05, .75, M)); for (const o of p.par) { o.scale.setScalar(q); o.position.set(p.x * (1 - q), p.y * (1 - q), p.z * (1 - q)); o.visible = q > .02; } }
      for (const o of sala) { o.visible = M > .005; o.position.z = -.17 * (1 - ss(.35, .8, M)); } 
    }
  };
  return api;
}
