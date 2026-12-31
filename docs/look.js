// The richer drawing of the 3D view (Graphics: High, Medium, Low): sun shadows, a painted ground, modelled soldiers and guns with baked animation, lit smoke, clouds and a filmic picture.
// Loaded by land.js only when one of those levels is wanted; Graphics: Classic runs none of it. It draws the same battle from the same unit state, per-man seeds and battle clock: nothing here decides where anyone is.
// This is how such units, guns and country looked in general. No position, hour or number comes from this file.
window.Look = function (K) {
const {T, gl, scene, cam, U, RAD, clamp, mix, hash, HT, box} = K, PP_ = window.THREE_POST, M = window.LookModels(T, hash);
const V3 = (x, y, z) => new T.Vector3(x, y, z), V4 = (x, y, z, w) => new T.Vector4(x, y, z, w);

// ---- quality ----
// High: two shadow maps, soft shadows, ambient occlusion, bloom, the finest figures. Medium: one shadow map, no occlusion. Low: no shadows and no second pass over the picture, simple figures: about what the old look costs.
const QUAL = {
  high: {name: 'High', post: 1, casc: 2, size: 2048, ao: 1, bloom: 1, fine: 1, mid: 2.6, trees: 1},
  medium: {name: 'Medium', post: 1, casc: 1, size: 2048, ao: 0, bloom: 1, fine: .55, mid: 2.2, trees: 1, treeR: 120, treeN: 900},
  low: {name: 'Low', post: 0, casc: 0, size: 0, ao: 0, bloom: 0, fine: 0, mid: 1.6, trees: 0, treeR: 100, treeN: 600}};
let Q = QUAL.high, qKey = 'high', auto = true, probe = null, active = false;

// ---- what every shader of the new look shares ----
const LU = {lkS0: {value: null}, lkS1: {value: null}, lkM0: {value: new T.Matrix4()}, lkM1: {value: new T.Matrix4()}, lkP: {value: V4(0, 1 / 2048, 1, 0)}, lkB: {value: V4(0, 0, 0, 0)},
  eyeP: {value: V3(0, 0, 0)}, lkT: {value: 0}, lkWind: {value: V4(.83, .55, 1, 0)}, lkDet: {value: null}, lkNor: {value: null}, lkSel: {value: V4(0, 0, 1, 0)}, lkSel2: {value: V4(0, 0, 0, 0)}, lkSelC: {value: new T.Color()},
  lkFl: {value: [V4(0, 0, 0, 0), V4(0, 0, 0, 0), V4(0, 0, 0, 0), V4(0, 0, 0, 0)]}, lkCloud: {value: 0}, lkSunC: U.sunC, lkAmb: U.amb, lkSeason: {value: V4(0, 0, 0, 0)}, lkTwig: {value: null}, lkLamp: {value: Array.from({length: 8}, () => V4(0, 0, 0, 0))}, lkNearC: {value: V4(0, 0, 0, 0)}, lkTreeC: {value: V4(0, 0, 0, 0)}, lkMark: {value: null}, lkMarkBox: {value: V4(0, 0, 0, 0)}};
T.ShaderChunk.lk_pars = `
uniform sampler2D lkS0,lkS1;uniform mat4 lkM0,lkM1;uniform vec4 lkP,lkB;uniform float lkT;
float lkIgn(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float lkPcf(sampler2D s,vec3 p,float r){float a=lkIgn(gl_FragCoord.xy)*6.2832,sum=0.;for(int i=0;i<8;i++){float fi=float(i),rad=sqrt((fi+.5)/8.)*r,th=fi*2.4+a;sum+=step(p.z,texture2D(s,p.xy+vec2(cos(th),sin(th))*rad).r);}return sum/8.;}
float lkShade(vec3 w,vec3 n){if(lkP.x<=0.)return 1.;
 vec4 q=lkM0*vec4(w+n*lkB.z,1.);vec3 e=abs(q.xyz);float sh=1.,edge=0.;
 if(max(e.x,e.y)<.97&&e.z<1.){vec3 p=q.xyz*.5+.5;p.z-=lkB.x;sh=lkPcf(lkS0,p,lkP.y*1.7);edge=lkP.z<1.5?1.-smoothstep(.8,.97,max(e.x,e.y)):1.;}
 else if(lkP.z>1.5){q=lkM1*vec4(w+n*lkB.w,1.);e=abs(q.xyz);if(max(e.x,e.y)<1.&&e.z<1.){vec3 p=q.xyz*.5+.5;p.z-=lkB.y;sh=lkPcf(lkS1,p,lkP.y*1.2);edge=1.-smoothstep(.8,1.,max(e.x,e.y));}}
 return mix(1.,sh,lkP.x*edge);}
float lkH(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float lkN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(lkH(i),lkH(i+vec2(1,0)),f.x),mix(lkH(i+vec2(0,1)),lkH(i+vec2(1,1)),f.x),f.y);}
uniform vec4 lkLamp[8];
// street lamps and lit doorways at night: a small warm pool of light around each
vec3 lkLamps(vec3 w){vec3 a=vec3(0.);for(int i=0;i<8;i++){if(lkLamp[i].w<=0.)break;vec3 d=w-lkLamp[i].xyz;a+=vec3(1.,.6,.28)*lkLamp[i].w/(1.+dot(d,d)*.07);}return a;}
float lkFbm(vec2 p){return lkN(p)*.5+lkN(p*2.03+11.)*.27+lkN(p*4.1+5.)*.15+lkN(p*8.3)*.08;}
`;
const share = m => { for (const k in LU) m.uniforms[k] = LU[k]; return m; };

// ---- textures made here, on canvases ----
// Ground detail that repeats without a seam: R grass, G soil and grit, B stones, A broad mottle. A second one holds their slopes for the light.
function tileNoise(N, cells, seed) { const g = new Float32Array(cells * cells); for (let i = 0; i < g.length; i++) g[i] = hash(i * 1.37 + seed * 91.7); const o = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * cells, v = y / N * cells, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), i1 = (i + 1) % cells, j1 = (j + 1) % cells; o[y * N + x] = (g[j * cells + i] * (1 - s) + g[j * cells + i1] * s) * (1 - t) + (g[j1 * cells + i] * (1 - s) + g[j1 * cells + i1] * s) * t; } return o; }
function detail() {
  const N = 256, oct = (c, s) => tileNoise(N, c, s), d = new Uint8Array(N * N * 4), n = new Uint8Array(N * N * 4), hg = new Float32Array(N * N), hs = new Float32Array(N * N);
  const a = oct(8, 1), b = oct(16, 2), c = oct(32, 3), e = oct(64, 4), f = oct(128, 5), g2 = oct(4, 6), st = oct(24, 7);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, blade = f[(y * N + ((x + Math.floor(e[i] * 6)) % N))], grass = clamp(.5 + (c[i] - .5) * .5 + (e[i] - .5) * .5 + (blade - .5) * .7, 0, 1), soil = clamp(.5 + (b[i] - .5) * .5 + (e[i] - .5) * .45 + (f[i] - .5) * .6, 0, 1), stone = clamp((st[i] - .66) * 6, 0, 1) * (.6 + .4 * e[i]);
    hg[i] = grass; hs[i] = soil * .7 + stone * .6; d[i * 4] = grass * 255; d[i * 4 + 1] = soil * 255; d[i * 4 + 2] = stone * 255; d[i * 4 + 3] = clamp(.5 + (g2[i] - .5) * .9 + (a[i] - .5) * .6, 0, 1) * 255; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, l = y * N + (x + N - 1) % N, r = y * N + (x + 1) % N, u = ((y + N - 1) % N) * N + x, w = ((y + 1) % N) * N + x; n[i * 4] = clamp(.5 + (hg[l] - hg[r]) * 2.2, 0, 1) * 255; n[i * 4 + 1] = clamp(.5 + (hg[u] - hg[w]) * 2.2, 0, 1) * 255; n[i * 4 + 2] = clamp(.5 + (hs[l] - hs[r]) * 2.2, 0, 1) * 255; n[i * 4 + 3] = clamp(.5 + (hs[u] - hs[w]) * 2.2, 0, 1) * 255; }
  const tex = q => { const t = new T.DataTexture(q, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
  LU.lkDet.value = tex(d); LU.lkNor.value = tex(n);
}

// ---- the ground, the buildings and the sky: the old shaders with light, shadow and detail added. Switched off, the old text goes back. ----
const patched = []; // [material, vertex, fragment] as they were
function patch(m, f) { if (!m || patched.some(p => p[0] === m)) return; patched.push([m, m.vertexShader, m.fragmentShader]); share(m); f(m); m.needsUpdate = true; }
const swap = (s, a, b) => { if (!s.includes(a)) console.warn('new look: a line of the old shader was not found', a.slice(0, 50)); return s.replace(a, b); };
const GROUND_PARS = `#include <lk_pars>
uniform sampler2D lkDet,lkNor,lkMark;uniform vec4 lkSel,lkSel2,lkFl[4],lkSeason,lkMarkBox;uniform vec3 lkSelC;
// What the paint on the ground is, told from its colour: a dirt road, water, plough, grain or stubble, the floor of a wood. Then grain, furrows, grit and ripples to match, and the fine slope of each for the light.
void lkGround(inout vec3 c,inout vec3 n,vec4 m,float far,vec3 w,out float gloss,out float cover){
 gloss=0.;vec3 pc=m.a>.003?m.rgb/m.a:c;float full=smoothstep(.93,.985,m.a),part=smoothstep(.3,.45,m.a)*(1.-full),warm=pc.r-pc.g;
 float water=full*smoothstep(.03,.1,pc.b-pc.r),road=full*(1.-water)*smoothstep(-.02,.05,warm)*smoothstep(.5,.62,pc.r);
 float wood=smoothstep(.8,.9,m.a)*(1.-smoothstep(.31,.38,pc.g))*(1.-water),plough=part*smoothstep(.05,.11,warm)*(1.-smoothstep(.52,.6,pc.r)),grain=part*smoothstep(.0,.04,warm)*smoothstep(.6,.66,pc.r)*(1.-plough);
 // the farming year, the same every year and not a record of any field: in March the fields lie ploughed and bare; in September the wheat is cut to pale stubble and the corn still stands in dark rows
 float mo=lkSeason.y,corn=0.;if(mo>2.5&&mo<3.5){plough=max(plough,grain);c=mix(c,vec3(.2,.135,.085),grain*.75);grain=0.;}
 else if(mo>8.5&&mo<9.5){corn=grain*step(.5,fract(floor(pc.g*255.)*.37+floor(pc.r*255.)*.61));c=mix(c,vec3(.52,.44,.24),(grain-corn)*.6);c=mix(c,vec3(.2,.235,.09),corn*.55);}
 cover=1.-max(max(road,water),max(wood,plough));
 // the edges of things: a rough verge along a road, dark wet earth along a stream
 float blue=smoothstep(.03,.1,pc.b-pc.r),bank=blue*smoothstep(.2,.7,m.a)*(1.-water),verge=smoothstep(.45,.8,m.a)*(1.-full)*smoothstep(-.02,.05,warm)*smoothstep(.5,.62,pc.r);
 float near=smoothstep(420.,25.,far),mid=smoothstep(2600.,200.,far);
 vec4 d1=texture2D(lkDet,w.xz/3.1),d2=texture2D(lkDet,w.xz/19.7+.37),d3=texture2D(lkDet,w.xz/173.);vec4 n1=texture2D(lkNor,w.xz/3.1),n2=texture2D(lkNor,w.xz/19.7+.37);
 float soilK=max(max(road,plough),wood*.7),g=mix(d1.r,d1.g,soilK),g2=mix(d2.r,d2.g,soilK);
 // broad mottle, seen from the air: fields are never one flat colour
 c*=1.+(d3.a-.5)*.34*mid+(d2.a-.5)*.22*mid+(d3.r-.5)*.1;
 c=mix(c,c*vec3(1.1,1.02,.86),smoothstep(.55,.8,d3.g)*.35*cover);
 // rows: furrows in plough and drill rows in grain, their heading drawn from the field's own colour so that neighbours differ
 float ang=floor(pc.r*255.)*2.39+floor(pc.g*255.)*.7;vec2 dir=vec2(cos(ang),sin(ang));float along=dot(w.xz,dir);
 float fw=fwidth(along),rowsP=(.5+.5*sin(along*6.2832/1.1))*(1.-smoothstep(.25,.7,fw/1.1)),bandP=(.5+.5*sin(along*6.2832/7.3+d2.a*3.))*(1.-smoothstep(.25,.7,fw/7.3));
 c*=1.-plough*(rowsP*.3+bandP*.16-.14);c*=1.-grain*(rowsP*(.12+.2*step(8.5,mo)*step(mo,9.5))+bandP*.1-.07);c*=1.-corn*(rowsP*.5-.15);
 n.xz+=dir*plough*(cos(along*6.2832/1.1))*.5*(1.-smoothstep(.2,.6,fw/1.1));
 c=mix(c,c*vec3(.74,.66,.56),wood*.55);c*=1.+wood*(d1.b*.5-.12)*near;
 // fine grain close by
 c*=1.+(g-.5)*.62*near+(g2-.5)*.3*mid;
 c=mix(c,c*vec3(.82,.8,.76),d1.b*near*(road*.7+.2));
 float ruts=smoothstep(.5,.72,d2.g)*road;c*=1.-ruts*.2;c=mix(c,c*vec3(1.06,1.,.92),road*.5);
 c=mix(c,c*vec3(.62,.7,.5),verge*(.35+.5*d2.r));c=mix(c,c*vec3(.42,.38,.32),bank*.85);
 // rain: the roads go to mud, dark and shining in the ruts
 float wet=lkSeason.z;c=mix(c,c*vec3(.55,.5,.46),wet*road*.8);gloss=wet*road*(.25+.6*ruts);
 // where the lines have stood and marched the ground is beaten down to earth, and where shells burst and guns fired it is scorched. Both are drawn from the battle's own steps up to this moment, so going back in time takes them away again.
 if(lkMarkBox.w>0.){vec2 mu=(w.xz-lkMarkBox.xy)*lkMarkBox.z;if(mu.x>0.&&mu.x<1.&&mu.y>0.&&mu.y<1.){vec4 mk=texture2D(lkMark,mu);
  float tr=clamp(mk.r*1.5,0.,1.)*(1.-max(road,water))*(.45+.9*d2.g)*(.7+.6*d3.a);c=mix(c,c*vec3(.8,.69,.52)+vec3(.022,.016,.009),clamp(tr,0.,1.)*.62);
  float sc=clamp(mk.g*(1.+d2.g*1.2+d1.g*.6)-.25,0.,1.);c=mix(c,vec3(.03,.027,.024),sc*.82);}}
 vec2 dn=mix(n1.xy,n1.zw,soilK)-.5,dn2=mix(n2.xy,n2.zw,soilK)-.5;n.xz+=dn*1.5*near+dn2*.7*mid*(1.-near*.5);
 // water: the sky lies on it, the sun glints, and it moves down its bed
 if(water>.01){vec2 q=w.xz*.55;float r1=lkN(q+vec2(lkT*.33,lkT*.14)),r2=lkN(q*2.1-vec2(lkT*.22,-lkT*.27)),r3=lkN(q*.23+vec2(lkT*.05,0.));n.xz+=(vec2(r1,r2)-.5)*.13*water;c=mix(c,vec3(.035,.06,.05)*(.8+.5*r3),water*.86);gloss=max(gloss,water);}
 n=normalize(n);
 // the unit that is picked: a ring on the ground around its line
 if(lkSel2.z>0.){vec2 r=w.xz-lkSel.xy,q=vec2(dot(r,lkSel.zw),dot(r,vec2(-lkSel.w,lkSel.z)));vec2 e=abs(q)-lkSel2.xy;float sd=length(max(e,0.))+min(max(e.x,e.y),0.)-lkSel2.w,wd=max(fwidth(sd)*1.2,lkSel2.w*.09);
  float ring=1.-smoothstep(wd,wd*2.2,abs(sd)),glow=(1.-smoothstep(0.,lkSel2.w*1.6,abs(sd)))*.25+step(sd,0.)*.06;c=mix(c,lkSelC,clamp(ring*.85+glow,0.,1.)*lkSel2.z);}
}
vec3 lkFlash(vec3 w){vec3 a=vec3(0.);for(int i=0;i<4;i++){if(lkFl[i].w<=0.)continue;vec3 d=w-lkFl[i].xyz;a+=vec3(1.,.62,.28)*lkFl[i].w/(1.+dot(d,d)*.02);}return a;}
`;
function patchGround(m) { patch(m, m => {
  let f = m.fragmentShader;
  f = swap(f, '#include <mist_pars>', '#include <mist_pars>\n' + GROUND_PARS);
  f = swap(f, 'if(isOld>0.)c=mix(c,paper*.92,isOld);', 'float gloss,cover;lkGround(c,n,m,far,w,gloss,cover);if(isOld>0.)c=mix(c,paper*.92,isOld);');
  f = swap(f, 'c*=amb*(.75+.25*n.y)+sunC*max(0.,flat_+(lit-flat_)*relief);', `float sh=lkShade(w,n);if(lkP.w>.5){gl_FragColor=vec4(vec3(sh),1.);return;}vec3 base=c;c*=amb*(.75+.25*n.y)+sunC*max(0.,flat_+(lit-flat_)*relief)*sh+lkFlash(w)+lkLamps(w);
 if(gloss>0.){vec3 v=normalize(cameraPosition-w),h=normalize(v+sun);float fr=pow(1.-max(0.,dot(v,n)),5.)*.62+.05;c=mix(c,mix(fogC,amb,.45)*vec3(.6,.72,.9),gloss*fr)+sunC*pow(max(0.,dot(n,h)),220.)*1.6*sh*gloss;}`);
  m.fragmentShader = f; }); }
// What buildings, fences and walls are made of, drawn on their faces close by: shingle courses or standing-seam tin on roofs, brick, clapboard, coursed stone, logs and barn boards on walls by the colour the data gives them,
// and the stones, split wood and whitewashed boards of the modelled fences. The colour and the size come from the data; the pattern is how such things looked in general.
const STRUCT = `
vec2 lkFace(vec3 w,vec3 n){return abs(n.y)>.7?w.xz:vec2(dot(w.xz,normalize(vec2(-n.z,n.x)+vec2(1e-4,0.))),w.y);}
void lkStruct(inout vec3 c,vec3 n,vec3 tint,float kind,vec3 w,float far,float seed,out float gloss){
 gloss=0.;float near=1.-smoothstep(70.,260.,far);if(near<=0.)return;vec2 uv=lkFace(w,n);
 if(kind<.2){
  if(n.y>.25&&n.y<.97&&tint.r<.5&&abs(tint.r-tint.b)<.12){vec2 d=normalize(n.xz+vec2(1e-4,0.));float down=dot(w.xz,d)/max(.3,n.y),al=dot(w.xz,vec2(-d.y,d.x));
   if(seed<.3){float q=al/.46,k=1.-smoothstep(.15,.5,fwidth(q)),f=fract(q),rib=smoothstep(0.,.05,f)*(1.-smoothstep(.07,.14,f));c=mix(c,mix(c,vec3(.3,.17,.14),.4+.35*fract(seed*37.)),near);c*=1.+k*near*(rib*.4-.1*smoothstep(.14,.3,f)*(1.-smoothstep(.3,.5,f)));c*=1.+near*(lkN(vec2(al*.7,down*3.))-.5)*.16;gloss=.5*near;}
   else{float r=down/.19,k=(1.-smoothstep(.2,.6,fwidth(r)))*near,ri=floor(r),f=fract(r),sx=al/.17+lkH(vec2(ri,3.))*7.,si=floor(sx),fx=fract(sx);
    c*=1.+k*((lkH(vec2(si,ri))-.5)*.46-.34*smoothstep(.7,1.,f)-.24*step(fx,.09)*(1.-smoothstep(.2,.5,fwidth(sx))));c*=1.+near*(lkN(uv*.8)-.5)*.22;}}
  return;}
 if(kind>.55&&kind<.65){float ry=uv.y/.17,r=floor(ry),sx=uv.x/.34+lkH(vec2(r,7.))*9.,si=floor(sx),k=(1.-smoothstep(.2,.7,fwidth(ry)))*near;c*=1.+k*((lkH(vec2(si,r))-.5)*.62);c=mix(c,c*.42,k*max(step(fract(sx),.09),step(fract(ry),.13)));c*=.9+.2*lkN(uv*7.);return;}
 if(kind>.65&&kind<.75){c*=.8+.4*lkN(vec2(uv.x*2.,uv.y*38.)+seed*40.);c*=.9+.2*lkN(uv*9.);return;}
 if(kind>.75&&kind<.85){float wash=step(.4,fract(seed*13.));c=mix(c*vec3(.7,.66,.6),vec3(.8,.79,.74),wash*.85);c*=.86+.28*lkN(vec2(uv.x*1.5,uv.y*30.));return;}
 if(kind>.5&&kind<2.5&&abs(n.y)<.3){bool red=tint.r>tint.g*1.8,light=tint.g>.44;
  if(kind<1.5&&red){vec2 q=vec2(uv.x/.22,uv.y/.076);float r=floor(q.y);q.x+=mod(r,2.)*.5;float k=1.-smoothstep(.1,.4,fwidth(q.y)),j=(1.-smoothstep(.1,.4,fwidth(q.x)))*k;vec2 e=fract(q);c*=mix(1.,.86+.28*lkH(vec2(floor(q.x),r)),j);c=mix(c,vec3(.42,.33,.27),.34*max(k*step(e.y,.16),j*step(e.x,.06)));}
  else if(kind<1.5&&light){float q=uv.y/.15,k=1.-smoothstep(.12,.45,fwidth(q));c*=1.-.24*k*step(fract(q),.16);}
  else if(!red&&!light){float grey=smoothstep(.6,.7,tint.b/max(tint.r,.01)),ry=uv.y/.3,r=floor(ry),sx=uv.x/.52+lkH(vec2(r,7.))*5.,k=(1.-smoothstep(.1,.4,fwidth(ry)))*near;
   vec3 cs=c*(1.+k*(lkH(vec2(floor(sx),r))-.5)*.4);cs=mix(cs,cs*.74,k*max(step(fract(sx),.04),step(fract(ry),.07)));
   float q=kind>1.5?uv.y/.3:uv.x/.24,kb=(1.-smoothstep(.12,.45,fwidth(q)))*near;vec3 cb=c*(1.+kb*((lkH(vec2(floor(q),2.))-.5)*.26-.34*step(fract(q),.09)));c=mix(cb,cs,grey);}
  c*=1.+near*(lkN(vec2(uv.x*1.3,uv.y*.25))-.5)*.15;}
}
`;
function patchEra(era) {
  for (const k of ['obj', 'tree', 'berm']) patch(era.mats[k], m => {
    m.vertexShader = swap('uniform vec3 eyeP;uniform vec4 lkNearC,lkTreeC;attribute float lkNear;\n' + m.vertexShader.split('cameraPosition').join('eyeP'), 'tint=mat>.5?iC*color:color;', 'tint=mat>.5?iC*color:color;if(mat>3.5){tint=vec3(color.xy,seed);wl=vec4(iC,1.);}');
    // fences, walls and track: within lkNearC.z metres of where the eye rests the plain panels step aside for the modelled ones, and beyond it the other way round
    m.vertexShader = swap(m.vertexShader, 'p=position*iB.xyz;', 'p=position*iB.xyz;if(lkNear>2.5){if(distance(iA.xy,lkTreeC.xy)<lkTreeC.z)p=vec3(0.);}else if(lkNear>.5&&((lkNear<1.5)==(distance(iA.xy,lkNearC.xy)<lkNearC.z)))p=vec3(0.);');
    let f = swap(m.fragmentShader, '#include <mist_pars>', '#include <mist_pars>\n#include <lk_pars>\nuniform sampler2D lkTwig;uniform vec4 lkSeason;' + STRUCT);
    f = swap(f, 'float d=dot(n,sun),l=max(0.,d);', 'float lkG=0.;\n#ifdef INST\nlkStruct(c,n,tint,kind,vw,far,seed,lkG);\n#endif\nfloat d=dot(n,sun),l=max(0.,d);');
    // Twigs and leaves on the cards of the near trees; and in the bare months the far crowns are thinned to a haze of twigs that the ground shows through.
    f = swap(f, 'void main(){vec3 n=normalize(nn),c=tint,glow=vec3(0.);', `void main(){vec3 n=normalize(nn),c=tint,glow=vec3(0.);
 if(kind>3.5){vec4 t=texture2D(lkTwig,tint.xy);float lf=t.g*lkSeason.x*1.3,tw=t.r*1.6;if(max(tw,lf)<.42)discard;c=lf>tw?wl.rgb*(.62+.6*t.b):mix(vec3(.47,.49,.53),vec3(.2,.165,.13),lkSeason.x)*(.8+.4*tint.z);}
 else if(kind>2.5&&lkSeason.x<.5){if(h1(floor(gl_FragCoord.xy*.5)+seed)>mix(.42,.95,lkSeason.x*2.))discard;c=mix(c,vec3(.45,.45,.49),.8);}`);
    f = swap(f, 'c*=amb*(.75+.25*n.y)+sunC*l;c+=glow;', 'float sh=lkShade(vw,n),ao=1.;if(kind<2.5&&wl.z>0.)ao=mix(.6,1.,smoothstep(-.2,1.8,wl.y));if(kind>2.5)ao=.62+.38*smoothstep(0.,1.,n.y+.5);c*=amb*(.75+.25*n.y)*ao+sunC*l*sh+lkLamps(vw);if(lkG>0.){vec3 v=normalize(cameraPosition-vw);c+=sunC*pow(max(0.,dot(n,normalize(v+sun))),28.)*lkG*sh*.45;}c+=glow*1.5;');
    // earthworks: soft clods and sod instead of the plain drawing's square speckle
    f = swap(f, 'c*=.8+.25*h1(floor(e*2.))+.2*h1(floor(e*.7+vw.y*2.));', 'c*=.78+.26*lkN(e*2.3)+.22*lkN(e*.6+vw.y*2.)+.12*lkN(e*9.);');
    m.fragmentShader = f; });
}
function patchSky() { patch(K.sky.material, m => {
  let f = 'uniform float lkCloud;uniform vec4 lkWind;uniform vec3 lkSunC,lkAmb;\n#include <lk_pars>\n' + m.fragmentShader;
  // Clouds: thin and few unless the day's weather is on record as cloudy. They drift with the wind and take the colour of the hour.
  f = swap(f, 'if(mist.x>0.)c=mix(c,hor,', `if(v.y>.01){vec2 q=v.xz/(v.y+.09)*.55+lkWind.xy*lkT*.0035;float dd=lkFbm(q*1.6)*.62+lkFbm(q*4.3+7.)*.38,cov=mix(.6,.3,lkCloud),a=smoothstep(cov,cov+.2,dd)*smoothstep(.01,.16,v.y),thick=smoothstep(cov,cov+.42,dd);
  float wisp=smoothstep(.55,.9,lkFbm(vec2(q.x*.5+q.y*.3,q.y*2.6)*1.1+3.))*.3*smoothstep(.05,.3,v.y)*(1.-lkCloud);
  vec3 cc=lkAmb*mix(1.,.72,thick)+lkSunC*(.34-.2*thick)*(.6+.4*pow(s,3.))+glow*pow(s,6.)*.5;cc=mix(cc,hor,pow(1.-clamp(v.y,0.,1.),6.));c=mix(c,cc,clamp(a*mix(.8,.97,lkCloud)+wisp,0.,1.));}
 if(mist.x>0.)c=mix(c,hor,`);
  m.fragmentShader = f; }); }
function unpatch() { for (const [m, v, f] of patched) { m.vertexShader = v; m.fragmentShader = f; m.needsUpdate = true; } patched.length = 0; }

// ---- the townspeople, wagons, animals, tents and flags are drawn by three.js's own plain material. Here they are given the sun's shadow to stand in and to throw, and the lamps' light. ----
const lamb = new Map(), lampMesh = []; let scanN = -1, scanT = 0;
function lambert(m) {
  if (lamb.has(m)) return; const old = m.onBeforeCompile, key = m.customProgramCacheKey, k0 = key.call(m); lamb.set(m, [old, key]);
  m.onBeforeCompile = (q, r) => { old.call(m, q, r); Object.assign(q.uniforms, LU);
    q.vertexShader = 'varying vec3 lkW;\n' + q.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec4 lkQ=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nlkQ=instanceMatrix*lkQ;\n#endif\nlkW=(modelMatrix*lkQ).xyz;');
    q.fragmentShader = 'varying vec3 lkW;\n#include <lk_pars>\n' + q.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.directDiffuse*=lkShade(lkW,vec3(0.,1.,0.));reflectedLight.indirectDiffuse+=diffuseColor.rgb*lkLamps(lkW);'); };
  m.customProgramCacheKey = () => 'lk' + k0; m.needsUpdate = true;
}
function scan() {
  const n = scene.children.length; if (n === scanN && ++scanT < 45) return; scanN = n; scanT = 0; lampMesh.length = 0;
  scene.traverse(o => { const m = o.material; if (!m || !o.isMesh) return; if (m.isMeshLambertMaterial) { lambert(m); o.layers.enable(1); } else if (m.isMeshBasicMaterial && o.isInstancedMesh && o !== K.tufts) { lampMesh.push(o); if (!m.userData.lk) { m.userData.lk = m.color.clone(); m.color.multiplyScalar(3.4); } } });
}
function unlambert() { for (const [m, [old, key]] of lamb) { m.onBeforeCompile = old; m.customProgramCacheKey = key; m.needsUpdate = true; } lamb.clear(); scene.traverse(o => { if (o.isMesh) { o.layers.disable(1); const m = o.material; if (m && m.userData && m.userData.lk) { m.color.copy(m.userData.lk); m.userData.lk = null; } } }); scanN = -1; for (const v of LU.lkLamp.value) v.w = 0; }
function lamps() { let n = 0; const L = LU.lkLamp.value, k = K.light.night; if (k > .05) for (const o of lampMesh) { if (!o.visible) continue; for (let i = 0; i < o.count && n < 8; i++) { o.getMatrixAt(i, tmpM); const e = tmpM.elements; L[n++].set(e[12], e[13], e[14], 2.4 * k); } } for (; n < 8; n++) L[n].w = 0; }

// ---- shadows: the sun looks down on the ground around the camera and remembers how far it sees; each shader then asks whether its own point is nearer than that ----
const shadow = [], lightCam = [new T.OrthographicCamera(-1, 1, 1, -1, 1, 10), new T.OrthographicCamera(-1, 1, 1, -1, 1, 10)], deep = new Map(), tmpM = new T.Matrix4(), focus = V3(0, 0, 0), lv = V3(0, 0, 0);
function mkShadow(size) { const rt = new T.WebGLRenderTarget(size, size, {depthBuffer: true, stencilBuffer: false}); rt.depthTexture = new T.DepthTexture(size, size); rt.texture.minFilter = rt.texture.magFilter = T.NearestFilter; return rt; }
// The same vertex shader as the thing itself, drawing nothing but depth.
function twin(m, frag) { let d = deep.get(m); if (!d) { d = new T.ShaderMaterial({uniforms: m.uniforms, defines: {...m.defines, LKDEPTH: 1}, vertexShader: m.vertexShader, fragmentShader: frag || 'void main(){}', side: T.DoubleSide, colorWrite: false}); deep.set(m, d); } return d; }
const casters = new T.Group(); // the figures, guns, trees and fences of the new look
const hid = [], swapped = [], smalls = [], regeo = [];
function shadows() {
  const n = Q.casc > 1 && K.mode === 'air' && K.dist * .62 > 450 ? 1 : Q.casc, sun = U.sun.value, k = K.light, day = clamp((k.up + 2) / 8, 0, 1), night = clamp((-5 - k.up) / 4, 0, 1), str = Math.max(day, night * .55) * (1 - Math.max(k.cloud, k.rain) * .85) * (1 - k.fog * .8);
  LU.lkP.value.set(n ? str * .92 : 0, n ? 1 / Q.size : 1, n, LU.dbg || 0); if (!n || str < .02) { LU.lkP.value.x = 0; return; }
  const air = K.mode === 'air', R0 = air ? clamp(K.dist * .62, 55, 2200) : 70;
  if (air) focus.set(K.aim.x, K.H(K.aim.x, K.aim.z) * K.ve, K.aim.z); else { cam.getWorldDirection(lv); focus.copy(cam.position).addScaledVector(lv.setY(0).normalize(), 48); }
  const era = K.era, g = era && era.group.visible ? era.group : null;
  if (g) for (const m of g.children) { if (!m.visible) continue; const d = deep.get(m.material) || (m.userData.deep ? m.userData.deep : null); if (d) { swapped.push(m, m.material); m.material = d; } else { m.visible = false; hid.push(m); } }
  for (const m of casters.children) if (m.visible) { if (m.userData.deep && m.userData.cast !== false) { swapped.push(m, m.material); m.material = m.userData.deep; if (m.userData.shadowGeo) { regeo.push(m, m.geometry); m.geometry = m.userData.shadowGeo; } } else { m.visible = false; hid.push(m); } }
  let tz = -1; smalls.length = 0; if (g) for (const m of g.children) if (m.visible && m.userData.lkSmall) smalls.push(m);
  const was = gl.getRenderTarget(), ac = gl.autoClear; gl.autoClear = false;
  for (let c = 0; c < n; c++) {
    const R = c ? R0 * 5 : R0, L = lightCam[c], D = R * 2.5 + 500, tex = 2 * R / Q.size; L.left = -R; L.right = R; L.top = R; L.bottom = -R; L.near = 1; L.far = D * 2; L.updateProjectionMatrix();
    L.up.set(0, 1, 0); L.position.copy(focus).addScaledVector(sun, D); L.lookAt(focus); L.updateMatrixWorld();
    // keep the grid of the shadow map still on the ground while the camera moves, so that edges do not crawl
    lv.copy(focus).applyMatrix4(L.matrixWorldInverse); const sx = lv.x - Math.round(lv.x / tex) * tex, sy = lv.y - Math.round(lv.y / tex) * tex; L.position.addScaledVector(V3(1, 0, 0).transformDirection(L.matrixWorld), -sx).addScaledVector(V3(0, 1, 0).transformDirection(L.matrixWorld), -sy); L.updateMatrixWorld();
    (c ? LU.lkM1 : LU.lkM0).value.multiplyMatrices(L.projectionMatrix, L.matrixWorldInverse);
    const slope = clamp(1 / Math.max(.12, sun.y), 1, 6); LU.lkB.value.setComponent(c, tex * (1.2 + slope * .5) / (L.far - L.near)); LU.lkB.value.setComponent(c + 2, tex * 1.4);
    // fences, posts and the like are left out of the wide map, where they would be finer than a dot of it; the men are drawn into the near map only
    const fineMap = !c && R < 450; for (const m of smalls) m.visible = fineMap; if (c) { tz = LU.lkTreeC.value.z; LU.lkTreeC.value.z = 0; for (const m of g ? g.children : []) if (m.userData.lkHi && m.visible) { m.visible = false; hid.push(m); } }
    gl.setRenderTarget(shadow[c]); gl.clear(true, true, false); if (g) gl.render(g, L); if (!c) { gl.render(casters, L); if (fineMap) { LU.lkS0.value = LU.lkS1.value = null; const px = LU.lkP.value.x; LU.lkP.value.x = 0; L.layers.set(1); gl.render(scene, L); L.layers.set(0); LU.lkP.value.x = px; } }
  }
  if (tz >= 0) LU.lkTreeC.value.z = tz;
  gl.setRenderTarget(was); gl.autoClear = ac;
  for (let i = 0; i < swapped.length; i += 2) swapped[i].material = swapped[i + 1]; swapped.length = 0; for (const m of hid) m.visible = true; hid.length = 0; for (const m of smalls) m.visible = true; for (let i = 0; i < regeo.length; i += 2) regeo[i].geometry = regeo[i + 1]; regeo.length = 0;
  LU.lkS0.value = shadow[0].depthTexture; LU.lkS1.value = (shadow[1] || shadow[0]).depthTexture;
}

// ---- smoke, flashes, dust and thrown earth: soft, lit puffs drawn back to front on their own half-size sheet, then laid over the picture ----
const CAPP = 4200, pgeo = new T.InstancedBufferGeometry(), iP = new T.InstancedBufferAttribute(new Float32Array(CAPP * 4), 4), iQ = new T.InstancedBufferAttribute(new Float32Array(CAPP * 4), 4);
pgeo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); pgeo.setIndex([0, 1, 2, 0, 2, 3]); iP.setUsage(T.DynamicDrawUsage); iQ.setUsage(T.DynamicDrawUsage); pgeo.setAttribute('iP', iP); pgeo.setAttribute('iQ', iQ); pgeo.instanceCount = 0;
function puffTex() { // four soft clouds with ragged edges: R how thick, G how high the lump stands (for the light)
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N * 2; const g = c.getContext('2d'), im = g.createImageData(N * 2, N * 2), d = im.data;
  for (let q = 0; q < 4; q++) { const a = tileNoise(N, 5, 20 + q), b = tileNoise(N, 11, 30 + q), e = tileNoise(N, 23, 40 + q), ox = (q & 1) * N, oy = (q >> 1) * N;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * 2 - 1, v = y / N * 2 - 1, i = y * N + x, nz = a[i] * .55 + b[i] * .3 + e[i] * .15, r = Math.hypot(u, v) + (nz - .5) * .55, den = clamp((1 - r) * 1.9, 0, 1), o = ((oy + y) * N * 2 + ox + x) * 4; d[o] = den * den * (3 - 2 * den) * 255; d[o + 1] = clamp(.35 + nz * .9 - r * .25, 0, 1) * 255; d[o + 2] = nz * 255; d[o + 3] = 255; } }
  g.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return t; }
