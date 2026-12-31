# Builds site/battles.js: every unit line in every phase, as [lat, lng, line angle, length in metres]
import json,math,numpy as np,re
import warp
fo,fw=warp.fo,warp.fw
inv=warp.inv
def geo(f,pts):
    o=f(np.array(pts,float));return [(float(inv(b)),float(a)) for a,b in o]
def seg(a,b,mn=0):
    kx=111320*math.cos(math.radians(39.18));dx,dy=(b[1]-a[1])*kx,(b[0]-a[0])*111320
    return [round((a[0]+b[0])/2,5),round((a[1]+b[1])/2,5),round(math.degrees(math.atan2(dy,dx))),max(mn,round(math.hypot(dx,dy)))]
O=lambda x1,y1,x2,y2:seg(*geo(fo,[(x1,y1),(x2,y2)]),180)
H=lambda x1,y1,x2,y2:seg(*geo(fw,[(x1*1.6294,y1*1.6294),(x2*1.6294,y2*1.6294)]),220)
P=lambda la,lo,ang=0,ln=500:[la,lo,ang,ln]
V=lambda f,*q:[[round(a,5),round(b,5)] for a,b in geo(f,q)]
h=lambda *q:V(fw,*[(x*1.6294,y*1.6294) for x,y in q])
def T(pos,via): return {'p':pos,'v':via}
B={}
# ---------------- Third Winchester (survey) ----------------
B['w3']=dict(note='Most lines are read from the Army’s survey, which marks positions with the hour. A few in-between positions are estimated from written accounts.',
units=dict(ram=['c','Ramseur'],rod=['c','Rodes'],gor=['c','Gordon'],bre=['c','Breckinridge'],lee=['c','Fitzhugh Lee',1],lom=['c','Lomax',1],wil=['u','Wilson',1],six=['u','VI Corps'],nin=['u','XIX Corps'],rus=['u','Russell'],tho=['u','Thoburn (Crook)'],duv=['u','Duval (Crook)'],mer=['u','Merritt',1],ave=['u','Averell',1]),
ph=[
['5 a.m.','Early is spread thin','Wilson’s cavalry crosses the Opequon in the dark and rides up the Berryville Canyon. Only Ramseur’s division stands between Sheridan and the town. The rest of Early’s infantry is more than three miles north, around Stephenson’s Depot.',
 dict(ram=O(2700,2945,2920,2900),rod=O(6390,2330,6490,2335),gor=O(6060,2560,6165,2575),bre=O(6390,2520,6465,2525),wil=O(3130,4000,3180,4200),mer=O(6420,5060,6500,5080))],
['9 a.m.','A traffic jam in the canyon','Sheridan pushes two whole corps and their wagons up one narrow road. The delay lasts for hours, and it gives Early time to call Rodes and Gordon south. Wilson shifts to the Senseny Road, and Breckinridge blocks Merritt near the creek.',
 dict(six=O(3040,3500,3130,4000),nin=O(3180,4350,3225,5000),wil=T(O(1470,3310,1570,3280),V(fo,(2900,3400),(2200,3400))),bre=O(6270,4770,6500,4780),mer=O(6420,5060,6500,5080))],
['11:40 a.m.','The signal gun','The Union line finally steps off. The VI Corps drives up both sides of the Berryville Pike at Ramseur, and the XIX Corps goes through the First Woods toward Gordon. Rodes has just arrived between them.',
 dict(six=O(2630,3092,3070,3085),nin=O(3100,3082,3390,3080),rus=O(2780,3270,3020,3270),ram=O(2400,2345,2725,2350),rod=T(O(2862,2172,3040,2175),V(fo,(5200,1900),(4000,1300))),gor=T(O(3275,2137,3537,2243),V(fo,(5000,1950),(4000,1400))),lee=O(4040,2365,4040,2445),lom=O(1300,2655,1420,2630),bre=O(5770,3520,6060,3530),mer=O(5985,3650,6050,3780),tho=O(3225,5250,3245,5330),duv=O(3245,5380,3265,5460))],
['About 12:30','A gap opens','The VI Corps breaks Ramseur back past the Dinkle Barn, but the Union line stretches and splits. Rodes’s division charges into the opening. Rodes is killed as it goes in. Russell brings up the Union reserve to close the hole, and he is killed too.',
 dict(six=O(2380,2440,2700,2425),nin=O(3150,2480,3480,2520),ram=O(2380,2260,2700,2250),rod=O(2830,2330,3060,2345),rus=O(2790,2500,2960,2510),gor=O(3230,2270,3500,2330))],
['1 to 3 p.m.','A lull, and a flank march','Both sides are worn out and hold their lines. Sheridan sends for Crook, who puts one division in the First Woods and slips the other across Red Bud Run. To the north, Merritt and Averell join up near Stephenson’s Depot while Breckinridge pulls back toward town.',
 dict(six=O(2300,2525,2720,2500),rus=O(2760,2470,2930,2440),nin=O(2920,2585,3390,2705),rod=O(2862,2172,3040,2175),gor=O(3275,2137,3537,2243),ram=O(2400,2345,2725,2350),tho=T(O(3555,2705,3640,2700),V(fo,(3270,4500),(3278,3450))),duv=T(O(3850,2480,3930,2480),V(fo,(3270,4500),(3750,3100))),mer=O(5720,2110,5790,2240),ave=O(5880,1660,5900,1830),lee=O(4450,1470,4600,1385),bre=T(O(4000,1330,4100,1420),V(fo,(5700,2300),(5000,1750))),wil=O(1370,2980,1460,2900),lom=O(1330,2580,1420,2540))],
['3 p.m.','Crook hits the flank','Duval’s men wade the marsh along Red Bud Run and come in on Gordon’s left while Thoburn charges out of the First Woods. At the same time two divisions of cavalry come down the Martinsburg Pike and scatter Fitzhugh Lee’s horsemen.',
 dict(duv=O(3700,2060,3640,1930),tho=O(3420,2330,3580,2340),gor=O(3230,2080,3440,2050),nin=O(3040,2330,3330,2370),mer=O(4830,1900,4900,1530),ave=O(5020,1310,5090,1160),lee=O(4250,1230,4330,1130),bre=O(3300,1420,3420,1560))],
['4:30 p.m.','Bent back into an L','Early pulls his line in around the edge of town, one side facing east and the other facing north. Lee’s cavalry is gone from the pike, and Merritt is at Red Bud Run with nothing but open field ahead.',
 dict(bre=O(3128,1361,3111,1861),gor=O(2872,1894,3109,1891),rod=O(2611,1790,2833,1825),ram=O(2311,1811,2572,1833),six=O(2230,2130,2560,2122),rus=O(2590,2118,2790,2112),nin=O(2930,1955,3160,1960),tho=O(3250,1781,3455,1663),duv=O(3494,1705,3675,1561),mer=O(3850,1480,3980,1040),ave=O(3650,720,3750,560),lee=O(2790,560,2800,680))],
['5 p.m.','The great cavalry charge','Merritt’s brigades ride over Fort Collier and into the end of Breckinridge’s line. Averell takes Star Fort on the ridge. The infantry presses in from the east at the same moment, and Early’s last line comes apart.',
 dict(mer=O(3010,1210,3110,1060),ave=O(3190,650,3300,520),duv=O(3152,1294,3145,1530),tho=O(3144,1550,3136,1790),nin=O(3190,1980,3380,1855),six=O(2000,1735,2420,1735),rus=O(2460,1733,2700,1733),ram=O(2050,1270,2120,1268),rod=O(2200,1290,2670,1290),gor=O(2745,1050,2740,1165),bre=O(2820,930,2790,1205),lee=O(2760,590,2770,700),wil=O(1270,2470,1340,2400),lom=O(1530,1400,1630,1300))],
['Dusk','Through the streets','Early’s army streams through Winchester and south on the Valley Pike. Lomax holds Wilson off long enough to keep the road open. Fighting stops with the dark, and the Confederates never hold the town again.',
 dict(ram=T(P(39.1560,-78.1868,75,350),[[39.1765,-78.1690],[39.1655,-78.1815]]),rod=T(P(39.1500,-78.1882,75,350),[[39.1800,-78.1672],[39.1655,-78.1815]]),gor=T(P(39.1435,-78.1898,78,350),[[39.1855,-78.1652],[39.1655,-78.1815]]),bre=T(P(39.1370,-78.1910,80,350),[[39.1855,-78.1652],[39.1655,-78.1815]]),lee=T(P(39.1655,-78.1880,60,250),[[39.1850,-78.1770]]),lom=O(560,1650,610,1590),wil=T(O(420,2020,510,1950),V(fo,(1100,2700),(600,2500))),six=O(1650,1200,1950,1200),rus=O(2050,1100,2250,1100),tho=O(2400,1000,2600,1000),duv=O(2650,900,2800,900),nin=O(2500,1300,2800,1300),mer=O(2000,700,2200,650),ave=O(2300,300,2500,260))]])
