/* S.E.N.N.A. · eventos do calendário (acessórios no capacete do piloto)
   Cada evento tem uma janela de datas (MM-DD) e um acessório. Hoje: Natal (gorro até 26/12).
   acessorioAte: último dia do acessório, quando ele sai antes do fim do evento.
   Para testar outro evento: ?evento=natal na URL; ?evento=nenhum desliga. A escolha fica guardada neste aparelho.
   Novos eventos: acrescente em LISTA e desenhe o acessório em ACESSORIOS (versão "grande" para o capacete da Central,
   viewBox 640x560, e versão "mini" para o capacete do piloto no carrinho, que tem centro (66,19) e raio 7). */
(function(){
  'use strict';
  const LISTA=[
    {id:'natal',nome:'Natal',de:'12-01',ate:'01-06',acessorio:'gorro',acessorioAte:'12-26'}   /* o gorro sai em 27/12; a árvore da Oficina fica até 06/01 */
  ];
  const ACESSORIOS={
    gorro:{
      /* capacete da Central (olha para a direita: a ponta do gorro cai para trás, à esquerda) */
      grande:'<g class="ev-acessorio ev-gorro">'+
        '<path d="M300 44 C226 22 150 44 110 118 L140 132 C172 84 228 70 300 76 Z" fill="#C8102E"/>'+
        '<path d="M300 44 C226 22 150 44 110 118 L122 124 C160 64 230 46 300 56 Z" fill="#E11D2E"/>'+
        '<path d="M166 162 C184 92 246 42 330 36 C412 30 470 82 490 140 C420 106 300 100 166 162 Z" fill="#E11D2E"/>'+
        '<path d="M214 118 C250 70 300 52 352 52 C320 62 270 84 240 122 Z" fill="#FFFFFF" opacity=".22"/>'+
        '<path d="M158 168 C214 110 300 92 370 96 C420 100 460 116 494 146" fill="none" stroke="#FFFFFF" stroke-width="36" stroke-linecap="round"/>'+
        '<path d="M170 176 C224 124 300 108 368 112 C416 116 454 130 484 156" fill="none" stroke="#E5E7EB" stroke-width="8" stroke-linecap="round" stroke-dasharray="2 16" opacity=".9"/>'+
        '<circle cx="112" cy="124" r="26" fill="#FFFFFF"/><circle cx="104" cy="116" r="9" fill="#F3F4F6"/>'+
        '</g>',
      /* piloto do carrinho (olha para a esquerda: a ponta cai para trás, à direita) */
      mini:'<g class="ev-acessorio ev-gorro">'+
        '<path d="M60 14.5 C61 8 66 5.5 71 7 C74 8 76 10 77 13 L74 14 C73 11.5 71 10.5 69 10.8 L72.5 15 Z" fill="#E11D2E"/>'+
        '<path d="M59.5 15.5 C60 11 63 8.5 67 8.5 C70.5 8.5 72.5 11 73 15.5 Z" fill="#E11D2E"/>'+
        '<rect x="58.5" y="14" width="15" height="3.2" rx="1.6" fill="#fff"/>'+
        '<circle cx="77.3" cy="13.6" r="2" fill="#fff"/>'+
        '</g>'}
  };
  const hoje=()=>{const d=new Date();return String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
  const dentro=(e,md)=>e.de<=e.ate?(md>=e.de&&md<=e.ate):(md>=e.de||md<=e.ate);   /* janela que vira o ano (ex.: 12-01 a 01-06) */
  function atual(){let forc=null;try{const q=new URLSearchParams(location.search).get('evento');if(q){localStorage.setItem('senna_evento',q);}forc=localStorage.getItem('senna_evento');}catch(e){}
    if(forc==='nenhum')return null;if(forc){const f=LISTA.find(e=>e.id===forc);if(f)return f;}
    const md=hoje();return LISTA.find(e=>dentro(e,md))||null;}
  const testando=()=>{try{return new URLSearchParams(location.search).has('evento');}catch(e){return false;}};
  const comAcessorio=e=>testando()||!e.acessorioAte||dentro({de:e.de,ate:e.acessorioAte},hoje());
  const acessorio=t=>{const e=atual();return e&&comAcessorio(e)&&ACESSORIOS[e.acessorio]?ACESSORIOS[e.acessorio][t]||'':'';};
  /* coloca o acessório no capacete da Central e no piloto de todos os carrinhos (botão Voltar e tela de largada) */
  function aplicar(raiz){const r=raiz||document;const g=acessorio('grande'),m=acessorio('mini');if(!g&&!m)return;
    r.querySelectorAll('svg.capacete').forEach(s=>{if(s.querySelector('.ev-acessorio'))return;s.insertAdjacentHTML('beforeend',g);
      s.setAttribute('viewBox','0 -20 640 580');});
    r.querySelectorAll('.sv-hel').forEach(h=>{if(h.querySelector('.ev-acessorio'))return;h.insertAdjacentHTML('beforeend',m);});}
  window.SENNA_EVENTOS={LISTA,ACESSORIOS,atual,acessorio,aplicar};
  const go=()=>{aplicar();try{new MutationObserver(()=>aplicar()).observe(document.documentElement,{subtree:true,childList:true});}catch(e){}};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();
