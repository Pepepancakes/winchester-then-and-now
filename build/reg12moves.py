# First Kernstown (k1) and First Winchester (w1) in site/battles.js: brigades split into regiments and batteries.
# Run from this folder: python3 reg12moves.py   (rewrites only the units and moves of those two blocks; every step and its text stay).
# H(...) reads a line off Hotchkiss's map of the battle (loc.gov/item/99446755; pixels of the scan shown 1492 wide, as scratch/hk.py).
# cut(...) divides a brigade's line among its regiments: the brigade's place is the source's, the order inside it is ours, so those carry "e": 1
# unless the map numbers the regiments there.
import json,math,sys,re
sys.path.insert(0,'scratch');from hk import ll
r5=lambda v:round(v,5)
X=lambda lng:(lng+78.16)*86291.37;Z=lambda lat:(39.18-lat)*111132
def LL(x,z): return [r5(39.18-z/111132),r5(x/86291.37-78.16)]
def S(xa,za,xb,zb,mn=0): return LL((xa+xb)/2,(za+zb)/2)+[round(math.degrees(math.atan2(-(zb-za),xb-xa))),max(mn,round(math.hypot(xb-xa,zb-za)))]
def XZ(x,y): la,lo=ll(x,y);return X(lo),Z(la)
def H(x1,y1,x2,y2,mn=0): return S(*XZ(x1,y1),*XZ(x2,y2),mn)
def vh(*q): return [[r5(a) for a in ll(x,y)] for x,y in q]
def vm(*q): return [LL(x,z) for x,z in q]
def U(p,f=None,v=None,road=0,e=0):
    o={'p':p}
    if v: o['v']=v
    if f: o['f']=f
    if road: o['road']=1
    if e: o['e']=1
    return o
def cut(p,ids,w=None,gap=12,f=None,e=1,v=None,road=0,mn=40):
    """Divide the line p among ids (first id at the line's start: its left end as the angle runs). w: relative lengths."""
    w=w or [1]*len(ids);a=math.radians(p[2]);dx,dz=math.cos(a),-math.sin(a);x,z=X(p[1]),Z(p[0]);L=p[3];x0,z0=x-dx*L/2,z-dz*L/2
    tot=sum(w);out={};t=0
    for i,k in zip(ids,w):
        l=L*k/tot;c=t+l/2;out[i]=U(LL(x0+dx*c,z0+dz*c)+[p[2],max(mn,round(l-gap))],f,v,road,e);t+=l
    return out
def along(p,ids,f='col',e=1,v=None,road=0,ln=None):
    """A column: the units one behind another along the line p, first id at its head (the end the angle points to)."""
    o=cut(p,ids[::-1],gap=10,f=f,e=e,v=v,road=road)
    if ln:
        for q in o.values(): q['p'][3]=ln
    return o
def load(bid):
    L=open('site/battles.js').read().split('\n');i=next(k for k,l in enumerate(L) if l.startswith('  %s: {'%bid))
    assert L[i+2].strip()=='ph: [';ph=[];k=i+3
    while L[k].strip()!=']},': ph.append(json.loads(L[k].strip().rstrip(',')));k+=1
    return L,i,ph
def save(bid,note,units,steps):
    L,i,old=load(bid);assert len(old)==len(steps),(len(old),len(steps))
    L[i]='  %s: {note: %s,'%(bid,json.dumps(note,ensure_ascii=False));L[i+1]='    units: '+json.dumps(units,ensure_ascii=False)+','
    for j,s in enumerate(steps):
        new={q:old[j][q] for q in ('t','n','x')}
        for q in ('clock','mid','m','off'):
            if q in s: new[q]=s[q]
        L[i+3+j]='      '+json.dumps(new,ensure_ascii=False)+(',' if j<len(steps)-1 else '')
    open('site/battles.js','w').write('\n'.join(L))
    n=e=0
    for s in steps:
        for m in [s['m']]+[q['m'] for q in s.get('mid',[])]:
            for u in m.values(): n+=1;e+=u.get('e',0)
    print(bid,len(units),'units',n,'positions',e,'estimated')