# ---------------- Second Winchester (Hotchkiss) ----------------
B['w2']=dict(note='Confederate positions and routes are read from Hotchkiss’s 1863 map. Union positions are placed from written accounts.',
units=dict(hay=['c','Early’s other brigades'],gor=['c','Gordon'],joh=['c','Johnson'],out=['u','Outposts'],mil=['u','Fort Milroy garrison'],sta=['u','Star Fort garrison'],wes=['u','West Fort garrison']),
ph=[
['June 13, midday','Two columns from the south','Early comes up the Valley Pike and pushes Union troops off Pritchard’s Hill. Johnson comes up the Front Royal road until the big guns of Fort Milroy stop him.',
 dict(gor=H(435,1000,475,1012),hay=H(488,1022,528,1040),joh=H(715,1022,885,985),out=H(455,960,560,975),mil=P(39.1981,-78.1714,70,350),sta=P(39.2061,-78.1644,70,250),wes=P(39.2047,-78.1905,70,220))],
['June 13, night','Milroy stays put','Union outposts fall back to the edge of town and hold Bowers Hill overnight. Milroy pulls the rest of his men into the forts. Heavy rain falls.',
 dict(gor=H(535,880,585,895),hay=H(430,850,525,880),out=T(P(39.1765,-78.1815,45,450),h((590,860))))],
['June 14, morning','Gordon takes Bowers Hill','Gordon seizes the hill at dawn. Johnson makes noise east of town to hold Milroy’s attention. Behind the ridges to the west, Early leads three brigades around on a march of several miles.',
 dict(gor=H(577,712,622,724),out=P(39.1925,-78.1720,70,300),joh=T(H(880,745,925,680),h((900,960),(905,850))),hay=T(H(262,740,262,800),h((400,930),(275,950))))],
['June 14, 6 p.m.','The guns open on West Fort','Early’s men have come up unseen on the ridges to the west. His artillery fires for about 45 minutes, and the Louisiana brigade creeps to the edge of the woods.',
 dict(hay=T(H(405,395,505,335),h((248,640),(300,480))))],
['June 14, 6:45 p.m.','The Louisianans charge','Hays’s men run across the open ground and over the walls. The garrison falls back on the other forts, which are now under Confederate guns. Darkness ends the fight.',
 dict(hay=H(555,415,590,360),wes=T(P(39.2010,-78.1735,70,250),h((640,400))))],
['June 14, 9 p.m.','Two night marches','Milroy’s council decides to spike the guns and slip away. At about the same hour Ewell sends Johnson around by Jordan Springs to cut the road ahead of him.',
 dict(joh=T(H(1320,640,1345,662),h((960,600),(1085,480),(1200,560))))],
['June 15, before dawn','They meet at the railroad','Milroy’s column files out of the forts and up the Martinsburg Pike with no wagons and no guns. Near Stephenson’s Depot it runs into Johnson’s men lined up along the railroad.',
 dict(joh=T(H(1405,352,1470,340),h((1470,558),(1465,450))),mil=T(P(39.2325,-78.1185,60,450),[[39.2045,-78.1605],[39.2125,-78.1460],[39.2215,-78.1300]]),sta=T(P(39.2270,-78.1240,50,450),[[39.2045,-78.1575],[39.2125,-78.1460]]),wes=T(P(39.2215,-78.1300,50,350),[[39.2045,-78.1605],[39.2125,-78.1460]]),out=T(P(39.2160,-78.1410,45,300),[[39.2006,-78.1570]]),hay=H(700,430,740,400),gor=H(720,470,760,440))],
['June 15, sunrise','Milroy’s army breaks up','Attacks on the railroad bridge fail. The Stonewall Brigade comes in across the pike, and whole regiments surrender. Milroy gets away toward Harpers Ferry with a remnant.',
 dict(joh=H(1420,300,1500,250),mil=P(39.2375,-78.1235,60,200),sta=P(39.2330,-78.1290,60,200),wes=P(39.2290,-78.1340,60,150),out=P(39.2250,-78.1370,60,150))]])
