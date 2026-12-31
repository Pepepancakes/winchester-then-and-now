# Downtown Winchester: houses with a date on record, and made-up filler held to the streets of the Army's 1873 survey.
# Runs inside era_build.py. Keeps the order T1 (traced or dated) + T2 (made up) + rest (Newtown).
#
# The table: street | number | date | material (b brick, f frame, l log, s stone, ? not stated) | storeys (0 = not read) | source
#   N = 1979 National Register nomination (npgallery.nps.gov/GetAsset/cb2919e6-906b-488a-9fd2-132bcb277c1a)
#   V = 1980 state copy of the same survey, read earlier for sbmerge.py; "prewar" where its exact date was not written down
#   T = 2011 survey by Traceries (dhr.am.virginia.gov ... FK-106_Survey_Winchester_HD_2011_TRACERIES_report.pdf)
#   B = 2015 boundary increase (npgallery.nps.gov/GetAsset/689fcf80-6b06-4f17-a2f7-2390288dc154)
#   U = 2013 update of the register file (dhr.virginia.gov/wp-content/uploads/2018/04/138-0042_WinchesterHD_2013_NRHP_Update_Final.pdf): dates and storeys, no materials
#   K = 2008 boundary increase (dhr.virginia.gov/wp-content/uploads/2018/04/138-0042_Winchester_HistoricDistrict_2008_BI_NR_nomination_final.pdf)
#   P = Preservation of Historic Winchester, Explore Old Town (phwi.org/education/exploreoldtown.pdf): dates only
#   S = the whole register file, 1978 with updates to 2022, read from the person's own copy into parts/survey_138_0042.json by survey_parse.py (round 5)
# Before round 5 every one of these files read only as far as its first 120,000 characters. V stops at 209 North Kent Street, U at 118 East Clifford Street,
# T in West Boscawen Street. Round 5 reads the whole of the register file (S), so every street is covered now.
# Where V and U disagree across 1865 the row says so, and a house is taken out only when no file read gives it a prewar date.
# A half storey is an attic, so 2.5 is drawn as 2. Sizes come from today's footprints, never from the record.
DT_ROWS='''
Amherst Street|226|ca. 1790|b|2|N
Amherst Street|330|ca. 1846|?|2|B
East Boscawen Street|209|ca. 1820|l|2|N
East Boscawen Street|211|ca. 1830|l|2|V T
East Boscawen Street|225|ca. 1800 or 1840|b|2|N T
West Boscawen Street|217|ca. 1835|b|2|N T
West Boscawen Street|230|1854|b|2|N T
West Boscawen Street|316|ca. 1830|?|2|B
West Boscawen Street|324|ca. 1845|?|2|B
North Braddock Street|303|ca. 1855|b|2|N T
North Braddock Street|311|ca. 1840|b|2|N T
North Braddock Street|319|ca. 1850|b|2|N T
North Braddock Street|325|1855|?|2|T
South Braddock Street|401|ca. 1810|s|2|N
South Braddock Street|403|ca. 1805|s|2|N
South Braddock Street|409|ca. 1836|s|2|N
South Braddock Street|410|prewar; moved here after 1927|x|0|N
South Braddock Street|413|ca. 1835|f|2|V U
South Braddock Street|417|ca. 1850|l|2|V U
South Braddock Street|515|ca. 1815|l|2|V U
South Braddock Street|519|ca. 1845|l|2|V U
South Braddock Street|524|ca. 1830|s|2|V U
South Braddock Street|525|1790|l|2|V U
South Braddock Street|619|ca. 1810|l|2|V U
South Braddock Street|712|prewar|f|0|V
South Cameron Street|317|ca. 1845|b|2|V U
South Cameron Street|320|ca. 1810|l|2|V U
South Cameron Street|402|ca. 1790|l|2|V U
South Cameron Street|410|ca. 1810|f|2|V U
South Cameron Street|414|ca. 1800|l|2|V U
South Cameron Street|416|ca. 1810|f|2|V U
South Cameron Street|422|ca. 1850|l|2|V U
South Cameron Street|502|1850|b|2|V U
South Cameron Street|510|ca. 1840|l|1|V U
South Cameron Street|522|ca. 1800|b|2|V U
South Cameron Street|601|ca. 1825|l|2|V U
South Cameron Street|603|ca. 1860|b|3|V
South Cameron Street|609|ca. 1850; the 2013 list says ca. 1870|f|2|V
South Cameron Street|619|before 1870|l|2|V
East Cecil Street|115|prewar; the 2013 list says ca. 1900|l|0|V
East Cecil Street|117|ca. 1840|f|1|V U
West Cecil Street|19|ca. 1840|l|2|V U
West Cecil Street|106|ca. 1820|l|2|V U
West Cecil Street|108|prewar|l|0|V
East Clifford Street|116|before 1830|l|1|V U
East Cork Street|123|prewar|b|0|V
West Cork Street|122|prewar|s|0|V
West Cork Street|126|prewar|s|0|V
West Cork Street|214|prewar|s|0|V
West Cork Street|215|prewar|b|0|V
Fairmont Avenue|209|prewar|b|0|V
Fairmont Avenue|311|1812 and 1830|s|0|N V
East Germain Street|119|ca. 1850|b|2|V
East Germain Street|120|ca. 1850|b|2|V
East Germain Street|123|first half of the 1800s|l|2|V
East Germain Street|129|ca. 1830|l|2|V
South Loudoun Street|727|ca. 1860|?|2|B
East Pall Mall Street|120|ca. 1840|?|1|B
'''
# Round 4: more rows, sent to the right list by where the address lies (on the 1885 map: its piece is dated and corrected; beyond it: a house is added).
# Storeys 0 and material ? leave what the 1885 map gives.
DT_MORE='''
West Boscawen Street|12|ca. 1850|?|2|U
West Boscawen Street|16|ca. 1845|b|2|V U
West Boscawen Street|41|ca. 1860|b|2|V U
West Boscawen Street|137|ca. 1800|s|2|V U
West Boscawen Street|220|ca. 1854|b|2|V U
East Boscawen Street|212|ca. 1850|l|2|V U
North Braddock Street|135|ca. 1850|b|2|V U
South Braddock Street|18|ca. 1840|b|2|V U
South Braddock Street|22|ca. 1825|b|2|V U
South Braddock Street|116|ca. 1830|b|2|V U
South Braddock Street|133|ca. 1827|b|2|V U
South Braddock Street|207|ca. 1830|l|2|V U
South Braddock Street|307|ca. 1850|b|2|V U
South Braddock Street|606|ca. 1850; the 2013 list says ca. 1878|l|2|V
South Braddock Street|701|ca. 1850|f|2|U
North Cameron Street|2|ca. 1830, altered 1880 (V); 1836 (U)|b|3|V U
North Cameron Street|106|ca. 1810|b|2|V U
North Cameron Street|110|1810|b|2|V U
North Cameron Street|112|ca. 1840|b|3|V U
North Cameron Street|114|ca. 1860|b|3|V U
North Cameron Street|127|ca. 1840|b|2|V U
South Cameron Street|27|ca. 1820|l|2|V
South Cameron Street|30|ca. 1830|l|2|V U
South Cameron Street|36|ca. 1835, altered 1880|b|2|V
South Cameron Street|37|ca. 1780|l|2|V U
South Cameron Street|38|ca. 1840|b|2|V U
South Cameron Street|41|ca. 1757|s|3|V U
South Cameron Street|43|ca. 1800|s|2|V U
South Cameron Street|112|ca. 1820|b|3|V U
South Cameron Street|128|ca. 1830|l|2|V U
South Cameron Street|130|ca. 1820|b|2|V U
South Cameron Street|209|prewar; the 2013 list says ca. 1870|l|2|V
South Cameron Street|210|ca. 1800|l|2|V U
South Cameron Street|213|ca. 1770|l|2|V U
South Cameron Street|221|ca. 1870 with an earlier log core (V); ca. 1850 (U)|l|2|V U
South Cameron Street|222|ca. 1830|l|1|V U
South Cameron Street|312|ca. 1835|b|2|V U
South Cameron Street|316|ca. 1850|f|2|V U
South Cameron Street|506|ca. 1830|l|2|V U
East Cecil Street|114|ca. 1850|?|2|U
East Clifford Street|115|ca. 1850|f|1|V U
North Kent Street|206|ca. 1830|b|2|V
North Kent Street|207|ca. 1840|b|2|V
North Kent Street|208|ca. 1840|b|2|V
South Loudoun Street|2|c. 1800, third floor c. 1860|?|3|P
South Loudoun Street|21|c. 1792|?|0|P
South Loudoun Street|28|c. 1785|?|0|P
South Loudoun Street|117|c. 1790|?|0|P
South Loudoun Street|141|c. 1827|?|0|P
'''
# Dated after the war by every file that mentions them, so their pieces of the 1885 map come out.
# Left standing though dated later, because each surely replaced something on the main street and a gap would be the bigger mistake:
# 101 (1878), 118 (1868), 146 (c. 1880) and 163 (c. 1881) North Loudoun and Lawyers Row on Rouss Avenue (c. 1872), all from P.
# Left alone because the files disagree: 141 West Boscawen (V 1884, U 1830), 29 and 108 North Braddock (V 1930s, U 1840), 606 and 618 South Cameron, 209 East Boscawen.
DT_GONE2='''
West Boscawen Street|48|ca. 1875|U
South Braddock Street|308|ca. 1875|U
South Braddock Street|414|ca. 1881|U
South Braddock Street|419|ca. 1870|U
South Braddock Street|501|ca. 1870|U
South Braddock Street|507|ca. 1885|U
South Braddock Street|522|ca. 1880|U
South Braddock Street|607|ca. 1875|V U
North Cameron Street|205|ca. 1880|U
North Cameron Street|301|ca. 1870|K
North Cameron Street|302|ca. 1880|K
North Cameron Street|326|ca. 1870|K
North Cameron Street|329|ca. 1880|K
North Cameron Street|403|ca. 1880|K
South Cameron Street|203|1883|U
South Cameron Street|204|ca. 1880 or 1890|V U
South Cameron Street|404|ca. 1870|V U
South Cameron Street|405|ca. 1880|U
South Cameron Street|411|ca. 1880|U
South Cameron Street|516|ca. 1880|U
South Cameron Street|612|ca. 1870|U
East Clifford Street|109|ca. 1870|U
'''
# On the 1885 map already: storeys as the surveys give them, where the count read off the map differs or was read as a shed.
DT_FIX='''
Amherst Street|223|1786|f|2|N T
Amherst Street|120|ca. 1850|b|2|N T
Amherst Street|123|ca. 1830|b|2|N T
Amherst Street|138|ca. 1835|b|2|N T
East Boscawen Street|15|ca. 1820|s|2|N T
East Boscawen Street|21|1797|b|2|N T
East Boscawen Street|29|ca. 1840|b|2|N T
East Boscawen Street|203|1815|b|2|V T
West Boscawen Street|25|ca. 1860|b|3|N T
West Boscawen Street|27|ca. 1835|b|2|N T
West Boscawen Street|35|1810|l|2|V T
West Boscawen Street|37|1825|l|2|V T
West Boscawen Street|110|ca. 1825|l|2|N T
West Boscawen Street|124|ca. 1835|b|2|N T
West Boscawen Street|125|1790 or 1810|l|2|N T
West Boscawen Street|134|ca. 1830|b|2|N T
West Boscawen Street|143|ca. 1830|s|2|N T
West Boscawen Street|212|1840|?|2|T
North Braddock Street|33|ca. 1820|b|2|N
North Braddock Street|103|ca. 1820|b|2|N T
North Braddock Street|104|ca. 1825|b|2|N T
South Braddock Street|15|ca. 1800|s|2|N
South Braddock Street|201|ca. 1810|s|2|N
South Braddock Street|203|ca. 1822|s|2|N
South Braddock Street|206|ca. 1810|l|2|N
South Braddock Street|209|ca. 1825|b|2|N
South Braddock Street|214|ca. 1858|b|2|N
South Braddock Street|224|ca. 1815|l|2|N
South Braddock Street|302|ca. 1820|f|2|N
South Braddock Street|313|ca. 1845|l|2|N
South Braddock Street|315|ca. 1800|l|2|N
West Cork Street|108|ca. 1825|b|2|N
South Washington Street|119|ca. 1820|b|2|T
'''
# Built between the war and the 1885 map, so taken out: spots on the traced pieces themselves.
DT_GONE=[('West Boscawen Street','106','1880'),('West Boscawen Street','114','1880')]   # 331 North Braddock (ca. 1865 or 1870) is left out of the table above
dtP=lambda s_:[r.split('|') for r in s_.strip().split('\n')]
dtrect=lambda t,g=0:SBM.PG([(t[0]+math.cos(math.radians(t[2]))*(t[3]/2+g)*i-math.sin(math.radians(t[2]))*(t[4]/2+g)*j,t[1]+math.sin(math.radians(t[2]))*(t[3]/2+g)*i+math.cos(math.radians(t[2]))*(t[4]/2+g)*j) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))])
dtgap=lambda t,p:max(0,math.hypot(t[0]-p[0],t[1]-p[1])-min(t[3],t[4])/2)
dt0=(len(T1),len(T2));dt_old=[t for t in T1 if len(t)==7];T1=[t for t in T1 if len(t)>7]   # the earlier 46, some stacked on one footprint, are placed again below
dt_fix=dtP(DT_FIX);dt_first={(r[0],r[1]) for r in dt_fix};dt_rows=dtP(DT_ROWS);dt_have={(r[0],r[1]) for r in dt_fix+dt_rows}
for r in dtP(DT_MORE):
    if r[1] not in ADR.get(r[0],{}): print('downtown: no address point for',r[0],r[1]);continue
    (dt_fix if SBM.COVER.contains(PT(ADR[r[0]][r[1]])) else dt_rows).append(r);dt_have.add((r[0],r[1]))
