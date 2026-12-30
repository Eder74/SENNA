/* S.E.N.N.A. · Confirmação de entrada da NF (30/12/2026), usada na Abertura de Litígio e na ERRO! Devolução Multifilial.
   Cada clique vira um registro novo em modulos/<módulo>/ent, com pessoa, perfil, filial e o horário do servidor do Firebase.
   A regra do Firestore só deixa CRIAR: ninguém altera nem apaga, nem o Moderador. A situação é sempre o último registro daquela NF.
   A chave leva número e série: se a NF for corrigida depois, a entrada precisa ser confirmada de novo.
   Confirma ou desfaz: a filial destino da NF, o NAL e o Moderador. */
(function(){
  'use strict';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const PAP={loja:'Lojas',cd:'Operação CD',nal:'NAL',fiscal:'Fiscal',moderador:'Moderador'};
  const EV=new Map();   /* id do registro -> registro */
  const hora=e=>e.ts&&e.ts.toMillis?e.ts.toMillis():Date.parse(e.em)||0;
  const p2=n=>String(n).padStart(2,'0');
  const fDH=t=>{const d=new Date(t);return p2(d.getDate())+'/'+p2(d.getMonth()+1)+'/'+d.getFullYear()+' '+p2(d.getHours())+':'+p2(d.getMinutes());};
  const chave=(nf,serie)=>String(nf)+'-'+String(serie);
  const historico=id=>[...EV.values()].filter(e=>e.id===String(id)).sort((a,b)=>hora(a)-hora(b));
  /* último registro da NF: {ok,t,nome,papel} */
  function estado(id,k){const L=historico(id).filter(e=>e.k===k),u=L[L.length-1];return u?{ok:u.acao==='confirmou',t:hora(u),nome:u.nome||'',papel:u.papel,obs:u.obs||''}:{ok:false};}
  const quem=e=>`${esc(e.nome||'sem nome')} (${esc(PAP[e.papel]||e.papel)}${e.fil?', filial '+esc(e.fil):''})`;
  const logTxt=id=>historico(id).map(e=>`${fDH(hora(e))} · ${e.nome||'sem nome'} (${PAP[e.papel]||e.papel}${e.fil?', filial '+e.fil:''}) ${e.acao==='confirmou'?'confirmou a entrada da':'desfez a confirmação da'} NF ${e.k.replace('-','/')}${e.obs?': '+e.obs:''}`);
  const perfil=()=>(window.SENNA&&SENNA.perfil&&SENNA.perfil())||{};
  const pode=dest=>{const p=perfil().papel;return p==='nal'||p==='moderador'||(!!dest&&SENNA.filial()===dest);};
  function assinar(mod,filtros,cb){const fs=SENNA.fs(),col=fs.collection(SENNA.base(),'modulos/'+mod+'/ent');
    (filtros&&filtros.length?filtros.map(f=>fs.query(col,fs.where(...f))):[col]).forEach(q=>fs.onSnapshot(q,s=>{s.docs.forEach(d=>EV.set(d.id,d.data()));cb();},
      e=>console.warn('Confirmações de entrada indisponíveis:',(e&&e.code)||e)));}
  async function gravar(mod,o){const fs=SENNA.fs(),P=perfil(),eu=await (await window.claude.use('user')).me();
    const d={...o.extra,id:String(o.id),k:o.k,acao:o.acao,obs:o.obs||'',por:eu.id,nome:P.nome||eu.name||'',papel:P.papel,fil:SENNA.filial()||null,em:new Date().toISOString(),ts:fs.serverTimestamp()};
    const r=await fs.addDoc(fs.collection(SENNA.base(),'modulos/'+mod+'/ent'),d);EV.set(r.id,{...d,ts:null});}
  /* L: [{k,rot,dest,destTxt}] · bloco da ficha com uma caixa por NF e o log completo */
  function html(id,L){const H=historico(id);
    return `<div class="ent"><h3 class="etp">Entrada da NF <small>filial destino, NAL ou Moderador</small></h3>${L.map(x=>{const e=estado(id,x.k),po=pode(x.dest);
      return `<div class="ent-l ${e.ok?'ok':''}" data-k="${esc(x.k)}">${e.ok
        ?`<div><b>NF ${esc(x.rot)}: entrada confirmada em ${esc(x.destTxt)}</b><div class="carga">${fDH(e.t)} · por ${esc(e.nome||'sem nome')} (${esc(PAP[e.papel]||e.papel)})${e.obs?' · '+esc(e.obs):''}</div></div>${po?'<button type="button" class="btn sm" data-ent="abre">Desfazer</button><div class="ent-m" hidden><label class="f">Por que desfazer?<input data-obs maxlength="200" autocomplete="off" placeholder="Ex.: confirmada na NF errada"></label><button type="button" class="btn no" data-ent="desfez">Desfazer confirmação</button></div>':''}`
        :po?`<label class="chk"><input type="checkbox" data-ok> <span>Confirmo que a NF <b>${esc(x.rot)}</b> deu entrada em <b>${esc(x.destTxt)}</b></span></label><div class="ent-m"><label class="f">Observação (opcional)<input data-obs maxlength="200" autocomplete="off"></label><button type="button" class="btn pri" data-ent="confirmou" disabled>Confirmar entrada</button></div>`
        :`<div>NF <b>${esc(x.rot)}</b>: aguardando ${esc(x.destTxt)}, o NAL ou o Moderador confirmar a entrada.</div>`}</div>`;}).join('')}
      ${H.length?`<p class="log"><b>Registro das confirmações</b><br>${H.map(e=>`${fDH(hora(e))} · ${quem(e)} ${e.acao==='confirmou'?'confirmou a entrada da':'<b>desfez</b> a confirmação da'} NF ${esc(e.k.replace('-','/'))}${e.obs?': '+esc(e.obs):''}`).join('<br>')}</p>`:''}</div>`;}
  /* liga os cliques do bloco; depois(acao) roda após gravar; aviso(txt) mostra mensagem */
  function ligar(raiz,mod,id,extra,aviso,depois){const B=raiz.querySelector('.ent');if(!B)return;
    B.addEventListener('change',e=>{if('ok' in e.target.dataset)e.target.closest('.ent-l').querySelector('[data-ent=confirmou]').disabled=!e.target.checked;});
    B.addEventListener('click',async e=>{const b=e.target.closest('[data-ent]');if(!b)return;const l=b.closest('.ent-l'),ac=b.dataset.ent;
      if(ac==='abre'){b.hidden=true;l.querySelector('.ent-m').hidden=false;l.querySelector('[data-obs]').focus();return;}
      const obs=l.querySelector('[data-obs]').value.trim();if(ac==='desfez'&&obs.length<5){aviso('Escreva o motivo para desfazer a confirmação.');l.querySelector('[data-obs]').focus();return;}
      b.disabled=true;try{await gravar(mod,{id,k:l.dataset.k,acao:ac,obs,extra});aviso(ac==='confirmou'?'Entrada confirmada e registrada no seu nome.':'Confirmação desfeita e registrada no seu nome.');depois(ac);}
      catch(x){b.disabled=false;aviso(x&&x.code==='permission-denied'?'O Firebase negou: só a filial destino, o NAL ou o Moderador confirmam. Se for o seu caso, a Prevenção precisa publicar as regras novas.':'Não foi possível gravar ('+((x&&x.code)||'erro')+').');}});}
  const st=document.createElement('style');st.textContent='.ent-l{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center;justify-content:space-between;border:2px solid var(--laranja,#FE5000);border-radius:12px;padding:12px 14px;margin-bottom:8px}.ent-l.ok{border-color:var(--ok)}.ent-l .chk{flex-basis:100%;display:flex;gap:10px;align-items:center;cursor:pointer}.ent-l .chk input{width:24px;height:24px;min-height:0;flex:none;accent-color:var(--laranja,#FE5000)}.ent-m{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;flex-basis:100%}.ent-m[hidden]{display:none}.ent-m .f{flex:1;min-width:200px;margin:0}';
  document.head.appendChild(st);
  window.SENNA_ENTRADA={chave,estado,historico,logTxt,pode,assinar,html,ligar};
})();
