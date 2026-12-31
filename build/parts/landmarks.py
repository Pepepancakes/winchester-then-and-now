# Winchester's named buildings, each with a shape of its own in site/parts/landmarks.js.
# Row: old name | new kind | centre | yaw of the front (or of the long side for the Market House) | size along yaw | size across | floors | note
# Main blocks come from the 1885 insurance map, without the towers, porches and wings the records date after the war.
_c=lambda k,x0,y0,x1,y1:at85(k,(x0+x1)/2,(y0+y1)/2)
LM=[('Taylor Hotel','hotel-taylor',_c(4,658,93,724,141),16.6,12.2,17.1,3,'Built about 1846 to 1848. Jackson used it as a headquarters in 1861, and it was a hospital several times. In 1864 a yellow hospital flag hung from the railing of its front porch. The three porches are drawn from a photograph of about 1905.'),
('Logan House','house-logan',_c(4,222.8,665.6,282,711.2),16.6,11.6,15.3,3,'A brick house of about 1850. Milroy and Sheridan each used it as headquarters. The tall columns on it today were added about 1915.'),
('Christ Episcopal Church','church-christ',_c(4,1053.9,1008.3,1148.4,1063),106.6,24.5,13.9,2,'Built in 1828. The 1885 insurance map draws a small tower of three floors at the front, and in 1862 Edwin Forbes drew the tallest steeple in town in this direction, an open belfry under a small dome. That the two are the same is a guess. The larger tower there now dates from about 1900.'),
('Loudoun Street Presbyterian','steeple-presbyterian',_c(6,134.7,628,219.9,680),197,22.3,13.7,2,'Built in 1841 as a lecture hall and made into a Gothic church in 1883. Its tower was still unfinished in 1885, so it is drawn without a steeple.'),
('Lutheran Church','steeple-lutheran',_c(4,1063.9,339.6,1145.7,381.6),106.6,21.2,10.8,2,'Built in 1841 and remodeled about 1875. Its present front and spire are left off. In 1862 Edwin Forbes drew a square belfry with a cross in this direction. Putting it on this church is a guess.'),
('Market Street Methodist','church-methodist',_c(6,423.5,832.7,517,895.9),17,24.4,16.7,2,'Built about 1853 to 1855, with tall pilasters across the front. The 1885 map shows no steeple.'),
('Market House','market',None,None,37,8.2,2,'Built about 1821, where Rouss City Hall stands now. Cameron Street was called Market Street after it. Its place, size and two floors are from the 1885 insurance map. The doors and windows are guesses.'),
('Jackson’s headquarters','house-jackson',(-512.5,-1043.5),18.9,16,9.2,2,'Built in 1854 as a Gothic cottage. Jackson lived here in the winter of 1861 to 1862. The front faced south then, not toward Braddock Street.'),
('Old Stone Church','church-stone',(11.2,-598.8),108,12.1,16.4,1,'Built of limestone in 1788. Federal troops stabled horses in it during the war.')]
_new=[]
for n,k,p,yaw,w,d,st,note in LM:
    m=next(m for m in MARK if m[1]==n)
    m[0]=k;m[9]=note
    if p is not None: m[2:8]=[round(float(p[0]),1),round(float(p[1]),1),yaw,w,d,st]
    _new.append(m)
_o=_c(5,747.3,881.7,806.7,899.9)
_new+=[['office','Washington’s office',round(float(_o[0]),1),round(float(_o[1]),1),106.5,4.8,15.4,1,2,'A small log and stone building, traditionally dated before 1750 and tied to the young George Washington. It was more than a century old when the war came.'],
 ['college','Medical College site',-882.4,-591.0,108,10.5,16,2,0,'The college burned on May 16, 1862, during the first Union occupation. Accounts differ on who set the fire. No picture of it was found, so the building and its ruin are guesses.']]
