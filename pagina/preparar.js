// ---- Progreso de misiones, qué mapa conviene y qué llevar antes de salir ----
const hechasT=()=>D?implicitas_():hechas; // las que has marcado y las anteriores a las que llevas
function bandoM(){if(!D)return'';for(const m of D.lista)if(m.fa&&(activas.has(m.id)||hechas.has(m.id)))return m.fa;return''}
function faltaM(m){ // por qué no puedes coger todavía una misión; vacío si ya puedes
  const H=hechasT(),L=[];for(const[id,e]of m.an||[]){const x=misDe(id);if(!x)continue;const c=e.includes('complete'),a=e.includes('active');if(c&&H.has(id)||a&&(activas.has(id)||H.has(id)))continue;L.push({id,n:nom(x.n),t:c||a?'':'que falle '})}
  const nj=nivelJ[modo]||0;if(nj&&m.nv>nj)L.push({n:`nivel ${m.nv}`});for(const[t,v,k]of m.tr||[])if(k==='level'&&nivV(t)&&nivV(t)<v)L.push({n:`${nomV(t)} a nivel ${v}`});return L}
const dudaM=m=>!!(m.oq||m.tr?.some(t=>t[2]!=='level')); // condiciones que no podemos comprobar
function estadoM(m){return activas.has(m.id)?'llevo':hechasT().has(m.id)?'hecha':D&&faltaM(m).length?'no':'si'}
const TAB_M=[['llevo','Llevo'],['si','Puedo coger'],['no','Bloqueadas'],['hecha','Completadas']];
function listar(){
  const c=$('lista'),b=limpio($('buscar').value.trim()),ban=bandoM();c.replaceChildren();
  if(!D){const p=parrafo(avisoDatos);p.style.marginTop='10px';c.append(p)}
  const todas=tareas().filter(m=>!(ban&&m.fa&&m.fa!==ban)),G={llevo:[],si:[],no:[],hecha:[]},ven=D?.ve.some(t=>t.id===vendM)?vendM:'';for(const m of todas){m.es=estadoM(m);if(!ven||m.te===ven)G[m.es].push(m)}
  // comerciantes con su porcentaje, y tu nivel
  const s=$('mven'),R=new Map();for(const m of todas){if(!m.te)continue;const e=R.get(m.te)||[0,0];e[1]++;if(m.es==='hecha')e[0]++;R.set(m.te,e)}const pc=(a,n)=>n?Math.floor(a*100/n):0,op=[['','Comerciantes: todos'],...[...R].map(([t,[a,n]])=>[t,`${nomV(t)}: ${a} de ${n} (${pc(a,n)} %)`]).sort((x,y)=>x[1].localeCompare(y[1],'es'))],fi=op.join();if(s.dataset.f!==fi){s.dataset.f=fi;s.replaceChildren(...op.map(([v,t])=>new Option(t,v)))}s.value=ven;
  const con=todas.filter(m=>m.te&&(!ven||m.te===ven)),h=con.filter(m=>m.es==='hecha').length,p=pc(h,con.length);$('mprog').hidden=!con.length;$('mbar').style.width=p+'%';$('mtxt').textContent=`${h} de ${con.length} completadas (${p} %)`;if(document.activeElement!==$('mniv'))$('mniv').value=nivelJ[modo]||'';
  $('mtabs').replaceChildren(...TAB_M.map(([k,t])=>{const x=boton('',()=>{tabM=k;guarda('tabm',k);$('buscar').value='';listar();$('mtabs').querySelector(`[data-k=${k}]`).focus()}),n=document.createElement('b');n.textContent=k==='si'?G.si.filter(m=>!dudaM(m)).length:G[k].length;x.dataset.k=k;x.append(n,t);x.setAttribute('aria-pressed',!b&&tabM===k);return x}));
  const grupo=(id,t,l,tope=25)=>{if(!l.length)return;if(t){const h=document.createElement('div');h.className='u-cab';h.textContent=`${t} (${l.length})`;c.append(h)}const k=largas.has(id)?l.length:tope;l.slice(0,k).forEach(m=>c.append(tarjeta(m)));if(l.length>k)c.append(boton(`Ver las ${l.length}`,()=>{largas.add(id);listar()}))};
  if(b){const v=m=>limpio(m.n.join(' ')).includes(b);for(const[k,t]of TAB_M)grupo('b'+k,t,G[k].filter(v));if(D&&!c.querySelector('.u-mision'))c.append(parrafo('No encuentro esa misión. Si es de la temporada, elige el modo Temporada en Ajustes. Si no, añádela a mano.'))}
  else{const L=G[tabM],di=t=>{const p=parrafo(t);p.style.marginTop='12px';c.append(p)};
    if(tabM==='llevo'){grupo('ll','Puedes hacerlas en '+M.nombre,L.filter(m=>m.t<3),99);grupo('lo','De otros mapas',L.filter(m=>m.t===3),99);if(!L.length&&D)di(ven?`No llevas ninguna de ${nomV(ven)}.`:'No llevas ninguna. Mira en "Puedo coger" o búscala arriba.')}
    if(tabM==='si'&&D){const Q=L.filter(dudaM),S=L.filter(m=>!dudaM(m));di(`Según lo que tienes marcado${nivelJ[modo]?'':'. Pon tu nivel arriba para afinar'}. ¿Falta alguna? Marca como completada la anterior.`);grupo('a','Con sitio marcado en '+M.nombre,S.filter(m=>m.t===0));grupo('b',`En ${M.nombre}, sin sitio concreto`,S.filter(m=>m.t===1),8);grupo('c','En cualquier mapa o para entregar',S.filter(m=>m.t===2),8);grupo('d','De otros mapas',S.filter(m=>m.t===3),8);grupo('q','Quizá todavía no: piden algo más',Q,5);if(!L.length)di('No hay ninguna con estos filtros.')}
    if(tabM==='no'&&D){const n=new Map(L.map(m=>[m.id,faltaM(m).length]));L.sort((x,y)=>n.get(x.id)-n.get(y.id)||x.nv-y.nv);grupo('n','',L);if(!L.length)di('No tienes ninguna bloqueada con estos filtros.')}
    if(tabM==='hecha'){grupo('h','',L,40);if(!L.length&&D)di('Todavía no hay ninguna. Con los registros conectados se marcan solas; las de antes puedes marcarlas a mano.')}}
  aqui_()}