# ---------------- from written accounts ----------------
W='Unit lines are sketched from written accounts, so read them as approximate.'
import io,contextlib
with contextlib.redirect_stdout(io.StringIO()): from kgeo import fk
C=lambda x1,y1,x2,y2,mn=170:seg(*geo(fk,[(x1,y1),(x2,y2)]),mn)   # Hotchkiss's Battle of Kernstown map, pixels of the scan shown 1492 wide
v=lambda *q:V(fk,*q)
B['k1']=dict(note='Positions are read from the map of this battle by Jedediah Hotchkiss, Jackson’s mapmaker. It marks brigades and guns but few hours, so some in-between positions and all the timing come from written accounts.',units=dict(ash=['c','Ashby',1],ful=['c','Fulkerson'],gar=['c','Garnett'],bur=['c','Burks'],kim=['u','Kimball'],lef=['u','Union left'],tyl=['u','Tyler']),
ph=[
['9 a.m.','Ashby opens fire','Ashby’s cavalry and guns come up to Kernstown. The Union side takes it for another cavalry probe. Kimball gathers his men on Pritchard’s Hill, with a brigade across the pike and Tyler in reserve.',
 dict(ash=C(1105,872,1195,872),kim=C(1062,600,1072,700,300),lef=C(1180,657,1240,680),tyl=P(39.1590,-78.1880,0,450))],
['Midday','Jackson arrives','Sixteen Union guns on the hill drive Ashby back. Jackson’s infantry comes up tired from two days of hard marching. He believes only a rear guard is in front of him.',
 dict(ash=C(1215,880,1290,875),ful=C(985,935,1035,948),gar=C(1045,966,1100,960),bur=C(1040,1008,1092,1000))],
['2:15 to 3:30 p.m.','West to Sandy Ridge','Jackson swings around the Union guns and climbs Sandy Ridge with artillery and infantry. From the top he learns that he is facing a whole division. “We are in for it,” he reportedly says.',
 dict(ful=T(C(765,650,805,655),v((940,910),(980,860),(980,760),(925,700),(840,680))),gar=T(C(805,700,850,690),v((950,930),(870,920),(800,895),(770,880),(740,835),(750,770))),bur=T(C(735,768,790,756),v((950,930),(870,920),(800,895),(770,880),(740,835))))],
['4 p.m.','Tyler hits the stone wall','Tyler takes his brigade out Cedar Creek Grade and turns south against the ridge, his regiments packed one behind another. The Virginians reach a stone wall first and stop him cold.',
 dict(tyl=T(C(742,538,802,534),v((925,458),(920,490),(875,512))),ful=C(763,600,784,605),gar=C(788,607,828,632))],
['4:30 to 6 p.m.','Kimball feeds the fight','Kimball sends more regiments down off Pritchard’s Hill against the Confederate right. The fight at the wall goes on for about two hours, and the Virginians’ cartridge boxes run empty.',
 dict(kim=T(C(862,587,890,650),v((980,610),)),bur=C(832,638,856,664),tyl=C(772,550,848,560))],
['6 p.m.','Garnett falls back','Out of ammunition, Garnett pulls the Stonewall Brigade out without orders, and the rest of the line goes with it. Jackson later has him arrested for it. Night covers the retreat up the pike.',
 dict(gar=T(C(860,905,890,925),v((790,740),(760,850))),ful=T(C(785,885,815,905),v((745,770),(738,830))),bur=T(C(805,770,850,745),v((835,690),)),ash=C(1060,945,1130,940),tyl=C(765,625,825,645),kim=C(840,660,890,690))]])
