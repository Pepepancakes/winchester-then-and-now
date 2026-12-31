# 1864 Confederate engineers' map, in pixels of the scan shown 1038 wide
import numpy as np,math
from geo import my
from scipy.interpolate import RBFInterpolator
import kgeo
q=kgeo.q
qb=lambda x,y:(39.297-y/11113.2,-78.30+x/(kgeo.K*.1))   # pixel on the wider reference drawing
C={'picc':((597,550),(39.18637,-78.16478)),'south':((576,625),(39.1767,-78.1685)),'toll':((657,687),(39.1640,-78.1603)),'abr':((534,700),(39.16439,-78.18227)),'ccg':((527,728),(39.1623,-78.18442)),'hoge':((531,893),(39.14095,-78.19052)),
'bart':((515,1138),(39.10892,-78.20496)),'frop':((781,1067),(39.1083,-78.1560)),'depot':((798,145),(39.2297,-78.1100)),'gapN':((383,42),(39.2630,-78.1860)),'crest':((310,195),(39.2450,-78.1958)),'bend':((352,380),(39.2196,-78.2148)),
'pie':((472,393),(39.2125,-78.1785)),'pieN':((425,60),(39.2605,-78.1675)),'hiatt':((642,60),(39.2535,-78.1343)),'well':((668,300),(39.2155,-78.1400)),'gap50':((150,607),(39.1952,-78.2425)),'head':((165,893),q(210,512)),'nw1':((430,541),qb(922,1172)),'nw2':((330,575),qb(766,1169)),'nw3':((240,602),qb(630,1138)),'nw4':((10,562),qb(325,985)),'fr1':((692,838),q(1399,769)),'fr2':((735,940),q(1422,1047)),'newt':((487,1340),q(605,1828))}
p=np.array([v[0] for v in C.values()],float);g=np.array([(v[1][1],my(v[1][0])) for v in C.values()])
fg=lambda P,s=0:RBFInterpolator(p,g,kernel='thin_plate_spline',degree=1,smoothing=s)(np.atleast_2d(P).astype(float))
if __name__=='__main__':
    X=np.linalg.lstsq(np.c_[p,np.ones(len(p))],g,rcond=None)[0];r=(np.c_[p,np.ones(len(p))]@X-g)*kgeo.K
    for i,k in enumerate(C):
        m=np.arange(len(p))!=i;e=(RBFInterpolator(p[m],g[m],kernel='thin_plate_spline',degree=1)(p[i:i+1])-g[i:i+1])*kgeo.K;print(k,r[i].round(),e[0].round())
