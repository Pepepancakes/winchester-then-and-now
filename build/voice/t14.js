// Recorded readings: a story stop and a quotation play from say/, in order, and stop when asked; a missing file falls back to the computer's voice.
const {chromium}=require('/opt/node-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu','--disable-3d-apis']});
 const p=await b.newPage({viewport:{width:1366,height:768}});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,400)));await p.route(/fonts\.g/,r=>r.abort());
 await p.addInitScript(()=>{window.PLAYED=[];window.ENDED=0;window.SPOKE=[];const A=window.Audio;window.Audio=function(){const a=new A();PLAYED.push(1);a.addEventListener('ended',()=>ENDED++);a.addEventListener('playing',()=>{a.playbackRate=window.RATE||8});window.LAST=a;return a};const S=window.speechSynthesis;S.speak=u=>{SPOKE.push(u.text);setTimeout(()=>u.onstart?.(),5);setTimeout(()=>u.onend?.(),40)}});
 await p.route(/app\.js/,async r=>{const q=await r.fetch();await r.fulfill({response:q,body:(await q.text()).replace("face(); chips(); setDay(day);","window.A={get tour(){return tour}};face(); chips(); setDay(day);")})});
 let miss=null;await p.route(/say\/.*\.mp3/,r=>miss&&r.request().url().includes(miss)?r.abort():r.continue());
 await p.goto('http://127.0.0.1:'+(process.env.PORT||8123)+'/');await p.waitForTimeout(900);
 let fail=0;const ok=(n,v,x)=>{if(!v)fail++;console.log(v?'ok  ':'FAIL',n,x==null?'':JSON.stringify(x))},e=f=>p.evaluate(f),w=t=>p.waitForTimeout(t);
 ok('list of recordings loaded',await e(()=>window.SPOKEN?.size>150),await e(()=>window.SPOKEN?.size));
 await p.click('#stories');await p.click('[data-story="0"]');await w(2500);await p.click('#sread');
 await p.waitForFunction(()=>ENDED>=2,null,{timeout:60000}).catch(()=>{});ok('story pieces play one after another',await e(()=>ENDED>=2&&PLAYED.length>=3&&!SPOKE.length),await e(()=>[PLAYED.length,ENDED,SPOKE.length]));
 await p.waitForFunction(()=>!A.tour.reading,null,{timeout:90000}).catch(()=>{});ok('the stop is read to its end from recordings',await e(()=>!A.tour.reading&&!SPOKE.length&&ENDED===PLAYED.length),await e(()=>[PLAYED.length,ENDED,SPOKE.length]));
 await p.click('#snext');await w(1500);await p.click('#sread');await w(1500);await p.click('#sread');await w(300);ok('stop reading pauses the recording',await e(()=>LAST.paused&&!A.tour.reading));
 await p.click('#snext');await w(1500);miss=await e(()=>{window.N0=PLAYED.length;return null})||'';await p.unroute(/say\/.*\.mp3/);await p.route(/say\/.*\.mp3/,r=>r.abort());await e(()=>SPOKE.length=0);await p.click('#sread');await w(3000);
 ok('a missing recording falls back to the computer voice',await e(()=>SPOKE.length>2),await e(()=>SPOKE.length));
 // at real speed: a long stop must still be reading well past the no-voice limit
 await p.unroute(/say\/.*\.mp3/);await p.click('[data-x=leave]');await w(800);await e(()=>{window.RATE=1;SPOKE.length=0});await p.click('#stories');await p.click('[data-story="1"]');await w(2500);await p.click('#sread');await w(26000);ok('real speed: still reading after 26 s, from recordings',await e(()=>!!A.tour.reading&&!document.getElementById('sread').disabled&&!SPOKE.length),await e(()=>[!!A.tour.reading,document.getElementById('sread').disabled,SPOKE.length,ENDED]));
 await b.close();console.log(fail?fail+' failed':'all fine');process.exit(fail?1:0)})().catch(e=>{console.log('ERR',e);process.exit(1)})
