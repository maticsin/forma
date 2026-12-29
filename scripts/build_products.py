import csv,json,re,html,collections
csv.field_size_limit(10**9)
def f(s):
    try: v=float(s); return v if v==v and 0<=v<1e5 else None
    except: return None
rows=[];st=collections.Counter()
for r in csv.DictReader(open('off/eu.tsv',encoding='utf-8',errors='replace'),delimiter='\t',quoting=csv.QUOTE_NONE):
    si='en:slovenia' in r['countries_tags']; st['si']+=si
    if not re.fullmatch(r'\d{8,14}',r['code'] or ''): continue
    n=re.sub(r'\s+',' ',html.unescape(r['product_name'] or '')).strip().strip('"')
    if len(n)<2 or len(n)>90: continue
    k=f(r['energy-kcal_100g']); kj=f(r['energy-kj_100g']) or f(r['energy_100g'] if 'energy_100g' in r else '')
    if k is None and kj is not None: k=kj/4.184
    p,c,t=(f(r[x+'_100g']) for x in('proteins','carbohydrates','fat'))
    if k is None or None in(p,c,t): continue
    o=[f(r[x+'_100g']) or 0 for x in('fiber','sugars','saturated-fat','salt')]
    if k>905 or p+c+t>103 or o[3]>100 or o[1]>c+1.5 or o[2]>t+1.5: st['bad']+=1;continue
    est=4*p+4*c+9*t+2*o[0]
    if abs(est-k)>max(45,.3*k) and not re.search(r'(?i)vin|bier|beer|pivo|wine|wodka|vodka|rum|gin|liq|alko',n): st['bad']+=1;continue
    b=re.sub(r'\s+',' ',html.unescape((r['brands']or'').split(',')[0])).strip()[:32]
    q=r['quantity'] or ''; ml=1 if re.search(r'(?i)\d\s*(ml|cl|dl|l|lt|litri?)\b',q) else 0
    s=f(r['serving_quantity']); s=round(s,1) if s and 1<=s<=1000 and s!=100 else 0
    if s and s==int(s): s=int(s)
    sc=f(r['unique_scans_n']) or 0
    def z(v,d=1):
        v=round(v,d); return int(v) if v==int(v) else v
    rows.append((si,sc,'en:croatia' in r['countries_tags'] or 'en:austria' in r['countries_tags'],[r['code'],n[:1].upper()+n[1:],'' if b.lower()==n.lower() else b,ml,s,z(k,0),z(p),z(c),z(t),z(o[0]),z(o[1]),z(o[2]),z(o[3],2)]))
S=[r for r in rows if r[0]]; O=[r for r in rows if not r[0]]
O.sort(key=lambda r:-r[1]*(3 if r[2] else 1))
out=S+O[:14000]
seen=set();res=[]
for r in sorted(out,key=lambda r:(not r[0],-r[1])):
    k=r[3][0].lstrip('0')
    if k in seen: continue
    seen.add(k);res.append(r[3])
json.dump(res,open('off/products.json','w'),ensure_ascii=False,separators=(',',':'))
print(st,len(rows),len(S),len(O),len(res),'min scans',O[13999][1])
import random;random.seed(3)
for r in random.sample(S,14):print(r[3])
for w in('skuta','barcaffe','argeta','cockta','poli','alpsko mleko','kruh','protein'): print(w,[x[1]+'/'+x[2] for x in res if w in (x[1]+x[2]).lower()][:5])
