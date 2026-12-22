/* S.E.N.N.A. · contador de Natal da Central (de 1º a 25 de dezembro)
   Preenche #natal com os dias que faltam e o botão da surpresa. Fora desse período o card não aparece e volta sozinho no ano seguinte. */
(function(){
  'use strict';
  const alvo=document.getElementById('natal');if(!alvo)return;
  const CARRO='<rect x="4" y="32" width="16" height="4" rx="1" fill="#FE5000"/><path d="M10 34 L38 27 L64 25 L92 25 L100 18 L106 18 L106 36 L12 38 Z" fill="#FE5000"/>'+
    '<rect x="98" y="12" width="9" height="16" rx="1" fill="#fff"/><rect x="98" y="12" width="9" height="4" rx="1" fill="#FE5000"/><ellipse cx="66" cy="25" rx="10" ry="3" fill="#1E2026"/>'+
    '<g class="sv-hel"><circle cx="66" cy="19" r="7" fill="#fff"/><rect x="59" y="17" width="9" height="4" rx="2" fill="#14161B"/><rect x="66" y="12" width="2" height="14" fill="#FE5000"/></g>'+
    '<circle cx="26" cy="37" r="7" fill="#111" stroke="#555"/><circle cx="26" cy="37" r="2.5" fill="#FE5000"/><circle cx="92" cy="37" r="8" fill="#111" stroke="#555"/><circle cx="92" cy="37" r="3" fill="#FE5000"/>';
  /* reboque com os presentes, atrás do carro */
  const REBOQUE='<path d="M106 34 H122" stroke="#A9AFBB" stroke-width="2"/><rect x="122" y="28" width="52" height="8" rx="2" fill="#C8102E"/><circle cx="134" cy="39" r="5" fill="#111" stroke="#555"/><circle cx="162" cy="39" r="5" fill="#111" stroke="#555"/>'+
    '<rect x="125" y="14" width="15" height="14" fill="#FE5000"/><path d="M132.5 14 V28 M125 21 H140" stroke="#fff" stroke-width="2"/><rect x="142" y="8" width="16" height="20" fill="#2F6BFF"/><path d="M150 8 V28 M142 18 H158" stroke="#fff" stroke-width="2"/>'+
    '<path d="M150 8 q-6 -7 -7 -1 q2 2 7 1 q6 -7 7 -1 q-2 2 -7 1" fill="none" stroke="#fff" stroke-width="1.6"/><rect x="160" y="17" width="12" height="11" fill="#13804A"/><path d="M166 17 V28 M160 22.5 H172" stroke="#F5B700" stroke-width="2"/>';
  const st=document.createElement('style');st.textContent=`
  #natal{grid-column:1/-1;display:flex;align-items:center;gap:10px 16px;flex-wrap:wrap}#natal[hidden]{display:none}
  #natal .nt{flex:1 1 200px}#natal .cr{display:flex;gap:12px;margin-top:4px}#natal .cr div{min-width:38px}#natal .cr b{font-size:24px;font-variant-numeric:tabular-nums}
  #natal button{background:#C8102E;color:#fff;border:0;border-radius:10px;padding:11px 16px;min-height:44px;font:700 13.5px var(--sans,Arial);cursor:pointer}#natal button:hover{background:#A80D26}
  #ntOv{position:fixed;inset:0;z-index:500;background:rgba(8,10,14,.86);display:flex;align-items:center;justify-content:center;padding:18px;overflow:hidden;font-family:var(--sans,Arial)}#ntOv[hidden]{display:none}
  #ntOv .fl{position:absolute;top:-6%;color:#fff;pointer-events:none;animation:ntNeve linear infinite}
  #ntOv .cx{position:relative;width:100%;max-width:560px;background:#0E1014;color:#F2F3F5;border:1px solid #2E333C;border-radius:18px;padding:30px 26px 24px;text-align:center;overflow:hidden;box-shadow:0 24px 70px rgba(0,0,0,.6);animation:ntCx .45s cubic-bezier(.2,1.3,.4,1)}
  #ntOv .pn{font-size:64px;line-height:1;display:inline-block;animation:ntPn 1.1s ease-in-out infinite alternate}
  #ntOv h2{display:block;margin:10px 0 12px;color:#fff;font:800 38px/1.1 var(--slab,Georgia)}#ntOv h2 span{display:inline-block;margin:0 .12em;animation:ntHo .5s cubic-bezier(.2,1.6,.4,1) both}
  #ntOv p{margin:0 auto 10px;max-width:42ch;font-size:16px;line-height:1.55}#ntOv p.cb{color:#FFB48C;font-weight:700}
  #ntOv .pista{position:relative;height:74px;margin:16px -26px 18px;background:linear-gradient(transparent 62%,#3B3E46 62% 94%,transparent 94%)}#ntOv .pista svg{position:absolute;bottom:8px;width:210px;height:auto;overflow:visible;animation:ntCar 4.2s linear infinite}
  #ntOv button{background:#FE5000;color:#14161B;border:0;border-radius:10px;padding:12px 24px;min-height:44px;font:800 14px var(--sans,Arial);cursor:pointer}
  @keyframes ntNeve{to{transform:translate(var(--dx),112vh) rotate(360deg)}}@keyframes ntCx{from{transform:scale(.7);opacity:0}}@keyframes ntPn{from{transform:rotate(-9deg)}to{transform:rotate(9deg) translateY(-4px)}}
  @keyframes ntHo{from{transform:translateY(24px) scale(.3);opacity:0}}@keyframes ntCar{from{left:100%}to{left:-220px}}
  @media(prefers-reduced-motion:reduce){#ntOv *,#ntOv .cx{animation:none!important}#ntOv .fl{display:none}#ntOv .pista svg{left:calc(50% - 105px)}}`;
  document.head.appendChild(st);
  let ov=null,foco=null,modo='';
  const p2=n=>String(n).padStart(2,'0');
  const fecha=()=>{if(!ov||ov.hidden)return;ov.hidden=true;ov.innerHTML='';if(foco)foco.focus();};
  function abre(e){foco=e.currentTarget;const dia=modo==='dia';
    if(!ov){ov=document.createElement('div');ov.id='ntOv';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-labelledby','ntT');document.body.appendChild(ov);
      ov.addEventListener('click',x=>{if(x.target===ov||x.target.closest('button'))fecha();});
      document.addEventListener('keydown',x=>{if(ov.hidden)return;if(x.key==='Escape')fecha();else if(x.key==='Tab'){x.preventDefault();ov.querySelector('button').focus();}});}
    let neve='';for(let i=0;i<42;i++){const t=5+Math.random()*7;neve+=`<span class="fl" aria-hidden="true" style="left:${(Math.random()*100).toFixed(1)}%;font-size:${(9+Math.random()*17).toFixed(0)}px;opacity:${(.35+Math.random()*.6).toFixed(2)};--dx:${(Math.random()*120-60).toFixed(0)}px;animation-duration:${t.toFixed(1)}s;animation-delay:-${(Math.random()*t).toFixed(1)}s">❄</span>`;}
    ov.innerHTML=neve+`<div class="cx"><span class="pn" aria-hidden="true">🎅</span><h2 id="ntT"><span>Ho</span><span style="animation-delay:.25s">Ho</span><span style="animation-delay:.5s">Ho!!!</span></h2>`+
      (dia?'<p>O dia chegou! Feliz Natal para você e toda a sua família.</p>':'<p>Está ansioso(a), né? Ainda não chegou o dia... Enquanto isso, curta o S.E.N.N.A. e tenha um Ótimo Dia!</p>')+
      `<p class="cb">Câmbio, desligo!</p><div class="pista" aria-hidden="true"><svg viewBox="0 0 178 46">${CARRO}${REBOQUE}</svg></div><button type="button">Voltar para a pista</button></div>`;
    ov.hidden=false;try{window.SENNA_EVENTOS&&SENNA_EVENTOS.aplicar(ov);}catch(x){}ov.querySelector('button').focus();}
  function monta(m){modo=m;alvo.hidden=!m;if(!m){alvo.innerHTML='';return;}
    alvo.innerHTML='<div class="nt"><span>'+(m==='dia'?'🎄 Hoje é Natal!':'🎄 Contagem para o Natal')+'</span>'+(m==='dia'?'<b>Feliz Natal!</b>':'<div class="cr">'+['dias','horas','min','seg'].map(u=>`<div><b data-u="${u}">0</b><span>${u}</span></div>`).join('')+'</div>')+
      '</div><button type="button">🎁 '+(m==='dia'?'Abrir o presente':'Já é Natal?')+'</button>';
    alvo.querySelector('button').onclick=abre;}
  function tique(){const a=new Date(),dz=a.getMonth()===11,m=dz&&a.getDate()<25?'conta':dz&&a.getDate()===25?'dia':'';
    if(m!==modo||(!m&&!alvo.hidden))monta(m);
    if(m==='conta'){const s=Math.max(0,Math.floor((new Date(a.getFullYear(),11,25)-a)/1000));
      const v={dias:Math.floor(s/86400),horas:p2(Math.floor(s/3600)%24),min:p2(Math.floor(s/60)%60),seg:p2(s%60)};
      for(const u in v){const e=alvo.querySelector(`[data-u="${u}"]`);if(e.textContent!==String(v[u]))e.textContent=v[u];}}}
  tique();setInterval(tique,1000);
})();
