// ---- Consultar: armaduras, medicina, jefes y buscador ----
const td=(t,k)=>{const c=document.createElement('td');if(t instanceof Node)c.append(t);else c.textContent=t;if(k)c.className=k;return c},chapa=(t,k)=>{const s=document.createElement('span');s.className='u-chapa '+k;s.textContent=t;return s};
const pcs=v=>v?`${v>0?'+':''}${(v*100).toLocaleString('es-ES',{maximumFractionDigits:1})} %`:'0 %',kgs=v=>v.toLocaleString('es-ES',{maximumFractionDigits:2})+' kg',mmss=s=>s<60?`${s} s`:s%60?`${Math.floor(s/60)} min ${s%60} s`:`${s/60} min`;
const leeE=a=>({n:[a[0],a[1]],id:a[2],t:a[3],cl:a[4],bl:a[5],dur:a[6],zo:a[7],vel:a[8],giro:a[9],er:a[10],kg:a[11],cap:a[12],ven:a[13],pl:a[14],w:a[16],h:a[17]});
const ZONA_E={p:'pecho y espalda',l:'laterales',c:'cuello',i:'ingle',b:'hombros',t:'coronilla',n:'nuca',o:'orejas',j:'ojos',m:'mandíbula'};
const TIPO_E={c:'Chalecos',h:'Cascos',v:'Viseras y máscaras',p:'Placas',m:'Mochilas',r:'Portacargadores'};
let eqT='c',eqO=null,eqAb=null,medT='kit',medAb=null;
const claveE=e=>[e.t,e.t==='p'?e.n[1]:e.n[1].replace(/\s*\((?![^)]*Edition)[^)]*\)\s*$/,''),e.cl,e.dur,e.cap].join('|'),veP=e=>precioB(e)?.v??Infinity;
let eqG=null;function grupos(){ // junta los colores de una misma pieza y se queda con el más barato
  if(eqG?.D===D)return eqG;const m=new Map();for(const a of D.eq){const e=leeE(a),k=claveE(e);m.has(k)?m.get(k).push(e):m.set(k,[e])}
  eqG=[...m.values()].map(l=>{l.sort((a,b)=>veP(a)-veP(b));return{...l[0],col:l,nn:l.length>1?l[0].n.map(x=>x.replace(/\s*\([^)]*\)\s*$/,'')):l[0].n}});eqG.D=D;return eqG}
const largoB=b=>nomB(b)===nom(b.n)?nom(b.n):`${calN(b.cal)} ${nomB(b)}`;
const balaE=()=>{const id=$('ebala').value,a=D.am.find(a=>a[2]===id);return a&&leeB(a)},cambiaDe=e=>[e.vel,e.giro,e.er];
const COLS_E={
  n:['Nombre',e=>nom(e.nn),e=>nom(e.nn),1],cl:['Clase',e=>-e.cl,e=>e.cl||'–'],bl:['Tela',e=>-e.bl,e=>e.bl||'no tiene'],dur:['Durabilidad',e=>-e.dur,e=>e.dur],zo:['Protege',e=>-e.zo.length,e=>[...e.zo].map(z=>ZONA_E[z]).join(', ')||'–',1],
  pasa:['Te atraviesa',e=>atraviesa(balaE()?.pen||0,e.cl),e=>{const p=atraviesa(balaE()?.pen||0,e.cl);return chapa(p>=75?`Sí, ${Math.round(p)} %`:p>=10?`A veces, ${Math.round(p)} %`:p>=1?`Casi no, ${Math.round(p)} %`:'No',['u-c0v','u-c1v','u-c2v'][p>=75?2:p>=10?1:0])},1],
  cap:['Huecos',e=>-e.cap,e=>e.cap||'–'],oc:['Ocupa',e=>e.w*e.h,e=>`${e.w}×${e.h}`],ga:['Ganas',e=>e.w*e.h-e.cap,e=>{const g=e.cap-e.w*e.h;return(g>0?'+':'')+g}],vel:['Velocidad',e=>-e.vel,e=>pcs(e.vel)],kg:['Peso',e=>e.kg,e=>kgs(e.kg)],
  px:['Precio',e=>veP(e),e=>{const q=precioB(e),s=document.createElement('span');if(!q)return'no se vende';s.textContent=dinero(q.v);const b=document.createElement('small');b.textContent=q.t.replace(/ (\d)$/,', nivel $1');s.append(document.createElement('br'),b);return s}]};
