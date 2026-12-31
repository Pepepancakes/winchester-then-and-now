# Second Winchester (w2) and Stephenson's Depot (dep63): regiments and batteries split out of the brigades where a report or
# Hotchkiss's map places them. Run from the worktree root: python3 scratch/reg63.py   (rewrites only those two blocks of site/battles.js).
# Starts from scratch/battles.base.js (the file as it was before this pass), so it can be run again.
# Sources by key (see site/units.js): hays = Hays's report, OR 27/2 pp. 477-478; ear = Early; ejr = Johnson; steu = Steuart p. 507-508;
# will = Williams p. 512; walk = Walker pp. 516-517; ell = Elliott pp. 57-59; keif = Keifer pp. 60-62; alex = Alexander p. 87; r122 = Milroy; hot = Hotchkiss.
import json,subprocess,re,os,shutil,sys
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
BASE=R+'scratch/battles.base.js'
if not os.path.exists(BASE): shutil.copy(R+'site/battles.js',BASE)
OLD=json.loads(subprocess.check_output(['node','-e',"const fs=require('fs');const s=fs.readFileSync('"+BASE+"','utf8');console.log(JSON.stringify(new Function(s+';return BATTLES')()))"]))
def P(la,ln,a,L,f=None,e=0,v=None,road=0):
    d={"p":[la,ln,a,L]}
    if v: d["v"]=v
    if f: d["f"]=f
    if road: d["road"]=1
    if e: d["e"]=1
    return d