for s_,g in SBM.PRE.items():   # the rest of the earlier prewar list, so that every dated piece is counted here
    for m_,ns in g.items():
        for n in ns.split():
            if (s_,n) not in dt_have and n in ADR.get(s_,{}) and SBM.COVER.contains(PT(ADR[s_][n])): dt_fix.append([s_,n,'prewar',{0:'b',1:'f',2:'l',4:'s'}[m_],'0','V'])

# ---- Round 5: the whole register survey (S). Every address in it is now applied; the typed tables above stay as the record of the other files.
# Built by 1865 (or "1st half", "1st quarter", "mid-19th century"): dated, with the survey's material and floors. Dated 1866 to 1885: the piece of the 1885 map
# at that address goes (on the Loudoun Street mall it stays as a plain two-floor stand-in, since that street was built up before the war). Dated after 1885:
# the 1885 piece is some older building and stays, undated. Beyond the 1885 map a made-up house on a later lot goes whatever the date.
# S wins over the earlier partial reading of the same file (V, N). Where another file (T, U, B, K, P) gives a prewar date and S a later one, the house stays.
SV=json.load(open('parts/survey_138_0042.json'));dt_M={'brick':'b','frame':'f','log':'l','stone':'s','limestone':'s'}
def sv_cls(o):
    if o['lot']: return 'lot'
    if o['year']: return 'pre' if o['year']<=1865 else 'post'
    return 'pre' if re.search(r'1st (half|quarter)|Mid-19th|before 1851',o['date']) else 'post' if re.search(r'20th|Late 19th',o['date']) else '?'
