# Reads the address inventory of the Winchester Historic District register file (DHR 138-0042, 1978 with later updates) out of the
# pdftotext -layout text of the scan, into parts/survey_138_0042.json. Usage: python3 survey_parse.py [text file] [output]
# The scan is typescript with pencil marks in the margin, so the numbers are cleaned by rule and a list of hand corrections.
import re,json,sys,difflib
T=open(sys.argv[1] if len(sys.argv)>1 else '/root/swarm/survey-138-0042.txt',errors='replace').read()
pages=T.split('\f')
STREETS='''Amherst Street|East Boscawen Street|West Boscawen Street|North Braddock Street|South Braddock Street|North Cameron Street|South Cameron Street|East Cecil Street|West Cecil Street|Cecil Street|East Clifford Street|West Clifford Street|East Cork Street|West Cork Street|Court Square|East Lane|West Fairfax Lane|Fairmont Avenue|East Germain Street|West Germain Street|Indian Alley|North Kent Street|South Kent Street|East Leicester Street|West Leicester Street|North Loudoun Street|North Loudoun Street Mall|South Loudoun Street Mall|South Loudoun Street|East Monmouth Street|West Monmouth Street|North Avenue|Peyton Street|East Piccadilly Street|West Piccadilly Street|Rouss Avenue|Sharp Street|Stewart Street|North Washington Street|South Washington Street|Wolfe Street'''.split('|')
TOC={'Amherst Street':(4,6),'East Boscawen Street':(7,8),'West Boscawen Street':(9,12),'North Braddock Street':(13,18),'South Braddock Street':(18,24),'North Cameron Street':(23,27),'South Cameron Street':(27,34),'East Cecil Street':(33,35),'West Cecil Street':(34,35),'East Clifford Street':(36,37),'West Clifford Street':(37,38),'East Cork Street':(38,39),'West Cork Street':(40,41),'Court Square':(41,42),'East Lane':(42,42),'West Fairfax Lane':(42,43),'Fairmont Avenue':(43,46),'East Germain Street':(47,48),'West Germain Street':(49,50),'Indian Alley':(50,50),'North Kent Street':(50,51),'South Kent Street':(51,56),'East Leicester Street':(56,57),'West Leicester Street':(58,59),'North Loudoun Street':(59,63),'North Loudoun Street Mall':(63,67),'South Loudoun Street Mall':(67,69),'South Loudoun Street':(70,76),'East Monmouth Street':(76,77),'West Monmouth Street':(78,79),'North Avenue':(79,80),'Peyton Street':(81,83),'East Piccadilly Street':(83,85),'West Piccadilly Street':(85,87),'Rouss Avenue':(88,88),'Sharp Street':(88,89),'Stewart Street':(90,90),'North Washington Street':(90,92),'South Washington Street':(92,98),'Wolfe Street':(98,99)}
def header(l):
    s0=l.strip()
    if len(s0)>48: return None
    if re.search(r'Cecil Street \(East\)',s0): return 'East Cecil Street'
    if re.search(r'Cecil Street \(West\)',s0): return 'West Cecil Street'
    if re.match(r'^\W*Cour.{0,12}\(cont',s0) or s0=='Court Square': return 'Court Square'
    if re.search(r"Cameron.{0,10}\(cont|Cameron Street \{Form",s0): return 'North Cameron Street' if (PNO or 0)<27 else 'South Cameron Street'
    if s0.startswith('Sharp Street (form'): return 'Sharp Street'
    if re.search(r'\d',s0): return None
    s=re.sub(r"\(?cont'?d?[\)\}]?\.?",'',l.strip(),flags=re.I).strip(' .,:;-_\'"|')
    s=re.sub(r'^[^A-Za-z]+','',s)
    if not 8<len(s)<30: return None
    m=difflib.get_close_matches(s,STREETS,1,.84)
    return m[0] if m else None
