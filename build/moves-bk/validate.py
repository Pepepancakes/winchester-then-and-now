# Checks the k1 and k2 data: ids, order of hours, coordinates, line lengths, speeds.
import json,re,math,sys
sys.path.insert(0,'scratch');from plot import load,X,Z
box=json.load(open('site/era.json'))['box'];bad=0
def hour(t):
    m=re.search(r'(\d+)(?::(\d+))?\s*(a\.m\.|p\.m\.)?',t)
    if not m: return None
    h=int(m.group(1))+int(m.group(2) or 0)/60
    if m.group(3)=='p.m.' and h<12: h+=12
    elif not m.group(3) and h<8: h+=12
    return h
for bid in ('k1','k2'):
    units,frm,ph=load(bid);seen={};lastc=None
    for i,s in enumerate(ph):
        assert set(s)<= {'t','n','x','clock','mid','m','off'},set(s)
        c=s.get('clock')
        if c:
            assert c[0]<=c[1],(bid,i,c)
            if lastc: assert lastc[1]<=c[0]+1e-9,(bid,i,'clock overlaps',lastc,c)
            lastc=c
        lt=c[0] if c else None;moves=[]
        for md in s.get('mid',[]):
            assert set(md)<={'t','n','m'} and 't' in md,md.keys()
            h=hour(md['t'])
            if h is not None and c:
                if not (c[0]-1e-9<=h<=c[1]+1e-9): print('WARN',bid,i,'mid',md['t'],'outside clock',c);bad+=1
                if lt is not None and h<lt-1e-9: print('WARN mids out of order',bid,i,md['t']);bad+=1
                lt=h
            for u in md['m']:
                if u not in s['m']: print('ERR',bid,i,u,'in a mid but has no final position in the step');bad+=1
            moves.append((md['t'],md['m']))
        moves.append(('end',s['m']))
        for t,mm in moves:
            for u,m in mm.items():
                if u not in units: print('ERR unknown unit',bid,i,u);bad+=1
                assert set(m)<={'p','v','f','road','e'},m.keys()
                assert m.get('f','line') in ('line','col','skirm','rout','limber'),m
                p=m['p'];assert len(p)==4
                for q in [p[:2]]+m.get('v',[]):
                    x,z=X(q[1]),Z(q[0])
                    if not (box[0]<x<box[2] and box[1]<z<box[3]): print('ERR outside map',bid,i,u,q);bad+=1
                if not 40<=p[3]<=900: print('WARN length',bid,i,u,p[3]);bad+=1
                if u in seen:
                    pts=[seen[u][:2]]+m.get('v',[])+[p[:2]];d=sum(math.hypot(X(a[1])-X(b[1]),Z(a[0])-Z(b[0])) for a,b in zip(pts,pts[1:]))
                    if d>2500 and i<5 and not units[u][2:3]==[1]: print('note long move',bid,i,t,u,round(d))
                seen[u]=p
        for u in s.get('off',[]): assert u in units
    miss=[u for u in units if u not in seen]
    if miss: print('ERR never placed',bid,miss);bad+=1
    print(bid,'steps',len(ph),'units',len(units),'mids',sum(len(s.get('mid',[])) for s in ph),'estimates',sum(1 for s in ph for mm in [s['m']]+[d['m'] for d in s.get('mid',[])] for m in mm.values() if m.get('e')),'of',sum(1 for s in ph for mm in [s['m']]+[d['m'] for d in s.get('mid',[])] for m in mm.values()))
print('problems',bad)