const VER_E={c:['n','cl','bl','pasa','dur','zo','cap','vel','kg','px'],h:['n','cl','pasa','dur','zo','vel','kg','px'],v:['n','cl','pasa','dur','zo','kg','px'],p:['n','cl','pasa','dur','vel','kg','px'],m:['n','cap','oc','ga','vel','kg','px'],r:['n','cap','oc','ga','vel','kg','px']};
function tablaW(cols,filas,ord,alOrdenar,abierta,detalle_){ // tabla ancha que se ordena por columna y se abre por fila
  const t=document.createElement('table'),h=document.createElement('thead'),r=document.createElement('tr'),b=document.createElement('tbody');t.className='u-tabla';
  for(const[k,n,izq]of cols){const c=document.createElement('th');c.scope='col';if(izq)c.className='u-izq';if(alOrdenar){const x=boton(n,()=>alOrdenar(k));c.append(x);c.setAttribute('aria-sort',ord.k===k?(ord.r?'descending':'ascending'):'none');if(ord.k===k)x.append(ord.r?' ▴':' ▾')}else c.textContent=n;r.append(c)}h.append(r);
  for(const f of filas){const q=document.createElement('tr'),x=document.createElement('th'),n=boton(f.n,()=>f.abre(),'u-fnom');x.scope='row';n.setAttribute('aria-expanded',abierta===f.id);if(f.sub){const s=document.createElement('small');s.textContent=f.sub;n.append(s)}x.append(n);q.append(x,...f.c.map(([v,k])=>td(v,k)));q.onclick=e=>{if(!e.target.closest('button,a'))f.abre()};b.append(q);
    if(abierta===f.id){q.className='u-abt';const d=document.createElement('tr'),z=document.createElement('td');z.colSpan=cols.length;z.className='u-tdet';z.append(...detalle_(f));d.append(z);b.append(d)}}
  t.append(h,b);return t}
const chipsW=(donde,op,v,fn)=>donde.replaceChildren(...Object.entries(op).map(([k,n])=>{const b=boton(n,()=>fn(k));b.setAttribute('aria-pressed',k===v);return b}));
function ventaW(e){const o=[];for(const[t,n,p,q]of[...e.ven].sort((a,b)=>a[2]-b[2])){const m=q&&D.lista.find(m=>m.id===q);o.push([`${TENDERO[t]||'Vendedor'}, nivel ${n}${q?m?`, tras "${nom(m.n)}"`:', tras una misión':''}`,rub(p)])}const p=pxDe(e.id);if(p&&!p.no&&(p.med||p.bar))o.push(['Flea Market',rub(p.med||p.bar)]);if(p?.paga)o.push([`Si lo vendes a ${TENDERO[p.ten]||'un vendedor'}`,rub(p.paga)]);return o}
const bloqueW=(t,...n)=>{const d=document.createElement('div'),h=document.createElement('h3');h.textContent=t;d.append(h,...n);return d};
function detE(e){
  const L=[];if(e.t==='c')L.push(['Tela de dentro',e.bl?`clase ${e.bl}`:'no tiene'],['Placas de serie',e.pl?.length?e.pl.map(p=>`${nom(p)}, clase ${p[2]}`).join('; '):'no lleva']);if(e.zo)L.push(['Protege',[...e.zo].map(z=>ZONA_E[z]).join(', ')]);
  L.push(['Velocidad',pcs(e.vel),e.vel<0?'u-no':''],['Giro',pcs(e.giro),e.giro<0?'u-no':''],['Ergonomía',pcs(e.er),e.er<0?'u-no':''],['Ocupa',`${e.w}×${e.h}`]);const c=[bloqueW('Datos',lista2(L))];
  const v=ventaW(e);c.push(bloqueW('Precio',v.length?lista2(v):parrafo('No se vende por dinero.')));
  if(e.cl){const w=document.createElement('div');w.className='u-clases';const P=D.am.map(leeB).filter(b=>esBala(b)).map(b=>[b,atraviesa(b.pen,e.cl)]).filter(a=>a[1]>=75).sort((a,b)=>a[0].pen-b[0].pen).slice(0,6);c.push(bloqueW('La atraviesan casi siempre',parrafo(`Balas con penetración ${penPara(e.cl)} o más.${P.length?' Las más justas:':''}`),lista2(P.map(([b])=>[largoB(b),'pen. '+b.pen]))))}
  if(e.col.length>1)c.push(bloqueW('Versiones',lista2(e.col.map(x=>[nom(x.n),veP(x)<1e12?dinero(veP(x)):'no se vende']))));
  const p=pxDe(e.id);if(p?.i!=null&&sitiosDe(p.i).length)c.push(boton('Ver dónde sale',()=>{$('objeto').value=nom(p.n);hoja('mapa');enfocar(p.i)}));const g=document.createElement('div');g.className='u-dgrid';g.append(...c);return[g]}
