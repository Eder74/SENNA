/* S.E.N.N.A. · Box de Controle (Controle Físico do CD) · motor único dos módulos cd* e do Pit Wall
   - lê a exportação do Checklist Fácil (uma atividade ou o consolidado com todas as abas), em .xlsx, .xls ou .csv;
   - guarda as cargas em modulos/<módulo>/cargas (substituir ou adicionar), no mesmo formato dos outros módulos;
   - calcula os indicadores. Cada módulo e o Pit Wall usam estas mesmas contas: o número é sempre o mesmo nos dois lugares.
   Regras de não conformidade, severidade (1 a 5) e score: as do consolidado do Controle Físico (abas Notas Metodológicas,
   Parametros_Taxonomia e Matriz de Risco). Aqui não há dado da LDM: tudo vem da base protegida pelo login.
   Documento de motorista (CPF, RG, CNH) nunca é gravado. */
(function(){
'use strict';
const semAc=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const chave=s=>semAc(s).toUpperCase().replace(/[^A-Z0-9]/g,'');
const limpo=s=>s==null?'':String(s).replace(/\s+/g,' ').trim();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=(v,d=0)=>v==null||!isFinite(v)?'—':v.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d});
const pc=(v,d=1)=>v==null||!isFinite(v)?'—':nf(v,d)+'%';
const brl=(v,d=0)=>v==null||!isFinite(v)?'—':(v<0?'−':'')+'R$ '+nf(Math.abs(v),d);
const brlC=v=>v==null||!isFinite(v)?'—':Math.abs(v)>=1e6?(v<0?'−':'')+'R$ '+nf(Math.abs(v)/1e6,2)+' mi':Math.abs(v)>=1e4?(v<0?'−':'')+'R$ '+nf(Math.abs(v)/1e3,1)+' mil':brl(v);
const fD=i=>i?i.slice(8,10)+'/'+i.slice(5,7)+'/'+i.slice(0,4):'—';
const MES=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const mesNome=m=>MES[+m.slice(5,7)-1]+' '+m.slice(0,4),mesCurto=m=>MES[+m.slice(5,7)-1].slice(0,3).toLowerCase()+'/'+m.slice(2,4);
const iso=d=>d.getUTCFullYear()+'-'+String(d.getUTCMonth()+1).padStart(2,'0')+'-'+String(d.getUTCDate()).padStart(2,'0');
const dUTC=i=>new Date(i+'T00:00:00Z');
const maisDias=(i,n)=>iso(new Date(dUTC(i).getTime()+n*864e5));
const maisMeses=(m,n)=>{const t=+m.slice(0,4)*12+(+m.slice(5,7)-1)+n;return Math.floor(t/12)+'-'+String(t%12+1).padStart(2,'0');};
const fimMes=m=>maisDias(maisMeses(m,1)+'-01',-1);
const hojeISO=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const mediana=a=>{a=a.filter(x=>x!=null&&isFinite(x)).sort((x,y)=>x-y);if(!a.length)return null;const m=a.length>>1;return a.length%2?a[m]:(a[m-1]+a[m])/2;};
const conta=(L,f)=>{const m=new Map();for(const x of L){const k=f(x);if(k==null||k==='')continue;m.set(k,(m.get(k)||0)+1);}return [...m.entries()].sort((a,b)=>b[1]-a[1]||String(a[0]).localeCompare(String(b[0]),'pt-BR'));};
const grupos=(L,f)=>{const m=new Map();for(const x of L){const k=f(x);if(k==null||k==='')continue;if(!m.has(k))m.set(k,[]);m.get(k).push(x);}return m;};
const soma=(L,f)=>L.reduce((s,x)=>s+(f(x)||0),0);
const nomeP=s=>limpo(s).toLowerCase().replace(/(^|[\s'’.-])(\p{L})/gu,(m,a,b)=>a+b.toUpperCase()).replace(/ (D[aeo]s?|E) /g,m=>m.toLowerCase());

/* ---------- taxonomia de motivos (aba Parametros_Taxonomia) ---------- */
const CATS={P:'Desvio de procedimento',S:'Segurança e transporte',A:'Avaria e manuseio',I:'Inventário e rastreabilidade',E:'Armazenagem e endereçamento',V:'Validade e qualidade',N:'Sem causa classificada',O:'Outros desvios'};
const TAX=new Map();
[['"SENHOR ENTREGADOR" AUSENTE','"Senhor Entregador" ausente',2,'P'],['AMARRACAO INSEGURA','Amarração insegura',3,'S'],['AVARIA DE EMBALAGEM','Avaria de embalagem',3,'A'],['AVARIA DO PRODUTO','Avaria do produto',4,'A'],
['AVARIA EXTERNA DO VEICULO','Avaria externa do veículo',3,'S'],['AVARIA MOLHADURA','Avaria por molhadura',3,'A'],['AVARIA/VIOLACAO NO BAU','Avaria ou violação no baú',4,'S'],['CAIXA MASTER / MULTIPLAS CAIXAS','Caixa master / múltiplas caixas',3,'A'],
['CODIGO DE BARRAS ILEGIVEL','Código de barras ilegível',4,'I'],['COMBUSTIVEL ABAIXO DE 1/2','Combustível abaixo de 1/2',2,'S'],['DANFE DIVERGENTE NO PALETE','DANFE divergente no palete',5,'I'],['DIVERGENCIA GENERICA REPORTADA','Divergência genérica reportada',2,'P'],
['EMBALAGEM EM MAS CONDICOES','Embalagem em más condições',3,'A'],['EMBALAGEM INADEQUADA','Embalagem inadequada',3,'A'],['EMBALAGEM RASGADA/FURADA/SUJA','Embalagem rasgada, furada ou suja',3,'A'],['EMBALAGEM SUJA','Embalagem suja',2,'A'],
['EMBALAGEM TAMANHO ERRADO','Embalagem de tamanho errado',3,'P'],['EMBALAGEM VAZIA','Embalagem vazia',5,'I'],['ETIQUETA COLADA DE FORMA INCORRETA','Etiqueta colada de forma incorreta',4,'I'],['EXCESSO DE CALCAMENTO(BOLHA)','Excesso de calçamento (bolha)',3,'P'],
['EXCESSO DE FITA','Excesso de fita',2,'O'],['FALTA CALCAMENTO(BOLHA)','Falta de calçamento (bolha)',3,'P'],['FALTA DE ETIQUETA DE LIQUIDO','Falta de etiqueta de líquido',3,'P'],['FALTA DE ETIQUETA DE LIQUIDO / FRAGIL','Falta de etiqueta de líquido / frágil',3,'P'],
['FALTA DE FITA GOMADA/ACRILICA','Falta de fita gomada ou acrílica',3,'P'],['FALTA ITEM DE SEGURANCA','Falta item de segurança',3,'S'],['FALTA PLASTICO BOLHA','Falta de plástico bolha',3,'P'],['FALTA REBAIXAMENTO DA CAIXA','Falta de rebaixamento da caixa',3,'P'],
['FLYER COLADO INADEQUADO','Flyer colado de forma inadequada',2,'O'],['FORA DE POSICAO','Item fora de posição',4,'E'],['INVERSAO DE ETIQUETA','Inversão de etiqueta',5,'I'],['ITEM AVARIADO','Item avariado',4,'A'],['MAPEAMENTO INCORRETO','Mapeamento incorreto',4,'I'],
['MAU ARMAZENAMENTO','Mau armazenamento',4,'E'],['MULTIPLOS CODIGOS DE BARRAS','Múltiplos códigos de barras',4,'I'],['NAO CLASSIFICADO','Sem causa informada',2,'N'],['OUTRO SESMT','Outro (SESMT)',2,'S'],['OUTROS','Outros',2,'O'],['PALETE FORA DE POSICAO','Palete fora de posição',4,'E'],
['PICTOGRAMA INCORRETO','Pictograma incorreto',3,'P'],['PRODUTO FORA DA EMBALAGEM','Produto fora da embalagem',4,'A'],['PRODUTO SEM CODIGO DE BARRAS','Produto sem código de barras',4,'I'],['PRODUTO SEM EAN/COD DO ITEM','Produto sem EAN / código do item',5,'I'],
['PRODUTO SEM EMBALAGEM','Produto sem embalagem',3,'A'],['PRODUTO VENCIDO','Produto vencido',5,'V'],['QUANTIDADE ETIQUETA X FISICO DIVERGENTE','Quantidade: etiqueta × físico divergente',5,'I'],['QUANTIDADE SISTEMICA X FISICO DIVERGENTE','Quantidade: sistema × físico divergente',5,'I'],
['QUEBRA DE PROCESSO','Quebra de processo',5,'P'],['SEM CORDAS/CINTAS/TRAVA PALLET','Sem cordas, cintas ou trava-palete',4,'S'],['VALIDADE ILEGIVEL','Validade ilegível',2,'V'],['VALIDADE PROXIMA 60 DIAS','Validade próxima (60 dias)',3,'V'],['VEICULO NAO APTO PARA CARREGAMENTO','Veículo não apto para carregamento',5,'S'],
['CHECKLIST DE CARREGAMENTO NAO REALIZADO','Checklist de carregamento não realizado',3,'P'],['PALETE SEM STRETCH ADEQUADO','Palete sem stretch adequado',3,'S'],['MERCADORIA MAL ACONDICIONADA NO PALETE','Mercadoria mal acondicionada no palete',3,'A'],['CARGA MAL ACONDICIONADA PARA TRANSPORTE','Carga mal acondicionada para transporte',4,'S']
].forEach(([k,n,s,c])=>TAX.set(chave(k),{k:chave(k),n,s,c}));
const mot=t=>{const k=chave(t);let x=TAX.get(k);if(!x){x={k,n:nomeP(t).replace(/^(.)(.*)$/,(m,a,b)=>a+b.toLowerCase()),s:2,c:'O',novo:true};TAX.set(k,x);}return x;};
const M=t=>chave(t);

/* ---------- leitura de células ---------- */
function data(v){if(v==null||v==='')return null;
  if(v instanceof Date)return isNaN(v)?null:v.getFullYear()+'-'+String(v.getMonth()+1).padStart(2,'0')+'-'+String(v.getDate()).padStart(2,'0');
  if(typeof v==='number')return v>20000&&v<80000?iso(new Date(Date.UTC(1899,11,30)+Math.floor(v)*864e5)):null;
  let m=String(v).trim().match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/);if(m)return m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0');
  m=String(v).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);return m?m[0]:null;}
function hora(v){if(v==null||v==='')return null;if(typeof v==='number'){const s=Math.round((v%1)*86400);return s/60;}
  const m=String(v).match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);return m?+m[1]*60+ +m[2]+(+m[3]||0)/60:null;}
