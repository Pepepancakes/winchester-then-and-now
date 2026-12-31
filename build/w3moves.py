# Third Winchester (w3) and Rutherford's Farm (rf) in site/battles.js: positions, in-between moments, formations and routes.
# Run from this folder: python3 w3moves.py   (rewrites only those two blocks; step count and order are fixed).
# O(...) reads a line off the Army's 1873 survey (loc/op.jpg pixel units, x north, y east; the same georeference as phases.py).
# "e": 1 marks a position, hour or route that is an estimate between documented ones.
import json,math,io,contextlib,re,sys
import numpy as np
with contextlib.redirect_stdout(io.StringIO()):
    import warp
ERA=json.load(open('site/era.json'))
KX=111320*math.cos(math.radians(39.18))
# The forts were moved to their lidar positions after the survey was fitted; pull survey readings near them along.
FORTS=[((3122,984),(39.2012,-78.1537)),((3240,370),(39.2063,-78.1639))]
def raw(x,y):
    o=warp.fo(np.array([[x,y]],float))[0];return float(warp.inv(o[1])),float(o[0])
SH=[(raw(*s),(t[0]-raw(*s)[0],t[1]-raw(*s)[1])) for s,t in FORTS]
def pt(x,y):
    la,lo=raw(x,y)
    for (fa,fo_),(da,do) in SH:
        w=math.exp(-(((la-fa)*111320)**2+((lo-fo_)*KX)**2)/(2*350**2));la+=da*w;lo+=do*w
    return [round(la,5),round(lo,5)]
def seg(a,b,mn=0):
    dx,dy=(b[1]-a[1])*KX,(b[0]-a[0])*111320
    return [round((a[0]+b[0])/2,5),round((a[1]+b[1])/2,5),round(math.degrees(math.atan2(dy,dx))),max(mn,round(math.hypot(dx,dy)))]
O=lambda x1,y1,x2,y2,mn=0:seg(pt(x1,y1),pt(x2,y2),mn)
I=lambda *a:O(*a,350)        # an infantry division: never drawn shorter than 350 m
Cv=lambda *a:O(*a,220)       # a cavalry brigade
V=lambda *q:[pt(*p) for p in q]
# roads of the survey as stored for the page, to seat marching columns on them
RX=lambda lng:(lng+78.16)*86291.37;RZ=lambda lat:(39.18-lat)*111132
def onroad(la,lo,ln=450):
    x,z=RX(lo),RZ(la);best=None
    for k,r in ERA['roads']:
        for a,b in zip(r,r[1:]):
            ax,az,bx,bz=*a,*b;L=math.hypot(bx-ax,bz-az) or 1;t=max(0,min(1,((x-ax)*(bx-ax)+(z-az)*(bz-az))/L/L));px,pz=ax+(bx-ax)*t,az+(bz-az)*t;d=math.hypot(px-x,pz-z)
            if not best or d<best[0]: best=(d,px,pz,math.degrees(math.atan2(-(bz-az),bx-ax)))
    d,px,pz,ang=best
    return [round(39.18-pz/111132,5),round(px/86291.37-78.16,5),round(ang),ln]
col=lambda x,y,ln=450:onroad(*pt(x,y),ln)          # a column on the nearest road to a survey point
colL=lambda la,lo,ln=450:onroad(la,lo,ln)
def M(p,f=None,e=0,road=0,v=None):
    m={'p':p}
    if v: m['v']=v
    if f: m['f']=f
    if road: m['road']=1
    if e: m['e']=1
    return m
E_=lambda p,f=None,**k:M(p,f,1,**k)
def mid(t,n,**m): return {'t':t,'n':n,'m':m}
def step(t,n,x,m,mids=None,clock=None,off=None):
    s={'t':t,'n':n,'x':x}
    if clock: s['clock']=clock
    if mids: s['mid']=mids
    s['m']=m
    if off: s['off']=off
    return s
P=lambda la,lo,a,l:[la,lo,a,l]
# The Berryville Pike east of the Opequon is off the survey: carry the last stretch of the road on in a straight line.
FORD=(39.17974,-78.07227)
def east(d,ln=450):   # d metres east of the ford along the pike toward Berryville
    a=math.radians(-17);return [round(FORD[0]+d*math.sin(a)/111320,5),round(FORD[1]+d*math.cos(a)/KX,5),-17,ln]