function pintaEq(){
  const c=$('elista');chipsW($('etipos'),TIPO_E,eqT,k=>{eqT=k;eqO=eqAb=null;pintaEq()});if(!D){c.replaceChildren(parrafo('Espera a que se descarguen los datos.'));return}
  const s=$('ebala');if(s.D!==D){const v=s.value||carga('abala',null);s.replaceChildren();const m=new Map();for(const b of D.am.map(leeB).filter(b=>b.tipo==='bullet'&&b.cal!=='Caliber26x75'))m.has(b.cal)?m.get(b.cal).push(b):m.set(b.cal,[b]);for(const[k,l]of[...m].sort((a,b)=>calN(a[0]).localeCompare(calN(b[0]),'es',{numeric:true}))){const g=document.createElement('optgroup');g.label=calN(k);l.sort((a,b)=>b.pen-a.pen).forEach(b=>g.append(new Option(`${largoB(b)} (${b.pen})`,b.id)));s.append(g)}s.value=v&&[...s.options].some(o=>o.value===v)?v:[...s.options].find(o=>/M855A1/.test(o.text))?.value||s.options[0]?.value||'';s.D=D}
  $('ebalac').hidden='mr'.includes(eqT);const ks=VER_E[eqT],o=eqO||={k:'mr'.includes(eqT)?'cap':'cl',r:false},w=limpio($('ebusca').value).split(/\s+/).filter(Boolean);
  const K=COLS_E[o.k][1],l=grupos().filter(e=>e.t===eqT&&e.col.some(x=>{const t=limpio(x.n.join(' '));return w.every(q=>t.includes(q))})).sort((a,b)=>{const x=K(a),y=K(b),z=x===Infinity||y===Infinity?(x===y?0:x===Infinity?1:-1):(typeof x==='string'?x.localeCompare(y,'es'):x-y)*(o.r?-1:1);return z||b.cl-a.cl||veP(a)-veP(b)||0});
  $('enota').textContent=!l.length?'No encuentro ninguna con ese nombre.':{c:'La clase cuenta las placas de serie, que se pueden cambiar. La tela es lo que protege donde no llega la placa.',h:'Orientativo: con el casco nuevo y al primer tiro.',v:'Se ponen en la cara o en el casco.',p:'Van dentro de los chalecos. Mira en el juego si caben en el tuyo.',m:'"Ganas" son los huecos que da menos los que ocupa.',r:'Solo los que no llevan armadura. Los demás están en Chalecos.'}[eqT];
  c.replaceChildren(...(l.length?[tablaW(ks.map(k=>[k,COLS_E[k][0],COLS_E[k][3]]),l.map(e=>({id:e.id,e,n:nom(e.nn),sub:e.col.length>1?`${e.col.length} versiones`:'',abre:()=>{eqAb=eqAb===e.id?null:e.id;pintaEq()},c:ks.slice(1).map(k=>[COLS_E[k][2](e),COLS_E[k][3]?'u-izq':''])})),o,k=>{eqO=o.k===k?{k,r:!o.r}:{k,r:false};pintaEq()},eqAb,f=>detE(f.e))]:[]))}
