/* S.E.N.N.A. · botão Voltar à Central (mesma animação dos outros módulos), usado pelos módulos do Box de Controle */
(function(){var s=document.createElement('style');s.textContent=":where(a.senna-volta){display:inline-flex}\na.senna-volta.senna-volta{align-items:center;gap:8px;background:#0E1014;color:#fff;border:1px solid rgba(254,80,0,.55);box-shadow:0 0 14px rgba(254,80,0,.18);border-radius:10px;padding:3px 14px 3px 6px;min-height:44px;font:600 13px/1.1 inherit;font-family:inherit;text-decoration:none;white-space:nowrap;overflow:hidden;flex-direction:row;cursor:pointer;transition:background .2s}\na.senna-volta.senna-volta:hover,a.senna-volta.senna-volta:focus-visible{background:#15171C;color:#fff;border-color:#FE5000}\na.senna-volta.senna-volta:focus-visible{outline:2px solid #FE5000;outline-offset:2px}\n.senna-volta svg{flex:none;display:block;overflow:hidden;border-radius:6px}\n.senna-volta .sv-puff,.senna-volta .sv-spd{opacity:0}\n@media(max-width:600px){.senna-volta .sv-txt{display:none}a.senna-volta.senna-volta{padding:3px 6px}}\n";document.head.appendChild(s);})();
/* Botão "Voltar à Central" em loop: o piloto já está no carro; o carro dá a partida, a câmera abre (zoom out),
   ele completa uma volta na pista e a câmera fecha (zoom in) com o carro chegando à linha de largada.
   O fim da volta é exatamente o quadro inicial, então o loop não tem emenda. Sem movimento se o aparelho pedir.
   21/12/2026: fundo preto, pista cinza e "PREVENÇÃO LDM" no meio da pista quando a câmera abre. */
