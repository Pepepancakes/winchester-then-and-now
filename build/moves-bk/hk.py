import io,contextlib,math,numpy as np,sys
sys.path.insert(0,'.')
with contextlib.redirect_stdout(io.StringIO()):
    from kgeo import fk
    import warp
def ll(x,y):
    a,b=fk([(x,y)])[0];return float(warp.inv(b)),float(a)
X=lambda lng:(lng+78.16)*86291.37
Z=lambda lat:(39.18-lat)*111132
def xz(x,y): la,lo=ll(x,y);return round(X(lo)),round(Z(la))
if __name__=='__main__':
    P=dict(wallW=(745,592),wallE=(812,600),b14=(752,596),b9a=(815,605),b9b=(828,628),b10a=(835,615),b10b=(853,633),g1=(860,619),tylW=(743,537),tylE=(803,537),diagA=(813,537),diagB=(862,576),nsA=(860,587),nsB=(893,649),
     gateCCG=(929,459),rf1=(904,499),rf2=(893,484),rf3=(871,517),rf4=(869,570),ucv=(710,529),fun=(672,662),bar11a=(834,669),bar11b=(817,696),pos3a=(895,686),pos3b=(905,726),gateMR=(918,718),
     g3=(774,762),g2=(794,731),b12a=(734,756),b12b=(756,770),carp=(1009,864),r1=(945,891),r2=(979,843),r3=(979,746),r4=(951,713),gy=(835,640),skA=(1198,721),skB=(1238,721),fbA=(1125,925),fbB=(1165,932),
     sul2a=(1201,701),sul2b=(1238,708),massA=(1040,955),massB=(1090,960),res13=(1020,1003),pikeS=(1068,1100),rfed1=(979,632),rfed2=(922,625),toll=(1203,380),bell=(1009,435),massie=(804,885),magill=(727,1019))
    for k,v in P.items(): print(k,v,xz(*v),[round(q,5) for q in ll(*v)])
    a=xz(700,600);b=xz(800,600);print('m/px',math.dist(a,b)/100)