B['w1']=dict(note=W,units=dict(win=['c','Winder'],tay=['c','Taylor'],tri=['c','Trimble'],gor=['u','Gordon (Union)'],hat=['u','Hatch',1],don=['u','Donnelly']),
ph=[
['First light','Fog over the hills','Banks has a thin line in front of the town: Gordon’s brigade on Bowers Hill, cavalry in the center, and Donnelly covering the roads from the southeast. Jackson and Ewell come up two roads at once.',
 dict(gor=P(39.1770,-78.1800,25,650),hat=P(39.1735,-78.1700,0,350),don=P(39.1705,-78.1605,-15,650),win=P(39.1590,-78.1865,20,450),tri=P(39.1590,-78.1605,0,450),tay=P(39.1520,-78.1880,20,450))],
['About 5:40 a.m.','A bloody start on the right','The 21st North Carolina walks into fire from behind stone fences and is thrown back. On the pike, Winder drives Union skirmishers off a hill and Jackson rolls guns onto it. The two sides’ artillery trades fire at close range.',
 dict(tri=P(39.1660,-78.1607,0,450),win=P(39.1665,-78.1850,25,500),tay=P(39.1560,-78.1890,20,450))],
['7 a.m.','Taylor goes left','Jackson sends Taylor’s Louisiana brigade along Abrams Creek, around the end of the Union line and under fire the whole way. On the other flank, Trimble starts working around past the Millwood road.',
 dict(tay=T(P(39.1745,-78.1920,50,500),[[39.1640,-78.1925]]),tri=P(39.1690,-78.1560,40,450),don=P(39.1735,-78.1620,10,500))],
['7:30 a.m.','Over Bowers Hill','Taylor’s men go up the hill in line, and Gordon’s right is overlapped. Both ends of the Union line give way within minutes.',
 dict(tay=P(39.1795,-78.1810,60,550),win=P(39.1735,-78.1800,25,500),gor=P(39.1815,-78.1725,45,400),tri=P(39.1735,-78.1580,30,450),don=P(39.1780,-78.1630,20,350),hat=P(39.1790,-78.1680,0,300))],
['8 a.m. or so','A race through town','The Union regiments crowd through the narrow streets while townspeople throw things and shoot from their houses. Banks tries to rally his men and can’t.',
 dict(gor=T(P(39.1960,-78.1592,60,300),[[39.1845,-78.1665]]),hat=P(39.2010,-78.1555,50,300),don=T(P(39.1915,-78.1622,70,300),[[39.1850,-78.1640]]),tay=P(39.1850,-78.1690,20,400),win=P(39.1800,-78.1700,20,400),tri=P(39.1805,-78.1600,20,400))],
['Late morning','The pursuit runs out','Jackson’s infantry is worn out and his cavalry is nowhere to be found. The chase ends around Stephenson’s Depot. Banks reaches Martinsburg early in the afternoon and crosses the Potomac that night.',
 dict(gor=T(P(39.2480,-78.1015,55,350),[[39.2125,-78.1460],[39.2300,-78.1200]]),hat=T(P(39.2530,-78.0980,55,300),[[39.2125,-78.1460],[39.2300,-78.1200]]),don=T(P(39.2430,-78.1050,55,350),[[39.2125,-78.1460],[39.2300,-78.1200]]),tay=T(P(39.2215,-78.1300,50,350),[[39.2006,-78.1556]]),win=T(P(39.2290,-78.1210,50,350),[[39.2006,-78.1556],[39.2125,-78.1460]]),tri=T(P(39.2130,-78.1450,45,350),[[39.1950,-78.1580]]))]])
