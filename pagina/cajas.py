import json,subprocess,gzip,base64
R='/home/claude/ext/server-csharp';P='Libraries/SPTarkov.Server.Assets/SPT_Data/database/'
g=lambda p:json.loads(subprocess.check_output(['git','-C',R,'show','HEAD:'+P+p]).decode('utf-8-sig'))
K=dict(gz='sandbox',customs='bigmap',factory='factory4_day',woods='woods',shoreline='shoreline',interchange='interchange',reserve='rezervbase',lighthouse='lighthouse',streets='tarkovstreets',lab='laboratory',labyrinth='labyrinth')
en=g('locales/global/en.json');ids={};O={}
for k,d in K.items():
    O[k]={}
    for c,v in g(f'locations/{d}/staticLoot.json').items():
        it=[(i['tpl'],i['relativeProbability']) for i in v['itemDistribution'] if i['relativeProbability']>0];W=sum(w for _,w in it)
        n=[(x['count'],x['relativeProbability']) for x in v['itemcountDistribution']];N=sum(w for _,w in n)
        if not W or not N: continue
        o=[]
        for t,w in it:
            p=sum(q/N*(1-(1-w/W)**c0) for c0,q in n);o+= [ids.setdefault(t,len(ids)),max(1,round(p*1e5))]
        O[k][c]=o
j=json.dumps(dict(i=list(ids),m=O),separators=(',',':'));z=base64.b64encode(gzip.compress(j.encode(),9)).decode()
open('cajas.b64','w').write(z);print(len(j),len(z),len(ids))
gpu='57347ca924597744596b4e71';u=ids[gpu]
for k in O:
    r=[(en.get(c+' Name'),dict(zip(o[::2],o[1::2])).get(u)) for c,o in O[k].items()]
    print(k,len(O[k]),[(a,b/1000) for a,b in r if b])
