/* S.E.N.N.A. · tema único (21/12/2026) — par do senna-tema.css
   1) fundo preto sempre (tema escuro fixo)
   2) gráficos Chart.js na paleta neon do Controle de Estoque CD, barras arredondadas com "lábio" e balão branco
   3) barra de ícones vira abas com nome (celular e computador) e a aba ativa fica sempre à vista
   4) cores azuis escritas direto no HTML gerado viram as do tema (só na tela) */
(function(){
'use strict';
var D=document,H=D.documentElement;
try{H.setAttribute('data-theme','dark');H.classList.add('sx-tema');}catch(e){}
function metaCor(){try{var m=D.querySelector('meta[name="theme-color"]');if(!m){m=D.createElement('meta');m.name='theme-color';(D.head||H).appendChild(m);}m.content='#0E1014';}catch(e){}}
metaCor();

/* ---------- cores ---------- */
var PAL={or:'#FE5000',neon:'#03C2FD',ciano:'#7FD3FF',good:'#4DC878',bad:'#FF6B6B',warn:'#FEBD01',roxo:'#B47CFF',cinza:'#8E909C',amar:'#FFD43B'};
var cache={};
function parse(c){
  if(typeof c!=='string')return null;var s=c.trim().toLowerCase(),m;
  if((m=s.match(/^#([0-9a-f]{3,8})$/))){var h=m[1];if(h.length<6)h=h.split('').map(function(x){return x+x;}).join('');
    return[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16),h.length>=8?parseInt(h.slice(6,8),16)/255:1];}
  if((m=s.match(/^rgba?\(([^)]+)\)$/))){var p=m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat);return[p[0],p[1],p[2],p.length>3?p[3]:1];}
  return null;}
function hsl(r,g,b){r/=255;g/=255;b/=255;var mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,h=0,s=0,d=mx-mn;
  if(d){s=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;}return[h,s,l];}
function rgba(hex,a){var p=parse(hex);return a>=1?hex:'rgba('+p[0]+','+p[1]+','+p[2]+','+(+a.toFixed(3))+')';}
function remap(c){
  if(typeof c!=='string')return c;if(cache[c])return cache[c];
  var p=parse(c);if(!p)return c;var x=hsl(p[0],p[1],p[2]),h=x[0],s=x[1],l=x[2],out=null;
  if(s<0.12){out=l>0.82?PAL.ciano:(l<0.22?PAL.cinza:null);}             /* branco (título) vira ciano; preto vira cinza */
  else if(h>=195&&h<265)out=l<0.6?PAL.neon:PAL.ciano;                     /* azuis/marinho -> azul neon */
  else if(h>=265&&h<330)out=PAL.roxo;
  else if(h>=85&&h<175)out=PAL.good;
  else if(h>=175&&h<195)out=PAL.ciano;
  else if(h>=27&&h<85)out=PAL.warn;                                       /* âmbar/amarelo */
  else if(h>=14&&h<27)out=(l>0.7?'#FF9A66':PAL.or);
  else out=(l>0.75?'#FFA3A3':PAL.bad);                                   /* vermelhos */
  var r=out?rgba(out,p[3]):c;cache[c]=r;return r;}
function remapV(v){return Array.isArray(v)?v.map(remap):remap(v);}
function escurece(c,f){var p=parse(c);if(!p)return 'rgba(0,0,0,.35)';return 'rgba('+Math.round(p[0]*f)+','+Math.round(p[1]*f)+','+Math.round(p[2]*f)+','+p[3]+')';}

/* ---------- Chart.js ---------- */
function temaChart(C){
  if(!C||C.__sxTema)return;C.__sxTema=1;
  try{
    var df=C.defaults;df.color='#B9BBC6';df.borderColor='rgba(255,255,255,.07)';
    df.font.family='Montserrat, system-ui, Arial, sans-serif';df.font.size=11.5;
    if(df.elements&&df.elements.bar){df.elements.bar.borderRadius=6;df.elements.bar.borderSkipped=false;}
    if(df.elements&&df.elements.line){df.elements.line.borderWidth=3;df.elements.line.tension=.25;df.elements.line.borderCapStyle='round';}
    if(df.elements&&df.elements.point){df.elements.point.radius=3;df.elements.point.hoverRadius=6;df.elements.point.borderWidth=2;}
    if(df.elements&&df.elements.arc){df.elements.arc.borderWidth=2;df.elements.arc.borderColor='#15171C';}
    var pl=df.plugins||{};
    if(pl.legend&&pl.legend.labels){pl.legend.labels.usePointStyle=true;pl.legend.labels.pointStyle='rectRounded';pl.legend.labels.boxWidth=10;pl.legend.labels.boxHeight=10;pl.legend.labels.color='#B9BBC6';}
    if(pl.tooltip){var t=pl.tooltip;t.backgroundColor='#FFFFFF';t.titleColor='#14161B';t.bodyColor='#2A2D36';t.footerColor='#4C4A55';
      t.borderColor='#B9BBC6';t.borderWidth=0;t.cornerRadius=12;t.padding=10;t.displayColors=true;t.boxPadding=4;t.usePointStyle=true;
      t.titleFont={weight:'800',family:'Montserrat, Arial, sans-serif'};t.bodyFont={weight:'600',family:'Montserrat, Arial, sans-serif'};}
  }catch(e){}
  var CORES=['backgroundColor','borderColor','pointBackgroundColor','pointBorderColor','hoverBackgroundColor','hoverBorderColor'];
  C.register({id:'sennaTema',
    beforeUpdate:function(ch){try{
      (ch.data.datasets||[]).forEach(function(ds){
        CORES.forEach(function(k){if(ds[k]!==undefined&&typeof ds[k]!=='function'&&!(ds[k]&&ds[k].addColorStop))ds[k]=remapV(ds[k]);});
        if(ds.type==='line'||(ch.config.type==='line'&&!ds.type)){if(ds.pointBackgroundColor===undefined)ds.pointBackgroundColor='#15171C';}
      });
      var sc=ch.options&&ch.options.scales;if(sc)Object.keys(sc).forEach(function(k){var a=sc[k];if(!a)return;
        if(a.grid&&a.grid.color&&typeof a.grid.color==='string'){var p=parse(a.grid.color);if(p&&hsl(p[0],p[1],p[2])[2]>.5)a.grid.color='rgba(255,255,255,.07)';}
        if(a.ticks&&typeof a.ticks.color==='string')a.ticks.color='#B9BBC6';
        if(a.title&&typeof a.title.color==='string')a.title.color='#B9BBC6';});
    }catch(e){}},
    /* "lábio": faixa mais escura na base de cada barra, como nos cards do Controle de Estoque CD */
    afterDatasetsDraw:function(ch){try{
      var ctx=ch.ctx;ch.data.datasets.forEach(function(ds,i){
        var meta=ch.getDatasetMeta(i);if(!meta||meta.hidden||meta.type!=='bar'||!ch.isDatasetVisible(i))return;
        meta.data.forEach(function(el,j){
          var pr=el.getProps(['x','y','base','width','height','horizontal'],true);if(!pr)return;
          var hz=pr.horizontal||el.horizontal,x0,x1,y0,y1;
          if(hz){y0=pr.y-pr.height/2;y1=pr.y+pr.height/2;x0=Math.min(pr.x,pr.base);x1=Math.max(pr.x,pr.base);}
          else{x0=pr.x-pr.width/2;x1=pr.x+pr.width/2;y0=Math.min(pr.y,pr.base);y1=Math.max(pr.y,pr.base);}
          if(x1-x0<3||y1-y0<3)return;
          var cor=Array.isArray(ds.backgroundColor)?ds.backgroundColor[j]:ds.backgroundColor;if(typeof cor!=='string')return;
          var lip=Math.min(4,(y1-y0)*.35),r=Math.min(6,(x1-x0)/2,(y1-y0)/2);
          ctx.save();ctx.beginPath();
          if(ctx.roundRect)ctx.roundRect(x0,y0,x1-x0,y1-y0,r);else ctx.rect(x0,y0,x1-x0,y1-y0);ctx.clip();
          ctx.fillStyle=escurece(cor,.62);ctx.fillRect(x0,y1-lip,x1-x0,lip);
          ctx.fillStyle='rgba(255,255,255,.28)';if(!hz&&y1-y0>14)ctx.fillRect(x0+4,y0+3,Math.max(0,Math.min(10,x1-x0-8)),2.5);
          ctx.restore();});});
    }catch(e){}}});
}
function procuraChart(n){if(window.Chart){temaChart(window.Chart);return;}if(n>0)setTimeout(function(){procuraChart(n-1);},120);}
procuraChart(60);

/* ---------- abas com nome ---------- */
function abas(){
  var nav=D.querySelector('nav.navrail');if(!nav)return;
  function rotula(){[].forEach.call(nav.querySelectorAll('button'),function(b){
    if(b.querySelector('.sx-lbl'))return;var t=b.getAttribute('data-tip')||b.getAttribute('aria-label')||b.title||'';if(!t)return;
    var s=D.createElement('span');s.className='sx-lbl';s.textContent=t;b.appendChild(s);});}
  function altura(){try{H.style.setProperty('--sx-nav-h',nav.offsetHeight+'px');}catch(e){}}
  function ativaVisivel(){var a=nav.querySelector('button.active');if(!a)return;
    var l=a.offsetLeft,r=l+a.offsetWidth;if(l<nav.scrollLeft+8||r>nav.scrollLeft+nav.clientWidth-8){try{nav.scrollTo({left:l-nav.clientWidth/2+a.offsetWidth/2,behavior:'smooth'});}catch(e){nav.scrollLeft=l-20;}}}
  rotula();altura();ativaVisivel();
  try{new MutationObserver(function(){rotula();altura();ativaVisivel();}).observe(nav,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden']});}catch(e){}
  window.addEventListener('resize',altura);
  /* trocar de aba volta ao topo do conteúdo, para ver o que mudou */
  nav.addEventListener('click',function(e){if(!e.target.closest('button'))return;setTimeout(function(){
    var top=nav.getBoundingClientRect().top+window.scrollY;if(window.scrollY>top)window.scrollTo({top:top,behavior:'smooth'});},30);});
}

/* ---------- azul escrito direto no HTML gerado -> cores do tema (só na tela) ---------- */
var AZ=/#001a72|rgb\(\s*0\s*,\s*26\s*,\s*114\s*\)|#0a1554/ig;
function corrigeEl(el){
  if(!el||el.nodeType!==1||!el.hasAttribute('style'))return;
  if(el.closest&&el.closest('svg,[data-sx-manter],#show,.slide,.sv-ico'))return;
  var s=el.getAttribute('style');if(!AZ.test(s))return;AZ.lastIndex=0;
  s=s.replace(/(background(?:-color)?\s*:\s*)(#001a72|rgb\(\s*0\s*,\s*26\s*,\s*114\s*\)|#0a1554)/ig,'$1#1C1F26')
     .replace(/((?:^|;)\s*color\s*:\s*)(#001a72|rgb\(\s*0\s*,\s*26\s*,\s*114\s*\)|#0a1554)/ig,'$1#FF7A3D')
     .replace(AZ,'#FE5000');
  el.setAttribute('style',s);}
function varre(r){if(!r||r.nodeType!==1)return;corrigeEl(r);var l=r.querySelectorAll('[style]');for(var i=0;i<l.length;i++)corrigeEl(l[i]);}
/* alturas da barra do app (celular) e de rodapés fixos (ex.: Concluir visita do Checklists), para nada ficar por baixo */
var MT=0;function mede(){clearTimeout(MT);MT=setTimeout(function(){try{
  /* elementos "position:fixed" não têm offsetParent: a visibilidade vem do display calculado */
  var vis=function(el){return el&&getComputedStyle(el).display!=='none'?Math.round(el.getBoundingClientRect().height):0;};
  H.style.setProperty('--sx-dock-h',vis(D.getElementById('sx-dock'))+'px');
  H.style.setProperty('--sx-rodape-h',vis(D.querySelector('.barra-fim'))+'px');}catch(e){}},60);}
function inicia(){
  metaCor();abas();varre(D.body);mede();window.addEventListener('resize',mede);
  try{new MutationObserver(function(ms){for(var i=0;i<ms.length;i++){var m=ms[i];
    if(m.type==='attributes')corrigeEl(m.target);else{for(var j=0;j<m.addedNodes.length;j++)varre(m.addedNodes[j]);mede();}}})
    .observe(D.body,{childList:true,subtree:true,attributes:true,attributeFilter:['style']});}catch(e){}
  procuraChart(20);}
if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',inicia);else inicia();
window.SENNA_TEMA={paleta:PAL,remap:remap};
})();