def FIXL(p,l):
    for pg,a,b in ((26,'\\!LO 439:','439:'),(53,"/q?'D414:",'414:'),(56,'411113:','113:'),(65,', r11.109:','109:'),(77,'-7Lfv49:','49:'),(78,',1q:{J.37:','37:'),(82,'602-60-~ (Charles','602-604 (Charles'),(101,"r   C{'l:, 4:",'4:'),(35,"( Yl,~-l'f )1,3,5,1{0ld Star Building):",'1-3-5-7 (Old Star Building):')):
        if p==pg and a in l: return l.replace(a,b)
    return l
MAT=r'(brick|frame|log|stone|stucco|concrete|cinder|metal|steel|parking|vacant|limestone|wood|glass|aluminum|marble|granite|cast|rubble|formstone|permastone|asbestos|shingle|weatherboard|clapboard|block|tile|site|park|lot|modern|church)'
NUM=r"((?:[0-9lI]{1,4}(?:\s?[½\\]|-?1/2|[A-B])?)(?:\s?(?:-|,|and|&|to)\s?[0-9lI]{1,4})*)"
ENT=re.compile(r"^(?P<junk>.{0,34}?)(?<![A-Za-z0-9.,])"+NUM+r"\s*(?P<name>\([^)]{2,90}\)?)?\s*[:;]\s*(?P<rest>.*)$")
pno=None;PNO=None;rows=[];cur=None;street=None;block=None;inv=False;miss=[]
for pi,pg in enumerate(pages):
    m=re.search(r'PAGE\s+(\d+)',pg[:1500]);pno=int(m[1]) if m else (pno+1 if inv else None);PNO=pno
    for l in pg.split('\n'):
        if 'Amherst Street' in l and not inv and pi>10 and l.strip()=='Amherst Street': inv=True
        if not inv: continue
        h=header(l)
        if h: street=h;cur=None;continue
        if re.match(r"^\W{0,12}[0-9lI]{1,2}00\s+Block",l.strip()) or re.match(r'^\s*.{0,10}\bBlock\s*$',l): block=l.strip();cur=None;continue
        if re.search(r'See [Cc]ontinuation|Form No|NATIONAL PARK|NATIONAL REGISTER|INVENTORY|CONTINUATION SH|FOR NPS|RECEIVED|DATE ENTERED|Winchester Historic District, Winchester|DESCRIPTION|DEPARTMENT',l): continue
        l=FIXL(pi+1,l)
        m=ENT.match(l)
        if m and re.search(r'\d',m.group(2)) and (re.match(r'\s*'+MAT,m['rest'],re.I) or m['name'] or len(m['junk'].strip())<3 or re.search(r'stor(y|ies)|^See |parking|car lot',m['rest'][:90])):
            cur=dict(street=street,num=m.group(2),name=(m['name'] or '').strip('() '),text=m['rest'].strip(),page=pno,pdf=pi+1,junk=m['junk'].strip());rows.append(cur)
        elif cur is not None and l.strip(): cur['text']+=' '+l.strip()
        elif l.strip() and ':' in l: miss.append((pi+1,street,l.strip()[:110]))


