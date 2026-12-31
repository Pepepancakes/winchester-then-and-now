const fs=require('fs');global.window={};
const R='/root/swarm/bw12/site/';const H=fs.readFileSync(R+'history.js','utf8'),U=fs.readFileSync(R+'units.js','utf8'),B=fs.readFileSync(R+'battles.js','utf8');
const r=new Function(H+';'+U+';'+B+';return {SRC,UNITS,BATTLES}')();
let bad=0;const say=m=>{bad++;console.log('BAD',m)};
for(const id of ['w1','w2','dep63']){const b=r.BATTLES[id],seen=new Set(Object.keys(b.from||{}));
  const chk=(k,m,w)=>{if(!b.units[k])say(w+' unknown id '+k);const p=m.p;if(!Array.isArray(p)||p.length!==4||p.some(v=>typeof v!=='number'))say(w+' bad p '+k);else{if(p[0]<39.10||p[0]>39.26||p[1]<-78.25||p[1]>-78.05)say(w+' out of range '+k);if(p[3]<20||p[3]>1100)say(w+' length '+k)}
    for(const q of m.v||[])if(q[0]<39.10||q[0]>39.26||q[1]<-78.25||q[1]>-78.05)say(w+' v range '+k);if(m.f&&!['line','col','skirm','rout','limber'].includes(m.f))say(w+' f '+k)};
  for(const k in b.from||{})chk(k,b.from[k],id+' from');let last=-1;
  b.ph.forEach((s,i)=>{if(s.clock){if(!(s.clock[0]<=s.clock[1]))say(id+i+' clock');if(s.clock[0]<last-1e-9&&!(id==='w2'&&i===2)&&!(id==='dep63'&&i===1))say(id+i+' clock order');last=s.clock[1]}
    for(const md of s.mid||[]){if(typeof md.t!=='string'||!md.t)say(id+i+' mid t');for(const k in md.m){chk(k,md.m[k],id+i+' mid');if(!(k in s.m))say(id+i+' mid unit '+k+' not in step');seen.add(k)}}
    for(const k in s.m){chk(k,s.m[k],id+i);seen.add(k)}for(const k of s.off||[])if(!seen.has(k))say(id+i+' off unseen '+k)});
  for(const k in b.units){if(!seen.has(k))say(id+' unit never placed '+k);const u=r.UNITS[id]&&r.UNITS[id][k];if(!u)say(id+' no unit info '+k);else for(const s of u.s||[])if(!r.SRC[s])say(id+' src '+s)}
  console.log(id,'steps',b.ph.length,'units',Object.keys(b.units).length,'mids',b.ph.reduce((a,s)=>a+(s.mid||[]).length,0))}
// steps unchanged in number and titles
const O=new Function(fs.readFileSync('/root/swarm/bw12/scratch/battles.orig.js','utf8')+';return BATTLES')();
for(const id in O){if(O[id].ph.length!==r.BATTLES[id].ph.length)say(id+' step count');O[id].ph.forEach((s,i)=>{const n=r.BATTLES[id].ph[i];if(s.t!==n.t||s.n!==n.n||s.x!==n.x)say(id+i+' text changed')});if(!['w1','w2','dep63'].includes(id)&&JSON.stringify(O[id])!==JSON.stringify(r.BATTLES[id]))say(id+' other battle changed')}
console.log(bad?'FAILED '+bad:'all ok')