W3={}
W3['note']='Lines with an hour are read from the Army’s survey of 1873, which marks both armies’ positions with the time. Moments in between come from the commanders’ reports. Where the hour, the route or the place is our estimate, the move is marked as one in the data, and the list of sources says so.'
W3['units']={
 'ram':['c','Ramseur'],'rod':['c','Rodes'],'gor':['c','Gordon'],'bre':['c','Breckinridge (Wharton)'],
 'lee':['c','Fitzhugh Lee (Wickham)',1],'pay':['c','Payne',1],'imb':['c','Imboden’s brigade',1],'mcc':['c','McCausland',1],
 'lom':['c','Lomax',1],'jac':['c','W. L. Jackson',1],'joh':['c','Bradley Johnson',1],
 'wil':['u','Wilson',1],'get':['u','Getty (VI Corps)'],'ric':['u','Ricketts (VI Corps)'],'rus':['u','Russell (VI Corps)'],
 'gro':['u','Grover (XIX Corps)'],'dwi':['u','Dwight (XIX Corps)'],'tho':['u','Thoburn (Crook)'],'duv':['u','Duval (Crook)'],
 'cus':['u','Custer',1],'dev':['u','Devin',1],'low':['u','Lowell',1],'sch':['u','Schoonmaker (Averell)',1],'pow':['u','Powell (Averell)',1],
 'cr':['c','Nelson’s guns',2,6],'br':['c','Braxton’s guns',2,12],'bz':['c','Breathed’s guns',2,8],'cg':['c','Gordon’s guns',2,6],'co':['c','Rodes’s guns',2,8],'ch':['c','Chapman’s guns',2,4],'cl':['c','Last-line guns',2,8],
 'tk':['u','Tompkins’s guns',2,24],'xg':['u','XIX Corps guns',2,4],'dp':['u','Du Pont’s guns',2,18]}
# ---- about 2 a.m.: where everyone started ----
SEIV=pt(6372,5050)                                   # Seivers' (Ridgway's) Ford on the survey
LOCKE=[SEIV[0]+.0105,SEIV[1]+.0125]                  # Locke's Ford: the survey only says "1 mile" along the road north-east
W3['from']={
 'wil':E_(east(250,400),'col'),
 'get':E_(east(3200),'col'),'ric':E_(east(3900),'col'),'rus':E_(east(4600),'col'),
 'gro':E_(east(5600),'col'),'dwi':E_(east(6400),'col'),
 'low':E_(P(SEIV[0]-.0012,SEIV[1]+.0125,10,300),'col'),'dev':E_(P(SEIV[0]-.0030,SEIV[1]+.0190,10,300),'col'),'cus':E_(P(LOCKE[0]-.001,LOCKE[1]+.0120,10,300),'col'),
 'ram':M(O(2700,2945,2920,2900)),'rod':M(O(6440,2310,6440,2372,350)),'gor':M(O(6115,2540,6115,2620,350)),'bre':M(O(6400,2520,6470,2520,350)),
 'imb':M(Cv(6535,2172,6535,2262)),'mcc':E_(Cv(6385,4955,6520,4905)),'joh':E_(Cv(3400,2392,3500,2408)),
 'cr':M(P(39.18837,-78.12051,89,81))}
ph=[]
# ---- 0: 5 a.m. ----
ph.append(step('5 a.m.','Early is spread thin','Wilson’s cavalry crosses the Opequon in the dark and rides up the Berryville Canyon. Only Ramseur’s division stands between Sheridan and the town. The rest of Early’s infantry is more than three miles north, around Stephenson’s Depot.',
 dict(wil=M(I(2770,3095,2990,3060),road=1),
      get=E_(east(150),'col'),ric=E_(east(900),'col'),rus=E_(east(1650),'col'),gro=E_(east(2500),'col'),dwi=E_(east(3300),'col'),
      low=E_(Cv(6395,5085,6470,5105)),dev=E_(P(SEIV[0]-.0006,SEIV[1]+.0035,10,300),'col'),cus=E_(P(LOCKE[0],LOCKE[1]+.0012,95,250)),
      mcc=M(Cv(6385,4955,6520,4905))),
 [mid('About 2 a.m.','Wilson fords the Opequon',wil=M(col(3210,5330,400),'col')),
  mid('About 4:30 a.m.','Up the canyon in the dark',wil=E_(col(3150,4000,400),'col'))],clock=[2,5]))