function pieM(m){ // línea pequeña bajo el nombre
  if(!m.te)return'';if(m.es==='no'){const f=faltaM(m);return'Te falta: '+f.slice(0,3).map(x=>x.id?`${x.t}"${x.n}"`:x.n).join(', ')+(f.length>3?` y ${f.length-3} más`:'')}
  if(m.es==='hecha'&&!hechas.has(m.id))return`${nomV(m.te)} · contada porque vas por una posterior`;return[nomV(m.te),m.es==='si'&&m.nv>1&&!nivelJ[modo]?`desde nivel ${m.nv}`:'',m.es==='si'&&m.fa&&!bandoM()?`solo ${m.fa}`:'',...(m.es==='si'?(m.tr||[]).filter(t=>t[2]!=='level').map(([t,v])=>`mira tu reputación con ${nomV(t)} (${v.toLocaleString('es-ES')})`):[]),m.es==='si'&&m.oq?'tiene otra condición':''].filter(Boolean).join(' · ')}
$('buscar').oninput=listar;$('mven').onchange=e=>{vendM=e.target.value;guarda('vendm',vendM);listar()};
$('mniv').oninput=e=>{const n=Math.max(0,Math.min(79,Math.floor(+e.target.value)||0));if(n)nivelJ[modo]=n;else delete nivelJ[modo];guarda('nivelj',nivelJ);listar()};

// A qué mapa conviene ir
function valeMapa(k){ // {mis, sin, obj, pu, v}
  const r={k,mis:[],sin:0,obj:0,pu:0,v:0};if(!D)return r;for(const m of D.lista){if(!activas.has(m.id)||ocuM.includes(m.id))continue;const O=m.o.filter(o=>o.m.includes(k));if(!O.length&&!m.m.includes(k))continue;r.mis.push(m);const f=O.some(o=>(o.k||[]).some(g=>!g.some(sirve)));if(f)r.sin++;r.v+=f?1.5:4}
  for(const e of lista()){if(e.ya)continue;const S=e.s_??=sitiosDe(e.i),x=S.find(a=>a.k===k);if(x&&x.v>=S[0].v*.6){r.obj++;r.v+=1}}
  r.pu=(D.mapas[k]?.llave||[]).filter(l=>sirve(D.objs[l[3]]?.[3])).length;r.v+=Math.min(r.pu,6)*.25;return r}
function mejorMapa(){const L=Object.keys(MAPAS).map(valeMapa),b=L.reduce((a,x)=>x.v>a.v?x:a);return b.mis.length||b.obj?b:null}
const porque=r=>[r.mis.length?`${r.mis.length} ${r.mis.length===1?'misión':'misiones'}`:'',r.obj?`${r.obj} ${r.obj===1?'objeto':'objetos'} de tu lista`:'',r.pu?`${r.pu} ${r.pu===1?'puerta que abres':'puertas que abres'}`:''].filter(Boolean);
function pintaMapas(){const c=$('mapas'),mj=mejorMapa();c.replaceChildren();const uno=(k,gr)=>{const m=MAPAS[k],b=boton('',()=>{$('mapas').hidePopover();ponerMapa(k);buscarObjeto()}),n=document.createElement('b'),s=document.createElement('small'),x=D?.mapas[k],r=valeMapa(k),j=(x?.jefe||[]).filter(j=>!esIA(j)&&!esUN(j)).sort((a,z)=>z.pr-a.pr)[0],w=porque(r);n.textContent=m.nombre;
    if(gr){const e=document.createElement('i');e.textContent='Te conviene';n.append(e);b.className='u-mejor'}if(w.length){const e=document.createElement('small');e.className='u-porque';e.textContent=w.join(' · ')+(r.sin?` · para ${r.sin===1?'una misión':r.sin+' misiones'} te falta llave`:'');b.append(n,e)}else b.append(n);
    if(gr&&r.mis.length){const e=document.createElement('small');e.textContent=r.mis.slice(0,4).map(m=>nom(m.n)).join(', ')+(r.mis.length>4?` y ${r.mis.length-4} más`:'');b.append(e)}
    s.textContent=[x?.dur?`${x.dur} min`:'',j?`${nomJ(j.n)} ${Math.round(j.pr*100)} %`:''].filter(Boolean).join(' · ');b.append(s);b.setAttribute('aria-current',k===M.k);c.append(b)};
  if(mj)uno(mj.k,1);for(const k in MAPAS)if(k!==mj?.k)uno(k);if(!mj&&D){const p=parrafo('Marca las misiones que llevas o haz una lista, y te diré qué mapa te conviene.');p.style.cssText='grid-column:1/-1;margin:4px 11px';c.append(p)}}

