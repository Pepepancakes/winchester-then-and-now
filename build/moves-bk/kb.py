# Rewrites the k1 and k2 blocks of site/battles.js: keeps every step and its text, sets unit moves, in-between moments, formations and clocks.
import json,re,math,sys
sys.path.insert(0,'scratch');from hk import ll
r5=lambda v:round(v,5)
def LL(x,z): return [r5(39.18-z/111132),r5(x/86291.37-78.16)]
def S(xa,za,xb,zb,mn=0):   # a line between two points in metres (x east, z south)
    return LL((xa+xb)/2,(za+zb)/2)+[round(math.degrees(math.atan2(-(zb-za),xb-xa))),max(mn,round(math.hypot(xb-xa,zb-za)))]
def M(x,z,a,l): return LL(x,z)+[a,l]
def XZ(x,y):
    la,lo=ll(x,y);return (lo+78.16)*86291.37,(39.18-la)*111132
def C(x1,y1,x2,y2,mn=0):   # a line between two points of Hotchkiss's map (pixels of the scan shown 1492 wide)
    return S(*XZ(x1,y1),*XZ(x2,y2),mn)
def vh(*q): return [[r5(a) for a in ll(x,y)] for x,y in q]
def vm(*q): return [LL(x,z) for x,z in q]
def U(p,f=None,v=None,road=0,e=0):
    o={'p':p}
    if v: o['v']=v
    if f: o['f']=f
    if road: o['road']=1
    if e: o['e']=1
    return o
