// Convierte los datos de tarkov.dev (30 MB) en lo justo que usa el mapa. Nombres siempre como [español, inglés].
const redondo=n=>Math.round(n*10)/10,xyz=p=>[redondo(p.x),redondo(p.y),redondo(p.z)];
const PIDE=['giveItem','findItem','plantItem','mark'];
function compactar(R,indice,cajas){
  const [M,Me,Mn,Q,Qe,Qn,I,Ie,In]=R,nm=(a,b)=>k=>[a.data[k]??b.data[k]??k,b.data[k]??a.data[k]??k];
  const tm=nm(Me,Mn),tq=nm(Qe,Qn),ti=nm(Ie,In),md=M.data,porId=Object.fromEntries(Object.values(md.maps).map(m=>[m.id,m])),tareas=Object.values(Q.data.tasks);
  const ancho=i=>i.properties?.defaultWidth||i.width||1,alto=i=>i.properties?.defaultHeight||i.height||1; // las armas, montadas
  const objs=[],num=new Map(),tienda=i=>(i.sellToTrader||[]).reduce((a,t)=>t.priceRUB>(a?.priceRUB||0)?t:a,null),vale=i=>i.avg24hPrice||i.lastLowPrice||tienda(i)?.priceRUB||0;
  const obj=id=>{if(num.has(id))return num.get(id);const i=I.data.items[id];const n=i?objs.push([...ti(i.name),Math.round(vale(i)),i.id,ancho(i)*alto(i)])-1:-1;num.set(id,n);return n};
  const mapas={},usaJ=new Set();
  for(const k in indice){const ids=indice[k],m=porId[ids[0]];if(!m)continue;
    const ex=[];for(const e of [...m.extracts].sort((a,b)=>/UN/.test(a.name)-/UN/.test(b.name))){const p=xyz(e.position),f={pmc:'pmc',scav:'scav',shared:'coop'}[e.faction]||'pmc';
      const n=tm(e.name),un=/^UN .*V-Ex/.test(n[1]);
      if(ex.some(x=>x.f===f&&!x.un&&!un&&Math.hypot(x.p[0]-p[0],x.p[2]-p[2])<1))continue;const ti=e.transferItem;ex.push({id:e.id,n,f,p,un:un||undefined,pide:ti?[obj(ti.item),ti.count]:undefined})}
    for(const t of m.transits||[]){const d=porId[t.map],n=tm(t.description),raw=n[0]===t.description;ex.push({id:'t'+t.id,n:raw?(d?tm(d.name).map((x,i)=>['Tránsito a ','Transit to '][i]+x):['Tránsito','Transit']):n,f:'tránsito',p:xyz(t.position)})}
    const jef=new Map();
    for(const b of m.bosses){const mob=md.mobs[b.mob];if(!mob)continue;const j=jef.get(mob.normalizedName)||{k:mob.normalizedName,n:tm(mob.name),z:new Map(),pr:0};jef.set(j.k,j);j.pr=Math.max(j.pr,b.spawnChance);j.es??=new Map();usaJ.add(b.mob);for(const e of b.escorts||[]){const o=md.mobs[e.mob];usaJ.add(e.mob);if(!o||o.normalizedName===j.k)continue;const q=(e.amount||[]).map(a=>a.count),v=j.es.get(o.normalizedName);j.es.set(o.normalizedName,[Math.min(...q,v?.[0]??99),Math.max(...q,v?.[1]??1)])}
      for(const l of b.spawnLocations||[]){const P=(l.positions||[]);if(!P.length)continue;const med=f=>{const v=P.map(f).sort((a,b)=>a-b);return v[v.length>>1]},c=[med(p=>p.x),med(p=>p.y),med(p=>p.z)],ds=P.map(p=>Math.hypot(p.x-c[0],p.z-c[2])).sort((a,b)=>a-b);
        const z=j.z.get(l.name)||{p:c.map(redondo),r:Math.round(Math.min(60,Math.max(8,ds[Math.floor(ds.length*.75)]))),no:1};z.no*=1-b.spawnChance*(l.chance??1);j.z.set(l.name,z)}}
    const mis=tareas.map(q=>{const o=q.objectives.map(b=>{const v=new Map(),mete=(p,z)=>p&&v.set(Math.round(p.x)+'|'+Math.round(p.z),z?.outline?.length>2?[...xyz(p),redondo(Math.min(z.top,z.bottom)),redondo(Math.max(z.top,z.bottom)),z.outline.map(q=>[redondo(q.x),redondo(q.z)])]:xyz(p));
        (b.zones||[]).filter(z=>ids.includes(z.map)).forEach(z=>mete(z.position,z));
        (b.possibleLocations||[]).filter(l=>ids.includes(l.map)).forEach(l=>(l.positions||[]).forEach(p=>mete(p)));
        return{d:tq(b.description),p:[...v.values()]}}).filter(b=>b.p.length);return{id:q.id,n:tq(q.name),o}}).filter(q=>q.o.length);
    mapas[k]={ent:[...new Set(ids.flatMap(i=>porId[i]?.accessKeys||[]))].filter(i=>I.data.items[i]?.types?.includes('keys')),ex,mis,dur:m.raidDuration,
      cont:m.lootContainers.map(l=>[md.lootContainers[l.lootContainer]?.normalizedName||'otro',...xyz(l.position),l.lootContainer]),
      suelto:m.lootLoose.map(l=>{const o=[...new Set(l.items.map(obj))].filter(i=>i>=0).sort((a,b)=>objs[b][2]-objs[a][2]);return[...xyz(l.position),o,o.length?Math.round(o.reduce((a,i)=>a+objs[i][2],0)/o.length):0]}).filter(l=>l[3].length),
      llave:m.locks.filter(l=>l.key&&l.position).map(l=>[...xyz(l.position),obj(l.key),l.lockType,l.needsPower?1:0]),
      jefe:[...jef.values()].map(j=>({k:j.k,n:j.n,pr:j.pr,es:[...j.es].map(([k,v])=>[k,...v]),z:[...j.z.values()].map(z=>[...z.p,z.r,Math.round((1-z.no)*100)])})),
      scav:m.spawns.filter(s=>s.sides?.includes('scav')&&s.categories?.some(c=>c==='bot'||c==='sniper')).map(s=>[s.categories.includes('sniper')?'sniper':'scav',...xyz(s.position)]),
      pel:[...m.hazards.map(h=>[h.hazardType,h]),...(m.artillery?.zones||[]).map(h=>['artilleria',h])].map(([t,h])=>[t,...xyz(h.position),(h.outline||[]).map(p=>[redondo(p.x),redondo(p.z)])]),
      otro:[...m.switches.map(s=>['palanca',...xyz(s.position)]),...m.stationaryWeapons.map(s=>['arma',...xyz(s.position)]),...(m.btrStops||[]).map(s=>['btr',...xyz(s)])]};
  }
  const deId={};for(const k in indice)indice[k].forEach(i=>deId[i]=k);
  const claves=l=>[...new Set((l||[]).map(i=>deId[i]||'?'))];
  const lista=tareas.map(q=>({w:q.wikiLink?.split('/wiki/')[1],id:q.id,n:tq(q.name),m:claves(q.map?[q.map]:[]),o:q.objectives.map(b=>({d:tq(b.description),m:claves([...(b.maps||[]),...(b.zones||[]).map(z=>z.map),...(b.possibleLocations||[]).map(z=>z.map)]),q:b.count>1?b.count:0,it:PIDE.includes(b.type)&&b.items?.length?(b.items.length<=3?b.items.map(obj).filter(i=>i>=0):-b.items.length):undefined,fir:b.foundInRaid?1:undefined,c:b.count||1,k:b.requiredKeys?.length?b.requiredKeys:undefined}))}));
  // Precios: [es, en, id, ancho, alto, media 24 h, el más barato, mín 24 h, máx 24 h, cambio 48 h %, ofertas, tendero, le paga, valor base, prohibido en el Flea, nivel, corto en, es referencia]
  const px=[];for(const i of Object.values(I.data.items)){if(i.types?.includes('preset'))continue;const t=tienda(i);if(!i.avg24hPrice&&!i.lastLowPrice&&!t)continue;
    px.push([...ti(i.name),i.id,ancho(i),alto(i),i.avg24hPrice||0,i.lastLowPrice||0,i.low24hPrice||0,i.high24hPrice||0,i.changeLast48hPercent||0,i.lastOfferCount||0,t?.trader||'',t?.priceRUB||0,i.basePrice||0,i.types?.includes('noFlea')?1:0,i.minLevelForFlea||0,ti(i.shortName)[1],i.ref?1:0])}
  // Llaves: [es, en, id, usos de nueva (0 = sin límite o sin dato), página de la wiki]
  const kl=Object.values(I.data.items).filter(i=>i.types?.includes('keys')).map(i=>[...ti(i.name),i.id,i.properties?.uses||0,i.wikiLink?.split('/wiki/')[1]||'']);
  // Balas: [es, en, id, calibre, tipo, proyectiles, daño, penetración, daño armadura %, fragmentación, retroceso, precisión, velocidad, sangrado leve, grave, [[tendero, nivel, precio ₽, misión]]]
  const am=Object.values(I.data.items).filter(i=>i.properties?.propertiesType==='ItemPropertiesAmmo').map(i=>{const p=i.properties;return[...ti(i.name),i.id,p.caliber,p.ammoType,p.projectileCount||1,p.damage||0,p.penetrationPower||0,p.armorDamage||0,p.fragmentationChance||0,p.recoilModifier||0,p.accuracyModifier||0,p.initialSpeed||0,p.lightBleedModifier||0,p.heavyBleedModifier||0,(i.buyFromTrader||[]).map(t=>[t.trader,t.minTraderLevel||1,t.priceRUB,t.taskUnlock||0])]});
  const deA=new Set(am.map(a=>a[2])),ar=Object.values(I.data.items).filter(i=>i.properties?.propertiesType==='ItemPropertiesWeapon'&&!i.types?.includes('preset')).map(i=>[...ti(i.name),i.id,i.properties.caliber||'',(i.properties.allowedAmmo||[]).filter(x=>deA.has(x)),...ti(i.shortName)]).filter(a=>a[4].length);
  // Equipo: [es, en, id, tipo, clase, clase de la tela, durabilidad, zonas, velocidad, giro, ergonomía, peso, huecos, [vendedores], [placas de serie], (libre), ancho, alto]
  const vend=i=>(i.buyFromTrader||[]).map(t=>[t.trader,t.minTraderLevel||1,t.priceRUB,t.taskUnlock||0]),todos=Object.values(I.data.items),serie=new Map();for(const i of todos)if(i.types?.includes('preset')&&i.properties?.baseItem&&(i.properties.default||!serie.has(i.properties.baseItem)))serie.set(i.properties.baseItem,i);
  const ZON=[['p',/front|back_plate|soft_armor_back/i],['l',/left|right/i],['c',/collar/i],['i',/groin/i],['b',/shoulder/i],['t',/helmet_top/i],['n',/helmet_back/i],['o',/helmet_ears/i],['j',/helmet_eyes/i],['m',/helmet_jaw/i]],COL=[['j',/eyes/i],['m',/jaw/i],['o',/ears/i],['t',/parietal|headcommon/i],['n',/backhead/i],['c',/neck/i],['b',/upperarm/i]];
  const eq=[];for(const i of todos){const p=i.properties;if(!p||i.types?.includes('preset'))continue;const T=(p.propertiesType||'').slice(14),cl=p.class||0,pla=T==='ArmorAttachment'&&i.types?.includes('armorPlate'),t=T==='Armor'&&cl||T==='ChestRig'&&cl?'c':T==='ChestRig'?'r':T==='Helmet'&&cl?'h':T==='Backpack'?'m':pla?'p':(T==='ArmorAttachment'||T==='Glasses')&&cl?'v':'';if(!t)continue;
    const S=p.armorSlots||[],gaf=T==='Glasses',bl=Math.max(0,...S.filter(x=>/soft/i.test(x.nameId)).map(x=>x.class||0)),zo=t==='p'?'':gaf?'j':S.length?ZON.filter(z=>S.some(x=>z[1].test(x.nameId))).map(z=>z[0]).join(''):COL.filter(z=>(p.zones||[]).some(x=>z[1].test(x))).map(z=>z[0]).join('');
    const ps=[...new Map((serie.get(i.id)?.containsItems||[]).map(x=>I.data.items[x.item]).filter(x=>x?.types?.includes('armorPlate')).map(x=>[x.id,[...ti(x.name),x.properties.class]])).values()];
    eq.push([...ti(i.name),i.id,t,cl,bl,p.durability||0,zo,p.speedPenalty||0,p.turnPenalty||0,p.ergoPenalty||0,i.weight||0,p.capacity||0,vend(i),ps,0,i.width,i.height])}
  const TM={MedKit:'kit',MedicalItem:'cura',SurgicalKit:'cura',Painkiller:'dolor',Stim:'iny',FoodDrink:'com'},med=[];for(const i of todos){const p=i.properties,t=p&&!i.types?.includes('preset')&&TM[(p.propertiesType||'').slice(14)];if(t)med.push({n:ti(i.name),id:i.id,t,cu:p.cures||[],hp:p.hitpoints||0,mx:p.maxHealPerUse||0,ti:p.useTime||0,us:p.uses||0,cl:p.hpCostLightBleeding||0,cg:p.hpCostHeavyBleeding||0,du:p.painkillerDuration||0,en:p.energy??p.energyImpact??0,hi:p.hydration??p.hydrationImpact??0,ef:(p.stimEffects||[]).map(e=>[e.type,e.skill||'',e.value||0,e.percent?1:0,e.duration||0,e.delay||0]),ven:vend(i),w:i.width,h:i.height})}
  // Jefes: ficha de cada uno. it: {id: [es, en, valor, clase, penetración, daño]}
  const jt={},jn=id=>{const i=I.data.items[id];if(!i)return null;jt[id]??=[...ti(i.name),Math.round(vale(i)),i.properties?.class||0,i.properties?.penetrationPower||0,i.properties?.damage||0];return id},jf={};
  for(const k of usaJ){let m=md.mobs[k];if(!m)continue;const nn=m.normalizedName,peso=x=>(x.equipment?.length?2:0)+(x.health?.length?1:0);for(const x of Object.values(md.mobs))if(x.normalizedName===nn&&peso(x)>peso(m))m=x;if(jf[nn]||!peso(m))continue;
    const eq={};let N=0;const mete=(s,id,am)=>{if(!jn(id))return;const e=(eq[s]??={})[id]??=[0,{}];e[0]++;if(am&&jn(am))e[1][am]=(e[1][am]||0)+1};
    for(const e of m.equipment||[]){let s=e.attributes?.slot||'';const cl=I.data.items[e.item]?.properties?.class;if(/plate/i.test(s))s='Plate';else if(/^mod_/.test(s)){if(!cl)continue;s='Visor'}else if(!/^(First|Second|Holster|Scabbard|TacticalVest|ArmorVest|Headwear|FaceCover|Eyewear|Earpiece|Backpack)/.test(s))continue;
      const ca=I.data.items[e.item]?.properties?.caliber,ba=(e.contains||[]).map(x=>x.item).filter(x=>I.data.items[x]?.properties?.propertiesType==='ItemPropertiesAmmo');mete(s,e.item,ba.find(x=>I.data.items[x].properties.caliber===ca)||ba.find(x=>I.data.items[x].properties.ammoType!=='grenade')||ba[0]);
      if(s==='Headwear')for(const x of e.contains||[])if(I.data.items[x.item]?.properties?.class&&/equipment/.test(x.attributes?.slotNameId||''))mete('Visor',x.item)}
    for(const s in eq)if(s!=='Plate'&&s!=='Visor')N=Math.max(N,Object.values(eq[s]).reduce((a,x)=>a+x[0],0));
    const L=(m.items||[]).map(x=>[x.id,Math.min(100,x.attributes?.prevalence||0)]).filter(x=>I.data.items[x[0]]&&x[1]>0),a=[...L].sort((x,y)=>y[1]-x[1]).slice(0,40),b=L.filter(x=>x[1]>=.2).sort((x,y)=>vale(I.data.items[y[0]])-vale(I.data.items[x[0]])).slice(0,25);
    jf[nn]={n:tm(m.name).map(x=>x.replace(/\n/g,' ')),im:m.imagePortraitLink,po:m.imagePosterLink,h:m.health?.length?Object.fromEntries(m.health.map(h=>[h.id,h.max])):null,N,eq:Object.fromEntries(Object.entries(eq).map(([s,o])=>[s,Object.entries(o).map(([i,x])=>[i,x[0],Object.entries(x[1]).sort((p,q)=>q[1]-p[1])]).sort((p,q)=>q[1]-p[1])])),lo:[...new Map([...a,...b].map(x=>[jn(x[0]),Math.round(x[1]*10)/10]))].sort((x,y)=>y[1]-x[1])}}
  const tasa=I.data.fleaMarket?.sellOfferFeeRate||.05;
  const tipos={};for(const c of Object.values(md.lootContainers))tipos[c.normalizedName]??=tm(c.name);
  const cj=(cajas||[]).map(obj);
  return{v:14,eq,md:med,jf,jt,kl,am,ar,t:Date.now(),px,tasa,objs,tipos,mapas,lista,cj};
}