const PU = share({uniforms: {puff: {value: null}, tDepth: {value: null}, res: {value: new T.Vector2(1, 1)}, cam4: {value: V4(1, 1000, 1, 1)}, sunV: {value: V3(0, 1, 0)}, fogC: U.fogC, fogD: U.fogD, lit: U.sunC, amb: U.amb, mist: U.mist, soft: {value: 1}}});
const pmat = new T.ShaderMaterial({uniforms: PU.uniforms, transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor,
  vertexShader: `uniform float lkT;attribute vec4 iP,iQ;varying vec2 vq;varying vec4 q;varying float vz;varying vec3 pw;
void main(){q=iQ;pw=iP.xyz;vec4 m=viewMatrix*vec4(iP.xyz,1.);float a=iQ.z*6.2832+lkT*.07*(fract(iQ.z*7.)-.5),c=cos(a),s=sin(a);vec2 p=position.xy;vq=p;m.xy+=vec2(p.x*c-p.y*s,p.x*s+p.y*c)*iP.w*.5;vz=-m.z;gl_Position=projectionMatrix*m;}`,
  fragmentShader: `uniform sampler2D puff,tDepth;uniform vec2 res;uniform vec4 cam4,lkFl[4];uniform vec3 sunV,fogC,lit,amb;uniform float fogD,soft;varying vec2 vq;varying vec4 q;varying float vz;varying vec3 pw;
#include <mist_pars>
#include <lk_pars>
void main(){vec2 uv=vq;float r=dot(uv,uv);if(r>1.)discard;float tn=q.y,o=q.x;
 float dz=1e4;if(soft>0.){float d=texture2D(tDepth,gl_FragCoord.xy/res).r;dz=cam4.x*cam4.y/(cam4.y-d*(cam4.y-cam4.x))-vz;if(dz<0.)discard;}
 float fog=1.-exp(-vz*vz*fogD*fogD-mistT(pw));
 if(o>1.){float core=(1.-r)*(1.-r);vec3 c=mix(vec3(1.,.42,.1),vec3(1.,.9,.6),core)*(2.+6.*core*core);gl_FragColor=vec4(c*core*(1.-fog)*min(1.,dz*2.+.3),0.);return;}
 if(tn>1.5&&tn<2.5){float a=(1.-smoothstep(.45,.7,r))*o;gl_FragColor=vec4(vec3(.03)*a,a);return;}
 float kq=floor(fract(q.z*13.7)*4.);vec2 t=(uv*.5+.5)*.5+vec2(mod(kq,2.),floor(kq*.5))*.5;vec4 p=texture2D(puff,t);
 float a=p.r*o*clamp(dz/(.25+vz*.004+q.w*.2),0.,1.);if(a<.004)discard;
 vec3 n=normalize(vec3(uv*(.6+.6*p.g),.55+p.g));float dl=dot(n,sunV)*.5+.5,thru=pow(max(0.,-sunV.z),3.)*(1.-p.r*.6);
 vec3 tint=tn>3.5?vec3(.62,.54,.42):tn>2.5?vec3(.5,.47,.42):tn>.5?vec3(.42,.33,.23):vec3(.9,.9,.88);
 vec3 c=tint*(amb*(.62+.25*n.y)+lit*(dl*dl*.75+thru*.5)*(.55+.45*p.g));
 vec3 fl=vec3(0.);for(int i=0;i<4;i++){if(lkFl[i].w<=0.)continue;vec3 d=pw-lkFl[i].xyz;fl+=vec3(1.,.6,.25)*lkFl[i].w/(1.+dot(d,d)*.03);}c+=tint*fl*1.6;
 c=mix(c,fogC,fog);gl_FragColor=vec4(c*a,a);}`});
