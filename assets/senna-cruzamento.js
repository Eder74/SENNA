/* S.E.N.N.A. · cruzamento automático da Solicitação de Ajustes
   Lê as bases que já estão nos módulos NFs Pendentes e Estoque; ninguém precisa carregar arquivo de novo na Solicitação.
   SENNA_CRUZ.ler(filial|null): filial = só aquela loja; null = todas (Piloto e Moderador).
   Lojas: as NFs vêm da fatia da própria filial (lojas/F<filial>/m/nfs) e o estoque, do módulo Estoque, que a loja já consulta.
   NF pendente segue o módulo NFs Pendentes: carga de pendentes mais recente, só NF com ETR, sem as NRs incluídas à mão
   e sem as NFs que uma carga de NFs gerais mais nova já mostra com entrada. */
(function(){
  'use strict';
  const LOJAS=[1,8,9,11,12,15,16,17,19,21,22,23,24,25,26,27,28,29,31,32];
  const norm=t=>String(t??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
  async function ungz(z){const b=Uint8Array.from(atob(z),c=>c.charCodeAt(0));return JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text());}
  async function pacote(fs,DB,base,n){const ps=await Promise.all(Array.from({length:n||0},(_,i)=>fs.getDoc(fs.doc(DB,base+'/partes/p'+i))));
    if(!ps.length||ps.some(p=>!p.exists()))throw new Error('carga incompleta');return ungz(ps.map(p=>p.data().z).join(''));}
  const chNF=r=>norm(r.nf)+'|'+norm(r.o)+'|'+norm(r.d);
  const GUARDA=new Map();   /* cargas já lidas nesta página */
  async function lerNfs(fs,DB,fil){
    const P=SENNA.perfil(),raiz=(P.papel==='loja'||(P.papel==='fiscal'&&SENNA.filial()))?'lojas/F'+fil+'/m/nfs/':'modulos/nfs/';
    const [qc,qn]=await Promise.all([fs.getDocs(fs.collection(DB,raiz+'cargas')),fs.getDocs(fs.collection(DB,raiz+'nrs'))]);
    const metas=qc.docs.map(d=>Object.assign({key:d.id},d.data())).sort((a,b)=>(a.quando||0)-(b.quando||0));
    const corpo=async m=>{const k=raiz+m.key;if(!GUARDA.has(k))GUARDA.set(k,await pacote(fs,DB,raiz+'cargas/'+m.key,m.partes));return GUARDA.get(k);};
    const c=metas.filter(m=>m.tipo==='pend').pop()||metas.filter(m=>m.tipo!=='pend'&&m.nPend!=null).pop();
    if(!c)return {vazio:true};
    const pend=(await corpo(c)).pend||[],entrou=new Set();
    for(const m of metas)if(m.tipo!=='pend'&&(m.quando||0)>(c.quando||0))for(const r of (await corpo(m)).rows||[])if(norm(r.sit)==='aberta')entrou.add(chNF(r));
    const itens=[];let semEtr=0,comEntrada=0;
    for(const p of pend){if(p.etr==null){semEtr++;continue;}if(entrou.has(chNF(p))){comEntrada++;continue;}
      itens.push([p.it,p.nf,p.o,p.d,p.em==null?null:new Date(p.em).toISOString().slice(0,16),p.q,p.v,p.ch]);}
    /* "quando" é gravado no horário local como se fosse UTC: volta para o instante real */
    return {quando:(c.quando||0)+new Date().getTimezoneOffset()*6e4,nome:c.nome||'',itens,semEtr,comEntrada,nrs:qn.docs.map(d=>d.data())};}
  async function lerEstFilial(fs,DB,f){
    let m=null;const a=await fs.getDoc(fs.doc(DB,'modulos/estoque/atual/f'+f));
    if(a.exists()&&a.data().dia){const s=await fs.getDoc(fs.doc(DB,'modulos/estoque/posicoes/'+a.data().dia+'_f'+f));if(s.exists())m=Object.assign({key:s.id},s.data());}
    if(!m){const q=await fs.getDocs(fs.query(fs.collection(DB,'modulos/estoque/posicoes'),fs.where('filial','==',f)));
      m=q.docs.map(d=>Object.assign({key:d.id},d.data())).sort((x,y)=>String(x.dia).localeCompare(String(y.dia))).pop()||null;}
    if(!m)return null;
    const k='est/'+m.key+'|'+(m.gravadoEm||'');if(!GUARDA.has(k))GUARDA.set(k,await pacote(fs,DB,'modulos/estoque/posicoes/'+m.key,m.partes||1));
    /* itens do módulo Estoque já vêm sem o vendável (WN); WI é insumo da loja e não explica diferença */
    return {f,dia:m.dia,nome:m.arquivo||'',itens:(GUARDA.get(k).itens||[]).filter(r=>r[1]!=='WI'&&r[2]>0).map(r=>[r[0],f,r[1],r[2],r[4]])};}
  async function lerEst(fs,DB,fil){const L=await Promise.all((fil?[fil]:LOJAS).map(f=>lerEstFilial(fs,DB,f))),ok=L.filter(Boolean);
    return ok.length?{lojas:ok}:{vazio:true};}
  async function ler(fil){await SENNA.pronto;const fs=SENNA.fs(),DB=SENNA.base();
    const guarda=p=>p.catch(e=>({erro:(e&&e.code)||(e&&e.message)||'erro'}));
    const [nfs,est]=await Promise.all([guarda(lerNfs(fs,DB,fil)),guarda(lerEst(fs,DB,fil))]);return {nfs,est,em:Date.now(),fil:fil||null};}
  /* avisa quando entra carga nova nos dois módulos (tela da Prevenção) */
  function ouvir(fn){const fs=SENNA.fs(),DB=SENNA.base();let t=0;['modulos/nfs/cargas','modulos/estoque/atual'].forEach(p=>{let um=true;
    fs.onSnapshot(fs.collection(DB,p),()=>{if(um){um=false;return;}clearTimeout(t);t=setTimeout(fn,3000);},()=>{});});}
  window.SENNA_CRUZ={ler,ouvir};
})();
