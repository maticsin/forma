import json
d=json.load(open('usda/FoodData_Central_sr_legacy_food_json_2018-04.json'))
L=d[list(d)[0]]
M={1008:'k',1003:'p',1005:'c',1004:'f',1079:'fib',2000:'sug',1258:'sat',1093:'na'}
out=[]
for x in L:
    r={'id':x['fdcId'],'n':x['description'],'cat':(x.get('foodCategory')or{}).get('description')}
    for n in x['foodNutrients']:
        i=n['nutrient']['id']
        if i in M: r[M[i]]=n.get('amount')
    out.append(r)
json.dump(out,open('usda/sr_small.json','w'))
import collections
print(len(out),collections.Counter(r['cat'] for r in out))
