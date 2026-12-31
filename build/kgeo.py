import numpy as np,math
from geo import my
from scipy.interpolate import RBFInterpolator
K=111320*math.cos(math.radians(39.18));S=.16
q=lambda x,y:(39.186-y/(111132*S),-78.262+x/(K*S))   # pixel on the reference drawing of today's roads
F=3379/1492
C={'abrams':((1243,342),(39.16439,-78.18227)),'ccg':((1203,380),q(1063,430)),'middle':((1190,413),q(1058,449)),'apple':((875,762),q(731,748)),'hoge':((1122,795),q(985,802)),'barton':((935,1358),(39.10892,-78.20496)),
'clouston':((605,1100),q(490,997)),'head':((355,570),q(210,512)),'jones':((725,470),q(590,481)),'creek':((715,675),q(558,698)),'pond':((540,1035),q(458,980)),'elm':((795,1290),q(672,1314)),'south':((1418,118),(39.1767,-78.1685)),'fairfax':((738,1860),q(605,1828)),'church':((1080,820),(39.1396,-78.1953)),
'pk1':((1147,640),q(1010,659)),'pk2':((1098,1000),q(953,1010)),'pk3':((1040,1170),q(891,1184)),'cc1':((840,470),q(704,486)),'cc2':((950,452),q(815,469)),'cc3':((1045,420),q(908,432)),'mr1':((1040,580),q(871,588)),'mr2':((740,930),q(616,879))}
p=np.array([v[0] for v in C.values()],float);g=np.array([(v[1][1],my(v[1][0])) for v in C.values()])
X=np.linalg.lstsq(np.c_[p,np.ones(len(p))],g,rcond=None)[0]
fk=lambda P:RBFInterpolator(p,g,kernel='thin_plate_spline',degree=1,smoothing=0)(np.atleast_2d(P).astype(float))   # in display pixels (1492 wide)
if __name__=='__main__':
    r=(np.c_[p,np.ones(len(p))]@X-g)*K;print(X[0,0]*K,X[1,1]*K)
    for i,k in enumerate(C):
        m=np.arange(len(p))!=i;e=(RBFInterpolator(p[m],g[m],kernel='thin_plate_spline',degree=1)(p[i:i+1])-g[i:i+1])*K
        print(k,'affine',r[i].round(),'loo',e[0].round())
