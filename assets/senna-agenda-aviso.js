/* S.E.N.N.A. · aviso da Agenda para quem está atrelado a uma pessoa (tela Usuários › Pessoa da agenda)
   Pendente = dia útil (seg a sex, sem feriado nacional) sem programação nem folga, dos últimos 30 dias até hoje.
   Também mostra os próximos 5 dias úteis ainda livres, que não contam como pendência.
   Aparece uma vez por dia em cada sessão do navegador, em qualquer módulo; dentro da Agenda vira a faixa "Sua agenda". */
(async function(){
  'use strict';
  if(window.SENNA_AGENDA)return;
  const JANELA=30,PROX=5,RAIZ=(document.currentScript&&document.currentScript.dataset.raiz)||'../';
  const p2=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
  const dt=i=>new Date(+i.slice(0,4),+i.slice(5,7)-1,+i.slice(8,10),12),soma=(i,n)=>{const d=dt(i);d.setDate(d.getDate()+n);return iso(d);};
  const br=i=>['dom','seg','ter','qua','qui','sex','sáb'][dt(i).getDay()]+' '+i.slice(8,10)+'/'+i.slice(5,7);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function pascoa(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451);
    return y+'-'+p2(Math.floor((h+l-7*m+114)/31))+'-'+p2(((h+l-7*m+114)%31)+1);}
  /* mesmos feriados nacionais do módulo Agenda */
  const FN=['01-01','04-21','05-01','09-07','10-12','11-02','11-15','11-20','12-25'];
  const util=i=>{const w=dt(i).getDay();return w>0&&w<6&&!FN.includes(i.slice(5))&&i!==soma(pascoa(+i.slice(0,4)),-2);};
  async function verifica(){const P=SENNA.perfil(),pid=P&&P.pessoaAgenda;if(!pid)return null;const fs=SENNA.fs(),DB=SENNA.base(),h=iso(new Date());
    const s=await fs.getDoc(fs.doc(DB,'modulos/agenda/pessoas/'+pid));if(!s.exists()||s.data().ativo===false)return null;const pes=s.data();
    let ini=soma(h,-JANELA);const cri=String(pes.criadoEm||'').slice(0,10);
    const col=fs.collection(DB,'modulos/agenda/dias'),id=fs.documentId();
    const q=await fs.getDocs(fs.query(col,fs.where(id,'>=',pid+'_'+ini),fs.where(id,'<=',pid+'_'+soma(h,12))));
    const tem=new Set(q.docs.map(d=>d.data().dia));
    if(/^\d{4}-/.test(cri)&&cri>ini&&![...tem].some(d=>d<cri))ini=cri;   /* cadastro novo: conta a partir dele */
    const pend=[],prox=[];for(let d=ini;d<=h;d=soma(d,1))if(util(d)&&!tem.has(d))pend.push(d);
    for(let d=soma(h,1),n=0;n<PROX;d=soma(d,1))if(util(d)){n++;if(!tem.has(d))prox.push(d);}
    return {pid,nome:pes.nome||'',pend,prox,hoje:h};}
  window.SENNA_AGENDA={verifica};
  await SENNA.pronto;if(SENNA.modulo==='agenda'||window.top!==window)return;
  const K='sx_ag_'+iso(new Date());try{if(sessionStorage.getItem(K))return;}catch(e){}
  let r=null;try{r=await verifica();}catch(e){console.warn('Agenda não verificada:',(e&&e.code)||e);return;}if(!r)return;
  try{sessionStorage.setItem(K,'1');}catch(e){}
  const st=document.createElement('style');st.textContent=`#sx-ag{position:fixed;inset:0;z-index:2147482500;background:rgba(5,6,9,.72);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Montserrat,Arial,sans-serif}
  #sx-ag .bx{background:#15171C;color:#fff;border:1px solid #2A2D36;border-top:4px solid #FE5000;border-radius:16px;max-width:480px;width:100%;max-height:88vh;overflow:auto;padding:22px;box-shadow:0 20px 60px rgba(0,0,0,.6)}
  #sx-ag h2{margin:0 0 6px;font-size:20px;color:#fff}#sx-ag p{margin:0 0 12px;font-size:14px;line-height:1.5;color:#C9CCD4}#sx-ag .ds{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 14px}
  #sx-ag .ds span{background:rgba(254,80,0,.16);border:1px solid rgba(254,80,0,.6);border-radius:8px;padding:5px 9px;font-size:13px;font-weight:700}
  #sx-ag .ac{display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-end}#sx-ag .ac>*{min-height:44px;border-radius:10px;padding:0 18px;font:700 14px Montserrat,Arial,sans-serif;cursor:pointer;display:inline-flex;align-items:center;text-decoration:none}
  #sx-ag .p{background:#FE5000;border:0;color:#0B0D12}#sx-ag .s{background:transparent;border:1px solid #4A4E5A;color:#fff}
  #sx-agok{position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:2147482500;background:#15171C;color:#fff;border:1px solid #4DC878;border-radius:12px;padding:12px 18px;font:600 14px/1.45 Montserrat,Arial,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.5);max-width:92vw}#sx-agok b{color:#4DC878}`;
  document.head.appendChild(st);
  const livres=r.prox.length?`Nos próximos ${PROX} dias úteis, ${r.prox.length===1?'1 ainda está livre':r.prox.length+' ainda estão livres'}.`:'';
  if(!r.pend.length){const t=document.createElement('div');t.id='sx-agok';t.setAttribute('role','status');t.innerHTML=`<b>✓ Agenda em dia</b>, ${esc(r.nome)}. ${livres}`;document.body.appendChild(t);setTimeout(()=>t.remove(),8000);return;}
  const n=r.pend.length,d=document.createElement('div');d.id='sx-ag';
  d.innerHTML=`<div class="bx" role="dialog" aria-modal="true" aria-labelledby="sx-ag-t"><h2 id="sx-ag-t">Sua agenda está pendente</h2><p>${esc(r.nome)}, ${n===1?'há 1 dia útil sem programação':'há '+n+' dias úteis sem programação'} nos últimos ${JANELA} dias${r.pend.includes(r.hoje)?', incluindo hoje':''}.</p>
    <div class="ds">${r.pend.slice(-12).map(x=>`<span>${br(x)}</span>`).join('')}${n>12?`<span>+${n-12}</span>`:''}</div>${livres?`<p>${livres}</p>`:''}<div class="ac"><button type="button" class="s">Depois</button><a class="p" href="${RAIZ}agenda/">Preencher agora</a></div></div>`;
  document.body.appendChild(d);const fecha=()=>{d.remove();document.removeEventListener('keydown',k);},k=e=>{if(e.key==='Escape')fecha();};document.addEventListener('keydown',k);d.querySelector('.s').onclick=fecha;d.querySelector('.p').focus();
})();
