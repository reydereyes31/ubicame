// ---- Equipo: sala con código para ver a tus compañeros en el mapa ----
const COOP_URL='wss://ubicame-mensajero.esfran877.workers.dev'; // dirección del mensajero en Cloudflare, sin la barra final: wss://…workers.dev
const LETRAS='23456789ABCDEFGHJKMNPQRSTUVWXYZ',COLOR_E=['#4fd1ff','#c79bff','#8dff6a','#ff8a5c','#ff7ad9'],urlE=()=>carga('coopurl','')||COOP_URL;
const hexE=b=>[...b].map(x=>x.toString(16).padStart(2,'0')).join(''),b64=b=>btoa(String.fromCharCode(...b)),deB64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
let salaE=carga('sala',null),nombreE=carga('apodo',''),yoE=carga('jugador',''),verE=carga('verequipo',true),wsE=null,claveE_=null,estE='',esperaE=0,relojE=null,pingE=null;const equipo=new Map(); // id -> {n,k,x,y,z,rumbo,t,off}
if(!/^[0-9a-f]{16}$/.test(yoE)){yoE=hexE(crypto.getRandomValues(new Uint8Array(8)));guarda('jugador',yoE)}
const codigoN=()=>{const v=[];while(v.length<10){const n=crypto.getRandomValues(new Uint8Array(1))[0];if(n<248)v.push(LETRAS[n%31])}return v.join('')},codigoV=c=>c.slice(0,5)+'-'+c.slice(5),codigoL=t=>t.toUpperCase().replace(/[^A-Z0-9]/g,'');
async function clavesE(c){ // del código salen el nombre secreto de la sala y la clave de cifrado; el código no se manda nunca
  const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(c),'PBKDF2',false,['deriveBits']),b=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode('ubicame-sala-1'),iterations:200000},k,512));
  return{id:hexE(b.slice(0,32)),k:await crypto.subtle.importKey('raw',b.slice(32),'AES-GCM',false,['encrypt','decrypt'])}}
async function cierraE(o,k,j){const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(j)},k,new TextEncoder().encode(JSON.stringify(o)))),b=new Uint8Array(12+c.length);b.set(iv);b.set(c,12);return b64(b)}
async function abreE(t,k,j){const b=deB64(t);return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12),additionalData:new TextEncoder().encode(j)},k,b.slice(12))))}
let turnoE=0;async function mandaE(){ // tu última posición, o que ahora no tienes
  if(wsE?.readyState!==1||!claveE_)return;const n=++turnoE,w=wsE,r=v=>Math.round(v*10)/10,o={v:1,n:nombreE,k:M.k};if(yo)Object.assign(o,{x:r(yo.x),y:r(yo.y??0),z:r(yo.z),g:Math.round(yo.rumbo),a:Date.now()-(yo.t||Date.now())});
  const d=await cierraE(o,claveE_.k,yoE);if(n===turnoE&&w===wsE&&w.readyState===1)w.send(JSON.stringify({d}))}
async function llegaE(m,w){
  if(m.hola){const v=new Set(m.hola.map(x=>x.j));for(const j of equipo.keys())if(!v.has(j))equipo.delete(j);for(const x of m.hola)await llegaE(x,w);pintaEquipo();pintar();return}
  if(typeof m.j!=='string'||m.j===yoE)return;const e=equipo.get(m.j);if(m.f){if(e){e.off=Date.now();pintaEquipo();pintar()}return}
  if(!m.d){if(e)e.off=0;else equipo.set(m.j,{n:'',t:Date.now()});pintaEquipo();return}
  let o;try{o=await abreE(m.d,claveE_.k,m.j)}catch{return}if(w!==wsE||o?.v!==1)return;const num=[o.x,o.y,o.z,o.g].every(Number.isFinite)&&Object.hasOwn(MAPAS,o.k);
  equipo.set(m.j,{n:String(o.n||'').slice(0,16),k:Object.hasOwn(MAPAS,o.k)?o.k:null,...(num?{x:o.x,y:o.y,z:o.z,rumbo:o.g}:{}),t:Date.now()-Math.max(0,+m.e||0)-Math.max(0,+o.a||0),off:0});pintaEquipo();pintar()}
