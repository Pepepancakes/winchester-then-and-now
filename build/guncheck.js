// every battery, every step: angle between the guns' facing and the nearest enemy
const {chromium}=require('/opt/node-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:{width:1100,height:650}});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,300)));await p.route(/fonts\.g/,r=>r.abort());
 await p.route(/app\.js/,async r=>{const q=await r.fetch();await r.fulfill({response:q,body:(await q.text()).replace("await l.ready; land = l;","await l.ready; land = l; window.LD = l;").replace("face(); chips(); setDay(day);","window.A={goEvent,EVENTS,goStep,three,get bt(){return bt}};face(); chips(); setDay(day);")})});
 await p.route(/land\.js/,async r=>{const q=await r.fetch();await r.fulfill({response:q,body:(await q.text()).replace("const units = {};","const units = window.UN = {};")})});
 await p.goto('http://127.0.0.1:8200/');await p.waitForTimeout(1500);await p.evaluate(()=>A.three(true));await p.waitForFunction(()=>window.LD?.on,null,{timeout:60000});
 let bad=0,tot=0;
 for(const id of ['k1','w1','w2','dep63','rf','k2','w3']){const n=await p.evaluate(id=>{A.goEvent(A.EVENTS.find(e=>e.id===id),0);return A.bt.b.ph.length},id);
  for(let i=0;i<n;i++){await p.evaluate(i=>{A.bt.hold=1;A.goStep(i,true,false)},i);await p.waitForTimeout(2600);
   const r=await p.evaluate(()=>{const X=l=>(l+78.16)*86291.37,Z=l=>(39.18-l)*111132,B=A.bt,out=[];for(const id in B.now){const u=B.b.units[id];if(!(u[2]===2&&u[3])||!UN[id])continue;const p=B.now[id],x=X(p[1]),z=Z(p[0]);let d=1e9,e=null;for(const j in B.now)if(B.b.units[j][0]!==u[0]){const q=B.now[j],dd=Math.hypot(X(q[1])-x,Z(q[0])-z);if(dd<d){d=dd;e=[X(q[1])-x,Z(q[0])-z]}}if(!e||d>3200)continue;const y=UN[id].yaw,f=[-Math.sin(y),-Math.cos(y)],c=(f[0]*e[0]+f[1]*e[1])/d;out.push([id,Math.round(Math.acos(Math.max(-1,Math.min(1,c)))*57.3),Math.round(d),UN[id].moving])}return out});
   for(const q of r){tot++;if(q[1]>25){bad++;console.log(id,'step',i,q.join(' '))}}}}
 console.log('batteries checked',tot,'off by more than 25 degrees',bad);await b.close()})();