const pmesh = new T.Mesh(pgeo, pmat); pmesh.frustumCulled = false; const pscene = new T.Scene(); pscene.add(pmesh);
const PB = new Float32Array(CAPP * 8), PD = new Float32Array(CAPP), PO = new Uint16Array(CAPP); let pcount = 0; const flashes = [];
const puff = (x, y, z, size, alpha, tint, seed, softK = 1) => { if (pcount >= CAPP || alpha <= 0.004) return; const o = pcount++ * 8; PB[o] = x; PB[o + 1] = y; PB[o + 2] = z; PB[o + 3] = size; PB[o + 4] = alpha; PB[o + 5] = tint; PB[o + 6] = seed; PB[o + 7] = softK; };
// What land.js made this frame: [x, y, z], [size, alpha, tint]. A flash is kept as a light for the smoke and the ground around it.
function dots(PP, PA, n, PS) {
  flashes.length = 0;
  for (let i = 0; i < n; i++) { const o = i * 3, x = PP[o], y = PP[o + 1], z = PP[o + 2], size = PA[o], al = PA[o + 1], tn = PA[o + 2], seed = PS && PS[i] >= 0 ? PS[i] : hash(i * .731 + Math.round(x * 3.1 + z * 1.7) * .013);
    if (al > 1) { flashes.push([x, y, z, size]); puff(x, y, z, size * 1.5, al, 0, seed); continue; }
    if (tn > 1.5 && tn < 2.5) { puff(x, y, z, size, al, 2, seed); continue; }
    puff(x, y, z, size * (tn > .5 && tn < 1.5 ? 1.15 : 1.5), al * (tn > .5 && tn < 1.5 ? .95 : .8), tn, seed, size * .1); }
}
function sortPuffs() {
  const e = cam.matrixWorldInverse.elements, n = pcount; for (let i = 0; i < n; i++) { const o = i * 8; PD[i] = e[2] * PB[o] + e[6] * PB[o + 1] + e[10] * PB[o + 2] + e[14]; PO[i] = i; }
  const ord = Array.from(PO.subarray(0, n)).sort((a, b) => PD[a] - PD[b]), A = iP.array, B = iQ.array;
  for (let i = 0; i < n; i++) { const o = ord[i] * 8, j = i * 4; A[j] = PB[o]; A[j + 1] = PB[o + 1]; A[j + 2] = PB[o + 2]; A[j + 3] = PB[o + 3]; B[j] = PB[o + 4]; B[j + 1] = PB[o + 5]; B[j + 2] = PB[o + 6]; B[j + 3] = PB[o + 7]; }
  pgeo.instanceCount = n; iP.needsUpdate = iQ.needsUpdate = true;
  flashes.sort((a, b) => b[3] - a[3]); for (let i = 0; i < 4; i++) { const f = flashes[i]; f ? LU.lkFl.value[i].set(f[0], f[1], f[2], clamp(f[3] * .5, .6, 14)) : LU.lkFl.value[i].set(0, 0, 0, 0); }
}

