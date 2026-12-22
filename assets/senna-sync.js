/* S.E.N.N.A. · atualização diária dos resumos (Pit Stop e Reunião de Indicadores)
   Uma vez por dia, na primeira vez que um Piloto ou o Moderador abre a Central ou o Pit Stop, este arquivo abre cada módulo
   escondido, um por vez. Ao abrir, o módulo recalcula o próprio resumo com as cargas que já estão no S.E.N.N.A. e grava se mudou.
   Não busca dado novo em nenhum sistema: a data dos dados só avança quando alguém carrega a base no módulo.
   Controle em modulos/pitstop/config/sync: {mods:{<módulo>:{em,ok}}, em, por}. Se a pessoa sair no meio, continua de onde parou. */
(function(){
  'use strict';
  const MODS=[['ajustes','Resultados'],['rotativo','Inventários Rotativos'],['nal','NAL'],['nfs','NFs Pendentes'],['io','Inventário Oficial'],['checklists','Checklists'],['solicitacao','Solicitação de Ajustes']];
  if(window.self!==window.top)return;   /* nunca roda dentro de um módulo escondido */
  const LIMITE=90000,ESTAVEL=3500;
  const dia=x=>{const d=new Date(x);return isNaN(d)?'':d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();};
  const espera=ms=>new Promise(r=>setTimeout(r,ms));
  let DOC=null,rodando=false,prog=null;const ouv=[];
  const avisa=()=>ouv.forEach(f=>{try{f(API.estado());}catch(e){}});
  const ref=()=>SENNA.fs().doc(SENNA.base(),'modulos/pitstop/config/sync');
  const pode=()=>{const p=SENNA.perfil();return !!p&&['piloto','moderador'].includes(p.papel);};
  /* uma tentativa automática por dia, mesmo se falhar; o botão Atualizar agora tenta de novo */
  const feitoHoje=m=>{const x=DOC&&DOC.mods&&DOC.mods[m];return !!(x&&dia(x.em)===dia(Date.now()));};
  /* abre um módulo escondido e espera ele conferir ou gravar o resumo (marca feita em senna-runtime.js) */
  function abrir(m){return new Promise(res=>{
    const f=document.createElement('iframe');f.src='../'+m+'/';f.setAttribute('aria-hidden','true');f.tabIndex=-1;f.title='Atualização diária';
    f.style.cssText='position:fixed;left:-3000px;top:0;width:1280px;height:800px;border:0;opacity:0;pointer-events:none';
    const t0=Date.now();const fim=ok=>{clearInterval(t);f.remove();res(ok);};
    const t=setInterval(()=>{let r=null;try{r=f.contentWindow.__sennaResumo;}catch(e){}
      if(r&&r.gravado)return fim(true);
      if(r&&r.lido&&Date.now()-r.lido>ESTAVEL&&!r.gravando)return fim(true);   /* leu e já estava igual */
      if(Date.now()-t0>LIMITE)fim(false);},500);
    document.body.appendChild(f);});}
  async function rodar(todos){
    if(rodando)return;await SENNA.pronto;if(!pode())return;
    const fila=MODS.filter(([m])=>todos||!feitoHoje(m));if(!fila.length)return;
    rodando=true;const fs=SENNA.fs();
    try{for(const [i,[m,nome]] of fila.entries()){prog={i:i+1,n:fila.length,nome};avisa();
        const ok=await abrir(m);const agora=new Date().toISOString();
        await fs.setDoc(ref(),{mods:{[m]:{em:agora,ok}},em:agora,por:(SENNA.perfil()||{}).nome||''},{merge:true});}
    }catch(e){console.warn('Atualização diária interrompida:',(e&&e.code)||e);}
    rodando=false;prog=null;avisa();}
  const API={MODS,rodar,estado:()=>({doc:DOC,rodando,prog,pode:pode(),falhas:DOC&&DOC.mods?MODS.filter(([m])=>DOC.mods[m]&&!DOC.mods[m].ok).map(x=>x[1]):[],completo:MODS.every(([m])=>feitoHoje(m))}),
    ouvir:f=>{ouv.push(f);if(window.SENNA&&SENNA.perfil())avisa();}};
  window.SENNA_SYNC=API;
  (async()=>{if(!window.SENNA)return;await SENNA.pronto;let primeira=true;
    SENNA.fs().onSnapshot(ref(),s=>{DOC=s.exists()?s.data():null;avisa();
      /* só decide depois da resposta do servidor, para não repetir por causa de cópia local antiga */
      if(primeira&&!(s.metadata&&s.metadata.fromCache)){primeira=false;espera(6000).then(()=>rodar(false));}},()=>{avisa();});})();
})();