/* "3/4" e "1/2" que o Excel converteu em data (03/04 e 01/02) voltam a ser fração */
const fracao=v=>{if(typeof v==='number'&&v>20000){const d=data(v);return +d.slice(8)+'/'+ +d.slice(5,7);}const d=/^\d{4}-\d{2}-\d{2}/.test(String(v))?String(v):null;return d?+d.slice(8,10)+'/'+ +d.slice(5,7):limpo(v);};
const nao=v=>/^nao\b(?! se aplica)/i.test(semAc(v).trim()),sim=v=>/^sim\b/i.test(semAc(v).trim());
const placaN=v=>semAc(v).toUpperCase().replace(/[^A-Z0-9]/g,'');
const PLACA=/[A-Z]{3}\d[A-Z0-9]\d{2}/;
/* nome sem documento: se o campo trouxe número de documento, fica em branco */
const soNome=v=>{const t=limpo(v);return (t.match(/\d/g)||[]).length>=4?'':nomeP(t);};
const num=v=>{if(typeof v==='number')return v;const t=limpo(v).replace(/\./g,'').replace(',','.');return /^-?\d+(\.\d+)?$/.test(t)?+t:null;};

/* ---------- cabeçalho: ignora colunas "(Excluído em…)" e o número que o Excel põe em nomes repetidos ---------- */
function colunas(h){return h.map((t,i)=>{const s=semAc(t).toLowerCase().replace(/\s+/g,' ').trim();return {i,s,base:s.replace(/\s*\d+$/,''),exc:/excluido em/.test(s)};});}
const acha=(cs,rx)=>{const c=cs.find(c=>!c.exc&&rx.test(c.s));return c?c.i:-1;};
const acham=(cs,rx,comExc)=>cs.filter(c=>(comExc||!c.exc)&&rx.test(c.s)).map(c=>c.i);

/* ================= módulos ================= */
const SVG=p=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>';
const ICO={cdnc:SVG('<path d="M12 3l9.5 17h-19z"/><path d="M12 10v4"/><path d="M12 17v.2"/>'),
 cdemb:SVG('<path d="M3 8l9-5 9 5v9l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v9"/><path d="M7.5 5.5l9 5"/>'),
 cdrec:SVG('<path d="M4 4v16M20 4v16M4 4h16"/><path d="M12 8v7"/><path d="M8.5 12l3.5 3.5 3.5-3.5"/><path d="M4 20h16"/>'),
 cdcofre:SVG('<rect x="3" y="4" width="18" height="15" rx="2"/><circle cx="12" cy="11.5" r="3.5"/><path d="M12 8v1.5M12 13.5V15M8.5 11.5H10M14 11.5h1.5"/><path d="M6 19v2M18 19v2"/>'),
 cdpack:SVG('<path d="M8 3h9l3 3v11H8z"/><path d="M8 7H5v14h11v-4"/><path d="M11.5 8h5M11.5 12h5"/>'),
 cdpaf:SVG('<path d="M4 21V9h7v12"/><path d="M3 9l4.5-5L12 9"/><path d="M11 13h10"/><path d="M15 13v3M19 13v3"/><path d="M3 21h18"/>'),
 cdtransf:SVG('<path d="M2 7h12v9H2z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="6.5" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/><path d="M5 11.5h5M8.5 10l1.8 1.5L8.5 13"/>'),
 pitwall:SVG('<rect x="2.5" y="4" width="19" height="10" rx="1.5"/><path d="M7 14v6M17 14v6M4.5 20h5M14.5 20h5"/><path d="M5.5 11l3-3 2.5 2 3-3.5 4 3"/>')};

const LOCAL_FIXO={cdemb:'Expedição',cdrec:'Recebimento'};
const DEF={};
const base=(cs,r)=>{const g=rx=>{const i=acha(cs,rx);return i<0?null:r[i];};
  const d=data(g(/^data de conclusao/))||data(g(/^data de inicio/)),d0=data(g(/^data de inicio/)),h0=hora(g(/^hora de inicio/)),h1=hora(g(/^hora de conclusao/));
  let du=null;if(d&&d0&&h0!=null&&h1!=null){du=(dUTC(d)-dUTC(d0))/6e4+h1-h0;if(du<0)du=null;}
  return {c:limpo(g(/^codigo$/)),d,h:h0==null?null:Math.round(h0),du:du==null?null:Math.round(du*10)/10,u:limpo(g(/^unidade$/))};};

DEF.cdnc={nome:'Apontamento de Não Conformidade',curto:'Apontamento de NC',rx:/apontamento/,un:'apontamentos',un1:'apontamento',
  desc:'Desvios apontados pela equipe em cada etapa do CD: onde acontecem, qual a causa e quanto é crítico.',
  ind:{n:'Apontamentos críticos',dir:'down',det:'com severidade 4 ou 5, sobre o total de apontamentos',calc:L=>[L.filter(r=>r.sev>=4).length,L.length]},
  avalia:true,todoNC:true,filtros:[['l','Local'],['idt','Identificação']],
  linha(cs,r){const ms=[];acham(cs,/^problema\(s\) identificado/,true).concat(acham(cs,/^qual problema foi identificado/,true)).forEach(i=>{const v=limpo(r[i]);if(v&&!sim(v)&&!nao(v))v.split(';').map(limpo).filter(Boolean).forEach(x=>ms.push(M(x)));});
    const k=[...new Set(ms)];const idt=limpo(r[acha(cs,/^codigo de identificacao/)]);return {a:limpo(r[acha(cs,/^auditor/)]),l:limpo(r[acha(cs,/^local$/)]),m:k.length?k:[M('NAO CLASSIFICADO')],idt:/^(danfe|packlist|sku)$/i.test(idt)?idt:'Outro'};}};
DEF.cdemb={nome:'Controle de Embalagem',curto:'Embalagem',rx:/embalagem/,un:'embalagens auditadas',un1:'embalagem auditada',
  desc:'Qualidade da embalagem na expedição: defeitos por motivo, turno e auditor.',
  ind:{n:'Embalagens conformes',dir:'up',det:'sem defeito, sobre o total auditado',calc:L=>[L.filter(r=>!r.nc).length,L.length]},avalia:true,filtros:[['t','Turno']],
  linha(cs,r){const def=/^com defeito/i.test(limpo(r[acham(cs,/^checklist/).find(i=>/defeito/i.test(limpo(r[i])))??-1]));const mv=limpo(r[acha(cs,/identificacao da divergencia/)]);
    return {a:limpo(r[acha(cs,/^auditor/)]),t:limpo(r[acha(cs,/^turno/)])||limpo(r[acham(cs,/^setor/,true)[0]]),m:def?[M(mv||'OUTROS')]:[]};}};
DEF.cdrec={nome:'Auditoria de Recebimento',curto:'Recebimento',rx:/recebimento/,un:'itens auditados',un1:'item auditado',
  desc:'Conferência dos itens recebidos: quantidade, código de barras, embalagem, amarração e validade, com o custo do cadastro.',
  ind:{n:'Itens conformes',dir:'up',det:'sem nenhum "Não" nas perguntas do checklist, sobre o total auditado',calc:L=>[L.filter(r=>!r.nc).length,L.length]},avalia:true,filtros:[],
  linha(cs,r){const m=[];const n=(rx,t)=>{const i=acha(cs,rx);if(i>=0&&nao(r[i]))m.push(M(t));};
    n(/^quantidade etiqueta/,'QUANTIDADE ETIQUETA X FISICO DIVERGENTE');n(/^quantidade sistem/,'QUANTIDADE SISTEMICA X FISICO DIVERGENTE');n(/^mapeamento/,'MAPEAMENTO INCORRETO');n(/^possui codigo de barras/,'PRODUTO SEM CODIGO DE BARRAS');
    n(/codigo esta legivel/,'CODIGO DE BARRAS ILEGIVEL');n(/apenas com um codigo/,'MULTIPLOS CODIGOS DE BARRAS');n(/apenas uma caixa/,'CAIXA MASTER / MULTIPLAS CAIXAS');n(/produto tem embalagem/,'PRODUTO SEM EMBALAGEM');n(/embalagem em boas/,'EMBALAGEM EM MAS CONDICOES');
    n(/embalagem adequada/,'EMBALAGEM INADEQUADA');n(/pictograma/,'PICTOGRAMA INCORRETO');n(/amarracao/,'AMARRACAO INSEGURA');n(/^esta legivel/,'VALIDADE ILEGIVEL');
    const q=limpo(r[acha(cs,/^quantidade sistem/)]),e=limpo(r[acha(cs,/^quantidade etiqueta/)]);const dq=/\((.+?)\)/.exec(nao(q)?q:nao(e)?e:'');
    return {a:limpo(r[acha(cs,/^auditor/)]),rd:limpo(r[acha(cs,/^recdoc/)]),it:limpo(r[acha(cs,/^item$/)]).replace(/\.0$/,''),m,dq:dq?dq[1]:null};}};
