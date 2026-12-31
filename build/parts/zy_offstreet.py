# Runs near the end: nothing may stand in a street. The 1885 map and today's street lines differ by a few yards, and a traced
# scrap can land in the roadway. A building whose outline comes within OS_CLEAR of a street or mall centre line is slid straight
# back from it; a shed or scrap that would have to move more than OS_FAR, or sits on the line itself, is dropped.
import math as _m
OS_CLEAR=6.0;OS_FAR=4.0
_segs=[(a[0],a[1],b[0],b[1]) for l in list(streets)+list(walks) for a,b in zip(l,l[1:])]
def _gap(t,s):
    x,z,a,w,d=t[:5];r=_m.radians(a);c,n=_m.cos(r),_m.sin(r);best=(1e9,0,0)
    for k in range(25):
        u=k/24;qx=s[0]+(s[2]-s[0])*u;qz=s[1]+(s[3]-s[1])*u;px=qx-x;pz=qz-z
        lx=px*c+pz*n;lz=-px*n+pz*c          # an outline's long side runs along (cos a, sin a) in x east, z south
        g=_m.hypot(max(0,abs(lx)-w/2),max(0,abs(lz)-d/2))
        if g<best[0]: best=(g,qx,qz)
    return best
_n=len(T1);_gone=set();os_moved=0
for _i,_t in enumerate(town):
    for _pass in range(3):
        _near=[s for s in _segs if min(_m.hypot(s[0]-_t[0],s[1]-_t[1]),_m.hypot(s[2]-_t[0],s[3]-_t[1]))<70]
        _g=min((_gap(_t,s) for s in _near),default=(99,0,0))
        if _g[0]>=OS_CLEAR: break
        _need=OS_CLEAR-_g[0]+.2;_dx=_t[0]-_g[1];_dz=_t[1]-_g[2];_L=_m.hypot(_dx,_dz)
        _small=(len(_t)>6 and _t[6]>=5) or _t[3]*_t[4]<45
        if _L<.5 or (_small and _need>OS_FAR) or _pass==2: 
            if _small or _L<.5: _gone.add(_i)
            break
        _t[0]=round(_t[0]+_dx/_L*_need,1);_t[1]=round(_t[1]+_dz/_L*_need,1);os_moved+=1
T1=[t for i,t in enumerate(town[:_n]) if i not in _gone];town=T1+[t for i,t in enumerate(town) if i>=_n and i not in _gone]
print('off the streets: moved',os_moved,'dropped',len(_gone))