def mid(t,n,*ds):
    m={}
    for d in ds: m.update(d)
    return dict(t=t,n=n,m=m)
def J(*ds):
    m={}
    for d in ds: m.update(d)
    return m

# ======================= First Kernstown, March 23, 1862 =======================
# Hotchkiss's key: 1 Hampden Artillery, 2 West Augusta (Waters), 3 Rockbridge (McLaughlin), 4 5th Va, 5 2nd Va, 6 27th Va, 7 4th Va, 8 Irish Battalion,
# 9 33rd Va, 10 21st Va, 11 Ashby's cavalry, 12 42nd Va, 13 48th Va, 14 23rd Va, 15 Alleghany Roughs (Carpenter), 16 Chew, 17 37th Va.
K1U={"ash":["c","Ashby",1],"kim":["u","Kimball"],"lef":["u","Union left"],"tyl":["u","Tyler"],"dg":["u","Daum’s guns",2,16],"cw":["c","Chew’s guns",2,3],
 "oh8":["u","8th Ohio"],"fun":["c","Funsten",1],"ucv":["u","Union cavalry",1],
 "v23":["c","23rd Va."],"v37":["c","37th Va."],
 "v2":["c","2nd Va."],"v27":["c","27th Va."],"v4":["c","4th Va."],"v33":["c","33rd Va."],"v5":["c","5th Va."],
 "v21":["c","21st Va."],"ir":["c","Irish Battalion"],"v42":["c","42nd Va."],"v48":["c","48th Va."],
 "rb":["c","Rockbridge guns",2,8],"wa":["c","Waters’s guns",2,4],"cp":["c","Carpenter’s guns",2,4]}