B={k:OLD[k] for k in ('w2','dep63')}
if '--same' not in sys.argv:
    # ------------------------------------------------------------ Second Winchester
    b=B['w2'];U=b['units'];F=b['from'];S=b['ph']
    U['wes'][1]='110th Ohio';U['out'][1]='123rd Ohio';U['sta'][1]='6th Maryland';U['wf'][1]='Battery L, 5th U.S. Artillery';U['sf'][1]='Baltimore Battery'
    U.update({"l58":["c","5th and 8th Louisiana"],"n57":["c","57th North Carolina"],"n54":["c","54th North Carolina"],"v2":["c","2nd Virginia"],"v5":["c","5th Virginia"],
              "w12":["u","12th West Virginia"],"o122":["u","122nd Ohio"],"p67":["u","67th Pennsylvania"]})
    # June 13, morning: Keifer's 110th right of the Strasburg road within a quarter mile of Kernstown with Theaker's two guns (keif), the 12th West Virginia on its right (ell),
    # the 123rd left of the road in support (ell). The 2nd Virginia at the head of Johnson's column.
    F['wes']=P(39.1497,-78.1912,-10,200);F['w12']=P(39.1502,-78.1946,-10,160);F['out']=P(39.1560,-78.1850,-11,200,e=1)
    F['v2']=P(39.1362,-78.1582,88,150,f="col",e=1)
    s=S[0];m=s['mid']
    m[0]['m']['v2']=P(39.1435,-78.1592,88,150,f="col",e=1)
    m[1]['m']['v2']=P(39.1572,-78.1640,8,400,f="skirm")            # about noon, 3 miles out, left of the road as skirmishers (ejr, walk)
    del m[2]['m']['out'];m[2]['m'].update({"wes":P(39.1532,-78.1912,-11,200,e=1),"w12":P(39.1537,-78.1946,-11,160,e=1)})
    s['m']['wes']=P(39.1573,-78.1908,-11,200);s['m']['w12']=P(39.1578,-78.1942,-11,160,e=1);s['m']['out']=P(39.1585,-78.1840,-11,200,e=1)
    s['m']['v2']=P(39.1572,-78.1640,8,400,f="skirm")
    # June 13, afternoon and night: the stand at Union Mills on Abrams Creek (keif, r122), the 12th West Virginia in the woods beyond the creek (r122),
    # the 123rd's charge (r122, tour2), the 122nd relieving the 110th, which was back in camp on the heights by 10 p.m. (keif). McReynolds into Star Fort (r122).
    s=S[1];m=s['mid']
    m[0]['m'].update({"wes":P(39.1668,-78.1840,-25,200),"out":P(39.1662,-78.1800,-25,200,e=1),"w12":P(39.1648,-78.1882,-25,160,e=1)})
    m[1]['m'].update({"out":P(39.1650,-78.1860,-20,220,e=1),"w12":P(39.1672,-78.1878,-25,160,e=1)})
    s['m'].update({"out":P(39.1768,-78.1808,45,200,v=[[39.16457,-78.18411]]),"w12":P(39.1758,-78.1834,45,160,e=1),"o122":P(39.1672,-78.1838,-25,220),
                   "wes":P(39.1962,-78.1724,74,150,e=1),"p67":P(39.2062,-78.1653,-77,180)})
    # June 14, morning: the 110th into West Fort (ell, keif); the 122nd and the 12th West Virginia on the ridge a quarter mile south of the Romney road (ell, r122);
    # the 5th Virginia as skirmishers 300 yards ahead of the Stonewall Brigade (walk, ejr). The 2nd Virginia had rejoined its brigade after dark.
    s=S[2];m=s['mid']
    m[0]['m']['out']=P(39.1842,-78.1742,60,200,e=1);m[0]['m']['w12']=P(39.1836,-78.1768,60,160,e=1);m[0]['m']['o122']=P(39.1752,-78.1800,45,220,e=1)
    s['m'].update({"wes":P(39.2055,-78.1840,80,130),"w12":P(39.1834,-78.1738,5,160),"o122":P(39.1830,-78.1764,5,200),"out":P(39.1966,-78.1724,74,150,e=1),
                   "v5":P(39.1842,-78.1453,62,500,f="skirm")})
    s['off']=s['off']+['v2']
    # June 14, 6 p.m.: Hays in two lines, three regiments in front and two behind (hays, ear, hot); the 57th North Carolina by the cornfield guns (ear, hot),
    # the 54th left on the Romney road (ear); the 123rd relieves the 122nd about 5 p.m. (ell); the 5th Virginia pushed back about 4 p.m. (walk).
    s=S[3];m=s['mid']
    m[1]['m']['v5']=P(39.1838,-78.1440,62,500,f="skirm")
    s['m'].update({"l58":P(39.2082,-78.1972,72,300),"n57":P(39.2138,-78.1955,-50,150),"n54":P(39.1930,-78.2205,10,150),
                   "out":P(39.1830,-78.1764,5,200),"v5":P(39.1842,-78.1453,62,500,f="skirm")})
    s['off']=['o122']
    # June 14, 6:45 p.m.: the second line follows the first into the works (hays).
    s=S[4];s['mid'][0]['m']['l58']=P(39.2068,-78.1889,75,300)
    s['m']['l58']=P(39.2046,-78.1859,80,200,e=1)
    # 9 p.m.: after dark the skirmishers were ordered to push into the town if they could (walk).
    S[5]['m']['v5']=P(39.1840,-78.1525,62,400,f="skirm")
    b['note']+=' Regiments are shown on their own only where a report or the map places them. Otherwise they stay inside their brigade.'
    # ------------------------------------------------------------ Stephenson's Depot
    B['dep63']['note']+=' Regiments are shown on their own only where a report or the map places them. Otherwise they stay inside their brigade.'
    b=B['dep63'];U=b['units'];F=b['from'];S=b['ph']
    U['mil'][1]='Milroy, with the 110th Ohio';U['ely'][1]='Ely, with the 18th Connecticut';U['sf'][1]='Baltimore Battery'
    U.update({"o122":["u","122nd Ohio"],"o123":["u","123rd Ohio"],"p87":["u","87th Pennsylvania"],"v10":["c","10th Virginia"],"l14":["c","14th Louisiana"]})
    PK=[[39.2045,-78.1575],[39.2125,-78.146],[39.2215,-78.13]]
    # 9 p.m., in and around the main fort. Only the 110th is placed there by a report (keif); the rest are set around it.
    F['mil']=P(39.1983,-78.1711,74,110);F['o122']=P(39.1970,-78.1716,74,130,e=1);F['o123']=P(39.1986,-78.1731,-16,130,e=1)
    F['ely']=P(39.1981,-78.1691,-16,120,e=1);F['p87']=P(39.1996,-78.1707,74,120,e=1)
    # Before dawn. Order of march: 12th Pennsylvania Cavalry, 123rd, 110th, 122nd Ohio, then the Second and Third Brigades (ell, r122).
    s=S[1];m=s['mid']
    m[1]['m'].update({"o123":P(39.2046,-78.1592,35,180,f="col"),"mil":P(39.2034,-78.1612,30,180,f="col"),"o122":P(39.2026,-78.1634,25,180,f="col"),
                      "p87":P(39.2015,-78.1660,40,180,f="col",e=1),"ely":P(39.2005,-78.1682,40,180,f="col",e=1)})
    m[2]['m'].update({"o123":P(39.2300,-78.1223,45,180,f="col",road=1,v=PK),"mil":P(39.2281,-78.1242,45,180,f="col",road=1,v=PK),"o122":P(39.2262,-78.1263,45,180,f="col",road=1,v=PK),
                      "p87":P(39.2240,-78.1280,45,200,f="col",road=1,e=1),"ely":P(39.2219,-78.1298,45,200,f="col",road=1,e=1),"mcr":P(39.2125,-78.1460,48,450,f="col",road=1,e=1)})
    # The line at the cut: the 10th Virginia right of the bridge, the 1st and 3rd North Carolina left of it (steu); the 14th Louisiana right of the
    # Charlestown road by the railroad (will); the rest of Nicholls's line to the left (ejr, will, hot). Elliott forms west of the woods (r122, keif).
    s['m'].update({"joh":P(39.22968,-78.1122,55,260),"v10":P(39.23169,-78.11068,66,170),"l14":P(39.23309,-78.10988,66,120,e=1),"nic":P(39.22763,-78.11401,56,200),
                   "o123":P(39.2316,-78.1193,29,160),"mil":P(39.2335,-78.1158,40,160),"o122":P(39.2300,-78.1223,45,180,f="col",road=1,e=1),
                   "p87":P(39.2281,-78.1242,45,200,f="col",road=1,e=1),"ely":P(39.2262,-78.1263,45,200,f="col",road=1,e=1),"mcr":P(39.2205,-78.1312,48,450,f="col",road=1)})
    # Sunrise. Keifer's three charges with the 122nd on his right (keif); the 87th, then the 18th Connecticut, then the 123rd against the other end (r122);
    # the surrender west of the pike (walk, hot). Early's men at the empty forts are a moment of their own, so the view stays on the depot.
    s=S[2];m=s['mid']
    m[0]['m'].update({"mil":P(39.2334,-78.1122,66,150),"o122":P(39.2321,-78.1130,66,150),"p87":P(39.2300,-78.1223,45,200,f="col"),"ely":P(39.2281,-78.1242,45,200,f="col",e=1),
                      "mcr":P(39.2245,-78.1276,45,450,f="col",e=1)})
    m[1]['n']="The 87th Pennsylvania attacks the left of the Confederate line and is driven back"
    m[1]['m']={"p87":P(39.22885,-78.1157,56,150)}
    m[2]['m'].update({"ely":P(39.2301,-78.1146,55,140),"o123":P(39.2312,-78.1136,55,140),"p87":P(39.22885,-78.1157,56,150),"mcr":P(39.2348,-78.1128,45,300,e=1)})
    m[-1]['m'].update({"mil":P(39.2347,-78.1166,40,140,e=1),"o122":P(39.2335,-78.1180,40,140,e=1),"ely":P(39.2322,-78.1196,40,140,f="rout",e=1),
                      "o123":P(39.2311,-78.1210,35,140,f="rout",e=1),"p87":P(39.2296,-78.1226,45,140,f="rout",e=1)})
    early={k:s['m'].pop(k) for k in ('hay','gor','smi')}
    m.insert(3,{"t":"At first light","n":"Back at Winchester, Gordon’s men find the main fort empty and pull down its flag","m":early})
    for k in ('joh','nic'): s['m'].pop(k)
    s['m'].update({"mil":P(39.2420,-78.1290,45,150,f="rout",e=1),"o122":P(39.2408,-78.1306,45,150,f="rout",e=1),"ely":P(39.2330,-78.1203,50,140),"o123":P(39.2318,-78.1217,50,140),
                   "p87":P(39.2310,-78.1290,20,150,f="rout",e=1)})
# ---------------------------------------------------------------- write
J=lambda o:json.dumps(o,ensure_ascii=False,separators=(', ',': '))
def block(k,b):
    L=['  %s: {note: %s,'%(k,J(b['note'])),'    units: %s,'%J(b['units'])]
    if 'from' in b: L.append('    from: %s,'%J(b['from']))
    L.append('    ph: [');L+=['      '+J(s)+(',' if i<len(b['ph'])-1 else '') for i,s in enumerate(b['ph'])];L.append('    ]},')
    return '\n'.join(L)+'\n'
src=open(BASE,encoding='utf8').read();lines=src.split('\n')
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
