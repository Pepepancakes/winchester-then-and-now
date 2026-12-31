import pyarrow.fs as fs,pyarrow.dataset as ds,math,json
from pyarrow import compute as pc
from shapely import wkb
s=fs.S3FileSystem(anonymous=True,region='us-west-2');d=ds.dataset('overturemaps-us-west-2/release/2026-12-16.0/theme=buildings/type=building/',filesystem=s)
b=(-78.1765,39.1735,-78.1550,39.1945);X=lambda n:pc.field('bbox',n);K=86291.37
t=d.to_table(columns=['geometry'],filter=(X('xmin')<b[2])&(X('xmax')>b[0])&(X('ymin')<b[3])&(X('ymax')>b[1]))
o=[]
for r in t.to_pylist():
    g=wkb.loads(r['geometry']);g=max(g.geoms,key=lambda q:q.area) if g.geom_type=='MultiPolygon' else g
    o.append([[round((x+78.16)*K,1),round((39.18-y)*111132,1)] for x,y in g.exterior.coords])
json.dump(o,open('data/foot.json','w'));print(len(o))