FUL=['v23','v37'];FW=[2,3]            # Fulkerson, west to east as Hotchkiss numbers them at the wall (14, 17)
WALL=['v2','v27','v4']               # Garnett at the wall, west to east (5, 6, 7)
# the brigade lines of the earlier version, kept as the envelopes the regiments are cut from
fulM=[39.13335,-78.19999,-24,344];garM=[39.13156,-78.19513,-1,374];burM=[39.1292,-78.19716,1,300];jgM=[39.13211,-78.1961,-8,286]
ful330=[39.14831,-78.21639,2,260];gar330=[39.14664,-78.21303,18,292]
RB=S(-4960,4092,-4881,4043,80);WA=S(-4840,3987,-4728,3877)      # Hotchkiss's 3 and 2 on the ridge
V5B=S(-4622,3713,-4541,3572)                                    # the line south of the graveyard, numbered 4 or 11
V42=H(733,756,756,770)                                          # Hotchkiss's 12
V48=H(1068,1000,1085,1000)                                      # "Reserve 13"
wallF=S(-5150,3106,-4985,3118);wallG=S(-4975,3120,-4700,3186)
V33=S(-4676,3205,-4596,3300);V21=S(-4556,3262,-4458,3345);IR=S(-4952,3218,-4886,3230,60)
k1=[dict(m=dict(ash=U([39.13632,-78.18878,-4,713]),kim=U([39.14899,-78.19628,-78,626]),lef=U([39.14711,-78.18315,-20,481]),tyl=U([39.159,-78.188,0,450]),dg=U([39.15019,-78.19392,-109,565]),cw=U([39.1377,-78.19065,-3,101]),
            oh8=U(S(-2720,4060,-2400,4040),'skirm',e=1))),
 dict(clock=[9.5,14],mid=[
   dict(t='About 10:30',n='The 8th Ohio and the guns on the hill push Ashby back south of Kernstown.',m=dict(oh8=U(S(-2830,4690,-2480,4720),'skirm',e=1),ash=U(H(1105,926,1185,934),'skirm'))),
   dict(t='About 11',n='Sullivan’s brigade moves up east of the pike.',m=dict(lef=U(H(1195,700,1240,708)))),
   dict(t='About 1 p.m.',n='Ashby pushes skirmishers at the Union left. Jackson’s infantry is coming up the pike.',m=dict(ash=U(H(1198,721,1238,721),'skirm'),cw=U([39.1372,-78.18221,-5,87],'limber')))],
   m=J(dict(ash=U([39.13546,-78.17991,-1,533]),cw=U([39.1372,-78.18221,-5,87]),lef=U(H(1195,700,1240,708)),oh8=U(S(-2830,4690,-2480,4720),'skirm',e=1)),
       cut(fulM,FUL,FW,road=1),cut(garM,['v2','v27','v4','v33','v5'],road=1),cut(burM,['ir','v21','v42'],road=1,gap=16),dict(v48=U(V48)),
       cut(jgM,['rb','wa'],[3,2],gap=30,road=1),dict(cp=U(H(1000,990,1015,1000,60))))),
 dict(clock=[14.25,15.5],mid=[
   mid('About 2:30','Carpenter’s guns go forward and open on the hill. Fulkerson starts north across the open fields, with the 33rd Virginia behind him, and the Union rifled guns find the column.',
       dict(cp=U(H(995,864,1023,866))),along(H(979,835,979,790),FUL[::-1],v=vh((945,891),(979,850))),dict(v33=U(H(950,888,972,858),'col'))),
   mid('About 3','Fulkerson crosses the Middle Road and shelters in a locust grove at the foot of Sandy Ridge. Jackson leads the guns and the rest of the infantry round by Mrs. Massie’s.',
       cut(H(872,668,890,700),FUL,FW,v=vh((979,746),(951,713),(918,718))),dict(v33=U(H(962,728,930,716),'col',vh((979,790),(979,746)),e=1)),
       dict(cp=U(H(940,722,925,717,60),'limber',vh((1000,800),(979,746)),e=1)),
       along(H(742,845,750,800),['rb','wa'],'limber',v=vh((950,930),(870,920),(800,895),(770,880))),
       along(H(815,893,775,882),['v27','v21'],v=vh((950,930),(870,920))),
       along(H(905,925,865,920),['v2','v4','ir'],v=vh((950,935))))],
   m=J(cut(ful330,FUL,FW,v=vh((850,655))),
       dict(rb=U(RB),wa=U(WA),cp=U(S(-4712,3862,-4650,3800),v=vh((850,690),(820,700)),e=1)),
       dict(v27=U(S(-4700,3300,-4625,3420),'skirm',vh((770,880),(740,835),(750,770)),e=1),v21=U(S(-4540,3370,-4455,3440),'skirm',vh((770,880),(740,835),(770,760)),e=1)),
       cut(gar330,['v2','v4','v33','ir'],v=vh((770,880),(740,835),(750,770))),
       dict(fun=U(H(655,662,688,662,180))))),
 dict(clock=[15.5,16.75],mid=[
   dict(t='About 3:45',n='Tyler’s brigade marches west on Cedar Creek Grade.',m=dict(tyl=U(S(-3080,2020,-3520,2180),'col',road=1))),
   mid('4 p.m.','Tyler turns in at a gate and goes south through the woods in a packed column. The 27th Virginia meets him, and the 21st forms on its right.',
       dict(tyl=U(H(872,505,868,568),'col',vh((929,459),(900,492))),v27=U(S(-4690,3185,-4600,3330),'skirm'),v21=U(H(835,615,853,633)))),
   mid('About 4:20','Fulkerson’s two regiments run for the stone wall and get there ahead of the 1st West Virginia. Their volley stops it about sixty yards off.',
       cut(wallF,FUL,FW,e=0),dict(tyl=U([39.15482,-78.2166,4,377])))],
   m=J(dict(tyl=U([39.15482,-78.2166,4,377])),cut(wallF,FUL,FW,e=0),cut(wallG,WALL,e=0),dict(v33=U(V33),v21=U(V21),ir=U(IR)),
       dict(ucv=U(S(-5240,2700,-5290,2860),'col',vm((-5101,2340)),e=1)))),
 dict(clock=[16.75,18],mid=[
   dict(t='About 5',n='Five regiments, about 1,600 men, come down off Pritchard’s Hill and cross the fields toward the ridge.',m=dict(kim=U(H(940,598,946,656),v=vh((1010,612)))))],
   m=dict(kim=U([39.15066,-78.20981,-66,373]),v21=U(S(-4540,3385,-4450,3495)),v33=U(S(-4672,3215,-4585,3330)),tyl=U([39.15378,-78.2141,-5,458]),
          v5=U(V5B,v=vh((950,930),(870,920),(800,895),(790,800)),e=1),v42=U(H(800,893,772,880),'col',vh((950,930),(870,920)),e=1))),
 dict(clock=[18,19],mid=[
   mid('Just after 6','Garnett’s men, out of cartridges, go back down the ridge. The 14th and 13th Indiana cross a second wall near the guns and take two of them.',
       cut(H(778,688,806,738),['v2','v27','v4','v33'],f='rout'),cut(H(742,640,748,690),FUL,FW,f='rout'),
       dict(v21=U(H(812,700,822,728),'rout',e=1),ir=U(H(770,668,776,690,60),'rout',e=1)),
       dict(kim=U([39.1478,-78.2105,-22,337]),tyl=U([39.1493,-78.21564,-10,387])),
       dict(wa=U(H(772,800,776,820),'limber',e=1),cp=U(H(777,822,780,840,60),'limber',e=1))),
   mid('About 6:30','Two regiments, the 5th and 42nd Virginia, make a stand across the ridge and stall the pursuit. Union cavalry comes down the lane west of the ridge and Funsten’s riders meet it.',
       dict(v5=U(S(-5235,4032,-5126,4064),v=vm((-4640,3700),(-4850,3900)),e=1),v42=U(V42,v=vh((770,880),(755,800)))),
       cut(H(758,832,778,872),['v2','v27','v4','v33'],f='rout'),cut(H(742,770,738,815),FUL,FW,f='rout'),
       dict(v21=U(H(790,800,800,830),'rout',e=1),ir=U(H(762,800,766,822,60),'rout',e=1)),
       dict(wa=U(H(790,878,800,890),'limber',e=1),cp=U(H(803,893,812,902,60),'limber',e=1)),
       dict(ucv=U(S(-5345,3180,-5275,3420),'col',road=1,e=1),fun=U(S(-5380,3720,-5180,3700),e=1)))],
   m=J(along([39.13625,-78.2089,-43,300],['v2','v27','v4','v33']),along([39.13781,-78.21368,-35,208],FUL,v=vh((738,830))),
       dict(v21=U(H(815,898,840,908),'col',e=1),ir=U(H(790,890,808,896,60),'col',e=1)),
       dict(v42=U(V42),v5=U(S(-5235,4032,-5126,4064),e=1),rb=U(RB,'limber')),
       dict(ash=U([39.1326,-78.1934,-2,496]),tyl=U([39.1493,-78.21564,-10,387]),kim=U([39.1478,-78.2105,-22,337]),cw=U([39.13358,-78.19347,-6,88])),
       dict(wa=U([39.13535,-78.2071,-31,90],'limber',vh((800,895)),e=1),cp=U([39.13475,-78.2062,-31,80],'limber',vh((800,895)),e=1)),
       dict(ucv=U(S(-5345,3180,-5275,3420),'col',e=1),fun=U(S(-5380,3720,-5180,3700),e=1))))]