// Antes de salir: se ve hasta la primera captura
const pre_=new Set();
function pintaAntes(){
  const c=$('antes');c.hidden=!D||!!yo;if(c.hidden){if(yo)pre_.clear();return}const ms=tareas().filter(m=>activas.has(m.id)&&!ocuM.includes(m.id)&&(m.t<2||m.o.some(o=>o.m.includes(M.k)))),h=document.createElement('h2'),r=valeMapa(M.k),mj=mejorMapa(),cab=t=>{const x=document.createElement('div');x.className='u-cab';x.textContent=t;c.append(x)};
  h.textContent='Antes de salir a '+M.nombre;c.replaceChildren(h);if(mj&&mj.k!==M.k&&mj.v>r.v){const d=document.createElement('div'),t=document.createElement('span'),b=boton('Ir a '+MAPAS[mj.k].nombre,()=>{ponerMapa(mj.k);buscarObjeto()});d.className='u-conv';t.textContent=`Ahora te conviene más ${MAPAS[mj.k].nombre}: ${porque(mj).join(', ')}.`;d.append(t,b);c.append(d)}
  const fila=(id,n,sub,cl,abre,im)=>{const d=document.createElement('div'),l=document.createElement('label'),i=document.createElement('input'),t=document.createElement('span'),s=document.createElement('small');d.className='u-ante';i.type='checkbox';i.checked=pre_.has(id);i.onchange=()=>{i.checked?pre_.add(id):pre_.delete(id);d.classList.toggle('u-ok_',i.checked)};d.classList.toggle('u-ok_',i.checked);t.textContent=n;s.textContent=sub;if(cl)s.className=cl;t.append(s);l.append(i,...(im?[fotoO(im)]:[]),t);d.append(l);if(abre){const b=boton('Ver',abre);b.setAttribute('aria-label','Ver '+n);d.append(b)}c.append(d)};
  const K=new Map(),O=new Map(),E=[];for(const m of ms){const os=m.o.filter(o=>!o.m.length||o.m.includes(M.k));for(const o of os){for(const g of o.k||[]){const e=K.get(g.join())||{g,de:new Set()};e.de.add(nom(m.n));K.set(g.join(),e)}if(o.ll){const id=o.ll[0].join(),e=O.get(id)||{ids:o.ll[0],q:0,de:new Set()};e.q+=o.ll[1];e.de.add(nom(m.n));O.set(id,e)}if(o.eq)E.push([m,o])}}
  if(K.size){cab('Llaves');for(const{g,de}of K.values()){const k=mejorK(g);fila('k'+g.join(),grupoT(g),`${estadoK(k).replace(/^./,x=>x.toUpperCase())} · para ${[...de].join(', ')}`,colorK(k),()=>verLlave(k),k)}}
  if(O.size){cab('Objetos que dejar o usar allí');for(const{ids,q,de}of O.values()){const co=ids.length===1&&compraO(ids[0]);fila('o'+ids.join(),ids.slice(0,3).map(nomO).join(' o ')+(q>1?` ×${q}`:''),[`Para ${[...de].join(', ')}`,co?.v&&co.t?`${dinero(co.v*q)} (${co.t})`:''].filter(Boolean).join(' · '),'',()=>abreObjeto(ids[0]),ids[0])}}
  if(E.length){cab('Equipo que te piden');for(const[m,o]of E)fila('e'+m.id+o.d[1],nom(m.n),nom(o.d),'',()=>abreMision(m.id))}
  if(!K.size&&!O.size&&!E.length)c.append(parrafo(ms.length?'Tus misiones de aquí no te piden llevar nada especial.':'No llevas misiones marcadas para este mapa.'));
  const J=(datos()?.jefe||[]).filter(j=>!esIA(j)&&!esUN(j)).sort((a,b)=>b.pr-a.pr);if(J.length){cab('Quién puede salir');c.append(lista2(J.slice(0,5).map(j=>[nomJ(j.n),Math.round(j.pr*100)+' %'])))}
  if(r.pu){const b=boton(`Tus llaves abren ${r.pu} ${r.pu===1?'puerta':'puertas'} aquí`,()=>hoja('llaves'));b.style.marginTop='12px';c.append(b)}}
