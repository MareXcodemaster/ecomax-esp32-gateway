(function(root){
 'use strict';
 const get=id=>document.getElementById(id);let available=false,saving=false,initialized=false;
 function render(data,fresh){
  available=!!(fresh&&data.service_actions?.reset_counters&&!data.busy&&!(typeof actionBusy!=='undefined'&&actionBusy));
  get('reset-counters').disabled=!available||saving;
  get('reset-counters-status').textContent=available?'Wyzerowanie licznik\u00f3w zapisanych w kotle. Operacji nie mo\u017cna cofn\u0105\u0107.':'Oczekiwanie na zgodny model kot\u0142a i aktualne po\u0142\u0105czenie RS485.';
  if(initialized)get('reset-counters-submit').disabled=!available||saving||!get('reset-counters-confirm').checked;
 }
 function init(){
  const dialog=document.createElement('dialog');dialog.id='reset-counters-dialog';
  dialog.innerHTML='<form id="reset-counters-form"><h2>Kasuj liczniki</h2><p>To odpowiednik funkcji na ekranie kot&#322;a. Wyzerowanie jego licznik&#243;w jest nieodwracalne.</p><label class="check"><input type="checkbox" id="reset-counters-confirm">Potwierdzam wyzerowanie licznik&#243;w kot&#322;a</label><p id="reset-counters-error" class="error" role="alert"></p><div class="actions"><button id="reset-counters-cancel" type="button">Anuluj</button><button id="reset-counters-submit" type="submit" disabled>Kasuj liczniki</button></div></form>';
  document.body.append(dialog);initialized=true;
  get('reset-counters').onclick=()=>{if(!available||saving)return;get('reset-counters-confirm').checked=false;get('reset-counters-submit').disabled=true;get('reset-counters-error').textContent='';dialog.showModal();};
  get('reset-counters-cancel').onclick=()=>{if(!saving)dialog.close();};
  dialog.addEventListener('cancel',e=>{if(saving)e.preventDefault();});
  get('reset-counters-confirm').onchange=()=>{get('reset-counters-submit').disabled=!available||saving||!get('reset-counters-confirm').checked;};
  get('reset-counters-form').onsubmit=async e=>{
   e.preventDefault();if(!available||saving||!get('reset-counters-confirm').checked)return;
   saving=true;get('reset-counters-submit').disabled=true;get('reset-counters-cancel').disabled=true;
   try{const result=await run('/api/service/action',{action:'reset_counters',confirm:true,reset_confirmed:true});resultNotice(result,['acknowledged']);dialog.close();}
   catch(error){get('reset-counters-error').textContent=error.message+' Nie ponowiono polecenia. Sprawd\u017a liczniki na ekranie kot\u0142a przed kolejn\u0105 pr\u00f3b\u0105.';}
   finally{saving=false;get('reset-counters-cancel').disabled=false;get('reset-counters-confirm').checked=false;get('reset-counters-submit').disabled=true;}
  };
 }
 root.EcoServiceActions={init,render};
})(globalThis);
