// The movement engine (site/move.js): every step of every battle by default, a mid moment, a rout, skirmishers, the clock, speed, reduced motion, quick stepping, and the 3D view.
const {chromium}=require('/opt/node-tools/node_modules/playwright');
(async()=>{const go=async({gl,rm,demo=true})=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox',...(gl?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']:['--disable-gpu','--disable-3d-apis'])]});
 const p=await b.newPage({viewport:{width:1366,height:768},reducedMotion:rm?'reduce':'no-preference'});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,400)));await p.route(/fonts\.g/,r=>r.abort());if(0)await p.route(/moves-demo\.js/,r=>r.fulfill({body:'',contentType:'text/javascript'}));
 await p.route(/app\.js/,async r=>{const q=await r.fetch();await r.fulfill({response:q,body:(await q.text()).replace("await l.ready; land = l;","await l.ready; land = l; window.LD = l;").replace("face(); chips(); setDay(day);","window.A={goEvent,EVENTS,goStep,three,get bt(){return bt},map};face(); chips(); setDay(day);")})});
 await p.goto('http://127.0.0.1:'+(process.env.PORT||8123)+'/');await p.waitForFunction(()=>window.A&&Moves.ready,null,{timeout:30000});await p.waitForTimeout(300);return [b,p,f=>p.evaluate(f),t=>p.waitForTimeout(t)]};
 let fail=0;const ok=(n,v,x)=>{if(!v)fail++;console.log(v?'ok  ':'FAIL',n,x==null?'':JSON.stringify(x))};
 // in the page: are all units where step i ends, and is every number finite?
 const helpers=()=>{window.fin=()=>Object.values(A.bt.now).every(p=>p.every(Number.isFinite))&&Object.values(A.bt.st).every(s=>!s.spine||s.spine.every(q=>q.every(Number.isFinite)));
  window.home=()=>{const to=A.bt.b.at[A.bt.i];return Object.keys(to).length===Object.keys(A.bt.now).length&&Object.keys(to).every(id=>{const a=to[id],n=A.bt.now[id];return n&&Math.abs(a[0]-n[0])<1e-6&&Math.abs(a[1]-n[1])<1e-6&&Math.abs(a[3]-n[3])<.01})&&document.querySelectorAll('.unit').length===Object.keys(to).length};
  window.frames=n=>new Promise(r=>{const f=()=>--n>0?requestAnimationFrame(f):r();requestAnimationFrame(f)});
  window.hold=async(i,k)=>{A.bt.hold=k;A.goStep(i,true,false);await frames(4);return A.bt.k}};
 { // 1. old data without any hints: every step of every battle plays through by default
  const [b,p,e,w]=await go({demo:false});await e(helpers);
  const r=await e(async()=>{const bad=[];let n=0,cols=0,roads=0;for(const ev of A.EVENTS.filter(q=>BATTLES[q.id])){A.goEvent(ev,0);await frames(2);const B=BATTLES[ev.id];
    for(let i=0;i<B.ph.length;i++){n++;const pl=Moves.plan(B,i);for(const l of Object.values(pl.tracks).flat()){cols+=l.mode==='col';roads+=l.onRoad}
     if(!(pl.dur>=1500&&pl.dur<=14000))bad.push([ev.id,i,'dur',pl.dur]);
     for(const k of [.05,.3,.6,.93]){await hold(i,k);if(!fin())bad.push([ev.id,i,k,'not finite']);if(Object.keys(A.bt.now).length!==Object.keys(B.at[i]).length)bad.push([ev.id,i,k,'count'])}
     A.bt.hold=null;A.goStep(i,false,false);if(!home())bad.push([ev.id,i,'not home after a jump'])}}
   return {n,cols,roads,bad}});
  ok('every step of every battle',r.n>=40&&!r.bad.length,r);
  // played for real, without the hold: one step runs its time and ends where the data says
  const t=await e(async()=>{A.goEvent(A.EVENTS.find(q=>q.id==='w1'),0);const t0=performance.now();A.goStep(3,true,false);const d=Moves.plan(A.bt.b,3).dur;while(A.bt.k<1&&performance.now()-t0<20000)await frames(2);return {ms:Math.round(performance.now()-t0),d,home:home(),tick:document.getElementById('tick')?.textContent}});
  ok('a step takes its planned time and ends in place',t.home&&t.ms>t.d*.9&&t.ms<t.d*1.5+800&&t.tick==='',t);
  const c=await e(async()=>{A.goEvent(A.EVENTS.find(q=>q.id==='w3'),0);await hold(2,.5);const a=document.getElementById('tick').textContent,h=A.bt.hour;A.goEvent(A.EVENTS.find(q=>q.id==='w2'),0);await hold(1,.5);return {a,h,none:!document.getElementById('tick'),h2:A.bt.hour}});
  ok('the clock runs where the hours are known and hides where they are not',/^\d+:\d\d [ap]\.m\./.test(c.a)&&c.h>9&&c.h<11.7,c);
  const col=await e(async()=>{A.goEvent(A.EVENTS.find(q=>q.id==='w3'),0);await hold(1,.5);const s=Object.values(A.bt.st).find(q=>q.form===1&&q.leg?.onRoad)||{},el=[...document.querySelectorAll('path.leaflet-interactive')].filter(q=>q.getAttribute('stroke')==='#a5322c').map(q=>+q.getAttribute('stroke-width'));return {form:s.form,road:s.leg.onRoad,pts:s.spine?.length,thin:Math.min(...el),wide:Math.max(...el),widths:[...new Set(el)]}});
  ok('a long move goes in column by road, drawn as a thin bar',col.form===1&&col.road&&col.pts>2&&col.thin<col.wide*.7,col);
  // streams and roads: a marching column meets water only at a crossing place; a long march keeps to a road where there is one
  const wt=await e(async()=>{const F=Moves.fords(),nearF=(x,z)=>F.some(f=>Math.hypot(f[0]-x,f[1]-z)<25),bad=[],lost=[];let col=0,wade=0,legs=0,roadF=F.filter(f=>f[2]).length;
   for(const ev of A.EVENTS.filter(q=>BATTLES[q.id])){const B=BATTLES[ev.id];for(let i=0;i<B.ph.length;i++){const pl=Moves.plan(B,i);for(const [id,ls] of Object.entries(pl.tracks))for(const L of ls){legs++;if(L.mode!=='col'&&L.mode!=='line')continue;const P=L.P.pts;let n=0;
     for(let k=1;k<P.length;k++)n+=Moves.streams(P[k-1],P[k]);if(L.S<=80)continue;if(n!==L.wet.length)lost.push([ev.id,i,id,n,L.wet.length]);if(!n)continue;
     // what the unit looks like as its centre reaches each crossing: a column must be at a crossing place, a line must be wading
     const smp=[];for(let u=0;u<=200;u++){const st=Moves.at(pl,L.u0+(L.u1-L.u0)*u/200)[id];smp.push([st.s??(u?L.S:0),st.form,st.wade||0])}
     for(const w of L.wet){let b=smp[0];for(const q of smp)if(Math.abs(q[0]-w.s)<Math.abs(b[0]-w.s))b=q;if(b[1]>.5){col++;if(!nearF(w.x,w.z))bad.push([ev.id,i,id,Math.round(w.s),w.n])}else{wade++;if(!(b[2]>0||b[1]>0))bad.push([ev.id,i,id,Math.round(w.s),'dry'])}}}}}
   return {fords:F.length,roadF,legs,col,wade,bad,lost}});
  ok('a marching column meets water only at a crossing place, and a line wades',wt.fords>100&&wt.roadF>10&&wt.col>30&&wt.wade>5&&!wt.bad.length&&!wt.lost.length,wt);
  const rd=await e(()=>{const share=(L)=>{const P=L.P;let on=0,n=0;for(let s=0;s<=P.S;s+=25){let lo=0;while(lo<P.cum.length-2&&P.cum[lo+1]<s)lo++;const t=(s-P.cum[lo])/((P.cum[lo+1]-P.cum[lo])||1),x=P.pts[lo][0]+(P.pts[lo+1][0]-P.pts[lo][0])*t,z=P.pts[lo][1]+(P.pts[lo+1][1]-P.pts[lo][1])*t;n++;if(Moves.road(x,z,45)<45)on++}return on/n};
   const leg=(b,i,id,j)=>Moves.plan(BATTLES[b],i).tracks[id]?.at(j),o={};
   for(const [b,i,id,j] of [['w3',1,'get',-2],['w3',1,'ric',-1],['w3',2,'rod',0],['w3',4,'bre',-1],['dep63',1,'ely',1]]){const L=leg(b,i,id,j);o[b+i+id]=L?[+share(L).toFixed(2),L.mode,Math.round(L.S)]:null}
   // the same places and the same arrival as the data, whatever the route
   const B=BATTLES.w3,pl=Moves.plan(B,4),ends=Object.keys(pl.tracks).every(id=>{const L=pl.tracks[id].at(-1),q=L.P.pts.at(-1),p=B.at[4][id];return Math.hypot(q[0]-Moves.X(p[1]),q[1]-Moves.Z(p[0]))<.5&&L.u1===1});
   // an attack from close by stays straight and in line
   let direct=0,attacks=0;for(const b of Object.values(BATTLES))for(let i=0;i<b.ph.length;i++)for(const ls of Object.values(Moves.plan(b,i).tracks))for(const L of ls){const D=Math.hypot(Moves.X(L.B[1])-Moves.X(L.A[1]),Moves.Z(L.B[0])-Moves.Z(L.A[0]));if(L.mode==='line'&&D>150){attacks++;if(L.S<D*1.12+20)direct++}}
   return {o,ends,direct,attacks}});
  ok('long marches keep to the roads; lines of battle go straight; ends are the data’s',Object.values(rd.o).every(v=>v&&v[0]>.6&&v[1]==='col')&&rd.ends&&rd.attacks>20&&rd.direct===rd.attacks,rd);
  const wd=await e(async()=>{A.goEvent(A.EVENTS.find(q=>q.id==='k2'),0);const pl=Moves.plan(A.bt.b,1),L=pl.tracks.mul.find(l=>l.fx.some(f=>f.wade)),f=L.fx.find(f=>f.wade),k=L.u0+(L.u1-L.u0)*.5;let best=null;for(let u=L.u0;u<=L.u1;u+=.005){const s=Moves.at(pl,u).mul;if(s.wade>(best?.wade||0))best={u,wade:s.wade,form:s.form,pts:s.spine?.length,bend:s.spine?Math.max(...s.spine.map((q,j,a)=>j&&j<a.length-1?Math.hypot(q[0]-(a[j-1][0]+a[j+1][0])/2,q[1]-(a[j-1][1]+a[j+1][1])/2):0)):0}}
   await hold(1,best.u);const drawn=A.bt.st.mul.wade;A.bt.hold=null;A.goStep(1,false,false);const o={best,drawn,home:home(),mode:L.mode,endSpine:A.bt.st.mul.form};A.goEvent(A.EVENTS.find(q=>q.id==='w3'),0);await hold(1,.5);return o});
  ok('a line of battle wades a run where it stands, out of order, and is whole again after',wd.mode==='line'&&wd.best.wade>.8&&wd.best.form<.1&&wd.best.pts===11&&wd.best.bend>2&&wd.drawn>.5&&wd.home&&!wd.endSpine,wd);
  await e(()=>{A.bt.hold=.5;A.goStep(2,true,false)});await w(200);await p.locator('.unit').getByText('Rodes',{exact:true}).click();await w(300);
  ok('a unit can be clicked while it moves',await e(()=>document.querySelector('#tip:not([hidden]) h3')?.textContent==='Rodes'));
  await e(()=>{A.bt.hold=null});await p.click('#bspeed');const s2=await e(()=>document.getElementById('bspeed').textContent);await p.click('#bspeed');await p.click('#bspeed');
  ok('speed button goes round',s2==='2×'&&await e(()=>document.getElementById('bspeed').textContent==='1×'),s2);
  // 5. back and forth quickly
  for(const s of ['#bnext','#bnext','#bprev','#bnext','#bprev','#bprev','#bnext','#bnext','#bnext','#bprev','#bnext']){await p.click(s);await w(40)}
  await e(async()=>{for(const i of [7,2,8,0,5,4])A.goStep(i,true,false),await frames(1)});await p.waitForFunction(()=>A.bt.k>=1,null,{timeout:30000});await w(100);
  ok('quick stepping settles on the last step asked for',await e(()=>A.bt.i===4&&home()),await e(()=>[A.bt.i,A.bt.k]));
  await p.click('[data-step="6"]');await w(150);await p.click('#bprev');await w(100);ok('Back shows final positions at once',await e(()=>A.bt.i===5&&A.bt.k===1&&home()));
  await p.click('#bplay');await p.waitForFunction(()=>A.bt.i>=7,null,{timeout:60000});await p.click('#bplay');ok('Keep going plays on by itself',await e(()=>A.bt.i>=7&&!A.bt.auto));await b.close() }
 { // 2 to 4. the recorded hints: a mid moment, a rout, skirmishers
  const [b,p,e,w]=await go({});await e(helpers);
  const m=await e(async()=>{A.goEvent(A.EVENTS.find(q=>q.id==='k1'),0);const B=A.bt.b,i=B.ph.findIndex(q=>q.mid),pl=Moves.plan(B,i),u=pl.caps[0].u,M=B.ph[i].mid.find(q=>q.n)||B.ph[i].mid[0],id=Object.keys(M.m)[0],mid=M.m[id].p;const uu=(pl.caps.find(c=>c.n===M.n)||pl.caps[0]).u;await hold(i,uu);const n=A.bt.now[id],d=A.map.distance(n.slice(0,2),mid.slice(0,2));await hold(i,uu+.02);const cap=document.getElementById('tick').textContent;A.bt.hold=null;A.goStep(i,false,false);return {i,uu,d,cap,legs:pl.tracks[id].length,home:home()}});
  ok('a mid moment is passed at its own time, with its caption',m.legs>=2&&m.d<25&&m.cap.length>5&&m.home,m);
  const r=await e(async()=>{for(const ev of A.EVENTS.filter(q=>BATTLES[q.id])){const B=BATTLES[ev.id];for(let i=0;i<B.ph.length;i++){const id=Object.keys(B.ph[i].m).find(k=>B.ph[i].m[k].f==='rout');if(!id)continue;A.goEvent(ev,0);await hold(i,.6);const s=A.bt.st[id],o={ev:ev.id,i,id,rout:s.rout,run:!!s.run};A.bt.hold=null;A.goStep(i,false,false);return {...o,end:A.bt.st[id].f,endRout:A.bt.st[id].rout,home:home()}}}return {}});
  ok('a routed unit breaks, runs and stays broken',r.rout>0&&r.end==='rout'&&r.endRout===1&&r.home,r);
  const s=await e(async()=>{const id=Object.keys(BATTLES.k2.ph[1].m)[0];BATTLES.k2.ph[1].m[id].f='skirm';A.goEvent(A.EVENTS.find(q=>q.id==='k2'),0);await hold(1,.99);const a=A.bt.st[id].skirm;A.bt.hold=null;A.goStep(1,false,false);return {a,end:A.bt.st[id].skirm,dots:document.querySelectorAll('path[stroke-dasharray="1 7"]').length}});
  ok('skirmishers go out ahead of the line',s.a>.8&&s.end===1&&s.dots>=1,s);await b.close() }
 { // reduced motion: no animation, final positions
  const [b,p,e,w]=await go({rm:1});await e(helpers);
  const r=await e(async()=>{const out=[];for(const id of ['w3','k1','w1']){A.goEvent(A.EVENTS.find(q=>q.id===id),0);for(let i=0;i<A.bt.b.ph.length;i++){A.goStep(i,true,false);out.push(A.bt.k===1&&home()&&fin())}}return out});
  ok('reduced motion: every step is at its final positions at once',r.length>15&&r.every(Boolean));await p.click('#bnext').catch(()=>{});await b.close() }
 { // the 3D view: columns, a rout and limbered guns drawn without errors, from the air and from the ground
  const [b,p,e,w]=await go({gl:1});await e(helpers);await e(()=>{A.goEvent(A.EVENTS.find(q=>q.id==='w3'),1);A.three(true)});await p.waitForFunction(()=>window.LD?.on,null,{timeout:90000});await w(1500);
  const r=await e(async()=>{const f0=LD.frames,out=[];for(const [i,k] of [[2,.15],[2,.5],[2,.9],[4,.5],[8,.5]]){await hold(i,k);await frames(3);out.push(fin())}const p=Object.values(A.bt.now)[0];LD.stand(p[0]+.001,p[1],180,true);await frames(6);A.bt.hold=null;const t0=performance.now();for(let n=0;n<2000;n++)Moves.at(A.bt.plan,(n%100)/100);return {out,frames:LD.frames-f0,mode:LD.mode,each:(performance.now()-t0)/2000}});
  ok('3D draws columns and a rout',r.out.every(Boolean)&&r.frames>10,r);ok('the engine costs little per frame (ms)',r.each<1.5,r.each);await b.close() }
 console.log(fail?fail+' failed':'all fine');process.exit(fail?1:0)})().catch(e=>{console.log('ERR',e);process.exit(1)})
