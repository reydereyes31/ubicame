// Puente entre la página y el motor: mismas funciones que daría el navegador, pero sin pedir permisos cada vez.
window.MOTOR=(()=>{
  const F=MOTOR_.ficha,LS=localStorage,pon=Storage.prototype.setItem,quita=Storage.prototype.removeItem,mia=k=>String(k).startsWith('customs-');let s=0;
  for(const k of Object.keys(LS))if(mia(k)&&!(k in MOTOR_.datos))quita.call(LS,k);
  for(const[k,v]of Object.entries(MOTOR_.datos))try{pon.call(LS,k,v)}catch{}
  const api=(m,r,b)=>fetch('/api/'+r,{method:m,headers:{'X-Ubicame':F},body:b,keepalive:!!b&&b.length<20000}),fallo=(n,t)=>new DOMException(t||n,n);
  const manda=(k,v)=>{const x=new XMLHttpRequest();try{x.open('POST','/api/pon',false);x.setRequestHeader('X-Ubicame',F);x.send(JSON.stringify({k,v,s:Date.now()*1000+(s=(s+1)%1000)}))}catch{}}; // a la espera: así nunca se recarga con algo a medio guardar
  Storage.prototype.setItem=function(k,v){pon.call(this,k,v);if(this===LS&&mia(k))manda(String(k),String(v))};
  Storage.prototype.removeItem=function(k){quita.call(this,k);if(this===LS&&mia(k))manda(String(k),null)};
  const Q=(c,p,x='')=>`c=${c}&p=${encodeURIComponent(p)}${x}`;
  class Archivo{constructor(c,p,n){this.c=c;this.p=p;this.name=n;this.kind='file'}
    async getFile(){return{size:Infinity,name:this.name,slice:d=>({arrayBuffer:async()=>{const r=await api('GET','lee?'+Q(this.c,this.p,'&d='+d));if(!r.ok)throw fallo('NotFoundError');return r.arrayBuffer()}})}}}
  class Carpeta{constructor(c,p,n){this.c=c;this.p=p;this.name=n;this.kind='directory'}
    async lista(){const r=await api('GET','lista?'+Q(this.c,this.p));if(!r.ok)throw fallo('NotFoundError');return r.json()}
    async*keys(){for(const[n]of await this.lista())yield n}
    async*entries(){for(const[n,d]of await this.lista()){const p=this.p?this.p+'/'+n:n;yield[n,d?new Carpeta(this.c,p,n):new Archivo(this.c,p,n)]}}
    async removeEntry(n){const r=await api('POST','borra?'+Q(this.c,n));if(r.status===403)throw fallo('NotAllowedError');if(!r.ok)throw fallo('InvalidStateError')}
    async queryPermission(){return'granted'}async requestPermission(){return'granted'}}
  const base=p=>p.split(/[\\/]/).filter(Boolean).at(-1),C=MOTOR_.carpetas;
  window.showDirectoryPicker=async({id}={})=>{const c=id==='tarkovlogs'?'logs':'dir',r=await api('POST','elige?c='+c);if(r.status===204)throw fallo('AbortError');if(!r.ok)throw fallo('InvalidStateError','ya hay un selector abierto');C[c]=(await r.json()).ruta;return new Carpeta(c,'',base(C[c]))};
  const M={estado:MOTOR_.estado,rutas:C,nuevo:!Object.keys(MOTOR_.datos).length,
    carpeta:c=>C[c]?new Carpeta(c,'',base(C[c])):null,
    async mira(){const r=await api('GET','estado');if(r.ok)M.estado=await r.json();return M.estado},
    async busca(){const r=await api('POST','busca');if(!r.ok)throw Error('sin respuesta');return M.estado=await r.json()},
    async pagina(){const r=await api('POST','pagina');if(!r.ok)throw Error((await r.text()).trim());location.reload()}};
  return M})();
