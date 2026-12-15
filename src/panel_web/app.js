'use strict';
const $=id=>document.getElementById(id);
let csrf='',state=null,ticket=null,view='live',actionBusy=false,pollBusy=false,actionEpoch=0,serverReachable=true,menuSelection=null,lastNoticeJob=null;
let controlTicket=null;
let savingTemperature=false;
let noticeKind='',noticeError=false,noticeTimer=null;
const modeLabel=mode=>EcoSettings.boilerModeLabel(mode,state?.write_transport);
function renderControl(){
 const busy=actionBusy||state.busy||!!ticket||!!controlTicket,controls=state.controls||{},mode=fresh()?state.curr.mode:null;
 text('control-mode',mode===null?'Brak aktualnego odczytu':modeLabel(mode));
 const headerMode=Number.isInteger(mode)?modeLabel(mode):'Brak odczytu';if($('header-boiler-mode').textContent!==headerMode)text('header-boiler-mode',headerMode);
 $('boiler-start').disabled=busy||!fresh()||!controls.start;
 $('boiler-stop').disabled=busy||!fresh()||!controls.stop||((mode===0||mode===7)&&!state.schedule_run?.active);
 const scheduled=state.schedule_run;
 $('control-schedule').hidden=!scheduled?.active;
 text('control-schedule',scheduled?.active?'Wcześniejsze włączenie do '+scheduled.until+' · '+scheduled.message:'');
 $('boiler-start').title=controls.start_error||'';$('boiler-stop').title=controls.stop_error||'';
 text('control-access',!fresh()?'Brak aktualnego stanu kot\u0142a':!controls.start&&mode===0?controls.start_error||'Sterowanie niedost\u0119pne':!controls.stop&&mode!==0?controls.stop_error||'Sterowanie niedost\u0119pne':controls.transport==='rs485'?'RS485 bezpo\u015brednio':'ecoNET lokalnie');
 text('control-transport',controls.transport==='rs485'?'RS485 bezpo\u015brednio':'ecoNET lokalnie');
 if($('control-dialog').open&&controlTicket){const valid=fresh()&&controls[controlTicket.action]&&controls.mode===controlTicket.before_mode&&controlTicket.transport===state.write_transport&&controlTicket.expires*1000>Date.now();text('control-update',valid?'':'Stan lub po\u0142\u0105czenie zmieni\u0142y si\u0119, albo potwierdzenie wygas\u0142o. Przygotuj polecenie ponownie.');$('control-submit').disabled=!valid||!$('control-checkbox').checked||actionBusy||state.busy;}
}
const titles={live:'Dane bie\u017c\u0105ce',pellet:'Pellet',pump:'Cyrkulacja CWU',schema:'Schemat',user:'Parametry u\u017cytkownika',service:'Parametry serwisowe',advanced:'Ustawienia zaawansowane',history:'Historia danych',alarms:'Alarmy',schedule:'Harmonogram',espwifi:'ESP Wi-Fi',settings:'Ustawienia urz\u0105dzenia',data:'Pola danych',menu:'Katalog nastaw',api:'Diagnostyka API',tests:'Testy zapisu'};
const currentNames={mode:'Stan kot\u0142a',tempCO:'Temperatura kot\u0142a',tempCOSet:'Bie\u017c\u0105ca zadana kot\u0142a',tempCWU:'Temperatura CWU',tempCWUSet:'Bie\u017c\u0105ca zadana CWU',tempExternalSensor:'Temperatura zewn\u0119trzna',tempFeeder:'Temperatura podajnika',tempFlueGas:'Temperatura spalin',boilerPower:'Moc kot\u0142a',boilerPowerKW:'Moc kot\u0142a [kW]',fanPower:'Moc wentylatora',fuelLevel:'Poziom paliwa',fuelStream:'Strumie\u0144 paliwa',fuelConsum:'Zu\u017cycie paliwa',lambdaLevel:'Poziom lambda',lambdaSet:'Zadana lambda',lambdaStatus:'Status lambda',thermostat:'Stan termostatu',transmission:'Transmisja',statusCWU:'Status CWU',statusCO:'Status CO',ecoSterNumber:'Liczba termostat\u00f3w ecoSTER',contactGZC:'Styk GZC / dost\u0119pno\u015b\u0107',contactGZCActive:'Styk GZC / stan'};
const actuatorNames={pumpSolar:'Pompa solarna',pumpCO:'Pompa CO',pumpCWU:'Pompa CWU',pumpCirculation:'Pompa cyrkulacji',pumpFireplace:'Pompa kominka',fan:'Wentylator',fan2Exhaust:'Wentylator wyci\u0105gowy 2',feeder:'Podajnik',feederOuter:'Podajnik zewn\u0119trzny',feeder2Additional:'Dodatkowy podajnik 2',lighter:'Zapalarka',alarmOutput:'Wyj\u015bcie alarmowe',outerBoiler:'Kocio\u0142 zewn\u0119trzny',blowFan1:'Nadmuch 1',blowFan2:'Nadmuch 2'};
function currentName(key){if(currentNames[key])return currentNames[key];const actuator=key.replace(/(Works|Active)$/,'');if(actuatorNames[actuator])return actuatorNames[actuator]+(/(Works|Active)$/.test(key)?' / stan':' / dost\u0119pno\u015b\u0107');const match=key.match(/^(mixerTemp|mixerSetTemp|mixerPumpWorks|ecoSterTemp|ecoSterSetTemp|ecoSterMode|ecoSterContacts|ecoSterDaySched)(\d+)$/);if(match){const family={mixerTemp:'Temperatura mieszacza',mixerSetTemp:'Zadana mieszacza',mixerPumpWorks:'Pompa mieszacza / stan',ecoSterTemp:'Temperatura ecoSTER',ecoSterSetTemp:'Zadana ecoSTER',ecoSterMode:'Tryb ecoSTER',ecoSterContacts:'Styk ecoSTER',ecoSterDaySched:'Harmonogram dzienny ecoSTER'};return family[match[1]]+' '+match[2];}return key;}
function currentUnit(key){if(/^(temp|mixerTemp|mixerSetTemp|ecoSterTemp|ecoSterSetTemp)/.test(key))return '\u00b0C';return {boilerPower:'%',boilerPowerKW:'kW',fanPower:'%',fuelLevel:'%',fuelStream:'kg/h'}[key]||'';}
function targetSummary(target){if(!target)return '';if(target.legacy&&!target.active_profile)return 'Nastawa nieaktywnego profilu: '+temp(target.before)+' / aktywny cel pokojowy: '+temp(target.active_target);let result='Temperatura zadana teraz: '+temp(target.effective);if(target.legacy)result+=' / ta nastawa jest aktywna';else if(target.schedule_enabled&&typeof target.schedule_reduction==='number')result+=' / obni\u017cenie harmonogramu: '+temp(target.schedule_reduction);return result;}
function enumLabel(offset,value){const definition=state.enums[offset];if(!Number.isInteger(offset)||!definition)return null;const position=Number(value)-definition.first;return Number.isInteger(position)&&position>=0&&position<definition.values.length?definition.values[position]:null;}
const number=(value,digits=1)=>typeof value==='number'?value.toLocaleString('pl-PL',{maximumFractionDigits:digits,minimumFractionDigits:digits}):'-';
const temp=value=>typeof value==='number'?number(value)+' \u00b0C':'-';
const valueText=value=>value===null||value===undefined?'-':typeof value==='boolean'?(value?'Tak':'Nie'):typeof value==='number'?number(value,Number.isInteger(value)?0:2):String(value);
const timeText=value=>value?new Date(value).toLocaleTimeString('pl-PL'):'-';
function icons(){if(window.lucide)lucide.createIcons();}
function text(id,value){const node=$(id),next=String(value??'');if(node.textContent!==next)node.textContent=next;}
function badge(label,kind='neutral'){const span=document.createElement('span');span.className='status '+kind;span.textContent=label;return span;}
function cell(row,value,cls=''){const td=document.createElement('td');td.textContent=value;td.className=cls;row.append(td);return td;}
function preflightReadFailure(job){return job?.status==='failed'&&(job.kind==='prepare'&&job.dispatch_started!==true||['save','execute'].includes(job.kind)&&job.dispatch_started===false)&&['Brak zgodnego odczytu nastawy RS485','Brak zgodnego odczytu nastawy i aktywnego profilu RS485','Brak odczytu nastawy termostatu RS485','Odczyty nastawy i aktywnego profilu RS485 jeszcze nie sa zgodne. Nie wyslano zmiany'].includes(job.error);}
function preflightRecovered(){const job=state?.job;if(!preflightReadFailure(job)||!serverReachable||!state.fresh||state.error||!state.targets_fresh||state.write_transport!=='rs485'||!Number.isFinite(job.finished_ms)||job.finished_ms<=0||!Number.isFinite(state.target_read_ms)||state.target_read_ms<=job.finished_ms||state.menu_read_error)return false;const targets=state.targets||{};return job.setting_id?!!targets[job.setting_id]&&targets[job.setting_id].write_ready!==false:Object.keys(targets).length>0&&Object.keys(state.target_errors||{}).length===0;}
function notice(message,error=false,kind='operation'){
 if(error&&kind==='operation'&&preflightReadFailure(state?.job)&&message===state.job.error)kind='preflight';
 if(['connection','diagnostic','preflight'].includes(kind)&&noticeKind==='operation'&&noticeError)return;
 if(noticeTimer!==null){clearTimeout(noticeTimer);noticeTimer=null;}
 noticeKind=message?kind:'';noticeError=!!message&&error;text('notice',message);
 const success=!!message&&!error&&kind==='success',node=$('notice');node.classList.toggle('error',error);node.classList.toggle('success',success);node.setAttribute('role',error?'alert':'status');node.hidden=!message;
 if(success)noticeTimer=setTimeout(()=>{if(noticeKind==='success')notice('');},6000);
}
function resultNotice(result,accepted=['verified','unchanged']){const ok=accepted.includes(result.state);notice(result.message,!ok,ok?'success':'operation');}
function diagnosticRecovered(){const job=state?.job;if(!job||!['rs_probe','refresh','scan'].includes(job.kind)||!serverReachable||!state.fresh||state.error||!state.targets_fresh||!job.finished_ms)return false;return job.error==='Brak identyfikacji kotla po RS485'?state.rs485_identity_verified_ms>job.finished_ms:!state.menu_read_error&&state.target_read_ms>job.finished_ms;}
function renderJobNotice(){const job=state.job,recovered=diagnosticRecovered(),preflightOk=preflightRecovered();if(job?.status==='failed'&&lastNoticeJob!==job.id){lastNoticeJob=job.id;if(!recovered&&!preflightOk)notice(job.error,true,['rs_probe','refresh','scan'].includes(job.kind)?'diagnostic':'operation');}if(noticeKind==='diagnostic'&&recovered)notice('');if(noticeKind==='preflight'&&preflightOk)notice('Odczyt nastawy jest juz aktualny. Poprzedniej zmiany nie wyslano; mozesz zapisac ja ponownie.',false,'preflight-recovered');}
async function request(path,payload,signal){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000),cancel=()=>controller.abort();signal?.addEventListener('abort',cancel,{once:true});if(signal?.aborted)cancel();try{const response=await fetch(path,{method:payload?'POST':'GET',cache:'no-store',headers:payload?{'Content-Type':'application/json','X-Tester-Token':csrf,'X-Lazar-Request':'1'}:{},body:payload?JSON.stringify(payload):undefined,signal:controller.signal});const data=await response.json();if(!response.ok){if(response.status===401&&!$('esp-login').open)$('esp-login').showModal();const error=new Error(data.error||data.message||'HTTP '+response.status);error.status=response.status;error.busy=response.status===409&&data.busy===true;throw error;}return data;}finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel);}}
function selectView(next,remember=true){
 if(!Object.prototype.hasOwnProperty.call(titles,next))next='live';
 view=next;
 for(const section of document.querySelectorAll('[data-section]'))section.hidden=section.dataset.section!==next;
 for(const button of document.querySelectorAll('button[data-view]')){
  const active=button.dataset.view===next;button.classList.toggle('active',active);button.setAttribute('aria-current',active?'page':'false');
  if(active){const disclosure=button.closest('#local-diagnostics');if(disclosure)disclosure.open=true;}
 }
 text('view-title',titles[next]);text('screen-name',titles[next]);document.body.dataset.view=next;
 if(matchMedia('(max-width: 900px)').matches){document.body.classList.remove('nav-open');$('nav-toggle').setAttribute('aria-expanded','false');}
 if(remember&&window.EcoNavigation)EcoNavigation.remember(next);
 render();
}
function fresh(){return !!(serverReachable&&state?.fresh);}
function catalogProgress(value=state){
 const source=[value?.menu_read_error,value?.profile_status].filter(Boolean).join(' '),match=/Pobieranie katalogu RS485:\s*etap\s*(\d+)\s*\/\s*(\d+)(?:\s*,\s*nazwy\s*(\d+)\s*\/\s*(\d+))?/i.exec(source);
 if(value?.write_transport!=='rs485'||!match)return null;
 const stage=Number(match[1]),total=Number(match[2]),names=match[3]===undefined?null:Number(match[3]),namesTotal=match[4]===undefined?null:Number(match[4]);
 return Number.isInteger(stage)&&Number.isInteger(total)&&stage>0&&total>=stage?{stage,total,names,namesTotal}:null;
}
function render(){if(!state)return;const f=fresh(),curr=f?state.curr:{},direct=state.write_transport==='rs485',hybrid=state.write_transport==='hybrid';text('model',state.observed_controller||state.system.controllerID||'Sterownik');text('address',direct?'piec.local / RS485':state.host);text('version',state.version);text('connection',!serverReachable?'Panel niedost\u0119pny':state.connected?(f?'Po\u0142\u0105czony':'Dane nieaktualne'):'Niepo\u0142\u0105czony');$('connection').className='status '+(f?'good':state.error||!serverReachable?'bad':'neutral');text('read-time',state.last_read_utc?'Odczyt '+timeText(state.last_read_utc)+' / '+number(state.age_seconds)+' s temu':'Brak odczytu');text('count-fields',Object.keys(state.values).length);text('count-menu',state.menu.length);text('footer-status',state.error||(!serverReachable?'Brak odpowiedzi panelu':direct?(f?'RS485 / aktualne dane':'RS485 / oczekiwanie'):state.latency_ms===null?'Brak odczytu':'HTTP '+state.latency_ms+' ms'));text('footer-source',direct?'ESP / RS485':hybrid?'RS485 pasywny / zapis ecoNET':'Lokalny ecoNET / HTTP');text('local-mark',direct?'ESP / RS485':hybrid?'RS485 + ecoNET':'ecoNET / HTTP');$('nav-econet').hidden=direct;$('nav-esp').hidden=!direct;const health=state.econet_health||{};text('econet-health','ecoNET '+(health.host||state.host)+': '+(!health.fresh?'sprawdzanie':health.api_ok?'dost\u0119pny':health.available?'odpowiada / b\u0142\u0105d API':'niedost\u0119pny'));$('econet-health').className='status '+(!health.fresh?'neutral':health.api_ok?'good':health.available?'warn':'bad');$('econet-health').title=health.checked?'Sprawdzono '+timeText(health.checked)+' / '+number(health.age_seconds)+' s temu'+(health.http_status?' / HTTP '+health.http_status:''):'';
 const catalog=catalogProgress(),busy=actionBusy||state.busy||!state.system.controllerID;for(const id of ['refresh','scan'])$(id).disabled=busy;
 $('export').disabled=!state.system.controllerID||!!catalog;$('export').title=catalog?'Poczekaj na pełny katalog RS485; do diagnostyki użyj eksportu awaryjnego.':'';$('export-emergency').hidden=!catalog;$('export-emergency').disabled=!state.system.controllerID;
 const banner=$('catalog-banner');banner.hidden=!catalog;if(catalog){text('catalog-title','Trwa pobieranie pełnego katalogu ustawień RS485');text('catalog-detail','Etap '+catalog.stage+' z '+catalog.total+(catalog.names!==null?' · nazwy '+catalog.names+' z '+catalog.namesTotal:'')+'. Nie odświeżaj ani nie uruchamiaj ponownie.');$('catalog-progress').max=catalog.total;$('catalog-progress').value=catalog.stage;}
 if(!$('transport-dialog').open)$('transport-select').value=state.write_transport||'econet';$('transport-select').disabled=busy||!!ticket||!!controlTicket;
 const transport=state.write_transport==='rs485'?(catalog?'RS485 / katalog '+catalog.stage+'/'+catalog.total:state.menu_read_error?'RS485 / błąd katalogu':'RS485 / katalog gotowy'):state.write_transport==='hybrid'?'RS485 pasywny / zapis ecoNET':'ecoNET / HTTP';text('transport-state',transport);$('transport-state').className='status '+(catalog?'warn':direct&&!state.menu_read_error?'good':'neutral');
 $('progress').hidden=state.job?.status!=='running';if(state.job?.status==='running'){text('progress-label',state.job.step||({prepare:'Sprawdzanie nastawy',execute:'Zapis i odczyt zwrotny',refresh:'Odczyt',scan:'Sprawdzanie API'}[state.job.kind]||state.job.kind));const [done,total]=state.job.progress||[0,0];if(total){$('progress-value').max=total;$('progress-value').value=done;}else $('progress-value').removeAttribute('value');}
 renderJobNotice();if(view==='live')renderLive(curr,f);if(view==='data')renderData(f);if(view==='menu')renderMenu();if(view==='api')renderApi();if(view==='tests')renderTests(curr,f,busy);
 if(view==='api')renderCapabilities();
 renderControl();
 if(window.EcoMirror)EcoMirror.render(view,state,f);
 if(window.EcoCwuPump)EcoCwuPump.show(view==='pump');
 if(window.EcoNetwork)EcoNetwork.render(state.esp_network);
 if(window.EcoWifi)EcoWifi.render(state.esp_network);
 if(window.EcoWifiSignal)EcoWifiSignal.render(state.esp_network,serverReachable);
 if(window.EcoAlarmBadge)EcoAlarmBadge.render(state,f);
 if(window.EcoDevice&&view==='settings')EcoDevice.render(state.esp_device,serverReachable);
 if(window.EcoCompatibility?.render)EcoCompatibility.render(state,serverReachable);
 if(window.EcoSampling)EcoSampling.render(state?.sampling,serverReachable);
 if(window.EcoBoilerClock)EcoBoilerClock.render(state?.boiler_clock,serverReachable);
 for(const button of document.querySelectorAll('button[data-write-id],[data-write-id] button')){const id=button.closest('[data-write-id]').dataset.writeId,target=state.targets?.[id];if(target?.write_ready===false){button.disabled=true;button.title=target.write_error||'Zapis zablokowany';button.dataset.writeBlocked='true';}else if(button.dataset.writeBlocked){button.removeAttribute('title');delete button.dataset.writeBlocked;}}
 if(view==='menu'&&!state.targets_fresh)for(const row of $('menu-rows').rows)if(row.cells.length===6)row.cells[2].textContent='---';
 if(view==='menu'&&menuSelection!==null){const selected=state.menu.find(item=>item.index===menuSelection);if(selected){text('menu-name',selected.index+' / '+selected.name);text('menu-description',selected.description||'');text('menu-json',JSON.stringify(selected,null,2));}}
}
function renderLive(curr,f){$('measurements').classList.toggle('stale',!f);for(const [id,key] of [['temp-co','tempCO'],['temp-cwu','tempCWU'],['temp-room','ecoSterTemp1'],['temp-outside','tempExternalSensor'],['temp-exhaust','tempFlueGas'],['temp-mixer','mixerTemp1']])text(id,temp(curr[key]));for(const [id,key] of [['target-co','tempCOSet'],['target-cwu','tempCWUSet'],['target-room','ecoSterSetTemp1'],['target-mixer','mixerSetTemp1']])text(id,'Bie\u017c\u0105ca zadana: '+temp(curr[key]));for(const [element,id] of [['target-co','1280'],['target-cwu','1281']]){const target=state.targets?.[id];if(f&&state.targets_fresh&&target)text(element,'Bazowa: '+temp(target.before)+' / bie\u017c\u0105ca: '+temp(target.effective));}text('state-mode','Stan kot\u0142a: '+modeLabel(curr.mode));
 const outputs=$('outputs');outputs.replaceChildren();for(const [name,key] of [['Pompa CO','pumpCOWorks'],['Pompa CWU','pumpCWUWorks'],['Wentylator','fanWorks'],['Podajnik','feederWorks'],['Zapalarka','lighterWorks'],['Pompa mieszacza 1','mixerPumpWorks1'],['Pompa cyrkulacji','pumpCirculationWorks'],['Wyj\u015bcie alarmowe','alarmOutputWorks']]){const row=document.createElement('div');row.className='output'+(curr[key]?' on':'');const label=document.createElement('span'),value=document.createElement('span');label.textContent=name;value.textContent=typeof curr[key]==='boolean'?(curr[key]?'ON':'OFF'):'-';row.append(label,value);outputs.append(row);}
 const device=$('device');device.replaceChildren();for(const [label,value] of [['ecoNET',state.system.softVer],['Modu\u0142 A',state.system.moduleASoftVer],['Panel',state.system.modulePanelSoftVer],['Adres IP',state.host],['Poziom paliwa',typeof curr.fuelLevel==='number'?valueText(curr.fuelLevel)+' %':'-'],['Moc kot\u0142a',typeof curr.boilerPowerKW==='number'?valueText(curr.boilerPowerKW)+' kW':'-']]){const div=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=value||'-';div.append(dt,dd);device.append(div);}drawChart();}