K1NOTE='Positions are read from the map of this battle by Jedediah Hotchkiss, Jackson’s mapmaker, which numbers each Confederate regiment and battery. It marks few hours. The hours and the moments in between come from written accounts. Where the map shows only a brigade, on the march and in the retreat, its regiments are drawn side by side inside the brigade’s place, and their order there is an estimate. The Union regiments are not numbered on the map, so the Union brigades are shown whole. The stone wall follows the 2020 lidar survey, which puts it a little north of where Hotchkiss drew it.'

# ======================= First Winchester, May 25, 1862 =======================
# No wartime map numbers the regiments here. Regiments are split out only where William Allan (1880, from the reports) says where they stood:
# Gordon's right and left, Donnelly's three regiments in a crescent, the 5th Virginia as Winder's skirmishers, the 21st North Carolina, 21st Georgia
# and 1st Maryland on Ewell's road, the 10th and 23rd Virginia on either side of Taylor, Poague's guns apart from Carpenter's and Cutshaw's.
def sh(p,along=0,side=0,ln=None,ang=None):
    """The line p moved along its own direction and to its left (metres), optionally with a new length or angle."""
    a=math.radians(p[2]);x,z=X(p[1]),Z(p[0]);x+=math.cos(a)*along-math.sin(a)*side;z+=-math.sin(a)*along-math.cos(a)*side
    return LL(x,z)+[p[2] if ang is None else ang,ln or p[3]]