// ---- the second pass over the picture: occlusion in the creases, smoke laid in, bloom on what is brighter than white, a filmic curve, soft edges ----
let sceneRT = null, aoRT = null, fxRT = null, composer = null, grade = null, bloom = null, outP = null, fxaa = null, aoQuad = null, sizeKey = '';
const AOS = {uniforms: {tDepth: {value: null}, res: {value: new T.Vector2(1, 1)}, cam4: {value: V4(1, 1000, 1, 1)}}, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `uniform sampler2D tDepth;uniform vec2 res;uniform vec4 cam4;varying vec2 vUv;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float vz(vec2 u){float d=texture2D(tDepth,u).r;return cam4.x*cam4.y/(cam4.y-d*(cam4.y-cam4.x));}
vec3 pos(vec2 u,float z){return vec3((u*2.-1.)*vec2(cam4.w*cam4.z,cam4.z)*z,-z);}
void main(){float z=vz(vUv);if(z>cam4.y*.25){gl_FragColor=vec4(1.);return;}vec3 p=pos(vUv,z);vec2 px=1./res;
 vec3 a=pos(vUv+vec2(px.x,0.),vz(vUv+vec2(px.x,0.)))-p,b=p-pos(vUv-vec2(px.x,0.),vz(vUv-vec2(px.x,0.))),dx=abs(a.z)<abs(b.z)?a:b;
 a=pos(vUv+vec2(0.,px.y),vz(vUv+vec2(0.,px.y)))-p;b=p-pos(vUv-vec2(0.,px.y),vz(vUv-vec2(0.,px.y)));vec3 dy=abs(a.z)<abs(b.z)?a:b,n=normalize(cross(dx,dy));if(n.z<0.)n=-n;
 float R=clamp(z*.011,.45,16.),rad=min(.07,R/z/cam4.z*.5),an=ign(gl_FragCoord.xy)*6.2832,occ=0.;
 for(int i=0;i<10;i++){float fi=float(i)+.5,r=sqrt(fi/10.)*rad,th=fi*2.4+an;vec2 u=vUv+vec2(cos(th)/cam4.w,sin(th))*r;vec3 s=pos(u,vz(u))-p;float dd=dot(s,s);occ+=max(0.,dot(n,s)/sqrt(dd+1e-5)-.15)/(1.+dd/(R*R))*step(dd,R*R*6.);}
 gl_FragColor=vec4(clamp(1.-occ/10.*2.1,0.,1.));}`};
