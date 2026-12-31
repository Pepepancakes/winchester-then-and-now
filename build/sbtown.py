# 1885 traces -> rectangles in map metres. Output data/sb.json: [x,z,yaw,w,d,stories,class(1 frame,2 brick,3 stone,4 shop),sheet,px,py,stable]
import json,math,numpy as np,cv2
from sbgeo import solve
Z=np.load('sbw/dig.npz');I=Z['I'];lab=np.load('sbw/lab.npy')
val={**{c:2 for c in (2,7,8,14,15,37,38)},**{c:1 for c in (1,9,16,33,34)},20:3}
dig={}
for (k,i,x,y,w,h,d),l in zip(I,lab):
    if l in val and d<=62 and h>=24: dig.setdefault((int(k),int(i)),[]).append((int(d),val[l],int(x),int(y),int(w),int(h)))
SKIP={2:[(0,1500,1290,1530),(0,0,20,1530),(1243,0,1290,1530)],3:[(0,0,1290,374),(0,0,68,1530),(1160,0,1290,1530),(0,1440,130,1530),(850,570,1010,690)],4:[(0,0,20,1530),(945,195,1110,280),(1175,0,1290,20)],5:[(0,0,20,1530),(1015,255,1178,345),(1225,0,1290,1530),(500,560,600,840),(0,1500,1290,1530)],6:[(0,0,96,1530),(1098,60,1262,150),(210,260,340,500),(0,1512,1290,1530)]}
def rects(poly,unit):
    """largest-rectangle peeling in the building's own axes"""
    (cx,cy),(w,h),an=cv2.minAreaRect(poly.astype(np.float32));an=(an+45)%90-45;an=an if abs(an)>5 and len(poly)>3 else 0;cx,cy=poly.mean(0);t=math.radians(an);R=np.array([[math.cos(t),math.sin(t)],[-math.sin(t),math.cos(t)]]);q=(poly-[cx,cy])@R.T;o=q.min(0);s=unit
    m=np.zeros((int(np.ptp(q[:,1])/s)+2,int(np.ptp(q[:,0])/s)+2),np.uint8);cv2.fillPoly(m,[((q-o)/s).round().astype(np.int32)],1);m=m[:-1,:-1] if m.shape[0]>3 and m.shape[1]>3 else m;tot=m.sum();res=[]
    while len(res)<7:
        H=np.zeros(m.shape[1],int);best=(0,)
        for r in range(m.shape[0]):
            H=np.where(m[r]>0,H+1,0);st=[]
            for c in range(len(H)+1):
                v=H[c] if c<len(H) else 0;b=c
                while st and st[-1][1]>=v:
                    b,g=st.pop()
                    if g*(c-b)>best[0]: best=(g*(c-b),b,r-g+1,c,r+1)
                st.append((b,v))
        if best[0]<max(.045*tot,14): break
        _,x0,y0,x1,y1=best;m[y0:y1,x0:x1]=0;c=np.array([(x0+x1)/2,(y0+y1)/2])*s+o
        res.append((c@R+[cx,cy],(x1-x0)*s,(y1-y0)*s,t))
    return res
out=[];stat={}
for k in (2,3,4,5,6):
    g=json.load(open(f'sbw/g{k}.json'));M=solve(k);sc=math.sqrt(abs(np.linalg.det(M[:2])));keep=[]
    for i,o in enumerate(g):
        p=np.array(o['p']);c=p.mean(0)/5;s=np.ptp(p,0)
        if any(a<=c[0]<=u and b<=c[1]<=v for a,b,u,v in SKIP[k]) or max(s)>1100: continue
        if o['box'][2]*o['box'][3]*o['r']*sc*sc<7: continue
        sd=sorted(o['sd']);narrow=min(o['box'][2:4])*sc
        tri=len(p)==3 or (o['r']<.62 and len(p)<=4)
        porch=not tri and sd[1]<.72 and narrow<4.6 and o['c']==1
        if o['c']==3 and (len(cv2.approxPolyDP(p,20,True))>8 or (min(s)<75 and .8<s[0]/s[1]<1.25 and len(p)>5)): continue   # creek and hydrants
        keep.append(dict(i=i,p=p,c=o['c'],tri=tri,porch=porch))
    # crossed boxes are stables: join their triangles
    done=set();shapes=[]
    for a in keep:
        if a['porch'] or id(a) in done: continue
        if a['tri']:
            grp=[a];done.add(id(a));
            for b in keep:
                if id(b) in done or not b['tri'] or b['c']!=a['c']: continue
                x0,y0=np.vstack([v['p'] for v in grp]).min(0)-8;x1,y1=np.vstack([v['p'] for v in grp]).max(0)+8
                if (b['p'][:,0].max()>x0) and (b['p'][:,0].min()<x1) and (b['p'][:,1].max()>y0) and (b['p'][:,1].min()<y1): grp.append(b);done.add(id(b))
            pts=np.vstack([v['p'] for v in grp]);shapes.append(((lambda a,b:np.array([a,[b[0],a[1]],b,[a[0],b[1]]],float))(pts.min(0),pts.max(0)),a['c'],[v['i'] for v in grp],1))
        else: shapes.append((a['p'].astype(float),a['c'],[a['i']],0))
    for p,c,ids,stable in shapes:
        ds=[q for i in ids for q in dig.get((k,i),[])];area=cv2.contourArea(p.astype(np.float32))*sc*sc
        def read(inside):
            n=0
            if inside:
                d,n,x,y,w,h=inside[0]
                if n==1 and any(q[1]==2 and q[0]<d+12 for q in inside): n=2
                if n==1 and any(q[1]==2 and q[4]<18 and 0<q[2]-x<40 for q in inside): n=1.5
            return n
        whole=read(sorted(ds));stat[whole]=stat.get(whole,0)+1
        for ctr,w,h,t in rects(p,2.5):
            R=np.array([[math.cos(t),math.sin(t)],[-math.sin(t),math.cos(t)]]);mine=[]
            for q in ds:
                u=abs(R@(np.array([q[2]+q[4]/2,q[3]+q[5]/2])-ctr));du,dv=w/2-u[0],h/2-u[1]
                if du>-4 and dv>-4: mine.append((round(math.hypot(du,dv)),*q[1:]))
            own=read(sorted(q for q in mine if q[0]<70));n=own or whole;ra=w*h*sc*sc
            st=n or (2 if c in(2,3) and area>45 and min(w,h)*sc>4 else 1)
            if st<2 and c==2 and ra>60 and not stable and not n==1.5: st=2
            e=np.array([math.cos(t),math.sin(t)])@M[:2];q=np.r_[ctr,1]@M
            out.append([round(q[0],1),round(q[1],1),round(math.degrees(math.atan2(e[1],e[0])),1),round(w*sc,1),round(h*sc,1),st,c,k,round(ctr[0]/5),round(ctr[1]/5),stable,0 if n else 1])
out=[o for o in out if min(o[3],o[4])>=1.8]
# neighbouring sheets repeat a few buildings along their edges
fin=[]
for o in sorted(out,key=lambda o:-o[3]*o[4]):
    if any(f[7]!=o[7] and math.hypot(f[0]-o[0],f[1]-o[1])<max(4,min(f[3],f[4])*.6) for f in fin): continue
    fin.append(o)
json.dump(fin,open('data/sb.json','w'));print(len(out),len(fin),'stories read',stat)
from collections import Counter;print(Counter(o[6] for o in fin),Counter(o[5] for o in fin))