W1U={"win":["c","Winder"],"v5":["c","5th Va."],"tay":["c","Taylor"],"v10":["c","10th Va."],"v23":["c","23rd Va."],"v37":["c","Fulkerson (37th Va.)"],"cam":["c","Campbell"],"elz":["c","Elzey and Scott"],
 "nc21":["c","21st N.C."],"ga21":["c","21st Ga."],"tri":["c","15th Ala., 16th Miss."],"md1":["c","1st Maryland"],
 "ma2":["u","2nd Mass."],"wi3":["u","3rd Wis."],"gr":["u","27th Ind., 29th Pa."],"hat":["u","Hatch",1],
 "pa46":["u","46th Pa."],"ct5":["u","5th Conn."],"ny28":["u","28th N.Y."],
 "gb":["u","Bowers Hill guns",2,7],"hb":["u","Camp Hill guns",2,2],"db":["u","Donnelly’s guns",2,7],
 "pg":["c","Poague’s guns",2,6],"cc":["c","Carpenter’s and Cutshaw’s guns",2,10],"lt":["c","Latimer’s guns",2,4]}
GOR=['ma2','wi3']                    # Gordon, west to east: the 2nd Massachusetts on the right, the 3rd Wisconsin on the left by the pike
DON=['pa46','ct5','ny28']            # Donnelly, west to east: 46th Pennsylvania on his right, 5th Connecticut, 28th New York on his left
TAL=['v10','v37','v23']
def crescent(p,e=0,f=None,**k):      # Donnelly's line with both wings thrown forward (south)
    o=cut(p,DON,e=e,f=f,**k);o['pa46']['p']=sh(o['pa46']['p'],0,-45,ang=p[2]-22);o['ny28']['p']=sh(o['ny28']['p'],0,-45,ang=p[2]+22);return o
def flank(t,e=0,f=None,ln=130):      # the 10th Virginia off Taylor's left end and the 23rd off his right, as he faces east
    return dict(v10=U(sh(t,t[3]/2+ln/2+25,0,ln),f,e=e),v23=U(sh(t,-t[3]/2-ln/2-25,0,ln),f,e=e))