MARK+=_new[-2:]
# whatever the town list has standing on these spots makes way
_q=unary_union([PG(SBM.box(2,0,0,1,1)) if 0 else (lambda a,x,z,w,d:PG([(x+math.cos(a)*u*w/2-math.sin(a)*v*d/2,z+math.sin(a)*u*w/2+math.cos(a)*v*d/2) for u,v in ((-1,-1),(1,-1),(1,1),(-1,1))]))(math.radians(m[4]),m[2],m[3],m[5],m[6]) for m in _new]
 +[PG([_a.tolist() if hasattr(_a,'tolist') else _a for _a in (at85(4,x,y) for x,y in s)]) for s in ([(658,81),(724,81),(724,305),(698,305),(698,241),(658,241)],)]
 +[PG([at85(5,x,y) for x,y in ((780.7,853.7),(795.5,853.7),(795.5,882),(780.7,882))])]
 +[PG([(-512.5+.946*u-.324*v,-1043.5+.324*u+.946*v) for u,v in ((-3.9,-15.5),(5.1,-15.5),(5.1,-4),(-3.9,-4))])])
# open ground in front of the college and the Old Stone Church, where only made-up houses give way
_f=unary_union([PG([(x+math.cos(a)*u-math.sin(a)*v,z+math.sin(a)*u+math.cos(a)*v) for u,v in ((-4,-h),(15,-h),(15,h),(-4,h))]) for x,z,a,h in ((-882.4,-591.0,math.radians(108),9.5),(11.2,-598.8,math.radians(108),9.5))])
def _hit(t,made=False):
    a=math.radians(t[2]);r=PG([(t[0]+math.cos(a)*u*t[3]/2-math.sin(a)*v*t[4]/2,t[1]+math.sin(a)*u*t[3]/2+math.cos(a)*v*t[4]/2) for u,v in ((-1,-1),(1,-1),(1,1),(-1,1))])
    return r.intersection(_q).area>.18*r.area or made and r.intersection(_f).area>.12*r.area
_n=len(T1);_gone=[i for i,t in enumerate(town) if _hit(t,i>=_n)];print('landmarks: houses making way',[(i,*town[i][:4]) for i in _gone])
T1=[t for i,t in enumerate(town[:_n]) if i not in _gone];town=T1+[t for i,t in enumerate(town) if i>=_n and i not in _gone]

# ---- Second pass: houses and the depot beyond the first eleven. Row: kind | name | centre | which street it fronts (or a yaw) | depth | frontage | floors | tint | note
# Places: today's footprint at the address (data/foot.json), the 1885 map, or, for Glen Burnie, the published coordinates. Sizes of the old parts are judged from those footprints with later wings left off.
def _toward(p,name):
    b_=(1e9,0)
    for q in street(name):
        for a,c in zip(q[:-1],q[1:]):
            v=c-a;t=min(1,max(0,((p[0]-a[0])*v[0]+(p[1]-a[1])*v[1])/(v@v)));g=a+v*t;d_=math.hypot(g[0]-p[0],g[1]-p[1])
            if d_<b_[0]: s_=math.degrees(math.atan2(v[1],v[0]));b_=(d_,min((s_+90,s_-90),key=lambda y:-(math.cos(math.radians(y))*(g[0]-p[0])+math.sin(math.radians(y))*(g[1]-p[1]))))
    return (b_[1]+180)%360-180
_fp=[PG(p) for p in json.load(open('data/foot.json'))]
def _foot(p): f=min(_fp,key=lambda f:f.distance(PT(p)));r=f.minimum_rotated_rectangle;return (r.centroid.x,r.centroid.y)
def _set(c,yaw,back,depth,side=0):   # centre of a block whose front wall is `back` metres behind the footprint centre's front... moved along the yaw
    a=math.radians(yaw);return (c[0]+math.cos(a)*back-math.sin(a)*side,c[1]+math.sin(a)*back+math.cos(a)*side)