DEF.cdcofre={nome:'Controle do Cofre',curto:'Cofre',rx:/cofre/,un:'aberturas do cofre',un1:'abertura do cofre',
  desc:'Quem retirou o quê, quanto e para qual entrega: movimentação dos itens de alto risco, com o custo do cadastro.',
  ind:{n:'Saídas rastreáveis',dir:'up',det:'linhas de saída com número da entrega ou marcadas como picking por zona (PPZ)',calc:L=>{let ok=0,n=0;for(const r of L)for(const b of r.b)if(b.t==='S'){n++;if(b.e||b.z)ok++;}return [ok,n];}},avalia:false,filtros:[],
  linha(cs,r){const ini=cs.filter(c=>!c.exc&&/^qual auditoria/.test(c.s)).map(c=>c.i);const b=[];
    ini.forEach((p,j)=>{const tp=limpo(r[p]);if(!tp)return;const fim=ini[j+1]??cs.length;const S=/^sa/i.test(tp);const G=[{},{}];const vis={};
      for(let i=p+1;i<fim;i++){const c=cs[i];if(!c||c.exc)continue;const s=c.base;
        const k=/^nome do colaborador/.test(s)?'col':/^descricao do produto/.test(s)?'p':/^ean/.test(s)?'ean':/^quantidade/.test(s)?'q':/^observacao/.test(s)?'o':/^local/.test(s)?'end':/^endereco/.test(s)?'end':/^n.{0,2} da entrega/.test(s)?'ent':null;if(!k)continue;
        const g=k==='ent'||/^endereco/.test(s)?1:/^local/.test(s)?0:(vis[k]=(vis[k]??-1)+1);if(g<2&&!(k in G[g]))G[g][k]=r[i];}
      b.push(blocoCofre(S?'S':'E',G[S?1:0]));});
    return {a:limpo(r[acha(cs,/^prevencao/)]),b,m:[]};}};
function blocoCofre(t,g){let q=num(g.q);let x=0;if(q!=null&&q>=1e5){q=null;x=1;}
  const ent=limpo(g.ent),o=limpo(g.o);const ean=typeof g.ean==='number'?String(Math.round(g.ean)):limpo(g.ean).replace(/\D/g,'');
  const n={t,k:nomeP(g.col),p:limpo(g.p).toLowerCase(),i:ean,q,n:limpo(g.end)};if(/\d{7,}/.test(ent))n.e=ent.match(/\d{7,}/)[0];if(/ppz|pp z|p[ic]+k?\w* (por )?zona|pic zona/i.test(o))n.z=1;if(o)n.o=o;if(x)n.x=1;return n;}
DEF.cdpack={nome:'3ª Via Packlist',curto:'Packlist',rx:/packlist/,un:'cargas conferidas',un1:'carga conferida',
  desc:'Conferência dos carregamentos por transportadora: packlists, placa, tempo de conferência e ocorrências.',
  ind:{n:'Cargas rastreáveis',dir:'up',det:'com packlist identificado e placa em formato válido, sobre o total de cargas',calc:L=>[L.filter(r=>r.pk.length&&r.okp).length,L.length]},avalia:false,filtros:[['tr','Transportadora'],['tp','Tipo de carga']],
  linha(cs,r){const pks=v=>[...new Set(String(v??'').match(/(?<!\d)\d{7}(?!\d)/g)||[])];const ob=limpo(r[acha(cs,/^observacoes/)]),cg=limpo(r[acha(cs,/^adicionar numero da carga/)]);
    /* desde 19/02/2026 o packlist é digitado em Observações e o campo da carga recebe o documento do motorista: só vale o campo da carga quando Observações não tem packlist */
    let pk=pks(ob);if(!pk.length)pk=pks(cg);const pl=placaN(r[acha(cs,/^placa/)]);const cz=acham(cs,/^coluna/).map(i=>limpo(r[i])).filter(Boolean).join(' ');
    const o=limpo((ob+' '+cz).replace(/\d[\d.\/\\,; -]{5,}[\dxX]?/g,' ')).replace(/^[\/.,;\s-]+$/,'');
    return {a:limpo(r[acha(cs,/auditor/)]),tr:limpo(r[acha(cs,/^transportadora/)]).toUpperCase(),tp:nomeP(r[acha(cs,/^tipo de carga/)]),pl:pl.slice(0,14),mo:soNome(r[acha(cs,/^documento do motorista/)]),pk,o:o.slice(0,160),m:[]};}};
DEF.cdpaf={nome:'PAF · Posto de Atendimento Fiscal',curto:'PAF',rx:/\bpaf\b|posto de atendimento/,un:'veículos inspecionados',un1:'veículo inspecionado',
  desc:'Inspeção dos veículos antes do carregamento: aptidão, baú, segurança e abastecimento, por destino e transportadora.',
  ind:{n:'Veículos sem ressalva',dir:'up',det:'aprovados em todos os itens, sobre o total inspecionado',calc:L=>[L.filter(r=>!r.nc).length,L.length]},avalia:true,filtros:[['de','Destino'],['tv','Tipo de veículo']],
  linha(cs,r){const g=rx=>r[acha(cs,rx)];const m=[],ex=[];
    [[/^pneus/,'Pneus'],[/^retrovisores/,'Retrovisores'],[/^parachoque/,'Para-choque'],[/^farois/,'Faróis'],[/^lanternas laterais/,'Lanternas laterais'],[/^lanternas traseiras/,'Lanternas traseiras'],[/possui step/,'Estepe']].forEach(([rx,n])=>{if(nao(g(rx)))ex.push(n);});
    const bau=[];[[/^porta do bau/,'Porta do baú'],[/^lateral do bau/,'Lateral do baú'],[/^piso do bau/,'Piso do baú'],[/^teto do bau/,'Teto do baú']].forEach(([rx,n])=>{if(nao(g(rx)))bau.push(n);});
    if(nao(g(/apto para carregamento/)))m.push(M('VEICULO NAO APTO PARA CARREGAMENTO'));if(bau.length)m.push(M('AVARIA/VIOLACAO NO BAU'));if(ex.length)m.push(M('AVARIA EXTERNA DO VEICULO'));
    if(nao(g(/cordas, cintas/)))m.push(M('SEM CORDAS/CINTAS/TRAVA PALLET'));const sg=limpo(g(/itens de seguranca/));if(sg.split(';').filter(x=>limpo(x)).length<3)m.push(M('FALTA ITEM DE SEGURANCA'));
    const ab=fracao(g(/abastecido/));if(/abaixo/i.test(ab))m.push(M('COMBUSTIVEL ABAIXO DE 1/2'));/* divergência genérica só conta quando nenhum outro item explica a ressalva (regra do consolidado) */
    if(!m.length&&sim(g(/mais alguma divergencia/)))m.push(M('DIVERGENCIA GENERICA REPORTADA'));
    return {a:limpo(r[acha(cs,/^auditor/)]),lt:limpo(g(/^loja\/transportadora/)),de:limpo(g(/^destino/)),tv:fracao(g(/^tipo de veiculo/)).toUpperCase(),pl:placaN(g(/^placa/)).slice(0,14),mo:soNome(g(/^nome do motorista/)),ap:!nao(g(/apto para carregamento/)),lc:sim(g(/veio lacrado/)),ab,ir:ex.concat(bau),sg,m};}};
DEF.cdtransf={nome:'Auditoria de Transferência',curto:'Transferência',rx:/transferencia/,un:'carregamentos auditados',un1:'carregamento auditado',
  desc:'Auditoria do carregamento CD → loja: checklist da operação, stretch, acondicionamento, lacre e correções feitas na hora.',
  ind:{n:'Carregamentos conformes',dir:'up',det:'sem desvio nas 6 perguntas principais, sobre o total auditado',calc:L=>[L.filter(r=>!r.nc).length,L.length]},avalia:true,filtros:[['lj','Loja de destino'],['dc','Doca']],
  linha(cs,r){const g=rx=>r[acha(cs,rx)];const m=[];const n=(rx,t)=>{if(nao(g(rx)))m.push(M(t));};
    n(/apto para carregamento/,'VEICULO NAO APTO PARA CARREGAMENTO');n(/equipamento de seguranca/,'SEM CORDAS/CINTAS/TRAVA PALLET');n(/realizou o checklist/,'CHECKLIST DE CARREGAMENTO NAO REALIZADO');n(/devidamente stretch/,'PALETE SEM STRETCH ADEQUADO');n(/mercadorias estao bem/,'MERCADORIA MAL ACONDICIONADA NO PALETE');n(/^carga esta bem/,'CARGA MAL ACONDICIONADA PARA TRANSPORTE');
    return {a:limpo(r[acha(cs,/^auditor/)]),lj:limpo(g(/^loja$/)),dc:limpo(g(/^doca/)),pl:placaN(g(/^placa/)).slice(0,14),cf:nomeP(g(/conferente da doca/)),pbr:num(g(/palete pbr/)),pds:num(g(/paletes descartaveis/)),lcr:limpo(g(/numero do lacre/)).slice(0,40),cs:sim(g(/stretch foi corrigido/)),cm:sim(g(/correcao foi atendid/)),m};}};
const MODS=['cdnc','cdemb','cdrec','cdcofre','cdpack','cdpaf','cdtransf'];

