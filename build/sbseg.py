# traces the coloured buildings on one 1885 sheet: python3 sbseg.py <sheet>
import sys,numpy as np,cv2,json
from scipy import ndimage as N
k=int(sys.argv[1]);a=cv2.imread(f'sbw/s{k}.png') if __import__('os').path.exists(f'sbw/s{k}.png') else None
if a is None:
    from PIL import Image
    Image.MAX_IMAGE_PIXELS=None;im=Image.open(f'sb/09093_1885-000{k}.jp2').convert('RGB');im.save(f'sbw/s{k}.png',compress_level=1);a=np.array(im)[...,::-1].copy()
lab=cv2.cvtColor(a,cv2.COLOR_BGR2LAB);L=lab[...,0].astype(int);bl=cv2.medianBlur(lab,9).astype(int);A,B=bl[...,1]-128,bl[...,2]-128
pB=np.median(B[L>225]) if (L>225).any() else 6
ink=L<150-0
pink=A>=5;blue=(B<=1)&(A<=-3);green=(A<=-6)&~blue;yel=(B>=pB+3.5)&(A<5)&~green
cls=np.zeros(L.shape,np.uint8);cls[yel]=1;cls[pink]=2;cls[blue]=3;cls[green]=4;cls[bl[...,0]<140]=0
out=[]
dark=cv2.dilate((L<165).astype(np.uint8),np.ones((3,3),np.uint8))
for c in (1,2,3,4):
    m=((cls==c)&~ink).astype(np.uint8);m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    n,lb,st,_=cv2.connectedComponentsWithStats(m,connectivity=4)
    for i in range(1,n):
        x,y,w,h,ar=st[i]
        if ar<1400 or w<22 or h<22: continue
        s=np.pad(lb[y:y+h,x:x+w]==i,3);s=N.binary_fill_holes(cv2.morphologyEx(s.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((5,5),np.uint8)))
        cs,_=cv2.findContours(s.astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE);q=max(cs,key=cv2.contourArea);ar=cv2.contourArea(q)
        if ar<1400: continue
        q=q+[x-3,y-3];(cx,cy),(w,h),an=cv2.minAreaRect(q)
        if min(w,h)<20: continue
        ap=cv2.approxPolyDP(q,7,True)[:,0]
        # how much of the outline is drawn solid
        ring=np.zeros((int(np.ptp(q[...,1]))+31,int(np.ptp(q[...,0]))+31),np.uint8);o=q.reshape(-1,2).min(0)-15;cv2.drawContours(ring,[q-o],-1,1,13);inner=np.zeros_like(ring);cv2.drawContours(inner,[q-o],-1,1,-1)
        sides=[]
        bx=cv2.boxPoints(((cx,cy),(w,h),an))
        for j in range(4):
            p0,p1=bx[j],bx[(j+1)%4];ln=np.hypot(*(p1-p0));nn=np.array([p1[1]-p0[1],p0[0]-p1[0]])/max(ln,1);hit=0;t=np.arange(4,max(5,ln-4),2.)
            P=p0+(p1-p0)*(t/ln)[:,None];g=np.zeros(len(t),bool)
            for e in range(-9,10):
                X=np.clip((P+nn*e).round().astype(int),0,[a.shape[1]-1,a.shape[0]-1]);g|=L[X[:,1],X[:,0]]<150
            sides.append(round(float(g.mean()),2))
        out.append(dict(c=c,a=int(ar),r=round(float(ar/(w*h)),2),box=[round(float(v),1) for v in (cx,cy,w,h,an)],p=ap.tolist(),sd=sides))
json.dump(out,open(f'sbw/g{k}.json','w'))
v=a.copy();col={1:(0,170,220),2:(80,0,255),3:(255,90,0),4:(0,150,0)}
for o in out: cv2.polylines(v,[np.array(o['p'])],True,col[o['c']] if min(sorted(o['sd'])[1:])>.85 else (255,0,255),6)
cv2.imwrite(f'sbw/v{k}.jpg',cv2.resize(v,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA),[1,85])
print(k,'paper B',pB,len(out),'low fill',sum(o['r']<.85 for o in out))