def sv_nums(o):
    p=re.findall(r'\d+',o['number'])
    if len(p)>1 and int(p[1])<int(p[0]): p[1]=p[0][:-len(p[1])]+p[1]
    if len(p)==2 and '-' in o['number'] and 0<int(p[1])-int(p[0])<=20 and (int(p[1])-int(p[0]))%2==0: p=[str(n) for n in range(int(p[0]),int(p[1])+1,2)]
    return p
sv_st=lambda o:{'Stewart Street':'North Stewart Street'}.get(o['street'],o['street'])
# an address point on the wrong side of its street (odd and even numbers keep to their sides) is moved across before it is matched
def dt_side(s_,n,p):
    if not re.fullmatch(r'\d+',n): return p
    q=[(int(k),v) for k,v in ADR[s_].items() if re.fullmatch(r'\d+',k) and k!=n and math.hypot(v[0]-p[0],v[1]-p[1])<75]
    if len(q)<5: return p
    w_=np.linalg.svd(np.array([v for k,v in q])-np.mean([v for k,v in q],0))[2][0];a=math.radians({'North':NS,'South':NS,'East':EW,'West':EW}.get(s_.split()[0],math.degrees(math.atan2(w_[1],w_[0]))));u=(-math.sin(a),math.cos(a));c=lambda v:v[0]*u[0]+v[1]*u[1]   # across the street; a street without North, South, East or West in its name takes the run of its own address points
    me=[c(v) for k,v in q if k%2==int(n)%2];ot=[c(v) for k,v in q if k%2!=int(n)%2]
    if len(me)<2 or len(ot)<2: return p
    me,ot=float(np.median(me)),float(np.median(ot))
    if abs(me-ot)<9 or (c(p)-(me+ot)/2)*(me-(me+ot)/2)>0: return p
    print('downtown: address point on the wrong side of the street, moved across:',s_,n);return (p[0]+u[0]*(me-c(p)),p[1]+u[1]*(me-c(p)))