# ---- 1: 9 a.m. ----
ph.append(step('9 a.m.','A traffic jam in the canyon','Sheridan pushes two whole corps and their wagons up one narrow road. The delay lasts for hours, and it gives Early time to call Rodes and Gordon south. Wilson shifts to the Senseny Road, and Breckinridge blocks Merritt near the creek.',
 dict(get=E_(I(2560,3130,2885,3100)),ric=E_(col(3068,3420),'col',road=1),rus=E_(col(3100,3800),'col',road=1),
      gro=E_(col(3305,4480),'col',road=1),dwi=E_(col(3217,5255),'col',road=1),
      tho=E_(P(FORD[0]+.0045,FORD[1]+.0045,45,300),'col'),duv=E_(P(FORD[0]+.0085,FORD[1]+.0090,45,300),'col'),
      wil=E_(Cv(2370,3260,2570,3140)),
      rod=E_(col(4720,1570),'col',road=1),gor=E_(col(5560,1900),'col',road=1),
      bre=M(I(6275,4768,6490,4772),road=1),
      low=E_(Cv(6330,5000,6420,4985)),cus=E_(P(LOCKE[0]+.0005,LOCKE[1]-.0035,95,250)),dev=E_(Cv(6395,5085,6470,5105))),
 [mid('About 6 a.m.','The infantry reaches the ford at daylight',get=E_(col(3200,5405),'col'),ric=E_(east(300),'col'),rus=E_(east(1000),'col'),gro=E_(east(1800),'col'),dwi=E_(east(2600),'col'),
      low=E_(Cv(6350,5040,6410,5020),'skirm'),cus=E_(P(LOCKE[0]+.0003,LOCKE[1]-.0012,95,250),'skirm')),
  mid('About 7:30 a.m.','Wagons block the road',get=E_(col(3145,4000),'col'),ric=E_(col(3305,4480),'col'),rus=E_(col(3220,5105),'col'),gro=E_(east(200),'col'),dwi=E_(east(1000),'col'),
      rod=E_(col(5800,2090),'col'),gor=E_(col(6200,2250),'col'),bre=E_(col(6050,3600),'col'))],clock=[5,9]))
# ---- 2: 11:40 a.m. ----
ph.append(step('11:40 a.m.','The signal gun','The Union line finally steps off. The VI Corps drives up both sides of the Berryville Pike at Ramseur, and the XIX Corps goes through the First Woods toward Gordon. Rodes has just arrived between them.',
 dict(get=M(I(2530,3095,2885,3090)),ric=M(I(2900,3090,3110,3085)),rus=M(I(2790,3262,3030,3262)),
      gro=M(I(3105,3085,3370,3105)),dwi=M(I(3235,3290,3400,3290)),
      tho=M(P(*col(3250,5300)[:2],-7,300),'col'),duv=M(P(*col(3250,5375)[:2],-7,300),'col'),
      wil=M(Cv(1455,3325,1650,3275),v=V((2250,3400),(1850,3330))),
      ram=M(O(2400,2345,2725,2350)),
      rod=M(I(2862,2172,3040,2175),v=V((4000,1150),(3450,1750),(3080,2080)),e=1),
      gor=M(I(3275,2137,3537,2243),v=V((4000,1150),(3600,1750),(3450,2100)),e=1),
      joh=E_(Cv(1995,2318,2085,2305),v=V((2900,2250),(2300,2250))),
      lee=M(Cv(4120,2205,4210,2305)),pay=E_(Cv(4020,2330,4020,2440)),
      lom=M(Cv(1220,2745,1420,2655)),jac=M(Cv(1450,2292,1590,2180)),
      dev=M(Cv(6415,4650,6415,4742)),low=E_(Cv(6340,4850,6340,4960)),cus=E_(P(SEIV[0]+.0085,SEIV[1]-.0040,95,250)),
      cr=M(P(39.18496,-78.1332,85,127),'limber'),br=M(P(39.19885,-78.13672,60,175)),bz=M(P(39.20643,-78.12159,-21,112)),cg=M(P(39.20266,-78.12735,41,110)),co=M(P(39.19176,-78.12973,53,112)),tk=M(P(39.18745,-78.11518,63,97))),
 [mid('About 10 a.m.','Rodes comes up on Ramseur’s left',get=M(I(2530,3095,2885,3090)),ric=E_(I(2900,3100,3110,3095)),rus=E_(col(3068,3420),'col'),gro=E_(col(3140,4100),'col'),dwi=E_(col(3305,4480),'col'),
      tho=E_(col(3200,5405,300),'col'),duv=E_(P(FORD[0]+.0012,FORD[1]+.0015,45,300),'col'),
      wil=E_(Cv(2000,3380,2180,3350),'col'),ram=M(O(2400,2345,2725,2350)),cr=M(P(39.18496,-78.1332,85,127),'limber'),
      rod=E_(I(2900,2060,3080,2060)),gor=E_(P(*pt(3900,1250),-40,400),'col')),
  mid('About 11 a.m.','The XIX Corps forms in the First Woods',rus=E_(I(2790,3270,3030,3270)),gro=E_(I(3105,3120,3370,3160)),dwi=E_(col(3068,3420),'col'),
      gor=E_(I(3300,2080,3520,2150)),tho=M(P(*col(3250,5300)[:2],-7,300),'col'),duv=M(P(*col(3250,5375)[:2],-7,300),'col'))],clock=[9,11.67]))
