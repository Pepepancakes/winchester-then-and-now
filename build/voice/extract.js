// Lists every piece of speech the page can ask for: [kind, text, speaker]
const fs=require('fs'),S=process.argv[2]||require('path').join(__dirname,'../../');
const window={};global.window=window;
const tour=fs.readFileSync(S+'tour.js','utf8');
const FULL=eval('('+tour.match(/const FULL = (\{.*?\});/)[1]+')');
const pieces=eval(tour.match(/const pieces = (t => .*);\n/)[1]);
for(const f of fs.readdirSync(S).filter(f=>/^story-.*\.js$/.test(f)))eval(fs.readFileSync(S+f,'utf8'));
const VOICES=eval(fs.readFileSync(S+'voices.js','utf8')+';VOICES');
const out=[],seen=new Set(),add=(k,t,by)=>{const key=k+t;if(!seen.has(key)){seen.add(key);out.push([k,t,by||''])}};
for(const st of window.STORIES)for(const o of st.stops)for(const s of [o,...(o.eyes||[]).map(e=>({...e,q:e.q}))]){for(const p of pieces(s.t+'. '+s.x))add('n',p);const q=s.q;if(q){add('n',[q.by,q.who].filter(Boolean).join(', ')+'.');add(q.f?'f':'m',q.q,q.by)}}
for(const v of VOICES)add(v.f?'f':'m',v.q,v.by);
fs.writeFileSync(process.argv[3]||'pieces.json',JSON.stringify(out));console.log(out.length,out.reduce((a,p)=>a+p[1].split(/\s+/).length,0));