_rl=unary_union([dtrect(t) for t in T1 if len(t)>7 and t[6]==4 and math.hypot(t[0]+544,t[1]+210)<16]).minimum_rotated_rectangle.centroid   # the stone pieces the 1885 map draws at 204 to 208 South Loudoun
_y={k:_toward(ADR[s_][n],s_) for k,s_,n in (('mo','Amherst Street','226'),('fm','Fairmont Avenue','311'),('pw','West Piccadilly Street','25'),('rl','South Loudoun Street','204'),('hw','Amherst Street','610'))}
_fm=_foot(ADR['Fairmont Avenue']['311']);_mo=_foot(ADR['Amherst Street']['226']);_hw=_foot(ADR['Amherst Street']['610']);_pw=next(t for t in T1 if math.hypot(t[0]+499.1,t[1]+712.8)<2)
LM2=[('house-glenburnie','Glen Burnie',((-78.17861+78.16)*86291.37,(39.18-39.18694)*111132),0,7.6,16,2,0,'The Wood family’s brick house of about 1794, on the land where James Wood laid out Winchester. The two wings on it today were built in 1959 and are left off. Photographs of 1935 show the two floors, the gable roof and a low kitchen wing. Its exact spot and which way it faced are guesses.'),
('house-hawthorne','Hawthorne',_set(_hw,_y['hw'],3.6,9.4),_y['hw'],9.4,16.4,2,2,'A stone house of about 1811 with a back wing of about 1840. Cornelia McDonald kept her diary here until she left in 1863. It stands on today’s footprint. The windows, door and roof are guesses.'),
('tavern-redlion','Red Lion Tavern',(_rl.x,_rl.y),_y['rl'],10,21,2,2,'A limestone tavern built about 1783 by Peter Lauck. The south half was lodging and the north half the tavern. Its place is from the 1885 insurance map. The windows were made larger about 1900, so they are drawn small here, and their number is a guess.'),
('house-williams','Philip Williams house',(_pw[0],_pw[1]),_y['pw'],11,14.7,2,0,'A brick house of about 1845, two and a half floors, with paired chimneys in its end walls and a cast-iron porch three bays wide. Its outline is from the 1885 insurance map. The window rows are guesses.'),
('house-fairmount','Fair Mount',_set(_fm,_y['fm'],4.6,10),_y['fm'],10,31.6,2,2,'Built about 1809 for the merchant Joseph Tidball: two floors and five bays of stuccoed stone, with a wing of a story and a half on each side. It was remodeled in 1929, so the roof, door and porch here are guesses.'),
('house-morgan','Daniel Morgan’s house',_set(_mo,_y['mo'],5.2,9),_y['mo'],9,21,2,0,'General Daniel Morgan of the Revolution died here in 1802. The brick part dates from about 1786 and the stuccoed west wing from about 1800, seven bays in all, with a brick kitchen of about 1820 behind. Later additions are left off. Where the two parts join is a guess.'),
('depot','Railroad freight house',(-194.3,-943.2),16,14.5,29.3,1,0,'The Winchester and Potomac Railroad ended at this side of town from 1836. The 1885 insurance map draws a freight house here beside the track. What stood here in the war isn’t on record, so this plain brick shed is a guess.')]
_m2=[[k,n,round(float(p[0]),1),round(float(p[1]),1),round(float(y),1),w,d,st,tint,note] for k,n,p,y,w,d,st,tint,note in LM2]
_ex={'house-hawthorne':(-9.5,0,10,8),'house-morgan':(-7.5,-5,7,6.5),'house-glenburnie':(0,11,6,6)}   # back wings: along, across, length, width
def _r(x,z,yaw,w,d,u=0,v=0): a=math.radians(yaw);x+=math.cos(a)*u-math.sin(a)*v;z+=math.sin(a)*u+math.cos(a)*v;return PG([(x+math.cos(a)*i*w/2-math.sin(a)*j*d/2,z+math.sin(a)*i*w/2+math.cos(a)*j*d/2) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))])
_q=unary_union([_r(*m[2:7]).buffer(.6) for m in _m2]+[_r(m[2],m[3],m[4],e[2],e[3],e[0],e[1]) for m in _m2 for e in [_ex.get(m[0])] if e])
# a shed the 1885 tracing left standing in Loudoun Street in front of 131 North Loudoun
_sh=lambda t:len(t)>7 and t[6]==5 and math.hypot(t[0]+439.7,t[1]+592.7)<1
_n=len(T1);_gone=[i for i,t in enumerate(town) if _hit(t,False) or _sh(t)];print('landmarks 2: houses making way',[(i,*town[i][:4]) for i in _gone])
T1=[t for i,t in enumerate(town[:_n]) if i not in _gone];town=T1+[t for i,t in enumerate(town) if i>=_n and i not in _gone]
MARK+=_m2
for m in _m2: print('landmarks 2:',m[:8])
