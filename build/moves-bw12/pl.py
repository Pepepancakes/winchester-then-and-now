# plot battle steps over terrain and the roads of the day: pl.py battle step lat0 lng0 lat1 lng1 out [ids]
import sys,json,re,math,numpy as np
import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
R='/root/swarm/bw12/'
K=86291.37;KZ=111132
ll=lambda x,z:(x/K-78.16,39.18-z/KZ)
D=json.load(open(R+'site/era.json'))
near=np.load(R+'data/near.npy');H,W=near.shape
def battles():
    import subprocess
    return json.loads(subprocess.check_output(['node','-e',"const fs=require('fs');const s=fs.readFileSync('"+R+"site/battles.js','utf8');console.log(JSON.stringify(new Function(s+';return BATTLES')()))"]))
NAMED=['Cedar Creek Grade','Round Hill','Northwestern','Apple Pie','North Frederick','Indian Hollow','Poorhouse','Merrimans','Jordan Springs','Charles Town','Milburn','Martinsburg Pike','Berryville','Valley Pike','Valley Avenue','Front Royal','Millwood','Middle Road','Amherst','Fairmont','Redbud','Red Bud','Woods Mill','Stephenson','Hopewell','Papermill','Senseny','Echo','Fox Drive','Hayfield','Singhass','Jones Road','Lenoir','McCanns','Welltown','Glaize','Payne','Babbs','Caldwell','Stonewall','Purcell','Braddock','Loudoun','Cameron','Tevis','Ramseur','Miller','Jubal','Breckinridge','Old Forge','Shawnee','Burnt Church','Morgan Mill','Jordan','Lick Run']
def base(la0,ln0,la1,ln1,size=13,farms=True):
    fig,ax=plt.subplots(figsize=(size,size*(la1-la0)*KZ/((ln1-ln0)*K)));
    x0=int((ln0+78.30)/.28*W);x1=int((ln1+78.30)/.28*W);y0=int((39.295-la1)/.23*H);y1=int((39.295-la0)/.23*H)
    from scipy.ndimage import gaussian_filter
    sub=gaussian_filter(near,1.2)[y0:y1+1,x0:x1+1];gy,gx=np.gradient(sub);hs=np.clip(.6+(gx-gy)*.12,0,1)
    ext=[x0/W*.28-78.30,(x1+1)/W*.28-78.30,39.295-(y1+1)/H*.23,39.295-y0/H*.23]
    ax.imshow(hs,extent=ext,cmap='gray',vmin=0,vmax=1.2,aspect='auto',alpha=.9)
    ax.contour(np.linspace(ext[0],ext[1],sub.shape[1]),np.linspace(ext[3],ext[2],sub.shape[0]),sub,levels=np.arange(100,500,5),colors='#864',linewidths=.3)
    def line(p,**k):
        p=np.array(p)[:,:2];lo,la=ll(p[:,0],p[:,1]);ax.plot(lo,la,**k)
    for w in D['woods']: p=np.array(w+[w[0]]);lo,la=ll(p[:,0],p[:,1]);ax.fill(lo,la,color='#2a6',alpha=.18,lw=0)
    for k,r in D['roads']: line(r,color='#a40' if k=='p' else '#b73',lw=1.6 if k=='p' else .9)
    for s in D['streets']: line(s,color='#b73',lw=.5)
    line(D['rail'],color='k',lw=1,ls=(0,(4,2)))
    for c in D['creek']: line(c,color='#26c',lw=1)
    for s in D['stone']: line(s,color='#555',lw=1.5)
    for t in D['trench']: line(t,color='#000',lw=1)
    for n,f in D['forts'].items(): line(list(f)+[f[0]],color='#000',lw=1.5)
    M=json.load(open(R+'site/map.json'));seen=set()
    for r in M:
        if r['k']=='w':
            for l in r['l']:
                if l: q=np.array(l);ax.plot(q[:,1],q[:,0],color='#26c',lw=.9)
            continue
        if r['k'] not in 'rpmst' or not r.get('n'): continue
        big=any(w in r['n'] for w in NAMED)
        for l in r['l']:
            if not l: continue
            q=np.array(l)
            if q[:,0].max()<la0 or q[:,0].min()>la1 or q[:,1].max()<ln0 or q[:,1].min()>ln1: continue
            ax.plot(q[:,1],q[:,0],color='#707' if big else '#999',lw=.9 if big else .25,alpha=.7)
            if big:
                i=len(q)//2
                key=(r['n'],round(q[i,0],2),round(q[i,1],2))
                if key not in seen and la0<q[i,0]<la1 and ln0<q[i,1]<ln1: seen.add(key);ax.text(q[i,1],q[i,0],r['n'],fontsize=5,color='#707',clip_on=True)
    if farms:
        for f in D['farms']:
            lo,la=ll(f[2],f[3])
            if ln0<lo<ln1 and la0<la<la1 and f[1]=='h': ax.plot(lo,la,'s',ms=2,color='#333');ax.text(lo,la,f[0],fontsize=5,color='#333')
    ax.set_xlim(ln0,ln1);ax.set_ylim(la0,la1);ax.grid(alpha=.3);ax.tick_params(labelsize=6)
    return fig,ax
