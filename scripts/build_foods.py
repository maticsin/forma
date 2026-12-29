import json,re
L=json.load(open('usda/sr_small.json')); I={r['id']:r for r in L}
cat='';out=[]
for l in open('py/map.txt'):
    l=l.rstrip('\n')
    if l.startswith('@'): cat=l[1:];continue
    n,al,q,por=l.split('|')
    if q[0]=='=': r=I[int(q[1:])]
    else:
        t=q.lower().split()
        h=[r for r in L if r['cat'] not in('Baby Foods','American Indian/Alaska Native Foods','Restaurant Foods') and all(re.search(r'\b'+re.escape(w),r['n'].lower()) for w in t) and r.get('k') is not None]
        h.sort(key=lambda r:(not r['n'].lower().startswith(t[0][:4]),len(r['n'])))
        if not h: print('!! NONE',n,'<-',q);continue
        r=h[0]; print(f"{n} => {r['n'][:95]} | {r['k']:.0f} P{r.get('p')} C{r.get('c')} F{r.get('f')}")
    P=[(a.rsplit(':',1)[0],float(a.rsplit(':',1)[1])) for a in re.split(r',(?=[^\d])',por)] if por else []
    out.append(dict(i='b%d'%r['id'] if not any(o['i']=='b%d'%r['id'] for o in out) else 'b%d_%d'%(r['id'],len(out)),n=n,a=al,g=cat,m=[round(v,2) for v in [r.get('k') or 0,r.get('p') or 0,max(0,(r.get('c')or 0)-(r.get('fib')or 0)),r.get('f')or 0,r.get('fib')or 0,r.get('sug')or 0,r.get('sat')or 0]]+[round((r.get('na')or 0)*2.5/1000,2)],s=P,u='ml' if False else 'g'))
json.dump(out,open('usda/base.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(out))