B['k2']=dict(note=W,units=dict(gor=['c','Gordon'],ram=['c','Ramseur'],wha=['c','Breckinridge'],rod=['c','Rodes'],vau=['c','Vaughn',1],mul=['u','Mulligan'],tho=['u','Thoburn'],hay=['u','Hayes'],ave=['u','Averell',1]),
ph=[
['10 a.m.','Early hides his infantry','Union cavalry has been skirmishing south of Kernstown all morning. Crook forms up on the old 1862 battlefield, sure that he faces only horsemen. Early keeps his divisions out of sight in the woods.',
 dict(mul=P(39.1445,-78.1935,0,600),hay=P(39.1470,-78.1845,0,450),tho=P(39.1540,-78.1935,0,500),ave=P(39.1560,-78.1740,0,350),gor=P(39.1345,-78.1955,0,600),ram=P(39.1385,-78.2100,20,500),wha=P(39.1290,-78.1890,0,450),rod=P(39.1220,-78.1950,0,450),vau=P(39.1360,-78.1870,0,350))],
['Around noon','The fight for the church','Mulligan’s men push forward to Opequon Church. Gordon’s line comes out of the trees at them, and they fall back from the churchyard wall to the stone wall below Pritchard’s Hill.',
 dict(gor=P(39.1390,-78.1955,0,600),mul=T(P(39.1450,-78.1935,0,600),[[39.1405,-78.1950]]))],
['Early afternoon','Crook orders the attack','Mulligan thinks the army should pull back. Crook sends Thoburn up on his right and tells them to go forward. Averell rides for the Confederate rear and runs into Vaughn on the Front Royal road. Breckinridge slides into a ravine east of the pike.',
 dict(tho=T(P(39.1465,-78.2030,20,450),[[39.1520,-78.2010]]),ram=P(39.1420,-78.2085,20,500),hay=P(39.1445,-78.1860,0,450),wha=T(P(39.1420,-78.1795,55,500),[[39.1330,-78.1800]]),ave=T(P(39.1500,-78.1605,0,300),[[39.1560,-78.1640]]),vau=T(P(39.1440,-78.1600,0,350),[[39.1340,-78.1680]]),rod=P(39.1290,-78.1930,0,450))],
['3 p.m.','Out of the ravine','Breckinridge’s men come up out of the ravine and fire into the flank of Hayes’s brigade. The future president’s line breaks and runs for Pritchard’s Hill. The whole Union left is gone in half an hour.',
 dict(wha=P(39.1465,-78.1845,60,550),hay=P(39.1520,-78.1895,50,300),ave=T(P(39.1750,-78.1560,0,250),[[39.1612,-78.1560]]),vau=P(39.1580,-78.1590,0,300))],
['Late afternoon','Mulligan is surrounded','Ramseur drives Thoburn off. Mulligan is now hit from three sides. He is shot while trying to steady his men, and is carried to the Pritchard house, mortally wounded.',
 dict(ram=P(39.1478,-78.1990,60,500),gor=P(39.1440,-78.1935,0,500),wha=P(39.1495,-78.1885,80,500),mul=P(39.1500,-78.1930,0,350),tho=P(39.1560,-78.1960,30,350),hay=P(39.1580,-78.1870,30,300))],
['Evening','Back through Winchester','Crook’s men pour north through town and into the old forts by sunset. During the night they slip away toward Bunker Hill.',
 dict(mul=T(P(39.1981,-78.1714,70,300),[[39.1655,-78.1815],[39.1800,-78.1690]]),tho=T(P(39.2061,-78.1644,70,300),[[39.1655,-78.1815],[39.1850,-78.1700]]),hay=T(P(39.2070,-78.1520,45,350),[[39.1655,-78.1815],[39.1855,-78.1650]]),ave=T(P(39.2215,-78.1300,50,300),[[39.1950,-78.1560]]),rod=T(P(39.1880,-78.1620,20,400),[[39.1465,-78.1890],[39.1655,-78.1815]]),gor=T(P(39.1790,-78.1690,20,400),[[39.1655,-78.1815]]),wha=T(P(39.1730,-78.1690,20,400),[[39.1620,-78.1830]]),ram=T(P(39.1720,-78.1800,20,400),[[39.1600,-78.1880]]),vau=P(39.1850,-78.1500,20,300))]])