const GRADE = {uniforms: {tDiffuse: {value: null}, tScene: {value: null}, tDepth: {value: null}, tAO: {value: null}, tFx: {value: null}, res: {value: new T.Vector2(1, 1)}, aoK: {value: 0}, night: {value: 0}, vig: {value: .28}, sat: {value: 1.08}, warm: {value: new T.Color(1, 1, 1)}},
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `uniform sampler2D tScene,tDepth,tAO,tFx;uniform vec2 res;uniform float aoK,vig,sat,night;uniform vec3 warm;varying vec2 vUv;
void main(){vec3 c=texture2D(tScene,vUv).rgb;
 if(aoK>0.){vec2 px=1.5/res;float ao=(texture2D(tAO,vUv+px*vec2(1.,1.)).r+texture2D(tAO,vUv+px*vec2(-1.,1.)).r+texture2D(tAO,vUv+px*vec2(1.,-1.)).r+texture2D(tAO,vUv+px*vec2(-1.,-1.)).r+texture2D(tAO,vUv).r)*.2;c*=mix(1.,ao,aoK);}
 vec4 fx=texture2D(tFx,vUv);c=c*(1.-fx.a)+fx.rgb;
 float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat)*warm;
 // night: the eye loses colour in the dark and what is left turns blue; lamps, windows and flashes keep theirs
 if(night>0.){float k=night*(1.-smoothstep(.35,1.4,l));c=mix(c,vec3(l)*vec3(.5,.66,1.05),k*.62)*(1.-k*.4);}vec2 q=vUv-.5;c*=1.-vig*dot(q,q)*1.6;
 gl_FragColor=vec4(max(c,0.),1.);}`};
