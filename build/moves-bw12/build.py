# rebuilds the w1, w2 and dep63 blocks of site/battles.js from the tables below
import json,subprocess,re
R='/root/swarm/bw12/'
src=open(R+'site/battles.js',encoding='utf8').read()
OLD=json.loads(subprocess.check_output(['node','-e',"const fs=require('fs');const s=fs.readFileSync('"+R+"scratch/battles.orig.js','utf8');console.log(JSON.stringify(new Function(s+';return BATTLES')()))"]))
def P(la,ln,a,L,f=None,e=0,v=None,road=0):
    d={"p":[la,ln,a,L]}
    if v: d["v"]=v
    if f: d["f"]=f
    if road: d["road"]=1
    if e: d["e"]=1
    return d
def mid(t,n,m): return {"t":t,"n":n,"m":m}
def step(old,m,mids=None,clock=None,off=None):
    s={"t":old["t"],"n":old["n"],"x":old["x"]}
    if clock: s["clock"]=clock
    if mids: s["mid"]=mids
    s["m"]=m
    if off: s["off"]=off
    return s
B={}
# ---------------------------------------------------------------- First Winchester, May 25, 1862
o=OLD['w1']['ph'];U=dict(OLD['w1']['units'])
U.update({"cam":["c","Campbell and Fulkerson"],"elz":["c","Elzey and Scott"],"gr":["u","27th Indiana and 29th Pennsylvania"]})
MP=[[39.2006,-78.1556],[39.2125,-78.146],[39.23,-78.12]]
B['w1']={"note":"Unit lines are sketched from written accounts, so read them as approximate. The moments between the steps follow the same accounts. Where an account gives no place, the position is an estimate.","units":U,"ph":[
 step(o[0],{"gor":P(39.1732,-78.1780,8,600),"gr":P(39.1760,-78.1778,10,350,e=1),"hat":P(39.1735,-78.17,0,350),"don":P(39.1705,-78.1605,-15,650),
   "win":P(39.159,-78.1865,20,450),"cam":P(39.1545,-78.1862,78,450,f="col",e=1),"tay":P(39.1495,-78.1874,78,500,f="col",e=1),"elz":P(39.1445,-78.1888,78,500,f="col",e=1),
   "tri":P(39.159,-78.1605,0,450),"gb":P(39.1742,-78.1805,10,150),"hb":P(39.1726,-78.1672,0,60),"db":P(39.1716,-78.1583,-15,120)}),
 step(o[1],{"tri":P(39.1655,-78.1607,0,450),"win":P(39.1668,-78.1872,25,500),"cam":P(39.1655,-78.1930,30,450,e=1),"tay":P(39.156,-78.1868,78,500,f="col",e=1),"elz":P(39.1505,-78.1872,78,500,f="col",e=1),"wg":P(39.1690,-78.1876,30,260)},
   mids=[mid("About 5 a.m.","Skirmishers go forward in the fog",{"win":P(39.1636,-78.1872,22,480,f="skirm",e=1),"tri":P(39.1640,-78.1606,90,300,f="col",e=1)}),
         mid("About 5:20 a.m.","The 21st North Carolina walks in between the stone fences",{"tri":P(39.1690,-78.1608,90,250,f="col",e=1)})],clock=[5,5.67]),
 step(o[2],{"tay":P(39.1748,-78.1890,80,500,v=[[39.1690,-78.1962],[39.1740,-78.1930]]),"cam":P(39.1698,-78.1938,40,500,e=1),"elz":P(39.1600,-78.1848,72,500,f="col",e=1),
   "tri":P(39.169,-78.156,40,450),"don":P(39.1735,-78.162,10,500),"lt":P(39.1662,-78.1622,0,80),"gr":P(39.1760,-78.1815,80,350)},
   mids=[mid("About 6 a.m.","Ewell brings up guns and sends in the 21st Georgia",{"lt":P(39.1662,-78.1622,0,80),"tri":P(39.1672,-78.1590,20,450,e=1)}),
         mid("About 6:30 a.m.","Taylor’s column files behind Winder’s hill",{"tay":P(39.1628,-78.1928,60,500,f="col",e=1,v=[[39.1590,-78.1890]]),"gr":P(39.1756,-78.1792,30,350,e=1)})],clock=[5.67,7]),
 step(o[3],{"tay":P(39.1755,-78.1808,80,500),"win":P(39.1722,-78.1800,20,500),"cam":P(39.1728,-78.1862,35,450,e=1),"elz":P(39.1700,-78.1775,70,450,f="col",e=1),
   "gr":P(39.1808,-78.1752,45,250,f="rout"),"gor":P(39.1795,-78.1730,40,400),"tri":P(39.1735,-78.158,30,450),"don":P(39.178,-78.163,20,350),"hat":P(39.179,-78.168,0,300)},
   mids=[mid("A few minutes later","Taylor’s line starts up the hill. Gordon’s right bends back to face it",{"tay":P(39.1750,-78.1852,80,500,e=1),"gr":P(39.1762,-78.1813,85,350)})],clock=[7,7.5],off=["gb","hb","db"]),
 step(o[4],{"gor":P(39.196,-78.1592,60,300,f="rout",road=1,v=[[39.1845,-78.1665]]),"gr":P(39.1985,-78.1575,60,200,f="rout",road=1,v=[[39.1850,-78.1672]]),"hat":P(39.201,-78.1555,50,300,f="col",road=1),
   "don":P(39.1915,-78.1622,70,300,f="rout",road=1,v=[[39.185,-78.164]]),"tay":P(39.185,-78.169,20,400),"win":P(39.18,-78.17,20,400),"cam":P(39.1785,-78.1765,20,400,e=1),"elz":P(39.1795,-78.1690,72,450,f="col",e=1),"tri":P(39.1805,-78.16,20,400)},
   clock=[7.5,8],off=["wg","lt"]),
 step(o[5],{"gor":P(39.248,-78.1015,55,350,f="col",road=1,v=MP),"gr":P(39.2508,-78.0995,55,250,f="col",road=1,v=MP),"hat":P(39.253,-78.098,55,300,f="col",road=1,v=MP),"don":P(39.243,-78.105,55,350,f="col",road=1,v=MP),
   "tay":P(39.2215,-78.13,50,350,f="col",road=1,v=[[39.2006,-78.1556]]),"win":P(39.229,-78.121,50,350,f="col",road=1,v=[[39.2006,-78.1556],[39.2125,-78.146]]),"tri":P(39.213,-78.145,45,350,f="col",road=1,v=[[39.195,-78.158]]),
   "elz":P(39.2050,-78.1530,55,400,f="col",road=1,e=1),"cam":P(39.1880,-78.1640,72,400,f="col",e=1)})]}