# ---- 3: about 12:30 ----
ph.append(step('About 12:30','A gap opens','The VI Corps breaks Ramseur back past the Dinkle Barn, but the Union line stretches and splits. Rodes’s division charges into the opening. Rodes is killed as it goes in. Russell brings up the Union reserve to close the hole, and he is killed too.',
 dict(get=M(I(2130,2525,2410,2445)),ric=E_(I(2450,2470,2660,2560)),rus=E_(I(2760,2560,2990,2530)),
      gro=E_(I(3120,2700,3390,2760),'rout'),dwi=E_(I(3060,2620,3390,2700)),
      ram=E_(O(2380,2260,2700,2250)),rod=E_(I(2800,2400,3040,2410)),gor=E_(I(3230,2330,3500,2400)),
      bre=M(I(5755,3515,6070,3530),road=1),mcc=E_(Cv(5825,3390,5920,3428)),
      dev=E_(Cv(6150,4150,6230,4200),'col'),low=E_(Cv(6230,4330,6300,4400),'col'),cus=E_(P(SEIV[0]+.0100,SEIV[1]-.0140,95,250),'col'),
      sch=E_(colL(39.2440,-78.1067,300),'col'),pow=E_(colL(39.2418,-78.1084,300),'col')),
 [mid('About noon','The VI Corps reaches the Dinkle Barn',get=E_(I(2130,2525,2410,2445)),ric=M(I(2435,2380,2720,2376)),rus=E_(I(2780,2960,3020,2930)),
      gro=E_(I(3150,2480,3480,2520)),dwi=E_(I(3140,2900,3400,2930)),
      ram=E_(O(2380,2260,2700,2250)),gor=E_(I(3300,2060,3530,2120)),rod=M(I(2862,2172,3040,2175))),
  mid('About 12:15','Rodes and Gordon strike back',gro=E_(I(3150,2560,3460,2600),'rout'),gor=E_(I(3250,2250,3510,2320)),rod=E_(I(2830,2330,3060,2345)),
      ric=E_(I(2440,2400,2680,2450)),rus=E_(I(2780,2760,3010,2720)),dwi=E_(I(3100,2700,3400,2760)))],clock=[11.67,12.5]))