tay7=[39.1748,-78.189,80,500];tayHill=[39.175,-78.1852,80,500];tayTop=[39.1755,-78.1808,80,500]
NORTH=[[39.2006,-78.1556],[39.2125,-78.146],[39.23,-78.12]]
w1=[dict(m=J(cut([39.1732,-78.178,8,600],GOR,e=0),dict(gr=U([39.176,-78.1778,10,350],e=1),hat=U([39.1735,-78.17,0,350])),crescent([39.1705,-78.1605,-15,650]),
            dict(win=U([39.159,-78.1865,20,450]),v5=U([39.1606,-78.1868,20,300],'skirm',e=1)),
            along([39.1545,-78.1862,78,560],['cam','v23','v37','v10']),dict(tay=U([39.1489,-78.1876,78,500],'col',e=1),elz=U([39.1439,-78.189,78,500],'col',e=1)),
            dict(nc21=U([39.1612,-78.1606,0,200],e=1),ga21=U([39.159,-78.1585,0,180],e=1),tri=U([39.1578,-78.1612,0,320],e=1),md1=U([39.159,-78.1655,0,150],e=1)),
            dict(gb=U([39.1742,-78.1805,10,150]),hb=U([39.1726,-78.1672,0,60]),db=U([39.1716,-78.1583,-15,120])))),
 dict(clock=[5,5.67],mid=[
   dict(t='About 5 a.m.',n='Skirmishers go forward in the fog',m=dict(v5=U([39.1648,-78.1872,22,400],'skirm',e=1),win=U([39.1628,-78.1872,22,450],e=1),nc21=U([39.164,-78.1606,90,250],'col',e=1))),
   dict(t='About 5:20 a.m.',n='The 21st North Carolina walks in between the stone fences',m=dict(nc21=U([39.169,-78.1608,90,250],'col',e=1),md1=U([39.1625,-78.1662,0,150],e=1)))],
   m=J(dict(nc21=U([39.1655,-78.1612,0,220],'rout'),ga21=U([39.164,-78.1578,10,180],e=1),tri=U([39.1622,-78.1598,0,320],e=1),md1=U([39.166,-78.1664,0,150],e=1)),
       dict(win=U([39.1668,-78.1872,25,500]),v5=U([39.1683,-78.1905,25,160],e=1),cam=U([39.1676,-78.1848,30,300],e=1)),
       cut([39.1655,-78.193,30,420],TAL),dict(tay=U([39.156,-78.1868,78,500],'col',e=1),elz=U([39.1505,-78.1872,78,500],'col',e=1)),
       dict(pg=U([39.1692,-78.1883,30,50]),cc=U([39.1688,-78.1866,30,150])))),
 dict(clock=[5.67,7],mid=[
   dict(t='About 6 a.m.',n='Ewell brings up guns and sends in the 21st Georgia',m=dict(lt=U([39.1662,-78.1622,0,80]),ga21=U([39.1678,-78.158,25,180],e=1),tri=U([39.1662,-78.1572,20,320],e=1),md1=U([39.1688,-78.1664,0,150],e=1),
        ma2=U([39.1737,-78.1808,12,280],e=1),pg=U([39.1684,-78.1897,30,90]))),
   dict(t='About 6:30 a.m.',n='Taylor’s column files behind Winder’s hill',m=dict(tay=U([39.1628,-78.1928,60,500],'col',[[39.159,-78.189]],e=1),gr=U([39.1756,-78.1792,30,350],e=1)))],
   m=J(dict(tay=U(tay7,v=[[39.169,-78.1962],[39.174,-78.193]])),flank(tay7),dict(v37=U([39.1702,-78.1928,40,170],e=1)),
       dict(elz=U([39.16,-78.1848,72,500],'col',e=1),tri=U([39.1693,-78.1552,40,320]),ga21=U([39.1682,-78.1582,40,180],e=1),md1=U([39.171,-78.1657,0,150],e=1)),
       cut([39.1735,-78.162,10,500],DON),dict(lt=U([39.1662,-78.1622,0,80]),gr=U([39.176,-78.1815,80,350]),pg=U([39.1684,-78.1897,30,90])))),
 dict(clock=[7,7.5],mid=[
   mid('A few minutes later','Taylor’s line starts up the hill. Gordon’s right bends back to face it',dict(tay=U(tayHill,e=1),gr=U([39.1762,-78.1813,85,350])),flank(tayHill,1))],
   m=J(dict(tay=U(tayTop)),flank(tayTop),dict(win=U([39.1722,-78.18,20,420]),v5=U([39.1713,-78.1832,20,130],e=1),cam=U([39.1692,-78.1852,30,300],e=1),v37=U([39.174,-78.1872,60,170],e=1)),
       dict(elz=U([39.17,-78.1775,70,450],'col',e=1),gr=U([39.1808,-78.1752,45,250],'rout')),cut([39.1795,-78.173,40,400],GOR),cut([39.178,-78.163,20,350],DON),
       dict(tri=U([39.1737,-78.1572,30,320]),ga21=U([39.1727,-78.1602,30,170],e=1),nc21=U([39.1703,-78.1624,10,200],e=1),md1=U([39.1748,-78.1662,10,150],e=1),hat=U([39.179,-78.168,0,300]))),
   off=['gb','hb','db']),
 dict(clock=[7.5,8],
   m=J(dict(ma2=U([39.1952,-78.1598,60,180],'rout',[[39.1845,-78.1665]],1,1),wi3=U([39.1968,-78.1586,60,180],'rout',[[39.1845,-78.1665]],1,1),gr=U([39.1988,-78.1573,60,200],'rout',[[39.185,-78.1672]],1),hat=U([39.201,-78.1555,50,300],'col',road=1)),
       dict(pa46=U([39.1915,-78.1622,70,140],'rout',[[39.185,-78.164]],1,1),ct5=U([39.1927,-78.1615,70,140],'rout',[[39.185,-78.164]],1,1),ny28=U([39.1939,-78.1608,70,140],'rout',[[39.185,-78.164]],1,1)),
       dict(tay=U([39.185,-78.169,20,400]),win=U([39.18,-78.17,20,400]),cam=U([39.1758,-78.1802,20,300],e=1),v37=U([39.1785,-78.1765,20,300],e=1)),
       dict(elz=U([39.1795,-78.169,72,450],'col',e=1),tri=U([39.1805,-78.16,20,400]))),
   off=['pg','cc','lt','v5','v10','v23','ga21','nc21','md1']),
 dict(m=J(dict(hat=U([39.253,-78.098,55,300],'col',NORTH,1),gr=U([39.2503,-78.1006,55,220],'col',NORTH,1),wi3=U([39.2475,-78.1033,55,160],'col',NORTH,1,1),ma2=U([39.2447,-78.106,55,160],'col',NORTH,1,1)),
       dict(ny28=U([39.2415,-78.109,55,120],'col',NORTH,1,1),ct5=U([39.2387,-78.1117,55,120],'col',NORTH,1,1),pa46=U([39.236,-78.1143,55,120],'col',NORTH,1,1)),
       dict(tay=U([39.2215,-78.13,50,350],'col',[[39.2006,-78.1556]],1),win=U([39.229,-78.121,50,350],'col',NORTH[:2],1),tri=U([39.213,-78.145,45,350],'col',[[39.195,-78.158]],1),v37=U([39.2085,-78.1495,50,250],'col',road=1,e=1)),
       dict(elz=U([39.205,-78.153,55,400],'col',road=1,e=1),cam=U([39.188,-78.164,72,400],'col',e=1))))]
W1NOTE='No wartime map of this battle numbers the regiments, so unit lines are sketched from written accounts and should be read as approximate. A regiment is shown on its own only where an account says where it stood in its brigade’s line. The moments between the steps follow the same accounts. Where an account gives no place, and for the Union regiments in the retreat, the position is an estimate. After Taylor’s charge the accounts no longer follow single Confederate regiments, so the ones shown apart leave the map at 8 a.m. and their brigades carry on.'

if __name__=='__main__':
    save('k1',K1NOTE,K1U,k1)
    save('w1',W1NOTE,W1U,w1)
