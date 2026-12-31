import json,re,subprocess,sherpa_onnx,soundfile as sf,difflib,sys
d='sherpa-onnx-whisper-base.en/base.en-'
r=sherpa_onnx.OfflineRecognizer.from_whisper(encoder=d+'encoder.int8.onnx',decoder=d+'decoder.int8.onnx',tokens=d+'tokens.txt',num_threads=4)
W=lambda s:re.findall(r"[a-z0-9']+",s.lower().replace('’',"'"))
bad=[]
for key,k,by,text in json.load(open('log.json')):
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'/root/swarm/main/site/say/{key}.mp3','-ar','16000','/tmp/a.wav'],check=True)
    a,sr=sf.read('/tmp/a.wav',dtype='float32'); out=''
    for i in range(0,len(a),sr*25):
        s=r.create_stream(); s.accept_waveform(sr,a[i:i+sr*25]); r.decode_stream(s); out+=' '+s.result.text
    x,y=W(text),W(out); m=difflib.SequenceMatcher(None,x,y).ratio()
    if m<0.85: bad.append([round(m,2),key,text,out.strip()])
json.dump(sorted(bad),open('bad.json','w'),ensure_ascii=False,indent=1); print(len(bad))
for b in sorted(bad)[:25]: print(b[0],'|',b[2][:160],'\n   >',b[3][:160])