function drawChart(){
 if(window.EcoHistory)EcoHistory.render();
}
function empty(body,colspan){if(body.children.length)return;const tr=document.createElement('tr'),td=cell(tr,'Brak danych','empty');td.colSpan=colspan;body.append(tr);}
function renderData(f){const query=$('data-search').value.trim().toLocaleLowerCase('pl'),source=$('data-source').value,only=source==='all'&&$('named-only').checked,body=$('data-rows');body.replaceChildren();$('named-only').disabled=source!=='all';let count=0;const known=Object.keys(state.values).filter(id=>state.names[id]?.name).length;const rows=source==='current'?Object.entries(state.curr).sort((a,b)=>currentName(a[0]).localeCompare(currentName(b[0]),'pl')):Object.entries(state.values).sort((a,b)=>Number(a[0])-Number(b[0]));for(const [id,value] of rows){const meta=state.names[id],name=source==='current'?currentName(id):meta?.name||'RAW / ID '+id;if(source==='named'&&!meta?.name||source==='raw'&&meta?.name||only&&!meta?.name)continue;if(query&&!(`${id} ${name}`.toLocaleLowerCase('pl').includes(query)))continue;count++;const row=document.createElement('tr');cell(row,id,source==='current'?'':'number');cell(row,name);const code=meta?.unit;cell(row,f?(source!=='current'&&code>=31&&value!==null?enumLabel(meta.special,value):null)??valueText(value):'-',code>=31?'':'number');cell(row,source==='current'?currentUnit(id):Number.isInteger(code)&&code>=0&&code<state.units.length?state.units[code]:code>=31||code===undefined?'-':'kod '+code);body.append(row);}text('data-result',count+' pozycji');text('data-coverage','Odczyty nazwane: '+Object.keys(state.curr).length+' / ID opisane przez sterownik: '+known+' / ID RAW: '+(Object.keys(state.values).length-known));empty(body,4);}
function renderMenu(){const query=$('menu-search').value.trim().toLocaleLowerCase('pl'),filter=$('menu-filter').value,select=$('menu-category'),body=$('menu-rows');const groups=[...new Set(state.menu.map(item=>item.category).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pl')),signature=JSON.stringify(groups);if(select.dataset.signature!==signature){const previous=select.value;select.replaceChildren(new Option('Wszystkie grupy','all'));for(const group of groups)select.append(new Option(group,group));select.dataset.signature=signature;select.value=groups.includes(previous)?previous:'all';}body.replaceChildren();let count=0;for(const item of state.menu){if(query&&!(`${item.index} ${item.name} ${item.category||''}`.toLocaleLowerCase('pl').includes(query)))continue;if(select.value!=='all'&&item.category!==select.value)continue;if(filter==='editable'&&(!item.metadata.edit||item.locked||!item.in_structure))continue;if(filter==='locked'&&!item.locked&&!item.pass_index)continue;if(filter==='outside'&&item.in_structure)continue;count++;const row=document.createElement('tr');cell(row,item.index,'number');const label=cell(row,item.name),category=document.createElement('div');category.className='muted';category.textContent=item.category||'Poza struktur\u0105 menu';label.append(category);cell(row,(item.enum_text??valueText(item.metadata.value))+(item.unit_name?' '+item.unit_name:''),item.enum_text===null?'number':'');cell(row,valueText(item.metadata.minv)+' - '+valueText(item.metadata.maxv),'number');const access=cell(row,'');access.append(badge(!item.in_structure?'Poza menu':item.locked?'Blokada':item.pass_index?'Kod serwisowy':item.metadata.edit?'Edytowalny':'Odczyt',item.locked||item.pass_index?'warn':'neutral'));const action=cell(row,''),button=document.createElement('button');button.className='icon table-action';button.title='Szczeg\u00f3\u0142y parametru '+item.index;button.setAttribute('aria-label',button.title);const icon=document.createElement('i');const writeId=item.write_enabled?item.write_id:null;icon.dataset.lucide=writeId?'pencil':'info';if(writeId){button.title='Zmie\u0144: '+item.name;button.setAttribute('aria-label',button.title);button.disabled=!fresh()||!state.targets_fresh||!state.targets?.[writeId]||actionBusy||state.busy;}button.append(icon);button.onclick=()=>writeId?EcoMirror.openTemperature(writeId):showMenu(item);action.append(button);body.append(row);}text('menu-result',count+' / '+state.menu.length);empty(body,6);icons();}
function showMenu(item){menuSelection=item.index;$('menu-detail').hidden=false;text('menu-name',item.index+' / '+item.name);text('menu-description',item.description||'Brak opisu');text('menu-json',JSON.stringify(item,null,2));$('menu-detail').scrollIntoView({behavior:'smooth',block:'start'});}
function renderApi(){const body=$('api-rows');body.replaceChildren();for(const [endpoint,item] of Object.entries(state.endpoints)){const row=document.createElement('tr');cell(row,'/econet/'+endpoint);const result=cell(row,'');result.append(badge(item.state==='ok'?'Odczyt OK':'B\u0142\u0105d API',item.state==='ok'?'good':'warn'));if(item.error){const detail=document.createElement('div');detail.textContent=item.error;detail.className='muted';result.append(detail);}cell(row,valueText(item.count),'number');cell(row,item.latency_ms===undefined?'-':item.latency_ms+' ms','number');cell(row,timeText(item.checked),'number');body.append(row);}empty(body,5);text('versions',JSON.stringify(state.versions||{},null,2));}
function renderTests(curr,f,busy){for(const id of ['1280','1281']){const target=state.targets?.[id],valid=f&&state.targets_fresh&&target,value=valid?target.before:null; text('write-current-'+id,temp(value));text('write-effective-'+id,valid?targetSummary(target):state.target_errors?.[id]||'Brak aktualnego odczytu menu');text('write-range-'+id,valid?'Zakres: '+target.min+' - '+target.max+' \u00b0C':'Zakres: -');const input=$('write-value-'+id);if(valid){input.min=target.min;input.max=target.max;}if(input.value===''&&typeof value==='number')input.value=value;document.querySelector(`[data-write-id="${id}"] button`).disabled=busy||!valid;}text('write-count','Wys\u0142ane polecenia: '+state.write_count);const history=$('test-history');history.replaceChildren();const statusLabels={verified:'Potwierdzona',unverified:'Niepotwierdzona',observed_only:'Odczyt bez ACK',bez_zapisu:'Bez zapisu',odczytane:'Odczytane',blad:'B\u0142\u0105d',pending:'W toku',interrupted:'Wynik nieznany'};for(const item of state.tests){const entry=document.createElement('div');entry.className='test-entry';const top=document.createElement('div');top.className='test-top';const heading=document.createElement('strong');heading.textContent=item.name||({scan:'Katalog i API',prepare:'Przygotowanie nastawy',refresh:'Odczyt',execute:'Test zapisu'}[item.kind]||item.kind);const good=['verified','odczytane','bez_zapisu'].includes(item.result);top.append(heading,badge(statusLabels[item.result]||item.result,good?'good':item.result==='blad'?'bad':'warn'));const timing=document.createElement('div');timing.className='muted';timing.textContent=timeText(item.time);const message=document.createElement('p');message.textContent=item.message||('Pola: '+(item.fields??'-')+' / nazwy: '+(item.names??'-')+' / menu: '+(item.menu??'-'));const details=document.createElement('details'),summary=document.createElement('summary'),pre=document.createElement('pre');summary.textContent='Szczeg\u00f3\u0142y';pre.textContent=JSON.stringify(item,null,2);details.append(summary,pre);entry.append(top,timing,message,details);history.append(entry);}if(!history.children.length){const empty=document.createElement('p');empty.className='muted';empty.textContent='Brak test\u00f3w';history.append(empty);}}
function renderCapabilities(){
 const body=$('capability-rows');body.replaceChildren();
 const verified=id=>state.tests.some(test=>test.kind==='write'&&test.id===id&&test.result==='verified')?'Potwierdzony przez API':'Nieprzetestowany';
 const schedules=state.schedules?.ecomaxSchedules;
 const rows=[['Dane bie\u017c\u0105ce',Object.keys(state.values).length+' ID','-'],['Menu nastaw',state.menu.length+' pozycji',Object.keys(state.targets||{}).length+' dost\u0119pnych zapis\u00f3w'],['Temperatura CO','Limity sterownika',verified('1280')],['Temperatura CWU','Limity sterownika',verified('1281')],['Temperatura mieszacza 1','Limity sterownika',verified('1287')],['Tryb ecoSTER 1','Aktualny tryb + flaga',verified('legacy:STER_MODE_1')],['Profile ecoSTER','Aktywny cel / pami\u0119\u0107 ecoNET','Zapis; nieaktywne wymagaj\u0105 niezale\u017cnego potwierdzenia'],['Alarmy',Array.isArray(state.alarms)?state.alarms.length+' zg\u0142osze\u0144':'Brak danych','-'],['Harmonogramy',schedules?Object.keys(schedules).length+' zestaw\u00f3w':'Brak danych',state.write_transport==='rs485'?'Zapis tygodnia przez RS485 / odczyt zwrotny':'Zapis tygodnia przez lokalny ecoNET'],['Start / stop kot\u0142a','Stan: '+modeLabel(state.curr.mode),(state.controls?.transport==='rs485'?'RS485':'ecoNET lokalnie')+' / potwierdzenie u\u017cytkownika'],['Nastawy instalacyjne','Wed\u0142ug blokad menu','Lokalny ecoNET / dodatkowe potwierdzenie']];
 for(const [label,read,write]of rows){const row=document.createElement('tr');cell(row,label);cell(row,read);cell(row,write);body.append(row);}
 text('alarms-json',JSON.stringify({alarms:state.alarms,names:state.alarm_names},null,2));text('schedules-json',JSON.stringify(state.schedules,null,2));
}
async function poll(){if(pollBusy||actionBusy)return;pollBusy=true;const epoch=actionEpoch;try{const wasOffline=!serverReachable;if(!csrf)csrf=(await request('/api/session')).csrf;const next=await (typeof EcoSync==='undefined'?request('/api/state'):EcoSync.load(request));if(actionBusy||epoch!==actionEpoch)return;state=next;if(typeof next.csrf==='string')csrf=next.csrf;serverReachable=true;if(wasOffline&&noticeKind==='connection')notice('');render();}catch(error){if(!actionBusy&&epoch===actionEpoch){serverReachable=false;render();}}finally{pollBusy=false;}}
async function run(path,payload={}){
 if(actionBusy)throw new Error('Trwa operacja.');
 const fast=state?.write_transport==='rs485'&&path.startsWith('/api/write/');actionBusy=true;actionEpoch++;notice('');render();
 try{
  let response;const submitDeadline=Date.now()+30000;
  for(;;){try{response=await request(path,payload);break;}catch(error){
   // Only an explicit busy rejection guarantees that no operation was accepted.
   if(!error.busy||path!=='/api/write/save'||Date.now()>=submitDeadline)throw error;
   await new Promise(resolve=>setTimeout(resolve,500));
  }}
  const jobId=response.job.id,deadline=Date.now()+95000;let first=true;
  while(Date.now()<deadline){
   if(!fast||!first)await new Promise(resolve=>setTimeout(resolve,fast?250:1000));first=false;
   let next;try{next=await request('/api/job?id='+encodeURIComponent(jobId));}catch(error){
    if([400,404,409].includes(error.status))throw error;
    serverReachable=false;render();notice('Trwa ponowne po\u0142\u0105czenie. Polecenie nie jest ponawiane.',true,'connection');continue;
   }
   if(typeof next.csrf==='string')csrf=next.csrf;
   if(next.job?.id!==jobId)throw new Error('Operacja zmieni\u0142a si\u0119. Sprawd\u017a histori\u0119 i aktualny odczyt; nie ponawiaj polecenia.');
   state={...state,job:next.job,busy:next.busy??next.job.status==='running'};serverReachable=true;if(noticeKind==='connection')notice('');render();
   if(next.job.status==='failed')throw new Error(next.job.error);
   if(next.job.status==='done'){
    const result=next.job.result;
    try{state=await (typeof EcoSync==='undefined'?request('/api/state'):EcoSync.load(request));if(typeof state.csrf==='string')csrf=state.csrf;serverReachable=true;render();}
    catch(error){serverReachable=false;render();notice('Wynik operacji odebrano. Ponawianie odczytu panelu.',true,'connection');}
    return result;
   }
  }
  throw new Error('Up\u0142yn\u0105\u0142 czas oczekiwania. Nie powtarzaj zapisu bez sprawdzenia odczytu.');
 }finally{actionBusy=false;render();}
}
async function saveTemperature(id,value,beforeWrite=()=>{}){
 if(savingTemperature||actionBusy)throw new Error('Trwa zapis temperatury.');
 if(!fresh()||!state.targets_fresh||!state.targets?.[id])throw new Error('Brak aktualnego odczytu nastawy.');
 if(state.targets[id].write_ready===false)throw new Error(state.targets[id].write_error||'Zapis tej nastawy jest zablokowany');
 savingTemperature=true;
 try{const result=await run('/api/write/save',{id,value,confirm:true});
  beforeWrite();resultNotice(result);return result;
 }finally{savingTemperature=false;render();}
}
for(const button of document.querySelectorAll('button[data-view]'))button.onclick=()=>selectView(button.dataset.view);
async function chooseTransport(transport,confirm=false){ticket=null;const result=await run('/api/transport',{transport,confirm_econet_disconnected:confirm});notice(result.message);}
async function prepareControl(action){controlTicket=null;try{controlTicket=await run('/api/control/prepare',{action});const start=action==='start';text('control-title',start?'W\u0142\u0105czy\u0107 kocio\u0142?':'Wy\u0142\u0105czy\u0107 kocio\u0142?');text('control-before','Obecny stan: '+modeLabel(controlTicket.before_mode));text('control-description',start?'Kocio\u0142 mo\u017ce rozpocz\u0105\u0107 rozpalanie. Potwierd\u017a, \u017ce instalacja jest gotowa do pracy.':'Sterownik przeprowadzi wygaszanie. To nie jest awaryjne odci\u0119cie zasilania.');if(start&&controlTicket.schedule_run)text('control-description','Harmonogram zostanie rozszerzony od teraz do końca najbliższego okresu pracy: '+controlTicket.schedule_run.until+' (czas kotła). Potem wróci zwykły harmonogram. Termostat i zabezpieczenia nadal obowiązują.');text('control-confirm-label',start?'Potwierdzam gotowo\u015b\u0107 instalacji i uruchomienie kot\u0142a':'Potwierdzam polecenie wy\u0142\u0105czenia kot\u0142a');text('control-submit-label',start?'W\u0142\u0105cz kocio\u0142':'Wy\u0142\u0105cz kocio\u0142');$('control-checkbox').checked=false;$('control-dialog').showModal();render();}catch(error){controlTicket=null;notice(error.message,true);render();}}
$('boiler-start').onclick=()=>prepareControl('start');$('boiler-stop').onclick=()=>prepareControl('stop');
function cancelControl(){controlTicket=null;$('control-dialog').close();render();}
for(const id of ['control-cancel','control-close'])$(id).onclick=cancelControl;
$('control-dialog').addEventListener('cancel',()=>{controlTicket=null;render();});$('control-checkbox').onchange=()=>renderControl();
$('control-form').onsubmit=async event=>{event.preventDefault();if(!controlTicket||!$('control-checkbox').checked)return;const token=controlTicket.token;controlTicket=null;$('control-dialog').close();try{const result=await run('/api/control/execute',{token,confirm:true});resultNotice(result);}catch(error){notice(error.message,true);}};
$('transport-select').onchange=async()=>{const mode=$('transport-select').value;if(mode==='rs485'){$('transport-confirm').checked=false;text('transport-error','');$('transport-dialog').showModal();}else try{await chooseTransport(mode);}catch(error){notice(error.message,true);render();}};
$('transport-cancel').onclick=()=>{$('transport-dialog').close();render();};$('transport-dialog').addEventListener('cancel',()=>render());
$('transport-form').onsubmit=async event=>{event.preventDefault();event.submitter.disabled=true;try{await chooseTransport('rs485',true);$('transport-dialog').close();render();}catch(error){text('transport-error',error.message);}finally{event.submitter.disabled=false;}};
for(const id of ['data-search','data-source','named-only','menu-search','menu-filter','menu-category'])$(id).addEventListener(id.includes('search')?'input':'change',()=>render());
$('menu-close').onclick=()=>{$('menu-detail').hidden=true;menuSelection=null;};
$('connect-open').onclick=()=>{$('host').value=state?.host||'';$('username').value=state?.username||'';$('connect-dialog').showModal();};$('connect-close').onclick=()=>$('connect-dialog').close();
$('connect-form').onsubmit=async event=>{event.preventDefault();text('connect-error','');const button=event.submitter;button.disabled=true;try{await run('/api/connect',{host:$('host').value.trim(),username:$('username').value,password:$('password').value});$('password').value='';$('connect-dialog').close();notice('');}catch(error){text('connect-error',error.message);}finally{button.disabled=false;}};
for(const [id,path] of [['refresh','/api/refresh'],['scan','/api/scan']])$(id).onclick=()=>run(path).catch(error=>notice(error.message,true,'diagnostic'));
async function downloadReport(emergency=false){
 const pending=catalogProgress();if(pending&&!emergency)throw new Error('Trwa pobieranie pełnego katalogu RS485. Zwykły raport będzie dostępny po zakończeniu.');
 const report=await request('/api/export'),blob=new Blob([JSON.stringify(report,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='econet-test'+(emergency?'-niepelny':'')+'-'+new Date().toISOString().slice(0,19).replaceAll(':','-')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 if(emergency)notice('Pobrano niepełny raport awaryjny. Katalog RS485 nadal jest w trakcie pobierania.',false,'success');
}
$('export').onclick=()=>downloadReport().catch(error=>notice(error.message,true));$('export-emergency').onclick=()=>downloadReport(true).catch(error=>notice(error.message,true));
for(const form of document.querySelectorAll('.write-form'))form.onsubmit=async event=>{event.preventDefault();try{await saveTemperature(form.dataset.writeId,Number($('write-value-'+form.dataset.writeId).value));}catch(error){notice(error.message,true);}};
window.addEventListener('resize',()=>{if(view==='history')drawChart();});
document.addEventListener('visibilitychange',poll);
window.addEventListener('focus',poll);
if(window.EcoMirror)EcoMirror.init();
if(window.EcoNetwork)EcoNetwork.init();
if(window.EcoWifi)EcoWifi.init();
if(window.EcoUpdates)EcoUpdates.init();
if(window.EcoTailnet)EcoTailnet.init();
if(window.EcoBoilerClock)EcoBoilerClock.init();
if(window.EcoSampling)EcoSampling.init();
if(window.EcoManualOta)EcoManualOta.init();
if(window.EcoAccess)EcoAccess.init();
if(window.EcoCwuPump)EcoCwuPump.init();
if(window.EcoNavigation)EcoNavigation.init(Object.keys(titles),next=>selectView(next,false));
let espPollTimer=null,espPollInterval=2000;
function applyPanelInterval(value){if(!Number.isInteger(value)||value<500||value>10000||value%100)return;if(espPollTimer&&espPollInterval===value)return;espPollInterval=value;if(espPollTimer)clearInterval(espPollTimer);espPollTimer=setInterval(poll,value);}
async function bootPanel(){if(!espPollTimer)applyPanelInterval(espPollInterval);csrf=(await request('/api/session')).csrf;await request('/api/panel/clock',{epoch:Date.now()/1000});$('esp-login').close();await poll();if(state?.requires_configuration&&state.write_transport!=='rs485')$('connect-dialog').showModal();}
$('esp-login-form').onsubmit=async event=>{event.preventDefault();event.submitter.disabled=true;try{const response=await fetch('/api/login',{method:'POST',headers:{'Authorization':'Basic '+btoa($('esp-user').value+':'+$('esp-password').value),'X-Lazar-Request':'1','X-Lazar-Remember':$('esp-remember').checked?'1':'0'}});if(!response.ok){const error=await response.json();throw new Error(error.message||'Nieprawidlowe haslo ESP');}$('esp-password').value='';await bootPanel();notice('');}catch(error){text('esp-login-error',error.message);}finally{event.submitter.disabled=false;}};
$('esp-login').addEventListener('cancel',event=>event.preventDefault());
$('esp-logout').onclick=async()=>{try{await request('/api/logout',{});if(espPollTimer)clearInterval(espPollTimer);espPollTimer=null;csrf='';serverReachable=false;render();$('esp-login').showModal();}catch(error){notice(error.message,true);}};
(async()=>{icons();try{await bootPanel();}catch(error){notice(error.message,true);}})();
