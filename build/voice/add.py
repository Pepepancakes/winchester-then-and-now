# Records only the texts that have no recording yet and adds them as new packs, leaving every pack that is already out as it is.
# node extract.js <site folder>/ pieces.json ; python3 add.py <site folder> <folder with the Kokoro model> pieces.json <folder for the clips>
import sys,os,re,json,hashlib,subprocess
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import gen, soundfile as sf
from concurrent.futures import ProcessPoolExecutor
S,MODEL,PIECES,OUT=sys.argv[1:5]; os.makedirs(OUT,exist_ok=True)
js=open(S+'/spoken.js').read(); have=dict(json.loads(re.search(r'new Map\((\[.*?\])\);',js,re.S).group(1))); packs=json.loads(re.search(r'SPOKEN\.packs = (\[.*?\]);',js,re.S).group(1))
todo=[]
for k,t,by in json.load(open(PIECES)):
    key=gen.fnv(k+t)
    if key not in have and key not in [x[0] for x in todo]: todo.append((key,k,t,by))
def work(part):
    import onnxruntime as ort; from kokoro_onnx import Kokoro
    tts=Kokoro(MODEL+'/kokoro-v1.0.onnx',MODEL+'/voices-v1.0.bin')
    for key,k,t,by in part:
        f=f'{OUT}/{key}.mp3'
        if os.path.exists(f): continue
        a,sr=tts.create(gen.norm(t),voice=gen.sid(k,by),speed=0.95 if k=='n' else 0.9,lang='en-us'); w=f'{OUT}/{key}.wav'; sf.write(w,a,sr)
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i',w,'-af','loudnorm=I=-18:TP=-2,apad=pad_dur=0.25','-ac','1','-ar','24000','-b:a','48k',f+'.tmp.mp3'],check=True); os.rename(f+'.tmp.mp3',f); os.remove(w)
if __name__=='__main__':
    print(len(todo),'to record')
    if '--list' in sys.argv: print('\n'.join(f'{k} {gen.sid(k,by)}: {gen.norm(t)}' for _,k,t,by in todo)); sys.exit()
    with ProcessPoolExecutor(2) as ex: list(ex.map(work,[todo[i::2] for i in range(2)]))
    buf=b''; new=[]
    def flush():
        global buf
        if buf: n='k'+hashlib.md5(buf).hexdigest()[:8]; open(f'{S}/say/{n}.mp3','wb').write(buf); packs.append(n); new.append(n); buf=b''
    for key,*_ in todo:
        d=open(f'{OUT}/{key}.mp3','rb').read()
        if len(buf)+len(d)>600000: flush()
        have[key]=[len(packs),len(buf),len(d)]; buf+=d
    flush(); i=js.index('window.SPOKEN')
    open(S+'/spoken.js','w').write(js[:i]+'window.SPOKEN = new Map('+json.dumps([[k,v] for k,v in have.items()],separators=(',',':'))+');\nwindow.SPOKEN.packs = '+json.dumps(packs)+'; // named by their content, so an old copy in a browser can never be cut at new offsets\n'); print('new packs',new)