/* ================= leitura do arquivo ================= */
const IGNORA=/^(dashboard|matriz de risco|base_consolidada|motivos_nc|consulta acessos|como abastecer|power query|registro packlist|parametros_taxonomia|notas metodologicas|_listas)/i;
async function lerArquivo(file,soMod){
  if(!window.XLSX)throw new Error('A biblioteca de planilhas não carregou. Recarregue a página.');
  const buf=new Uint8Array(await file.arrayBuffer());const csv=/\.(csv|txt)$/i.test(file.name);let wb;
  if(csv){let t;try{t=new TextDecoder('utf-8',{fatal:true}).decode(buf);}catch(e){t=new TextDecoder('windows-1252').decode(buf);}wb=XLSX.read(t.replace(/^\ufeff/,''),{type:'string',raw:true});}
  else{const nomes=XLSX.read(buf,{type:'array',bookSheets:true}).SheetNames;wb=XLSX.read(buf,{type:'array',cellFormula:false,cellHTML:false,cellText:false,sheets:nomes.filter(n=>!IGNORA.test(semAc(n)))});}
  const out={mods:{},vol:null,aud:null,abas:[]};let reg=null;
  for(const nome of wb.SheetNames){const ws=wb.Sheets[nome];if(!ws||!ws['!ref'])continue;const A=XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:null,blankrows:false});
    const top=A.slice(0,12).map(l=>(l||[]).map(x=>semAc(x).toLowerCase().trim()));
    let hi=top.findIndex(l=>l.includes('mov_vlr (r$)')||l.some(x=>/^mov_vlr/.test(x))&&l.includes('mes'));
    if(hi>=0){out.vol=lerVolumes(A,hi);out.abas.push(nome);continue;}
    hi=top.findIndex(l=>l.includes('variante')&&l.some(x=>/auditor normalizado/.test(x)));
    if(hi>=0){const i=top[hi].indexOf('variante'),j=top[hi].findIndex(x=>/auditor normalizado/.test(x));out.aud={};A.slice(hi+1).forEach(r=>{if(r[i]!=null&&r[j]!=null){const k=chave(r[i]);if(k)out.aud[k]=limpo(r[j]);}});out.abas.push(nome);continue;}
    hi=top.findIndex(l=>l.includes('tipo de movimento')&&l.some(x=>/^endereco normalizado/.test(x)));
    if(hi>=0){reg=lerRegistroCofre(A,hi);out.abas.push(nome);continue;}
    hi=top.findIndex(l=>l.includes('checklist')&&l.includes('codigo'));if(hi<0)continue;
    const cs=colunas(A[hi]),ic=acha(cs,/^checklist$/);let achou=false;
    for(const r of A.slice(hi+1)){const t=semAc(r[ic]).toLowerCase();if(!t)continue;const m=MODS.find(k=>DEF[k].rx.test(t));if(!m||(soMod&&m!==soMod))continue;achou=true;
      const M0=out.mods[m]||(out.mods[m]={rows:[],inval:0,lidas:0});M0.lidas++;const rec=Object.assign(base(cs,r),DEF[m].linha(cs,r));
      if(!rec.d||rec.d<'2020-01-01'||rec.d>maisDias(hojeISO(),2)){M0.inval++;continue;}
      if(!rec.c)rec.c='s'+chave([rec.d,rec.h,rec.a,rec.u,rec.l||rec.rd||rec.pl||'',rec.it||''].join('|'));M0.rows.push(rec);}
    if(achou)out.abas.push(nome);}
  /* o consolidado guarda no "Registro Cofre" eventos que já saíram da aba bruta: completa pelo código */
  if(reg&&(!soMod||soMod==='cdcofre')){const X=out.mods.cdcofre||(out.mods.cdcofre={rows:[],inval:0,lidas:0});const tem=new Set(X.rows.map(r=>r.c));const f=reg.filter(r=>!tem.has(r.c));X.rows.push(...f);X.compl=f.length;}
  for(const m in out.mods){const X=out.mods[m];const u=new Map();X.rows.forEach(r=>u.set(r.c,r));X.dup=X.rows.length-u.size;X.rows=[...u.values()].sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);X.fora=X.rows.filter(r=>!ehCD(r)).length;
    if(X.rows.length){X.ini=X.rows[0].d;X.fim=X.rows[X.rows.length-1].d;}}
  return out;}
function lerRegistroCofre(A,hi){const h=A[hi].map(x=>semAc(x).toLowerCase().trim()),i=n=>h.findIndex(x=>x.startsWith(n));const c={c:i('codigo'),d:i('data'),h:i('hora'),u:i('unidade'),a:i('responsavel'),t:i('tipo de mov'),k:i('colaborador'),p:i('produto'),e:i('ean'),q:i('quantidade'),n:i('endereco'),s:h.findIndex(x=>/da entrega/.test(x)),o:i('observacao')};
  const m=new Map();for(const r of A.slice(hi+1)){const id=limpo(r[c.c]),d=data(r[c.d]);if(!id||!d)continue;if(!m.has(id))m.set(id,{c:id,d,h:hora(r[c.h])==null?null:Math.round(hora(r[c.h])),du:null,u:limpo(r[c.u]),a:limpo(r[c.a]),b:[],m:[]});
    m.get(id).b.push(blocoCofre(/^sa/i.test(limpo(r[c.t]))?'S':'E',{col:r[c.k],p:r[c.p],ean:r[c.e],q:r[c.q],end:r[c.n],ent:r[c.s],o:r[c.o]}));}
  return [...m.values()];}
function lerVolumes(A,hi){const h=A[hi].map(x=>semAc(x).toLowerCase().trim()),i=rx=>h.findIndex(x=>rx.test(x));const c={mov:i(/^mov_vlr/),pec:i(/^pecas_exp/),rq:i(/recdoc\)_qtd/),rv:i(/recdoc\)_vlr/),ped:i(/^total de pedidos/),pnid:i(/^pnid/),pid:i(/^pid/)},im=h.indexOf('mes');
  const o={};for(const r of A.slice(hi+1)){let m=limpo(r[im]);if(typeof r[im]==='number')m=(data(r[im])||'').slice(0,7);if(!/^\d{4}-\d{2}$/.test(m))continue;const x={};let t=0;for(const k in c){const v=c[k]>=0?r[c[k]]:null;if(typeof v==='number'){x[k]=v;t++;}}if(t)o[m]=x;}return o;}
const ehCD=r=>/^cd\b/i.test(limpo(r.u));

/* ================= base compartilhada ================= */
const TAM=700000;
async function gz(o){const s=new Blob([JSON.stringify(o)]).stream().pipeThrough(new CompressionStream('gzip'));const b=new Uint8Array(await new Response(s).arrayBuffer());let t='';for(let i=0;i<b.length;i+=0x8000)t+=String.fromCharCode.apply(null,b.subarray(i,i+0x8000));return btoa(t);}
async function gun(z){const b=atob(z),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return JSON.parse(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text());}
const F=()=>SENNA.fs(),ref=p=>F().doc(SENNA.base(),'modulos/'+p);
async function doc(p){const s=await F().getDoc(ref(p));return s.exists()?s.data():null;}
const podeEditar=()=>{const p=SENNA.perfil();return !!p&&['piloto','moderador'].includes(p.papel);};
const EST={};  /* módulo -> {cargas,rows,meta} */
const uid=()=>{const p=SENNA.perfil();return (p&&(p.nome||p.email))||'';};
async function carregar(m,forcar){if(EST[m]&&!forcar)return EST[m];
  const [q,meta]=await Promise.all([F().getDocs(F().collection(SENNA.base(),`modulos/${m}/cargas`)),doc(m+'/config/meta')]);
  const cargas=q.docs.map(d=>Object.assign({id:d.id},d.data())).sort((a,b)=>a.quando-b.quando);
  let i=-1;cargas.forEach((c,k)=>{if(c.modo==='substituir')i=k;});cargas.forEach((c,k)=>c.ativa=k>=i);
  const u=new Map();const L=await Promise.all(cargas.filter(c=>c.ativa).map(async c=>{const ps=await Promise.all(Array.from({length:c.partes||0},(_,p)=>F().getDoc(ref(`${m}/cargas/${c.id}/partes/p${p}`))));
    try{return await gun(ps.map(s=>s.exists()?s.data().z:'').join(''));}catch(e){c.erro=true;console.warn('carga ilegível',m,c.id,e);return [];}}));
  L.forEach(R=>R.forEach(r=>u.set(r.c,r)));
  EST[m]={cargas,meta,todas:u.size,rows:derivar(m,[...u.values()])};return EST[m];}
let AUD=null;
async function auditores(forcar){if(AUD&&!forcar)return AUD;try{const d=await doc('pitwall/config/auditores');AUD=d&&d.j?JSON.parse(d.j):{};}catch(e){AUD={};}return AUD;}
const audN=a=>{const k=chave(a);if(!k)return 'Não informado';const x=AUD&&AUD[k];return nomeP(x||(/\d{5,}|@/.test(a)?'Não informado':a));};
function derivar(m,L){const D=DEF[m];return L.filter(ehCD).map(r=>{const x=Object.assign({},r);x.mes=r.d.slice(0,7);x.au=audN(r.a);x.mm=(r.m||[]).map(k=>TAX.get(k)||mot(k));x.nc=x.mm.length>0;x.sev=x.nc?Math.max(...x.mm.map(t=>t.s)):0;
  if(!x.l&&LOCAL_FIXO[m])x.l=LOCAL_FIXO[m];if(m==='cdpack')x.okp=PLACA.test(r.pl||'');x.mod=m;return x;}).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:(a.h||0)-(b.h||0));}
async function gravar(m,{modo,nome,rows}){const id='c'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);const z=await gz(rows),n=Math.ceil(z.length/TAM)||1;
  for(let p=0;p<n;p++)await F().setDoc(ref(`${m}/cargas/${id}/partes/p${p}`),{z:z.slice(p*TAM,(p+1)*TAM)});
  const ds=rows.map(r=>r.d).sort();await F().setDoc(ref(`${m}/cargas/${id}`),{modo,nome:String(nome).slice(0,120),quando:Date.now(),n:rows.length,partes:n,ini:ds[0]||null,fim:ds[ds.length-1]||null,por:uid(),criadoEm:new Date().toISOString()});
  await carregar(m,true);await estado(m);return id;}
async function apagar(m,c){for(let p=0;p<(c.partes||0);p++)await F().deleteDoc(ref(`${m}/cargas/${c.id}/partes/p${p}`));await F().deleteDoc(ref(`${m}/cargas/${c.id}`));}
async function excluir(m,ids){for(const c of EST[m].cargas.filter(c=>ids.includes(c.id)))await apagar(m,c);await carregar(m,true);await estado(m);}
async function estado(m){const E=EST[m],u=E.cargas[E.cargas.length-1];try{await F().setDoc(ref(m+'/config/estado'),{dadosAte:E.rows.length?E.rows[E.rows.length-1].d:null,ultimaCarga:u?new Date(u.quando).toISOString():null,n:E.rows.length,em:new Date().toISOString()});}catch(e){console.warn('estado',e);}}
async function salvarMeta(m,meta){await F().setDoc(ref(m+'/config/meta'),meta?Object.assign({em:new Date().toISOString(),por:uid()},meta):{meta:null,lim:null,em:new Date().toISOString(),por:uid()});EST[m].meta=await doc(m+'/config/meta');}
async function salvarAuditores(o){await F().setDoc(ref('pitwall/config/auditores'),{j:JSON.stringify(o),em:new Date().toISOString(),por:uid()});AUD=o;}
async function volumes(){const d=await doc('pitwall/config/volumes');return (d&&d.meses)||{};}
async function salvarVolumes(o){await F().setDoc(ref('pitwall/config/volumes'),{meses:o,em:new Date().toISOString(),por:uid()});}

