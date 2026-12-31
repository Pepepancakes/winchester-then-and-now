# Builds site/era.json (woods, farms, fences, roads, forts, town), site/fields.png and site/hills1860.png
import re,json,math,csv,numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as N
from era import *
import warp
fo,fw,inv=warp.fo,warp.fw,warp.inv
K=111320*math.cos(math.radians(39.18));KZ=111132
def geo(f,pts):
    o=f(np.array(pts,float));return np.c_[(o[:,0]+78.16)*K,(39.18-inv(o[:,1]))*KZ]   # x east, z south, metres
P=lambda s:[tuple(100*float(v) for v in q.split(',')) for q in s.split()]
S=lambda s:geo(fo,P(s))
R=lambda a:[[round(float(x)),round(float(z))] for x,z in a]
R1=lambda a:[[round(float(x),1),round(float(z),1)] for x,z in a]
rng=np.random.default_rng(1864)
woods=[S(l) for l in WOODS.split('\n')];opn=[S(l) for l in OPEN.split('\n')]
orch=[]
for q in ORCH.split():
    a=[float(v)*100 for v in q.split(',')];orch.append(geo(fo,[(a[0],a[1]),(a[2],a[1]),(a[2],a[3]),(a[0],a[3])]))
houses=[]
for t in H.replace('\n',';').split(';'):
    n,q=t.rsplit(' ',1);k='h'
    for c,v in (('*','b'),('+','c'),('=','l')):
        if n.endswith(c): n=n[:-1];k=v
    houses.append([('' if n=='-' else n),k,*S(q)[0]])
roads=[(l[0],S(l[2:])) for l in ROADS.split('\n')];rail=S(RAIL)
fences=[S(l) for l in FENCE.replace('\n',';').split(';')]
trench=[S(l) for l in TRENCH.split('\n')]
forts={k:S(v) for k,v in FORTS.items()}
WF=[(918,632),(936,612),(950,592),(962,598),(950,628),(938,642),(952,648),(952,668),(932,676),(920,656)]
forts['west']=geo(fw,WF)
c=forts['west'].mean(0);print('west fort size',np.ptp(forts['west'],0))
trench.append(geo(fw,[(1120,1245),(1098,1282),(1085,1290)]) if 0 else geo(fw,[(1030,1160),(1042,1172),(1038,1188),(1025,1200),(1008,1215),(998,1240),(985,1262),(975,1280)]))
# ---- the town: buildings along the old streets ----
rows=json.load(open('site/map.json'));T={}
xz=lambda l:np.array([((q[1]+78.16)*K,(39.18-q[0])*KZ) for q in l])
MALL=np.array([(-551.4,-231.2),(-412.5,-707.9)])   # Loudoun Street through the middle of town is a walking mall today, so the street data leaves it out
def street(n): return [xz(l) for r in rows if r.get('n')==n for l in r['l']]+([MALL] if n=='North Loudoun Street' else [])
spec={}
for d in ('North ','South '):
    for s,w in (('Loudoun',1),('Braddock',.7),('Cameron',.75),('Kent',.55),('Washington',.35),('Stewart',.2)): spec[d+s+' Street']=w
for d in ('West ','East '):
    for s,w in (('Piccadilly',.8),('Boscawen',.8),('Cork',.7),('Cecil',.45),('Clifford',.5),('Monmouth',.35),('Leicester',.35),('Germain',.25),('Gerrard',.2)): spec[d+s+' Street']=w
    spec[d+'Fairfax Lane']=.4
spec.update({'East Lane':.4,'Amherst Street':.45,'Fairmont Avenue':.2,'National Avenue':.25})
b=lambda la,lo:((lo+78.16)*K,(39.18-la)*KZ)
TOWN=np.array([b(39.1905,-78.1665),b(39.1935,-78.1595),b(39.1865,-78.1560),b(39.1800,-78.1605),b(39.1745,-78.1640),b(39.1740,-78.1715),b(39.1785,-78.1745),b(39.1845,-78.1755),b(39.1885,-78.1735)])
def inside(p,poly):
    x,z=p;r=False;j=len(poly)-1
    for i in range(len(poly)):
        if (poly[i][1]>z)!=(poly[j][1]>z) and x<(poly[j][0]-poly[i][0])*(z-poly[i][1])/(poly[j][1]-poly[i][1])+poly[i][0]: r=not r
        j=i
    return r