K={}
# ---------------- First Kernstown ----------------
ashK=[39.13632,-78.18878,-4,713]
k1=[dict(m=dict(ash=U(ashK),kim=U([39.14899,-78.19628,-78,626]),lef=U([39.14711,-78.18315,-20,481]),tyl=U([39.159,-78.188,0,450]),dg=U([39.15019,-78.19392,-109,565]),cw=U([39.1377,-78.19065,-3,101]),
            oh8=U(S(-2720,4060,-2400,4040),'skirm',e=1))),
 dict(clock=[9.5,14],mid=[
   dict(t='About 10:30',n='The 8th Ohio and the guns on the hill push Ashby back south of Kernstown.',m=dict(oh8=U(S(-2830,4690,-2480,4720),'skirm',e=1),ash=U(C(1105,926,1185,934),'skirm'))),
   dict(t='About 11',n='Sullivan’s brigade moves up east of the pike.',m=dict(lef=U(C(1195,700,1240,708)))),
   dict(t='About 1 p.m.',n='Ashby pushes skirmishers at the Union left. Jackson’s infantry is coming up the pike.',m=dict(ash=U(C(1198,721,1238,721),'skirm'),cw=U([39.1372,-78.18221,-5,87],'limber'),
        ful=U(S(-2880,5760,-2990,6130),'col',e=1),gar=U(S(-3010,6190,-3140,6480),'col',e=1),jg=U(S(-3160,6520,-3260,6740),'limber',e=1),bur=U(S(-3275,6780,-3400,7060),'col',e=1)))],
   m=dict(ash=U([39.13546,-78.17991,-1,533]),ful=U([39.13335,-78.19999,-24,344],road=1),gar=U([39.13156,-78.19513,-1,374],road=1),bur=U([39.1292,-78.19546,1,346],road=1),cw=U([39.1372,-78.18221,-5,87]),jg=U([39.13211,-78.1961,-8,286],road=1),
          lef=U(C(1195,700,1240,708)),oh8=U(S(-2830,4690,-2480,4720),'skirm',e=1))),
 dict(clock=[14.25,15.5],mid=[
   dict(t='About 2:30',n='Carpenter’s guns go forward and open on the hill. Fulkerson starts north across the open fields, with the 33rd Virginia behind him, and the Union rifled guns find the column.',
        m=dict(jg=U(C(995,864,1023,866)),ful=U(C(979,835,979,790),'col',vh((945,891),(979,850))),gar=U(C(950,888,972,858),'col'))),
   dict(t='About 3',n='Fulkerson crosses the Middle Road and shelters in a locust grove at the foot of Sandy Ridge. Jackson leads the guns and the rest of the infantry round by Mrs. Massie’s.',
        m=dict(ful=U(C(872,668,890,700),v=vh((979,746),(951,713),(918,718)),e=1),gar=U(C(815,893,775,882),'col',vh((950,930),(870,920))),jg=U(C(742,845,750,800),'limber',vh((950,930),(870,920),(800,895),(770,880))),bur=U(C(905,925,865,920),'col',vh((950,935))))),],
   m=dict(ful=U([39.14831,-78.21639,2,260],v=vh((850,655)),e=1),gar=U([39.14664,-78.21303,18,292],v=vh((770,880),(740,835),(750,770))),bur=U([39.14334,-78.21717,15,346],v=vh((800,895),(770,880),(740,835))),jg=U([39.14424,-78.2161,49,245]),
          fun=U(C(655,662,688,662,180)))),
 dict(clock=[15.5,16.75],mid=[
   dict(t='About 3:45',n='Tyler’s brigade marches west on Cedar Creek Grade.',m=dict(tyl=U(S(-3080,2020,-3520,2180),'col',road=1))),
   dict(t='4 p.m.',n='Tyler turns in at a gate and goes south through the woods in a packed column. The 27th Virginia meets him, and the 21st forms on its right.',
        m=dict(tyl=U(C(872,505,868,568),'col',vh((929,459),(900,492))),gar=U(S(-4690,3185,-4600,3330),'skirm'),bur=U(C(835,615,853,633)))),
   dict(t='About 4:20',n='Fulkerson’s two regiments run for the stone wall and get there ahead of the 1st West Virginia. Their volley stops it about sixty yards off.',
        m=dict(ful=U(S(-5150,3106,-4985,3118)),tyl=U([39.15482,-78.2166,4,377])))],
   m=dict(tyl=U([39.15482,-78.2166,4,377]),ful=U(S(-5150,3106,-4985,3118)),gar=U(S(-4975,3120,-4700,3186)),bur=U(S(-4672,3212,-4470,3352)),ucv=U(S(-5240,2700,-5290,2860),'col',vm((-5101,2340)),e=1))),
 dict(clock=[16.75,18],mid=[
   dict(t='About 5',n='Five regiments, about 1,600 men, come down off Pritchard’s Hill and cross the fields toward the ridge.',m=dict(kim=U(C(940,598,946,656),v=vh((1010,612))))),],
   m=dict(kim=U([39.15066,-78.20981,-66,373]),bur=U([39.14884,-78.21205,-39,196]),tyl=U([39.15378,-78.2141,-5,458]),v5=U(S(-4410,3535,-4335,3625),v=vm((-4762,3911),(-4560,3700)),e=1))),
 dict(clock=[18,19],mid=[
   dict(t='Just after 6',n='Garnett’s men, out of cartridges, go back down the ridge. The 14th and 13th Indiana cross a second wall near the guns and take two of them.',
        m=dict(gar=U(C(785,690,798,735),'rout'),kim=U([39.1478,-78.2105,-22,337]),tyl=U([39.1493,-78.21564,-10,387]),jg=U(C(772,800,780,840),'limber'),ful=U(C(742,640,748,690),'rout'))),
   dict(t='About 6:30',n='Two regiments, the 5th and 42nd Virginia, make a stand across the ridge and stall the pursuit. Union cavalry comes down the lane west of the ridge and Funsten’s riders meet it.',
        m=dict(v5=U(S(-5235,4032,-5126,4064),v=vm((-4640,3700),(-4850,3900)),e=1),bur=U(C(733,756,756,770),v=vh((800,700),(775,745))),gar=U(C(760,835,775,870),'rout'),ful=U(C(742,770,738,815),'rout'),ucv=U(S(-5345,3180,-5275,3420),'col',road=1,e=1),fun=U(S(-5380,3720,-5180,3700),e=1)))],
   m=dict(gar=U([39.13625,-78.2089,-43,222],'col'),ful=U([39.13781,-78.21368,-35,208],'col',vh((738,830))),bur=U(C(733,756,756,770)),ash=U([39.1326,-78.1934,-2,496]),tyl=U([39.1493,-78.21564,-10,387]),kim=U([39.1478,-78.2105,-22,337]),
          jg=U([39.13508,-78.20669,-31,192],'limber',vh((800,895))),cw=U([39.13358,-78.19347,-6,88]),v5=U(S(-5235,4032,-5126,4064),e=1),ucv=U(S(-5345,3180,-5275,3420),'col',e=1),fun=U(S(-5380,3720,-5180,3700),e=1)))]