B['rf']=dict(note='Accounts disagree on the hour of the main fight, so the later steps have no clock time. '+W,units=dict(cav=['c','Vaughn and Jackson',1],ram=['c','Ramseur'],inf=['u','Averell’s infantry'],hor=['u','Averell’s cavalry',1]),
ph=[
['11 a.m.','Guns at Stephenson’s Depot','Averell has been skirmishing down the pike since nine. Confederate cavalry, fighting on foot with artillery behind them, stops him near the depot.',
 dict(cav=P(39.2255,-78.1255,-40,500),inf=P(39.2330,-78.1160,-40,500),hor=P(39.2375,-78.1130,-40,450))],
['Afternoon','Ramseur marches out','Early told Ramseur to stay behind Winchester’s defenses. Ramseur goes forward anyway, hoping to catch the Union column by surprise.',
 dict(ram=P(39.2120,-78.1465,45,400))],
['The clash','A volley, then the flank','Ramseur’s line checks the first attack. But the Union right reaches past his left, and infantry and cavalry fold it up before his men have finished forming.',
 dict(ram=P(39.2215,-78.1315,-45,550),cav=P(39.2180,-78.1270,-45,300),inf=P(39.2262,-78.1262,-45,600),hor=T(P(39.2275,-78.1370,20,450),[[39.2345,-78.1270]]))],
['Evening','Four guns and 300 men','The Confederate line breaks and runs for Winchester, leaving four guns and nearly 300 prisoners. Averell doesn’t chase them into the town, and Early pulls everything south to Fisher’s Hill.',
 dict(ram=T(P(39.1990,-78.1570,50,350),[[39.2125,-78.1460]]),cav=P(39.2030,-78.1500,50,300),inf=P(39.2205,-78.1320,-45,500),hor=P(39.2205,-78.1410,20,400))]])