# ---- 4: 1 to 3 p.m. ----
DUVR=V((3110,3480),(3420,3465),(3620,3200),(3830,2900),(3880,2650))   # by the factory crossing of Red Bud Run, then up the north bank
ph.append(step('1 to 3 p.m.','A lull, and a flank march','Both sides are worn out and hold their lines. Sheridan sends for Crook, who puts one division in the First Woods and slips the other across Red Bud Run. To the north, Merritt and Averell join up near Stephenson’s Depot while Breckinridge pulls back toward town.',
 dict(get=M(I(2130,2525,2410,2445)),ric=M(I(2510,2540,2720,2465)),rus=M(I(2770,2450,2960,2415)),
      dwi=M(I(3020,2610,3390,2705)),gro=M(I(3175,2812,3390,2815)),
      rod=M(I(2862,2172,3040,2175)),gor=M(I(3275,2137,3537,2243)),ram=M(O(2400,2345,2725,2350)),
      tho=M(I(3555,2695,3630,2770),v=V((3350,3350),(3480,3000))),duv=M(I(3845,2410,3925,2535),v=DUVR,e=1),
      cus=M(Cv(4915,1510,4915,1660),road=1),low=M(Cv(4898,1680,4925,1775),road=1),dev=M(Cv(4820,1845,4835,1955)),
      pow=M(Cv(5020,1240,5020,1340)),sch=M(Cv(5070,1195,5070,1290)),
      lee=M(Cv(4520,1440,4645,1370)),pay=E_(Cv(4432,1485,4520,1440)),imb=M(Cv(4572,1120,4572,1205)),mcc=E_(Cv(4660,1520,4700,1620)),
      bre=E_(I(4000,1330,4100,1420),v=V((5700,2300),(5000,1750))),
      wil=M(Cv(1340,3000,1470,2930),road=1),lom=E_(Cv(1250,2660,1420,2580)),
      tk=M(P(39.18757,-78.12213,62,315),'limber'),xg=E_(P(39.19722,-78.12134,52,78))),
 [mid('About 1 p.m.','Upton drives Rodes’s men back to the woods',rus=E_(I(2790,2470,2990,2440)),rod=E_(I(2850,2250,3050,2260)),gor=E_(I(3260,2200,3530,2290)),gro=E_(I(3175,2812,3390,2815)),dwi=E_(I(3020,2610,3390,2705)),ric=E_(I(2510,2540,2720,2465)),ram=E_(O(2400,2345,2725,2350)),
      tho=M(col(3140,4100,300),'col'),duv=M(col(3315,4680,300),'col'),
      dev=M(Cv(5990,3645,6085,3718)),low=M(Cv(5985,3765,6040,3830)),cus=M(Cv(6440,2850,6600,2850)),
      bre=E_(col(5500,1880),'col'),mcc=E_(Cv(5600,2600,5650,2700)),imb=E_(Cv(5800,1900,5800,2000))),
  mid('About 2 p.m.','Crook’s men clear the canyon',tho=M(I(3258,3432,3350,3485)),duv=E_(col(3068,3420,300),'col'),
      cus=M(Cv(5775,2078,5805,2195)),dev=M(Cv(5750,2200,5750,2297)),low=M(Cv(5735,2295,5775,2345)),
      pow=M(Cv(5880,1750,5880,1855)),sch=M(Cv(5930,1622,5930,1700)),
      mcc=M(Cv(5380,2075,5380,2170)),imb=E_(Cv(5310,1790,5380,1712)),lee=E_(Cv(4700,1500,4800,1420),v=V((4300,1500))),pay=E_(Cv(4620,1560,4700,1500),v=V((4250,1560))),
      bre=E_(col(4700,1560),'col'))],clock=[12.5,15],off=['bz','co','joh']))
# ---- 5: 3 p.m. ----
ph.append(step('3 to 4 p.m.','Crook hits the flank','Duval’s men wade the marsh along Red Bud Run and come in on Gordon’s left while Thoburn charges out of the First Woods. At the same time two divisions of cavalry come down the Martinsburg Pike and scatter Fitzhugh Lee’s horsemen.',
 dict(duv=E_(I(3700,2060,3640,1930)),tho=E_(I(3420,2330,3580,2340)),
      gor=E_(I(3230,2080,3440,2050)),dwi=E_(I(3040,2330,3330,2370)),gro=E_(I(3100,2500,3380,2560)),rus=M(I(2975,2285,3150,2280)),
      cus=E_(Cv(3995,1010,3995,1125)),low=E_(Cv(3900,1177,3872,1275)),dev=M(Cv(3862,1457,3868,1560)),
      pow=E_(Cv(4085,690,4110,787)),sch=E_(Cv(4130,630,4190,690)),
      pay=E_(Cv(4058,1167,4050,1262)),lee=E_(Cv(3700,1000,3760,1100),'rout'),imb=E_(Cv(3950,620,3950,720),'rout'),mcc=E_(Cv(3800,1250,3800,1350),'rout'),
      bre=E_(I(3300,1420,3420,1560)),
      dp=M(P(39.20695,-78.12357,107,152))),
 [mid('3:30 p.m.','Duval faces the creek at Hackwood',duv=M(I(3850,2195,3895,2040),v=V((3880,2330))),tho=M(I(3555,2695,3630,2770)),rus=M(I(2975,2285,3150,2280)),
      cus=E_(Cv(4420,1280,4420,1400)),low=E_(Cv(4400,1420,4400,1520)),dev=E_(Cv(4350,1600,4350,1700)),pow=E_(Cv(4520,960,4520,1060)),sch=E_(Cv(4560,880,4560,960)),
      lee=E_(Cv(4250,1230,4330,1130),'rout'),pay=E_(Cv(4200,1330,4260,1250)),dp=M(P(39.20695,-78.12357,107,152),'limber'))],clock=[15,16],off=['cg']))