function cortaE(){clearTimeout(relojE);clearInterval(pingE);const w=wsE;wsE=null;if(w){w.onclose=w.onmessage=w.onopen=null;try{w.close()}catch{}}}
async function entraE(){
  cortaE();if(!salaE||!urlE()){estE='';pintaEquipo();return}estE='conectando';pintaEquipo();const c=salaE;
  try{claveE_=await clavesE(c)}catch{estE='mal';pintaEquipo();return}if(c!==salaE)return;
  let w;try{w=new WebSocket(`${urlE()}/sala/${claveE_.id}?j=${yoE}`)}catch{return otraE()}wsE=w;let cola=Promise.resolve(),visto=Date.now();
  w.onopen=()=>{estE='dentro';esperaE=0;mandaE();pintaEquipo();clearInterval(pingE);pingE=setInterval(()=>{if(Date.now()-visto>95e3){cortaE();otraE()}else try{w.send('ping')}catch{}},4e4)};
  w.onmessage=e=>{visto=Date.now();if(e.data==='pong')return;let m;try{m=JSON.parse(e.data)}catch{return}cola=cola.then(()=>w===wsE&&llegaE(m,w)).catch(()=>{})};
  w.onclose=e=>{if(w!==wsE)return;cortaE();if(e.code===4000||e.code===4001){estE=e.code===4000?'otra':'llena';pintaEquipo()}else otraE()}}
function otraE(){estE='reconectando';esperaE=Math.min(30,Math.max(2,esperaE*2));clearTimeout(relojE);relojE=setTimeout(entraE,esperaE*1e3);pintaEquipo()}
addEventListener('online',()=>{if(estE==='reconectando'){esperaE=0;entraE()}});
function ponSala(c){salaE=c;guarda('sala',c);equipo.clear();esperaE=0;turnoE++;if(!c){cortaE();claveE_=null;estE='';pintaEquipo();pintar()}else entraE()}

const colorE=j=>COLOR_E[[...equipo.keys(),yoE].sort().filter(x=>x!==yoE).indexOf(j)%COLOR_E.length],nomP=e=>e.n||'Compañero',edadE=e=>{const s=(Date.now()-e.t)/1e3;return s<45?'ahora':s<3600?`hace ${Math.max(1,Math.round(s/60))} min`:'hace más de 1 h'};
const viejoE=e=>Date.now()-e.t>36e5||e.off&&(e.x==null||Date.now()-e.off>6e5);
function pintaAmigos(k){ // sus flechas en el mapa
  if(!verE||!salaE)return;for(const[j,e]of equipo){if(e.x==null||e.k!==M.k||viejoE(e))continue;const[u,v]=aMapa(e),c=colorE(j),s=(Date.now()-e.t)/1e3,g=el('g',{transform:`translate(${u} ${v}) rotate(${angulo(Math.sin(e.rumbo*Math.PI/180),Math.cos(e.rumbo*Math.PI/180),M.rot)}) scale(${k})`,opacity:e.off?.45:s>300?.6:1});
    el('circle',{r:20,fill:c,opacity:.2},null,g);el('path',{d:'M0-16 11 11 0 5-11 11Z',fill:c,stroke:'#0d1110','stroke-width':2.5,'stroke-linejoin':'round'},null,g);rotulo(u,v,k,nomP(e)+(s<45?'':` · ${edadE(e)}`),c,30,14)}}
function dondeE(e){if(e.x==null)return e.k?`En ${MAPAS[e.k].nombre}, sin posición todavía`:'Sin posición todavía';if(e.k!==M.k)return`En ${MAPAS[e.k].nombre}`;return donde(e)}
function filaE(j,e,breve){
  const d=document.createElement('div'),p=document.createElement('span'),t=document.createElement('div'),n=document.createElement('b'),a=document.createElement('span'),s=document.createElement('small'),aqui=e.x!=null&&e.k===M.k;d.className='u-comp'+(e.off?' u-off':'');p.className='u-punto';p.style.background=colorE(j);n.textContent=nomP(e);a.textContent=dondeE(e);const r=aqui&&yo?ruta(yo,e):null;
  s.textContent=[r?r.texto==='Has llegado'?'A tu lado':`A ${metros(r.d)} m, ${r.texto.replace(/^./,c=>c.toLowerCase())}${altura(yo,e)}`:'',e.off?'desconectado':e.x!=null?edadE(e):''].filter(Boolean).join(' · ');t.append(n,a,s);d.append(p,t);
  if(aqui)d.append(boton('Ver',()=>{$('seguir').setAttribute('aria-pressed','false');const q=tam(),[u,v]=aMapa(e);vista.w=Math.min(vista.w,400);vista.x=u-vista.w/2;vista.y=v-vista.w*q.h/q.w/2;pintar()}));else if(e.k&&e.k!==M.k&&!breve)d.append(boton('Abrir mapa',()=>{ponerMapa(e.k);buscarObjeto()}));return d}