$('ebusca').oninput=pintaEq;$('ebala').onchange=e=>{guarda('abala',e.target.value);pintaEq()};

// Medicina
const TIPO_M={kit:'Botiquines',cura:'Vendas y cirugía',dolor:'Analgésicos',iny:'Inyectores',com:'Comida y bebida'},CURA_M={LightBleeding:'sangrado leve',HeavyBleeding:'sangrado grave',Fracture:'fractura',LostLimb:'miembro destruido',Pain:'dolor',Contusion:'contusión',Intoxication:'intoxicación'};
const HABIL={Endurance:'Resistencia',Strength:'Fuerza',Vitality:'Vitalidad',Health:'Salud',StressResistance:'Resistencia al estrés',Metabolism:'Metabolismo',Immunity:'Inmunidad',Perception:'Percepción',Intellect:'Intelecto',Attention:'Atención',Charisma:'Carisma',Memory:'Memoria',MagDrills:'Manejo de cargadores'};
const EFEC={EnergyRate:'energía',HydrationRate:'hidratación',HealthRate:'vida',StaminaRate:'recuperación de aguante',MaxStamina:'aguante máximo',WeightLimit:'peso que puedes llevar',DamageModifier:'daño que recibes',BodyTemperature:'temperatura',HandsTremor:'temblor de manos',QuantumTunnelling:'visión de túnel',Removeallbloodlosses:'corta los sangrados',Antidote:'antídoto',Pain:'dolor'};
function efecto([t,sk,v,pc,du,de]){ // [texto, 1 bueno / -1 malo / 0 ni una cosa ni otra]
  const sg=(v>0?'+':'')+(pc||t==='WeightLimit'?`${Math.round(v*100)} %`:v.toLocaleString('es-ES',{maximumFractionDigits:2})),solo=['HandsTremor','QuantumTunnelling','Removeallbloodlosses','Antidote','Pain'].includes(t),n=t==='Skill'?HABIL[sk]||sk:EFEC[t]||t;
  const k=['HandsTremor','QuantumTunnelling','Pain'].includes(t)?-1:['Removeallbloodlosses','Antidote'].includes(t)?1:t==='BodyTemperature'?0:t==='DamageModifier'?(v>0?-1:1):v>0?1:-1;
  return[(solo?n:`${n} ${sg}${/Rate$/.test(t)?'/s':''}`)+(du?`, ${mmss(du)}`:'')+(de>5?` (a los ${mmss(de)})`:''),k]}