out={}
for k,b in B.items():
    st={}
    for p in b['ph']:
        for u,q in p[3].items():
            assert u in b['units'],u
            st[u]=q
    out[k]=dict(note=b['note'],units=b['units'],ph=[dict(t=p[0],n=p[1],x=p[2],m={u:(q if isinstance(q,dict) else {'p':q}) for u,q in p[3].items()}) for p in b['ph']])
w2=out['w2'];st={}
for q in w2['ph'][:5]:
    for u,v in q['m'].items(): st[u]={'p':v['p']}
out['dep63']=dict(note=w2['note'],units=w2['units'],from_=st,ph=w2['ph'][5:]);w2['ph']=w2['ph'][:6]
# ---------------- the guns ----------------
# G[battle] = units {id:[side,name,2,guns drawn]}, moves {step:{id:position}}, off {step:[ids gone from this step on]}
def F(x1,y1,x2,y2): return seg(*geo(fo,[(x1,y1),(x2,y2)]),60)
def K(x1,y1,x2,y2): return seg(*geo(fw,[(x1,y1),(x2,y2)]),60)
G={}
G['w3']=(dict(cr=['c','Ramseur’s guns',2,6],br=['c','Braxton’s guns',2,12],bz=['c','Breathed’s guns',2,8],cg=['c','Gordon’s guns',2,6],co=['c','Rodes’s guns',2,8],ch=['c','Chapman’s guns',2,4],cl=['c','Last-line guns',2,8],
  tk=['u','Tompkins’s guns',2,24],xg=['u','XIX Corps guns',2,4],dp=['u','Du Pont’s guns',2,18]),
 {0:dict(cr=F(2805,2922,2852,2905)),
  2:dict(cr=F(2335,2400,2410,2378),br=F(3148,1862,3252,1875),bz=F(3979,2372,3980,2440),cg=F(3587,2205,3648,2235),co=F(2839,2377,2905,2394),tk=F(2844,3191,2904,3196)),
  4:dict(tk=F(2650,2845,2843,2866),xg=F(3361,2644,3408,2657)),
  5:dict(dp=F(3935,2325,4010,2268)),
  6:dict(cr=F(2340,1845,2420,1850),ch=P(39.2016,-78.1537,-20,70)),
  7:dict(cr=F(2232,1301,2285,1316),cl=F(2731,1294,2791,1231),dp=F(3157,1239,3146,1286),tk=F(2307,1726,2397,1726))},
 {4:['bz','co'],5:['cg'],6:['br','xg'],8:['cr','ch','cl']})