K['k1']=dict(steps=k1,units={"ash": ["c", "Ashby", 1], "ful": ["c", "Fulkerson"], "gar": ["c", "Garnett"], "bur": ["c", "Burks"], "kim": ["u", "Kimball"], "lef": ["u", "Union left"], "tyl": ["u", "Tyler"], "dg": ["u", "Daum’s guns", 2, 16], "cw": ["c", "Chew’s guns", 2, 3], "jg": ["c", "Jackson’s guns", 2, 15],
  "oh8": ["u", "8th Ohio"], "v5": ["c", "5th Virginia"], "fun": ["c", "Funsten", 1], "ucv": ["u", "Union cavalry", 1]})
# ---------------- Second Kernstown ----------------
lane=S(-3180,4082,-2560,3922)          # north side of Pritchard's Lane, the house to the pike
atwall=S(-3176,4090,-2990,4008)        # behind the stone wall by the house
k2=[dict(m=dict(mul=U(lane),hay=U(S(-2150,2010,-2240,2360),'col',e=1),tho=U(S(-4600,3330,-4080,3250),e=1),ave=U([39.156,-78.174,0,350]),gor=U(S(-3950,5080,-3350,5030)),ram=U(S(-2880,5760,-3000,6150),'col',e=1),
            wha=U(S(-2380,5680,-1930,5640),e=1),rod=U([39.122,-78.195,72,450],'col'),vau=U([39.136,-78.187,0,350],'skirm'),dp=U([39.1481,-78.1925,0,180]),duf=U(S(-2760,4560,-2480,4580),'skirm',e=1))),
 dict(clock=[10,12],mid=[
   dict(t='About 10:30',n='Mulligan’s skirmishers work forward to Opequon Church. Duffié’s tired cavalry falls back behind the infantry.',m=dict(mul=U(S(-3190,4480,-2700,4440),'skirm'),duf=U(S(-2560,4150,-2600,4330),'col',e=1),vau=U(S(-2100,5050,-1800,5020),'col',e=1))),
   dict(t='About 11:30',n='Gordon’s men come out of Barton’s Woods toward the church.',m=dict(gor=U(S(-3650,4840,-3050,4790)),mul=U(S(-3190,4460,-2700,4420))))],
   m=dict(gor=U(S(-3560,4735,-2860,4690)),mul=U(lane),duf=U(S(-2540,3780,-2500,3960),'col',e=1),vau=U(S(-1700,5000,-1400,4960),'col',e=1))),
 dict(clock=[12,13.75],mid=[
   dict(t='About 1 p.m.',n='Ramseur files off to the left toward the Middle Road. Wharton’s division goes into the ravine of Hoge Run east of the pike. Hayes’s brigade comes down the pike.',
        m=dict(ram=U(S(-3600,5330,-3950,5560),'col',e=1),wha=U(S(-2040,5380,-1985,4960),'col'),hay=U(S(-2490,3300,-2500,3700),'col',road=1),tho=U(S(-4640,3600,-4130,3520),e=1))),
   dict(t='About 1:30',n='The Union line goes forward. Mulligan gets just past the church and meets Gordon. Hayes pushes skirmishers south, east of the pike.',
        m=dict(mul=U(S(-3220,4590,-2700,4550)),hay=U(S(-2520,4330,-2050,4400)),ram=U(S(-4760,4500,-4120,4640)),wha=U(S(-1790,4930,-1640,4640),'col',vm((-1960,4900)),e=1)))],
   m=dict(tho=U(S(-4660,3900,-4150,3810),e=1),ram=U(S(-4820,4470,-4090,4650)),hay=U(S(-2520,4400,-2050,4470)),wha=U(S(-1700,4900,-1600,4350),e=1),ave=U([39.15,-78.1605,0,300],v=[[39.156,-78.164]]),vau=U([39.144,-78.16,0,350],v=[[39.134,-78.168]]),
          rod=U([39.129,-78.193,72,450],'col',road=1),mul=U(S(-3220,4590,-2700,4550)),jac=U(S(-5480,4520,-5380,4800),e=1))),
 dict(clock=[13.75,15],mid=[
   dict(t='About 2:45',n='Wharton’s men come over the crest forty yards from Hayes’s left and fire down his line. The 36th Ohio is hit first, then the 23rd.',m=dict(wha=U(S(-1960,4760,-1860,4260)),hay=U(S(-2520,4380,-2100,4330)))),
   dict(t='About 3',n='Hayes’s brigade breaks for Pritchard’s Hill. Union cavalry charges to cover it.',m=dict(hay=U(S(-2640,3820,-2560,3560),'rout'),wha=U(S(-2330,4500,-2180,4000)),duf=U(S(-2300,3830,-2260,4000),e=1)))],
   m=dict(wha=U([39.1465,-78.1845,60,550]),hay=U(S(-3010,3460,-2760,3360)),ave=U([39.175,-78.156,0,250],'rout',[[39.1612,-78.156]]),vau=U([39.158,-78.159,0,300]),duf=U(S(-2420,3560,-2380,3720),e=1))),
 dict(mid=[
   dict(t='A little later',n='Mulligan’s left brigade gives way. Harris pulls his regiments back to the stone wall along Pritchard’s Lane, and Gordon’s men follow into the dry bed of Hoge Run. Crook calls Thoburn back.',
        m=dict(mul=U(S(-3180,4086,-2760,3980)),gor=U(S(-3400,4420,-2700,4400)),tho=U(S(-4250,3350,-3800,3180),'col',e=1),ram=U(S(-4350,4130,-3760,4120))))],
   m=dict(ram=U([39.1462,-78.2,60,500]),gor=U(S(-3330,4265,-2730,4225)),wha=U([39.1465,-78.189,80,500]),mul=U(atwall),tho=U([39.156,-78.196,30,350],'col'),hay=U([39.158,-78.187,30,300]),dp=U([39.1575,-78.1925,20,150],'limber'),
          duf=U(S(-2330,2700,-2260,2440),'col',road=1,e=1))),
 dict(m=dict(mul=U([39.1981,-78.1714,70,300],'rout',[[39.1655,-78.1815],[39.18,-78.169]],1),tho=U([39.2061,-78.1644,70,300],'col',[[39.1655,-78.1815],[39.185,-78.17]],1),hay=U([39.207,-78.152,45,350],'col',[[39.1655,-78.1815],[39.1855,-78.165]],1),
          ave=U([39.2215,-78.13,50,300],'rout',[[39.195,-78.156]]),rod=U([39.188,-78.162,20,400],v=[[39.1465,-78.189],[39.1655,-78.1815]],road=1),gor=U([39.179,-78.169,20,400],v=[[39.1655,-78.1815]],road=1),wha=U([39.173,-78.169,20,400],v=[[39.162,-78.183]]),
          ram=U([39.172,-78.18,20,400],v=[[39.16,-78.188]]),vau=U([39.185,-78.15,20,300]),eg=U([39.1815,-78.1715,20,200])),off=['dp','duf','jac'])]