const listaEf=(e,k)=>{const l=e.ef.map(efecto).filter(x=>k>0?x[1]>=0:x[1]<0).map(x=>x[0]);if(k>0&&e.cu.length)l.unshift('quita '+e.cu.map(c=>CURA_M[c]||c).join(' y '));const d=document.createElement('div');d.className='u-efec';for(const x of l){const s=document.createElement('div');s.textContent=x[0].toUpperCase()+x.slice(1);d.append(s)}if(!l.length)d.textContent='–';return d};
const curaT=e=>e.cu.map(c=>(CURA_M[c]||c)+(c==='LightBleeding'&&e.cl?` (gasta ${e.cl})`:c==='HeavyBleeding'&&e.cg?` (gasta ${e.cg})`:'')).join(', ')||'solo vida';
const COLS_M={kit:[['Cura en total',e=>e.hp,e=>-e.hp],['Por uso',e=>e.mx||'–',e=>-e.mx],['Quita',curaT,null,1],['Tarda',e=>e.ti+' s',e=>e.ti]],cura:[['Quita',curaT,null,1],['Usos',e=>e.us||1,e=>-e.us],['Tarda',e=>e.ti+' s',e=>e.ti]],dolor:[['Sin dolor',e=>mmss(e.du),e=>-e.du],['Usos',e=>e.us||1,e=>-e.us],['Energía',e=>e.en,e=>-e.en],['Hidratación',e=>e.hi,e=>-e.hi],['Tarda',e=>e.ti+' s',e=>e.ti]],iny:[['Lo bueno',e=>listaEf(e,1),null,1],['Lo malo',e=>listaEf(e,-1),null,1]],com:[['Energía',e=>e.en,e=>-e.en],['Hidratación',e=>e.hi,e=>-e.hi],['Efectos',e=>e.ef.length?listaEf(e,1):'–',null,1],['Ocupa',e=>`${e.w}×${e.h}`,e=>e.w*e.h]]};
let medO=null;function pintaMed(){
  const c=$('mlista');chipsW($('mtipos'),TIPO_M,medT,k=>{medT=k;medO=medAb=null;pintaMed()});if(!D){c.replaceChildren(parrafo('Espera a que se descarguen los datos.'));return}
  const C=[['Nombre',e=>nom(e.n),e=>nom(e.n),1],...COLS_M[medT],['Precio',COLS_E.px[2],veP]],o=medO||={k:medT==='iny'||medT==='cura'?0:1,r:false},w=limpio($('mbusca').value).split(/\s+/).filter(Boolean),K=C[o.k][2]||(()=>0);
  const l=D.md.filter(e=>e.t===medT).filter(e=>{const t=limpio(e.n.join(' ')+(medT==='iny'?' '+e.ef.map(x=>efecto(x)[0]).join(' '):''));return w.every(q=>t.includes(q))}).sort((a,b)=>{const x=K(a),y=K(b);return(typeof x==='string'?x.localeCompare(y,'es'):x===y?0:x-y)*(o.r?-1:1)||nom(a.n).localeCompare(nom(b.n),'es')});
  $('mnota').textContent=!l.length?'No encuentro nada con ese nombre.':medT==='iny'?'Busca también por efecto: "peso", "vida", "fuerza"…':'';
  c.replaceChildren(...(l.length?[tablaW(C.map((x,i)=>[i,x[0],x[3]]),l.map(e=>({id:e.id,e,n:nom(e.n),abre:()=>{medAb=medAb===e.id?null:e.id;pintaMed()},c:C.slice(1).map(x=>[x[1](e),x[3]?'u-izq':''])})),o,i=>{if(!C[i][2])return;medO=o.k===i?{k:i,r:!o.r}:{k:i,r:false};pintaMed()},medAb,f=>{const g=document.createElement('div'),v=ventaW(f.e),p=pxDe(f.id);g.className='u-dgrid';g.append(bloqueW('Precio',v.length?lista2(v):parrafo('No se vende por dinero.')));if(p?.i!=null&&sitiosDe(p.i).length)g.append(boton('Ver dónde sale',()=>{$('objeto').value=nom(p.n);hoja('mapa');enfocar(p.i)}));return[g]})]:[]))}
$('mbusca').oninput=pintaMed;

