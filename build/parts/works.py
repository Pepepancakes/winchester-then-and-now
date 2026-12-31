# Fort Milroy, West Fort and the lesser works around them, from the 1873 survey, Hotchkiss's 1863 map and the 2020 laser survey (1 m).
import rasterio.warp as _W
def _utm(E0,N0,pts):   # pixels of a 1 m survey window -> map metres
    lo,la=_W.transform('EPSG:26917','EPSG:4326',[E0+p[0] for p in pts],[N0-p[1] for p in pts]);return np.array([[(a+78.16)*K,(39.18-b_)*KZ] for a,b_ in zip(lo,la)])
# How far the survey misplaces the ridge forts: measured at Star Fort, whose walls still stand. It also draws that fort about a fifth too large.
_so=S('32.37,3.43 32.42,3.55 32.65,3.43 32.57,3.68 32.75,3.81 32.58,3.9 32.62,3.98 32.4,3.9 32.28,3.98 32.28,3.8 32.15,3.7 32.3,3.6')
_fix=forts['star'].mean(0)-_so.mean(0);print('survey is off at Star Fort by',_fix.round(1))
_sv=lambda s:S(s)+_fix
# --- Fort Milroy: middle of the wall as the survey draws it. The gate is where Hotchkiss shows it, in the east wall.
_m=_sv('26.7,2.283 27,2.26 27.1,2.37 27.26,2.36 27.25,2.24 27.14,2.18 27.11,1.76 27.2,1.68 27.19,1.58 27.06,1.59 26.98,1.70 26.36,1.73 26.26,1.61 26.18,1.61 26.18,1.72 26.24,1.83 26.26,2.25 26.18,2.34 26.19,2.44 26.31,2.43 26.38,2.31 26.655,2.287')
_c=_m.mean(0);_k=1/1.2;_ms=lambda p:(np.asarray(p,float)-_c)*_k+_c
forts['milroy']=_ms(_m)
# --- West Fort: the wall and ditch north of the fort's middle still show on the hilltop. The southern half has been ploughed away and follows Hotchkiss's shape.
_wl=lambda p:_utm(742727,4343644,p)
forts['west']=_wl([(464,221),(454,207),(437,209),(434,222),(430,238),(419,246),(401,251),(385,262),(372,272),(361,281),(369,289),(388,300),(402,322),(413,340),(425,360)])
_w2=_wl([(431,367),(415,424),(450,452)])
# --- Hotchkiss's other lines, placed with three fixed points near each: his map is a sketch
def _aff(p,q):
    A_=np.linalg.lstsq(np.c_[np.array(p,float),np.ones(len(p))],np.array(q,float),rcond=None)[0];return lambda s:np.c_[np.array(P1(s)),np.ones(len(P1(s)))]@A_
P1=lambda s:[tuple(float(v) for v in t_.split(',')) for t_ in s.split()]
_tip=_ms(_sv('26.18,1.61 27.19,1.58 27.26,2.36 26.19,2.44'))
_hm=_aff([(1120,752),(1127,688),(1171,661),(1184,732)],_tip)          # around the main fort
_apr=[(-78.18475+78.16)*K,(39.18-39.21169)*KZ]                           # Apple Pie Ridge road meets the pike
_hw=_aff([(919,623),(1020,483),(1228,525),(1152,710)],[forts['west'][9],_apr,forts['star'].mean(0),_c])
_bat=_hw('945,499 932,508 934,521 946,526');_bc=_bat.mean(0);_u=(forts['star'].mean(0)-_c);_bat=np.array([_bc+(np.array(p)-(938,513))*2.6 for p in P1('945,499 932,508 934,521 946,526')])
print('battery north of West Fort',_bc.round(),'Fort Milroy',_c.round(),np.ptp(forts['milroy'],0).round(),'West Fort',forts['west'].mean(0).round())
opened=[dict(f='west',l=R1(forts['west'])),dict(f='west',l=R1(_w2)),dict(f='west',l=R1(_bat))]
trench=[t_ for t_ in trench if np.asarray(t_)[:,1].mean()>-1300]             # keep Bowers Hill, retrace the rest from the full-size scans
_long='21.65,12.9 22.3,13.25 23.05,13.4 23.1,13.3 24.7,13.3 26.05,13.2 27.3,13.3 28.15,12.3 28.05,12 28.4,9.2'
trench.insert(0,S(_long)) if not any(abs(np.asarray(t_)[0][0]-446)<3 for t_ in trench) else None
for s_ in ('23.31,2.42 23.29,2.38 23.14,2.41 23.08,2.47 23.03,2.46 22.99,2.52 23.02,2.56 23,2.59 23.04,2.63 23.02,2.66 23.06,2.7 23.09,2.67 23.14,2.69 23.25,2.65 23.28,2.59',
  '23.35,2.19 23.45,2.13 23.54,2.17 23.75,2.09 23.88,2.17','23.43,2.62 23.49,2.65 23.61,2.75 23.87,2.69 23.91,2.71 24.05,2.7 24.17,2.61','24.35,1.91 24.6,1.91 24.75,2.18 25.08,2.15',
  '25.28,2.37 25.45,2.48 25.51,2.46 25.67,2.2 26.05,2.64 26.6,2.47','28,4.17 28.28,4.3 28.45,4.34 29.3,4.31 29.55,4.2 29.58,4',
  '32.78,3.03 32.6,2.97 32.45,3.02 32.3,3 32.1,3.05 31.95,3.22 31.95,3.45 31.8,3.65','31.83,3.95 32,4.1 32.15,4.25 32.4,4.28 32.7,4.28 32.9,4.18'): trench.append(_sv(s_))