# ---- 6: 4:30 p.m. ----
ph.append(step('4:30 p.m.','Bent back into an L','Early pulls his line in around the edge of town, one side facing east and the other facing north. Lee’s cavalry is gone from the pike, and Merritt is at Red Bud Run with nothing but open field ahead.',
 dict(bre=M(I(3128,1361,3111,1861)),gor=M(O(2975,1893,3110,1893)),rod=M(I(2760,1830,2950,1890)),ram=M(O(2311,1811,2680,1835)),
      get=M(I(2000,2135,2300,2130)),ric=M(I(2345,2130,2630,2127)),rus=M(I(2650,2125,2800,2108)),dwi=M(I(2930,1952,3160,1957)),gro=E_(I(2990,2070,3230,2075)),
      tho=M(I(3250,1781,3455,1663)),duv=M(I(3494,1705,3675,1561)),
      cus=E_(Cv(3995,1010,3995,1125)),low=E_(Cv(3900,1177,3872,1275)),dev=M(Cv(3862,1457,3868,1560)),
      pow=E_(Cv(4085,690,4110,787)),sch=E_(Cv(4130,630,4190,690)),
      pay=M(Cv(2930,1085,2930,1155)),lee=E_(Cv(2795,570,2795,720)),
      lom=M(Cv(545,2120,690,2122)),
      cr=M(P(39.1877,-78.1431,65,131),'limber'),ch=M(P(39.2012,-78.1537,-20,55))),
 [mid('About 4 p.m.','Payne’s riders make a stand by Fort Collier',pay=M(Cv(2930,1085,2930,1155)),gor=E_(I(3080,1960,3300,1990)),bre=E_(I(3128,1361,3111,1861)),tho=E_(I(3330,2080,3500,2020)),duv=E_(I(3560,1900,3700,1760)))],clock=[16,16.5],off=['br','xg','imb','mcc','jac']))
# ---- 7: 5 p.m. ----
STAR=(39.2063,-78.1639)
ph.append(step('5 p.m.','The great cavalry charge','Merritt’s brigades ride over Fort Collier and into the end of Breckinridge’s line. One of Averell’s brigades, under James Schoonmaker, takes Star Fort on the ridge. The infantry presses in from the east at the same moment, and Early’s last line comes apart.',
 dict(low=M(Cv(3112,1050,3112,1108)),cus=M(Cv(3052,1112,3052,1222)),dev=M(Cv(3128,1122,3128,1232)),
      sch=M(P(STAR[0]-.0006,STAR[1]+.0019,120,220)),pow=M(Cv(3040,340,3040,485)),
      duv=M(I(3152,1294,3145,1530)),tho=M(I(3144,1550,3136,1790)),
      dwi=M(I(3172,2052,3355,1917)),gro=M(I(3205,2127,3380,1995)),
      get=M(I(1960,1735,2240,1735)),ric=M(I(2270,1735,2585,1735)),rus=M(I(2640,1733,3000,1718)),
      ram=M(I(2050,1272,2225,1290)),rod=M(I(2260,1297,2700,1300)),gor=M(O(2795,1085,2790,1245)),bre=M(O(2820,900,2805,1080)),
      lee=M(Cv(2795,570,2795,720)),pay=E_(Cv(2815,368,2745,462)),
      wil=M(Cv(1265,2460,1360,2415),road=1),lom=E_(Cv(700,1900,800,1830)),
      cr=M(P(39.18815,-78.15388,53,91),'limber'),cl=M(P(*pt(2765,1265),117,138)),dp=M(P(*pt(3150,1262),-31,80),'limber'),tk=M(P(39.18786,-78.14554,68,146),'limber')),
 [mid('About 4:45 p.m.','The cavalry forms for the charge',cus=M(Cv(3355,795,3355,895)),dev=M(Cv(3335,1145,3335,1252)),low=E_(Cv(3390,930,3390,1030)),
      pow=M(Cv(3200,640,3230,560)),sch=M(Cv(3270,610,3300,540)),
      bre=M(I(3128,1361,3111,1861)),pay=E_(Cv(2880,760,2800,760),'rout'))],clock=[16.5,17]))