/* ---------- cadastro de itens (custo, categoria e curva) ---------- */
let CAD=null;
async function cadastro(){if(CAD)return CAD;try{const b=await gun(await SENNA.embutido('cadastro-produtos'));const c=new Map(),e=new Map();
    for(let k=0;k<b.cod.length;k++){c.set(String(b.cod[k]),k);const n=b.ean&&b.ean[k]?String(b.ean[k]).replace(/\D/g,''):'';if(n&&!e.has(n))e.set(n,k);}
    const it=k=>k==null?null:{cod:b.cod[k],desc:b.desc[k],custo:b.custo&&b.custo[k]>0?b.custo[k]:null,cat:b.cats?b.cats[b.cat[k]]:'',abc:b.abc?b.abc[k]:null};
    CAD={ok:true,cod:x=>it(c.get(String(x))),ean:x=>it(e.get(String(x)))};}
  catch(x){CAD={ok:false,cod:()=>null,ean:()=>null};}return CAD;}
/* curva ABC pelo valor movimentado no período: A até 80%, B até 95%, C o resto */
function curva(L){const t=soma(L,x=>x.v);let ac=0;return L.slice().sort((a,b)=>b.v-a.v).map(x=>{const antes=t?ac/t:0;ac+=x.v;return Object.assign(x,{abc:antes<.8?'A':antes<.95?'B':'C',part:t?x.v/t*100:0});});}

/* ================= período ================= */
const segunda=i=>{const d=dUTC(i).getUTCDay();return maisDias(i,-((d+6)%7));};
function periodo(k,L){if(!k||k==='T'){const a=L&&L.length?L[0].d:'2020-01-01',b=L&&L.length?L[L.length-1].d:hojeISO();return {k:'T',ini:a,fim:b,nome:'Todo o período'};}
  if(/^\d{4}$/.test(k))return {k,ini:k+'-01-01',fim:k+'-12-31',nome:'Acumulado '+k};
  if(/^\d{4}-\d{2}$/.test(k))return {k,ini:k+'-01',fim:fimMes(k),nome:mesNome(k)};
  if(k.startsWith('S:')){const a=k.slice(2);return {k,ini:a,fim:maisDias(a,6),nome:'Semana '+fD(a).slice(0,5)+' a '+fD(maisDias(a,6)).slice(0,5)};}
  if(k.startsWith('P:')){const [,a,b]=k.split(':');return {k,ini:a,fim:b,nome:fD(a)+' a '+fD(b)};}return periodo('T',L);}
const noPer=(L,p)=>L.filter(r=>r.d>=p.ini&&r.d<=p.fim);
function opcoes(L){const ms=[...new Set(L.map(r=>r.mes))].sort().reverse(),as=[...new Set(ms.map(m=>m.slice(0,4)))],ss=[...new Set(L.filter(r=>r.d>=maisDias(L[L.length-1]?.d||hojeISO(),-63)).map(r=>segunda(r.d)))].sort().reverse().slice(0,9);return {ms,as,ss};}
const htmlPeriodo=(L,sel,pers)=>{const o=opcoes(L),op=(v,t)=>`<option value="${v}" ${v===sel?'selected':''}>${esc(t)}</option>`;
  return `<optgroup label="Acumulado">${o.as.map(a=>op(a,'Acumulado '+a)).join('')}${op('T','Todo o período')}</optgroup><optgroup label="Semana">${o.ss.map(s=>op('S:'+s,periodo('S:'+s).nome)).join('')}</optgroup><optgroup label="Mês">${o.ms.map(m=>op(m,mesNome(m))).join('')}</optgroup>${pers?`<optgroup label="Outro">${op('P','Escolher datas…')}</optgroup>`:''}`;};
/* referência: a meta gravada pelo Piloto; sem meta, a média dos 3 meses anteriores ao período (o módulo contra ele mesmo) */
const TOL=10;
const indic=(m,L)=>{const [a,b]=DEF[m].ind.calc(L);return {a,n:b,v:b?a/b*100:null};};
function referencia(m,L,p){const mt=EST[m]&&EST[m].meta,up=DEF[m].ind.dir==='up';
  if(mt&&typeof mt.meta==='number'){const lim=typeof mt.lim==='number'?mt.lim:up?mt.meta-TOL:mt.meta+TOL;return {meta:mt.meta,lim,tipo:'meta',txt:'meta '+pc(mt.meta)};}
  if(p.k==='T')return null;const m0=p.ini.slice(0,7),a=maisMeses(m0,-3)+'-01',b=maisDias(m0+'-01',-1);const x=indic(m,L.filter(r=>r.d>=a&&r.d<=b));if(x.v==null||x.n<20)return null;
  const v=Math.round(x.v*10)/10;return {meta:v,lim:up?Math.max(0,v-TOL):Math.min(100,v+TOL),tipo:'ref',txt:'média dos 3 meses anteriores: '+pc(v)};}
const MINLUZ=10;
/* apagada: sem dado, sem referência ou menos de 10 registros. Sem meta gravada, mais da metade fora do padrão nunca acende verde. */
function luz(m,i,rf){const v=i.v,up=DEF[m].ind.dir==='up';if(v==null)return {cor:'off',n:0,txt:'Sem dado no período'};if(i.n<MINLUZ)return {cor:'off',n:0,txt:`Só ${nf(i.n)} registro${i.n>1?'s':''} no período: pouco para avaliar`};
  if((!rf||rf.tipo!=='meta')&&(up?v<50:v>50))return {cor:'vermelha',n:5,txt:up?`Mais da metade fora do padrão${rf&&v>rf.meta?', mesmo melhor que nos 3 meses anteriores':''}`:`Mais da metade é crítica${rf&&v<rf.meta?', mesmo melhor que nos 3 meses anteriores':''}`};
  if(!rf)return {cor:'off',n:0,txt:'Sem meta e sem 3 meses anteriores para comparar'};
  const gap=up?rf.meta-v:v-rf.meta;if(gap<=0.05)return {cor:'verde',n:5,txt:rf.tipo==='meta'?'Dentro da meta: pista livre':'Igual ou melhor que os 3 meses anteriores: pista livre'};
  const n=Math.max(1,Math.min(5,Math.ceil(gap/Math.abs(rf.meta-rf.lim||TOL)*5)));return {cor:'vermelha',n,gap,txt:`${nf(gap,1)} p.p. ${up?'abaixo':'acima'} da ${rf.tipo==='meta'?'meta':'referência'}`};}

/* ================= desenho: velocímetro e luzes de partida ================= */
const CORZ={ok:'#4DC878',at:'#FEBD01',ruim:'#FF6B6B',nd:'#3A3E49'};
function gauge(o){const min=o.min??0,max=o.max??100,cl=x=>Math.max(min,Math.min(max,x)),fr=x=>(cl(x)-min)/(max-min),cx=120,cy=116,R=92,tx=o.claro?'#1E293B':'#F2F3F5',t2=o.claro?'#64748B':'#B9BBC6';
  const pt=(x,r)=>{const a=Math.PI*(1-fr(x));return [cx+r*Math.cos(a),cy-r*Math.sin(a)];};
  const arc=(a,b,c)=>{if(b-a<1e-6)return '';const p=pt(a,R),q=pt(b,R);return `<path d="M${p[0].toFixed(1)} ${p[1].toFixed(1)} A${R} ${R} 0 0 1 ${q[0].toFixed(1)} ${q[1].toFixed(1)}" stroke="${c}" stroke-width="17" fill="none"/>`;};
  let mk='';for(let i=0;i<=10;i++){const x=min+(max-min)*i/10,p=pt(x,R-13),q=pt(x,R-(i%5?18:23));mk+=`<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" stroke="${t2}" stroke-width="${i%5?1:2}"/>`;if(i%5===0){const s=pt(x,R-34);mk+=`<text x="${s[0].toFixed(1)}" y="${(s[1]+4).toFixed(1)}" text-anchor="middle" font-size="10.5" font-family="Arial" fill="${t2}">${nf(x)}</text>`;}}
  let al='';if(o.alvo!=null){const p=pt(o.alvo,R+13),q=pt(o.alvo,R-9);al=`<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" stroke="${tx}" stroke-width="3"/>`;}
  const g=o.v==null?-90:fr(o.v)*180-90;
  const ag=o.v==null?'':`<g transform="rotate(${g.toFixed(1)} ${cx} ${cy})"><path class="cd-ag" d="M${cx-4} ${cy} L${cx} ${cy-R+26} L${cx+4} ${cy} Z" fill="#FE5000" style="--g:${(-90-g).toFixed(1)}deg"/></g>`;
  return `<svg class="cd-gauge" viewBox="0 0 240 ${o.val?150:128}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(o.aria||'')}">${o.zonas.map(z=>arc(z[0],z[1],z[2])).join('')}${mk}${al}${ag}<circle cx="${cx}" cy="${cy}" r="9" fill="${o.claro?'#0E1014':'#15171C'}" stroke="${tx}" stroke-width="2"/>${o.val?`<text x="120" y="147" text-anchor="middle" font-size="24" font-weight="bold" font-family="Arial" fill="${tx}">${esc(o.val)}</text>`:''}</svg>`;}
function gaugeMod(m,v,rf,o){const up=DEF[m].ind.dir==='up';let min=0,max=100,z=[[0,100,CORZ.nd]];
  if(rf){const a=rf.lim,b=rf.meta;if(up)min=Math.max(0,Math.floor((Math.min(a,v??a)-15)/10)*10);else max=Math.min(100,Math.ceil((Math.max(a,v??a)+15)/10)*10);
    z=up?[[min,a,CORZ.ruim],[a,b,CORZ.at],[b,100,CORZ.ok]]:[[0,b,CORZ.ok],[b,a,CORZ.at],[a,max,CORZ.ruim]];
    /* sem meta e com a própria média fora do aceitável: nada fica verde, igual às luzes */
    if(rf.tipo!=='meta'&&(up?b<50:b>50)){if(up)min=0;else max=100;z=up?[[0,50,CORZ.ruim],[50,100,CORZ.at]]:[[0,50,CORZ.at],[50,100,CORZ.ruim]];}}
  return gauge(Object.assign({v,min,max,zonas:z,alvo:rf?rf.meta:null,aria:DEF[m].ind.n+' '+pc(v)},o||{}));}
