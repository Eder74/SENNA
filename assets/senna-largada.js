/* S.E.N.N.A. · tela de largada (substitui a tela azul de "carregando")
   Fundo preto com o carrinho dando a volta na pista em velocidade 2x (uma volta = 3,25 s).
   - Ao clicar num módulo, na Oficina, no VIGIA ou no Controle de Estoque CD: a tela aparece, a página de destino é
     baixada em segundo plano e, no fim da volta em que ela já estiver pronta, o navegador muda de página.
     Se ainda não estiver pronta, o carrinho continua em loop.
   - Na abertura de cada módulo, a mesma tela fica em loop até o login e os dados estarem prontos (senna-runtime.js).
   O piloto recebe o acessório do evento do calendário (senna-eventos.js), por exemplo o gorro de Natal. */
(function(){
  'use strict';
  if(window.SENNA_LARGADA)return;
  const VOLTA=3250;   /* 6,5 s da animação original ÷ 2 */
  const CARRO='<rect x="4" y="32" width="16" height="4" rx="1" fill="#FE5000"/>'+
    '<path d="M10 34 L38 27 L64 25 L92 25 L100 18 L106 18 L106 36 L12 38 Z" fill="#FE5000"/>'+
    '<rect x="98" y="12" width="9" height="16" rx="1" fill="#fff"/><rect x="98" y="12" width="9" height="4" rx="1" fill="#FE5000"/>'+
    '<ellipse cx="66" cy="25" rx="10" ry="3" fill="#1E2026"/>'+
    '<g class="sv-hel"><circle cx="66" cy="19" r="7" fill="#fff"/><rect x="59" y="17" width="9" height="4" rx="2" fill="#14161B"/><rect x="66" y="12" width="2" height="14" fill="#FE5000"/></g>'+
    '<circle cx="26" cy="37" r="7" fill="#111"/><circle cx="26" cy="37" r="2.5" fill="#FE5000"/>'+
    '<circle cx="92" cy="37" r="8" fill="#111"/><circle cx="92" cy="37" r="3" fill="#FE5000"/>';
  /* pista em formato de estádio, igual à do botão "Voltar à Central" (largada em x=60 na reta de baixo) */
  const R=15.75,YB=40.5,YT=9,XL=24,XR=96,CY=(YB+YT)/2,ARC=Math.PI*R,L=36+ARC+72+ARC+36;
  const PISTA='M60 '+YB+' H'+XL+' A'+R+' '+R+' 0 0 1 '+XL+' '+YT+' H'+XR+' A'+R+' '+R+' 0 0 1 '+XR+' '+YB+' Z';
  let xadrez='';for(let i=0;i<4;i++)for(let j=0;j<2;j++)xadrez+='<rect x="'+(59+j)+'" y="'+(YB-4+i*2)+'" width="1" height="2" fill="'+((i+j)%2?'#0E1014':'#fff')+'"/>';
  function pos(d){d=((d%L)+L)%L;let t;
    if(d<36)return [60-d,YB,180];d-=36;
    if(d<ARC){t=Math.PI/2+d/R;return [XL+R*Math.cos(t),CY+R*Math.sin(t),t*180/Math.PI+90];}d-=ARC;
    if(d<72)return [XL+d,YT,0];d-=72;
    if(d<ARC){t=-Math.PI/2+d/R;return [XR+R*Math.cos(t),CY+R*Math.sin(t),t*180/Math.PI+90];}d-=ARC;
    return [XR-d,YB,180];}
  /* aceleração suave na largada e na chegada, velocidade constante no meio */
  function dist(u){const ua=.12,ud=.12,v=1/(1-ua/2-ud/2);if(u<=0)return 0;if(u>=1)return 1;
    if(u<ua)return v*u*u/(2*ua);if(u<1-ud)return v*(ua/2+(u-ua));return 1-v*(1-u)*(1-u)/(2*ud);}

  const css=`#sx-largada{position:fixed;inset:0;z-index:2147483600;background:#0E1014;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;
      font-family:Montserrat,Arial,sans-serif;color:#fff;opacity:0;transition:opacity .18s ease}
    #sx-largada.on{opacity:1} #sx-largada[hidden]{display:none}
    #sx-largada svg{width:min(560px,86vw);height:auto;overflow:visible}
    #sx-largada .lg-txt{font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:#A9AFBB;font-weight:700;text-align:center;min-height:18px;padding:0 16px}
    #sx-largada .lg-txt b{color:#FE5000}
    #sx-largada .lg-fx{position:absolute;inset:auto 0 0;height:8px;background:repeating-linear-gradient(-45deg,#FE5000 0 12px,#0E1014 12px 24px);opacity:.9}`;
  let el=null,raf=0,t0=0,pronto=false,destino=null,nVolta=0,calmo=false,quer=false;
  try{calmo=matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){}
  function montar(){if(el)return el;const st=document.createElement('style');st.textContent=css;(document.head||document.documentElement).appendChild(st);
    el=document.createElement('div');el.id='sx-largada';el.hidden=true;el.setAttribute('role','status');el.setAttribute('aria-live','polite');
    el.innerHTML='<svg viewBox="0 0 120 48" aria-hidden="true" focusable="false">'+
      '<path d="'+PISTA+'" fill="none" stroke="#E6E7EA" stroke-width="8" opacity=".5"/>'+
      '<path d="'+PISTA+'" fill="none" stroke="#3B3E46" stroke-width="7"/>'+
      '<path d="'+PISTA+'" fill="none" stroke="#FFFFFF" stroke-width=".35" stroke-dasharray="1.6 1.6" opacity=".45"/>'+
      '<text x="60" y="27.6" text-anchor="middle" font-family="\'Russo One\',\'Arial Black\',Arial,sans-serif" font-size="8.2" letter-spacing=".25" fill="#FFFFFF">PREVENÇÃO <tspan fill="#FE5000">LDM</tspan></text>'+
      '<g>'+xadrez+'</g><g class="lg-pos"><g transform="scale(.2) translate(-56 -42)">'+CARRO+'</g></g></svg>'+
      '<div class="lg-txt"></div><div class="lg-fx" aria-hidden="true"></div>';
    (document.body||document.documentElement).appendChild(el);
    try{window.SENNA_EVENTOS&&SENNA_EVENTOS.aplicar(el);}catch(e){}
    return el;}
  function quadro(ts){if(!t0)t0=ts;const dt=ts-t0;const volta=Math.floor(dt/VOLTA),u=(dt%VOLTA)/VOLTA;
    if(volta>nVolta){nVolta=volta;if(destino&&pronto){ir();return;}}
    const c=pos(dist(calmo?0:u)*L);const esq=Math.cos(c[2]*Math.PI/180)<=0;
    el.querySelector('.lg-pos').setAttribute('transform','translate('+c[0].toFixed(3)+' '+c[1].toFixed(3)+') rotate('+(esq?c[2]-180:c[2]).toFixed(2)+')'+(esq?'':' scale(-1 1)'));
    raf=requestAnimationFrame(quadro);}
  function mostrar(txt){quer=true;montar();el.querySelector('.lg-txt').innerHTML=txt||'';if(el.hidden){el.hidden=false;t0=0;nVolta=0;
      requestAnimationFrame(()=>{if(quer)el.classList.add('on');});   /* se já mandaram esconder, não acende de novo */
      cancelAnimationFrame(raf);raf=requestAnimationFrame(quadro);}}
  function esconder(){quer=false;if(!el||el.hidden)return;el.classList.remove('on');cancelAnimationFrame(raf);destino=null;pronto=false;setTimeout(()=>{if(!el.classList.contains('on'))el.hidden=true;},200);}
  function ir(){const u=destino;destino=null;cancelAnimationFrame(raf);try{location.assign(u);}catch(e){location.href=u;}}
  /* navegação com largada: baixa a página em segundo plano e só troca no fim de uma volta em que ela já estiver pronta */
  const NOMES={'eder74.github.io/vigia':'VIGIA','brunobizetto.github.io':'Controle de Estoque CD'};
  function nomeDe(u){const s=(u.host+u.pathname).toLowerCase();for(const k in NOMES)if(s.indexOf(k)===0)return NOMES[k];
    const m=u.pathname.match(/\/([a-z]+)\/?$/i);const MAP={central:'S.E.N.N.A.',ajustes:'Resultados',rotativo:'Inventários Rotativos',io:'Inventário Oficial',nal:'NAL',nfs:'NFs Pendentes',
      checklists:'Checklists',pitstop:'Pit Stop',cadastro:'Cadastro de Itens',solicitacao:'Solicitação de Ajustes',estoque:'Estoque',agenda:'Agenda',litigio:'Abertura de Litígio',
      reuniao:'Reunião de Indicadores',bo:'B.O. Online',imagens:'Solicitação de Imagens',pitwall:'Pit Wall',cdnc:'Apontamento de NC',cdemb:'Controle de Embalagem',cdrec:'Auditoria de Recebimento',cdcofre:'Controle do Cofre',cdpack:'3ª Via Packlist',cdpaf:'PAF',cdtransf:'Auditoria de Transferência',moderacao:'Usuários',importar:'Importar dados'};
    return m&&MAP[m[1]]?MAP[m[1]]:(m&&m[1]?m[1]:'Oficina LDM');}
  function navegar(url){let u;try{u=new URL(url,location.href);}catch(e){location.href=url;return;}
    destino=u.href;pronto=false;mostrar('Entrando na pista · <b>'+nomeDe(u).replace(/[<>&]/g,'')+'</b>');
    const mesma=u.origin===location.origin;const lim=setTimeout(()=>{pronto=true;},12000);   /* sem resposta em 12 s: vai assim mesmo */
    fetch(u.href,mesma?{credentials:'same-origin',cache:'no-cache'}:{mode:'no-cors',cache:'no-cache'}).then(()=>{},()=>{}).then(()=>{clearTimeout(lim);pronto=true;});}
  /* links que ganham a largada: páginas do próprio site, VIGIA e Controle de Estoque CD */
  const EXTERNOS=['eder74.github.io','brunobizetto.github.io'];
  function vale(a,e){if(!a||e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||a.hasAttribute('download'))return null;
    const h=a.getAttribute('href');if(!h||h[0]==='#'||/^(javascript|mailto|tel|data|blob):/i.test(h))return null;
    let u;try{u=new URL(h,location.href);}catch(x){return null;}
    if(u.pathname.includes('/_blob/'))return null;
    if(u.origin===location.origin){if(u.pathname===location.pathname&&u.search===location.search)return null;   /* só troca de aba (#) */
      if(/\.(xlsx|csv|pdf|png|jpe?g|webp|zip|json|txt|pptx|docx)$/i.test(u.pathname))return null;return u;}
    return EXTERNOS.includes(u.host)?u:null;}
  document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]');const u=vale(a,e);if(!u)return;
    e.preventDefault();e.stopPropagation();navegar(u.href);},true);
  /* voltar pelo navegador (página guardada em cache): a tela não pode ficar presa */
  window.addEventListener('pageshow',e=>{if(e.persisted)esconder();});
  window.SENNA_LARGADA={mostrar,esconder,navegar,VOLTA};
})();
