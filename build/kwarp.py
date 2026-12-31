import sys,numpy as np,io,contextlib
with contextlib.redirect_stdout(io.StringIO()): import warp
from kgeo import fk,F
ff=lambda q:fk(np.atleast_2d(q)/F)
E=[(a*F,b*F) for a,b in [(60,20),(1470,20),(1470,1990),(60,1990)]]
E=[(a*F,b*F) for a,b in [(35,12),(1476,12),(1476,1985),(35,1985)]]
b=warp.corner(ff,[(x,y) for x in np.linspace(E[0][0],E[1][0],9) for y in (E[0][1],E[2][1])]+[(x,y) for y in np.linspace(E[0][1],E[2][1],9) for x in (E[0][0],E[1][0])])
warp.warp('maps/k90.jpg',ff,E,b,int(sys.argv[1]),sys.argv[2],70)