for s_ in ('1118,697 1118,688 1124,678 1133,677 1134,672 1141,671 1144,676 1160,659 1164,661 1173,652 1175,661 1179,665 1178,675 1182,679 1179,684 1181,688 1179,694 1181,707 1185,708','1165,742 1169,748 1175,743 1180,747 1187,741 1193,746 1201,738 1200,722 1195,717'): trench.append((_hm(s_)-_c)*1.13+_c)
_wt=lambda s:forts['west'][9]+(np.array(P1(s))-(919,623))*(2.6,3)+(0,0)
trench.append(_wl([(371,350),(362,380),(372,440),(418,500),(452,506)]));trench.append(_wl([(482,350),(503,378),(504,405)]))
# --- gun platforms, by fort: [x, z, yaw, fort]
for p_ in plats: p_.append('star')
def _plat(f_,a_,b_):
    v_=np.array(b_)-a_;v_=v_/np.hypot(*v_);q_=np.array(b_)-v_*4.6;plats.append([round(float(q_[0]),1),round(float(q_[1]),1),round(math.degrees(math.atan2(v_[1],v_[0]))),f_])
for a_,b_ in (('26.35,1.8','26.18,1.61'),('27,1.77','27.195,1.58'),('27.02,2.2','27.255,2.365'),('26.35,2.25','26.185,2.44'),('27,1.9','27.12,1.9'),('27,2.05','27.13,2.05'),('26.6,1.85','26.6,1.72'),('26.4,1.95','26.25,1.95'),('26.4,2.12','26.255,2.12')): _plat('milroy',_ms(_sv(a_))[0],_ms(_sv(b_))[0])
for a_,b_ in (((443,222),(434,222)),((393,268),(385,262)),((384,284),(372,292.5)),((432,385),(426,383.5)),((432,405),(420,402))): _plat('west',_wl([a_])[0],_wl([b_])[0])
for a_,b_ in (((942,507),(938.5,503.5)),((942,518),(933,517))): _plat('west',_bc+(np.array(a_)-(938,513))*2.6,_bc+(np.array(b_)-(938,513))*2.6)
extra['opened']=opened
# ---- the battlefields: what the first tracing of the survey left out, and what the laser survey corrects ----
# The survey draws Red Bud Run about 150 m northeast of the real stream here, so the trees on its banks are moved with it.
_rb=np.array([-72.,131.])
# Third Winchester: trees on the bluff and slopes along Red Bud Run below Hackwood, around the Sixth Corps' first position, and north of the Berryville Canyon
for s_ in ('37.2,21.9 37.4,21.9 37.25,22.9 37.25,24.6 37.5,26.1 37.15,26.6 36.9,26.4 36.85,23.6','37.6,26.5 38.4,26.1 38.3,27.2 39,27.6 37.8,28 37.55,27.5','26.15,30.45 28.6,30.5 29.1,31.2 28.9,31.6 26.9,31.6 26.7,31.6 26.65,33.9 25.4,33.9 26.3,32.6 26.15,31.3'): woods.append(S(s_)+(_rb if s_[:2]=='37' else 0))
for s_ in ('37.85,21.5 38.4,21.6 38.45,22.9 37.9,23.5 37.7,23.2','31,32 32,32.2 32.6,33.5 31.6,34.6 30.9,35 30.75,33.4'): opn.append(S(s_)+(_rb if s_[:2]=='37' else 0))
# the Hackwood lane and the tracks through the First Woods
for s_ in ('37.9,15.6 37.1,20.1 36.55,21.2 35.7,22.3 34.9,23.45 34.5,24.1 33.95,26 33.5,27.9 33.9,28.9 34.3,30.6 34.57,31.35 34.4,32.5 33.9,33.5','35.7,22.3 35.75,23.5 35.72,26.8 35.7,30.1 34.87,31.36 34.57,31.35','35.7,30.1 36.3,29.8 37.2,29.3 39.7,28.8'): roads.append(('r',S(s_)))
# First Kernstown: the stone wall north of the Glass house still shows as a low line 470 m long. It lies about 100 m north of where Hotchkiss's map puts it.
_kw=np.array(_utm(740012,4337496,[(237,154),(300,155),(420,161),(520,168),(600,184),(660,205),(703,223)]))
_j=next(i for i,s_ in enumerate(stone) if math.hypot(s_[0][0]+5250,s_[0][1]-3229)<5);_e=np.array(stone[_j][-1]);stone[_j]=_kw;fences.append(np.array([_kw[-1],_e]))
for f_ in fences:
    if math.hypot(f_[0][0]+5008,f_[0][1]-3197)<30: f_[0]=(_kw[2][0]-34,_kw[2][1]-2)
# Stephenson's Depot: the bridge that carried the Charles Town road over the railroad
_br=S('58.4,23.67')[0]
def _hit(a_,b_):
    q_=LS(a_).intersection(LS(b_));q_=min(getattr(q_,'geoms',[q_]),key=lambda g_:math.hypot(g_.x-_br[0],g_.y-_br[1]));return q_.x,q_.y
_rd=next(r for k_,r in roads if k_=='r' or k_=='p' if LS(r).distance(PT(*_br))<25 and LS(r).intersects(LS(rail)) and abs(r[0][0]-3662)<400)
_bx,_bz=_hit(_rd,rail);_l=LS(_rd);_t=_l.project(PT(_bx,_bz));_p,_q=_l.interpolate(_t-20),_l.interpolate(_t+20)
MARK.append(['railbridge','Railroad bridge',round(_bx,1),round(_bz,1),round(math.degrees(math.atan2(_q.y-_p.y,_q.x-_p.x)),1),64,7,1,0,'The road to Charles Town crossed the railroad on a bridge here. Before dawn on June 15, 1863, two Confederate guns stood in the road at the bridge and held it against Milroy’s men. What the bridge looked like is a guess.']);print('bridge',MARK[-1][2:5])
