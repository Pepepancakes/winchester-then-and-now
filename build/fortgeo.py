# metres in the map's own grid <-> UTM 17N pixels of the 2020 USGS 1 m survey windows
import rasterio.warp as W,json,numpy as np
K=86291.37;KZ=111132
ORG={'star':(744855-130,4343469+130),'collier':(745794-150,4343032+150)}
def loc(n,pts):
    e=[ORG[n][0]+p[0] for p in pts];y=[ORG[n][1]-p[1] for p in pts];lo,la=W.transform('EPSG:26917','EPSG:4326',e,y);return [[round((a+78.16)*K,1),round((39.18-b)*KZ,1)] for a,b in zip(lo,la)]
def px(n,pts):
    lo=[p[0]/K-78.16 for p in pts];la=[39.18-p[1]/KZ for p in pts];e,y=W.transform('EPSG:4326','EPSG:26917',lo,la);return [[a-ORG[n][0],ORG[n][1]-b] for a,b in zip(e,y)]