K['k2']=dict(steps=k2,units={"gor": ["c", "Gordon"], "ram": ["c", "Ramseur"], "wha": ["c", "Breckinridge"], "rod": ["c", "Rodes"], "vau": ["c", "Vaughn", 1], "mul": ["u", "Mulligan"], "tho": ["u", "Thoburn"], "hay": ["u", "Hayes"], "ave": ["u", "Averell", 1], "dp": ["u", "Du Pont’s guns", 2, 8], "eg": ["c", "Early’s guns", 2, 12],
  "duf": ["u", "Duffié", 1], "jac": ["c", "W. L. Jackson", 1]})
NOTE={'k1':'Positions are read from the map of this battle by Jedediah Hotchkiss, Jackson’s mapmaker. It marks regiments, guns and routes but few hours. The hours and the moments in between come from written accounts, and a few places are estimates. The stone wall follows the 2020 lidar survey, which puts it a little north of where Hotchkiss drew it.',
      'k2':'Unit lines are sketched from written accounts, so read them as approximate. Sources disagree on some hours and on where Thoburn and Hayes stood in the morning.'}
def main():
    L=open('site/battles.js').read().split('\n')
    for bid,d in K.items():
        i=next(k for k,l in enumerate(L) if l.startswith('  %s: {'%bid))
        L[i]='  %s: {note: %s,'%(bid,json.dumps(NOTE[bid],ensure_ascii=False))
        L[i+1]='    units: '+json.dumps(d['units'],ensure_ascii=False)+','
        assert L[i+2].strip()=='ph: ['
        for j,s in enumerate(d['steps']):
            k=i+3+j;old=json.loads(L[k].strip().rstrip(','));new={q:old[q] for q in ('t','n','x')}
            if 'clock' in s: new['clock']=s['clock']
            if 'mid' in s: new['mid']=s['mid']
            new['m']=s['m']
            if 'off' in s: new['off']=s['off']
            L[k]='      '+json.dumps(new,ensure_ascii=False)+(',' if j<len(d['steps'])-1 else '')
        assert L[i+3+len(d['steps'])].strip()==']},',L[i+3+len(d['steps'])][:40]
    open('site/battles.js','w').write('\n'.join(L))
if __name__=='__main__': main()