# ---- hand corrections, each checked against the text around it (and the page image where noted)
SPLIT={'1\'v215':'215',';i,1223':'223','26-':'26',',c\'V324':'324',',z,15':'15','lf09':'409','-163511':'511','Qi515':'515',':Z,,707':'707','.J1Pl33':'133','.,,zA1135':'135','_z,\'Z125':'25',',i41118':'118','3i6':'316','o,.,503':'503','qJ602':'602',',.1101618':'618','_,y.14116':'116',';~?lP409':'409','A1V25':'25','407':'407','408-412':'408-412','.,.lolt,.12':'12','-~~Vl23':'123','426':'426','150-1S2':'150-152','_.,,11<Jl67':'167','...,17,Z.17':'17','_qitz,124':'124','qs;-z..22':'22','lt12':'142','30&':'306'}
NUMFIX={('West Boscawen Street','1113'):'113',('North Braddock Street','424\\'):'424',('North Braddock Street','42'):'442',('South Braddock Street','1202-204'):'202-204',('South Braddock Street','08'):'308',('South Braddock Street','2-507'):'507',('South Braddock Street','1712'):'712',('North Cameron Street','6'):'126',('South Cameron Street','0115'):'115',('South Cameron Street','5128'):'128',('West Cork Street','132'):'32',('Fairmont Avenue','2,403'):'403',('Fairmont Avenue','1429'):'429',('East Germain Street','1127'):'127',('West Germain Street','1125'):'125',('South Kent Street','2,2-606'):'606',('North Loudoun Street','7434'):'434',('North Loudoun Street Mall','7\\'):'7',('North Loudoun Street Mall','1130'):'130',('South Loudoun Street Mall','127-29'):'27-29',('South Loudoun Street Mall','2-127'):'127',('South Loudoun Street Mall','37'):'137',('East Monmouth Street','1105-110'):'105-110',('West Monmouth Street','9'):'119',('North Avenue','1106'):'106',('West Piccadilly Street','1,134'):'134',('Stewart Street','119-21'):'19-21',('North Washington Street','4-111'):'111',('East Cork Street','118\\'):'118½',('East Cork Street','124\\'):'124½',('North Loudoun Street','433\\'):'433½',('South Kent Street','311\\'):'311½',('East Boscawen Street','203-05'):'203-205'}
rows2=[]
for r in rows:
    r['num']=re.sub(r'[lI]','1',r['num']).replace(' ','');k=(r['street'],r['num']);t=r['text']
    if k==('South Cameron Street','19') and 'Stickel' in r['name']: r['num']='619'
    if k==('South Cameron Street','30') and r['pdf']==37: r['num']='130'
    if k==('East Cecil Street','7'): r['num']='115';t=r['text']=t.split(':',1)[1].strip()
    if k==('East Cecil Street','2'): r['num']='128';t=r['text']=t.split(':',1)[1].strip()
    if k==('South Washington Street','4') and 'bell dome' in t: r['num']='24'
    lead=re.match(r"^\W*(\d{2,3})(?:l,|\\)?\s*[:;]\s*(.*)$",t)
    if r['name'] and re.fullmatch(r'[\W\dA-Za-z,]{0,6}\d{3}',r['name']) and r['num'] in('4','1'): r['num']=re.search(r'\d{3}$',r['name'])[0];r['name']=''   # "4 ( 423): frame" on Fairmont, "1 (444)" on North Loudoun
    elif len(r['num'])<=2 and lead and int(lead[1])>99: r['num']=lead[1];r['text']=lead[2]   # the number was read into the text
    elif re.search(r'R[\dl]+/V|^\(?1[78]\d\d\)?\.?$|Possibly: R',t[:14]+r['name']) or (k==('North Washington Street','10')) or (k==('South Cameron Street','1')) or k==('East Boscawen Street','11'):
        if rows2: rows2[-1]['text']+=' '+(r['name']+' ' if r['name'] else '')+t   # a line of insurance policies or a run-on, not an entry
        continue
    r['num']=NUMFIX.get((r['street'],r['num']),r['num'])
    if r['street']=='East Clifford Street' and r['num']=='118' and r['page']==35 and '1930' in t: r['num']='18'
    if r['street']=='East Leicester Street' and r['num']=='9' and '1925' in t: r['street']='West Leicester Street'
    if r['street']=='Peyton Street' and r['num']=='6': r['num']='147-161';r['text']=re.sub(r'^.*?147-161:\s*','',t)
    rows2.append(r)
rows=[]
for r in rows2:
    t=r['text'];cut=[]
    for m in re.finditer(r'(\S{0,10}\d[\d\-lI&½\\]*)\s*(\([^)]{3,60}\))?\s*[:;]\s*(?=brick|frame|log|stone|stucco|concrete|cinder|cast|vacant|parking)',t):
        if m.start()>=3 and m[1] in SPLIT: cut.append(m)
    if not cut: rows.append(r);continue
    rows.append(dict(r,text=t[:cut[0].start()]))
    for i,m in enumerate(cut):
        rows.append(dict(r,num=SPLIT[m[1]],name=(m[2] or '').strip('()'),text=t[m.end():cut[i+1].start() if i+1<len(cut) else len(t)]))