dt_pre={(r[0],r[1]):r for r in dt_fix+dt_rows};dt_post={(r[0],r[1]):r for r in dtP(DT_GONE2)+[[a,b_,c_,'V'] for a,b_,c_ in DT_GONE]};dt_sv={};dt_diff=[];sv_gone=[];dt_note={}
for o in sorted(SV,key=lambda o:(o['lot'] or not(o['material'] or o['year']))):
    s_=sv_st(o);c=sv_cls(o);ns=[n for n in sv_nums(o) if n in ADR.get(s_,{})];first=True
    if c=='pre' and not ns: print('downtown: survey house with no address point',s_,o['number'],o['date'])
    for n in ns:
        k=(s_,n)
        if k in dt_sv: continue
        dt_sv[k]=o;m=dt_M.get(o['material'],'?');st=int(o['storeys']);when=o['date'] or 'no date'
        if c=='pre' and o['note']: dt_note.setdefault(id(o),(o,k))
        if k in dt_pre:
            r=dt_pre[k];other=set(r[5].split())-{'V','N'}
            if c=='pre':
                ys=re.findall(r'1[6-9]\d\d',r[2])
                if (o['year'] and ys and str(o['year']) not in ys) or (r[3] not in('?','x') and m!='?' and m!=r[3]) or (int(r[4]) and st and st!=int(r[4])): dt_diff.append('%s %s: was %s %s %s (%s), the file has %s %s %s'%(s_,n,r[2],r[3],r[4],r[5],when,o['material'],o['storeys']))
                if r[3]!='x':
                    if not other: r[2]=when
                    if m!='?': r[3]=m
                    if st and not (int(r[4])==st+1 and o['storeys']%1): r[4]=str(st)   # two and a half under a mansard was counted as three
                    r[5]+=' S'
            elif c=='post' and not other:
                dt_diff.append('%s %s: was dated %s (%s), the file has %s: taken out of the dated list'%(s_,n,r[2],r[5],when))
                for L_ in(dt_fix,dt_rows):
                    if r in L_: L_.remove(r)
                dt_have.discard(k);del dt_pre[k];sv_gone.append([s_,n,when,o])
            elif c=='post': dt_diff.append('%s %s: %s has %s, the register file %s: left standing'%(s_,n,r[5],r[2],when))
            continue
        if k in dt_post:
            if c=='pre': dt_diff.append('%s %s: was taken out as %s (%s), the file has %s'%(s_,n,dt_post[k][2],dt_post[k][3],when))
            elif c=='post' and o['year'] and str(o['year']) not in dt_post[k][2]: dt_diff.append('%s %s: taken out as %s (%s), the file has %s'%(s_,n,dt_post[k][2],dt_post[k][3],when))
            continue
        if any(n in q.split() for a_,q in SBM.PO if a_==s_): continue
        if c=='pre':
            inc=SBM.COVER.contains(PT(ADR[s_][n]))
            if inc or first: (dt_fix if inc else dt_rows).append([s_,n,when,m,str(st),'S']);dt_have.add(k);dt_pre[k]=(dt_fix if inc else dt_rows)[-1]
            first=first and inc
        elif c=='post': sv_gone.append([s_,n,when,o])