(function(){
var ID='../central/';
var NS='http://www.w3.org/2000/svg';
var CARRO='<rect x="4" y="32" width="16" height="4" rx="1" fill="#FE5000"/>'+
'<path d="M10 34 L38 27 L64 25 L92 25 L100 18 L106 18 L106 36 L12 38 Z" fill="#FE5000"/>'+
'<rect x="98" y="12" width="9" height="16" rx="1" fill="#fff"/><rect x="98" y="12" width="9" height="4" rx="1" fill="#FE5000"/>'+
'<ellipse cx="66" cy="25" rx="10" ry="3" fill="#1E2026"/>'+
'<g class="sv-hel"><circle cx="66" cy="19" r="7" fill="#fff"/><rect x="59" y="17" width="9" height="4" rx="2" fill="#14161B"/><rect x="66" y="12" width="2" height="14" fill="#FE5000"/></g>'+
'<circle cx="26" cy="37" r="7" fill="#111"/><circle cx="26" cy="37" r="2.5" fill="#FE5000"/>'+
'<circle cx="92" cy="37" r="8" fill="#111"/><circle cx="92" cy="37" r="3" fill="#FE5000"/>';
/* Pista (estádio): reta de baixo com a largada em x=60, curvas de raio R. */
var R=15.75,YB=40.5,YT=9,XL=24,XR=96,CY=(YB+YT)/2,ARC=Math.PI*R,L=36+ARC+72+ARC+36;
var PISTA='M60 '+YB+' H'+XL+' A'+R+' '+R+' 0 0 1 '+XL+' '+YT+' H'+XR+' A'+R+' '+R+' 0 0 1 '+XR+' '+YB+' Z';
var xadrez='';for(var i=0;i<4;i++)for(var j=0;j<2;j++)xadrez+='<rect x="'+(59+j)+'" y="'+(YB-4+i*2)+'" width="1" height="2" fill="'+((i+j)%2?'#0E1014':'#fff')+'"/>';
var SVG='<svg class="sv-ico" width="96" height="38" viewBox="0 0 120 48" aria-hidden="true" focusable="false">'+
'<g class="sv-mundo">'+
'<g class="sv-pista"><path d="'+PISTA+'" fill="none" stroke="#E6E7EA" stroke-width="8" opacity=".55"/>'+
'<path d="'+PISTA+'" fill="none" stroke="#3B3E46" stroke-width="7"/>'+
'<path d="'+PISTA+'" fill="none" stroke="#FFFFFF" stroke-width="1" stroke-dasharray="3 3" vector-effect="non-scaling-stroke" opacity=".35"/></g>'+
'<text class="sv-nome" x="60" y="27.6" text-anchor="middle" font-family="\'Russo One\',\'Arial Black\',Arial,sans-serif" font-size="8.2" letter-spacing=".25" fill="#FFFFFF" opacity="0">PREVENÇÃO <tspan fill="#FE5000">LDM</tspan></text>'+
'<g class="sv-lgd">'+xadrez+'</g>'+
'<g class="sv-pos"><g transform="scale(.2) translate(-56 -42)"><g class="sv-car">'+CARRO+'</g></g></g>'+
'</g>'+
'<g class="sv-spd" stroke="#FE5000" stroke-width="2.5" stroke-linecap="round"><line x1="104" y1="18" x2="118" y2="18"/><line x1="108" y1="26" x2="119" y2="26"/><line x1="106" y1="34" x2="118" y2="34"/></g>'+
'<circle class="sv-puff" cx="110" cy="32" r="4" fill="#fff"/><circle class="sv-puff sv-puff2" cx="110" cy="30" r="3" fill="#fff"/>'+
'</svg>';
var T=6500,P0=0.14,S=0.2,KMAX=1/S;
function sm(a,b,x){x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x);}
function dist(u){var ua=.18,ud=.2,v=1/(1-ua/2-ud/2);
 if(u<=0)return 0;if(u>=1)return 1;if(u<ua)return v*u*u/(2*ua);if(u<1-ud)return v*(ua/2+(u-ua));return 1-v*(1-u)*(1-u)/(2*ud);}
/* ponto e ângulo da pista na distância d (0..L) */
function pos(d){d=((d%L)+L)%L;var t;
 if(d<36)return[60-d,YB,180];d-=36;
 if(d<ARC){t=Math.PI/2+d/R;return[XL+R*Math.cos(t),CY+R*Math.sin(t),(t*180/Math.PI)+90];}d-=ARC;
 if(d<72)return[XL+d,YT,0];d-=72;
 if(d<ARC){t=-Math.PI/2+d/R;return[XR+R*Math.cos(t),CY+R*Math.sin(t),(t*180/Math.PI)+90];}d-=ARC;
 return[XR-d,YB,180];}
function quadro(el,p){
 var u=p<P0?0:(p-P0)/(1-P0),d=dist(u)*L,c=pos(d);
 var z=p<0.5?sm(P0+0.02,0.30,p):1-sm(0.74,0.95,p);
 var k=Math.exp(Math.log(KMAX)*(1-z));
 /* a câmera mantém o carro num ponto da tela que vai do close (56,42) até a posição real dele na pista */
 var sx=56+(c[0]-56)*z,sy=42+(c[1]-42)*z;
 el.mundo.setAttribute('transform','translate('+sx.toFixed(3)+' '+sy.toFixed(3)+') scale('+k.toFixed(4)+') translate('+(-c[0]).toFixed(3)+' '+(-c[1]).toFixed(3)+')');
 /* carro desenhado de frente para a esquerda: indo para a direita ele é espelhado, nunca fica de cabeça para baixo */
 var a=c[2],esq=Math.cos(a*Math.PI/180)<=0;
 el.pos.setAttribute('transform','translate('+c[0].toFixed(3)+' '+c[1].toFixed(3)+') rotate('+(esq?a-180:a).toFixed(2)+')'+(esq?'':' scale(-1 1)'));
 var tr=(p<P0)?'translate('+(Math.sin(p*T/13)*0.8).toFixed(2)+' '+(Math.cos(p*T/11)*0.6).toFixed(2)+')':'';
 el.car.setAttribute('transform',tr);
 el.pista.setAttribute('opacity',(0.35+0.65*z).toFixed(3));
 el.nome.setAttribute('opacity',sm(0.86,1,z).toFixed(3));
 var sp=Math.max(sm(P0,P0+0.03,p)*(1-sm(P0+0.06,P0+0.16,p)),sm(0.80,0.86,p)*(1-sm(0.93,0.99,p)));
 el.spd.style.opacity=sp.toFixed(3);
 var f1=(p<P0+0.02)?((p*7)%1):1,f2=(p<P0+0.02)?((p*7+0.5)%1):1;
 el.pf[0].style.opacity=(0.9*(1-f1)).toFixed(3);el.pf[0].setAttribute('transform','translate('+(f1*10)+' '+(-f1*4)+')');
 el.pf[1].style.opacity=(0.9*(1-f2)).toFixed(3);el.pf[1].setAttribute('transform','translate('+(f2*10)+' '+(-f2*4)+')');
}
var lista=[],rodando=false,t0=null,calmo=false;
try{calmo=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){}
function laco(ts){
 if(t0===null)t0=ts;var p=((ts-t0)%T)/T;
 for(var i=lista.length-1;i>=0;i--){if(!lista[i].a.isConnected){lista.splice(i,1);continue;}quadro(lista[i],p);}
 if(lista.length)requestAnimationFrame(laco);else rodando=false;}
function up(a){
if(a.getAttribute('data-sv'))return;
a.setAttribute('data-sv','1');
a.removeAttribute('style');a.removeAttribute('onclick');a.setAttribute('target','_top');a.removeAttribute('rel');a.addEventListener('click',function(e){e.preventDefault();try{window.top.location.href=a.href;}catch(x){window.location.href=a.href;}});
a.classList.add('senna-volta');
a.setAttribute('aria-label','Voltar à S.E.N.N.A. - Central');
a.title='Voltar à S.E.N.N.A. - Central';
a.innerHTML=SVG+'<span class="sv-txt">Voltar à Central</span>';
var el={a:a,mundo:a.querySelector('.sv-mundo'),pos:a.querySelector('.sv-pos'),car:a.querySelector('.sv-car'),pista:a.querySelector('.sv-pista'),nome:a.querySelector('.sv-nome'),spd:a.querySelector('.sv-spd'),pf:a.querySelectorAll('.sv-puff')};
quadro(el,0);
if(calmo)return;
lista.push(el);
if(!rodando&&window.requestAnimationFrame){rodando=true;requestAnimationFrame(laco);}
}
function scan(){try{var l=document.querySelectorAll('a[href*="'+ID+'"]');for(var i=0;i<l.length;i++)up(l[i]);}catch(e){}}
function start(){scan();try{var mo=new MutationObserver(scan);mo.observe(document.body,{childList:true,subtree:true});}catch(e){}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
