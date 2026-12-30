/* S.E.N.N.A. · camada de acesso para rodar os módulos fora do claude.ai
   - Login com e-mail e senha pelo Firebase Authentication (a senha fica com o Google; a S.E.N.N.A. nunca grava senha).
   - Cada novo acesso nasce "pendente" e só vê dados depois que o moderador aprova.
   - Reproduz a interface window.claude.use(...) que os módulos usam: db, user, downloads e assets.
   - Modo app: barra inferior no celular/tablet, instalação na tela inicial e links abrindo na mesma janela. */
(function(){
  'use strict';
  const FB='https://www.gstatic.com/firebasejs/10.12.2/';
  const me=document.currentScript;
  const MOD=(me&&me.dataset.modulo)||'geral';
  const RAIZ=(me&&me.dataset.raiz)||'../';
  const SEM_DADOS=me&&me.dataset.semDados==='1';
  let fs=null,auth=null,authMod=null,DBF=null,PERFIL=null,UID=null,PERFIL_ANT=null;
  /* "Manter conectado por 30 dias": a escolha é feita logo depois de entrar. Sim = fica salvo neste aparelho até a data;
     Não = o login vale só enquanto o navegador estiver aberto (sessão). Nada de senha é guardado: só a data-limite. */
  const LEMBRAR_K='senna_lembrar_ate',SESS_K='senna_sessao',D30=30*864e5;let PERGUNTAR=false,EXPIROU=false;
  const lg=k=>{try{return localStorage.getItem(k);}catch(e){return null;}},ls=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v);}catch(e){}};
  const sg=k=>{try{return sessionStorage.getItem(k);}catch(e){return null;}},ss=(k,v)=>{try{v==null?sessionStorage.removeItem(k):sessionStorage.setItem(k,v);}catch(e){}};
  let pronto;const READY=new Promise(r=>pronto=r);
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const MODULOS=[
    ['central','Central','M3 10l9-6 9 6v10H3z'],
    ['ajustes','Resultados','M4 19h16M7 16V9m5 7V5m5 11v-4'],
    ['rotativo','Inventários Rotativos','M4 12a8 8 0 0 1 14-5l2-2v6h-6l2-2a5 5 0 1 0 1 6'],
    ['io','Inventário Oficial','M5 4h14v16H5zM8 8h8M8 12h8M8 16h5'],
    ['nal','NAL','M3 7h13v10H3zM16 10h3l2 3v4h-5'],
    ['nfs','NFs Pendentes','M6 3h9l4 4v14H6zM9 12h7M9 16h7'],
    ['checklists','Checklists','M9 11l3 3 8-8M20 12v7H4V5h11'],
    ['pitstop','Pit Stop','M4 20V5h10l-2 4h8v11'],
    ['cadastro','Cadastro de Itens','M4 6h16M4 12h16M4 18h10'],
    ['solicitacao','Solicitação de Ajustes','M6 3h12v18H6zM9 8h6M9 12h6M12 15v4M10 17h4'],
    ['estoque','Estoque','M3 7l9-4 9 4-9 4-9-4zM3 12l9 4 9-4M3 17l9 4 9-4'],
    ['agenda','Agenda','M3 5h18v16H3zM3 10h18M8 3v4M16 3v4'],
    ['litigio','Abertura de Litígio','M3 7h13v10H3zM16 10h3l2 3v4h-5M9 10v3'],
    ['multifilial','ERRO! Devolução Multifilial','M3 9l2-5h14l2 5M4 9v11h16V9M16 14H8M11 11l-3 3 3 3'],
    ['reuniao','Reunião de Indicadores','M3 4h18v12H3zM12 16v4M8 20h8M7 12l3-3 2 2 4-4'],
    ['bo','B.O. Online','M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6zM9 12h6M9 15h4'],
    ['imagens','Solicitação de Imagens','M3 8h3l2-3h8l2 3h3v11H3zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z'],
    /* Box de Controle (Controle Físico do CD): fora das listas de Lojas, Monitoramento, NAL e Fiscal (modsDoPerfil) */
    ['pitwall','Pit Wall','M2.5 5h19v9h-19zM7 14v6M17 14v6M4.5 20h5M14.5 20h5M5.5 11l3-3 2.5 2 3-3.5 4 3'],
    ['cdnc','Apontamento de NC','M12 3l9.5 17h-19zM12 10v4M12 17v.2'],
    ['cdemb','Controle de Embalagem','M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9'],
    ['cdrec','Auditoria de Recebimento','M4 20V4h16v16zM12 8v7M8.5 12l3.5 3.5 3.5-3.5'],
    ['cdcofre','Controle do Cofre','M3 4h18v15H3zM12 15a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM6 19v2M18 19v2'],
    ['cdpack','3ª Via Packlist','M8 3h9l3 3v11H8zM8 7H5v14h11v-4M11.5 8h5M11.5 12h5'],
    ['cdpaf','PAF · Posto Fiscal','M4 21V9h7v12M3 9l4.5-5L12 9M11 13h10M15 13v3M19 13v3M3 21h18'],
    ['cdtransf','Auditoria de Transferência','M2 7h12v9H2zM14 10h4l3 3v3h-7M5 11.5h5M8.5 10l1.8 1.5L8.5 13'],
    ['acessos','Acessos','M4 18a8.5 8.5 0 1 1 16 0M12 16l4-5M12 15.5v2']];   /* só Moderador */

  /* ---------- tela de acesso ---------- */
  const css=`#sx-ov{position:fixed;inset:0;z-index:2147483000;background:#0E1014;display:flex;align-items:center;justify-content:center;padding:20px;font-family:Arial,Helvetica,sans-serif;}
  #sx-ov[hidden]{display:none} #sx-ov.lg #sx-bx{display:none}
  #sx-bx{background:#fff;color:#1E293B;border-radius:14px;width:100%;max-width:380px;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.4)}
  #sx-hd{background:#001A72;color:#fff;padding:18px 20px;border-bottom:6px solid #FE5000;display:flex;gap:12px;align-items:center}
  #sx-hd b.m{background:#FE5000;border-radius:8px;padding:8px 9px;font-size:15px}
  #sx-hd h1{margin:0;font-size:16px} #sx-hd p{margin:2px 0 0;font-size:11.5px;color:#C9D2F0}
  #sx-bd{padding:18px 20px 20px;font-size:14px;line-height:1.5}
  #sx-bd label{display:block;font-size:11.5px;font-weight:bold;color:#001A72;margin:10px 0 4px}
  #sx-bd input{width:100%;box-sizing:border-box;height:42px;border:1px solid #CBD5E1;border-radius:8px;padding:0 10px;font-size:16px}
  #sx-bd button.p{width:100%;margin-top:14px;height:44px;border:none;border-radius:8px;background:#FE5000;color:#fff;font-weight:bold;font-size:15px;cursor:pointer}
  #sx-bd button.p:disabled{opacity:.5}
  #sx-bd a{color:#001A72;font-weight:bold;cursor:pointer;text-decoration:underline}
  #sx-msg{margin-top:10px;font-size:12.5px;min-height:16px} #sx-msg.e{color:#C00000} #sx-msg.o{color:#16A34A}
  #sx-bar{position:fixed;right:10px;bottom:10px;z-index:2147482000;background:#001A72;color:#fff;border-left:4px solid #FE5000;border-radius:8px;padding:6px 10px;font:12px Arial,sans-serif;display:flex;gap:10px;align-items:center;box-shadow:0 4px 14px rgba(0,0,0,.25)}
  #sx-bar a{color:#FFD9C2;font-weight:bold;cursor:pointer;text-decoration:none}`;
  function ui(){if(document.getElementById('sx-ov'))return;const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
    const ov=document.createElement('div');ov.id='sx-ov';ov.innerHTML=`<div id="sx-bx" role="dialog" aria-modal="true" aria-labelledby="sx-t"><div id="sx-hd"><b class="m">LDM</b><div><h1 id="sx-t">S.E.N.N.A.</h1><p>Prevenção de Perdas · Lugar de quem faz</p></div></div><div id="sx-bd">Carregando…</div></div>`;
    document.body.appendChild(ov);ov.classList.add('lg');largada(true);}
  /* qualquer tela de login/aviso tira a largada da frente; enquanto só carrega, fica o carrinho na pista */
  const bd=()=>{const ov=document.getElementById('sx-ov');if(ov)ov.classList.remove('lg');largada(false);return document.getElementById('sx-bd');};
  let LG_QUER=false;
  function largada(on){LG_QUER=on;try{if(window.SENNA_LARGADA){on?SENNA_LARGADA.mostrar(''):SENNA_LARGADA.esconder();}}catch(e){}}
  /* tela de largada e acessórios de evento (gorro de Natal etc.): carregados junto com a camada de acesso */
  [['senna-cursor.js'],['senna-eventos.js'],['senna-largada.js',()=>{if(LG_QUER)largada(true);}]].forEach(([f,cb])=>{const s=document.createElement('script');s.src=RAIZ+'assets/'+f;s.async=false;
    if(cb)s.onload=cb;(document.head||document.documentElement).appendChild(s);});
  const msg=(t,c)=>{const m=document.getElementById('sx-msg');if(m){m.textContent=t;m.className=c||'';}};
  const erroTxt=e=>({'auth/invalid-credential':'E-mail ou senha incorretos.','auth/wrong-password':'E-mail ou senha incorretos.','auth/user-not-found':'E-mail ou senha incorretos.',
    'auth/email-already-in-use':'Este e-mail já tem acesso. Use "Entrar".','auth/weak-password':'A senha precisa ter pelo menos 8 caracteres.',
    'auth/invalid-email':'E-mail inválido.','auth/too-many-requests':'Muitas tentativas. Aguarde alguns minutos.','auth/network-request-failed':'Sem conexão com a internet.'})[e&&e.code]||('Não foi possível concluir ('+((e&&e.code)||e)+').');
  function telaEntrar(){ui();document.getElementById('sx-ov').hidden=false;
    bd().innerHTML=`<b>Entrar</b><label for="sx-e">E-mail</label><input id="sx-e" type="email" autocomplete="username" inputmode="email"><label for="sx-s">Senha</label><input id="sx-s" type="password" autocomplete="current-password">
    <button class="p" id="sx-go">Entrar</button><div id="sx-msg"></div><p style="margin:12px 0 0;font-size:13px">Primeiro acesso? <a id="sx-cad">Solicitar acesso</a> · <a id="sx-esq">Esqueci a senha</a> · <a href="${RAIZ}manual/">Manual da Loja</a></p>`;
    if(EXPIROU){EXPIROU=false;setTimeout(()=>msg('Seus 30 dias de acesso neste aparelho terminaram. Entre de novo.','e'),0);}
    const go=async()=>{const b=document.getElementById('sx-go');b.disabled=true;msg('');PERGUNTAR=true;try{await authMod.setPersistence(auth,authMod.browserLocalPersistence);}catch(e){}
      try{await authMod.signInWithEmailAndPassword(auth,document.getElementById('sx-e').value.trim(),document.getElementById('sx-s').value);}catch(e){PERGUNTAR=false;msg(erroTxt(e),'e');b.disabled=false;}};
    document.getElementById('sx-go').onclick=go;document.getElementById('sx-s').onkeydown=e=>{if(e.key==='Enter')go();};
    document.getElementById('sx-cad').onclick=telaCadastro;
    document.getElementById('sx-esq').onclick=async()=>{const em=document.getElementById('sx-e').value.trim();if(!em){msg('Digite o e-mail acima e clique de novo.','e');return;}
      try{await authMod.sendPasswordResetEmail(auth,em);msg('Se o e-mail tiver acesso, chega um link para criar nova senha.','o');}catch(e){msg(erroTxt(e),'e');}};}
  let NOME_NOVO='';
  function telaCadastro(){bd().innerHTML=`<b>Solicitar acesso</b><label for="sx-n">Nome completo</label><input id="sx-n" autocomplete="name"><label for="sx-e">E-mail corporativo</label><input id="sx-e" type="email" autocomplete="username" inputmode="email">
    <label for="sx-s">Crie uma senha (mínimo 8 caracteres)</label><input id="sx-s" type="password" autocomplete="new-password">
    <button class="p" id="sx-go">Solicitar</button><div id="sx-msg"></div><p style="margin:12px 0 0;font-size:13px">O moderador libera o acesso e define o que você vê. <a id="sx-vol">Voltar</a></p>`;
    document.getElementById('sx-vol').onclick=telaEntrar;
    document.getElementById('sx-go').onclick=async()=>{const n=document.getElementById('sx-n').value.trim(),em=document.getElementById('sx-e').value.trim(),s=document.getElementById('sx-s').value;
      if(n.length<3){msg('Informe o nome.','e');return;}if(s.length<8){msg('A senha precisa ter pelo menos 8 caracteres.','e');return;}
      const b=document.getElementById('sx-go');b.disabled=true;NOME_NOVO=n;
      try{const c=await authMod.createUserWithEmailAndPassword(auth,em,s);try{await authMod.updateProfile(c.user,{displayName:n});}catch(e){}}catch(e){msg(erroTxt(e),'e');b.disabled=false;}};}
  function telaAguardando(st){ui();document.getElementById('sx-ov').hidden=false;
    bd().innerHTML=st==='bloqueado'?`<b>Acesso bloqueado</b><p>O moderador bloqueou este acesso. Fale com a Prevenção de Perdas.</p><a id="sx-out">Sair</a>`
      :st==='removido'?`<b>Acesso removido</b><p>Este usuário foi removido do S.E.N.N.A. Se precisar voltar, fale com a Prevenção de Perdas.</p><a id="sx-out">Sair</a>`
      :`<b>Aguardando liberação</b><p>Seu pedido foi registrado. Assim que o moderador aprovar, esta página abre sozinha.</p><a id="sx-out">Sair</a>`;
    document.getElementById('sx-out').onclick=()=>{ls(LEMBRAR_K,null);authMod.signOut(auth);};}
  function perguntarLembrar(){return new Promise(ok=>{ui();document.getElementById('sx-ov').hidden=false;
    bd().innerHTML=`<b>Manter conectado?</b><p style="margin:6px 0 0">Quer continuar conectado neste aparelho pelos próximos 30 dias?</p>
    <p style="margin:6px 0 0;font-size:12.5px;color:#64748B">Em computador compartilhado (balcão, loja, sala de reunião), escolha <b>Não</b>: o acesso termina quando o navegador fechar.</p>
    <button class="p" id="sx-sim">Sim, manter por 30 dias</button><button class="p" id="sx-nao" style="background:#fff;color:#001A72;border:2px solid #001A72">Não, só nesta sessão</button><div id="sx-msg"></div>`;
    document.getElementById('sx-sim').onclick=()=>{ls(LEMBRAR_K,String(Date.now()+D30));ss(SESS_K,null);ok();};
    document.getElementById('sx-nao').onclick=async()=>{try{await authMod.setPersistence(auth,authMod.browserSessionPersistence);}catch(e){}ls(LEMBRAR_K,null);ss(SESS_K,'1');ok();};
    document.getElementById('sx-sim').focus();});}
  const papelTxt=p=>({moderador:'Moderador',piloto:'Piloto',auditor:'Auditor',leitor:'Leitura',loja:'Lojas',monitoramento:'Monitoramento',nal:'NAL',fiscal:'Fiscal',cd:'Operação CD'}[p]||p);
  /* Auditor: faz checklists e só lê os demais módulos.
     Qualquer acesso aprovado envia o próprio pedido na Solicitação de Ajustes; Lojas (perfil padrão de quem pede acesso) só tem a Solicitação e a Abertura de Litígio. */
  const gravaAqui=()=>PERFIL.papel==='moderador'||PERFIL.papel==='piloto'||(PERFIL.papel==='auditor'&&(MOD==='checklists'||MOD==='agenda'))||MOD==='solicitacao'||MOD==='litigio'||MOD==='imagens'||MOD==='bo'||MOD==='multifilial';
  /* Fiscal (30/12/2026): mesma visão das lojas, pela filial do cadastro, mais as abas Fiscais da Abertura de Litígio e da Multifilial */
  const vistaLoja=p=>p==='loja'||p==='fiscal';const FILIAL_CD=2;
  const soMon=()=>PERFIL&&PERFIL.papel==='monitoramento';
  /* NAL valida os litígios (e consulta o NAL e a Solicitação de Imagens);*/
  const MODS_PAPEL={loja:['solicitacao','litigio','multifilial','imagens','bo'],monitoramento:['imagens','bo'],/* NAL entra pela Central desde 30/12/2026: também confirma a entrada das NFs da Multifilial */
    nal:['central','litigio','nal','multifilial','imagens'],
    /* Operação CD (30/12/2026): só dados do CD (filial 2). NAL e NFs vêm da fatia F2; o Estoque lê só as posições da filial 2 */
    cd:['central','imagens','litigio','multifilial','nal','nfs','estoque']};
  /* Lojas com filial vinculada pelo moderador: também consulta os módulos abaixo, sempre pela fatia da própria filial
     (lojas/F<filial>/..., ver assets/senna-fatias.js). Sem filial no cadastro, fica só com os 4 módulos de pedido. */
  const MODS_LOJA_FILIAL=['central','ajustes','solicitacao','rotativo','nal','pitstop','nfs','io','estoque','litigio','multifilial','imagens','bo'];
  const MODS_LOJA_SEM_FILIAL=['central','solicitacao','litigio','multifilial','imagens','bo'];
  /* Fiscal sem filial (30/12/2026): Box de Solicitações + Box de Resultados com a rede inteira, só navegação. Com filial, fica igual a Lojas. */
  const MODS_FISCAL_REDE=['central','ajustes','rotativo','nal','nfs','io','estoque','solicitacao','litigio','multifilial','imagens','bo'];
  const modsVistaLoja=(papel,filial)=>Number.isInteger(+filial)&&+filial>0?MODS_LOJA_FILIAL:papel==='fiscal'?MODS_FISCAL_REDE:MODS_LOJA_SEM_FILIAL;
  const ABAS_OCULTAS_FISCAL={ajustes:['dados'],rotativo:['parcial','gerador','dados'],nal:['dados'],nfs:['dados'],estoque:['dados'],io:['madrugada','conferir','base'],bo:['monitoramento','lojas']};
  /* abas que o perfil Lojas não vê em cada módulo (mapa de perfis de 21/12/2026). Digitar o endereço da aba também não abre. */
  const ABAS_OCULTAS_LOJA={ajustes:['lojas','cd','lancamentos','dados'],rotativo:['parcial','gerador','dados'],nal:['evolucao','pessoas','dados'],nfs:['mensal','rotas','dados'],estoque:['saude','dados'],io:['madrugada','conferir','base'],bo:['monitoramento','lojas']};
  const ABAS_OCULTAS_CD={nal:['dados'],nfs:['dados'],estoque:['dados']};
  function ocultarAbas(){const L=PERFIL&&(PERFIL.papel==='fiscal'&&!filialDoPerfil()?ABAS_OCULTAS_FISCAL:vistaLoja(PERFIL.papel)?ABAS_OCULTAS_LOJA:PERFIL.papel==='cd'?ABAS_OCULTAS_CD:{})[MOD];if(!L)return;
    const st=document.createElement('style');st.textContent=L.map(x=>`[data-page="${x}"],nav a[href="#${x}"],#page-${x}`).join(',')+'{display:none!important}';document.head.appendChild(st);
    const ini=MOD==='bo'?'nova':MOD==='io'?'rede':'painel',vig=()=>{if(L.includes(location.hash.slice(1)))location.replace('#'+ini);};vig();window.addEventListener('hashchange',vig);}
  const filialDoPerfil=()=>{if(PERFIL&&PERFIL.papel==='cd')return FILIAL_CD;const f=PERFIL&&PERFIL.filial;return Number.isInteger(+f)&&+f>0?+f:null;};
  const modsDoPerfil=()=>PERFIL&&vistaLoja(PERFIL.papel)?modsVistaLoja(PERFIL.papel,PERFIL.filial):MODS_PAPEL[PERFIL&&PERFIL.papel]||null;
  /* o que o usuário Lojas lê da fatia: coleções do módulo (c) e bases embutidas (e). Mesma lista de SENNA_FATIAS.LEITURA. */
  const FATIA_LEITURA={ajustes:{c:['cargas'],e:['ajustes-payload']},rotativo:{c:['cargas'],e:['rotativo-payload']},
    nal:{c:['cargas','form'],e:['nal-payload']},nfs:{c:['cargas','nrs'],e:['nfs-payload']},io:{c:['inventarios','acuracidades','calendario'],e:[]}};
  /* quem enxerga cada módulo: menu do celular e público do módulo Acessos */
  const quemVe=(papel,filial,mod)=>{if(mod==='acessos')return papel==='moderador';if(mod==='reuniao')return ['piloto','moderador'].includes(papel);
    if(vistaLoja(papel))return modsVistaLoja(papel,filial).includes(mod);return !MODS_PAPEL[papel]||MODS_PAPEL[papel].includes(mod);};
  /* contador de acessos: 1 documento por pessoa e dia em acessos/<uid>_<dia>. Grava quem, qual módulo e a hora; nada do conteúdo.
     Recarregar ou voltar ao mesmo módulo em menos de 5 minutos não conta. Com 1 minuto de tela à vista, soma também o uso.
     Página embutida (iframe) e o próprio módulo Acessos não contam. Falha aqui nunca atrapalha o módulo. */
  async function contarAcesso(){try{if(window.top!==window||MOD==='acessos'||!MODULOS.some(m=>m[0]===MOD)||!PERFIL||!fs.increment)return;
      const k='sx_ac_'+UID+'_'+MOD,ag=Date.now();if(ag-(+lg(k)||0)<3e5)return;ls(k,String(ag));
      const d=new Date(),dia=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),ref=fs.doc(DBF,'acessos/'+UID+'_'+dia);
      const quem={uid:UID,dia,nome:String(PERFIL.nome||PERFIL.email||'').slice(0,80),papel:PERFIL.papel,filial:PERFIL.filial||null};
      try{await fs.setDoc(ref,Object.assign({},quem,{m:{[MOD]:{n:fs.increment(1)}},h:{[d.getHours()]:fs.increment(1)}}),{merge:true});}catch(e){ls(k,null);throw e;}
      let s=0;const t=setInterval(()=>{if(document.visibilityState!=='visible')return;s+=5;if(s<60)return;clearInterval(t);
        fs.setDoc(ref,Object.assign({},quem,{m:{[MOD]:{u:fs.increment(1)}}}),{merge:true}).catch(()=>{});},5000);
    }catch(e){console.warn('Acesso não contado:',(e&&e.code)||e);}}
  /* quem está atrelado a uma pessoa da Agenda (tela Usuários) recebe, ao entrar, o aviso de agenda em dia ou pendente */
  function avisoAgenda(){if(window.top!==window||!PERFIL.pessoaAgenda||!['auditor','piloto','moderador'].includes(PERFIL.papel))return;
    const s=document.createElement('script');s.src=RAIZ+'assets/senna-agenda-aviso.js';s.dataset.raiz=RAIZ;document.head.appendChild(s);}
  const lojaFatia=()=>PERFIL&&(vistaLoja(PERFIL.papel)||PERFIL.papel==='cd')&&filialDoPerfil()?filialDoPerfil():null;
  function sair(){ls(LEMBRAR_K,null);ss(SESS_K,null);authMod.signOut(auth).then(()=>location.reload());}
  function barra(){if(document.getElementById('sx-bar'))return;const b=document.createElement('div');b.id='sx-bar';
    b.innerHTML=`<span>${esc(PERFIL.nome||PERFIL.email)} · ${esc(papelTxt(PERFIL.papel))}${lojaFatia()?' · Filial '+lojaFatia():''}</span>${PERFIL.papel==='moderador'?`<a href="${RAIZ}acessos/">Acessos</a><a href="${RAIZ}moderacao/">Usuários</a><a href="${RAIZ}importar/">Importar dados</a>`:''}<a id="sx-sair">Sair</a>`;
    document.body.appendChild(b);document.getElementById('sx-sair').onclick=sair;dock();}

  /* ---------- modo app (celular e tablet) ---------- */
  let instalar=null;
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();instalar=e;const b=document.getElementById('sx-inst');if(b)b.hidden=false;});
  const ico=d=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  function dock(){if(document.getElementById('sx-dock'))return;
    const atual=MODULOS.find(m=>m[0]===MOD);
    const d=document.createElement('nav');d.id='sx-dock';d.setAttribute('aria-label','Navegação do app');
    const inicio='central/';
    d.innerHTML=`<a href="${RAIZ}${inicio}" class="${MOD==='central'?'on':''}">${ico(MODULOS[0][2])}<span>Início</span></a>
      <button type="button" data-sh="mods" class="${MOD!=='central'&&atual?'on':''}">${ico('M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z')}<span>${esc(atual&&MOD!=='central'?atual[1]:'Módulos')}</span></button>
      <button type="button" data-sh="conta">${ico('M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0')}<span>Conta</span></button>`;
    const sh=document.createElement('div');sh.id='sx-sheet';sh.hidden=true;
    document.body.append(d,sh);
    const abrir=t=>{if(!sh.hidden&&sh.dataset.t===t){sh.hidden=true;return;}sh.dataset.t=t;
      sh.innerHTML=t==='mods'?`<div class="sx-h">Módulos</div><div class="sx-grid">${MODULOS.filter(m=>(!modsDoPerfil()||modsDoPerfil().includes(m[0]))&&quemVe(PERFIL&&PERFIL.papel,PERFIL&&PERFIL.filial,m[0])).map(m=>`<a href="${RAIZ}${m[0]}/" class="${m[0]===MOD?'on':''}">${ico(m[2])}<span>${esc(m[1])}</span></a>`).join('')}</div>`
        :`<div class="sx-h">${esc(PERFIL.nome||PERFIL.email)}</div><div class="sx-sub">${esc(PERFIL.email||'')} · ${esc(papelTxt(PERFIL.papel))}</div>
          <div class="sx-list"><a href="${RAIZ}manual/">Manual da Loja</a>${PERFIL.papel==='moderador'?`<a href="${RAIZ}moderacao/">Usuários e acessos</a><a href="${RAIZ}importar/">Importar dados</a>`:''}
          <button type="button" id="sx-inst" ${instalar?'':'hidden'}>Instalar o app neste aparelho</button>
          ${/iphone|ipad|ipod/i.test(navigator.userAgent)&&!navigator.standalone?'<div class="sx-dica">Para instalar no iPhone/iPad: toque em Compartilhar e depois em <b>Adicionar à Tela de Início</b>.</div>':''}
          <button type="button" id="sx-out2" class="sx-sair">Sair</button></div>`;
      sh.hidden=false;
      const bi=document.getElementById('sx-inst');if(bi)bi.onclick=async()=>{if(!instalar)return;instalar.prompt();try{await instalar.userChoice;}catch(e){}instalar=null;bi.hidden=true;};
      const bo=document.getElementById('sx-out2');if(bo)bo.onclick=sair;};
    d.querySelectorAll('[data-sh]').forEach(b=>b.onclick=()=>abrir(b.dataset.sh));
    document.addEventListener('click',e=>{if(!sh.hidden&&!sh.contains(e.target)&&!d.contains(e.target))sh.hidden=true;});
    document.documentElement.classList.add('sx-app');}
  const irPara=h=>{try{if(window.SENNA_LARGADA){SENNA_LARGADA.navegar(h);return;}}catch(e){}location.href=h;};
  /* links entre módulos abrem na mesma janela (no app instalado, nova aba sairia do app) */
  document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]');if(!a||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey)return;
    let u;try{u=new URL(a.getAttribute('href'),location.href);}catch(x){return;}
    if(u.origin===location.origin&&!a.hasAttribute('download')&&!u.pathname.includes('/_blob/')&&a.target&&a.target!=='_self'){e.preventDefault();e.stopPropagation();irPara(u.href);}},true);
  /* window.open para páginas do próprio site também abre na mesma janela */
  const abrirOrig=window.open.bind(window);
  window.open=function(url,alvo,opc){try{const u=new URL(url,location.href);if(u.origin===location.origin&&!u.pathname.includes('/_blob/')){irPara(u.href);return window;}}catch(e){}return abrirOrig(url,alvo,opc);};
  if('serviceWorker' in navigator&&location.protocol==='https:'){window.addEventListener('load',()=>{navigator.serviceWorker.register(RAIZ+'sw.js',{scope:RAIZ}).catch(()=>{});});}

  /* ---------- base de dados no formato que os módulos esperam ---------- */
  const caminho=p=>{const r=String(p).replace(/^\/+|\/+$/g,'');if(SEM_DADOS)return r;
    const f=lojaFatia(),L=FATIA_LEITURA[MOD];if(f&&L&&L.c.includes(r.split('/')[0]))return 'lojas/F'+f+'/m/'+MOD+'/'+r;
    return 'modulos/'+MOD+'/'+r;};
  /* Piloto/Moderador gravou carga, cópia dos litígios, NR, inventário ou calendário: republica as fatias das lojas */
  const RX_FATIA=/^modulos\/(ajustes|rotativo|nal|nfs|io)\/(cargas|form|nrs|inventarios|acuracidades|calendario)\//;
  const aoGravar=path=>{try{if(PERFIL&&['piloto','moderador'].includes(PERFIL.papel)&&RX_FATIA.test(path)&&!/\/partes\//.test(path))agendarFatias(path.split('/')[1]);}catch(e){}};
  const wDoc=s=>({id:s.id,exists:s.exists(),data:()=>s.data(),metadata:s.metadata});
  const wQ=q=>({docs:q.docs.map(wDoc),empty:q.empty,size:q.size,metadata:q.metadata});
  function Q(ref){return {
    where:(f,op,v)=>Q(fs.query(ref,fs.where(f,op,v))),orderBy:(f,d)=>Q(fs.query(ref,fs.orderBy(f,d||'asc'))),limit:n=>Q(fs.query(ref,fs.limit(n))),
    get:async()=>wQ(await fs.getDocs(ref)),
    onSnapshot:(ok,er)=>fs.onSnapshot(ref,q=>ok(wQ(q)),er||(()=>{}))};}
  /* atualização diária (senna-sync.js): avisa quando o módulo leu ou gravou o próprio resumo do Pit Stop */
  const ehResumo=p=>/\/pitstop\/resumo$/.test(p)&&MOD!=='pitstop';
  const marca=(p,k)=>{if(ehResumo(p)){const r=window.__sennaResumo||(window.__sennaResumo={});r[k]=Date.now();}};
  function D(ref){return {id:ref.id,
    get:async()=>{const s=wDoc(await fs.getDoc(ref));marca(ref.path,'lido');return s;},set:async(d,o)=>{marca(ref.path,'gravando');const r=await fs.setDoc(ref,d,o||{});marca(ref.path,'gravado');aoGravar(ref.path);return r;},
    update:async d=>{const r=await fs.updateDoc(ref,d);aoGravar(ref.path);return r;},delete:async()=>{const r=await fs.deleteDoc(ref);aoGravar(ref.path);return r;},
    onSnapshot:(ok,er)=>fs.onSnapshot(ref,s=>ok(wDoc(s)),er||(()=>{}))};}
  function COL(p){const ref=fs.collection(DBF,caminho(p));
    return Object.assign(Q(ref),{doc:id=>D(id?fs.doc(ref,id):fs.doc(ref)),add:async d=>{const r=await fs.addDoc(ref,d);aoGravar(r.path);return {id:r.id};}});}
  /* Pit Stop: a coleção "resumo" junta, ao vivo, o resumo que cada módulo grava em pitstop/resumo.
     Enquanto um módulo ainda não gravou o dele, vale a cópia antiga guardada em modulos/pitstop/resumo. */
  /* [id do resumo no Pit Stop, pasta do módulo que o grava] */
  const RESUMO_VIVO=[['ajustes','ajustes'],['rotativo','rotativo'],['nal','nal'],['nfs','nfs'],['solicitacoes','solicitacao'],['checklists','checklists'],['io','io']];
  function resumoPitStop(){const base={},vivo={};
    const docs=()=>{const ids=new Set([...Object.keys(base),...Object.keys(vivo)]);
      return {docs:[...ids].sort().map(id=>{const d=vivo[id]||base[id];return {id,exists:true,data:()=>d,metadata:{fromCache:false}};}),empty:!ids.size,size:ids.size,metadata:{fromCache:false}};};
    return {
      get:async()=>{const q=await fs.getDocs(fs.collection(DBF,'modulos/pitstop/resumo'));q.docs.forEach(d=>base[d.id]=d.data());
        for(const [m,p] of RESUMO_VIVO){try{const s=await fs.getDoc(fs.doc(DBF,`modulos/${p}/pitstop/resumo`));if(s.exists())vivo[m]=s.data();}catch(e){}}return docs();},
      onSnapshot:(ok,er)=>{const subs=[];
        subs.push(fs.onSnapshot(fs.collection(DBF,'modulos/pitstop/resumo'),q=>{Object.keys(base).forEach(k=>delete base[k]);q.docs.forEach(d=>base[d.id]=d.data());ok(docs());},er||(()=>{})));
        for(const [m,p] of RESUMO_VIVO)subs.push(fs.onSnapshot(fs.doc(DBF,`modulos/${p}/pitstop/resumo`),s=>{if(s.exists())vivo[m]=s.data();else delete vivo[m];ok(docs());},()=>{}));
        return ()=>subs.forEach(u=>u());}};}
  const DB={doc:p=>D(fs.doc(DBF,caminho(p))),collection:p=>(MOD==='pitstop'&&p==='resumo')?resumoPitStop():COL(p)};
  const USER={
    isOwner:async()=>PERFIL.papel==='moderador',canEdit:async()=>PERFIL.papel==='moderador'||PERFIL.papel==='piloto',
    can:async n=>n==='data.write'?gravaAqui():null,
    id:async()=>UID,me:async()=>({id:UID,name:PERFIL.nome||'',email:PERFIL.email||null}),
    profiles:async ids=>{const out={};for(const id of ids||[]){try{const s=await fs.getDoc(fs.doc(DBF,'usuarios/'+id));const d=s.exists()?s.data():{};out[id]={id,name:d.nome||'',email:d.email||null};}catch(e){out[id]={id,name:''};}}return out;},
    search:async()=>[]};
  /* downloads: o arquivo sai sempre com o tipo certo pela extensão. Sem isso o PowerPoint (que por dentro é um zip)
     chegava no celular como "pasta zip" cheia de arquivos pequenos. No iPhone/iPad instalado, abre a tela de compartilhar. */
  const MIME={pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',pdf:'application/pdf',csv:'text/csv;charset=utf-8',txt:'text/plain;charset=utf-8',json:'application/json',
    png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',zip:'application/zip'};
  const DOWNLOADS={save:async({filename,data})=>{const nome=filename||'arquivo';const ext=(nome.split('.').pop()||'').toLowerCase();const tipo=MIME[ext];
    let blob=data instanceof Blob?data:new Blob([data]);if(tipo&&blob.type!==tipo)blob=new Blob([blob],{type:tipo});
    const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    if(ios&&navigator.canShare){try{const f=new File([blob],nome,{type:blob.type||tipo||'application/octet-stream'});
      if(navigator.canShare({files:[f]})){await navigator.share({files:[f],title:nome});return {ok:true};}}catch(e){if(e&&e.name==='AbortError')return {ok:false};}}
    const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=nome;a.type=blob.type;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);return {ok:true};}};
  /* fotos e assinaturas: guardadas no próprio Firestore (sem Firebase Storage), lidas por /_blob/<id> */
  const BLOB_MAX=900000,BLOBS=new Map();
  const blobDoc=id=>fs.doc(DBF,`modulos/${MOD}/_blobs/${id}`);
  const paraDataURL=b=>new Promise((ok,er)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>er(r.error);r.readAsDataURL(b);});
  async function reduzir(blob){if(!/^image\/(jpeg|png|webp)/.test(blob.type||''))return blob;let q=0.82,w=1600;
    for(let i=0;i<4;i++){const img=await createImageBitmap(blob);const k=Math.min(1,w/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);const nb=await new Promise(r=>c.toBlob(r,'image/jpeg',q));if(nb&&nb.size*1.37<BLOB_MAX)return nb;q-=0.15;w=Math.round(w*0.75);}
    return blob;}
  const ASSETS={
    upload:async(blob)=>{let b=blob;if(b.size*1.37>BLOB_MAX)b=await reduzir(b);const url=await paraDataURL(b);
      if(url.length>BLOB_MAX)throw Object.assign(new Error('Arquivo grande demais para guardar.'),{code:'too_large'});
      const id=(crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random()).replace(/-/g,'').slice(0,32);
      await fs.setDoc(blobDoc(id),{d:url,tipo:b.type||'',tamanho:b.size,criadoEm:new Date().toISOString(),por:UID});BLOBS.set(id,url);
      return {id,url,sizeBytes:b.size,contentType:b.type||''};},
    delete:async id=>{BLOBS.delete(id);await fs.deleteDoc(blobDoc(id));},
    list:async()=>{const q=await fs.getDocs(fs.collection(DBF,`modulos/${MOD}/_blobs`));return {assets:q.docs.map(d=>({id:d.id,url:'/_blob/'+d.id,sizeBytes:d.data().tamanho,contentType:d.data().tipo})),usage:{}};}};
  async function urlBlob(id){if(BLOBS.has(id))return BLOBS.get(id);const s=await fs.getDoc(blobDoc(id));const u=s.exists()?s.data().d:'';BLOBS.set(id,u);return u;}
  function trocarBlobs(raiz){if(!DBF)return;(raiz.querySelectorAll?raiz:document).querySelectorAll('img[src*="/_blob/"],a[href*="/_blob/"]').forEach(async el=>{
    const at=el.tagName==='IMG'?'src':'href';const v=el.getAttribute(at)||'';const m=v.match(/\/_blob\/([A-Za-z0-9_-]+)/);if(!m)return;
    el.setAttribute(at,'data:,');try{const u=await urlBlob(m[1]);if(u)el.setAttribute(at,u);}catch(e){}});}
  new MutationObserver(ms=>{if(!PERFIL||PERFIL.status!=='aprovado')return;for(const m of ms){if(m.type==='attributes')trocarBlobs(m.target.parentNode||document);else m.addedNodes.forEach(n=>{if(n.nodeType===1)trocarBlobs(n.parentNode||n);});}})
    .observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['src','href']});

  window.claude={use:async nome=>{await READY;
    if(nome==='db')return DB;if(nome==='user')return USER;if(nome==='downloads')return DOWNLOADS;
    if(nome==='assets')return gravaAqui()?ASSETS:null;
    return null;}};
  /* bases grandes que antes vinham embutidas no HTML: agora ficam no Firestore, protegidas pelo login */
  const T_EMB=700000;
  window.SENNA={modulos:()=>MODULOS,quemVe,pronto:READY,modulo:MOD,perfil:()=>PERFIL,fs:()=>fs,base:()=>DBF,
    embutido:async nome=>{await READY;
      const f=lojaFatia(),fat=f&&Object.values(FATIA_LEITURA).some(L=>L.e.includes(nome));const base=fat?'lojas/F'+f+'/e/'+nome:'embutidos/'+nome;
      try{const m=await fs.getDoc(fs.doc(DBF,base));
        if(!m.exists())throw fat?Object.assign(new Error('Os dados da sua filial ainda não foram publicados. Avise a Prevenção de Perdas.'),{code:'sem-fatia'}):new Error('Dado "'+nome+'" não foi importado. Use Importar dados.');
        let z='';for(let i=0;i<m.data().partes;i++){const p=await fs.getDoc(fs.doc(DBF,base+'/partes/p'+i));z+=p.data().z;}return z;}
      catch(e){if(lojaFatia())avisoLoja(e);throw e;}},
    gravarEmbutido:async(nome,z,extra)=>{await READY;const n=Math.ceil(z.length/T_EMB)||1;let nAnt=0;
      try{const m=await fs.getDoc(fs.doc(DBF,'embutidos/'+nome));if(m.exists())nAnt=m.data().partes||0;}catch(e){}
      for(let i=0;i<n;i++)await fs.setDoc(fs.doc(DBF,`embutidos/${nome}/partes/p${i}`),{z:z.slice(i*T_EMB,(i+1)*T_EMB)});
      await fs.setDoc(fs.doc(DBF,'embutidos/'+nome),Object.assign({partes:n,atualizadoEm:new Date().toISOString(),por:UID},extra||{}));
      for(let i=n;i<nAnt;i++){try{await fs.deleteDoc(fs.doc(DBF,`embutidos/${nome}/partes/p${i}`));}catch(e){}}
      const mf=Object.keys(FATIA_LEITURA).find(k=>FATIA_LEITURA[k].e.includes(nome));if(mf)agendarFatias(mf);return n;},
    /* publica agora as fatias das lojas (todos os módulos ou os listados). forcar=true regrava tudo. */
    /* tela Usuários: o Firebase manda à própria pessoa o link para criar outra senha; ninguém aqui vê ou define a senha dela */
    linkSenha:async em=>{await READY;if(!PERFIL||PERFIL.papel!=='moderador')throw new Error('Só o moderador envia o link.');await authMod.sendPasswordResetEmail(auth,em);},
    publicarFatias:async(mods,opt)=>{await READY;return publicarFatias(mods,opt);},
    filial:()=>lojaFatia(),
    /* pessoas da mesma filial (Lojas, Fiscal ou Operação CD): o histórico de pedidos é da filial, não de cada usuário.
       Vem sempre com a própria pessoa; sem filial, ou se a leitura falhar, é só ela. A Solicitação de Imagens não usa: lá é pessoal. */
    equipe:()=>EQUIPE_P||(EQUIPE_P=(async()=>{await READY;const eu={id:UID,nome:PERFIL.nome||''},f=lojaFatia();if(!f)return [eu];
      try{const cd=PERFIL.papel==='cd',q=await fs.getDocs(fs.query(fs.collection(DBF,'usuarios'),cd?fs.where('papel','==','cd'):fs.where('filial','==',f)));
        return [eu,...q.docs.map(d=>({id:d.id,p:d.data()})).filter(x=>x.id!==UID&&(cd||vistaLoja(x.p.papel))).map(x=>({id:x.id,nome:x.p.nome||''}))];}
      catch(e){console.warn('Histórico da filial indisponível, mostrando só o seu:',(e&&e.code)||e);return [eu];}})())};
  let EQUIPE_P=null;

  /* ---------- fatias por filial (perfil Lojas) ---------- */
  let FATIAS_P=null;
  const carregarFatias=()=>FATIAS_P||(FATIAS_P=new Promise((ok,er)=>{if(window.SENNA_FATIAS)return ok(window.SENNA_FATIAS);
    const s=document.createElement('script');s.src=RAIZ+'assets/senna-fatias.js';s.onload=()=>ok(window.SENNA_FATIAS);s.onerror=()=>{FATIAS_P=null;er(new Error('senna-fatias.js não carregou'));};document.head.appendChild(s);}));
  let FAT_PEND=new Set(),FAT_T=null,FAT_RODANDO=null;
  function avisoFatias(txt,ok){let a=document.getElementById('sx-fat');if(!txt){if(a)a.remove();return;}
    if(!a){a=document.createElement('div');a.id='sx-fat';a.setAttribute('role','status');
      a.style.cssText='position:fixed;left:10px;bottom:10px;z-index:2147482000;background:#0E1014;color:#fff;border:1px solid #FE5000;border-radius:8px;padding:6px 10px;font:12px Arial,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.35)';document.body.appendChild(a);}
    a.textContent=txt;if(ok)setTimeout(()=>{if(a.textContent===txt)a.remove();},6000);}
  function agendarFatias(mod){FAT_PEND.add(mod);clearTimeout(FAT_T);avisoFatias('Dados das lojas: atualização pendente…');FAT_T=setTimeout(()=>{const ms=[...FAT_PEND];FAT_PEND.clear();publicarFatias(ms).catch(()=>{});},6000);}
  async function publicarFatias(mods,opt){if(!PERFIL||!['piloto','moderador'].includes(PERFIL.papel))throw new Error('Só Piloto ou Moderador publica os dados das lojas.');
    while(FAT_RODANDO){try{await FAT_RODANDO;}catch(e){}}
    FAT_RODANDO=(async()=>{avisoFatias('Publicando os dados das lojas… não feche esta página.');
      try{const F=await carregarFatias();const r=await F.publicar(fs,DBF,mods,Object.assign({uid:UID},opt||{}));avisoFatias('Dados das lojas atualizados.',true);return r;}
      catch(e){avisoFatias('Dados das lojas NÃO atualizados ('+((e&&e.code)||(e&&e.message)||e)+'). Use Usuários › Publicar dados das lojas.');throw e;}})();
    try{return await FAT_RODANDO;}finally{FAT_RODANDO=null;}}
  window.addEventListener('beforeunload',e=>{if(FAT_RODANDO||FAT_PEND.size){e.preventDefault();e.returnValue='';}});

  /* Lojas: aviso fixo no topo explicando por que os dados da filial não abriram (em vez de só "não foi possível abrir a base") */
  function avisoLoja(e){if(document.getElementById('sx-avl'))return;const c=e&&e.code;
    const t=c==='permission-denied'?'O Firebase negou a leitura dos dados da sua filial. A Prevenção precisa publicar as regras novas do Firestore (firestore.rules).'
      :c==='sem-fatia'?'Os dados da sua filial ainda não foram publicados. A Prevenção precisa clicar em Usuários › Publicar dados das lojas.'
      :'Não foi possível abrir os dados da sua filial ('+(c||(e&&e.message)||e)+').';
    const a=document.createElement('div');a.id='sx-avl';a.setAttribute('role','alert');
    a.style.cssText='position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:2147482500;max-width:92vw;background:#7F1D1D;color:#fff;border:1px solid #FCA5A5;border-radius:10px;padding:10px 14px;font:13px/1.4 Arial,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.4)';
    a.textContent=t+' Filial '+lojaFatia()+'.';document.body.appendChild(a);}
  /* Central: cada perfil vê só os cards dos módulos que pode abrir */
  function filtrarCentral(){if(MOD!=='central'||!PERFIL||!['loja','fiscal','cd','nal'].includes(PERFIL.papel))return;const ok=modsDoPerfil()||[];
    const aplica=()=>{const g=document.getElementById('grid');if(!g)return;let n=0;
      g.querySelectorAll('.mod').forEach(el=>{const h=el.getAttribute('href')||'';const m=(h.match(/\.\.\/([a-z]+)\//)||[])[1];
        const vale=m&&ok.includes(m);el.hidden=!vale;el.style.display=vale?'':'none';if(vale)n++;});
      g.querySelectorAll('.box-sec').forEach(b=>{const tem=[...b.querySelectorAll('.mod')].some(el=>el.style.display!=='none');b.hidden=!tem;b.style.display=tem?'':'none';});
      const sa=document.getElementById('sAtivos');if(sa)sa.textContent=n;const sb=document.getElementById('sBreve');if(sb&&sb.parentElement)sb.parentElement.style.display='none';};
    aplica();setTimeout(aplica,800);setTimeout(aplica,2500);}
  /* Lojas: filtro de loja travado na própria filial (os dados já vêm só da filial; isto evita mostrar as outras lojas zeradas) */
  const TRAVA={ajustes:['fLoja'],rotativo:['fLoja'],nal:['fLoja'],nfs:['fFil'],pitstop:['pdfLoja']},TRAVA_DIST={ajustes:'fDist',rotativo:'fDist',nal:'fDist',nfs:'fDist',pitstop:'pdfDist'};
  function travarFiltros(){const f=lojaFatia();if(!f||!TRAVA[MOD])return;
    const aplica=()=>{for(const id of TRAVA[MOD]){const s=document.getElementById(id);if(!s||!s.options.length)continue;
        const o=[...s.options].find(o=>o.value===String(f)||o.value==='F'+f);if(!o)continue;
        if(s.value!==o.value){const dd=document.getElementById(TRAVA_DIST[MOD]);if(dd&&dd.value){dd.value='';dd.dispatchEvent(new Event('change',{bubbles:true}));}
          s.value=o.value;s.dispatchEvent(new Event('change',{bubbles:true}));}
        s.disabled=true;s.title='Filtro travado na sua filial';}
      const dd=document.getElementById(TRAVA_DIST[MOD]);if(dd){dd.disabled=true;}};
    setInterval(aplica,1200);aplica();}

  /* ---------- início ---------- */
  async function iniciar(){
    const cfg=window.SENNA_FIREBASE_CONFIG;
    if(!cfg||!cfg.projectId||/COLE_AQUI/.test(cfg.projectId)){bd().innerHTML='<b>Configuração pendente</b><p>Preencha <code>assets/firebase-config.js</code> com os dados do projeto Firebase.</p>';return;}
    const appMod=await import(FB+'firebase-app.js');authMod=await import(FB+'firebase-auth.js');fs=await import(FB+'firebase-firestore.js');
    const app=appMod.initializeApp(cfg);auth=authMod.getAuth(app);auth.languageCode='pt-BR';   /* e-mail de troca de senha em português */DBF=fs.getFirestore(app);
    let parar=null;
    authMod.onAuthStateChanged(auth,async u=>{if(parar){parar();parar=null;}
      if(!u){PERFIL=null;telaEntrar();return;}
      if(PERGUNTAR){PERGUNTAR=false;await perguntarLembrar();}
      else if(!sg(SESS_K)){const ate=+lg(LEMBRAR_K)||0;
        if(!ate)ls(LEMBRAR_K,String(Date.now()+D30));          /* quem já estava conectado antes desta opção: conta 30 dias a partir de agora */
        else if(Date.now()>ate){ls(LEMBRAR_K,null);EXPIROU=true;await authMod.signOut(auth);return;}}
      UID=u.uid;const ref=fs.doc(DBF,'usuarios/'+u.uid);
      try{const s=await fs.getDoc(ref);
        if(!s.exists())await fs.setDoc(ref,{nome:NOME_NOVO||u.displayName||'',email:u.email,status:'pendente',papel:'loja',criadoEm:new Date().toISOString()});
      }catch(e){bd().innerHTML='<b>Erro</b><p>'+esc(e.message||e)+'</p>';return;}
      parar=fs.onSnapshot(ref,s=>{const d=s.data();if(!d)return;const antes=PERFIL&&PERFIL.status;PERFIL=d;
        if(d.status!=='aprovado'){if(antes==='aprovado'){location.reload();return;}telaAguardando(d.status);return;}
        if(antes&&antes!=='aprovado'){location.reload();return;}
        if(antes==='aprovado'){if(PERFIL_ANT&&(PERFIL_ANT.papel!==d.papel||PERFIL_ANT.filial!==d.filial))location.reload();return;}
        PERFIL_ANT={papel:d.papel,filial:d.filial};
        if(vistaLoja(d.papel)&&!modsDoPerfil().includes(MOD)){location.replace(RAIZ+'central/');return;}
        if(d.papel==='cd'&&!modsDoPerfil().includes(MOD)){location.replace(RAIZ+'central/');return;}
        if(d.papel==='monitoramento'&&!['imagens','bo'].includes(MOD)){location.replace(RAIZ+'imagens/#fila');return;}
        if(d.papel==='nal'&&!modsDoPerfil().includes(MOD)){location.replace(RAIZ+'litigio/#nal');return;}
        document.getElementById('sx-ov').hidden=true;largada(false);barra();trocarBlobs(document);ocultarAbas();pronto();travarFiltros();filtrarCentral();contarAcesso();avisoAgenda();});
    });}
  const go=()=>{ui();iniciar().catch(e=>{bd().innerHTML='<b>Erro ao iniciar</b><p>'+esc(e.message||e)+'</p>';});};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();