# ---------------------------------------------------------------- Second Winchester, June 13 to 15, 1863
o=OLD['w2']['ph'];U=dict(OLD['w2']['units']);U.pop('jd')
U["hay"]=["c","Hays"];U["out"]=["u","Elliott’s outposts"]
U.update({"smi":["c","Smith"],"ave":["c","Avery"],"wal":["c","Walker (Stonewall Brigade)"],"joh":["c","Johnson, with Steuart"],"nic":["c","Nicholls’s brigade"],"jmj":["c","J. M. Jones"],"ely":["u","Ely’s outposts"],"cl":["u","Carlin’s guns",2,2]})
JR=[[39.19401,-78.1349],[39.20848,-78.12108],[39.21135,-78.10348]]
WEST=P(39.2055,-78.1840,80,130);WF=P(39.2056,-78.1843,80,60)
B['w2']={"note":"Confederate positions and routes are read from Hotchkiss’s 1863 map. Around West Fort his sketch is out of scale, so those positions are set by their distance and direction from the fort as he drew them. Union positions and the moments between the steps are placed from the reports. Where a report gives no place, the position is an estimate.","units":U,
 "from":{"hay":P(39.1335,-78.1930,72,500,f="col",e=1),"gor":P(39.1290,-78.1942,72,500,f="col",e=1),"smi":P(39.1245,-78.1957,72,450,f="col",e=1),"ave":P(39.1200,-78.1975,65,450,f="col",e=1),
   "wal":P(39.1300,-78.1578,88,500,f="col",e=1),"joh":P(39.1250,-78.1575,88,450,f="col",e=1),"nic":P(39.1200,-78.1572,88,450,f="col",e=1),"jmj":P(39.1150,-78.1568,88,450,f="col",e=1),"cb":P(39.1338,-78.1580,88,80,f="limber",e=1),
   "out":P(39.1497,-78.1925,-10,500),"cl":P(39.1492,-78.1932,-10,50),"ely":P(39.1548,-78.1592,5,400,e=1),"mil":P(39.1983,-78.1710,74,110),"wes":WEST,"fm":P(39.19835,-78.1717,74,60),"wf":WF},
 "ph":[
 step(o[0],{"gor":P(39.15458,-78.19771,-17,402),"hay":P(39.15245,-78.19196,-25,404),"smi":P(39.1440,-78.1925,-10,400,e=1),"ave":P(39.1440,-78.1872,-10,400,e=1),
   "wal":P(39.1565,-78.1515,20,650),"joh":P(39.1605,-78.1465,40,350),"nic":P(39.1530,-78.1695,5,450),"jmj":P(39.1537,-78.1640,10,400),"cb":P(39.15496,-78.16174,8,94),
   "out":P(39.1573,-78.19191,-11,700),"cl":P(39.1582,-78.1880,-11,50,f="limber",e=1),"ely":P(39.1628,-78.1598,10,400)},
   mids=[mid("About 9:30 a.m.","Johnson’s skirmishers meet Union cavalry at Hoge Run",{"wal":P(39.1420,-78.1580,0,400,f="skirm",e=1),"joh":P(39.1365,-78.1578,88,450,f="col",e=1),"nic":P(39.1315,-78.1576,88,450,f="col",e=1),"jmj":P(39.1265,-78.1574,88,450,f="col",e=1)}),
         mid("About noon","Early’s column reaches Kernstown. Johnson is stopped by the guns of Fort Milroy",{"hay":P(39.1405,-78.1908,72,450,f="col"),"gor":P(39.1362,-78.1922,72,450,f="col",e=1),"smi":P(39.1320,-78.1935,72,450,f="col",e=1),"ave":P(39.1278,-78.1947,72,450,f="col",e=1),
            "wal":P(39.1565,-78.1515,20,650),"joh":P(39.1605,-78.1465,40,350),"nic":P(39.1530,-78.1695,5,450),"jmj":P(39.1537,-78.1640,10,400),"cb":P(39.15496,-78.16174,8,94),"ely":P(39.1628,-78.1598,10,400)}),
         mid("Early afternoon","Hays swings left to the Middle Road, Gordon on his left",{"hay":P(39.1478,-78.2010,-25,400,e=1),"gor":P(39.1502,-78.2055,-17,400,e=1),"out":P(39.1535,-78.1910,-11,600,e=1)})],clock=[8.5,13]),
 step(o[1],{"gor":P(39.16297,-78.18653,-20,507),"hay":P(39.1648,-78.1930,-20,450),"smi":P(39.1692,-78.2035,-45,450),"ave":P(39.1408,-78.1913,72,300,f="col",road=1),
   "out":P(39.1765,-78.1815,45,450,v=[[39.16457,-78.18411]]),"ely":P(39.1738,-78.1672,0,350,e=1),"sta":P(39.20628,-78.16387,-35,56,v=[[39.2125,-78.146],[39.2045,-78.1575]]),"sf":P(39.20637,-78.164,86,40),"cl":P(39.1749,-78.1808,15,120)},
   mids=[mid("About 4 p.m.","Gordon drives the skirmishers past the toll gate and over Abrams Creek",{"gor":P(39.1602,-78.1905,-20,450),"hay":P(39.1612,-78.1965,-20,450,e=1),"out":P(39.1668,-78.1848,-25,600),"cl":P(39.1749,-78.1808,15,120)}),
         mid("Late afternoon","The 123rd Ohio counterattacks across the fields below Bowers Hill",{"out":P(39.1652,-78.1866,-20,400,e=1),"gor":P(39.1625,-78.1872,-20,500,e=1)})],clock=[13,21]),
 step(o[2],{"gor":P(39.17605,-78.18381,-17,497),"out":P(39.1925,-78.172,70,300),"ely":P(39.1848,-78.1555,35,350,e=1),"gg":P(39.17544,-78.18055,-8,107),
   "wal":P(39.1830,-78.1425,62,700,v=[[39.1625,-78.1485],[39.1740,-78.1440]]),"joh":P(39.1830,-78.1375,60,300,v=[[39.1700,-78.1400]]),"nic":P(39.1770,-78.1447,60,400,e=1,v=[[39.1600,-78.1560]]),
   "hay":P(39.1700,-78.2215,88,450,f="col",v=[[39.1607,-78.2040],[39.1595,-78.2170]]),"smi":P(39.1625,-78.2200,75,450,f="col",v=[[39.1600,-78.2100]]),"ave":P(39.1596,-78.2120,5,400,f="col",v=[[39.1610,-78.1870]])},
   mids=[mid("Dawn","Men of Gordon and Hays cross the creek and find only skirmishers on Bowers Hill",{"gor":P(39.1712,-78.1838,-17,450,f="skirm"),"out":P(39.1842,-78.1742,60,300,e=1)}),
         mid("Midmorning","Three brigades and 20 guns turn back to the Cedar Creek road",{"hay":P(39.1606,-78.1960,5,450,f="col",e=1),"smi":P(39.1601,-78.2030,5,450,f="col",e=1),"ave":P(39.1500,-78.1885,72,400,f="col",e=1)})],clock=[5,12],off=["cb","cl"]),
 step(o[3],{"hay":P(39.2080,-78.1962,72,450),"smi":P(39.2098,-78.2005,70,450),"ave":P(39.2075,-78.2035,75,350,e=1),"da":P(39.2060,-78.2068,80,300),"ca":P(39.2126,-78.1940,50,180),"ely":P(39.1848,-78.1555,35,350,e=1)},
   mids=[mid("Early afternoon","Across the Romney road near Lupton’s. The 54th North Carolina stays there as a picket",{"hay":P(39.1915,-78.2215,88,450,f="col",v=[[39.1800,-78.2225]]),"smi":P(39.1835,-78.2224,88,450,f="col",e=1),"ave":P(39.1755,-78.2222,88,400,f="col",e=1),"da":P(39.1875,-78.2220,88,150,f="limber",e=1),"ca":P(39.1795,-78.2224,88,100,f="limber",e=1)}),
         mid("About 4 p.m.","The column rests in the woods behind the ridge. East of town, Union troops push at the Stonewall Brigade’s skirmishers",{"hay":P(39.2082,-78.1990,72,450,v=[[39.2010,-78.2160]]),"smi":P(39.2102,-78.2040,65,450,e=1,v=[[39.2010,-78.2160]]),"ave":P(39.2062,-78.2075,75,350,e=1,v=[[39.2010,-78.2160]]),"da":P(39.2048,-78.2095,80,150,f="limber",e=1,v=[[39.2010,-78.2160]]),"ca":P(39.2112,-78.2010,60,100,f="limber",e=1,v=[[39.2010,-78.2160]]),"ely":P(39.1838,-78.1495,60,350,e=1)})],clock=[12,18]),
 step(o[4],{"hay":P(39.2054,-78.1846,80,300),"smi":P(39.2062,-78.1874,78,400),"ave":P(39.2080,-78.1975,75,350,e=1),"wes":P(39.201,-78.1735,70,250,f="rout",v=[[39.2022,-78.18072]]),"ca":P(39.2060,-78.1852,80,100)},
   mids=[mid("About 6:40 p.m.","Hays’s men cross the corn and wheat to within 300 yards of the fort",{"hay":P(39.2066,-78.1878,75,420)})],clock=[18,18.75],off=["wf"]),
 step(o[5],{"joh":P(39.21549,-78.08565,7,265,f="col",v=JR),"nic":P(39.2125,-78.0990,10,300,f="col",e=1,v=JR[:2]),"jmj":P(39.1905,-78.1370,60,400,e=1),"wal":P(39.1836,-78.1480,62,600,f="skirm")})]}
