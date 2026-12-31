# Runs last: counts what is left of the downtown work once the farms and landmarks have taken their places, for the Sources text in site/index.html.
_in=lambda L:[t for t in L if any(t is q for q in town)]
_T2=_in(T2);dt_made={}
for t in _T2: dt_made[dt_street(t)]=dt_made.get(dt_street(t),0)+1
_dated=[t for t in T1 if id(t) in dt_dated]
DT_SUM.update(dated_on_map=len(_dated),dated_beyond=len(_in(dt_new)),standin=len(_in(dt_stand)),made=len(_T2),guess_size=sum(1 for t in _in(dt_new) if id(t) in dt_guessed))
print('downtown, final:',DT_SUM,'| made up by street',dict(sorted(dt_made.items(),key=lambda q:-q[1])))
json.dump(dict(sum=DT_SUM,by={k:v+[dt_made.get(k,0)] for k,v in dt_by.items()},made=dt_made,new=_in(dt_new),dated=_dated,stand=_in(dt_stand),t2=_T2),open('scratch/downtown_counts.json','w'))
