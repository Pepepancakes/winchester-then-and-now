# Puts the 1885 insurance map's buildings into the town: used by era_build.py
import json,math,csv,re,numpy as np
from sbgeo import solve
from shapely.geometry import Polygon as PG,Point as PT
from shapely.ops import unary_union
from shapely.strtree import STRtree
SB={k:solve(k) for k in (2,3,4,5,6)}
px=lambda k,pts:[(np.r_[x*5,y*5,1]@SB[k]).tolist() for x,y in pts]
box=lambda k,a,b,c,d:PG(px(k,[(a,b),(c,b),(c,d),(a,d)]))
COVER=unary_union([box(2,10,10,1208,1500),box(3,68,385,1145,1460),box(4,20,20,1240,1510),box(5,30,20,1235,1505),box(6,50,20,1280,1510)]).buffer(4)
# (2 North Cameron, the Kurtz Building of about 1830, and 221 South Cameron, with a log core, were wrongly in PO; 206 to 208 are on North Kent, which the scan spells Rent, not North Loudoun)
# built after the war: dated by the state register, or steam mills and warehouses along the railroad
LATER=[(2,419,1350,600,1425),(2,478,180,545,328),(2,635,250,745,380),(2,735,110,872,250),(2,752,245,828,378),(2,555,455,785,660),(2,425,455,468,606),(5,745,345,936,462),(5,745,526,958,646),(6,450,960,536,1042)]
PO=[('Amherst Street','124 132'),('West Boscawen Street','38 42 113 141 221'),('North Braddock Street','25 27 216 218 220 305'),('South Braddock Street','19 23 118 124'),('North Cameron Street','207 213'),('South Cameron Street','19 47 118 122 216'),('East Cork Street','120 124'),('West Clifford Street','16 18'),('East Clifford Street','111')]
B,F,L,S=0,1,2,4
PRE={'Amherst Street':{B:'120 123 138 226',F:'223'},'East Boscawen Street':{S:'15',B:'21 29 37 203 225',L:'211 212'},
'West Boscawen Street':{S:'10 137 143',B:'16 25 27 41 124 134 217 220 230',L:'35 37 110 125'},
'North Braddock Street':{B:'33 103 104 135 303 311 319 331'},
'South Braddock Street':{S:'15 201 203 401 403 409 524',B:'18 22 116 133 209 214 307',L:'206 224 313 315 410 417 515 519 525 606 619',F:'302 413 712'},   # 208 is not in the file; 506 is brick of about 1960 (the log 506 is on South Cameron); 607 is about 1875
'North Cameron Street':{B:'106 110 112 114 127'},
'South Cameron Street':{L:'27 30 37 128 209 210 213 222 320 402 414 422 510 601 619',B:'36 38 112 130 312 317 502 522 603',S:'41 43',F:'316 410 416 609'},
'East Cecil Street':{L:'115',F:'117'},'West Cecil Street':{L:'19 106 108'},'East Clifford Street':{F:'115 120',L:'116 125',B:'119 123'},
'East Cork Street':{S:'8',F:'15',B:'123 132'},'West Cork Street':{B:'6 108 215',L:'32',F:'104',S:'122 126 214'},
'East Lane':{B:'119'},'Fairmont Avenue':{B:'209',S:'311'},'East Germain Street':{B:'119 120',L:'123 129'},'North Kent Street':{B:'206 207 208'}}
def merge(town,ADR,marks,yard,streets,walks):
    raw=json.load(open('data/sb.json'));later=[box(*q) for q in LATER];n0=len(raw)
    T=[o for o in raw if not any(p.contains(PT(o[0],o[1])) for p in later)];n1=len(T)
    A=lambda s,n:ADR.get(s,{}).get(n)
    def close(p,lim,big=38):
        c=[(max(0,math.hypot(o[0]-p[0],o[1]-p[1])-min(o[3],o[4])/2),o) for o in T if o[3]*o[4]>big and not o[10]]
        c=[q for q in c if q[0]<lim];return min(c,key=lambda q:q[0])[1] if c else None
    gone=0
    for s,ns in PO:
        for n in ns.split():
            p=A(s,n);o=p and close(p,9)
            if o: T=[t for t in T if not(t is o or (math.hypot(t[0]-o[0],t[1]-o[1])<max(o[3],o[4])/2+3 and t[3]*t[4]<o[3]*o[4]*.5))];gone+=1
    # what stands on the marked landmarks is drawn by them
    def rect(x,z,a,w,d,g=0):
        a=math.radians(a);u=(math.cos(a),math.sin(a));v=(-u[1],u[0]);w=w/2+g;d=d/2+g
        return PG([(x+u[0]*w*i+v[0]*d*j,z+u[1]*w*i+v[1]*d*j) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))])
    keep=unary_union([rect(*m[2:7]) for m in marks if m[0]!='ruin']+[PG(yard)])
    def clash(o):
        r=rect(*o[:5]);return r.intersection(keep).area>.3*r.area
    T=[o for o in T if not clash(o)];n2=len(T)
    sg=[(*p,*q) for l in walks for p,q in zip(l[:-1],l[1:])];sg=np.array(sg)
    def near(x,z):
        u=sg[:,2]-sg[:,0];v=sg[:,3]-sg[:,1];t=np.clip(((x-sg[:,0])*u+(z-sg[:,1])*v)/np.maximum(u*u+v*v,1),0,1);X=sg[:,0]+t*u;Z=sg[:,1]+t*v;d=np.hypot(X-x,Z-z);i=int(d.argmin());return float(d[i]),float(X[i]),float(Z[i])
    mat={1:F,2:B,3:S,4:F};old=0;out=[];extra=[];foot=[PG(p) for p in json.load(open('data/foot.json'))];tree=STRtree(foot);tag={}
    for s,g in PRE.items():
        for m,ns in g.items():
            for n in ns.split():
                p=A(s,n)
                if not p: print('no address',s,n);continue
                if COVER.contains(PT(p)):
                    o=close(p,8)
                    if o: old+=1;tag[id(o)]=m
                    continue
                i=min(tree.query(PT(p).buffer(14)),key=lambda i:foot[i].distance(PT(p)),default=None)
                if i is None: print('no footprint',s,n);continue
                r=list(foot[i].minimum_rotated_rectangle.exterior.coords);e=[(r[j+1][0]-r[j][0],r[j+1][1]-r[j][1]) for j in (0,1)];c=foot[i].minimum_rotated_rectangle.centroid
                st=min(((q[0],q[1]) for l in streets for q in l),key=lambda q:math.hypot(q[0]-c.x,q[1]-c.y));to=(st[0]-c.x,st[1]-c.y)
                k=max((0,1),key=lambda j:abs(e[j][0]*to[0]+e[j][1]*to[1])/math.hypot(*e[j]));dp,fr=math.hypot(*e[k]),math.hypot(*e[1-k]);u=[v/dp for v in e[k]];sn=1 if u[0]*to[0]+u[1]*to[1]>0 else -1
                d=min(dp,11);fr=min(fr,16);x=c.x+u[0]*sn*(dp-d)/2;z=c.y+u[1]*sn*(dp-d)/2   # today's footprint, without later back additions
                extra.append([round(x,1),round(z,1),round(math.degrees(math.atan2(e[1-k][1],e[1-k][0])),1),round(fr,1),round(d,1),2,m])
    for o in T:
        x,z,a,w,d,st=o[:6];big=max(w,d);sm=min(w,d);shed=o[10] or (w*d<(20 if o[6]==2 else 34) and st<2) or (o[6] in(1,4) and st<2 and big>2.6*sm)
        m=tag.get(id(o),mat[o[6]]);add=lambda x,z,a,w,d,m,k=0:out.append([round(x,1),round(z,1),round((a+90)%180-90,1),round(w,1),round(d,1),st,m,k])
        if not shed:
            # houses facing a street have their roof ridge along it; a long one gets a front block and a back wing (roofs are not on the map)
            gp,sx,sz=near(x,z);t=math.radians(a);al=abs((sx-x)*math.cos(t)+(sz-z)*math.sin(t))/max(gp,.1);deep=w if al>.7 else d;fr=d if al>.7 else w;ya=a+90 if al>.7 else a
            if gp-deep/2<13 and fr>3.2:
                if deep>14:
                    ux,uz=(sx-x)/gp,(sz-z)/gp;c,s_=math.cos(math.radians(ya+90)),math.sin(math.radians(ya+90))
                    if c*ux+s_*uz<0:c,s_=-c,-s_
                    f=9.5 if deep<26 else 12;add(x+c*(deep-f)/2,z+s_*(deep-f)/2,ya,fr,f,m,1);b=deep-f;X,Z_=x-c*f/2,z-s_*f/2
                    add(X,Z_,ya+90 if b>fr else ya,max(b,fr),min(b,fr),m)
                else: add(x,z,ya,fr,deep,m,1)
                continue
        # elsewhere the ridge runs along the longer side
        if d>w: a,w,d=a+90,d,w
        add(x,z,a,w,d,(6 if m in(0,4) else 5) if shed else m)
    made=[t for t in town if not COVER.contains(PT(t[0],t[1])) and not any(math.hypot(t[0]-q[0],t[1]-q[1])<(t[3]+q[3])/2+2 for q in extra)]
    print('1885 map pieces',n0,'after dropping later sites',n1,'dated later by address',gone,'kept',n2,'| dated before the war: on the map',old,'outside it',len(extra),'| made-up houses',len(town),'->',len(made))
    return out+extra,made
CREEK=[(5,[(1237,215)]),(6,[(110,204),(230,200),(330,196),(420,203),(490,212),(560,222),(628,233),(790,233),(822,245),(832,280),(832,345),(836,395),(860,440),(905,490),(960,528),(1043,563),(1118,588),(1200,608),(1280,634)])]
ALLEY=[px(4,[(205,313),(1190,316)]),px(5,[(970,94),(970,520),(970,1240),(968,1500)])]
def creek(w=4.6):
    from shapely.geometry import LineString
    l=LineString([p for k,q in CREEK for p in px(k,q)]);return [list(l.buffer(w/2,cap_style=2,join_style=1,quad_segs=2).exterior.coords)[:-1]]
