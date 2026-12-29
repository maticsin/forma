import json,shutil
d={x['id']:x for x in json.load(open('ex/exercises.json'))}
cur=[];bad=[]
SM={'abdominals':'trebuh','abductors':'zadnjica','adductors':'noge','biceps':'biceps','calves':'meca','chest':'prsi','forearms':'podlakti','glutes':'zadnjica','hamstrings':'zadnja','lats':'hrbet','lower back':'hrbet','middle back':'hrbet','neck':'drugo','quadriceps':'noge','shoulders':'ramena','traps':'hrbet','triceps':'triceps'}
def eq(x): return {'barbell':'palica','e-z curl bar':'palica','dumbbell':'rocke','cable':'skripec','machine':'naprava','body only':'telo','kettlebells':'kettlebell','bands':'elastika'}.get(x.get('equipment'),'drugo')
mus={'Barbell_Deadlift':'hrbet','Rowing_Stationary':'kardio','Dip_Machine':'prsi','Mountain_Climbers':'trebuh','One-Arm_Kettlebell_Swings':'zadnjica','Close-Grip_Barbell_Bench_Press':'triceps','Burpees':'kardio','Rope_Jumping':'kardio','Power_Clean':'noge'}
eqo={'Split_Squat_with_Dumbbells':'rocke','T-Bar_Row_with_Handle':'palica','Band_Assisted_Pull-Up':'naprava','Trap_Bar_Deadlift':'palica','Goblet_Squat':'rocke','Hyperextensions_Back_Extensions':'telo','Rope_Jumping':'drugo'}
used=set()
for l in open('py/ex.txt'):
    i,n,t,a,c=l.rstrip('\n').split('|')
    if i not in d: bad.append((i,[k for k in d if k.lower()[:8]==i.lower()[:8]][:8]));continue
    x=d[i];used.add(i)
    m='kardio' if t=='C' else mus.get(i,SM[x['primaryMuscles'][0]])
    e='kardio' if t=='C' else eqo.get(i,eq(x))
    if '(' in n:
        for k,v in(('(Barbell','palica'),('(Dumbbell','rocke'),('(Cable','skripec'),('(Machine','naprava'),('(Smith','naprava'),('(EZ','palica'),('(Bodyw','telo')):
            if k in n and t!='C': e=v
    s=[]
    for q in x['secondaryMuscles']:
        z=SM[q]
        if z!=m and z not in s: s.append(z)
    cur.append(dict(id=i,n=n,t=t,m=m,s=s,e=e,a=a,c=c.split(';'),x=1))
print(bad); print(len(cur))
rest=[]
for i,x in d.items():
    if i in used or x['category']=='stretching' and False: continue
    cat=x['category']
    t='D' if cat in('stretching',) or x['force']=='static' and x['equipment'] in('body only',) else 'C' if cat=='cardio' else 'B' if x['equipment']=='body only' else 'W'
    m='raztezanje' if cat=='stretching' or x['equipment']=='foam roll' else 'kardio' if cat=='cardio' else SM[x['primaryMuscles'][0]]
    s=[]
    for q in x['secondaryMuscles']:
        z=SM[q]
        if z!=m and z not in s: s.append(z)
    rest.append(dict(id=i,n=x['name'],t=t,m=m,s=s,e=eq(x),a='',c=x['instructions']))
json.dump(cur+rest,open('ex/out.json','w'),ensure_ascii=False,separators=(',',':'))
import collections;print(len(rest),collections.Counter(r['m'] for r in cur),collections.Counter(r['e'] for r in cur))