function luzes(l,mini){return `<div class="cd-luz ${mini?'mini':''} ${l.cor}" role="img" aria-label="Luzes de partida: ${esc(l.txt)}">${[1,2,3,4,5].map(i=>`<span class="${i<=l.n?'on':''}" style="--i:${i}"><i></i><i></i></span>`).join('')}</div>`;}

/* ================= indicadores de cada módulo ================= */
const T=(t,tom,o)=>Object.assign({t:String(t),tom:tom||''},o||{});
const desvios=L=>L.flatMap(r=>r.mm);
const porMotivo=L=>conta(desvios(L),t=>t.k).map(([k,n])=>({k,n,x:TAX.get(k)}));
const dias=L=>new Set(L.map(r=>r.d)).size;
const tabMot=(L,t)=>{const D=desvios(L);return {t:t||'Motivos do período',cols:[{h:'Motivo'},{h:'Sev.',a:'r'},{h:'Qtd.',a:'r'},{h:'% dos desvios',a:'r'}],rows:porMotivo(L).map(o=>[T(o.x.n),T(o.x.s,o.x.s>=4?'ruim':o.x.s===3?'at':''),T(nf(o.n)),T(pc(o.n/D.length*100))])};};
const gMot=(L,t)=>{const P=porMotivo(L).slice(0,8);return {t:t||'Principais motivos',tipo:'hbar',labels:P.map(o=>o.x.n),series:[{n:'Desvios',v:P.map(o=>o.n),c:P.map(o=>o.x.s>=4?'#FF6B6B':o.x.s===3?'#FEBD01':'#2F8FFF')}],nota:'Vermelho: severidade 4 ou 5. Amarelo: 3. Azul: 1 ou 2.'};};
const gCat=(L,f,t,tipo)=>{const P=conta(L,f).slice(0,10);return {t,tipo:tipo||'hbar',labels:P.map(x=>x[0]),series:[{n:'Qtd.',v:P.map(x=>x[1])}]};};
function tabTaxa(L,f,t,h,min){const R=[...grupos(L,f)].map(([k,g])=>{const nc=g.filter(r=>r.nc).length,m=porMotivo(g)[0];return {k,n:g.length,nc,p:nc/g.length*100,m};}).sort((a,b)=>b.nc-a.nc||b.n-a.n);
  const md=L.length?L.filter(r=>r.nc).length/L.length*100:0;return {t,cols:[{h},{h:'Auditados',a:'r'},{h:'Com desvio',a:'r'},{h:'% com desvio',a:'r'},{h:'Principal motivo'}],rows:R.map(r=>[T(r.k),T(nf(r.n)),T(nf(r.nc)),T(pc(r.p),r.n>=(min||5)&&r.p>md*1.25?'ruim':r.n>=(min||5)&&r.p<md*.75?'ok':''),T(r.m?r.m.x.n:'—')])};}