// Jefes
const dondeJ=k=>Object.entries(D.mapas).map(([m,x])=>[m,x.jefe.find(j=>j.k===k)?.pr]).filter(a=>a[1]).sort((a,b)=>b[1]-a[1]);
function pintaJefes(){
  const c=$('jlista');c.replaceChildren();if(!D){c.append(parrafo('Espera a que se descarguen los datos.'));return}const w=limpio($('jbusca').value).split(/\s+/).filter(Boolean),ks=[...new Set(Object.values(D.mapas).flatMap(m=>m.jefe.filter(j=>!esIA(j)).map(j=>j.k)))].filter(k=>D.jf[k]);
  const L=ks.map(k=>({k,f:D.jf[k],d:dondeJ(k)})).filter(x=>{const t=limpio(x.f.n.join(' ')+' '+nomJ(x.f.n)+' '+x.d.map(a=>MAPAS[a[0]].nombre).join(' '));return w.every(q=>t.includes(q))});
  const g=(t,l)=>{if(!l.length)return;const h=document.createElement('h2'),d=document.createElement('div');h.textContent=t;d.className='u-jgrid';for(const x of l){const b=document.createElement('button'),q=document.createElement('div'),n=document.createElement('b'),s=document.createElement('small');b.className='u-jcard';if(x.f.im)b.append(retrato(x.f));n.textContent=nomJ(x.f.n);s.textContent=x.d.map(([m,p])=>`${MAPAS[m].nombre} ${Math.round(p*100)} %`).join(', ');q.append(n,s,lista2(datosJefe(x.f)));b.append(q);b.onclick=()=>abreJefe(x.k);d.append(b)}c.append(h,d)};
  const aqui=x=>x.d.some(a=>a[0]===M.k);g('En '+M.nombre,L.filter(aqui));g('En otros mapas',L.filter(x=>!aqui(x)));if(!L.length)c.append(parrafo('No encuentro ese jefe.'))}
$('jbusca').oninput=pintaJefes;
const PINTA_W={armaduras:pintaEq,medicina:pintaMed,jefes:pintaJefes};
function pintaConsulta(){const h=document.querySelector('#u-ancho [data-hoja]:not([hidden])');if(!$('ancho').hidden&&h)PINTA_W[h.dataset.hoja]?.()}

// Tira de arriba: dónde estás mientras consultas
const tira=()=>{$('tirap').textContent=yo?$('donde').textContent:M?.nombre||'';$('tirad').textContent=yo&&destino?`${nom(destino.n)} a ${$('dist').textContent}, ${$('giro').textContent.replace(/^./,c=>c.toLowerCase())}`:'';$('tirat').textContent=raid?$('tiempo').textContent:''};
{const o=new MutationObserver(tira);for(const i of['donde','dist','giro','tiempo','chip'])o.observe($(i),{childList:true,characterData:true,subtree:true})}
$('volver').onclick=()=>hoja(previaH);
document.querySelectorAll('.u-lateral').forEach(b=>b.onclick=()=>{const v=!document.body.classList.contains('u-corto');document.body.classList.toggle('u-corto',v);guarda('corto',v);b.setAttribute('aria-expanded',!v)});
{const v=carga('corto',innerWidth<1300);document.body.classList.toggle('u-corto',v);document.querySelector('.u-lateral').setAttribute('aria-expanded',!v)}

