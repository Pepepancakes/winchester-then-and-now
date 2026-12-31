import numpy as np,math,json
from PIL import Image,ImageDraw,ImageFilter
from scipy.interpolate import RBFInterpolator as R
from scipy.ndimage import map_coordinates
from geo import *
inv=lambda m:np.degrees(np.arctan(np.sinh(np.radians(m))))
OP.pop('main');OP.pop('sens')
p,g=fit(OP);A=np.c_[p,np.ones(len(p))];X=np.linalg.lstsq(A,g,rcond=None)[0]
r=np.hypot(*((A@X-g).T*86300));print('OP affine rms m',round(float(np.sqrt((r**2).mean()))),'max',round(float(r.max())))
fo=lambda q:R(p,g,kernel='thin_plate_spline',degree=1,smoothing=20000)(np.atleast_2d(q).astype(float))
def ll(f,q): 
    o=f(q);return [(round(float(inv(b)),4),round(float(a),4)) for a,b in o]
main=ll(fo,[(2672,200)])[0];print('main fort from survey',main)
W2['main']=(1152,710,*main)
p2,g2=fit(W2);fw=lambda q:R(p2,g2,kernel='thin_plate_spline',degree=1,smoothing=0)(np.atleast_2d(q).astype(float))
c1=lambda x,y:(900+x/1.5,200+y/1.5);c2=lambda x,y:(500+x/1.2,1150+y/1.2);c3=lambda x,y:(1500+x/1.3,300+y/1.3)
s=lambda x,y:(x*1.6294,y*1.6294)
for n,q in {'west fort':c1(50,650),'bowers':c1(150,1500),'camp':c1(440,1560),'pritchard hill':c2(395,720),'sandy ridge':s(300,1110),'hawthorne~tidball':c1(215,1070),'capture':c3(1200,90)}.items(): print(n,ll(fw,[q])[0])
print('early june14',ll(fw,[s(*q) for q in [(575,890),(440,925),(275,950),(250,800),(248,640),(270,530),(330,430),(400,380),(470,340)]]))
print('hays',ll(fw,[s(*q) for q in [(480,365),(520,385),(555,390)]]));print('gordon',ll(fw,[s(*q) for q in [(555,885),(500,800),(560,760),(600,730)]]))
print('johnson',ll(fw,[s(*q) for q in [(880,740),(960,600),(1085,480),(1200,560),(1340,660),(1470,558),(1465,400)]]))
f=lambda n,qs,d:print(n,ll(fo,[d(*q) for q in qs]))
o=lambda x,y:(x*3.897,y*3.897)
f('merritt',[(1690,600),(1480,520),(1250,410),(1080,300),(860,240),(800,280)],o);f('crook',[(830,940),(870,720),(1000,600),(930,420),(860,430),(810,370)],o);f('vi corps',[(830,1340),(790,1000),(780,800),(700,640),(600,460)],o)
f('hackwood/rodes/dinkle',[(912,520),(655,615),(800,252)],o)
def warp(src,f,poly,box,W,out,q):
    im=Image.open(src).convert('RGB');w0,e0,s0,n0=box;T,Bm=my(n0),my(s0);H=round(W*(T-Bm)/(e0-w0))
    iw,ih=im.size;gx,gy=np.meshgrid(np.linspace(-.1*iw,1.1*iw,45),np.linspace(-.1*ih,1.1*ih,45));P=np.c_[gx.ravel(),gy.ravel()]
    G=f(P);back=R(G,P,kernel='thin_plate_spline',degree=1,neighbors=60)
    n=160;ux,uy=np.meshgrid(np.linspace(w0,e0,n),np.linspace(T,Bm,n));U=back(np.c_[ux.ravel(),uy.ravel()]).reshape(n,n,2)
    msk=Image.new('L',im.size,0);ImageDraw.Draw(msk).polygon(poly,fill=255);a=np.asarray(im);mk=np.asarray(msk);res=np.zeros((H,W,4),'uint8')
    cx=np.arange(W)/(W-1)*(n-1)
    for y0 in range(0,H,400):
        ys=np.arange(y0,min(H,y0+400))/(H-1)*(n-1);yy,xx=np.meshgrid(ys,cx,indexing='ij')
        sx=map_coordinates(U[...,0],[yy,xx],order=1);sy=map_coordinates(U[...,1],[yy,xx],order=1)
        for c in range(3): res[y0:y0+400,:,c]=map_coordinates(a[...,c],[sy,sx],order=1,mode='constant')
        res[y0:y0+400,:,3]=map_coordinates(mk,[sy,sx],order=1,mode='constant')
    Image.fromarray(res).save(out,quality=q,method=4);print(out,res.shape,__import__('os').path.getsize(out),box)
corner=lambda f,P:(lambda G:(float(G[:,0].min()),float(G[:,0].max()),float(inv(G[:,1].min())),float(inv(G[:,1].max()))))(f(np.array(P,float)))
E1=[(230,150),(6780,150),(6780,5000),(6780,5240),(1880,5480),(1880,4600),(230,3000)]
E1=[(230,160),(6790,160),(6790,5590),(1880,5590),(1880,4300),(1620,3560),(230,3560)]
E2=[(60,100),(2820,100),(2820,2600),(60,2600)]
if __name__=='__main__':
    warp('loc/op.jpg',fo,E1,corner(fo,E1),4000,'site/survey1864.webp',62)
    b=corner(fw,[(x,y) for x in np.linspace(60,2820,9) for y in (100,2600)]+[(x,y) for y in np.linspace(100,2600,9) for x in (60,2820)]);warp('loc/w2.jpg',fw,E2,b,3000,'site/hotchkiss1863.webp',66)
