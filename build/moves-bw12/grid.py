import sys;sys.path.insert(0,'/root/swarm/bw12/scratch')
import pl
from PIL import Image
def grid(bid,steps,bb,out,cols=2,sc=.66):
    fs=[]
    for s in steps:
        f='/root/swarm/bw12/scratch/_%s_%d.png'%(bid,s);pl.draw(bid,s,bb,f,size=11);fs.append(Image.open(f))
    w,h=fs[0].size;rows=(len(fs)+cols-1)//cols;o=Image.new('RGB',(w*cols,h*rows),'white')
    for i,im in enumerate(fs): o.paste(im,((i%cols)*w,(i//cols)*h))
    o=o.resize((int(o.width*sc),int(o.height*sc)));o.save(out,quality=85)
if __name__=='__main__':
    a=sys.argv;grid(a[1],[int(x) for x in a[2].split(',')],[float(v) for v in a[3:7]],a[7],sc=float(a[8]) if len(a)>8 else .66)