// Buscador para todo
let palI=0,palL=[],ultB=carga('ultb',[]);
const SECC={raid:'Raid',mapa:'Mapa',llaves:'Llaves',misiones:'Misiones',balas:'Balas',armaduras:'Armaduras',precios:'Precios',jefes:'Jefes',medicina:'Medicina',ajustes:'Ajustes'};
function verPrecio(p){hoja('precios');$('paqui').checked=false;$('pbusca').value=nom(p.n);pintaPrecios();const t=nom(p.n),b=[...$('plista').querySelectorAll('.u-px>button')].find(b=>b.querySelector('b').firstChild.data===t);b?.click()}
function buscaTodo(q){ // grupos [título, [{t, s, a, fn, v}]]; v más bajo, mejor
  const w=limpio(q).split(/\s+/).filter(Boolean),todo_=w.join(' ');if(!w.length)return[];const nota=(...T)=>{let m=99;for(const t0 of T){if(!t0)continue;const t=limpio(t0);if(!w.every(x=>t.includes(x)))continue;m=Math.min(m,t===todo_?0:t.startsWith(todo_)?1:w.every(x=>new RegExp('(^|[^a-z0-9])'+x.replace(/[^a-z0-9]/g,'\\$&')).test(t))?2:3)}return m};
  const G=[],mete=(t,l,n=4)=>{l=l.filter(x=>x.v<99).sort((a,b)=>a.v-b.v||a.t.length-b.t.length);if(l.length)G.push([t,l.slice(0,n),l[0].v])};
  mete('Secciones',Object.entries(SECC).map(([k,n])=>({t:n,s:'',a:'Abrir',v:nota(n),fn:()=>hoja(k)})));
  mete('Mapas',Object.entries(MAPAS).map(([k,m])=>({t:m.nombre,s:'',a:'Abrir mapa',v:nota(m.nombre),fn:()=>{ponerMapa(k);buscarObjeto();hoja('raid')}})));
  mete('Salidas de '+M.nombre,SALIDAS.map(s=>({t:nom(s.n),s:FIJOS.ex[s.f][0],a:'Ir allí',v:nota(...[].concat(s.n)),fn:()=>{rutaP=[];elegir(s);hoja('raid')}})));
  if(D){const ya=new Set(),cp=(id,s)=>{ya.add(id);const p=pxDe(id);return s+(p?.v?`, ${dinero(p.v)}`:'')};
    mete('Jefes',Object.entries(D.jf).map(([k,f])=>({t:nomJ(f.n),s:[f.h&&`${Object.values(f.h).reduce((a,b)=>a+b,0)} de vida`,torso(f).q&&`armadura ${claseT(torso(f))}`,dondeJ(k).slice(0,2).map(a=>MAPAS[a[0]].nombre).join(', ')].filter(Boolean).join(' · '),a:'Ver ficha',v:nota(...f.n,nomJ(f.n)),fn:()=>abreJefe(k)})));
    mete('Armas',D.ar.map(a=>({t:nom(a),s:calN(a[3]),a:'Ver sus balas',v:Math.min(nota(a[0],a[1],a[5],a[6]),[a[5],a[6]].some(x=>pelado(x)===pelado(q))?0:99),id:a[2],fn:()=>{hoja('balas');elegirB({arma:a[2]})}})));
    mete('Balas',D.am.map(a=>({t:nom(a),s:`penetración ${a[7]}, daño ${a[6]}`,a:'Ver en la tabla',v:nota(a[0],a[1],calN(a[3])),fn:()=>{hoja('balas');elegirB({cal:a[3],id:a[2]})}})));D.am.forEach(a=>ya.add(a[2]));D.ar.forEach(a=>ya.add(a[2]));
    mete('Armaduras y mochilas',D.eq.map(leeE).map(e=>({t:nom(e.n),s:cp(e.id,e.cl?`Clase ${e.cl}`:`${e.cap} huecos`),a:'Comparar',v:nota(...e.n),fn:()=>{eqT=e.t;eqO=null;$('ebusca').value='';eqAb=grupos().find(g=>g.col.some(x=>x.id===e.id))?.id;hoja('armaduras');document.querySelector('#u-elista .u-abt')?.scrollIntoView({block:'center'})}})));
    mete('Medicina y comida',D.md.map(e=>({t:nom(e.n),s:cp(e.id,TIPO_M[e.t]),a:'Comparar',v:nota(...e.n),fn:()=>{medT=e.t;medO=null;$('mbusca').value='';medAb=e.id;hoja('medicina');document.querySelector('#u-mlista .u-abt')?.scrollIntoView({block:'center'})}})));
    mete('Llaves',D.kl.map(k=>({t:nom(k),s:estadoK(k[2]).replace(/^./,c=>c.toUpperCase()),a:'Ver qué abre',v:nota(k[0],k[1]),fn:()=>{hoja('llaves');$('kbusca').value=nom(k);abiertasK.add(k[2]);pintaLlaves();$('klista').scrollIntoView()}})));D.kl.forEach(k=>ya.add(k[2]));
    mete('Misiones',D.lista.map(m=>({t:nom(m.n),s:m.m.filter(k=>MAPAS[k]).map(k=>MAPAS[k].nombre).join(', ')+(activas.has(m.id)?' · la llevas':hechas.has(m.id)?' · hecha':''),a:'Ver misión',v:nota(...m.n),fn:()=>{hoja('misiones');$('solo').checked=false;$('buscar').value=nom(m.n);listar()}})));
    pxDe('');mete('Objetos',[...pxId.values()].filter(p=>!ya.has(p.id)).map(p=>({t:nom(p.n),s:dinero(p.v)+(p.sl>1?`, ${dinero(p.v/p.sl)} por slot`:''),a:'Ver precio',v:nota(...p.n,p.corto),fn:()=>verPrecio(p)})),6)}
  G.sort((a,b)=>a[2]-b[2]);let n=0;return G.map(([t,l])=>[t,l.slice(0,Math.max(0,Math.min(l.length,16-n))).map(x=>(n++,x))]).filter(g=>g[1].length)}
