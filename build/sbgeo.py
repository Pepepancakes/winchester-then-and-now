# street corners on each 1885 sheet (preview pixels, 1/5 scale) against today's street centrelines
import json,math,numpy as np
K=111320*math.cos(math.radians(39.18));KZ=111132
rows=json.load(open('/root/work/site/map.json'))
xz=lambda l:np.array([((q[1]+78.16)*K,(39.18-q[0])*KZ) for q in l])
MALL=np.array([(-551.4,-231.2),(-412.5,-707.9)])
def street(k): return [xz(l) for r in rows if r.get('n') and any(r['n']==f'{d}{k} {s}' for d in ('North ','South ','East ','West ','') for s in ('Street','Lane','Avenue')) for l in r['l']]+([MALL] if k=='Loudoun' else [])
def dens(k): return np.vstack([np.vstack([l[i]+(l[i+1]-l[i])*t for t in np.linspace(0,1,80)[:,None]]) for l in street(k) for i in range(len(l)-1)])
def corner(a,b):
    A,B=dens(a),dens(b);D=np.hypot(A[:,None,0]-B[None,:,0],A[:,None,1]-B[None,:,1]);i,j=np.unravel_index(D.argmin(),D.shape);return (A[i]+B[j])/2,float(D.min())
G={2:[('Loudoun','Piccadilly',1208,923),('Cameron','Piccadilly',1208,418),('Braddock','Piccadilly',1208,1456),('Braddock','Peyton',379,1456),('Loudoun','Fairfax',883,923),('Loudoun','Baker',485,923),('Loudoun','Clark',137,923),('Cameron','Baker',485,418)],
3:[('Loudoun','Piccadilly',100,1460),('Cameron','Piccadilly',100,950),('Kent','Piccadilly',102,452),('Loudoun','Boscawen',1130,1460),('Cameron','Boscawen',1132,950),('Kent','Boscawen',1135,452)],
4:[('Loudoun','Piccadilly',172,52),('Braddock','Piccadilly',172,592),('Washington','Piccadilly',172,1107),('Braddock','Amherst',748,592),('Washington','Amherst',748,1107),('Loudoun','Boscawen',1207,52),('Braddock','Boscawen',1204,592),('Washington','Boscawen',1202,1107)],
5:[('Washington','Boscawen',189,58),('Braddock','Boscawen',712,58),('Loudoun','Boscawen',1240,53),('Washington','Cork',189,930),('Braddock','Cork',712,930),('Loudoun','Cork',1240,930),('Washington','Clifford',189,1263),('Braddock','Clifford',712,1265),('Loudoun','Clifford',1230,1270),('Braddock','Wolfe',712,495),('Washington','Wolfe',189,495)],
6:[('Loudoun','Boscawen',75,60),('Cameron','Boscawen',586,60),('Kent','Boscawen',1083,62),('Loudoun','Cork',75,932),('Cameron','Cork',582,932),('Kent','Cork',1080,935),('Loudoun','Clifford',72,1264),('Cameron','Clifford',580,1265),('Kent','Clifford',1075,1267)]}
def fit(p,q):
    A=np.c_[p,np.ones(len(p))];return np.linalg.lstsq(A,q,rcond=None)[0]
def solve(k,show=False):
    p=[];q=[];n=[]
    for a,b,x,y in G[k]:
        c,d=corner(a,b)
        if d>12: show and print(k,a,b,'no crossing',round(d));continue
        p.append((x*5,y*5));q.append(c);n.append(a+'/'+b)
    p,q=np.array(p,float),np.array(q);M=fit(p,q);r=np.hypot(*(np.c_[p,np.ones(len(p))]@M-q).T)
    if show:
        s=np.sqrt(abs(np.linalg.det(M[:2])));print(k,'m/px %.4f (expected %.4f) max %.1f'%(s,15.24/((588 if k<5 else 588)/10*5)*1.0,r.max()));[print('   ',a,b.round(1),'%.1f m'%c) for a,b,c in zip(n,q,r)]
    return M
if __name__=='__main__':
    for k in G: solve(k,True)
