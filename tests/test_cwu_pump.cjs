const test=require('node:test');
const assert=require('node:assert/strict');
const {paint,validWeek,validSettings,sameDevice,healthWarning,eventText}=require('../src/panel_web/cwu_pump.js');
const empty=()=>Array.from({length:7},()=>Array(6).fill(0));
test('Tapo credential repair matches paired MAC across DHCP changes without trusting a reused IP',()=>{
 const paired={paired:true,host:'192.0.2.1',mac:'021122334455'};
 assert.equal(sameDevice(paired,{host:'192.0.2.2',mac:paired.mac}),true);
 assert.equal(sameDevice(paired,{host:paired.host,mac:''}),true);
 assert.equal(sameDevice(paired,{host:paired.host,mac:'021122334466'}),false);
 assert.equal(sameDevice({...paired,paired:false},{host:paired.host,mac:paired.mac}),false);
});
test('CWU circulation week is Monday first and retains all 336 half-hours',()=>{
 const week=paint(empty(),[0,0],[0,0],true);assert.equal(week[0][0],128);assert.equal(week[6][0],0);
 const last=paint(week,[6,47],[6,47],true);assert.equal(last[6][5],1);assert.equal(last[0][0],128);
 const work=paint(empty(),[0,12],[4,15],true);
 assert.equal(work[0][1],15);assert.equal(work[4][1],15);assert.equal(work[5][1],0);
 assert.ok(validWeek(work));assert.deepEqual(paint(work,[0,12],[4,15],false),empty());
});
test('pump settings reject missing, reversed, nonfinite or too-close thresholds',()=>{
 const settings={lower:40,upper:45,mode:1,schedule_enabled:false,week:empty()};assert.ok(validSettings(settings));
 for(const patch of [{lower:NaN},{upper:Infinity},{lower:45},{upper:40.1},{lower:4},{upper:86},{mode:4},{schedule_enabled:'false'},{week:[]}])assert.equal(validSettings({...settings,...patch}),false);
 assert.throws(()=>paint(empty(),[7,0],[0,0],true));assert.throws(()=>paint(empty(),[0,0],[0,48],true));
});


test('pump warnings distinguish a cold OFF decision from a confirmed relay OFF',()=>{
 const good={enabled:true,armed:true,fresh:true,sensor_fresh:true,on:false,pending:false,diagnostics:{desired_on:false}};
 assert.equal(healthWarning(good),'');
 assert.match(healthWarning({...good,on:true}),/nie ma jeszcze potwierdzenia wyłączenia/);
 assert.match(healthWarning({...good,fresh:false,on:null}),/Pompka może nadal pracować/);
 assert.match(healthWarning({...good,sensor_fresh:false}),/Brak aktualnej temperatury/);
 assert.match(healthWarning({...good,auth_blocked:true,fresh:false}),/Logowanie.*wstrzymane/);
 assert.equal(healthWarning({...good,enabled:false}),'');
 assert.doesNotMatch(eventText({kind:'command',desired_on:false,on:true}),/potwierdziło/);
 assert.match(eventText({kind:'unconfirmed',desired_on:false,on:null}),/Brak potwierdzenia/);
 assert.match(eventText({kind:'confirmed',desired_on:false,on:false}),/Tapo potwierdziło: wyłączona/);
});