const PAINEL={
 cdnc(L){const D=desvios(L),cr=L.filter(r=>r.sev>=4).length,sc=L.filter(r=>r.mm.some(t=>t.c==='N')).length,loc=conta(L,r=>r.l),pm=porMotivo(L).find(o=>o.x.c!=='N'),qp=[...grupos(L,r=>r.l)].map(([k,g])=>({k,n:g.length,c:g.filter(r=>r.sev>=4).length,s:g.filter(r=>r.mm.some(t=>t.c==='N')).length,m:porMotivo(g).find(o=>o.x.c!=='N')})).sort((a,b)=>b.n-a.n);
  return {kpis:[{i:'Apontamentos',b:nf(L.length),s:`${nf(dias(L)?L.length/dias(L):0,1)} por dia com registro`},{i:'Desvios',b:nf(D.length),s:'um apontamento pode ter mais de um'},{i:'Críticos',b:nf(cr),s:pc(cr/L.length*100)+' dos apontamentos'},{i:'Sem causa informada',b:pc(sc/L.length*100),s:nf(sc)+' apontamentos',tom:sc/L.length>.2?'ruim':sc?'at':'ok'},{i:'Local com mais casos',b:loc[0]?loc[0][0]:'—',s:loc[0]?pc(loc[0][1]/L.length*100)+' do total':'',txt:1}],
   graf:[gMot(L.filter(r=>r.mm.some(t=>t.c!=='N')),'Principais causas informadas'),{t:'Apontamentos por local',tipo:'hbar',labels:qp.map(x=>x.k),series:[{n:'Críticos',v:qp.map(x=>x.c),c:'#FF6B6B'},{n:'Demais',v:qp.map(x=>x.n-x.c),c:'#2F8FFF'}],stack:1},gCat(D,t=>CATS[t.c],'Natureza dos desvios','donut')],
   tabs:[{t:'Local',cols:[{h:'Local'},{h:'Apont.',a:'r'},{h:'Críticos',a:'r'},{h:'Sem causa',a:'r'},{h:'Principal causa'}],rows:qp.map(x=>[T(x.k),T(nf(x.n)),T(pc(x.c/x.n*100,0),x.n>=5&&x.c/x.n>=.5?'ruim':''),T(pc(x.s/x.n*100,0),x.n>=5&&x.s/x.n>.3?'at':''),T(x.m?x.m.x.n:'—')])},tabMot(L)],
   radio:[pm&&`Causa mais apontada: ${pm.x.n}, com ${nf(pm.n)} registros.`,loc[0]&&`${loc[0][0]} concentra ${pc(loc[0][1]/L.length*100,0)} dos apontamentos.`,sc&&{t:`${nf(sc)} apontamentos (${pc(sc/L.length*100,0)}) estão sem o problema informado.${(()=>{const q=conta(L.filter(r=>r.mm.some(t=>t.c==='N')),r=>r.l)[0];return q&&q[1]/sc>=.9?` ${q[1]===sc?'Todos':pc(q[1]/sc*100,0)+' deles'} em ${q[0]}: conferir se o formulário tem a pergunta de problema para esse local.`:' Sem causa não há plano de ação.';})()}`,tom:sc/L.length>.2?'ruim':'at'}]};},
 cdemb(L){const nc=L.filter(r=>r.nc),pm=porMotivo(L)[0],tt=grupos(L,r=>r.t||'Não informado');const t3=(tt.get('3º Turno')||[]).length;
  return {kpis:[{i:'Embalagens auditadas',b:nf(L.length),s:`${nf(dias(L)?L.length/dias(L):0,1)} por dia com auditoria`},{i:'Com defeito',b:nf(nc.length),s:pc(nc.length/L.length*100)+' do auditado'},{i:'Defeitos críticos',b:nf(L.filter(r=>r.sev>=4).length),s:'severidade 4 ou 5'},{i:'Principal defeito',b:pm?pm.x.n:'—',s:pm?pc(pm.n/nc.length*100)+' dos defeitos':'',txt:1},{i:'3º turno',b:nf(t3),s:pc(t3/L.length*100)+' das auditorias',tom:L.length>=20&&t3/L.length<.05?'ruim':''}],
   graf:[gMot(L),{t:'% com defeito por turno',tipo:'bar',fmt:'p',labels:[...tt.keys()].sort(),series:[{n:'% com defeito',v:[...tt.keys()].sort().map(k=>tt.get(k).filter(r=>r.nc).length/tt.get(k).length*100)}]},gCat(desvios(L),t=>CATS[t.c],'Natureza dos defeitos','donut')],
   tabs:[tabMot(L,'Defeitos'),tabTaxa(L,r=>r.t||'Não informado','Turno','Turno'),tabTaxa(L,r=>r.au,'Auditor','Auditor',20)],
   radio:[pm&&`Defeito nº 1: ${pm.x.n}, ${nf(pm.n)} de ${nf(nc.length)} (${pc(pm.n/nc.length*100,0)}).`,L.length>=20&&t3/L.length<.05&&{t:`O 3º turno ${t3?'fez só '+nf(t3)+' das ':'não fez nenhuma das '}${nf(L.length)} auditorias: é um ponto cego deste controle.`,tom:'ruim'},(()=>{const x=noAux(L);return x})()]};},
 cdrec(L,X){const nc=L.filter(r=>r.nc),rd=new Set(L.map(r=>r.rd).filter(Boolean)),q=L.filter(r=>r.mm.some(t=>/^QUANTIDADE/.test(t.k))),cu=r=>{const c=X.cad.cod(r.it);return c&&c.custo;},qv=q.map(cu).filter(v=>v!=null),au=conta(L,r=>r.au)[0];
  const it=[...grupos(nc,r=>r.it)].map(([k,g])=>{const c=X.cad.cod(k);return {k,n:g.length,c,m:porMotivo(g)[0]};}).sort((a,b)=>b.n-a.n||((b.c&&b.c.custo)||0)-((a.c&&a.c.custo)||0));
  return {kpis:[{i:'Itens auditados',b:nf(L.length),s:`${nf(rd.size)} RecDocs`},{i:'Com desvio',b:nf(nc.length),s:pc(nc.length/L.length*100)+' do auditado'},{i:'Divergência de quantidade',b:nf(q.length),s:['Falta','Sobra'].map(t=>nf(q.filter(r=>r.dq===t).length)+' '+t.toLowerCase()).join(' · '),tom:q.length?'at':'ok'},{i:'Custo unitário dos divergentes',b:qv.length?brlC(soma(qv,v=>v)):'—',s:X.cad.ok?`${nf(qv.length)} de ${nf(q.length)} com custo no cadastro`:'cadastro de itens indisponível'},{i:'RecDocs com desvio',b:nf(new Set(nc.map(r=>r.rd)).size),s:rd.size?pc(new Set(nc.map(r=>r.rd)).size/rd.size*100)+' dos RecDocs':''}],
   graf:[gMot(L),{t:'Itens auditados por auditor',tipo:'hbar',...(()=>{const c=conta(L,r=>r.au).slice(0,8);return {labels:c.map(x=>x[0]),series:[{n:'Itens',v:c.map(x=>x[1])}]};})()},X.cad.ok&&nc.some(r=>X.cad.cod(r.it))?gCat(nc,r=>(X.cad.cod(r.it)||{}).cat||'Fora do cadastro','Desvios por categoria do item'):gCat(desvios(L),t=>CATS[t.c],'Natureza dos desvios','donut')],
   tabs:[{t:'Itens com desvio',cols:[{h:'BSeller'},{h:'Descrição'},{h:'Desvios',a:'r'},{h:'Custo unit.',a:'r'},{h:'Principal motivo'}],rows:it.map(x=>[T(x.k),T(x.c?x.c.desc:'não encontrado no cadastro'),T(nf(x.n),x.n>1?'ruim':''),T(x.c&&x.c.custo?brl(x.c.custo,2):'—'),T(x.m?x.m.x.n:'—')])},tabMot(L),tabTaxa(L,r=>r.au,'Auditor','Auditor',20)],
   radio:[porMotivo(L)[0]&&`Desvio mais frequente: ${porMotivo(L)[0].x.n}, ${nf(porMotivo(L)[0].n)} itens.`,it.filter(x=>x.n>1).length&&{t:`${nf(it.filter(x=>x.n>1).length)} item(ns) com desvio em mais de uma auditoria: tratar com o fornecedor.`,tom:'at'},au&&au[1]/L.length>.6&&{t:`${au[0]} fez ${pc(au[1]/L.length*100,0)} das auditorias: o controle depende de uma pessoa.`,tom:'at'}]};},
 cdcofre(L,X){const B=L.flatMap(r=>r.b.map(b=>({...b,r}))),S=B.filter(b=>b.t==='S'),E=B.filter(b=>b.t==='E'),un=l=>soma(l,b=>b.q),sem=S.filter(b=>!b.e&&!b.z),val=b=>{const c=X.cad.ean(b.i);return c&&c.custo!=null&&b.q!=null?c.custo*b.q:null;},vs=S.map(val).filter(v=>v!=null);
  const it=curva([...grupos(S.filter(b=>b.i.length>=8),b=>b.i)].map(([k,g])=>{const c=X.cad.ean(k);return {k,n:g.length,q:un(g),c,p:conta(g,b=>b.p)[0]?.[0]||'',v:soma(g,b=>val(b)||0)};}));if(!vs.length)it.sort((a,b)=>b.q-a.q);
  const co=[...grupos(S,b=>b.k)].map(([k,g])=>({k,n:g.length,q:un(g),s:g.filter(b=>!b.e&&!b.z).length,v:soma(g,b=>val(b)||0)})).sort((a,b)=>b.n-a.n),alto=S.filter(b=>b.q>=100).length,x=B.filter(b=>b.x).length;
  return {kpis:[{i:'Aberturas do cofre',b:nf(L.length),s:`${nf(dias(L)?L.length/dias(L):0,1)} por dia com registro`},{i:'Unidades retiradas',b:nf(un(S)),s:`${nf(S.length)} linhas de saída`},{i:'Unidades devolvidas',b:nf(un(E)),s:`${nf(E.length)} linhas de entrada`},{i:'Valor retirado',b:vs.length?brlC(soma(vs,v=>v)):'—',s:X.cad.ok?`custo achado em ${pc(S.length?vs.length/S.length*100:0,0)} das saídas`:'cadastro de itens indisponível'},{i:'Saídas sem entrega',b:nf(sem.length),s:S.length?pc(sem.length/S.length*100)+' das saídas':'',tom:sem.length?'ruim':'ok'}],
   graf:[{t:vs.length?'Curva ABC do valor retirado (10 maiores)':'Itens mais retirados (unidades)',tipo:'hbar',fmt:vs.length?'r':'',labels:it.slice(0,10).map(x=>(x.c?x.c.desc:x.p||x.k).slice(0,34)),series:[{n:vs.length?'Valor':'Unidades',v:it.slice(0,10).map(x=>vs.length?x.v:x.q),c:it.slice(0,10).map(x=>!vs.length?'#FE5000':x.abc==='A'?'#FE5000':x.abc==='B'?'#FEBD01':'#2F8FFF')}]},{t:'Aberturas por faixa de horário',tipo:'bar',labels:['0–6h','6–10h','10–14h','14–18h','18–22h','22–24h'],series:[{n:'Aberturas',v:[[0,6],[6,10],[10,14],[14,18],[18,22],[22,24]].map(([a,b])=>L.filter(r=>r.h!=null&&r.h>=a*60&&r.h<b*60).length)}]},{t:'Quem mais retirou (linhas)',tipo:'hbar',labels:co.slice(0,8).map(x=>x.k),series:[{n:'Linhas de saída',v:co.slice(0,8).map(x=>x.n)}]}],
   tabs:[{t:'Itens retirados',cols:[{h:'EAN'},{h:'Descrição'},{h:'Unid.',a:'r'},{h:'Valor',a:'r'},{h:'Curva',a:'r'}],rows:it.map(x=>[T(x.k),T(x.c?x.c.desc:x.p||'—'),T(nf(x.q)),T(x.v?brl(x.v):'—'),T(x.v?x.abc:'—')])},{t:'Colaborador',cols:[{h:'Colaborador'},{h:'Saídas',a:'r'},{h:'Unid.',a:'r'},{h:'Sem entrega',a:'r'},{h:'Valor',a:'r'}],rows:co.map(x=>[T(x.k),T(nf(x.n)),T(nf(x.q)),T(nf(x.s),x.s?'ruim':''),T(x.v?brl(x.v):'—')])}],
   radio:[S.length&&{t:`Para cada linha de entrada há ${E.length?nf(S.length/E.length,0):'nenhuma ou'} ${E.length?'de saída':'saída registrada'}. Sem registrar as entradas não dá para fechar o saldo do cofre.`,tom:S.length>5*E.length?'ruim':'at'},sem.length&&{t:`${nf(sem.length)} saída(s) sem número de entrega e sem marcação PPZ.`,tom:'ruim'},alto&&{t:`${nf(alto)} saída(s) com 100 unidades ou mais: conferir se é volume real ou erro de digitação.`,tom:'at'},x&&{t:`${nf(x)} linha(s) com EAN digitado no campo Quantidade: a quantidade foi desconsiderada.`,tom:'at'}]};},
 cdpack(L){const pk=L.flatMap(r=>r.pk),un=new Set(pk),tr=conta(L,r=>r.tr),md=mediana(L.map(r=>r.du)),sp=L.filter(r=>!r.pk.length).length,pi=L.filter(r=>!r.okp).length,rep=[...conta(pk,x=>x)].filter(x=>x[1]>1).length;
  const oc=[['Seguiu para outra doca ou galpão',/seguiu|deslocou|finalizar o carreg|terminar carreg/i],['Cancelamento',/cancel/i],['Troca de veículo ou carreta',/troca/i],['Transportadora corrigida',/transportadora correta/i],['Atraso no corte',/atras|hor[aá]rio de corte/i],['Lacre informado',/lacre/i],['Doca informada',/\bdoca|\bg[23]\b/i]].map(([n,rx])=>[n,L.filter(r=>rx.test(r.o||'')).length]).filter(x=>x[1]);
  const tt=[...grupos(L,r=>r.tr)].map(([k,g])=>({k,n:g.length,p:new Set(g.flatMap(r=>r.pk)).size,d:mediana(g.map(r=>r.du)),ok:g.filter(r=>r.pk.length&&r.okp).length/g.length*100})).sort((a,b)=>b.n-a.n);
  return {kpis:[{i:'Cargas conferidas',b:nf(L.length),s:`${nf(dias(L)?L.length/dias(L):0,1)} por dia com registro`},{i:'Packlists identificados',b:nf(un.size),s:`${nf(L.length?pk.length/L.length:0,1)} por carga`},{i:'Tempo de conferência',b:md==null?'—':nf(md)+' min',s:'mediana do início ao fim do checklist'},{i:'Sem packlist',b:nf(sp),s:pc(sp/L.length*100)+' das cargas',tom:sp?'at':'ok'},{i:'Placa fora do padrão',b:nf(pi),s:pc(pi/L.length*100)+' das cargas',tom:pi?'at':'ok'}],
   graf:[{t:'Cargas por transportadora',tipo:'hbar',labels:tr.slice(0,10).map(x=>x[0]),series:[{n:'Cargas',v:tr.slice(0,10).map(x=>x[1])}]},{t:'Ocorrências citadas nas observações',tipo:'hbar',labels:oc.map(x=>x[0]),series:[{n:'Cargas',v:oc.map(x=>x[1])}]},gCat(L,r=>r.tp,'Tipo de carga','donut')],
   tabs:[{t:'Transportadora',cols:[{h:'Transportadora'},{h:'Cargas',a:'r'},{h:'Packlists',a:'r'},{h:'Tempo mediano',a:'r'},{h:'Rastreáveis',a:'r'}],rows:tt.map(x=>[T(x.k),T(nf(x.n)),T(nf(x.p)),T(x.d==null?'—':nf(x.d)+' min',md&&x.n>=5&&x.d>md*1.5?'at':''),T(pc(x.ok,0),x.n>=5&&x.ok<95?'ruim':'')])},{t:'Auditor',cols:[{h:'Auditor'},{h:'Cargas',a:'r'},{h:'Tempo mediano',a:'r'}],rows:[...grupos(L,r=>r.au)].map(([k,g])=>[k,g.length,mediana(g.map(r=>r.du))]).sort((a,b)=>b[1]-a[1]).map(x=>[T(x[0]),T(nf(x[1])),T(x[2]==null?'—':nf(x[2])+' min')])}],
   radio:[tr[0]&&`${tr[0][0]} lidera com ${nf(tr[0][1])} cargas (${pc(tr[0][1]/L.length*100,0)}).`,rep&&{t:`${nf(rep)} número(s) de packlist aparecem em mais de uma carga: verificar carga dividida ou digitação repetida.`,tom:'at'},sp&&{t:`${nf(sp)} carga(s) sem packlist identificado: não há como ligar a carga aos pedidos.`,tom:'ruim'}]};},
 cdpaf(L){const na=L.filter(r=>!r.ap),nc=L.filter(r=>r.nc),ir=conta(L.flatMap(r=>r.ir),x=>x),lib=L.filter(r=>r.ap&&r.sev>=4).length,pr=[...grupos(L,r=>r.pl)].map(([k,g])=>({k,n:g.length,x:g.filter(r=>!r.ap).length})).filter(x=>x.x>1);
  return {kpis:[{i:'Veículos inspecionados',b:nf(L.length),s:`${nf(new Set(L.map(r=>r.pl)).size)} placas`},{i:'Não aptos',b:nf(na.length),s:pc(na.length/L.length*100)+' das inspeções',tom:na.length?'ruim':'ok'},{i:'Com alguma ressalva',b:nf(nc.length),s:pc(nc.length/L.length*100)+' das inspeções'},{i:'Chegaram lacrados',b:pc(L.filter(r=>r.lc).length/L.length*100),s:nf(L.filter(r=>r.lc).length)+' veículos'},{i:'Kit de segurança incompleto',b:nf(L.filter(r=>r.mm.some(t=>t.k===M('FALTA ITEM DE SEGURANCA'))).length),s:'extintor, triângulo e macaco'}],
   graf:[gMot(L,'Ressalvas encontradas'),{t:'Itens reprovados no veículo',tipo:'hbar',labels:ir.map(x=>x[0]),series:[{n:'Reprovações',v:ir.map(x=>x[1])}]},gCat(L,r=>r.ab||'Não informado','Abastecimento na chegada','donut')],
   tabs:[tabTaxa(L,r=>r.de,'Destino','Destino'),tabMot(L,'Ressalvas'),tabTaxa(L,r=>r.lt,'Loja / transportadora','Loja / transportadora')],
   radio:[porMotivo(L)[0]&&`Ressalva mais comum: ${porMotivo(L)[0].x.n}, ${nf(porMotivo(L)[0].n)} veículos.`,lib&&{t:`${nf(lib)} veículo(s) aprovados mesmo com ressalva de severidade 4 (baú ou falta de cintas).`,tom:'ruim'},pr.length&&{t:`${nf(pr.length)} placa(s) reprovadas mais de uma vez no período.`,tom:'at'}]};},
 cdtransf(L){const nc=L.filter(r=>r.nc),k=M('CHECKLIST DE CARREGAMENTO NAO REALIZADO'),sc=L.filter(r=>r.m.includes(k)),st=L.filter(r=>r.m.includes(M('PALETE SEM STRETCH ADEQUADO'))),stc=st.filter(r=>r.cs).length;
  const LJ=[...grupos(L,r=>r.lj)].map(([n,g])=>({n,q:g.length,nc:g.filter(r=>r.nc).length,s:g.filter(r=>r.m.includes(k)).length,m:porMotivo(g)[0]})).sort((a,b)=>b.nc-a.nc||b.q-a.q);
  return {kpis:[{i:'Carregamentos auditados',b:nf(L.length),s:`${nf(new Set(L.map(r=>r.lj)).size)} destinos`},{i:'Com desvio',b:nf(nc.length),s:pc(nc.length/L.length*100)+' do auditado'},{i:'Sem checklist da operação',b:nf(sc.length),s:pc(sc.length/L.length*100)+' dos carregamentos',tom:sc.length?'ruim':'ok'},{i:'Stretch corrigido na hora',b:st.length?pc(stc/st.length*100,0):'—',s:`${nf(stc)} de ${nf(st.length)} apontados`},{i:'Paletes PBR',b:nf(soma(L,r=>r.pbr)),s:nf(soma(L,r=>r.pds))+' descartáveis'}],
   graf:[gMot(L,'Desvios no carregamento'),{t:'Carregamentos por loja de destino',tipo:'hbar',labels:LJ.slice().sort((a,b)=>b.q-a.q).slice(0,10).map(x=>x.n),series:[{n:'Com desvio',v:LJ.slice().sort((a,b)=>b.q-a.q).slice(0,10).map(x=>x.nc),c:'#FF6B6B'},{n:'Conformes',v:LJ.slice().sort((a,b)=>b.q-a.q).slice(0,10).map(x=>x.q-x.nc),c:'#4DC878'}],stack:1},gCat(L,r=>r.dc,'Docas mais usadas')],
   tabs:[{t:'Loja de destino',cols:[{h:'Loja'},{h:'Auditados',a:'r'},{h:'Com desvio',a:'r'},{h:'Sem checklist',a:'r'},{h:'Principal desvio'}],rows:LJ.map(x=>[T(x.n),T(nf(x.q)),T(nf(x.nc),x.q>=3&&x.nc/x.q>.4?'ruim':''),T(nf(x.s),x.s?'ruim':''),T(x.m?x.m.x.n:'—')])},tabMot(L,'Desvios'),tabTaxa(L,r=>r.cf,'Conferente da doca','Conferente',5)],
   radio:[sc.length&&{t:(()=>{const lo=sc.filter(r=>!/^outros$/i.test(r.lj)).length,ou=sc.length-lo;return `${nf(sc.length)} carregamento(s) sem o checklist da operação${ou?`, ${nf(ou)} com destino "Outros"`:''}.${lo?` Nos ${nf(lo)} para loja, um litígio com checklist de recebimento válido é procedente.`:''}`;})(),tom:'ruim'},porMotivo(L)[0]&&`Desvio mais frequente: ${porMotivo(L)[0].x.n}, ${nf(porMotivo(L)[0].n)} casos.`,st.length>stc&&{t:`${nf(st.length-stc)} carga(s) seguiram com stretch inadequado sem correção registrada.`,tom:'at'}]};}
};
function noAux(L){const c=conta(L,r=>r.au).filter(x=>x[0]!=='Não informado');const n=L.filter(r=>r.au==='Não informado').length;return n/L.length>.05?{t:`${nf(n)} auditoria(s) sem auditor informado (${pc(n/L.length*100,0)}).`,tom:'at'}:null;}
function painel(m,L,X){if(!L.length)return null;const p=PAINEL[m](L,X);p.radio=p.radio.filter(Boolean).map(x=>typeof x==='string'?{t:x,tom:''}:x);p.graf=p.graf.filter(g=>g&&g.labels.length);return p;}
function mensal(m,L,p,max){const ms=[...new Set(L.map(r=>r.mes))].sort();const fim=p&&p.fim?p.fim.slice(0,7):'9999';const u=ms.filter(x=>x<=fim).slice(-(max||12));return u.map(x=>{const g=L.filter(r=>r.mes===x);return {m:x,n:g.length,...(()=>{const i=indic(m,g);return {v:i.v};})()};});}