DT_GONE=[g for g in DT_GONE if not((dt_sv.get((g[0],g[1])) or {}).get('year') or 0)>1885]   # 106 and 114 West Boscawen are of about 1925 and 1890 in the full file, so what the 1885 map draws there is older
for l_ in dt_diff: print('downtown: survey differs:',l_)
# --- fixes on the map
dtn=0;dt_dated={};dt_by={}
dt_piece={};dt_rowdone=set()
for s_,n,when,m,st,src in dt_fix:
    p=dt_side(s_,n,ADR[s_][n]);c=[t for t in T1 if t[3]*t[4]>38 and dtgap(t,p)<8 and (t[6]<5 or n=='223')]
    dt2nd=not c
    if not c: c=[t for t in T1 if t[3]*t[4]>24 and t[6]<5 and abs(t[0]-p[0])<40 and abs(t[1]-p[1])<40 and dtrect(t).distance(PT(p))<7]   # long pieces, where the address point is far from the middle
    if not c:   # a dated house the tracing of the 1885 map has no piece for: it goes on today's footprint, like those beyond the map
        g_=min(dtrect(t).distance(PT(p)) for t in T1 if abs(t[0]-p[0])<60 and abs(t[1]-p[1])<60 and t[6]<5);print('downtown: nothing on the 1885 map at',s_,n,'nearest',round(g_,1))
        if (s_,n) not in dt_first and g_>4 and (s_,n)!=('East Cork Street','8') and id(dt_sv.get((s_,n),s_)) not in dt_rowdone and s_!='Wolfe Street': dt_rows.append([s_,n,when,m,st,src]);dt_rowdone.add(id(dt_sv.get((s_,n),n)))   # Wolfe 26 to 30 are the stone mill buildings added by hand below
        continue
    t=min(c,key=lambda t:(dtrect(t).distance(PT(p)),-t[3]*t[4]) if dt2nd else dtgap(t,p));a=(t[5],t[6])
    if dt2nd: print('downtown: by outline',s_,n,t)
    if id(t) in dt_dated: print('downtown: one piece for',s_,n,'and',dt_dated[id(t)])
    else: dt_by.setdefault(s_.split(' ',1)[1] if s_.split()[0] in('North','South','East','West') else s_,[0,0,0])[0]+=1
    dt_dated[id(t)]=n;dt_piece[(s_,n)]=t
    if dt2nd and min(t[3],t[4])<4.5 and n!='2': continue   # a sliver of a larger outline: dated, but left as traced
    if int(st): t[5]=int(st)
    if m!='?': t[6]={'b':0,'f':1,'l':2,'s':4}[m]
    if (s_,n)==('North Cameron Street','2'):   # the Kurtz Building is traced as a sliver and the block beside it
        for q in T1:
            if q is not t and q[6]==0 and q[3]*q[4]>100 and math.hypot(q[0]-t[0],q[1]-t[1])<12: q[5]=3;dt_dated[id(q)]=n
    if n=='223': t[7]=1
    if a!=(t[5],t[6]): dtn+=1;print('downtown fix',s_,n,a,'->',(t[5],t[6]))