G['w2']=(dict(fm=['u','Fort Milroy’s guns',2,6],sf=['u','Star Fort’s guns',2,6],wf=['u','West Fort’s guns',2,6],cb=['c','Carpenter’s guns',2,4],gg=['c','Gordon’s guns',2,8],da=['c','Dance’s guns',2,12],ca=['c','Carrington’s guns',2,8],jd=['c','Johnson’s guns',2,8]),
 {0:dict(fm=P(39.1979,-78.1729,70,110),sf=P(39.2060,-78.1659,70,90),wf=P(39.2043,-78.1920,70,90),cb=K(1249,1633,1262,1634)),
  2:dict(gg=K(1012,1178,1028,1180)),
  3:dict(da=K(622,658,669,622),ca=K(802,553,830,537)),
  4:dict(ca=P(39.2062,-78.1945,70,120))},
 {2:['cb'],4:['wf']})
G['dep63']=({},{1:dict(jd=K(2355,566,2396,574))},{1:['fm','sf','da','ca','gg']})
G['k1']=(dict(dg=['u','Daum’s guns',2,16],cw=['c','Chew’s guns',2,3],jg=['c','Jackson’s guns',2,15]),
 {0:dict(dg=C(1107,580,1080,670),cw=C(1122,850,1134,850,60)),1:dict(cw=C(1216,850,1228,850,60),jg=C(1040,955,1082,955)),2:dict(jg=C(765,760,795,725)),5:dict(jg=C(895,925,925,935),cw=C(1090,925,1102,925,60))},{})
G['w1']=(dict(gb=['u','Bowers Hill guns',2,7],hb=['u','Camp Hill guns',2,2],db=['u','Donnelly’s guns',2,7],wg=['c','Winder’s guns',2,16],lt=['c','Latimer’s guns',2,4]),
 {0:dict(gb=P(39.1757,-78.1790,25,150),hb=P(39.1726,-78.1672,0,60),db=P(39.1716,-78.1583,-15,120)),
  1:dict(wg=P(39.1679,-78.1857,25,260)),2:dict(lt=P(39.1662,-78.1622,0,80))},{3:['gb','hb','db'],4:['wg','lt']})
G['rf']=(dict(vg=['c','Vaughn’s guns',2,4],ag=['u','Averell’s guns',2,12]),
 {0:dict(vg=P(39.2222,-78.1283,-40,70),ag=P(39.2321,-78.1176,-40,200)),2:dict(ag=P(39.2275,-78.1246,-45,200))},{3:['vg']})
G['k2']=(dict(dp=['u','Du Pont’s guns',2,8],eg=['c','Early’s guns',2,12]),
 {0:dict(dp=P(39.1481,-78.1925,0,180)),4:dict(dp=P(39.1575,-78.1925,20,150)),5:dict(eg=P(39.1815,-78.1715,20,200))},{5:['dp']})
for k,(us,mv,off) in G.items():
    b=out[k];b['units'].update(us)
    for i,m in mv.items():
        for u,q in m.items(): assert u in b['units'],u; b['ph'][i]['m'][u]={'p':q}
    for i,l in off.items(): b['ph'][i]['off']=l
    if k=='w2':
        for i in range(5):
            for u,v in b['ph'][i]['m'].items():
                if b['units'][u][2:]: out['dep63']['from_'][u]={'p':v['p']}
        for u in ('cb','wf'): out['dep63']['from_'].pop(u)
s='// Battles step by step. Each phase lists only the units that move; the rest stay where they were.\n// units: id: [side, name, 1 if cavalry or 2 if artillery, guns drawn in 3D]   off: units gone from this step on   m: id: {p: [lat, lng, angle of the line, length in metres], v: points passed on the way}\nconst BATTLES = {\n'
for k,b in out.items():
    s+=f"  {k}: {{note: {json.dumps(b['note'],ensure_ascii=False)},\n    units: {json.dumps(b['units'],ensure_ascii=False)},{chr(10)+'    from: '+json.dumps(b['from_'])+',' if 'from_' in b else ''}\n    ph: [\n"+',\n'.join('      '+json.dumps(p,ensure_ascii=False) for p in b['ph'])+"\n    ]},\n"
open('site/battles.js','w').write(s+'};\n')
