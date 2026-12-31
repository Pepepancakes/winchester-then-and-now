# Draws each step of a battle, with its in-between moments, over the 1860s ground: python3 scratch/plot.py k1 [x0 z0 x1 z1]
import json,re,sys,math,numpy as np
import matplotlib;matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.colors import LightSource
X=lambda lng:(lng+78.16)*86291.37
Z=lambda lat:(39.18-lat)*111132
def load(bid):
    L=open('site/battles.js').read().split('\n')
    i=next(k for k,l in enumerate(L) if l.startswith('  %s: {'%bid))
    units=json.loads(re.search(r'units: (\{.*\}),?\s*$',L[i+1]).group(1))
    k=i+2;frm={}
    if L[k].strip().startswith('from:'): frm=json.loads(re.search(r'from: (\{.*\}),\s*$',L[k]).group(1));k+=1
    assert L[k].strip()=='ph: [',L[k]
    ph=[];k+=1
    while L[k].strip()!=']},': ph.append(json.loads(L[k].strip().rstrip(',')));k+=1
    return units,frm,ph
def ends(p):
    a=math.radians(p[2]);dx,dz=math.cos(a)*p[3]/2,-math.sin(a)*p[3]/2;x,z=X(p[1]),Z(p[0]);return (x-dx,z-dz),(x+dx,z+dz)
D=json.load(open('site/era.json'));MAPJ=json.load(open('site/map.json'));near=np.load('data/near.npy')
def base(ax,b):
    x0,z0,x1,z1=b;h,w=near.shape
    gx=lambda x:(x/86291.37-78.16+78.30)/.28*w;gz=lambda z:(39.295-(39.18-z/111132))/.23*h
    c0,c1,r0,r1=int(gx(x0)),int(gx(x1))+1,int(gz(z0)),int(gz(z1))+1;A=near[r0:r1,c0:c1]
    ax.imshow(LightSource(315,45).hillshade(A,vert_exag=4,dx=20,dy=20),cmap='gray',extent=(x0,x1,z1,z0),alpha=.45,vmin=0,vmax=1)
    ax.contour(np.linspace(x0,x1,A.shape[1]),np.linspace(z0,z1,A.shape[0]),A,levels=np.arange(150,330,5),colors='#8a6d3b',linewidths=.3)
    for wd in D['woods']: q=np.array(wd);ax.fill(q[:,0],q[:,1],color='#7da35f',alpha=.35,lw=0)
    for wd in D['orchards']: q=np.array(wd);ax.fill(q[:,0],q[:,1],color='#c9d27a',alpha=.5,lw=0)
    for f in D['fences']: q=np.array(f);ax.plot(q[:,0],q[:,1],color='#6b5a3c',lw=.4,ls=':')
    for k,r in D['roads']: q=np.array(r);ax.plot(q[:,0],q[:,1],color='#ffffff',lw=2.4 if k=='p' else 1.4,solid_capstyle='round');ax.plot(q[:,0],q[:,1],color='#5a3c0e',lw=1.4 if k=='p' else .9)
    for s in D['stone']: q=np.array(s);ax.plot(q[:,0],q[:,1],color='#222',lw=1.6)
    for m in MAPJ:
        if m['k']=='w':
            for l in m['l']:
                if l and isinstance(l[0],list):
                    q=np.array([[X(c[1]),Z(c[0])] for c in l])
                    if (q[:,0]>x0).any() and (q[:,0]<x1).any() and (q[:,1]>z0).any() and (q[:,1]<z1).any(): ax.plot(q[:,0],q[:,1],color='#3b78c4',lw=.8)
    for p in D['ponds']: q=np.array(p);ax.fill(q[:,0],q[:,1],color='#7fa8d8',lw=0)
    for n,k,x,z in D['farms']:
        if x0<x<x1 and z0<z<z1: ax.plot(x,z,'s',color='#444',ms=2.5);ax.text(x+15,z,n,fontsize=5,color='#333')
    for m in D['marks']:
        if x0<m[2]<x1 and z0<m[3]<z1: ax.plot(m[2],m[3],'D',color='#a03',ms=3);ax.text(m[2]+15,m[3]-10,m[1],fontsize=5,color='#a03')
    ax.set_xlim(x0,x1);ax.set_ylim(z1,z0);ax.set_aspect('equal');ax.tick_params(labelsize=5)
    ax.set_xticks(np.arange(math.ceil(x0/500)*500,x1,500));ax.set_yticks(np.arange(math.ceil(z0/500)*500,z1,500));ax.grid(color='#000',alpha=.12,lw=.3)
def bar(ax,id_,m,col,a=1,lab=None,ls='-'):
    (ax0,az0),(ax1,az1)=ends(m['p']);f=m.get('f','line')
    lw={'line':3,'col':1.6,'skirm':1.2,'rout':1.2,'limber':1.6}[f];st={'skirm':':','rout':(0,(1,2))}.get(f,ls)
    ax.plot([ax0,ax1],[az0,az1],color=col,lw=lw,alpha=a,ls=st,solid_capstyle='butt')
    ax.text((ax0+ax1)/2,(az0+az1)/2-18,(lab or id_)+('' if f=='line' else '/'+f)+('?' if m.get('e') else ''),fontsize=5,color=col,alpha=a,ha='center',clip_on=True)
def draw(bid,b,out):
    units,frm,ph=load(bid);now={k:v for k,v in frm.items()}
    for i,s in enumerate(ph):
        fig,ax=plt.subplots(figsize=(11,11*(b[3]-b[1])/(b[2]-b[0])),dpi=140);base(ax,b)
        col=lambda u:'#b02a2a' if units[u][0]=='c' else '#1f3f8f'
        for u,m in now.items():
            if u not in s['m'] and u not in s.get('off',[]): bar(ax,u,m,col(u),.35)
        last=dict(now)
        for j,md in enumerate(s.get('mid',[])):
            for u,m in md['m'].items():
                if u in last: ax.plot([X(last[u]['p'][1]),X(m['p'][1])],[Z(last[u]['p'][0]),Z(m['p'][0])],color=col(u),lw=.5,alpha=.6)
                bar(ax,u,m,col(u),.6,'%s@%s'%(u,md['t']));last[u]=m
        for u,m in s['m'].items():
            pts=([[X(last[u]['p'][1]),Z(last[u]['p'][0])]] if u in last else [])+[[X(q[1]),Z(q[0])] for q in m.get('v',[])]+[[X(m['p'][1]),Z(m['p'][0])]]
            q=np.array(pts);ax.plot(q[:,0],q[:,1],color=col(u),lw=.8,ls='--' if m.get('road') else '-.',alpha=.8)
            bar(ax,u,m,col(u));now[u]=m
        for u in s.get('off',[]): now.pop(u,None)
        ax.set_title('%s step %d: %s  %s  clock %s'%(bid,i,s['t'],s['n'],s.get('clock')),fontsize=8)
        fig.savefig('%s%d.png'%(out,i),bbox_inches='tight');plt.close(fig)
if __name__=='__main__':
    bid=sys.argv[1];b=[float(q) for q in sys.argv[2:6]] if len(sys.argv)>5 else {'k1':[-5900,2300,-1300,6300],'k2':[-5200,2400,-200,6200]}[bid]
    draw(bid,b,sys.argv[6] if len(sys.argv)>6 else 'scratch/%s_'%bid)