# --- later buildings out
dtg=0;dt_t2=0
for s_,n,when in DT_GONE:
    p=ADR[s_][n];c=[t for t in T1 if t[6] in(0,1) and t[3]*t[4]>20 and dtgap(t,p)<9]
    if n=='106': c=[t for t in c if min(t[3],t[4])<4]   # drawn as two narrow strips
    else: c=[max(c,key=lambda t:t[3]*t[4])]
    T1=[t for t in T1 if not any(t is o for o in c)];dtg+=1;print('downtown out',s_,n,when,c)
dt_stand=[];dt_kept=0
for s_,n,when,src in dtP(DT_GONE2)+sv_gone:
    p=ADR.get(s_,{}).get(n);o=src if isinstance(src,dict) else None
    if not p: continue
    p=dt_side(s_,n,p);nm=s_.split(' ',1)[1] if s_.split()[0] in('North','South','East','West') else s_
    if not SBM.COVER.contains(PT(p)):   # beyond the map: a made-up house on that very lot goes
        c=[t for t in T2 if dtrect(t).distance(PT(p))<5];T2=[t for t in T2 if not any(t is q for q in c)];dt_t2+=len(c)
        if c: dt_by.setdefault(nm,[0,0,0])[1]+=1;print('downtown: later, beyond the 1885 map',s_,n,when,'made-up houses out',len(c))
        continue
    if o and not (o['year'] or 9999)<=1885: dt_kept+=1;continue   # built after the 1885 map was drawn: what the map shows there is an older building
    c=[t for t in T1 if t[6]<5 and t[3]*t[4]>38 and dtgap(t,p)<8 and id(t) not in dt_dated]
    if not c: print('downtown: later, but nothing on the 1885 map at',s_,n);continue
    o_=min(c,key=lambda t:dtgap(t,p))
    if o and o['mall']:   # the main street was built up before the war: a plain stand-in of two floors keeps the lot
        if not any(o_ is q for q in dt_stand): dt_stand.append(o_);o_[5]=min(o_[5],2);dt_by.setdefault(nm,[0,0,0])[2]+=1;print('downtown stand-in',s_,n,when)
        continue
    c=[t for t in T1 if t is o_ or (id(t) not in dt_dated and math.hypot(t[0]-o_[0],t[1]-o_[1])<max(o_[3],o_[4])/2+3 and t[3]*t[4]<o_[3]*o_[4]*.9)]
    T1=[t for t in T1 if not any(t is q for q in c)];dtg+=1;dt_by.setdefault(nm,[0,0,0])[1]+=1;print('downtown out',s_,n,when,[q[:6] for q in c])
