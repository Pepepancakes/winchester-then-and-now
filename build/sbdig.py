# collects the small marks in the corners of each traced building, to read the story counts
import json,numpy as np,cv2,sys
X=[];I=[]
for k in (2,3,4,5,6):
    a=cv2.imread(f'sbw/s{k}.png',0);g=json.load(open(f'sbw/g{k}.json'))
    for i,o in enumerate(g):
        p=np.array(o['p']);x0,y0=p.min(0);x1,y1=p.max(0)
        if x1-x0>1500 or y1-y0>1500 or x0<150 or y0<60 or x1>6420: continue
        m=np.zeros((y1-y0+1,x1-x0+1),np.uint8);cv2.fillPoly(m,[p-[x0,y0]],1);m=cv2.erode(m,np.ones((5,5),np.uint8))
        w=a[y0:y1+1,x0:x1+1];ink=((w<158)&(m>0)).astype(np.uint8);n,lb,st,c=cv2.connectedComponentsWithStats(ink,connectivity=8)
        for j in range(1,n):
            x,y,ww,hh,ar=st[j]
            if not(20<=hh<=44 and 3<=ww<=34 and ar>45): continue
            cy,cx=c[j][1],c[j][0];d=min(np.hypot(cx-u+x0,cy-v+y0) for u,v in p)
            if d>70: continue
            s=(lb[y:y+hh,x:x+ww]==j).astype(np.float32);b=np.zeros((28,28),np.float32);f=26/max(hh,ww);t=cv2.resize(s,(max(1,int(ww*f)),max(1,int(hh*f))),interpolation=cv2.INTER_AREA);b[14-t.shape[0]//2:14-t.shape[0]//2+t.shape[0],14-t.shape[1]//2:14-t.shape[1]//2+t.shape[1]]=t
            X.append(b);I.append((k,i,x+x0,y+y0,ww,hh,round(d)))
X=np.array(X);np.savez('sbw/dig.npz',X=X,I=np.array(I));print(len(X))
F=np.array([cv2.GaussianBlur(x,(5,5),0).ravel() for x in X],np.float32);cv2.setRNGSeed(1)
_,l,cen=cv2.kmeans(F,40,None,(3,60,.01),3,cv2.KMEANS_PP_CENTERS);l=l.ravel();np.save('sbw/lab.npy',l)
S=np.zeros((40*32,16*32+60),np.uint8)
for q in range(40):
    ix=np.where(l==q)[0];d=((F[ix]-cen[q])**2).sum(1);ix=ix[np.argsort(d)];ix=ix[np.linspace(0,len(ix)-1,min(16,len(ix))).astype(int)]
    cv2.putText(S,f'{q}:{(l==q).sum()}',(0,q*32+20),0,.45,255,1)
    for z,i in enumerate(ix): S[q*32+2:q*32+30,60+z*32:88+z*32]=X[i]*255
cv2.imwrite('sbw/dig.png',np.hstack([S[:640],S[640:]]))
