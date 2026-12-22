/* S.E.N.N.A. · cursor de chave de boca
   - chave clara no fundo da página; chave laranja em tudo que é clicável; campo de texto, "não permitido" e afins ficam como são;
   - ao clicar, a chave dá um aperto (uma vez, 0,26 s). Quem pede menos movimento no aparelho não vê a animação;
   - só com mouse: celular e tablet não mudam. Desligar neste aparelho: abrir qualquer página com ?cursor=normal (volta com ?cursor=chave). */
(function(){
'use strict';
if(window.SENNA_CURSOR)return;window.SENNA_CURSOR=true;
const D=document;let modo=null;
try{modo=new URLSearchParams(location.search).get('cursor');if(modo)localStorage.setItem('senna_cursor',modo);else modo=localStorage.getItem('senna_cursor');}catch(e){}
if(modo==='normal'||!window.matchMedia||!matchMedia('(hover:hover) and (pointer:fine)').matches)return;
/* desenho em 32x32: boca da chave em cima à esquerda; o ponto do clique (7,7) é o meio da boca */
const FORMA='M2.57 6.39 L6.87 10.68 L10.12 10.12 L10.68 6.87 L6.39 2.57 A7.2 7.2 0 0 1 15.70 12.30 L27.16 23.77 A2.4 2.4 0 0 1 23.77 27.16 L12.30 15.70 A7.2 7.2 0 0 1 2.57 6.39 Z',HX=7,HY=7;
function png(cor,k){const c=D.createElement('canvas');c.width=c.height=32*k;const x=c.getContext('2d');x.scale(k,k);const p=new Path2D(FORMA);x.lineJoin='round';x.strokeStyle='#0A0B0E';x.lineWidth=3;x.stroke(p);x.fillStyle=cor;x.fill(p);
  x.fillStyle='#0A0B0E';x.beginPath();x.arc(25.46,25.46,1.1,0,7);x.fill();return c.toDataURL('image/png');}
function cursor(cor,reserva){const a=png(cor,1),b=png(cor,2),s=`image-set(url("${a}") 1x, url("${b}") 2x) ${HX} ${HY}, ${reserva}`;return window.CSS&&CSS.supports('cursor',s)?s:`url("${a}") ${HX} ${HY}, ${reserva}`;}
let CLARA,LARANJA;try{CLARA=cursor('#E6E7EA','auto');LARANJA=cursor('#FE5000','pointer');}catch(e){return;}
const st=D.createElement('style');st.id='senna-cursor-css';st.textContent=`html{cursor:${CLARA}}
:where(button,select,summary,label,[role=button],input[type=checkbox],input[type=radio],input[type=file],input[type=button],input[type=submit]){cursor:${LARANJA}}
button:disabled,select:disabled{cursor:not-allowed!important}
a[href],[style*="cursor:pointer"],[style*="cursor: pointer"]{cursor:${LARANJA}!important}
html.sx-aperta,html.sx-aperta *{cursor:none!important}
#sx-chave{position:fixed;left:0;top:0;width:32px;height:32px;margin:-${HY}px 0 0 -${HX}px;pointer-events:none;z-index:2147483647}
#sx-chave svg{display:block;overflow:visible;transform-origin:${HX}px ${HY}px;animation:sxAperto .26s ease-in-out both}
@keyframes sxAperto{0%{transform:rotate(0)}55%{transform:rotate(38deg)}100%{transform:rotate(0)}}`;
(D.head||D.documentElement).appendChild(st);
/* as regras "cursor:pointer" já escritas em cada módulo passam a usar a chave laranja, sem mexer nos módulos */
const feitas=new WeakSet();
function troca(rs){for(const r of rs){try{if(r.style&&r.style.cursor==='pointer')r.style.setProperty('cursor',LARANJA,r.style.getPropertyPriority('cursor'));else if(r.style&&r.style.cursor==='default')r.style.setProperty('cursor',CLARA);if(r.cssRules&&r.cssRules.length)troca(r.cssRules);}catch(e){}}}
function varre(){for(const f of D.styleSheets){if(feitas.has(f)||f.ownerNode===st)continue;try{const rs=f.cssRules;feitas.add(f);troca(rs);}catch(e){feitas.add(f);}}}
let t=0;const agenda=()=>{clearTimeout(t);t=setTimeout(varre,60);};varre();
try{new MutationObserver(ms=>{if(ms.some(m=>[...m.addedNodes].some(n=>n.nodeName==='STYLE'||n.nodeName==='LINK')))agenda();}).observe(D.documentElement,{childList:true,subtree:true});}catch(e){}
D.addEventListener('load',e=>{if(e.target&&e.target.nodeName==='LINK')agenda();},true);window.addEventListener('load',varre);
/* aperto: uma chave desenhada toma o lugar do cursor durante a animação e segue o mouse */
let calmo=false;try{calmo=matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){}
if(calmo)return;let el=null,fim=0;const poe=e=>{el.style.transform=`translate(${e.clientX}px,${e.clientY}px)`;};
const tira=()=>{clearTimeout(fim);D.documentElement.classList.remove('sx-aperta');if(el){el.remove();el=null;}};
D.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button)return;const a=e.target;if(!a||!a.closest)return;
  const c=getComputedStyle(a).cursor;if(!/url\(|image-set/.test(c))return;   /* texto, não permitido: sem chave, sem aperto */
  tira();const cor=/pointer\s*$/.test(c)?'#FE5000':'#E6E7EA';el=D.createElement('div');el.id='sx-chave';el.setAttribute('aria-hidden','true');
  el.innerHTML=`<svg viewBox="0 0 32 32" width="32" height="32"><path d="${FORMA}" fill="${cor}" stroke="#0A0B0E" stroke-width="3" stroke-linejoin="round" paint-order="stroke"/><circle cx="25.46" cy="25.46" r="1.1" fill="#0A0B0E"/></svg>`;poe(e);
  D.documentElement.appendChild(el);D.documentElement.classList.add('sx-aperta');fim=setTimeout(tira,270);},true);
D.addEventListener('pointermove',e=>{if(el)poe(e);},true);window.addEventListener('blur',tira);window.addEventListener('pagehide',tira);
})();