# --- the stone part of German Smith's mill on Wolfe Street, about 1850 (T), went out with the steam mills; outline from sheet 5 of the 1885 map
q0,q1,q2=SBM.px(5,[(873,420),(908,420),(908,459.5)]);T1.append([round((q0[0]+q2[0])/2,1),round((q0[1]+q2[1])/2,1),round(math.degrees(math.atan2(q1[1]-q0[1],q1[0]-q0[0])),1),round(math.dist(q0,q1),1),round(math.dist(q1,q2),1),2,4,1])
# --- dated houses the 1885 map does not show
dt_marks=SBM.unary_union([dtrect([m[2],m[3],m[4],m[5],m[6]],1) for m in MARK if m[0]!='ruin']);dt_foot=[SBM.PG(p) for p in json.load(open('data/foot.json'))];dt_tree=SBM.STRtree(dt_foot)
dt_new=[];dt_taken=set();dt_guessed=set();dt_guess=0;dt_rng=np.random.default_rng(1885)
for s_,n,when,m,st,src in dt_rows:
    if m=='x': continue   # did not stand here in the war
    p=dt_side(s_,n,ADR[s_][n]);i=min(dt_tree.query(PT(p).buffer(3)),key=lambda i:dt_foot[i].distance(PT(p)),default=None)   # only a footprint the address point stands on
    if i is not None and (i in dt_taken or dt_foot[i].distance(PT(p))>2.5 or dt_foot[i].area>1200): i=None
    ln=[l for q in street(s_) for l in zip(q[:-1],q[1:])]
    def dtnear(x,z):
        b_=(1e9,)
        for a,c in ln:
            v=c-a;t=min(1,max(0,((x-a[0])*v[0]+(z-a[1])*v[1])/(v@v)));g=a+v*t;b_=min(b_,(math.hypot(g[0]-x,g[1]-z),g[0],g[1],math.degrees(math.atan2(v[1],v[0]))))
        return b_
    if i is not None:
        dt_taken.add(i);r=dt_foot[i].minimum_rotated_rectangle;e=list(r.exterior.coords);c=r.centroid;D_=dtnear(c.x,c.y);ed=[(e[j+1][0]-e[j][0],e[j+1][1]-e[j][1]) for j in(0,1)];to=(D_[1]-c.x,D_[2]-c.y)
        k=max((0,1),key=lambda j:abs(ed[j][0]*to[0]+ed[j][1]*to[1])/math.hypot(*ed[j]));dp=math.hypot(*ed[k]);fr=math.hypot(*ed[1-k]);u=[v/dp for v in ed[k]];sn=1 if u[0]*to[0]+u[1]*to[1]>0 else -1
        d_=min(dp,11);fr=min(fr,16);t=[c.x+u[0]*sn*(dp-d_)/2,c.y+u[1]*sn*(dp-d_)/2,math.degrees(math.atan2(ed[1-k][1],ed[1-k][0])),fr,d_]
    else:   # no footprint of its own: a plain 8 by 9 m block (5.5 wide where the next address is close) at the address, set back to the street line
        D_=dtnear(*p);k=max(12,D_[0])/D_[0];t=[D_[1]+(p[0]-D_[1])*k,D_[2]+(p[1]-D_[2])*k,D_[3],8,9]
    dthit=lambda r:[q for q in T1+dt_new if dtrect(q).intersection(r).area>.12*min(r.area,q[3]*q[4])]
    r=dtrect(t);hit=dthit(r)
    if hit and i is None: t[3]=5.5;r=dtrect(t);hit=dthit(r)
    if hit and all(len(q)>7 and (q[6]>4 or q[3]*q[4]<50) for q in hit): T1=[q for q in T1 if not any(q is h_ for h_ in hit)];hit=[]   # a shed of 1885 gives way to the dated house
    if hit or r.intersection(dt_marks).area>1: print('downtown: no room for',s_,n,hit);continue
    dt_guess+=i is None;dt_by.setdefault(s_.split(' ',1)[1] if s_.split()[0] in('North','South','East','West') else s_,[0,0,0])[0]+=1
    dt_new.append([*[round(float(v),1) for v in t],int(st) or 2,{'b':0,'f':1,'l':2,'s':4,'?':1}[m]])
    dt_piece[(s_,n)]=dt_new[-1]
    if i is None: dt_guessed.add(id(dt_new[-1]))