for r in rows:
    if r['street']=='East Leicester Street' and r['num']=='12' and 'cottage' in r['text']: r['street']='West Leicester Street'
    if r['street']=='South Braddock Street' and r['num']=='511': r['text']=r['text'].split('frame, 2 stories. Vernacular. ca. 1900')[0]   # the rest belongs to 512, whose own line follows
def clean(t): return re.sub(r'\s+',' ',re.sub(r'\(See [Cc]ontin.*$','',t))
WAR=re.compile(r'Trader|Civil War|hospital|[Hh]ead-? ?quarters|Sheridan|Banks\b|Milroy|186[1-5]|[Uu]sed by slaves')
out=[]
for r in rows:
    t=clean(r['text'])
    if r['street']=='Wolfe Street' and r['num']=='116': t=t.split(' 8. SIGNIFICANCE')[0].split('Form No')[0][:600]
    t1=re.sub(r'(?<=[\dl])l(?=\d)|(?<=\b)l(?=\d{3}\b)|(?<=\d)l\b','1',t)
    m=re.search(r'\b(brick|frame|log|stone|stucco|concrete|cinder ?block|cast stone|limestone|metal|steel)',t1,re.I)
    if not m or m.start()>40: m=re.match(r'\W*(fra\S{1,5}e|10 6 and weatherboard|cement block|board and batten|fralle)',t1) or m
    st=re.search(r'([1-5l])([^\sA-Za-z0-9]{0,2}[\\~%/,;!)\]l1iz.-]{0,4})\s?stor(?:y|ies|tes)',t1[:260]);sto=0
    if st and not re.fullmatch(r'-',st[2]): sto=float(st[1].replace('l','1'))+(.5 if st[2].strip() else 0)
    if st and st.start()>0 and t1[st.start()-1] in '12l' and st[2].strip(): sto=float(t1[st.start()-1].replace('l','1'))+.5   # "21 stories", "ll, stories": the fraction read as a figure
    d=re.search(r'(?:(ca|c|Ca|CA|ea)\s?[.,]? ?)?(?:[^\w\s]{1,3}\s?\w{0,3}\s)?\b(1[6-9]\d\d)(?:\s?-\s?(\d{2,4}))?(s)?\b',t1)
    d0=re.search(r'\b(1[6-9]\d\d)(?:\s?-\s?(\d{2,4}))?',t1)
    dq=re.search(r'(?:\b[Cc]a\s?[.,]\s?[^\w(]{0,5}|(?<=[.,;] )|(?<=[.,;]  )|Built |Core (?:possibly )?ca\. )(1[6-9]\d\d)(?:\s?-\s?(\d{2,4}))?(?=[\s.,;)]|$)',t1)
    if dq and d0 and dq.start(1)!=d0.start(1) and re.search(r'after $',t1[:d0.start()]):
        print('date not the first year:',r['street'],r['num'],d0[1],'->',dq[1],'|',t1[:d0.end()+40][-110:]);d0=re.search(r'\b(1[6-9]\d\d)(?:\s?-\s?(\d{2,4}))?',t1[dq.start(1):]);d=None
        d=re.search(r'(?:(ca|c|Ca|CA|ea)\s?[.,]? ?)?(?:[^\w\s]{1,3}\s?\w{0,3}\s)?\b(1[6-9]\d\d)',t1[max(0,dq.start()-2):]);d0=dq and re.search(r'\b(1[6-9]\d\d)(?:\s?-\s?(\d{2,4}))?',dq[0]);DQ=1
    else: DQ=0
    if not DQ and d and d0 and d.start(2)!=d0.start(1): d=None
    per=re.search(r'((1st|2nd|[Ff]irst|[Ss]econd|[Ll]ast|3rd|4th)\s?(?:,2,)?\s?(half|quarter) of (the )?(19|20|18)th[- ]cen|[Mm]id-(19|20)th|[Ll]ate[- ](19|18)th|[Ee]arly[- ](19|20)th|[Bb]efore 1[89]\d\d|Probably 19th)',t1)
    year=int(d0[1]) if d0 else None;dt=(('ca. ' if d and d[1] else '')+d0[0]) if d0 else ''
    if per and (not d0 or per.start()<t1.find(d0[0])): dt=re.sub(r'\s?[^\w\s-]+\s?',' ',per[0]).strip();dt=re.sub(r'\s+',' ',dt)+(' century' if 'cen' in per[0] or 'id-' in per[0] or 'ate' in per[0] or 'arly' in per[0] or 'Prob' in per[0] else '');year=None
    dt=dt.replace('cen century','century').replace('1st 2 half','1st half')
    lot=bool(re.match(r'\W*(parking|vacant|used car|lot\b|See )',t,re.I))
    sty=re.search(r'stor(?:y|ies)[^.]*\.\s*([A-Z][A-Za-z /\-]{3,40}?)[.,]',t1)
    war=' '.join(x.strip() for x in re.split(r'(?<=[.;])\s+(?=[A-Z])',t) if WAR.search(x))
    out.append(dict(street=r['street'].replace(' Mall',''),mall='Mall' in r['street'],number=r['num'],name=r['name'],lot=lot,material=({'10 6 and weatherboard':'log','cement block':'concrete','board and batten':'frame'}.get(m[1].lower(),'frame' if m[1].lower().startswith('fra') else m[1].lower()) if m and not lot else ''),storeys=sto,year=year,date=dt,style=(sty[1] if sty else ''),note=re.sub(r'- (?=[a-z])','',war),page=r['page'],pdf_page=r['pdf'],text=t))