# ---- 8: dusk ----
ph.append(step('Dusk','Through the streets','Early’s army streams through Winchester and south on the Valley Pike. Lomax holds Wilson off long enough to keep the road open. Fighting stops with the dark, and the Confederates never hold the town again.',
 dict(gor=E_(colL(39.137,-78.191,350),'col',road=1),bre=E_(colL(39.1435,-78.1898,350),'col',road=1),rod=E_(colL(39.15,-78.1882,350),'col',road=1),
      ram=E_(P(39.1575,-78.1866,-20,350),road=1),
      lee=E_(P(39.1655,-78.188,60,250),v=[[39.185,-78.177]]),pay=E_(P(39.1700,-78.1905,60,220),v=[[39.190,-78.178]]),
      lom=M(Cv(545,1640,640,1560)),wil=M(Cv(420,2020,510,1950),v=V((1100,2700),(600,2500))),
      get=E_(I(1650,1200,1950,1200)),ric=E_(I(1960,1130,2180,1110)),rus=E_(I(2200,1060,2420,1040)),
      dwi=E_(I(2500,1300,2800,1300)),gro=E_(I(2600,1500,2850,1500)),
      tho=E_(colL(39.1645,-78.1822,300),'col',road=1),duv=E_(colL(39.1690,-78.1760,300),'col',road=1),
      cus=E_(Cv(2000,700,2100,675)),dev=E_(Cv(2110,672,2200,650)),low=E_(Cv(2230,780,2320,760)),sch=E_(Cv(2300,300,2400,280)),pow=E_(Cv(2410,278,2500,260))),
 [mid('About 5:30 p.m.','Ramseur holds the cemetery hill while the rest break',ram=M(I(2050,1272,2225,1290)),rod=E_(P(39.1838,-78.1600,-20,350),'rout'),gor=E_(P(39.1880,-78.1640,-20,300),'rout'),bre=E_(P(39.1915,-78.1660,-20,300),'rout'),
      get=E_(I(1960,1500,2240,1500)),ric=E_(I(2270,1500,2585,1500)),rus=E_(I(2640,1480,3000,1460)),tho=E_(I(3000,1100,3000,1300)),duv=E_(I(2950,900,2950,1090)),
      cus=E_(Cv(2700,1000,2700,1110)),dev=E_(Cv(2800,1150,2800,1260)),low=E_(Cv(2880,1010,2880,1070)),
      wil=E_(Cv(830,2500,895,2425)),lom=E_(Cv(600,1800,700,1740)))],clock=[17,18.5],off=['cr','ch','cl']))
W3['ph']=ph

# ---------------- Rutherford's Farm, July 20, 1864: written accounts only, so every line is an estimate ----------------
RF={'note':'Accounts disagree on the hour of the main fight, so the later steps have no clock time. Unit lines are sketched from written accounts, so read them as approximate. Which brigade stood where follows the battlefield markers.',
 'units':{'cav':['c','Vaughn and Jackson',1],'lew':['c','Lewis (Ramseur)'],'jon':['c','Johnston (Ramseur)'],'lil':['c','Lilley (Ramseur)'],'inf':['u','Duval’s infantry'],'hor':['u','Averell’s right-flank cavalry',1],'hl':['u','Averell’s left-flank cavalry',1],'vg':['c','Vaughn’s guns',2,4],'ag':['u','Averell’s guns',2,12]}}
pk=lambda la,lo,ln=350:onroad(la,lo,ln)
RF['from']={'inf':E_(pk(39.2420,-78.1085),'col'),'hor':E_(pk(39.2440,-78.1066,300),'col'),'hl':E_(pk(39.2395,-78.1092,300),'col'),'ag':E_(pk(39.2430,-78.1075,200),'limber'),
 'lew':E_(pk(39.2040,-78.1541),'col'),'jon':E_(pk(39.2022,-78.1553),'col'),'lil':E_(pk(39.2002,-78.1563),'col')}
