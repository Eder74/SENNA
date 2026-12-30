/* S.E.N.N.A. · fatias por filial (camada de segurança do perfil Lojas)
   O Firebase libera ou bloqueia um documento inteiro; ele não entrega "só as linhas da filial 15" de uma carga.
   Por isso, quando o Piloto/Moderador grava uma carga, este arquivo grava também uma cópia recortada para cada filial
   em lojas/F<filial>/..., e o usuário Lojas só tem permissão de ler a cópia da própria filial (firestore.rules).

   Espelho dos caminhos:  modulos/<módulo>/<caminho>  ->  lojas/F<filial>/m/<módulo>/<caminho>
                          embutidos/<nome>             ->  lojas/F<filial>/e/<nome>
   Controle do que já foi publicado: lojas/_pub/m/<módulo> (só Piloto/Moderador lê).
   Roda no navegador de quem grava (sem servidor). Nada de senha passa por aqui. */
(function(){
  'use strict';
  const LOJAS=[[1,'Franca'],[8,'Jundiaí'],[9,'Belo Horizonte'],[11,'Limeira'],[12,'Ribeirão Preto'],[15,'Praia Grande'],[16,'Sorocaba'],[17,'Campinas'],
    [19,'Araraquara'],[21,'Jacareí'],[22,'Presidente Prudente'],[23,'Mogi das Cruzes'],[24,'Guarulhos'],[25,'Marília'],[26,'Barueri'],[27,'Embu das Artes'],
    [28,'Osasco'],[29,'Piracicaba'],[31,'Interlagos'],[32,'Outlet']];
  const FILIAIS=LOJAS.map(l=>l[0]);
  /* NAL e NFs também têm a fatia do CD (F2), lida pela Operação CD (30/12/2026) */
  const filiaisDe=mod=>['nal','nfs'].includes(mod)?[...FILIAIS,2]:FILIAIS;
  const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
  const IDX=new Map(LOJAS.map(([n,nome])=>[norm(nome),n]));
  /* mesmo de-para do NAL e das NFs (nome da unidade -> número da filial) */
  const ALIAS={ribeiraoii:12,ribeirao2:12,ribeiraopreto:12,ribeiraopretoii:12,jacarei:21,marilia:25,cajamar:2,cdcajamar:2,cd:2};
  function filialDe(nome){if(typeof nome==='number')return nome;const k=norm(String(nome||'').replace(/^\s*(loja|filial)\s+/i,''));
    if(IDX.has(k))return IDX.get(k);if(ALIAS[k]!=null)return ALIAS[k];const m=String(nome||'').match(/^\s*(?:loja|filial)?\s*0*(\d{1,3})\s*$/i);return m?+m[1]:null;}

  /* ---------- recortes (funções puras: entram dados completos, sai só o que é da filial f) ---------- */
  /* filtra colunas paralelas (formato colunar) pela máscara */
  function colunas(obj,mask,chaves){const out=Object.assign({},obj);const n=mask.length;
    for(const k of (chaves||Object.keys(obj)))if(Array.isArray(obj[k])&&obj[k].length===n)out[k]=obj[k].filter((_,i)=>mask[i]);return out;}
  const C={
    /* Ajustes: lanc.l = número da filial; vendas = [filial, ano, mês, venda líquida, venda paga] */
    ajustesPayload(p,f){const L=p.lanc,mask=L.l.map(x=>x===f);
      return Object.assign({},p,{lanc:colunas(L,mask,['d','l','i','g','q','v','m']),vendas:(p.vendas||[]).filter(r=>r[0]===f)});},
    ajustesCarga(meta,body,f){
      if(meta.tipo==='produtos')return {meta,body};   /* cadastro de produtos: igual para todas as lojas */
      const m=Object.assign({},meta,{netAntes:null,netDepois:null,substituiu:null});   /* totais da rede não vão para a loja */
      if(meta.tipo==='vendas')return {meta:m,body:{rows:(body.rows||[]).filter(r=>r[0]===f)}};
      const mask=(body.l||[]).map(x=>x===f);const b=colunas(body,mask,['d','l','ii','g','q','v','m']);m.linhas=mask.filter(Boolean).length;return {meta:m,body:b};},
    /* Rotativo: L (listas) e D (divergências) colunares com a coluna loja */
    rotativoPayload(B,f){const out=Object.assign({},B);
      for(const k of ['L','D'])if(B[k]&&Array.isArray(B[k].loja))out[k]=colunas(B[k],B[k].loja.map(x=>x===f));return out;},
    rotativoCarga(meta,body,f){const b={listas:(body.listas||[]).filter(r=>r.loja===f),divs:(body.divs||[]).filter(r=>r.loja===f)};
      return {meta:Object.assign({},meta,{nListas:b.listas.length,nDivs:b.divs.length}),body:b};},
    /* NAL: a loja vê os chamados em que é origem OU destino (abertos por ela e contra ela) */
    nalLinha:(r,f)=>filialDe(r.orig)===f||filialDe(r.dest)===f,
    nalPayload(csv,f){const rows=parseCSV(csv);const MAP={unidadedeorigem:'orig',unidadededestino:'dest'};
      for(let i=0;i<Math.min(6,rows.length);i++){const h=rows[i].map(x=>MAP[norm(x)]||null);const io=h.indexOf('orig'),id=h.indexOf('dest');
        if(io>=0&&id>=0){const keep=rows.slice(0,i+1).concat(rows.slice(i+1).filter(r=>filialDe(r[io])===f||filialDe(r[id])===f));return toCSV(keep);}}
      return toCSV(rows.slice(0,1));},
    nalRows(meta,body,f){const b=Object.assign({},body,{rows:(body.rows||[]).filter(r=>C.nalLinha(r,f))});return {meta:Object.assign({},meta,{n:b.rows.length}),body:b};},
    /* NFs Pendentes: origem (o) ou destino (d) da NF */
    nfsLinha:(r,f)=>filialDe(r.o)===f||filialDe(r.d)===f,
    nfsPayload(p,f){const c=p.cols,D=p.dic||{};const nome=(k,i)=>c[k]&&c[k][i]!=null?(D[k]?D[k][c[k][i]]:c[k][i]):null;
      const mask=[];for(let i=0;i<p.n;i++)mask.push(filialDe(nome('o',i))===f||filialDe(nome('d',i))===f);
      return Object.assign({},p,{cols:colunas(c,mask),n:mask.filter(Boolean).length});},
    nfsCarga(meta,body,f){const so=l=>Array.isArray(l)?l.filter(r=>C.nfsLinha(r,f)):null;
      /* pend = itens sem entrada; sn = NFs sem NR (visão Entrada em até 3 dias): também só da filial */
      const b=Object.assign({},body,{rows:so(body.rows)||[],pend:so(body.pend),sn:so(body.sn)});return {meta:Object.assign({},meta,{nRows:b.rows.length,nPend:b.pend?b.pend.length:null}),body:b};},
    /* I.O.: resumo do rotativo por loja/mês e calendário por filial */
    ioAcur(d,f){return Object.assign({},d,{L:(d.L||[]).filter(x=>+x.l===f)});},
    ioCal(d,f){return Object.assign({},d,{itens:(d.itens||[]).filter(x=>+x.filial===f)});}
  };
  function parseCSV(txt){if(txt.charCodeAt(0)===0xFEFF)txt=txt.slice(1);
    const l1=txt.slice(0,txt.indexOf('\n')>0?txt.indexOf('\n'):txt.length);const d=(l1.split(';').length>l1.split(',').length)?';':',';
    const rows=[];let row=[],fd='',q=false;
    for(let i=0;i<txt.length;i++){const c=txt[i];
      if(q){if(c==='"'){if(txt[i+1]==='"'){fd+='"';i++;}else q=false;}else fd+=c;}
      else if(c==='"')q=true;else if(c===d){row.push(fd);fd='';}else if(c==='\n'){row.push(fd);rows.push(row);row=[];fd='';}else if(c!=='\r')fd+=c;}
    if(fd!==''||row.length){row.push(fd);rows.push(row);}return rows;}
  /* sempre com ";" e aspas, para o leitor do NAL detectar o separador sem ambiguidade */
  const toCSV=rows=>rows.map((r,i)=>(i===0&&r.length<2?r.concat(['']):r).map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(';')).join('\n');

  /* ---------- o que cada módulo publica ----------
     emb: bases embutidas (embutidos/<nome>); pac: coleções "meta + partes" (cargas); doc: documentos simples;
     cop: coleções copiadas inteiras quando a meta é da filial (I.O.: cada inventário já é de uma loja só). */
  const SPEC={
    ajustes:{emb:[['ajustes-payload','json',C.ajustesPayload]],pac:[['cargas',C.ajustesCarga]]},
    rotativo:{emb:[['rotativo-payload','json',C.rotativoPayload]],pac:[['cargas',C.rotativoCarga]]},
    nal:{emb:[['nal-payload','txt',C.nalPayload]],pac:[['cargas',C.nalRows]],unico:[['form/litigios',C.nalRows]]},
    nfs:{emb:[['nfs-payload','json',C.nfsPayload]],pac:[['cargas',C.nfsCarga]],doc:[['nrs',(d,f)=>C.nfsLinha(d,f)?d:null]]},
    io:{cop:[['inventarios',(m,f)=>+m.num===f]],um:[['acuracidades/rotativo',C.ioAcur],['calendario/geral',C.ioCal]]}
  };
  /* coleções e bases que o usuário Lojas passa a ler da fatia (usado pelo senna-runtime.js) */
  const LEITURA={ajustes:{c:['cargas'],e:['ajustes-payload']},rotativo:{c:['cargas'],e:['rotativo-payload']},
    nal:{c:['cargas','form'],e:['nal-payload']},nfs:{c:['cargas','nrs'],e:['nfs-payload']},io:{c:['inventarios','acuracidades','calendario'],e:[]}};

  /* ---------- gzip/base64 iguais aos dos módulos ---------- */
  async function gunzipTxt(b64){const bin=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));
    return await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).text();}
  async function gzipTxt(txt){const buf=new Uint8Array(await new Response(new Blob([txt]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
    let s='';for(let i=0;i<buf.length;i+=0x8000)s+=String.fromCharCode.apply(null,buf.subarray(i,i+0x8000));return btoa(s);}
  const TAM=200000;
  const partir=z=>{const n=Math.max(1,Math.ceil(z.length/TAM));const out=[];for(let i=0;i<n;i++)out.push(z.slice(i*TAM,(i+1)*TAM));return out;};

  /* ---------- publicação ---------- */
  async function publicar(fs,DB,mods,opt){opt=opt||{};const log=opt.log||(()=>{});const uid=opt.uid||null;
    const lista=(mods&&mods.length?mods:Object.keys(SPEC)).filter(m=>SPEC[m]);const res={};
    for(const mod of lista){const S=SPEC[mod],FILS=filiaisDe(mod);const t0=Date.now();
      const manRef=fs.doc(DB,'lojas/_pub/m/'+mod);let man={src:{}};
      try{const s=await fs.getDoc(manRef);if(s.exists())man=Object.assign({src:{}},s.data());}catch(e){}
      /* filial nova na lista (ex.: o CD): regrava tudo uma vez, sem precisar marcar "regravar tudo" */
      if(opt.forcar||FILS.some(f=>!(man.filiais||[]).includes(f)))Object.keys(man.src).forEach(k=>man.src[k].fp='');
      /* gravação em lotes (no máximo ~4 MB e 400 operações por lote) */
      let lote=fs.writeBatch(DB),ops=0,tam=0,nEsc=0;
      const fecha=async()=>{if(ops){await lote.commit();nEsc+=ops;}lote=fs.writeBatch(DB);ops=0;tam=0;};
      const put=async(p,d)=>{const s=JSON.stringify(d).length;if(ops>=400||tam+s>4e6)await fecha();lote.set(fs.doc(DB,p),d);ops++;tam+=s;};
      const del=async p=>{if(ops>=400)await fecha();lote.delete(fs.doc(DB,p));ops++;};
      const raiz=f=>`lojas/F${f}/m/${mod}/`;
      const vistos=new Set();let mud=0;
      /* grava "meta + partes" de uma fatia e apaga partes que sobraram de uma versão maior */
      const gravaPac=async(base,meta,z,ant)=>{const ps=partir(z);for(let i=0;i<ps.length;i++)await put(`${base}/partes/p${i}`,{z:ps[i]});
        for(let i=ps.length;i<(ant||0);i++)await del(`${base}/partes/p${i}`);await put(base,Object.assign({},meta,{partes:ps.length}));return ps.length;};
      const lerPac=async(base,n)=>{let z='';for(let i=0;i<(n||1);i++){const s=await fs.getDoc(fs.doc(DB,`${base}/partes/p${i}`));z+=s.exists()?(s.data().z||''):'';}return z;};
      const fonte=async(chave,fp,fn)=>{vistos.add(chave);const r=man.src[chave];if(r&&r.fp===fp)return;const pn=await fn(r&&r.pn||{});man.src[chave]={fp,pn:pn||{}};mud++;};

      for(const [nome,fmt,corta] of (S.emb||[])){const m=await fs.getDoc(fs.doc(DB,'embutidos/'+nome));if(!m.exists())continue;const md=m.data();
        await fonte('e:'+nome,String(md.atualizadoEm||md.importadoEm||'')+'|'+md.partes,async ant=>{const z=await lerPac('embutidos/'+nome,md.partes);
          const dado=fmt==='json'?JSON.parse(await gunzipTxt(z)):await gunzipTxt(z);const pn={};
          for(const f of FILS){const fat=corta(dado,f);const zf=await gzipTxt(fmt==='json'?JSON.stringify(fat):fat);
            pn[f]=await gravaPac(`lojas/F${f}/e/${nome}`,{fatia:f,origem:nome,publicadoEm:new Date().toISOString()},zf,ant[f]);}return pn;});}
      for(const [col,corta] of (S.pac||[])){const q=await fs.getDocs(fs.collection(DB,`modulos/${mod}/${col}`));
        for(const d of q.docs){const meta=d.data();const k=col+'/'+d.id;
          await fonte('p:'+k,String(meta.criadoEm||meta.quando||'')+'|'+meta.partes,async ant=>{const body=JSON.parse(await gunzipTxt(await lerPac(`modulos/${mod}/${k}`,meta.partes)));const pn={};
            for(const f of FILS){const r=corta(meta,body,f);pn[f]=await gravaPac(raiz(f)+k,r.meta,await gzipTxt(JSON.stringify(r.body)),ant[f]);}return pn;});}}
      for(const [k,corta] of (S.unico||[])){const s=await fs.getDoc(fs.doc(DB,`modulos/${mod}/${k}`));if(!s.exists())continue;const meta=s.data();
        await fonte('p:'+k,String(meta.quando||'')+'|'+meta.n+'|'+meta.partes,async ant=>{const body=JSON.parse(await gunzipTxt(await lerPac(`modulos/${mod}/${k}`,meta.partes)));const pn={};
          for(const f of FILS){const r=corta(meta,body,f);pn[f]=await gravaPac(raiz(f)+k,r.meta,await gzipTxt(JSON.stringify(r.body)),ant[f]);}return pn;});}
      for(const [col,corta] of (S.doc||[])){const q=await fs.getDocs(fs.collection(DB,`modulos/${mod}/${col}`));
        for(const d of q.docs){const dado=d.data();const k=col+'/'+d.id;
          await fonte('d:'+k,JSON.stringify(dado).length+'|'+(dado.criadoEm||''),async()=>{const pn={};
            for(const f of FILS){const r=corta(dado,f);if(r){await put(raiz(f)+k,r);pn[f]=1;}else await del(raiz(f)+k);}return pn;});}}
      for(const [k,corta] of (S.um||[])){const s=await fs.getDoc(fs.doc(DB,`modulos/${mod}/${k}`));if(!s.exists())continue;const dado=s.data();
        await fonte('d:'+k,JSON.stringify(dado).length+'|'+(dado.em||''),async()=>{const pn={};for(const f of FILS){await put(raiz(f)+k,corta(dado,f));pn[f]=1;}return pn;});}
      for(const [col,eDaFilial] of (S.cop||[])){const q=await fs.getDocs(fs.collection(DB,`modulos/${mod}/${col}`));
        for(const d of q.docs){const meta=d.data();const k=col+'/'+d.id;
          await fonte('c:'+k,String(meta.atualizadoEm||'')+'|'+meta.partes,async ant=>{const pn={};const z=await lerPac(`modulos/${mod}/${k}`,meta.partes);
            for(const f of FILS){if(eDaFilial(meta,f)){pn[f]=await gravaPac(raiz(f)+k,meta,z,ant[f]);}
              else if(ant[f]){await del(raiz(f)+k);for(let i=0;i<ant[f];i++)await del(`${raiz(f)}${k}/partes/p${i}`);}}return pn;});}}
      /* fonte que sumiu (carga excluída, inventário apagado): apaga a fatia de todas as filiais */
      for(const chave of Object.keys(man.src)){if(vistos.has(chave))continue;const [tp,...r]=chave.split(':');const k=r.join(':');const pn=man.src[chave].pn||{};
        for(const f of Object.keys(pn)){const base=tp==='e'?`lojas/F${f}/e/${k}`:raiz(f)+k;await del(base);if(tp!=='d')for(let i=0;i<(pn[f]||0);i++)await del(`${base}/partes/p${i}`);}
        delete man.src[chave];mud++;}
      await fecha();
      await fs.setDoc(manRef,{src:man.src,publicadoEm:new Date().toISOString(),por:uid,filiais:FILS});
      res[mod]={fontesAlteradas:mud,gravacoes:nEsc,segundos:Math.round((Date.now()-t0)/1000)};
      log(`${mod}: ${mud} fonte(s) atualizada(s), ${nEsc} gravações, ${res[mod].segundos}s`);}
    return res;}

  const API={LOJAS,FILIAIS,LEITURA,SPEC,cortes:C,filialDe,parseCSV,toCSV,publicar};
  if(typeof window!=='undefined')window.SENNA_FATIAS=API;
  if(typeof module!=='undefined')module.exports=API;
})();