function sized() {
  const v = gl.getDrawingBufferSize(new T.Vector2()), w = Math.max(2, v.x), h = Math.max(2, v.y), key = w + 'x' + h + qKey; if (key === sizeKey) return; sizeKey = key;
  for (const r of [sceneRT, aoRT, fxRT]) r?.dispose(); sceneRT = aoRT = fxRT = null; for (const s of shadow) s.dispose(); shadow.length = 0;
  for (let c = 0; c < Q.casc; c++) shadow.push(mkShadow(Q.size));
  if (!Q.post) return;
  sceneRT = new T.WebGLRenderTarget(w, h, {type: T.HalfFloatType, depthBuffer: true, stencilBuffer: false}); sceneRT.depthTexture = new T.DepthTexture(w, h);
  const hw = Math.ceil(w / 2), hh = Math.ceil(h / 2); aoRT = new T.WebGLRenderTarget(hw, hh, {depthBuffer: false}); fxRT = new T.WebGLRenderTarget(hw, hh, {type: T.HalfFloatType, depthBuffer: false});
  if (!composer) { composer = new PP_.EffectComposer(gl); composer.setPixelRatio(1); grade = new PP_.ShaderPass(GRADE); bloom = new PP_.UnrealBloomPass(new T.Vector2(w, h), .42, .55, 1.05); outP = new PP_.OutputPass(); fxaa = new PP_.ShaderPass(PP_.FXAAShader); for (const p of [grade, bloom, outP, fxaa]) composer.addPass(p);
    aoQuad = new PP_.FullScreenQuad(new T.ShaderMaterial(AOS)); }
  composer.setSize(w, h); bloom.enabled = !!Q.bloom; fxaa.material.uniforms.resolution.value.set(1 / w, 1 / h);
  const u = grade.uniforms; u.tScene.value = sceneRT.texture; u.tDepth.value = sceneRT.depthTexture; u.tAO.value = aoRT.texture; u.tFx.value = fxRT.texture; u.res.value.set(hw, hh); u.aoK.value = Q.ao ? .85 : 0;
  aoQuad.material.uniforms.tDepth.value = sceneRT.depthTexture; aoQuad.material.uniforms.res.value.set(hw, hh); PU.uniforms.tDepth.value = sceneRT.depthTexture; PU.uniforms.res.value.set(hw, hh);
}

