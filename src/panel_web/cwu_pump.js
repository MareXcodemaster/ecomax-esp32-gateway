'use strict';
(function(root){
 const validWeek=week=>Array.isArray(week)&&week.length===7&&week.every(day=>Array.isArray(day)&&day.length===6&&day.every(v=>Number.isInteger(v)&&v>=0&&v<=255));
 function paint(week,from,to,on){
  const validPoint=p=>Array.isArray(p)&&p.length===2&&Number.isInteger(p[0])&&Number.isInteger(p[1])&&p[0]>=0&&p[0]<7&&p[1]>=0&&p[1]<48;
  if(!validWeek(week)||!validPoint(from)||!validPoint(to)||typeof on!=='boolean')throw new Error('Nieprawidlowy tydzien');
  const next=week.map(day=>day.slice());
  for(let row=Math.min(from[0],to[0]);row<=Math.max(from[0],to[0]);row++)for(let slot=Math.min(from[1],to[1]);slot<=Math.max(from[1],to[1]);slot++){
   const byte=slot>>3,bit=1<<(7-slot%8);next[row][byte]=on?next[row][byte]|bit:next[row][byte]&~bit;
  }
  return next;
 }
 function validSettings(value){return Number.isFinite(value.lower)&&Number.isFinite(value.upper)&&value.lower>=5&&value.upper<=85&&value.upper-value.lower>=.5&&[0,1,2,3].includes(value.mode)&&typeof value.schedule_enabled==='boolean'&&validWeek(value.week);}
 function sameDevice(data,value){return !!data?.paired&&(value.mac?!!data.mac&&value.mac===data.mac:value.host===data.host);}
 function healthWarning(data){
  if(!data?.enabled||!data?.armed)return '';
  if(data.auth_blocked)return 'Logowanie do Tapo jest wstrzymane. ESP nie może sterować pompką; sprawdź połączenie Tapo.';
  if(!data.fresh)return 'Brak aktualnego potwierdzenia z Tapo. Pompka może nadal pracować; ESP próbuje odzyskać połączenie.';
  if(!data.sensor_fresh)return 'Brak aktualnej temperatury CWU. Automatyka żąda wyłączenia pompki.';
  if(data.pending||typeof data.diagnostics?.desired_on==='boolean'&&data.on!==data.diagnostics.desired_on)return data.diagnostics?.desired_on===false?'Pompka ma być wyłączona, ale nie ma jeszcze potwierdzenia wyłączenia.':'Oczekiwanie na potwierdzenie zmiany stanu pompki.';
  return '';
 }
 function eventText(event){
  const state=value=>value===true?'włączona':value===false?'wyłączona':'nieznany';
  const labels={decision:'Decyzja automatyki: '+state(event.desired_on),unavailable:'Brak połączenia: '+(event.detail||'brak odczytu'),connected:'Połączenie z Tapo przywrócone',observed:'Odczyt gniazdka: '+state(event.on),command:'Wysłano polecenie: '+state(event.desired_on),confirmed:'Tapo potwierdziło: '+state(event.on),unconfirmed:'Brak potwierdzenia polecenia'+(event.detail?' — '+event.detail:''),settings:'Odczyt ustawień sterowania'};
  return labels[event.kind]||'Zdarzenie';
 }
 if(typeof module!=='undefined'&&module.exports)module.exports={paint,validWeek,validSettings,sameDevice,healthWarning,eventText};
 if(typeof document==='undefined')return;
 let historyLoading=false,historySequence=null;
 let snapshot=null,visible=false,busy=false,loading=false,dirty=false,lastRead=0,epoch=0,scanSequence=null,week=Array.from({length:7},()=>Array(6).fill(0)),painting=null,focus=0;
 const $=id=>document.getElementById(id),days=['Poniedzia\u0142ek','Wtorek','\u015aroda','Czwartek','Pi\u0105tek','Sobota','Niedziela'];
 const message=(value,error=false)=>{$('pump-message').textContent=value;$('pump-message').dataset.error=String(error);};
 function fields(){return {action:'settings',lower:Number($('pump-lower').value),upper:Number($('pump-upper').value),mode:1,schedule_enabled:$('pump-schedule-enabled').checked,week};}
 function quickMode(mode){
  if(busy||!snapshot?.paired)return;
  const value={action:'settings',lower:snapshot.lower,upper:snapshot.upper,mode,schedule_enabled:!!snapshot.schedule_enabled,week:snapshot.week?.map(row=>row.slice())};
  if(validSettings(value))send(value,true);
 }
 function tapState(value){
  $('pump-tap').dataset.state=value;
  $('pump-tap').setAttribute('aria-label',value==='on'?'Cyrkulacja włączona':value==='off'?'Cyrkulacja wyłączona':'Stan cyrkulacji nieznany');
 }
 function renderEnergy(meter){
  $('pump-energy').hidden=!meter?.supported;if(!meter?.supported)return;
  const format=(value,unit,digits)=>typeof value==='number'&&Number.isFinite(value)?value.toLocaleString('pl-PL',{minimumFractionDigits:digits,maximumFractionDigits:digits})+' '+unit:'Brak odczytu';
  $('pump-power').textContent=format(meter.fresh?meter.power_w:null,'W',1);
  $('pump-energy-today').textContent=format(meter.fresh?meter.today_kwh:null,'kWh',3);
  $('pump-energy-month').textContent=format(meter.fresh?meter.month_kwh:null,'kWh',3);
  $('pump-energy-week').textContent=format(meter.history_fresh?meter.week_kwh:null,'kWh',3);
  const list=$('pump-energy-days'),days=Array.isArray(meter.days)?meter.days.slice(0,7):[],signature=JSON.stringify(days);
  if(list.dataset.signature===signature)return;list.dataset.signature=signature;list.replaceChildren();
  const maximum=Math.max(.001,...days.map(d=>typeof d.kwh==='number'&&Number.isFinite(d.kwh)?d.kwh:0));
  for(const day of days){
   if(!/^\d{4}-\d{2}-\d{2}$/.test(day.date))continue;
   const item=document.createElement('li'),value=document.createElement('strong'),track=document.createElement('div'),bar=document.createElement('span'),label=document.createElement('span');
   const valid=typeof day.kwh==='number'&&Number.isFinite(day.kwh)&&day.kwh>=0;
   value.textContent=valid?(day.kwh*1000).toLocaleString('pl-PL',{maximumFractionDigits:0})+' Wh':'—';
   track.className='pump-energy-track';bar.style.height=(valid?day.kwh/maximum*100:0)+'%';track.append(bar);
   label.textContent=new Date(day.date+'T12:00:00').toLocaleDateString('pl-PL',{weekday:'short'});item.title=day.date+': '+value.textContent;item.append(value,track,label);list.append(item);
  }
 }
 function updateChanges(){
  const value=fields();
  dirty=!!snapshot&&(value.lower!==(snapshot.lower??40)||value.upper!==(snapshot.upper??45)||value.schedule_enabled!==!!snapshot.schedule_enabled||validWeek(snapshot.week)&&value.week.some((day,row)=>day.some((byte,col)=>byte!==snapshot.week[row][col])));
  $('pump-reset').hidden=!dirty;
 }
 function grid(){
  updateChanges();
  const active=$('pump-schedule-enabled').checked;
  $('pump-schedule-panel').hidden=!active;
  for(const cell of $('pump-week').querySelectorAll('button')){
   const day=Number(cell.dataset.row),slot=Number(cell.dataset.slot),on=!!(week[day][slot>>3]&(1<<(7-slot%8)));
   cell.className='week-cell '+(on?'full':'reduced');cell.setAttribute('aria-checked',String(on));
   cell.setAttribute('aria-label',days[day]+' '+EcoMirror.clock(slot)+' - '+EcoMirror.clock(slot+1)+': '+(on?'dozwolona praca':'przerwa'));
   cell.disabled=busy;cell.tabIndex=day*48+slot===focus?0:-1;
  }
  $('pump-save').disabled=busy||!snapshot?.paired;
  for(const id of ['pump-upper','pump-lower','pump-host','pump-username','pump-password','pump-connect-save','pump-device-select','pump-reset','pump-old-device-off'])$(id).disabled=busy;
  $('pump-connect-save').disabled=busy||!!snapshot?.scan_busy;$('pump-device-select').disabled=busy||!!snapshot?.scan_busy;
  $('pump-schedule-enabled').disabled=busy;
  $('pump-enabled').disabled=busy;
  const manual=!!snapshot?.armed&&[2,3].includes(snapshot.mode);
  $('pump-manual-controls').hidden=!manual;
  $('pump-auto-panel').hidden=!snapshot?.armed||snapshot.mode!==1;
  $('pump-manual').disabled=busy||!snapshot?.paired;
  $('pump-manual').setAttribute('aria-pressed',String(manual));
  for(const [id,mode] of [['pump-off',0],['pump-auto',1],['pump-start',2],['pump-stop',3]]){
   const button=$(id);button.disabled=busy||!snapshot?.paired;
   button.setAttribute('aria-pressed',String(!!snapshot?.armed&&snapshot.mode===mode));
  }
 }
 async function refreshHistory(force=false){
  if(!visible||!$('pump-history').open||historyLoading||busy||!force&&historySequence===snapshot?.diagnostics?.sequence)return;
  historyLoading=true;
  try{
   const data=await request('/api/cwu-pump?history=1'),events=data.diagnostics?.events;
   if(!Array.isArray(events)){historySequence=null;return;}
   historySequence=data.diagnostics.sequence;
   const list=$('pump-events');list.replaceChildren();
   for(const event of events.slice().reverse()){
    const item=document.createElement('li'),heading=document.createElement('strong'),detail=document.createElement('span');
    const time=event.epoch?new Date(event.epoch*1000).toLocaleString('pl-PL',{timeZone:'Europe/Warsaw'}):'Po starcie ESP: '+Math.round(event.uptime_ms/1000)+' s';
    heading.textContent=time+' · '+eventText(event);
    detail.textContent=(typeof event.temperature==='number'?'CWU '+event.temperature.toLocaleString('pl-PL',{maximumFractionDigits:2})+' °C':'Brak aktualnej temperatury')+' · '+(event.reason||'')+' · progi '+event.lower+' / '+event.upper+' °C';
    item.append(heading,detail);list.append(item);
   }
   $('pump-history-note').textContent='Ostatnie '+events.length+' zdarzeń od uruchomienia ESP (maks. '+(data.diagnostics.capacity||96)+'). Restart ESP usuwa tę historię.';
  }catch(error){$('pump-history-note').textContent='Nie udało się odczytać historii. '+error.message;historySequence=null;}
  finally{historyLoading=false;}
 }
 function render(data){
  snapshot=data;
  const warning=healthWarning(data);$('pump-health').textContent=warning;$('pump-health').hidden=!warning;
  $('pump-power-restore').hidden=data.diagnostics?.power_restore_on!==true;
  refreshHistory();
  renderEnergy(data.energy);
  $('pump-enabled').checked=!!data.enabled;
  $('pump-content').hidden=!data.enabled;
  $('pump-feature-hint').textContent=data.enabled?(data.paired?'ESP steruje pompą samodzielnie, bez otwartej strony.':'Połącz gniazdko Tapo w ustawieniach poniżej, a następnie wybierz tryb pracy.'):'Opcja wyłączona. ESP nie wysyła poleceń do pompy; stan gniazdka pozostaje bez zmian.';
  $('pump-device-name').textContent=data.alias||'Pompa cyrkulacyjna';
  tapState(data.fresh&&typeof data.on==='boolean'?(data.on?'on':'off'):'unknown');
  $('pump-on').textContent=data.fresh&&typeof data.on==='boolean'?(data.on?'Pracuje':'Wy\u0142\u0105czona'):'Stan nieznany';
  $('pump-temperature').textContent=typeof data.temperature==='number'?data.temperature.toLocaleString('pl-PL',{minimumFractionDigits:1,maximumFractionDigits:1})+' \u00b0C':'Brak odczytu';
  $('pump-mode-name').textContent=!data.armed?'Wybierz tryb':({0:'Wyłączona',1:'Automatycznie',2:'Ręcznie',3:'Ręcznie'}[data.mode]||'Stan nieznany');
  $('pump-reason').textContent=!data.paired?'Najpierw połącz gniazdko Tapo.':!data.armed?'Połączono. Wybierz Automatycznie, Ręcznie lub Wyłączona.':data.reason||'';
  $('pump-link').textContent=data.status||'Brak konfiguracji';
  $('pump-device').textContent=[data.protocol,data.model,data.host,data.mac].filter(Boolean).join(' / ');
  $('pump-credentials-note').hidden=!data.credentials_need_refresh;
  $('pump-password').required=!data.configured||!!data.credentials_need_refresh||!!data.auth_blocked;
  $('pump-password').placeholder=data.auth_blocked?'Wpisz poprawne hasło Tapo':data.configured?'Zapisane w ESP — zostaw puste':'';
  $('pump-saved-credentials').hidden=!data.configured||!!data.auth_blocked;
  const confirmOld=!!data.paired&&!!data.armed&&!data.fresh&&[0,3].includes(data.mode);
  $('pump-old-device-confirm').hidden=!confirmOld;
  if(!confirmOld)$('pump-old-device-off').checked=false;
  if(scanSequence!==null&&data.scan_sequence!==scanSequence&&!data.scan_busy)message('Znaleziono gniazdek Tapo: '+(data.devices||[]).length+'.');
  scanSequence=data.scan_sequence??null;
  $('pump-scan').disabled=busy||data.scan_busy;$('pump-scan').querySelector('span').textContent=data.scan_busy?'Wyszukiwanie...':'Wyszukaj gniazdka';
  const list=$('pump-device-select'),signature=JSON.stringify(data.devices||[]),previous=list.value;
  if(list.dataset.signature!==signature){list.replaceChildren(new Option('Wybierz urz\u0105dzenie',''));for(const device of data.devices||[])list.append(new Option(device.model+' / '+device.host+' / '+device.mac+' / '+device.protocol,device.mac));list.dataset.signature=signature;list.value=previous;}
  list.hidden=!(data.devices||[]).length;
  if(!dirty){
   $('pump-lower').value=data.lower??40;$('pump-upper').value=data.upper??45;
   $('pump-schedule-enabled').checked=!!data.schedule_enabled;if(validWeek(data.week))week=data.week.map(row=>row.slice());
  }
  if(!$('pump-host').value&&data.host)$('pump-host').value=data.host;
  if(!$('pump-mac').value&&data.mac&&$('pump-host').value===data.host)$('pump-mac').value=data.mac;
  grid();
 }
 async function refresh(force=false){
  if(!visible||loading||busy||(!force&&Date.now()-lastRead<1500))return;
  loading=true;const started=epoch;try{const result=await request('/api/cwu-pump');if(started===epoch&&!busy){render(result);lastRead=Date.now();}}catch(error){if(started===epoch&&!busy){$('pump-link').textContent='Brak po\u0142\u0105czenia z ESP';$('pump-on').textContent='Stan nieznany';tapState('unknown');$('pump-health').textContent='Brak połączenia z ESP. Stan pompki i wykonanie wyłączenia są nieznane.';$('pump-health').hidden=false;}}finally{loading=false;}
 }
 const operationId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
 async function prepareConnection(payload){
  if(!snapshot?.armed||!snapshot.paired||sameDevice(snapshot,payload))return;
  let current=await request('/api/cwu-pump');render(current);
  if(!current.fresh||current.control_in_flight){
   message('Sprawdzam stan starego gniazdka…');
   await request('/api/cwu-pump',{action:'refresh',request_id:operationId()});
   const deadline=Date.now()+20000;
   do{
    await new Promise(resolve=>setTimeout(resolve,1000));current=await request('/api/cwu-pump');render(current);
   }while((!current.fresh||current.control_in_flight)&&!current.auth_blocked&&Date.now()<deadline);
  }
  if(current.control_in_flight)throw Error('Trwa polecenie do starego gniazdka. Spróbuj ponownie po jego zakończeniu.');
  if(current.fresh&&current.on===true)throw Error('Stare gniazdko nadal podaje zasilanie. Wybierz „Wyłączona” przed zmianą gniazdka.');
  if(!current.fresh&&!(payload.old_device_off&&[0,3].includes(current.mode)))throw Error('Nie ma odczytu starego gniazdka. Wybierz „Wyłączona”, odłącz je od pompy i zaznacz potwierdzenie w ustawieniach połączenia.');
 }
 async function send(payload,quick=false){
  if(busy)return;busy=true;epoch++;grid();message('');
  payload.request_id=operationId();let accepted=false;
  try{if(payload.action==='connect')await prepareConnection(payload);const result=await request('/api/cwu-pump',payload);accepted=true;if(payload.action==='settings'&&!quick)dirty=false;render(result);message(payload.action==='feature'?(result.enabled?'Obsługa cyrkulacji włączona.':'Obsługa cyrkulacji wyłączona. Stan gniazdka nie został zmieniony.'):payload.action==='scan'?'Wyszukiwanie urz\u0105dze\u0144...':payload.action==='connect'?'Dane przyj\u0119te. Status połączenia jest widoczny powyżej.':quick?'Tryb zapisany w ESP. Aktualny stan pompy jest widoczny powyżej.':'Ustawienia zapisane. Automatyka jest włączona.');}
  catch(error){message(error.message,true);}
  finally{if(payload.password)payload.password='';if(payload.action==='connect'&&accepted){$('pump-password').value='';$('pump-username').value='';$('pump-old-device-off').checked=false;}busy=false;if(snapshot)$('pump-enabled').checked=!!snapshot.enabled;grid();refresh(true);}
 }
 function initDiagram(){root.EcoDrawings.mount('circulation',$('pump-tap'));}
  function init(){
  const section=document.createElement('section');section.dataset.section='pump';section.hidden=true;
  section.innerHTML="\n<div class=\"pump-feature\"><label class=\"check\"><input id=\"pump-enabled\" type=\"checkbox\">Włącz obsługę cyrkulacji CWU</label><p id=\"pump-feature-hint\">Opcjonalne sterowanie pompą przez gniazdko Tapo P100, P105, P110, P110M lub P115 (KLAP / TPAP).</p></div>\n<div id=\"pump-content\" hidden>\n<div class=\"pump-overview\">\n<div id=\"pump-tap\" class=\"pump-tap\" data-state=\"unknown\" role=\"img\" aria-label=\"Stan cyrkulacji nieznany\"><svg class=\"loop-drawing\" aria-hidden=\"true\" focusable=\"false\"></svg><div class=\"pump-loop-legend\" aria-hidden=\"true\"><span><i class=\"hot-dot\"></i>Zasilanie CWU</span><span><i class=\"return-dot\"></i>Powrót cyrkulacji</span></div></div>\n<div class=\"pump-hero\"><div><h3>Pompa cyrkulacyjna</h3><p id=\"pump-device-name\" class=\"pump-alias\"></p><strong id=\"pump-on\">Stan nieznany</strong><p id=\"pump-link\">Nie skonfigurowano</p></div>\n<dl class=\"pump-status\"><div><dt>Temperatura CWU</dt><dd id=\"pump-temperature\">Brak odczytu</dd></div><div><dt>Tryb sterowania</dt><dd id=\"pump-mode-name\">Wybierz tryb</dd><small id=\"pump-reason\"></small></div></dl></div>\n</div>\n<div class=\"pump-controls\" role=\"group\" aria-label=\"Tryb pracy pompy\"><button id=\"pump-auto\" type=\"button\"><i data-lucide=\"thermometer\"></i>Automatycznie</button><button id=\"pump-manual\" type=\"button\"><i data-lucide=\"hand\"></i>Ręcznie</button><button id=\"pump-off\" type=\"button\"><i data-lucide=\"circle-stop\"></i>Wyłączona</button></div>\n<div id=\"pump-manual-controls\" class=\"pump-manual-controls\" hidden><h3>Sterowanie ręczne</h3><div class=\"pump-switches\"><button id=\"pump-start\" type=\"button\"><i data-lucide=\"power\"></i>Włącz pompę</button><button id=\"pump-stop\" type=\"button\"><i data-lucide=\"circle-stop\"></i>Wyłącz pompę</button></div></div>\n<div class=\"pump-rules\" id=\"pump-auto-panel\" hidden><h3>Ustawienia automatyczne</h3>\n<form id=\"pump-settings\" class=\"pump-settings\"><label class=\"pump-schedule-toggle\"><span><strong>Używaj harmonogramu</strong><small>Ustaw dni i godziny pracy pompy.</small></span><input id=\"pump-schedule-enabled\" type=\"checkbox\" role=\"switch\" aria-label=\"Używaj harmonogramu\"></label><div class=\"pump-fields pump-thresholds\"><label>Włącz od temperatury CWU [°C]<input id=\"pump-upper\" type=\"number\" min=\"5.5\" max=\"85\" step=\"0.5\" value=\"45\" required></label><label>Wyłącz po spadku do [°C]<input id=\"pump-lower\" type=\"number\" min=\"5\" max=\"84.5\" step=\"0.5\" value=\"40\" required></label></div>\n<div id=\"pump-schedule-panel\" hidden><div class=\"week-navigation\"><button id=\"pump-earlier\" class=\"icon\" type=\"button\" aria-label=\"Wcześniejsze godziny\" title=\"Wcześniejsze godziny\"><i data-lucide=\"chevron-left\"></i></button><button id=\"pump-later\" class=\"icon\" type=\"button\" aria-label=\"Późniejsze godziny\" title=\"Późniejsze godziny\"><i data-lucide=\"chevron-right\"></i></button></div><div class=\"week-scroll\" id=\"pump-week-scroll\"><table id=\"pump-week\" class=\"week-grid\" aria-label=\"Godziny dozwolonej pracy pompy\"></table></div><div class=\"schedule-legend\"><span><i class=\"full\"></i>Dozwolona praca</span><span><i class=\"reduced\"></i>Przerwa</span></div></div>\n<div class=\"actions\"><button id=\"pump-reset\" type=\"button\" hidden><i data-lucide=\"undo-2\"></i>Anuluj zmiany</button><button id=\"pump-save\" class=\"primary\" type=\"submit\"><i data-lucide=\"save\"></i>Zapisz i włącz automatykę</button></div></form></div>\n\n<section id=\"pump-energy\" class=\"pump-energy\" hidden><h3>Energia elektryczna</h3><dl class=\"pump-energy-values\"><div><dt>Pobór mocy</dt><dd id=\"pump-power\">Brak odczytu</dd></div><div><dt>Dzisiaj</dt><dd id=\"pump-energy-today\">Brak odczytu</dd></div><div><dt>Ostatnie 7 dni</dt><dd id=\"pump-energy-week\">Brak odczytu</dd></div><div><dt>Ten miesiąc</dt><dd id=\"pump-energy-month\">Brak odczytu</dd></div></dl><ol id=\"pump-energy-days\" class=\"pump-energy-days\" aria-label=\"Zużycie energii w ostatnich 7 dniach, łącznie z dzisiaj\"></ol></section><details class=\"pump-connect\" id=\"pump-connect\"><summary>Połączenie Tapo</summary><p id=\"pump-device\" class=\"pump-note\"></p><div class=\"pump-discovery\"><button type=\"button\" id=\"pump-scan\"><i data-lucide=\"search\"></i><span>Wyszukaj gniazdka</span></button><select id=\"pump-device-select\" aria-label=\"Znalezione gniazdka Tapo\" hidden></select></div><form id=\"pump-connect-form\"><div class=\"pump-fields\"><label>Adres IP gniazdka<input id=\"pump-host\" type=\"text\" inputmode=\"decimal\" placeholder=\"192.168.1.100\" required autocomplete=\"off\"></label><label>Konto Tapo<input id=\"pump-username\" type=\"email\" autocomplete=\"off\"></label><label>Hasło Tapo<input id=\"pump-password\" type=\"password\" autocomplete=\"off\" required></label></div><input id=\"pump-mac\" type=\"hidden\"><div class=\"actions\"><button type=\"submit\" id=\"pump-connect-save\"><i data-lucide=\"plug-zap\"></i>Połącz lokalnie</button></div></form></details>\n</div><p id=\"pump-message\" role=\"status\"></p>\n";
  const main=document.querySelector('main');main.insertBefore(section,main.querySelector('footer'));
  const health=document.createElement('p');health.id='pump-health';health.className='pump-health';health.setAttribute('role','status');health.hidden=true;$('pump-content').prepend(health);
  const history=document.createElement('details');history.id='pump-history';history.className='pump-history';
  history.innerHTML='<summary>Historia sterowania pompką</summary><p id="pump-history-note">Ostatnie zdarzenia od uruchomienia ESP. Historia jest usuwana przy restarcie.</p><ol id="pump-events"></ol>';
  $('pump-content').append(history);history.addEventListener('toggle',()=>refreshHistory(true));
  const restore=document.createElement('p');restore.id='pump-power-restore';restore.className='pump-note';restore.hidden=true;restore.textContent='Tapo jest ustawione na włączenie po powrocie zasilania. Możesz zmienić „Stan domyślny” gniazdka na wyłączony w aplikacji Tapo.';$('pump-connect').append(restore);
  initDiagram();
  $('pump-username').required=false;
  $('pump-username').parentElement.firstChild.textContent='E-mail Tapo (opcjonalny dla TPAP)';
  const credentialsNote=document.createElement('p');credentialsNote.id='pump-credentials-note';credentialsNote.className='pump-note';credentialsNote.hidden=true;
  credentialsNote.textContent='Po aktualizacji wpisz raz ponownie has\u0142o Tapo i wybierz Po\u0142\u0105cz lokalnie, aby uruchomi\u0107 TPAP.';
  $('pump-connect-form').before(credentialsNote);
  const savedCredentials=document.createElement('p');savedCredentials.id='pump-saved-credentials';savedCredentials.className='pump-note';savedCredentials.hidden=true;
  savedCredentials.textContent='Dane konta są zapisane w ESP. Zostaw e-mail i hasło puste, aby ich użyć. ESP łączy się automatycznie również po restarcie.';
  $('pump-connect-form').before(savedCredentials);
  const oldDevice=document.createElement('label');oldDevice.id='pump-old-device-confirm';oldDevice.className='check';oldDevice.hidden=true;
  const oldDeviceCheck=document.createElement('input');oldDeviceCheck.id='pump-old-device-off';oldDeviceCheck.type='checkbox';
  oldDevice.append(oldDeviceCheck,document.createTextNode('Stare gniazdko jest fizycznie wyłączone lub odłączone od pompy.'));
  $('pump-connect-save').parentElement.before(oldDevice);
  const supported=document.createElement('p');supported.className='pump-note';supported.textContent='Gniazdka: Tapo P100, P105, P110, P110M i P115 z KLAP / TPAP. Starszy protokół AES i inne marki nie są obsługiwane.';
  $('pump-connect-form').before(supported);
  const table=$('pump-week'),head=document.createElement('thead'),header=document.createElement('tr'),corner=document.createElement('th'),hours=document.createElement('th'),axis=document.createElement('div');
  corner.textContent='Dzie\u0144';corner.scope='col';hours.colSpan=48;axis.className='week-hours';
  for(let hour=0;hour<=24;hour++){const tick=document.createElement('span');tick.textContent=String(hour).padStart(2,'0');tick.style.left=hour/24*100+'%';axis.append(tick);}
  hours.append(axis);header.append(corner,hours);head.append(header);table.append(head);const body=document.createElement('tbody');
  for(let day=0;day<7;day++){const row=document.createElement('tr'),label=document.createElement('th');label.scope='row';label.textContent=days[day];row.append(label);for(let slot=0;slot<48;slot++){const td=document.createElement('td'),button=document.createElement('button');button.type='button';button.dataset.row=day;button.dataset.slot=slot;button.setAttribute('role','checkbox');td.append(button);row.append(td);}body.append(row);}table.append(body);
  const point=cell=>[Number(cell.dataset.row),Number(cell.dataset.slot)];
  function apply(to){week=paint(painting.base,painting.from,to,painting.on);grid();}
  table.onpointerdown=event=>{const cell=event.target.closest('button');if(!cell||busy||event.button!==0||!event.isPrimary)return;event.preventDefault();focus=Number(cell.dataset.row)*48+Number(cell.dataset.slot);painting={id:event.pointerId,base:week.map(day=>day.slice()),from:point(cell),on:cell.getAttribute('aria-checked')!=='true'};table.setPointerCapture(event.pointerId);apply(point(cell));};
  table.onpointermove=event=>{if(!painting)return;const cell=document.elementFromPoint(event.clientX,event.clientY)?.closest('#pump-week button');if(cell)apply(point(cell));};
  const finish=()=>{painting=null;};table.onpointerup=finish;table.onpointercancel=finish;table.onlostpointercapture=finish;
  table.onclick=event=>{const cell=event.target.closest('button');if(!cell||busy||event.detail!==0)return;week=paint(week,point(cell),point(cell),cell.getAttribute('aria-checked')!=='true');grid();};
  table.onkeydown=event=>{let row=event.target.closest('button');if(!row)return;let [day,slot]=point(row);if(event.key==='ArrowRight')slot++;else if(event.key==='ArrowLeft')slot--;else if(event.key==='ArrowUp')day--;else if(event.key==='ArrowDown')day++;else return;event.preventDefault();day=Math.max(0,Math.min(6,day));slot=Math.max(0,Math.min(47,slot));focus=day*48+slot;grid();table.querySelectorAll('button')[focus].focus();};
  for(const id of ['pump-upper','pump-lower','pump-schedule-enabled'])$(id).addEventListener('input',()=>{grid();});
  $('pump-settings').onsubmit=event=>{event.preventDefault();const value=fields();if(!validSettings(value)){message('G\u00f3rny pr\u00f3g musi by\u0107 wy\u017cszy od dolnego o co najmniej 0,5\u00b0C.',true);return;}send(value);};
  $('pump-connect-form').onsubmit=event=>{event.preventDefault();send({action:'connect',host:$('pump-host').value.trim(),mac:$('pump-mac').value,username:$('pump-username').value,password:$('pump-password').value,old_device_off:$('pump-old-device-off').checked});};
  $('pump-scan').onclick=()=>send({action:'scan'});
  $('pump-enabled').onchange=()=>send({action:'feature',enabled:$('pump-enabled').checked});
  $('pump-start').onclick=()=>quickMode(2);
  $('pump-stop').onclick=()=>quickMode(3);
  $('pump-manual').onclick=()=>{if(![2,3].includes(snapshot?.mode)||!snapshot?.armed)quickMode(snapshot?.fresh&&snapshot.on===true?2:3);};
  $('pump-off').onclick=()=>quickMode(0);
  $('pump-auto').onclick=()=>quickMode(1);
  $('pump-reset').onclick=()=>{dirty=false;if(snapshot)render(snapshot);message('');};
  $('pump-device-select').onchange=()=>{const found=snapshot?.devices?.find(d=>d.mac===$('pump-device-select').value);if(found){$('pump-host').value=found.host;$('pump-mac').value=found.mac;$('pump-old-device-off').checked=false;}};
  $('pump-host').oninput=()=>{$('pump-mac').value='';$('pump-old-device-off').checked=false;};
  for(const [id,direction]of [['pump-earlier',-1],['pump-later',1]])$(id).onclick=()=>$('pump-week-scroll').scrollBy({left:direction*360,behavior:'smooth'});
  grid();icons();
 }
 root.EcoCwuPump={init,show(active){visible=active;if(active)refresh();},refresh};
})(globalThis);