/* ================= matriz de risco (mesmo modelo da aba Matriz de Risco) ================= */
const PESOS={f1:.30,f2:.25,f3:.20,f4:.15,f5:.10},MINERR=20;
function matriz(dados,p,uni){const R=MODS.filter(m=>dados[m]&&dados[m].length).map(m=>{const T0=dados[m].filter(r=>!uni||r.u===uni),L=noPer(T0,p),nc=L.filter(r=>r.nc),D=desvios(L),ms=new Set(L.map(r=>r.mes)).size;
    const ult=p.fim<hojeISO()?p.fim.slice(0,7):maisMeses(hojeISO().slice(0,7),-1),q=(a,b)=>T0.filter(r=>r.nc&&r.mes>=a&&r.mes<=b).length,r3=q(maisMeses(ult,-2),ult),a3=q(maisMeses(ult,-5),maisMeses(ult,-3));
    return {m,n:L.length,nc:nc.length,d:D.length,cr:nc.filter(r=>r.sev>=4).length,sevM:nc.length?soma(nc,r=>r.sev)/nc.length:null,ie:DEF[m].avalia&&L.length?D.length/L.length*100:null,ms,fq:ms?nc.length/ms:0,vr:a3?r3/a3-1:null,r3,a3};});
  /* meses do período que já existem na base, contados do primeiro ao último mês com qualquer controle */
  const tm=[...new Set(R.flatMap(x=>noPer(dados[x.m],p).map(r=>r.mes)))].sort();const nm=tm.length?((+tm[tm.length-1].slice(0,4)-+tm[0].slice(0,4))*12+ +tm[tm.length-1].slice(5)-+tm[0].slice(5)+1):1;const mx=Math.max(0,...R.filter(x=>DEF[x.m].avalia).map(x=>x.fq));
  R.forEach(x=>{if(!DEF[x.m].avalia){x.nivel='Consulta';return;}if(x.d<MINERR){x.nivel='Amostra insuficiente';return;}
    x.f1=mx?x.fq/mx*100:0;x.f2=(x.sevM||0)*20;x.f3=x.nc?x.cr/x.nc*100:0;x.f4=x.vr==null?50:Math.max(0,Math.min(100,50+x.vr*100));x.f5=Math.max(0,100-x.ms/nm*100);
    x.score=PESOS.f1*x.f1+PESOS.f2*x.f2+PESOS.f3*x.f3+PESOS.f4*x.f4+PESOS.f5*x.f5;x.nivel=x.score>=70?'Crítico':x.score>=50?'Alto':x.score>=30?'Médio':'Baixo';});
  return R.sort((a,b)=>(b.score??-1)-(a.score??-1));}

/* score pede histórico: período curto (semana, mês, trimestre) usa os 12 meses que terminam nele */
const perMatriz=p=>{if(p.k==='T'||(dUTC(p.fim)-dUTC(p.ini))/864e5>=170)return p;const f=p.fim.slice(0,7);return {k:'M',ini:maisMeses(f,-11)+'-01',fim:p.fim,nome:'12 meses até '+mesNome(f).toLowerCase()};};
window.CD={perMatriz,DEF,MODS,ICO,CATS,TAX,EST,esc,nf,pc,brl,brlC,fD,semAc,chave,nomeP,mesNome,mesCurto,maisDias,maisMeses,hojeISO,conta,grupos,soma,mediana,lerArquivo,ehCD,carregar,auditores,gravar,excluir,estado,salvarMeta,salvarAuditores,volumes,salvarVolumes,cadastro,podeEditar,periodo,noPer,opcoes,htmlPeriodo,indic,referencia,luz,gauge,gaugeMod,luzes,CORZ,painel,mensal,matriz,PESOS,desvios,porMotivo};
})();