RF['ph']=[
 step('11 a.m.','Guns at Stephenson’s Depot','Averell has been skirmishing down the pike since nine. Confederate cavalry, fighting on foot with artillery behind them, stops him near the depot.',
  dict(cav=E_(P(39.2255,-78.1255,-40,500),'skirm'),inf=E_(P(39.233,-78.116,-40,500),road=1),hor=E_(P(39.2362,-78.1195,-40,300),road=1),hl=E_(P(39.2318,-78.1105,-40,300),road=1),vg=E_(P(39.2222,-78.1283,-40,70)),ag=E_(P(39.2321,-78.1176,-40,200),road=1))),
 step('Afternoon','Ramseur marches out','Early told Ramseur to stay behind Winchester’s defenses. Ramseur goes forward anyway, hoping to catch the Union column by surprise.',
  dict(jon=E_(pk(39.2150,-78.1437),'col',road=1),lew=E_(pk(39.2128,-78.1470),'col',road=1),lil=E_(pk(39.2108,-78.1495),'col',road=1)),
  [mid('About 4 p.m.','Ramseur hears firing and starts north',jon=E_(pk(39.2085,-78.1513),'col'),lew=E_(pk(39.2068,-78.1523),'col'),lil=E_(pk(39.2050,-78.1535),'col'))]),
 step('The clash','A volley, then the flank','Ramseur’s line checks the first attack. But the Union right reaches past his left, and infantry and cavalry fold it up before his men have finished forming.',
  dict(lew=E_(P(39.2215,-78.1348,-52,280),'rout'),jon=E_(P(39.2196,-78.1300,-40,300)),lil=E_(P(39.2182,-78.1338,-45,280)),cav=E_(P(39.2170,-78.1262,-45,300)),
       inf=E_(P(39.2235,-78.1292,-45,560)),hor=E_(P(39.2238,-78.1385,35,300),v=[[39.2290,-78.1370]]),hl=E_(P(39.2212,-78.1235,-45,280)),ag=E_(P(39.2262,-78.1262,-45,200),'limber')),
  [mid('','Both lines form across the pike',jon=E_(P(39.2208,-78.1297,-40,300)),lew=E_(P(39.2233,-78.1335,-40,300)),lil=E_(pk(39.2172,-78.1392),'col'),cav=E_(P(39.2185,-78.1262,-40,300)),
       inf=E_(P(39.2262,-78.1262,-45,600)),hor=E_(P(39.2300,-78.1310,-45,300)),hl=E_(P(39.2232,-78.1208,-45,280)),ag=E_(P(39.2275,-78.1246,-45,200)))]),
 step('Evening','Four guns and 300 men','The Confederate line breaks and runs for Winchester, leaving four guns and nearly 300 prisoners. Averell doesn’t chase them into the town, and Early pulls everything south to Fisher’s Hill.',
  dict(lew=E_(P(39.2005,-78.1560,50,250),'rout',road=1),jon=E_(P(39.1990,-78.1572,50,250),'rout',road=1),lil=E_(P(39.2022,-78.1548,50,250),'rout',road=1),cav=E_(P(39.203,-78.15,50,300),'rout'),
       inf=E_(P(39.2195,-78.1335,-45,500)),hor=E_(P(39.2195,-78.1405,-45,300)),hl=E_(P(39.2165,-78.1290,-45,280))),off=['vg'])]

def js(o): return json.dumps(o,ensure_ascii=False)
def block(k,b):
    s=f'  {k}: {{note: {js(b["note"])},\n    units: {js(b["units"])},\n'
    if b.get('from'): s+=f'    from: {js(b["from"])},\n'
    return s+'    ph: [\n'+',\n'.join('      '+js(p) for p in b['ph'])+'\n    ]},\n'
if __name__=='__main__':
    src=open('site/battles.js').read()
    for k,b,nxt in (('w3',W3,'w2'),('rf',RF,'dep63')):
        a=src.index(f'\n  {k}: {{')+1;z=src.index(f'\n  {nxt}: {{')+1;src=src[:a]+block(k,b)+src[z:]
    open('site/battles.js','w').write(src);print('written',len(src))
