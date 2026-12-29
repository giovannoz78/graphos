// Vitrales — la luz da la vuelta por la ventana y cada vidrio se enciende
import * as THREE from 'three';
const CY = -.173, R = .4136, RT = R * 1.03;                 // rosetón dentro de la portada (ancho de la tapa = 1)
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const COM = /* glsl */`precision highp float;uniform float T,uN,uP,uS,uC,uA;uniform vec2 uD;const float PI=3.14159265;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}
// p en radios del rosetón. Vuelta horaria: del rojo al cuadriculado azul, que llega último
float vuelta(vec2 p){return fract(atan(p.x,p.y)/(2.*PI)+1.-1./24.);}
float prende(vec2 p){float r=length(p),a=vuelta(p);float an=smoothstep(0.,.035,uS-a)*step(.001,uS);
  float ce=smoothstep(0.,.35,uC*2.1-distance(p,vec2(.26,.30)));return mix(ce,an,smoothstep(.518,.528,r))*uA;}
float punta(vec2 p){float a=uS-vuelta(p);return step(.525,length(p))*exp(-abs(a-.02)*26.)*step(uS,1.03)*step(.001,uS);}
`;
export async function crearVitral(g, base = './arte/') {
  const TL = new THREE.TextureLoader(), tx = async n => { const t = await TL.loadAsync(base + n); t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return t; };
  const [vi, lu] = await Promise.all([tx('vidrio.webp'), tx('luz.webp')]);
  const U = { T: { value: 0 }, uN: { value: 0 }, uP: { value: 0 }, uS: { value: 0 }, uC: { value: 0 }, uA: { value: 1 }, uD: { value: new THREE.Vector2() }, tV: { value: vi }, tL: { value: lu } };
  const add = (geo, vs, fs, o, or) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: U, vertexShader: COM + vs, fragmentShader: COM + fs, transparent: true, depthWrite: false, ...o })); m.renderOrder = or; m.frustumCulled = false; g.add(m); return m; };
  const VS = `varying vec2 vU;varying vec3 vP;void main(){vU=uv;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
  // la habitación baja, la tapa baja más
  { const q = new THREE.PlaneGeometry(14, 14); q.translate(0, 0, -.02); add(q, VS, `varying vec3 vP;void main(){gl_FragColor=vec4(.02,.02,.05,.42*uN);}`, { depthTest: false }, 0); }
  add(new THREE.PlaneGeometry(1.004, 1.298), VS, `varying vec3 vP;void main(){vec2 p=(vP.xy-vec2(0.,${CY}))/${R};float r=length(p);
    float hal=exp(-max(r-1.,0.)*7.)*uA*(.35*uC+.25*clamp(uS,0.,1.));gl_FragColor=vec4(vec3(.03,.025,.08)+vec3(.55,.42,.50)*hal*.5,.72*uN*smoothstep(.98,1.0,r));}`, {}, 1);
  // el vidrio
  const cir = new THREE.CircleGeometry(R * 1.004, 96); { const P = cir.attributes.position, Q = cir.attributes.uv; for (let i = 0; i < P.count; i++) Q.setXY(i, .5 + P.getX(i) / RT / 2, .5 + P.getY(i) / RT / 2); cir.translate(0, CY, .001); }
  add(cir, VS, `varying vec2 vU;varying vec3 vP;uniform sampler2D tV;void main(){vec2 p=(vU-.5)*2.*1.03;vec3 c=texture2D(tV,vU).rgb;float ti=1.-smoothstep(.20,.42,max(c.r,max(c.g,c.b)));
    vec3 pap=mix(vec3(.985,.97,.93),vec3(.10,.07,.10),ti);                       // la lámina sin colorear
    float on=prende(p),pu=punta(p),gr=.88+.20*vn(p*7.+3.)+.08*vn(p*30.);
    vec3 no=mix(vec3(.105,.115,.185)*(.8+.5*vn(p*5.)),vec3(.018,.014,.03),ti);   // vidrio de noche
    vec3 li=pow(c,vec3(1.30))*1.14*gr+vec3(.05,.04,.02);li+=c*pu*.9+pu*.12;li=mix(li,vec3(.03,.02,.04)+c*.10,ti);
    vec3 o=mix(pap,no,uN);o=mix(o,li,on);float a=uP;gl_FragColor=vec4(o,a);}`, {}, 2);
  // el plomo tiene cuerpo
  for (let k = 1; k <= 6; k++) { const q = cir.clone(); q.translate(0, 0, k * .0042); add(q, VS, `varying vec2 vU;varying vec3 vP;uniform sampler2D tV;void main(){vec2 p=(vU-.5)*2.06;vec3 c=texture2D(tV,vU).rgb;float r=length(p);float ti=1.-smoothstep(.16,.30,max(c.r,max(c.g,c.b)));
    ti*=smoothstep(.505,.515,r);float on=prende(p);vec3 cc=textureLod(tV,vU,4.5).rgb;vec3 o=vec3(.05,.04,.065)+cc*on*${(.05 + .30 * (1 - k / 6)).toFixed(3)}+${k === 6 ? 'vec3(.055,.05,.075)*uN' : 'vec3(0.)'};gl_FragColor=vec4(o,ti*uP*uN);}`, {}, 2 + k * .1); }
  // la luz que sale: el color del vidrio atravesando el aire
  { const N = 40, L = .95, q = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(2, 2); q.index = b.index; q.setAttribute('position', b.attributes.position); q.instanceCount = N;
    const k = new Float32Array(N); for (let i = 0; i < N; i++) k[i] = (i + .5) / N; q.setAttribute('k', new THREE.InstancedBufferAttribute(k, 1));
    add(q, `attribute float k;varying vec2 vQ;varying float vK;void main(){vK=k;vQ=position.xy*1.25;float z=k*${L};vec2 c=vQ*${R}*(1.+.16*z)+uD*z;gl_Position=projectionMatrix*modelViewMatrix*vec4(c.x,${CY}+c.y,.03+z,1.);}`,
      `varying vec2 vQ;varying float vK;uniform sampler2D tL;void main(){float r=length(vQ);if(r>1.22)discard;vec2 u=vQ/2.06+.5;vec3 c=textureLod(tL,u,1.7+vK*3.2+.6*h2(gl_FragCoord.xy)).rgb;if(r>.985)c*=exp(-(r-.985)*(26.-18.*vK));
      float on=prende(vQ);c=pow(c,vec3(1.25))*on*(1.+1.6*punta(vQ));float po=.62+.75*vn(vQ*3.2+uD*vK*3.+vec2(T*.05,-T*.07)+vK*2.);
      gl_FragColor=vec4(c*po*pow(1.-vK,1.55)*smoothstep(0.,.42,vK)*.088*uN,1.);}`, { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }, 5); }
  // polvo: solo se ve donde pasa la luz
  { const N = 130, q = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(2, 2); q.index = b.index; q.setAttribute('position', b.attributes.position); q.instanceCount = N;
    let s = 11; const R0 = () => (s = (s * 16807) % 2147483647) / 2147483647, d = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) d[i] = R0(); q.setAttribute('d', new THREE.InstancedBufferAttribute(d, 4));
    add(q, `attribute vec4 d;varying vec2 vU,vQ;varying float vK;void main(){vU=position.xy;float z=fract(d.z+T*.012*(.5+d.w));vK=z;float a=d.x*6.2831+T*.02*(d.w-.5),r=sqrt(d.y)*1.02;vQ=vec2(cos(a),sin(a))*r;
      vec2 c=vQ*${R}*(1.+.16*z)+uD*z*.95+.012*vec2(sin(T*.4+d.x*40.),cos(T*.33+d.y*40.));vec4 v=modelViewMatrix*vec4(c.x,${CY}+c.y,.03+z*.9,1.);float e=length(modelViewMatrix[0].xyz);v.xy+=position.xy*(.0022+.0030*d.w*d.w)*e;gl_Position=projectionMatrix*v;}`,
      `varying vec2 vU,vQ;varying float vK;uniform sampler2D tL;void main(){float r=length(vU);if(r>1.)discard;vec3 c=textureLod(tL,vQ/2.06+.5,3.).rgb;gl_FragColor=vec4((c*.8+.25)*prende(vQ)*pow(1.-r,1.4)*sin(vK*PI)*uN*.9,1.);}`, { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }, 6); }
  let t = 0;
  const api = { U, get tiempo() { return t; }, reiniciar() { t = 0; },
    avanzar(dt) {
      dt = Math.min(dt, .1); t += dt; U.T.value += dt; if (t > 58) t = 0;
      U.uP.value = ss(.6, 3.2, t) * (1 - ss(54, 57.5, t));                       // se le va el color a la tapa
      U.uN.value = ss(4.2, 7.5, t) * (1 - ss(51, 55, t));                        // noche
      U.uS.value = t < 8.5 ? 0 : 1.08 * Math.min(1, (t - 8.5) / 21);              // la vuelta
      U.uC.value = ss(28.5, 36, t); U.uA.value = 1 - ss(56.5, 57.8, t);
      const a = 2 * Math.PI * (Math.min(U.uS.value, 1) + 1 / 24), f = ss(29, 38, t), dx = -Math.sin(a) * .42, dy = -Math.cos(a) * .42;
      U.uD.value.set(dx + (.10 + .16 * Math.sin((t - 38) * .16) - dx) * f, dy + (-.34 - dy) * f);
    } };
  return api;
}