let codVis=false;function pintaEquipo(){
  const L=[...equipo].filter(a=>!viejoE(a[1])).sort((a,b)=>nomP(a[1]).localeCompare(nomP(b[1]),'es')),on_=L.filter(a=>!a[1].off).length,b=$('neq');b.hidden=!salaE||!on_;b.textContent=on_;
  const r=$('eqraid');r.hidden=!salaE||!L.length;r.querySelector('div').replaceChildren(...L.map(([j,e])=>filaE(j,e,1)));
  const c=$('eqcaja');if(c.contains(document.activeElement)&&document.activeElement.matches('input[type=text]')&&c.dataset.s===String(!!salaE))return;c.dataset.s=!!salaE;c.replaceChildren();const h=(t,...n)=>{const s=document.createElement('section'),x=document.createElement('h2');x.textContent=t;s.append(x,...n);c.append(s);return s};
  const nom_=()=>{const l=document.createElement('label'),i=document.createElement('input');l.className='u-campo';i.type='text';i.maxLength=16;i.value=nombreE;i.id='u-apodo';i.placeholder='Cómo te verán';i.oninput=()=>{nombreE=i.value.trim();guarda('apodo',nombreE)};i.onchange=()=>mandaE();l.append('Tu nombre',i);return l};
  if(!urlE()){h('Jugar en equipo',parrafo('El mensajero que os conecta todavía no está puesto en marcha.'));return}
  if(!salaE){const falta=()=>{if(nombreE)return false;$('apodo').focus();$('eqav').textContent='Pon antes tu nombre, para que sepan quién eres.';return true},av=parrafo('');av.id='u-eqav';av.setAttribute('role','status');
    h('Jugar en equipo',parrafo('Cada uno hace sus capturas y os veis todos en el mapa. Hasta 5 jugadores.'),nom_(),av);h('Crear una sala',parrafo('Te doy un código y se lo pasas a tus compañeros.'),boton('Crear sala',()=>{if(!falta())ponSala(codigoN())},'u-main'));
    const f=document.createElement('form'),l=document.createElement('label'),i=document.createElement('input'),e=parrafo('');l.className='u-campo';i.type='text';i.id='u-cod';i.autocomplete='off';i.spellcheck=false;i.placeholder='ABCDE-23456';i.maxLength=14;l.append('Código',i);e.setAttribute('role','alert');f.append(l,Object.assign(boton('Entrar',()=>{},'u-main'),{type:'submit'}),e);f.onsubmit=ev=>{ev.preventDefault();if(falta())return;const q=codigoL(i.value);if(q.length!==10||[...q].some(x=>!LETRAS.includes(x))){e.textContent='Ese código no vale. Son 10 letras y números, sin O, I, L, 0 ni 1.';i.focus();return}ponSala(q)};h('Entrar con un código',f);return}
  const cod=document.createElement('div'),x=document.createElement('strong'),f=document.createElement('div');cod.className='u-codigo';x.textContent=codVis?codigoV(salaE):'•••••-•••••';f.className='u-fila';const co=boton('Copiar código',async()=>{let ok=true;try{await navigator.clipboard.writeText(codigoV(salaE))}catch{ok=false;codVis=true;pintaEquipo()}if(ok){co.textContent='Copiado';setTimeout(()=>{co.textContent='Copiar código'},2e3)}},'u-main');
  f.append(co,boton(codVis?'Ocultar':'Ver',()=>{codVis=!codVis;pintaEquipo()}),boton('Salir de la sala',()=>{codVis=false;ponSala(null)}));cod.append(x);const st=document.createElement('p');st.setAttribute('role','status');st.style.margin='0 0 10px';st.className={dentro:'u-si',otra:'u-no',llena:'u-no',mal:'u-no'}[estE]||'u-poca';
  st.textContent={dentro:'Conectado',conectando:'Conectando…',reconectando:'Sin conexión. Lo vuelvo a intentar solo.',otra:'Tienes la sala abierta en otra ventana.',llena:'La sala está llena.',mal:'Este navegador no deja cifrar. Abre el programa.'}[estE]||'';const s=h('Tu sala',cod,st,f);if(['otra','llena'].includes(estE))f.append(boton('Volver a entrar',()=>entraE()));s.append(parrafo('Quien tenga el código puede ver dónde estás. Se queda guardado para la próxima vez.'));s.lastChild.style.margin='12px 0 0';
  h('Compañeros',...(L.length?L.map(([j,e])=>filaE(j,e)):[parrafo(estE==='dentro'?'Todavía no hay nadie más. Si alguien ya ha entrado y no sale, comprobad que el código es el mismo.':'')]));
  const l=document.createElement('label'),i=document.createElement('input'),t=document.createElement('span');l.className='u-op';i.type='checkbox';i.id='u-verequipo';i.checked=verE;i.onchange=()=>{verE=i.checked;guarda('verequipo',verE);pintar()};t.textContent='Ver sus flechas en el mapa';l.append(i,t);h('Ajustes',nom_(),l)}
setInterval(()=>{if(equipo.size){pintaEquipo();pintar()}},15e3);