# --- filler: only along streets the 1873 survey draws as open, or beside its pikes (points in metres, traced from the survey)
DT_GRID=SBM.PG([(X*1.175-1450,Z*1.175-1500) for X,Z in ((700,330),(690,400),(640,540),(608,690),(640,700),(612,860),(590,990),(545,1110),(480,1340),(412,1525),(530,1552),(640,1575),(750,1592),(890,1622),(945,1640),(985,1500),(1040,1300),(1085,1130),(1125,1050),(1165,900),(1195,770),(1195,700),(1200,430),(1240,100),(1090,60),(975,400),(945,560),(835,565),(740,555),(728,450),(722,330))]).buffer(12)
dt_pikes=unary_union([LS(r) for k,r in roads if k=='p' and len(r)>1]).buffer(32)
dt_block=[dtrect(t,1.5) for t in dt_new]+[dt_marks]
T2=[t for t in T2 if (DT_GRID.contains(PT(t[0],t[1])) or dt_pikes.contains(PT(t[0],t[1]))) and not any(dtrect(t).intersects(b_) for b_ in dt_block)]
T1=T1+dt_new;town=T1+T2+rest
# ---- what the register survey says of a house in the war years goes on a card of its own (kind "noted": the house itself is the town piece under it)
DT_NOTES={('West Boscawen Street','230'):('Seevers house','A brick house of about 1854. The register survey says the Union general Banks used it as his headquarters.'),
 ('North Braddock Street','33'):('Samuel Brown house','A brick house of about 1820. The register survey says it was used as a school from 1856 until the war.'),
 ('West Piccadilly Street','116'):('116 West Piccadilly Street','A brick house of about 1860. The register survey says officers of Sheridan’s staff were housed here.'),
 ('South Loudoun Street','524'):('524 South Loudoun Street','A log house with a core of about 1780. The register survey says it was a hotel in the middle of the 1800s and a slave trader’s jail in 1856.')}
for m in MARK:
    if m[1]=='Methodist church on Cork Street': m[9]='Built in 1850. The register survey calls it the John Mann Methodist Church and says it was used by slaves before the Civil War. It was rebuilt in 1893, so its shape here is a guess.'
for k,(nm,note) in DT_NOTES.items():
    t=dt_piece.get(k)
    if t is None or not any(t is q for q in T1): print('downtown: no piece for the note at',k);continue
    MARK.append(['noted',nm,t[0],t[1],t[2],t[3],t[4],t[5],0,note])
def dt_street(t):
    b_=(1e9,'')
    for r in rows:
        if r.get('n'):
            for l in r['l']:
                d_=LS(xz(l)).distance(PT(t[0],t[1]))
                if d_<b_[0]: b_=(d_,r['n'])
    d_=LS(MALL).distance(PT(t[0],t[1]))
    return re.sub(r'^(North|South|East|West) ','','Loudoun Street' if d_<b_[0] else b_[1])
dt_made={}
for t in T2: dt_made[dt_street(t)]=dt_made.get(dt_street(t),0)+1
for k,v in dt_made.items(): dt_by.setdefault(k,[0,0,0])[2 if 0 else 0]+=0
DT_SUM=dict(dated_on_map=len(set(dt_dated)),dated_beyond=len(dt_new),guess_size=dt_guess,out=dtg,out_made=dt_t2,standin=len(dt_stand),kept_older=dt_kept,made=len(T2),survey=len(SV))
print('downtown summary',DT_SUM);print('downtown by street [dated, taken out, stand-ins] and made up:',{k:(v,dt_made.get(k,0)) for k,v in sorted(dt_by.items())},'| made up on other streets:',{k:v for k,v in dt_made.items() if k not in dt_by})
import os
os.makedirs('scratch',exist_ok=True);json.dump(dict(sum=DT_SUM,by={k:v+[dt_made.get(k,0)] for k,v in dt_by.items()},made=dt_made,new=dt_new,dated=[t for t in T1 if id(t) in dt_dated],stand=dt_stand,t2=T2),open('scratch/downtown_counts.json','w'))
print('downtown by street [dated, taken out here]:',{k:v[:2] for k,v in sorted(dt_by.items())});print('downtown: dated pieces on the 1885 map',len(set(dt_dated)),'| traced or dated',dt0[0],'->',len(T1),'| dated houses beyond the 1885 map',len(dt_old),'->',len(dt_new),'of which',dt_guess,'without a footprint | storeys or material corrected',dtn,'| later ones out',dtg,'and made-up ones on later lots',dt_t2,'| made up',dt0[1],'->',len(T2))