// ---- one frame ----
const stats = {calls: 0, tris: 0, ms: 0, men: 0}; let tPrev = 0, clockT = 0;
function begin(dt, now) {
  gl.info.reset(); clockT += K.calm ? 0 : dt; LU.lkT.value = clockT; LU.eyeP.value.copy(cam.position); LU.lkCloud.value = Math.max(K.light.cloud, K.light.rain); LU.lkSeason.value.y = K.month; LU.lkSeason.value.z = K.light.rain;
  const era = K.era; if (era && !patched.some(p => p[0] === era.mats.obj)) { patchEra(era); for (const k of ['obj', 'tree', 'berm']) twin(era.mats[k], k === 'tree' ? 'uniform sampler2D lkTwig;uniform vec4 lkSeason;varying vec3 tint;varying float kind,seed;void main(){if(kind>3.5){vec4 t=texture2D(lkTwig,tint.xy);if(max(t.r*1.6,t.g*lkSeason.x*1.3)<.42)discard;}else if(kind>2.5&&lkSeason.x<.5){if(fract(sin(dot(floor(gl_FragCoord.xy)+seed,vec2(12.9898,78.233)))*43758.5453)>mix(.42,.95,lkSeason.x*2.))discard;}}' : null); scenery.build(era); for (const k in era.sets) for (const o of era.sets[k].list || []) if (o.far === 1300) o.m.userData.lkSmall = 1; }
  figures.begin(); pcount = 0; scenery.frame(dt, now);
}
function render(dt, now) {
  const t0 = performance.now(); sized(); figures.end(); extras(dt); select(); scan(); lamps();
  cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  shadows(); stats.shadowCalls = gl.info.render.calls; stats.shadowTris = gl.info.render.triangles;
  if (!Q.post) { gl.setRenderTarget(null); gl.render(scene, cam); }
  else {
    const c4 = PU.uniforms.cam4.value.set(cam.near, cam.far, Math.tan(cam.fov * RAD / 2), cam.aspect); aoQuad.material.uniforms.cam4.value.copy(c4); PU.uniforms.sunV.value.copy(U.sun.value).transformDirection(cam.matrixWorldInverse); sortPuffs();
    grade.uniforms.night.value = K.light.night; gl.setRenderTarget(sceneRT); gl.render(scene, cam);
    if (Q.ao) { gl.setRenderTarget(aoRT); aoQuad.render(gl); }
    const cc = gl.getClearColor(new T.Color()), ca = gl.getClearAlpha(); gl.setRenderTarget(fxRT); gl.setClearColor(0x000000, 0); gl.clear(true, false, false); gl.render(pscene, cam); gl.setClearColor(cc, ca);
    gl.setRenderTarget(null); composer.render(dt);
  }
  stats.calls = gl.info.render.calls; stats.tris = gl.info.render.triangles; stats.ms = performance.now() - t0; stats.men = figures.count();
  if (probe) probing(now); else watch(dt);
}
// Trying the machine: a few dozen frames at High, and a step down for as long as the usual frame takes too long. If even Low is too slow, the plain drawing is used.
const DOWN = {high: 'medium', medium: 'low', low: 'classic'}, judge = (level, ms) => ms > 40 ? DOWN[level] || 'classic' : level, median = l => l.slice().sort((a, b) => a - b)[l.length >> 1];
function probing(now) {
  const p = probe; if (++p.n > 8 && p.t && now - p.t < 3000) p.ms.push(Math.min(500, now - p.t)); p.t = now; if (p.ms.length < 24 && !(p.ms.length > 5 && now - p.t0 > 4000)) return;
  const next = judge(qKey, median(p.ms)); probe = null; if (next === qKey) { K.probed(qKey); K.tell(); return; }
  if (next === 'classic') { K.probed('classic'); return; } setQ(next, true); probe = newProbe(now); K.tell();
}
const newProbe = now => ({n: 0, t: 0, t0: now || performance.now(), ms: []});
// Afterwards, on automatic: a long run of slow frames (a much heavier scene than the one tried) takes it one more step down. It never goes back up by itself.
let slowRun = 0;
function watch(dt) { if (!auto || probe || !(dt > 0)) return; slowRun = dt > .055 && dt < .5 ? slowRun + 1 : Math.max(0, slowRun - 2); if (slowRun > 90) { slowRun = 0; const next = DOWN[qKey]; if (next === 'classic') K.probed('classic'); else { setQ(next, true); K.probed(next); } } }
function setQ(k, keepAuto) { if (!QUAL[k]) k = 'high'; qKey = k; Q = QUAL[k]; if (!keepAuto) { auto = false; probe = null; } gl.toneMapping = Q.post ? T.ACESFilmicToneMapping : T.NoToneMapping; gl.toneMappingExposure = 1.16; K.smoke.visible = !Q.post; sizeKey = ''; scenery.quality(); figures.quality(); K.tell(); K.wake(); }