# ---------------------------------------------------------------- Stephenson's Depot, June 15, 1863
o=OLD['dep63']['ph']
U={"hay":["c","Hays"],"smi":["c","Smith"],"ave":["c","Avery"],"gor":["c","Gordon"],"joh":["c","Johnson, with Steuart"],"nic":["c","Nicholls’s brigade"],"la2":["c","2nd and 10th Louisiana"],"wal":["c","Walker (Stonewall Brigade)"],"jmj":["c","J. M. Jones"],
   "mil":["u","Milroy, with Elliott"],"ely":["u","Ely’s brigade"],"mcr":["u","McReynolds’s brigade"],"mp":["u","Flanking party",1],"fm":["u","Fort Milroy’s guns",2,6],"sf":["u","Star Fort’s guns",2,6],
   "gg":["c","Gordon’s guns",2,8],"da":["c","Dance’s guns",2,12],"ca":["c","Carrington’s guns",2,8],"jd":["c","Andrews’s guns",2,6],"bg":["c","Contee’s guns at the bridge",2,2]}
PK=[[39.2045,-78.1575],[39.2125,-78.146],[39.2215,-78.13]]
B['dep63']={"note":"Confederate positions and routes are read from Hotchkiss’s 1863 map. Union positions and the order of the attacks are placed from the reports of Milroy and Johnson. Where a report gives no place, the position is an estimate.","units":U,
 "from":{"gor":P(39.17605,-78.18381,-17,497),"hay":P(39.2054,-78.1846,80,300),"smi":P(39.2062,-78.1874,78,400),"ave":P(39.2080,-78.1975,75,350,e=1),"gg":P(39.17544,-78.18055,-8,107),"da":P(39.2060,-78.2068,80,300),"ca":P(39.2060,-78.1852,80,100),
   "joh":P(39.1830,-78.1375,60,300),"nic":P(39.1770,-78.1447,60,400,e=1),"wal":P(39.1830,-78.1425,62,700),"jmj":P(39.1537,-78.1640,10,400),"jd":P(39.1812,-78.1392,60,150,f="limber",e=1),
   "mil":P(39.1974,-78.1724,74,300),"ely":P(39.1983,-78.1710,74,110),"mcr":P(39.20628,-78.16387,-35,56),"fm":P(39.19835,-78.1717,74,60),"sf":P(39.20637,-78.164,86,40)},
 "ph":[
 step(o[0],{"joh":P(39.21549,-78.08565,7,265,f="col",v=JR),"nic":P(39.2125,-78.0990,10,300,f="col",e=1,v=JR[:2]),"jd":P(39.2118,-78.1035,10,150,f="limber",e=1,v=JR[:2]),"jmj":P(39.1905,-78.1370,60,400,e=1),"wal":P(39.1836,-78.1480,62,600,f="skirm")}),
 step(o[1],{"joh":P(39.2322,-78.1104,66,330),"nic":P(39.2296,-78.1123,55,300),"la2":P(39.2290,-78.1092,60,200),"bg":P(39.23078,-78.11119,66,30),"jd":P(39.2302,-78.1090,62,160),
   "mil":P(39.2318,-78.1168,62,400),"ely":P(39.2262,-78.1245,48,450,f="col",road=1),"mcr":P(39.2185,-78.1350,48,450,f="col",road=1),"wal":P(39.2180,-78.0880,65,500,f="col",v=JR)},
   mids=[mid("About midnight","The Stonewall Brigade starts late and follows",{"wal":P(39.1940,-78.1349,60,500,f="col")}),
         mid("1 a.m.","Milroy’s brigades file out of the forts in order, Elliott’s first, through the ravine to the pike",{"mil":P(39.2040,-78.1600,30,400,f="col"),"ely":P(39.2022,-78.1655,40,400,f="col",e=1),"mcr":P(39.2052,-78.1632,-35,300,f="col",e=1)}),
         mid("About 3:30 a.m.","Johnson halts at the railroad bridge and finds the head of Milroy’s column on the pike",{"joh":P(39.2298,-78.1080,-15,300,f="col",v=[[39.22585,-78.09247],[39.22898,-78.10201]]),"nic":P(39.2282,-78.1030,-15,300,f="col",e=1,v=[[39.22585,-78.09247]]),"jd":P(39.2272,-78.0990,-15,150,f="limber",e=1,v=[[39.22585,-78.09247]]),
            "mil":P(39.2300,-78.1205,48,450,f="col",road=1,v=PK),"ely":P(39.2215,-78.1300,48,450,f="col",road=1,e=1),"mcr":P(39.2125,-78.1460,48,450,f="col",road=1,e=1)})],clock=[1,4],off=["fm","sf","da","ca","gg"]),
 step(o[2],{"wal":P(39.2345,-78.1168,62,450),"joh":P(39.2324,-78.1122,66,330,e=1),"nic":P(39.2294,-78.1138,55,300,e=1),"la2":P(39.2262,-78.1080,0,250),
   "mil":P(39.2420,-78.1290,45,200,f="rout",e=1),"ely":P(39.2334,-78.1186,60,250),"mcr":P(39.2368,-78.1205,60,200,f="rout",e=1),"mp":P(39.2256,-78.0980,0,120,f="rout",v=[[39.2248,-78.1090]]),
   "hay":P(39.19815,-78.16925,-11,532),"gor":P(39.19593,-78.16726,9,467),"smi":P(39.2046,-78.1668,60,400,e=1)},
   mids=[mid("About 4 a.m.","The 110th Ohio goes into the woods toward the bridge, the 122nd on its right",{"mil":P(39.2316,-78.1128,64,350),"ely":P(39.2300,-78.1190,48,400,f="col"),"mcr":P(39.2262,-78.1245,48,450,f="col",e=1),"wal":P(39.2262,-78.0935,-15,500,f="col",e=1)}),
         mid("A little later","The 87th Pennsylvania attacks the Louisianans and is driven back",{"ely":P(39.2291,-78.1147,55,250)}),
         mid("Later still","Ely goes in twice more, with the 18th Connecticut and then the 123rd Ohio. Parties try to get around both ends of the line",{"ely":P(39.2292,-78.1144,55,400),"mcr":P(39.2338,-78.1150,62,400,e=1),"mp":P(39.2262,-78.1160,0,200,e=1),"la2":P(39.2268,-78.1105,10,250,e=1)}),
         mid("At the end","The Stonewall Brigade comes up on Johnson’s right and crosses the railroad",{"wal":P(39.2342,-78.1075,60,500,v=[[39.2295,-78.1030],[39.2325,-78.1050]]),"mil":P(39.2322,-78.1175,62,350,e=1),"ely":P(39.2318,-78.1180,60,350,f="rout",e=1),"mp":P(39.2248,-78.1090,0,150)})])]}
# ---------------------------------------------------------------- write
J=lambda o:json.dumps(o,ensure_ascii=False,separators=(', ',': '))
def block(k,b):
    L=['  %s: {note: %s,'%(k,J(b['note'])),'    units: %s,'%J(b['units'])]
    if 'from' in b: L.append('    from: %s,'%J(b['from']))
    L.append('    ph: [');L+=['      '+J(s)+(',' if i<len(b['ph'])-1 else '') for i,s in enumerate(b['ph'])];L.append('    ]},')
    return '\n'.join(L)+'\n'
lines=src.split('\n');out=[];skip=None
keys=[re.match(r'  ([a-z0-9]+): \{',l).group(1) if re.match(r'  ([a-z0-9]+): \{',l) else None for l in lines]
i=0;txt=''
while i<len(lines):
    k=keys[i]
    if k in B:
        j=i+1
        while j<len(lines) and keys[j] is None and lines[j]!='};': j+=1
        txt+=block(k,B[k]);i=j;continue
    txt+=lines[i]+('\n' if i<len(lines)-1 else '');i+=1
open(R+'site/battles.js','w',encoding='utf8').write(txt)
