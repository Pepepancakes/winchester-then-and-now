import hashlib
import json,re,os,sys,subprocess,zlib,soundfile as sf
from num2words import num2words as _n
def n2w(*a,**k): return _n(*a,**k).replace(',','')
from kokoro_onnx import Kokoro
def make(): return Kokoro('/root/tts/kokoro-v1.0.onnx','/root/tts/voices-v1.0.bin')
OUT='/root/tts/say'; os.makedirs(OUT,exist_ok=True)
def fnv(s):
    h=0x811c9dc5
    for ch in s.encode('utf-16-le').hex(' ',2).split():
        h^=int(ch[2:]+ch[:2],16); h=(h*0x01000193)&0xffffffff
    return '%08x'%h
MON='January February March April May June July August September October November December'.split()
AB={'Genl':'General','Gen':'General','Col':'Colonel','Lt':'Lieutenant','Capt':'Captain','Sgt':'Sergeant','Maj':'Major','Mrs':'Missus','Mr':'Mister','Dr':'Doctor','St':'Saint'}
def year(m):
    y=int(m.group()); a,b=divmod(y,100)
    return n2w(a)+' '+('hundred' if b==0 else ('oh '+n2w(b) if b<10 else n2w(b)))
def norm(t):
    t=re.sub(r'^…','',t).replace('…','. ').replace('—',', ').replace('[','').replace(']','')
    t=re.sub(r'\b(%s)\. '%'|'.join(AB),lambda m:AB[m.group(1)]+' ',t)
    t=re.sub(r'\bVa\.(?= [a-z])','Virginia',t); t=re.sub(r'\bVa\.','Virginia.',t)
    t=re.sub(r'\b([A-Z])\. (?=[A-Z])',r'\1 ',t)                         # initials
    t=re.sub(r'\b(\d{1,2}):(\d\d)\b',lambda m:n2w(int(m.group(1)))+' '+n2w(int(m.group(2))),t)
    t=re.sub(r'\b([ap])\.m\.',lambda m:m.group(1).upper()+' M',t)
    t=re.sub(r'\b(%s) (\d{1,2})\b'%'|'.join(MON),lambda m:m.group(1)+' '+n2w(int(m.group(2)),to='ordinal'),t)
    t=re.sub(r'\b(\d+)(st|nd|rd|th)\b',lambda m:n2w(int(m.group(1)),to='ordinal'),t)
    t=re.sub(r'\b1[789]\d\d\b',year,t)
    t=re.sub(r'\b\d{1,3}(,\d{3})+\b',lambda m:n2w(int(m.group().replace(',',''))),t)
    t=re.sub(r'\b\d+\b',lambda m:n2w(int(m.group())),t)
    return re.sub(r'\s+',' ',t).replace(' .','.').strip()
MEN='am_fenrir am_puck am_echo am_onyx am_eric am_liam'.split(); WOMEN='af_heart af_bella af_sarah af_kore'.split()
def sid(k,by): return 'am_michael' if k=='n' else (WOMEN if k=='f' else MEN)[zlib.crc32(by.encode())%(4 if k=='f' else 6)]
if __name__=='__main__':
    P=json.load(open('/root/tts/pieces.json')); tts=None; keys=[]; log=[]
    for k,t,by in P:
        key=fnv(k+t); keys.append(key); f=f'{OUT}/{key}.mp3'; log.append([key,k,by,norm(t)])
        if os.path.exists(f): continue
        tts=tts or make(); a,sr=tts.create(norm(t),voice=sid(k,by),speed=0.95 if k=='n' else 0.9,lang='en-us')
        sf.write('/tmp/p.wav',a,sr)
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/p.wav','-af','loudnorm=I=-18:TP=-2,apad=pad_dur=0.25','-ac','1','-ar','24000','-b:a','48k',f],check=True)
    for f in os.listdir(OUT):
        if f[:-4] not in keys: os.remove(f'{OUT}/{f}')
    # packed: the host allows 512 files, so recordings travel in a few dozen packs and the page cuts each one out by offset
    PK='/root/swarm/main/site/say'; os.makedirs(PK,exist_ok=True)
    for f in os.listdir(PK): os.remove(f'{PK}/{f}')
    idx={}; n=0; buf=b''
    names=[]
    def flush():
        global n,buf
        if buf:
            nm='k'+hashlib.md5(buf).hexdigest()[:8]; names.append(nm); open(f'{PK}/{nm}.mp3','wb').write(buf); n+=1; buf=b''
    for key in keys:
        if key in idx: continue
        d=open(f'{OUT}/{key}.mp3','rb').read()
        if len(buf)+len(d)>600000: flush()
        idx[key]=[n,len(buf),len(d)]; buf+=d
    flush()
    open('/root/swarm/main/site/spoken.js','w').write('// Recorded readings, made by gen.py with the Kokoro voice model. Each text maps to [pack, offset, length] in say/pNN.mp3.\nwindow.SPOKEN = new Map('+json.dumps([[k,v] for k,v in idx.items()],separators=(',',':'))+');\nwindow.SPOKEN.packs = '+json.dumps(names)+'; // named by their content, so an old copy in a browser can never be cut at new offsets\n')
    print('packs',n)
    json.dump(log,open('/root/tts/log.json','w'),ensure_ascii=False,indent=0); print(len(keys),len(set(keys)))
