import math,subprocess,os,sys,numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
def load(Z,W,E,S,N,w,h):
    t=lambda lo,la:((lo+180)/360*2**Z,(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*2**Z)
    x0,y0=t(W,N);x1,y1=t(E,S);X=range(int(x0),int(x1)+1);Y=range(int(y0),int(y1)+1);d=f'tiles{Z}';os.makedirs(d,exist_ok=True)
    def g(a):
        f=f'{d}/{a[0]}_{a[1]}.png'
        if not os.path.exists(f): subprocess.run(['curl','-sf','--retry','3','-o',f,f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{a[0]}/{a[1]}.png'],check=True)
    list(ThreadPoolExecutor(16).map(g,[(x,y) for x in X for y in Y]));print(Z,len(X)*len(Y),flush=True)
    M=np.zeros((256*len(Y),256*len(X)),'f4')
    for i,y in enumerate(Y):
        for j,x in enumerate(X):
            a=np.asarray(Image.open(f'{d}/{x}_{y}.png').convert('RGB')).astype('f4');M[i*256:i*256+256,j*256:j*256+256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
    # resample on a plain lat/lng grid, area-averaged
    from scipy.ndimage import gaussian_filter,map_coordinates
    lon=W+(np.arange(w)+.5)/w*(E-W);lat=N-(np.arange(h)+.5)/h*(N-S)
    px=((lon+180)/360*2**Z-X[0])*256-.5;py=np.array([(t(0,a)[1]-Y[0])*256-.5 for a in lat])
    r=(px[1]-px[0]);M=gaussian_filter(M,max(.01,.35*r))
    return map_coordinates(M,np.meshgrid(py,px,indexing='ij'),order=1)
def save(M,f):
    q=np.round((M+100)*10).astype('u2');print(f,M.shape,M.min(),M.max())
    # high byte, low byte in separate rows compresses better than interleaved
    Image.fromarray(np.stack([q>>8,q&255,q*0],-1).astype('u1')).save(f,optimize=True);print(os.path.getsize(f)//1024,'KB')
near=load(14,-78.30,-78.02,39.065,39.295,1200,1280);np.save('data/near.npy',near);save(near,'site/hills.png')
far=load(11,-78.80,-77.60,38.75,39.60,520,472);np.save('data/far.npy',far);save(far,'site/ridges.png')