# ---- rows put right by hand after reading the page
def row(st,n): return [o for o in out if o['street']==st and o['number']==n]
def setr(st,n,**kw):
    q=row(st,n);assert q,(st,n)
    for o in q: o.update(kw)
o=row('East Boscawen Street','203-205')[0];o.update(number='203',year=1812,date='1812-16');out.insert(out.index(o)+1,dict(o,number='205',year=1850,date='1850'))
setr('South Cameron Street','601',year=1851,date='before 1851');setr('South Cameron Street','619',year=None,date='before 1870')
setr('South Cameron Street','36',year=1835,date='ca. 1835, 1880');setr('West Boscawen Street','140',year=1827,date='1827-28')
setr('South Washington Street','211',year=1870,date='ca. 1870');setr('North Washington Street','128',year=None,date='ca. 18.. (the figure is blotted in the scan)');setr('North Washington Street','101',year=None,date='core said to be late 18th century; Colonial Revival front');setr('South Cameron Street','222',date='1st half of 19th century')
setr('West Boscawen Street','212',year=1845,date='ca. 1845 (typed 1945 in the file, for a Federal house in Quarles; the 2011 survey says 1840)')
setr('East Cork Street','117',year=1850,date='1850, rebuilt 1893')
o=row('North Kent Street','207')[0];o['text']=o['text'].split(' brick, 2 stories, hl?')[0];out.insert(out.index(o)+1,dict(o,number='208',text='brick, 2 stories, Federal. Ca. 1840. (its line is run into 207 in the scan)'))
q=row('South Loudoun Street','21')
if len(q)==2: q[0]['text']+=' '+q[1]['text'];out.remove(q[1])
json.dump(out,open(sys.argv[2] if len(sys.argv)>2 else 'parts/survey_138_0042.json','w'),indent=0,ensure_ascii=False)
print(len(out),'entries |',sum(o['lot'] for o in out),'lots |',sum(1 for o in out if o['year'] and o['year']<=1865),'dated 1865 or earlier |',sum(1 for o in out if o['year'] and o['year']>1865),'later |',sum(1 for o in out if not o['year'] and not o['lot']),'no year')