def seg(p):
    la,ln,a,L=p;a=math.radians(a);dx=math.cos(a)*L/2;dz=math.sin(a)*L/2
    return [ln-dx/K,ln+dx/K],[la-dz/KZ,la+dz/KZ]
FS={'col':':','skirm':(0,(1,2)),'rout':(0,(3,1,1,1)),'limber':':'}
def unit(ax,B,i,mv,alpha=1,tag='',lw=3):
    u=B['units'][i];c='#c22' if u[0]=='c' else '#12c';x,y=seg(mv['p'])
    ax.plot(x,y,color=c,lw=(lw-1 if len(u)>2 and u[2]==2 else lw),alpha=alpha,ls=FS.get(mv.get('f'),'-'),solid_capstyle='butt')
    ax.text(mv['p'][1],mv['p'][0],i+tag,fontsize=6,clip_on=True,color=c,alpha=max(alpha,.6),ha='center',va='bottom')
def state(B,step):
    pos={k:v for k,v in B.get('from',{}).items()}
    for s in B['ph'][:step]:
        pos.update(s['m'])
        for o in s.get('off',[]): pos.pop(o,None)
    return pos
def draw(bid,step,bb,out,only=None,size=13):
    B=battles()[bid];fig,ax=base(*bb,size=size);pos=state(B,step);S=B['ph'][step]
    for i,mv in pos.items():
        if i not in S['m'] and (not only or i in only): unit(ax,B,i,mv,alpha=.45)
    for i,mv in S['m'].items():
        if only and i not in only: continue
        pts=[]
        if i in pos: pts.append(pos[i]['p'][:2]);unit(ax,B,i,pos[i],alpha=.3,tag='<')
        for n,md in enumerate(S.get('mid',[])):
            if i in md['m']:
                m=md['m'][i];pts+=m.get('v',[])+[m['p'][:2]];unit(ax,B,i,m,alpha=.6,tag=str(n+1)+('e' if m.get('e') else ''),lw=2)
        pts+=mv.get('v',[])+[mv['p'][:2]];unit(ax,B,i,mv)
        p=np.array(pts);ax.plot(p[:,1],p[:,0],color='#c22' if B['units'][i][0]=='c' else '#12c',lw=.6,ls='--')
    ax.set_title('%s step %d: %s %s | mids: %s'%(bid,step,S['t'],S['n'],'; '.join('%d %s'%(n+1,m.get('t','')) for n,m in enumerate(S.get('mid',[])))),fontsize=8)
    fig.savefig(out,dpi=110,bbox_inches='tight');plt.close(fig)
if __name__=='__main__':
    a=sys.argv;draw(a[1],int(a[2]),[float(v) for v in a[3:7]],a[7],only=a[8].split(',') if len(a)>8 else None)
