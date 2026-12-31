# crop of Hotchkiss's georeferenced map with a lat/lng grid: hv.py out lat0 lng0 lat1 lng1 [scale]
import sys
from PIL import Image,ImageDraw
B=[[39.107038,-78.262790],[39.256706,-78.047233]]
im=Image.open('/root/swarm/bw12/site/hotchkiss1863.webp').convert('RGB');W,H=im.size
def px(la,ln): return ((ln-B[0][1])/(B[1][1]-B[0][1])*W,(B[1][0]-la)/(B[1][0]-B[0][0])*H)
def crop(la0,ln0,la1,ln1,sc=1,grid=0.005):
    x0,y1=px(la0,ln0);x1,y0=px(la1,ln1)
    c=im.crop((int(x0),int(y0),int(x1),int(y1)));c=c.resize((int(c.width*sc),int(c.height*sc)),Image.LANCZOS)
    d=ImageDraw.Draw(c)
    f=lambda la,ln:((px(la,ln)[0]-int(x0))*sc,(px(la,ln)[1]-int(y0))*sc)
    import math
    la=math.ceil(la0/grid)*grid
    while la<la1:
        d.line([f(la,ln0),f(la,ln1)],fill=(0,90,200),width=1);d.text((2,f(la,ln0)[1]),'%.3f'%la,fill=(0,0,200));la+=grid
    ln=math.ceil(ln0/grid)*grid
    while ln<ln1:
        d.line([f(la0,ln),f(la1,ln)],fill=(0,90,200),width=1);d.text((f(la0,ln)[0],2),'%.3f'%ln,fill=(0,0,200));ln+=grid
    return c,d,f
if __name__=='__main__':
    a=sys.argv;c,d,f=crop(*map(float,a[2:6]),sc=float(a[6]) if len(a)>6 else 1,grid=float(a[7]) if len(a)>7 else 0.005);c.save(a[1],quality=88)