const css = document.createElement('style'); css.textContent = `#land.newlook .unit3{font:600 13px/1 Georgia,"Times New Roman",serif;letter-spacing:.02em;padding:4px 9px 4px 8px;color:#f6f1e4!important;text-shadow:0 1px 1px #0008;background:linear-gradient(#0000,#0002),var(--bn,#39424a);border-radius:2px;box-shadow:0 1px 3px #0007,inset 0 0 0 1px #ffffff2e;clip-path:polygon(0 0,100% 0,calc(100% - 6px) 50%,100% 100%,0 100%)}
#land.newlook .unit3.open{box-shadow:0 0 0 2px #e0a81c,0 1px 3px #0007;text-decoration:none}#land.newlook .unit3.behind{opacity:.55}`;
const banner = () => { for (const id in K.units) { const el = K.units[id].el; if (el && !el._bn) { el._bn = 1; const c = el.style.color; el.style.setProperty('--bn', /^rgb\((\d+), (\d+), (\d+)/.test(c) ? `rgb(${RegExp.$1 * .62 | 0},${RegExp.$2 * .62 | 0},${RegExp.$3 * .62 | 0})` : c || '#39424a'); } } };

// The picked unit's ring.
function select() {
  const bt = K.ctx.bt(), u = bt && bt.tip ? K.units[bt.tip] : null; banner();
  if (!u || u.x == null) { LU.lkSel2.value.z = 0; return; }
  const s = u.s || 1, cx = u.cx ?? u.x, cz = u.cz ?? u.z, mid = Math.hypot(cx - u.x, cz - u.z) < 40; LU.lkSel.value.set(mid ? u.x - u.fx * s * .6 : cx, mid ? u.z - u.fz * s * .6 : cz, u.ax, u.az); LU.lkSel2.value.set(mid ? u.len / 2 : 12 * s, (u.guns ? 5 : 1.6) * s, 1, 2.2 * s); LU.lkSelC.value.set(u.side === 'u' ? '#9fc2ff' : '#ffb1a6');
}
function extras(dt) { scenery.effects(puff); scenery.late(); marks(); }
// ---- trampled and scorched ground: a small picture of the battlefield, redrawn from the battle's steps whenever the moment shown changes ----
const MK = {N: 1024, c: null, g: null, t: null, key: '', box: null, of: null};
function marks() {
  const bt = K.ctx.bt(), MV = window.Moves; if (!bt || !MV || !MV.ready || !bt.now) { LU.lkMarkBox.value.w = 0; MK.key = ''; return; }
  const key = bt.e.id + ':' + bt.i + ':' + Math.round((bt.k ?? 1) * 14); if (key === MK.key) return; MK.key = key;
  if (!MK.c) { MK.c = document.createElement('canvas'); MK.c.width = MK.c.height = MK.N; MK.g = MK.c.getContext('2d'); MK.t = new T.CanvasTexture(MK.c); MK.t.flipY = false; MK.t.generateMipmaps = false; MK.t.minFilter = MK.t.magFilter = T.LinearFilter; LU.lkMark.value = MK.t; }
  const b = bt.b, X = K.X, Z = K.Z;
  if (MK.of !== b) { MK.of = b; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const see = p => { if (!p) return; const x = X(p[1]), z = Z(p[0]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); };
    for (const id in b.from || {}) see(b.from[id].p || b.from[id]); for (const ph of b.ph) { for (const id in ph.m || {}) see(ph.m[id].p); for (const md of ph.mid || []) for (const id in md.m || {}) see(md.m[id].p); }
    const S = Math.max(x1 - x0, z1 - z0) + 700; MK.box = [(x0 + x1) / 2 - S / 2, (z0 + z1) / 2 - S / 2, S]; MK.ends = []; }
  const [bx, bz, S] = MK.box, px = MK.N / S, g = MK.g, k = bt.k ?? 1; LU.lkMarkBox.value.set(bx, bz, 1 / S, 1);
  // where every unit stood at the end of each earlier step, and where it is now
  const stands = j => { if (j === bt.i) return Object.entries(bt.now).map(([id, p]) => [id, X(p[1]), Z(p[0]), p[2] * RAD, p[3]]); if (!MK.ends[j]) { let pl = null; try { pl = MV.plan(b, j); } catch (e) {} MK.ends[j] = pl && pl.end ? Object.entries(pl.end).map(([id, e]) => [id, X(e.p[1]), Z(e.p[0]), e.p[2] * RAD, e.p[3]]) : []; } return MK.ends[j]; };
  g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, MK.N, MK.N); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  let prev = null;
  for (let j = 0; j <= bt.i; j++) { const now = stands(j), at = Object.fromEntries(now.map(u => [u[0], u])), part = j === bt.i ? k : 1, sol = window.Fire ? Fire.solve(now.filter(u => b.units[u[0]]).map(u => ({id: u[0], side: b.units[u[0]][0], kind: b.units[u[0]][2] || 0, x: u[1], z: u[2], a: u[3], len: u[4]}))) : null;
    for (const [id, x, z, a, len] of now) { const u = b.units[id]; if (!u) continue; const kind = u[2], ax = Math.cos(a) * len / 2, az = -Math.sin(a) * len / 2, deep = kind === 1 ? 20 : kind === 2 ? 10 : 15;
      g.strokeStyle = 'rgb(' + Math.round(95 * (j === bt.i ? .5 + .5 * part : 1)) + ',0,0)'; g.lineWidth = Math.max(1.6, deep * px); g.beginPath(); g.moveTo((x - ax - bx) * px, (z - az - bz) * px); g.lineTo((x + ax - bx) * px, (z + az - bz) * px); g.stroke();
      const p = prev && prev[id]; if (p && Math.hypot(x - p[1], z - p[2]) > 12) { g.strokeStyle = 'rgb(34,0,0)'; g.lineWidth = Math.max(1.6, Math.min(len * .55, 70) * px); g.beginPath(); g.moveTo((p[1] - bx) * px, (p[2] - bz) * px); g.lineTo((x - bx) * px, (z - bz) * px); g.stroke(); }
      if (kind === 2 && u[3]) { // guns: scorch before the muzzles, and shell bursts scattered about their target (fire.js); none where a battery had nothing to fire at
        let best = null, bd = 2600; if (sol) { const r = sol[id]; best = r && r.fire && at[r.tg] || null; if (best) bd = Math.hypot(best[1] - x, best[2] - z) || 1; } else for (const e of now) { if (b.units[e[0]] && b.units[e[0]][0] !== u[0]) { const d = Math.hypot(e[1] - x, e[2] - z); if (d < bd && d > 1) { bd = d; best = e; } } }
        g.fillStyle = 'rgb(0,' + Math.round(120 * part) + ',0)'; const sd = j * 17.3 + x * .013;
        if (best) { const fx = (best[1] - x) / bd, fz = (best[2] - z) / bd; for (let i = 0; i < 3; i++) { const t = (hash(sd + i) - .5) * len; g.beginPath(); g.arc((x + Math.cos(a) * t + fx * 7 - bx) * px, (z - Math.sin(a) * t + fz * 7 - bz) * px, Math.max(1.1, 3.5 * px), 0, 6.3); g.fill(); }
          const n = Math.round(7 * part); for (let i = 0; i < n; i++) { const r = 12 + hash(sd + i * 3.1) * 75, q = hash(sd + i * 5.7) * 6.283; g.beginPath(); g.arc((best[1] + Math.cos(q) * r - bx) * px, (best[2] + Math.sin(q) * r - bz) * px, Math.max(1.2, (3 + hash(sd + i) * 4) * px), 0, 6.3); g.fill(); } } } }
    prev = at; }
  MK.t.needsUpdate = true;
}

// ---- the men, horses and guns (look-models.js makes the meshes and bakes their movements) ----
const figures = M.figures({K, LU, share, casters, twin, getQ: () => Q});
// ---- trees, fences, walls, grass, marks on the ground ----
const scenery = M.scenery({K, LU, share, casters, twin, getQ: () => Q, tileNoise});

function on(q) {
  const pick = () => { if (q === 'probe' || !QUAL[q]) { auto = true; setQ('high', true); probe = newProbe(); } else { setQ(q); auto = false; } };
  if (active) { pick(); K.tell(); return; } active = true; if (!LU.lkDet.value) { detail(); PU.uniforms.puff.value = puffTex(); }
  document.head.append(css); box.classList.add('newlook'); gl.info.autoReset = false;
  scene.traverse(o => { if (o.material && o.material.fragmentShader === K.GROUND) patchGround(o.material); }); patchSky(); scene.add(casters);
  pick(); scenery.on(); K.tell();
}
function off() {
  if (!active) return; active = false; probe = null; unpatch(); unlambert(); scenery.off(); scene.remove(casters); css.remove(); box.classList.remove('newlook'); for (const id in K.units) { const el = K.units[id].el; if (el) { el._bn = 0; el.style.removeProperty('--bn'); } }
  gl.toneMapping = T.NoToneMapping; gl.toneMappingExposure = 1; gl.setRenderTarget(null); gl.info.autoReset = true; K.smoke.visible = true; LU.lkP.value.x = 0; LU.lkSel2.value.z = 0; LU.lkMarkBox.value.w = 0; MK.key = ''; K.wake();
}
return {on, off, begin, render, dots, man: (...a) => figures.man(...a), thing: (...a) => figures.thing(...a), live: () => !K.calm, quality: k => { if (k) setQ(k); return qKey; }, get auto() { return auto; }, get probing() { return !!probe; }, judge, stats, QUAL, _: {LU, figures, scenery, casters, get composer() { return composer; }}};
};