function pintaPal(){
  const c=$('pres'),q=$('pq').value,G=buscaTodo(q);palL=[];c.replaceChildren();
  for(const[t,l]of G){const d=document.createElement('div'),h=document.createElement('h3');d.setAttribute('role','group');d.setAttribute('aria-label',t);h.textContent=t;d.append(h);for(const x of l){const i=palL.length,b=document.createElement('button'),n=document.createElement('span'),m=document.createElement('b'),s=document.createElement('small'),a=document.createElement('span');b.id='u-op'+i;b.tabIndex=-1;b.setAttribute('role','option');m.textContent=x.t;s.textContent=x.s;n.append(m,s);a.className='u-pa';a.textContent=x.a;b.append(n,a);b.onclick=()=>eligePal(i);b.onpointermove=()=>{if(palI!==i){palI=i;marcaPal()}};palL.push(x);d.append(b)}c.append(d)}
  if(!q.trim()){if(ultB.length){const h=document.createElement('h3'),f=document.createElement('div');h.textContent='Lo último que buscaste';f.className='u-fila';f.append(...ultB.map(t=>boton(t,()=>{$('pq').value=t;palI=0;pintaPal();$('pq').focus()})));c.append(h,f)}else c.append(parrafo('Escribe un jefe, una bala, una llave, un objeto, una misión, una salida…'))}else if(!palL.length)c.append(parrafo(D?'No encuentro nada con ese nombre.':'Espera a que se descarguen los datos.'));marcaPal()}
function marcaPal(){palL.forEach((x,i)=>$('op'+i).setAttribute('aria-selected',i===palI));$('pq').setAttribute('aria-activedescendant',palL.length?'u-op'+palI:'');$('op'+palI)?.scrollIntoView({block:'nearest'})}
function eligePal(i){const x=palL[i];if(!x)return;ultB=[x.t,...ultB.filter(t=>t!==x.t)].slice(0,6);guarda('ultb',ultB);$('paleta').close();x.fn()}
function abrePal(){if($('visor').open)return;if($('jefe').open)$('jefe').close();if(!$('paleta').open)$('paleta').showModal();$('pq').select();palI=0;pintaPal()}
$('pq').oninput=()=>{palI=0;pintaPal()};$('pq').onkeydown=e=>{const d={ArrowDown:1,ArrowUp:-1}[e.key];if(d&&palL.length){e.preventDefault();palI=(palI+d+palL.length)%palL.length;marcaPal()}else if(e.key==='Enter'){e.preventDefault();eligePal(palI)}};
$('pseccs').append(...['balas','armaduras','precios','jefes','medicina','llaves'].map(k=>boton(SECC[k],()=>{$('paleta').close();hoja(k)})));
$('abuscar').onclick=abrePal;$('pcerrar').onclick=()=>$('paleta').close();$('paleta').onclick=e=>{if(e.target===$('paleta'))$('paleta').close()};
addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();abrePal()}else if(e.key==='Escape'&&!$('ancho').hidden&&!document.querySelector('dialog[open]')){hoja(previaH)}});