core=np.array(b(39.1843,-78.1655));lines=[(n,l,w) for n,w in spec.items() for l in street(n)];missing=[n for n in spec if not street(n)];print('no street',missing)
streets=[]
for n,l,w in lines:
    run=[]
    for i in range(len(l)-1):
        m=max(1,int(np.hypot(*(l[i+1]-l[i]))//20))
        for t in range(m+(i==len(l)-2)):
            p=l[i]+(l[i+1]-l[i])*min(1,t/m)
            if inside(p,TOWN): run.append(p)
            elif len(run)>1: streets.append(run);run=[]
            else: run=[]
    if len(run)>1: streets.append(run)
# landmarks at their real addresses
ad={}
def corner(a,c2):
    A=np.vstack([np.vstack([l[i]+(l[i+1]-l[i])*t for t in np.linspace(0,1,30)[:,None]]) for l in street(a) for i in range(len(l)-1)]);Bq=np.vstack([np.vstack([l[i]+(l[i+1]-l[i])*t for t in np.linspace(0,1,30)[:,None]]) for l in street(c2) for i in range(len(l)-1)])
    D=np.hypot(A[:,None,0]-Bq[None,:,0],A[:,None,1]-Bq[None,:,1]);i,j=np.unravel_index(D.argmin(),D.shape);return (A[i]+Bq[j])/2,float(D.min())
for a,c2 in (('North Washington Street','West Boscawen Street'),('South Cameron Street','East Cork Street'),('South Loudoun Street','West Cork Street'),('North Loudoun Street','West Piccadilly Street'),('North Cameron Street','East Piccadilly Street')): print(a,c2,corner(a,c2))
json.dump(dict(streets=[R(s) for s in streets]),open('data/town.json','w'))
def nmin(p,q): return min(np.hypot(p[0]-a[0],p[1]-a[1]) for a in q)
town=[];used=[];MARK=[]
ADR={r[0]:{a.split(':')[0]:b(39+int(a.split(':')[1])/1e5,-78-int(a.split(':')[2])/1e5) for a in r[2].split(' ')} for r in csv.reader(open('site/addresses.csv')) if r[0]!='street'}
def mark(kind,name,p,yaw,w,d,st,tint,note): MARK.append([kind,name,round(float(p[0]),1),round(float(p[1]),1),yaw,w,d,st,tint,note])
NS,EW=-74,16
hn=lambda st,n:ADR[st].get(n) or min(ADR[st].items(),key=lambda q:abs(int(re.match(r'\d+',q[0])[0])-int(n)))[1]
bw=corner('North Washington Street','West Boscawen Street')[0];cc=corner('South Cameron Street','East Cork Street')[0]
mark('court','Frederick County Courthouse',hn('North Loudoun Street','20'),NS,16,24,2,0,'Finished in 1840. Both armies used it as a hospital and a prison, and prisoners were held in the open yard in front.')
import sbmerge as SBM
at85=lambda k,x,y:SBM.px(k,[(x,y)])[0]   # a spot on a sheet of the 1885 insurance map
mark('hotel','Taylor Hotel',at85(4,697,114),NS,20.8,16,3,0,'A headquarters for several commanders and later a hospital.')
mark('church','Christ Episcopal Church',at85(4,1103,1037),NS+90,32,15.5,2,0,'Built in 1828.')
mark('steeple','Loudoun Street Presbyterian',at85(6,170,654),EW,26,14,2,0,'Built in 1841.')
mark('steeple','Lutheran Church',at85(4,1113,359),NS,25,12,2,0,'Built in 1841.')
mark('steeple','Market Street Methodist',at85(6,470,864),EW,25,16.5,2,0,'Built about 1853 to 1855.')
mark('church','Methodist church on Cork Street',at85(6,861,1004),NS,16.6,11,1,0,'Built in 1850.')
mark('house','Jackson’s headquarters',hn('North Braddock Street','415'),NS,14,10,2,1,'Jackson lived here in the winter of 1861 to 1862.')
mark('church','Old Stone Church',b(39.1853,-78.1599),EW,18,13,2,2,'Built in 1788. Federal troops stabled horses in it during the war.')
mark('house','Logan House',at85(4,252,690),NS,15.4,13,3,0,'Banks, Milroy and Sheridan each used this house as headquarters.')
mark('ruin','Ruined Lutheran church',b(39+10.998/60,-78-9.641/60),NS,16,2,2,2,'Burned in 1854. Only a stone wall was left, and it still stands.')
def near_street(x,z,lim=1e9):
    best=(1e9,0,0)
    for st in streets:
        for (a,b_),(c,d) in zip(st[:-1],st[1:]):
            u,v=c-a,d-b_;t=min(1,max(0,((x-a)*u+(z-b_)*v)/(u*u+v*v or 1)));q=(math.hypot(a+u*t-x,b_+v*t-z),a+u*t,b_+v*t)
            if q[0]<best[0]:best=q
    return best
for m in MARK:
    if m[0]=='ruin' or m[1] in('Taylor Hotel','Christ Episcopal Church','Loudoun Street Presbyterian','Lutheran Church','Market Street Methodist','Methodist church on Cork Street','Logan House'):continue   # placed from the 1885 map
    half={'court':16,'hotel':11,'house':m[6]/2}.get(m[0],m[5]/2+2)
    for _ in range(3):
        d,a,b_=near_street(m[2],m[3])
        if d>=half+6.5:break
        k=(half+6.6)/max(d,.1);m[2]=round(a+(m[2]-a)*k,1);m[3]=round(b_+(m[3]-b_)*k,1)
    print(m[1],m[2:4],round(near_street(m[2],m[3])[0],1))
for m in MARK: used.append((m[2],m[3],max(m[5],m[6])/2+1))
allpts=np.vstack([np.vstack([np.array(s[i])+(np.array(s[i+1])-np.array(s[i]))*t for t in (0,.25,.5,.75)]) for s in streets for i in range(len(s)-1)])
order=sorted(zip(lines,range(len(lines))),key=lambda q:-q[0][2])
for (n,l,w),_ in order:
    for i in range(len(l)-1):
        d=l[i+1]-l[i];L=np.hypot(*d)
        if L<8: continue
        d/=L;nr=np.array([-d[1],d[0]]);s=rng.uniform(2,8)
        while s<L-4:
            p=l[i]+d*s;dist=np.hypot(*(p-core));dens=w*max(.25,1.25-dist/900);fr=rng.uniform(7.5,13)
            for sd in (-1,1):
                if not inside(p,TOWN) or rng.random()>dens*1.05: continue
                dp=rng.uniform(8,12);q=p+nr*sd*(7.5+dp/2+(rng.uniform(1,6) if dens<.6 else 0))
                if any(abs(q[0]-u[0])<r and abs(q[1]-u[1])<r for u in used for r in [u[2]]): continue
                if np.hypot(allpts[:,0]-q[0],allpts[:,1]-q[1]).min()<dp/2+4.5: continue
                st=2 if rng.random()<.8 else (3 if dens>.8 else 1);used.append((q[0],q[1],7.2))
                brick=rng.random()<.35+.45*min(1,dens);town.append([round(q[0],1),round(q[1],1),round(math.degrees(math.atan2(d[1],d[0]))),round(fr,1),round(dp,1),st,0 if brick else 1 if rng.random()<.75 else 2])
            s+=fr+rng.uniform(.3,2 if dens>.8 else 9)
# the courthouse block, from James E. Taylor's 1864 sketch: looking east down Court House Lane (today's Rouss Avenue) from Loudoun Street.
# local coordinates in metres from the courthouse's address point: f toward Loudoun Street, s north
cm=next(m for m in MARK if m[0]=='court');md=(MALL[1]-MALL[0])/np.hypot(*(MALL[1]-MALL[0]));c0=(cm[2]+5.2,cm[3]-6.0);ya,yb=MALL[0]+md*((np.array(c0)-MALL[0])@md)
yL=math.hypot(ya-c0[0],yb-c0[1]);yu,yv=(ya-c0[0])/yL,(yb-c0[1])/yL
Yp=lambda f,s_:[c0[0]+yu*f-yv*s_,c0[1]+yv*f+yu*s_]
cm[2],cm[3]=[round(q,1) for q in Yp(0,-7)]
clane=[Yp(yL,9.3),Yp(-10,8.6),Yp(-77.5,6.4)]   # Court House Lane and the yard's edges as the 1885 map has them
lawn=[Yp(46,4),Yp(46,-17.6),Yp(-12,-17.6),Yp(-12,4)]
yard=[Yp(48,14),Yp(48,-17.8),Yp(-48,-17.8),Yp(-48,2.6),Yp(-9,4.4),Yp(-9,14)]
iron=[[Yp(46,-5),Yp(46,4),Yp(-12,4),Yp(-12,-17.6),Yp(46,-17.6),Yp(46,-9)]]
MARK.append(['house','Market House',*[round(q,1) for q in at85(3,948,1016)],round(math.degrees(math.atan2(yu,-yv)),1),37,8.2,2,0,'Built about 1821, where Rouss City Hall stands now. Cameron Street was called Market Street after it. Its place and shape are from the 1885 insurance map.'])
def off(t):
    dx,dz=t[0]-c0[0],t[1]-c0[1];f,s_=dx*yu+dz*yv,-dx*yv+dz*yu;w=t[3]/2+.6
    return (0<f<yL and -25-w<s_<20+w) or (-77<f<-45 and -21-w<s_<20+w) or (0<f<40 and 14<s_<36)
nt=len(town);town[:]=[t for t in town if not off(t)]
qx,qz=Yp(-89,14);min(town,key=lambda t:math.hypot(t[0]-qx,t[1]-qz))[6]=3   # the light frame house at the far end of the lane
print('town houses',len(town),'cleared in front of the courthouse',nt-len(town))
# ---- the ground beyond the survey: Hotchkiss's 1862 Kernstown map, then the 1864 engineers' map for what is left ----
import kera,gera
from kgeo import fk
from ggeo import fg
from shapely.geometry import Polygon as PG,LineString as LS,Point as PT
from shapely.ops import unary_union
XY=lambda s:[tuple(float(v) for v in q.split(',')) for q in s.split()]
A=PG(S('2,2 68,2 68,55 19,55 19,35 2,30'));B=PG(geo(fk,XY('330,360 560,360 1000,300 1080,240 1230,240 1460,260 1460,380 1310,500 1310,1100 1120,1300 960,1480 850,1720 790,1990 640,1990 700,1420 700,1360 560,1160 440,1060 200,760'))).buffer(0)
TP=PG(TOWN).buffer(60);BOX=PG([((lo+78.16)*K,(39.18-la)*KZ) for la,lo in((39.292,-78.297),(39.292,-78.023),(39.068,-78.023),(39.068,-78.297))])
polys=lambda g:[p for p in getattr(g,'geoms',[g]) if p.geom_type=='Polygon' and p.area>1500]
lines_=lambda g:[l for l in getattr(g,'geoms',[g]) if l.geom_type=='LineString' and l.length>40]
stone=[];ponds=[];walls=[]
def add(m,f,no,pikes):
    keep=BOX.difference(no);water=[PG(geo(f,XY(l))).buffer(0) for l in getattr(m,'PONDS','').split('\n') if l]
    for l in m.WOODS.split('\n'):
        for p in polys(PG(geo(f,XY(l))).buffer(0).difference(unary_union(water)).intersection(keep) if water else PG(geo(f,XY(l))).buffer(0).intersection(keep)): woods.append(np.array(p.exterior.coords)[:-1])
    for l in m.ROADS:
        if l[0]=='p' and not pikes: continue
        for p in lines_(LS(geo(f,XY(l[2:]))).intersection(keep)): roads.append((l[0],np.array(p.coords)))
    n0=len(houses)
    for t in m.H.replace('\n',';').split(';'):
        n,_,c=t.rpartition(' ');k='h'
        for ch,v in (('*','b'),('+','c'),('=','l')):
            if n.endswith(ch): n=n[:-1];k=v
        x,z=geo(f,XY(c))[0]
        if keep.contains(PT(x,z)) and all(math.hypot(x-h[2],z-h[3])>(25 if i>=n0 else 250) for i,h in enumerate(houses)): houses.append([n,k,x,z])
    for l in getattr(m,'ORCH','').split('\n'):
        if l and keep.contains(PG(geo(f,XY(l)))): orch.append(geo(f,XY(l)))
    for l in getattr(m,'FENCE','').split('\n'):
        if l: fences.extend(np.array(p.coords) for p in lines_(LS(geo(f,XY(l))).intersection(keep)))
    for l in getattr(m,'STONE','').split('\n'):
        if l: stone.append(geo(f,XY(l)))
    ponds.extend(np.array(p.exterior.coords)[:-1] for p in water)
print('survey',len(woods),len(houses),len(roads));add(kera,fk,unary_union([A,TP]),True);print('+1862',len(woods),len(houses),len(roads));add(gera,fg,unary_union([A,B,TP]),False);print('+1864',len(woods),len(houses),len(roads))
lane=LS(geo(fk,XY('690,1001 730,1020 752,1040 770,1060 795,1078 850,1092')))
for o in (-5,5): stone.append(np.array(lane.parallel_offset(abs(o),'left' if o>0 else 'right').coords))
for n,c in (('Kernstown','1140,812'),('Bartonsville','960,1362'),('Newtown','745,1885')): houses.append([n,'n',*geo(fk,XY(c))[0]])
# Newtown, today Stephens City: made-up houses along the pike, where the map draws only the street
np_=LS(geo(fk,XY('768,1812 738,1860 705,1910 668,1955')));s_=0
while s_<np_.length:
    p=np_.interpolate(s_);p2=np_.interpolate(s_+1);a=math.atan2(p2.y-p.y,p2.x-p.x);fr=rng.uniform(8,13)
    for sd in (-1,1):
        if rng.random()<.6: town.append([round(p.x-math.sin(a)*sd*13,1),round(p.y+math.cos(a)*sd*13,1),round(math.degrees(a)),round(fr,1),10,2,int(rng.choice([0,1,1,2]))])
    s_+=fr+rng.uniform(4,16)
# the Pritchard farm: buildings at their surveyed places (building footprints, 2024 historic register file), about 250 yards south of where Hotchkiss drew it
hx,hz=-3181.0,4060.0
houses[:]=[h for h in houses if h[0]!='Pritchard' and not(h[1]=='b' and math.hypot(h[2]+3131,h[3]-3782)<20)]
MARK+=[['manor','Pritchard House',hx,hz,23,7.8,15.2,3,0,'Built in 1854. The family hid in the cellar during the fighting, and the house became a hospital after each battle at Kernstown.'],
 ['cabin','Log cabin',hx-27,hz+30,-9,5.2,5.7,1,0,'Built about 1790, long before the brick house, and probably its kitchen or a workers’ house. Its north room and chimney are drawn from a written description.'],
 ['barn','Pritchard barn',hx-78,hz-45,95,23.2,12.2,1,0,'A shelter, hospital and morgue during the war. It was pulled down in 1969. The size is on record. The look and the exact spot are estimates.'],
 ['house','Tenant house',hx-184,hz+98,-4,11.3,5.5,2,1,'Built about 1858 for farm workers. It still stands, and its look here is simplified.']]
j=next(i for i,(k,r) in enumerate(roads) if min(math.hypot(p[0]+3093,p[1]-3779) for p in r)<20)
# the lane follows today's drive, which has the same bends as Hotchkiss's 1862 map: past the front of the house, then between house and barn and up the hill
PL=[(425,-62),(339,-47),(246,-34),(128,-18),(106,-11),(28,28),(12,33),(-8,39),(-41,53)]
PN=[(-41,38),(-58,17),(-60,8),(-52,-4),(-47,-20),(-45,-45),(-54,-96),(-63,-139),(-103,-318),(-121,-405)]
off_=lambda l:[[hx+x,hz+z] for x,z in l]
roads[j]=(roads[j][0],np.array([[-2523,3924]]+off_(PL+PN)+[list(p) for p in roads[j][1] if p[1]<3500]))
roads.append(('r',np.array(off_([(-41,53),(-68,58),(-99,67),(-208,77)]))))
# the stone wall: about 400 feet along the lane's south side, ending southeast of the house; where its gap was is a guess
stone+=[np.array(off_([(9,40.5),(14,40),(31,34),(56,21.5)])),np.array(off_([(59.5,19.7),(109,-5),(120,-9)]))]
# ---- fields: whatever the survey's fences, roads and woods enclose; big gaps and everything beyond the survey are cut into made-up parcels ----
from scipy.spatial import cKDTree
bx=lambda lng:(lng+78.16)*K;bz=lambda la:(39.18-la)*KZ
X0,X1,Z0,Z1=bx(-78.30),bx(-78.02),bz(39.295),bz(39.065);q=9.
ext=[np.array(p.exterior.coords)[:-1] for p in polys(unary_union([A.buffer(30),B.buffer(30)]))]
W_,H_=int((X1-X0)/q),int((Z1-Z0)/q);t=lambda a:[((x-X0)/q,(z-Z0)/q) for x,z in a]
def layer(lines=(),polys=(),wd=1):
    im=Image.new('L',(W_,H_),0);d=ImageDraw.Draw(im)
    for f in lines:d.line(t(f),fill=255,width=wd)
    for w in polys:d.polygon(t(w),fill=255)
    return np.asarray(im)>0
cov=layer(polys=ext);creek=layer([xz(l) for r in rows if r['k']=='w' for l in r['l']])
bar=layer(fences+stone+[r for _,r in roads]+[rail],woods+opn,2)|creek;free=~bar
shr=N.distance_transform_edt(free);mk,n=N.label(shr>8);lab=N.watershed_ift((255-np.minimum(255,shr*4)).astype('u1'),mk.astype('i4'));lab[~free]=0
yy,xx=np.mgrid[0:H_,0:W_];wx=X0+xx*q;wz=Z0+yy*q;a=math.radians(-20);u=wx*math.cos(a)+wz*math.sin(a);v=-wx*math.sin(a)+wz*math.cos(a)
g=430;pu,pv=np.meshgrid(np.arange(-90,90),np.arange(-90,90));seeds=np.c_[(pu.ravel()+rng.uniform(-.38,.38,pu.size))*g,(pv.ravel()+rng.uniform(-.38,.38,pu.size))*g*.8]
par=cKDTree(seeds).query(np.c_[u.ravel(),v.ravel()],p=np.inf)[1].reshape(H_,W_)
sz=N.sum(free,lab,range(n+1));big=np.isin(lab,np.flatnonzero(sz>4200))|~cov;big[~free]=False
ids=np.where(big,par+n+1,lab);ids[~free]=0
C=np.array([(104,126,68),(112,130,74),(140,142,80),(176,158,100),(168,150,94),(124,96,66),(120,128,60)],float)
top=n+1+len(seeds);kd=rng.choice(len(C),top,p=[.24,.18,.18,.12,.08,.09,.11]);tone=rng.uniform(.94,1.06,top)
rgb=np.clip(C[kd[ids]]*tone[ids][...,None],0,255);al=np.where(ids==0,0,np.where(cov,165,120));hs=N.uniform_filter(np.load('data/near.npy'),9)
gy_,gx_=np.gradient(hs);steep=N.zoom(np.hypot(gx_,gy_)/20,(H_/hs.shape[0],W_/hs.shape[1]),order=1)[:H_,:W_];hi=N.zoom(hs,(H_/hs.shape[0],W_/hs.shape[1]),order=1)[:H_,:W_]
al=np.where(((steep>.16)|(hi>300))&~cov,0,al)
Image.fromarray(np.dstack([rgb,al]).astype('u1')).quantize(48,method=2,dither=0).save('site/fields.png',optimize=True)
wa=layer(polys=woods).sum()*q*q/1e6;print('fields',n,W_,H_,'woods km2',round(float(wa),1))
# ---- the ground without highways and quarries ----
near=np.load('data/near.npy');h,w=near.shape;gx=lambda lng:(lng+78.30)/.28*w;gz=lambda la:(39.295-la)/.23*h
m=Image.new('L',(w,h),0);md=ImageDraw.Draw(m)
for r in rows:
    if r['k'] in('m','t'):
        for l in r['l']: md.line([(gx(q[1]),gz(q[0])) for q in l],fill=255,width=7)
road=np.asarray(m)>0
hole=N.binary_dilation(road,iterations=1)
for la,lo,r in ((39.2464,-78.0952,26),(39.2599,-78.0846,14),(39.2558,-78.0875,13),(39.0995,-78.2245,20),(39.0918,-78.2274,12),(39.0858,-78.228,15)):
    yy,xx=np.ogrid[0:h,0:w];hole|=(xx-gx(lo))**2+(yy-gz(la))**2<r*r
new=near.copy();idx=N.distance_transform_edt(hole,return_distances=False,return_indices=True);new=new[tuple(idx)]
for it in range(900):
    av=(np.roll(new,1,0)+np.roll(new,-1,0)+np.roll(new,1,1)+np.roll(new,-1,1))/4;new=np.where(hole,av,near)
D=np.round((new-near+100)*10).astype('u2');D[~hole]=1000;print('ground change',float((new-near).min()),float((new-near).max()))
Image.fromarray(np.stack([D>>8,D&255,D*0],-1).astype('u1')).save('site/hills1860.png',optimize=True)
f=forts['west'];forts['west']=(f-f.mean(0))*.42+f.mean(0)
T0=[t for t in town if PT(t[0],t[1]).within(TP.buffer(200))];rest=[t for t in town if not PT(t[0],t[1]).within(TP.buffer(200))]
streets+=[l for n in ('Wolfe Street','Baker Street','Peyton Street','Clark Street') for l in street(n)]
from shapely.geometry import MultiLineString as MLS
walks=[]
for n in [n for n in spec if 'Lane' not in n]+['Wolfe Street','Baker Street','Peyton Street','Clark Street']:
    for l in street(n):
        g=LS(l).intersection(SBM.COVER.buffer(8));walks+=[list(q.coords) for q in getattr(g,'geoms',[g]) if q.geom_type=='LineString' and q.length>5]
gal=[Yp(39.5,24),Yp(39.5,13.5),Yp(4.5,13.5),Yp(4.5,24)]   # the gallery building Taylor drew stands where the map has town offices
T1,T2=SBM.merge(T0,ADR,MARK,yard,streets,walks)
T1=[t for t in T1 if not PG(gal).buffer(-.6).contains(PT(t[0],t[1]))]
town=T1+T2+rest
# ---- Star Fort and Fort Collier: walls as they still show in the USGS laser survey of 2020 (1 m) ----
import fortgeo as FG
SF=[(163,126),(168,133),(173,136.5),(181,128),(184.5,126.5),(195,127.5),(198.5,130),(194,119),(196,112),(204,103),(195,100),(183,92),(170,79),(160,65),(151,49),(142,58),(135,63),(126,62.5),(131,72),(130.5,82),(127,92.5),(134,100),(142,106),(145,115),(142,123.5),(150,121),(158,120)]
FC=[(98,222),(120,241),(150,264),(183,289),(187,262),(190,237),(181,200),(170,168),(147,161),(131,183),(104,173),(102,195)]
forts['star']=np.array(FG.loc('star',SF));forts['collier']=np.array(FG.loc('collier',FC));spur=np.array(FG.loc('collier',[(75,161),(90,167),(103.5,172.5)]))
plats=[]   # gun platforms behind the wall at the points; eight guns is on record, where each stood is a guess
for a,b in (((132,68),(126,62.5)),((151,61),(151,49)),((190,103),(204,103)),((188,122),(198.5,130)),((172,127),(173,136.5)),((148,115),(142,123.5)),((135,91),(127,92.5)),((169,85),(173,81))):
    (x,z),(u,v)=FG.loc('star',[a,b]);plats.append([x,z,round(math.degrees(math.atan2(v-z,u-x)))])
# ---- Opequon Church: the 1790 building, 40 by 60 feet, on the corner of today's sanctuary that stands on its south and west walls ----
ux,uz,vx,vz=-.803,.596,.596,.803;SWc=(-3040.4,4502.3);oc=lambda e,n:[round(SWc[0]-ux*e-vx*n,1),round(SWc[1]-uz*e-vz*n,1)]   # metres east and north of its southwest corner, along its own walls
# The fort was dug around Isaac Stine's house, so the house moves with the walls: the survey draws both about 60 m too far northwest.
sa,sb=FG.loc('collier',[(76,167),(98,222)])
for h in houses:
    if h[0]=='Isaac Stine' and math.hypot(h[2]-544,h[3]+2418)<20: h[2]+=sb[0]-sa[0];h[3]+=sb[1]-sa[1];print('Stine',h)
houses[:]=[h for h in houses if h[0]!='Opequon Church'];ox,oz_=oc(6.1,9.15)
MARK+=[['meeting','Opequon Church',ox,oz_,round(math.degrees(math.atan2(-uz,-ux)),1),12.2,18.3,2,2,'Built of limestone in 1790, 60 feet by 40. Both Kernstown battles were fought around it. Services stopped in 1863, and Union troops stabled horses inside. It burned in 1873, and today’s church stands on part of its foundation.'],
 ['house','Stone schoolhouse',*oc(3,18.3+24),round(math.degrees(math.atan2(-uz,-ux)),1),8,6,1,2,'A stone schoolhouse stood north of the church, and some services were held in it during the war. Its size, look and exact spot are guesses.']]
north=[oc(-2,19.3),oc(-2,33),oc(12,33),oc(12,19.3)];deeded=[[-2968.7,4464.0],[-3010.6,4494.1],[-2989.3,4523.8],[-2947.4,4493.7]]
gate_=lambda p,q,t,w=1.6:(lambda L:[[p[0]+(q[0]-p[0])*(t-w/L),p[1]+(q[1]-p[1])*(t-w/L)],[p[0]+(q[0]-p[0])*(t+w/L),p[1]+(q[1]-p[1])*(t+w/L)]])(math.hypot(q[0]-p[0],q[1]-p[1]))
for r in (north,deeded):
    g0,g1=gate_(r[0],r[1],.5);stone.append(np.array([g1,r[1],r[2],r[3],r[0],g0]))
grng=np.random.default_rng(1736);graves=[]
for r,nr,nc,p in ((north,4,6,.8),(deeded,8,14,.62),([oc(1,-3),oc(1,-12),oc(11,-12),oc(11,-3)],4,5,.8)):
    for i in range(nr):
        for j in range(nc):
            if grng.random()>p: continue
            s_,t_=(i+.7)/(nr+.4),(j+.7)/(nc+.4);q=[r[0][k]+(r[1][k]-r[0][k])*s_+(r[3][k]-r[0][k])*t_ for k in (0,1)];graves.append([round(q[0]+grng.uniform(-.4,.4),1),round(q[1]+grng.uniform(-.4,.4),1)])
# Extra pieces live in parts/*.py. Each runs here with everything above in scope: it may change MARK, houses, T1, stone, fences, woods, forts..., and add new lists to extra (they land in era.json).
import glob;extra={}
for _f in sorted(glob.glob('parts/*.py')): exec(compile(open(_f).read(),_f,'exec'))
out=dict(spur=R1(spur),platforms=plats,graves=graves,traced=len(T1),creek=[R1(p) for p in SBM.creek()],walks=[R1(l) for l in walks],alleys=[R1(l) for l in SBM.ALLEY],box=[round(float(v)) for v in (X0,Z0,X1,Z1)],ext=[R(p) for p in ext],stone=[R1(f) for f in stone],ponds=[R(f) for f in ponds],edge=R(TOWN),yard=R1(yard),lawn=R1(lawn),lane=R1(clane),block=[round(float(q),4) for q in (*c0,yu,yv)],iron=[R1(f) for f in iron],woods=[R(w) for w in woods],open=[R(w) for w in opn],orchards=[R(o) for o in orch],
 farms=[[n,k,round(float(x)),round(float(z))] for n,k,x,z in houses],roads=[[k,R(r)] for k,r in roads],rail=R(rail),fences=[R(f) for f in fences],trench=[R(f) for f in trench],forts={k:R1(v) for k,v in forts.items()},
 streets=[R(s) for s in streets],town=town,marks=MARK)
out.update(extra)
json.dump(out,open('site/era.json','w'),ensure_ascii=False,separators=(',',':'))
import os;print(os.path.getsize('site/era.json'),os.path.getsize('site/fields.png'),os.path.getsize('site/hills1860.png'))
