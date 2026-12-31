# Full-size old maps: python3 hiwarp.py s64|h63|k62  -> site/old/<key>-x-y.webp tiles, a new small version for zoomed-out views, and old/<key>.json
import sys,io,os,json,contextlib,numpy as np,cv2,glob
from PIL import Image,ImageDraw,ImageFilter
Image.MAX_IMAGE_PIXELS=None
with contextlib.redirect_stdout(io.StringIO()):
    import warp
    from kgeo import fk,F
from warp import R,my,corner,fo,fw,inv
k=sys.argv[1];S=2048
src,f,poly,box0,small,name,q=dict(
 s64=('full/cw0670000.jp2',lambda q:fo(np.atleast_2d(q)/2),[(2*a,2*b) for a,b in warp.E1],None,4000,'survey1864',68),
 h63=('full/cwh00155.jp2',lambda q:fw(np.atleast_2d(q)/2),[(2*a,2*b) for a,b in warp.E2],None,3000,'hotchkiss1863',86),
 k62=('full/cwh00090.jp2',lambda q:fk(np.atleast_2d(q)/F),[(a*F,b*F) for a,b in [(35,12),(1476,12),(1476,1985),(35,1985)]],None,2600,'kernstown1862',86))[k]
import re
t=open('site/history.js').read();b=json.loads(re.search(k+r": \{.*?box: (\[\[.*?\]\])",t)[1]);(s0,w0),(n0,e0)=b
im=Image.open(src).convert('RGB');iw,ih=im.size
gx,gy=np.meshgrid(np.linspace(-.1*iw,1.1*iw,45),np.linspace(-.1*ih,1.1*ih,45));P=np.c_[gx.ravel(),gy.ravel()]
G=f(P);back=R(G,P,kernel='thin_plate_spline',degree=1,neighbors=60);T,Bm=my(n0),my(s0);n=160
ux,uy=np.meshgrid(np.linspace(w0,e0,n),np.linspace(T,Bm,n));U=back(np.c_[ux.ravel(),uy.ravel()]).reshape(n,n,2).astype('f4')
c=U[40:120,40:120];per=np.hypot(*(c[:,1:]-c[:,:-1]).reshape(-1,2).T).mean()  # scan pixels per grid step
W=int(round(per*(n-1)*1.05));H=round(W*(T-Bm)/(e0-w0));a=np.asarray(im)
m=Image.new('L',im.size,0);ImageDraw.Draw(m).polygon(poly,fill=255);m=np.asarray(m)
os.makedirs('site/old',exist_ok=True);[os.remove(x) for x in glob.glob(f'site/old/{k}-*.webp')]
have=[];tot=0;sm=np.zeros((round(small*H/W),small,4),'u1');k2=small/W
for ty in range(0,H,S):
    for tx in range(0,W,S):
        h,w=min(S,H-ty),min(S,W-tx);pad=8
        xs=(np.arange(-pad,w+pad)+tx)/(W-1)*(n-1);ys=(np.arange(-pad,h+pad)+ty)/(H-1)*(n-1);X,Y=np.meshgrid(xs.astype('f4'),ys.astype('f4'))
        sx=cv2.remap(U[...,0],X,Y,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE);sy=cv2.remap(U[...,1],X,Y,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
        al=cv2.remap(m,sx,sy,cv2.INTER_LINEAR)
        if not al.max(): continue
        rgb=cv2.remap(a,sx,sy,cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE)
        o=np.dstack([np.asarray(Image.fromarray(rgb).filter(ImageFilter.UnsharpMask(1.6,70,2))),al])[pad:-pad,pad:-pad]
        fn=f'site/old/{k}-{tx//S}-{ty//S}.webp';Image.fromarray(o).save(fn,quality=q,method=4);tot+=os.path.getsize(fn);have.append([tx//S,ty//S])
        x0,x1=round(tx*k2),min(small,round((tx+w)*k2));y0,y1=round(ty*k2),min(sm.shape[0],round((ty+h)*k2));sm[y0:y1,x0:x1]=cv2.resize(o,(x1-x0,y1-y0),interpolation=cv2.INTER_AREA)
Image.fromarray(sm).save(f'site/{name}.webp',quality=70,method=4)
json.dump(dict(w=W,h=H,t=have),open(f'site/old/{k}.json','w'),separators=(',',':'))
print(k,W,H,'was',small,'tiles',len(have),round(tot/1e6,1),'MB small',os.path.getsize(f'site/{name}.webp'))
