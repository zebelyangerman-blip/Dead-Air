/* ЧЁРНЫЙ КАНАЛ — симуляция и физические сигналы аппаратной. */
(function(){
"use strict";
const DE=window.DE=window.DE||{};const G=DE._G={};
DE.input={yawT:0,pitchT:0,mx:0,my:0};
const S=DE.S={mode:'boot'};
const F=DE.F={ann:{},cho:{},view:{},ed:{},sil:{}};
G.DIFFS=[{name:'СТАЖЁР',hourLen:70,drain:.75,agr:.75,grace:1.35,surgeGrace:2.8,editorGrace:9},
 {name:'ОПЕРАТОР',hourLen:80,drain:.95,agr:1,grace:1,surgeGrace:2.2,editorGrace:7.5},
 {name:'ГЛ. ИНЖЕНЕР',hourLen:82,drain:1,agr:1.2,grace:.78,surgeGrace:1.8,editorGrace:6}];
G.NANN=[2,3,4.2,4.65];G.NCHO=[1.2,2,3,3.3];G.NVIEW=[0,1.8,2.8,3.1];
G.GRAPH=[[1,3],[0,2,4],[1,5],[0,4],[1,3,7],[2],[],[4]];
G.DIST=[3,2,3,2,1,4,9,0];G.PAN=[.4,-.4,-.5,.5,-.3,.6,0,-.8];
function R(){return DE.rng();}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function agr(base,ramp){return (base+S.hour*ramp)*G.DIFFS[S.diff].agr;}
function annAgr(){return agr(G.NANN[S.night-1],.55);}
function choAgr(){return agr(G.NCHO[S.night-1],.35);}
function viewAgr(){return agr(G.NVIEW[S.night-1],.3);}
G.reset=function(n,d,seed){const D=G.DIFFS[d];
 DE.setSeed(seed!=null?seed:((Date.now()&0xffffffff)^(R()*0xffffffff))>>>0);
 Object.assign(S,{mode:'brief',night:n,diff:d,t:0,hour:0,hourLen:D.hourLen,power:100,door:0,doorClosed:false,lamp:false,monitor:false,monAnim:0,cam:0,
  toneT:0,toneCd:0,maskT:0,surgeT:0,blackout:false,blackoutT:0,jingled:false,scareAt:0,scare:null,dawnT:0,purgeProg:0,purgeHeld:false,purgeChannel:-1,
  phoneRung:false,phoneT:0,phoneAnswered:false,threat:0,cause:'',deadType:null,evT:14+R()*10,dreadAcc:0,heartAcc:0,
  pos:'center',posAge:0,fanOn:true,fanOffT:0,temperature:18,overheatT:0,overheated:false,heatFx:0,heatSpasm:0,breaker:false,viewerStrike:0,
  windowPenalty:false,windowGlitch:0,demagHeld:false,demagProg:0,copyBFlipped:false,
  micro:null,microCount:0,microLast:-90,microAt:D.hourLen*(1.34+(DE.seed%230)/1000),monitorHeld:0,intro:null,
  blackoutPhase:0,blackoutPlan:null,clockDisturb:0,clockTick:1,tapeCounter:0,events:{},day:false,prologue:null,twilightT:0});
 S.stats={repels:0,purges:0,tones:0,surges:0};G.hs={};G.firstIntrusion=true;
 Object.assign(F.ann,{state:'cooldown',node:0,prevNode:0,moveT:0,next:4+R()*3,walkT:0,irrit:0,nearT:0,wait:0,patience:0,grace:0,doorHold:0,cd:6+R()*5,knocked:false,irritWarned:false});
 Object.assign(F.cho,{stage:0,t:0,next:12+R()*8,grace:0,cd:8+R()*6});
 Object.assign(F.view,{state:'idle',ch:-1,t:0,limit:12,cd:16+R()*10,fakeCh:-1,fakeT:0,fakeNext:18+R()*12});
 Object.assign(F.ed,{stage:0,t:0,next:14+R()*12,grace:0});
 Object.assign(F.sil,{active:false,sight:'',age:0,t:0,phase:0,scheduled:n===4?[.235+R()*.11,.685+R()*.14].slice(0,1+(R()<.68)):[],eligibleAt:3.18+R()*1.02,checked:false});
 DE.World.reset();DE.Cams.reset();DE.Audio.reset();};
function hint(key,msg,cls){if(!DE.save.assistCues||G.hs[key])return;G.hs[key]=1;DE.UI.hint(msg,cls||'',4.5);}
function retreat(a,node,kind){a.state='cooldown';a.cd=5+R()*4;a.node=node;a.walkT=0;a.irrit=0;a.knocked=false;
 if(kind==='repel'){S.stats.repels++;DE.Audio.clank(.05);DE.Audio.thud(-.7);DE.UI.toast('Заслонка выдержала. Шаги удаляются.','');}
 else{S.stats.repels++;DE.Audio.thud(-.6);}}
function annMove(a){const nb=G.GRAPH[a.node];let tot=0;const ws=nb.map(n=>{const w=1/(1+G.DIST[n]);tot+=w;return w;});
 let r=R()*tot,pick=nb[0];for(let i=0;i<nb.length;i++){r-=ws[i];if(r<=0){pick=nb[i];break;}}
 a.prevNode=a.node;a.node=pick;a.walkT=0;
 DE.Audio.step(G.PAN[pick],G.DIST[pick]===0?.55:(G.DIST[pick]<=2?.4:.24));
 if(pick===7){a.state='near';a.nearT=0;a.patience=0;a.wait=2.6+R()*1.8;a.knocked=false;DE.Audio.breath(-.8);
  hint('near','Он в коридоре у аппаратной. Проверь дверь лампой [E] или закрой заслонку [Q].','warn');}}
function annTick(dt){const a=F.ann;a.walkT+=dt;
 if(a.state==='cooldown'){a.cd-=dt;if(a.cd<=0){a.state='roam';a.moveT=0;a.next=3.2+R()*3.5;}return;}
 if(a.state==='roam'){
  const watched=S.monitor&&S.cam===a.node&&S.surgeT<=0;
  if(watched){a.irrit+=dt;
   if(a.irrit>4&&!a.irritWarned){a.irritWarned=true;DE.Audio.irritWarn();DE.Cams.edgePulse();DE.UI.toast('Он злится под твоим взглядом. Отвернись!','warn');}
   if(a.irrit>6){S.power=Math.max(0,S.power-2);DE.Cams.glitch();DE.Audio.camSwitch();DE.Audio.thud(-.6);DE.World.shake(.25);
    a.node=0;a.walkT=0;a.irrit=0;a.irritWarned=false;a.state='cooldown';a.cd=4;DE.UI.toast('Помеха ударила по питанию.','bad');}
   return;}
  a.irrit=Math.max(0,a.irrit-dt*.5);a.irritWarned=false;a.moveT+=dt;
  if(a.moveT>=a.next){a.moveT=0;a.next=3.2+R()*3.5;if(R()<clamp(.28+annAgr()*.09,.1,.9))annMove(a);}return;}
 if(a.state==='near'){a.nearT+=dt;
  if(!a.knocked&&a.nearT>a.wait-.9){a.knocked=true;DE.Audio.knock(-.8);}
  if(S.doorClosed){a.patience+=dt;if(a.patience>7)retreat(a,4,'block');return;}
  if(a.nearT>a.wait){a.state='door';a.grace=clamp((6.8-annAgr()*.4)*G.DIFFS[S.diff].grace,3.2,8);a.doorHold=0;
   DE.Audio.breath(-.8);hint('door','ОН У ДВЕРИ. Закрой заслонку [Q]!','bad');}return;}
 if(a.state==='door'){
  if(S.surgeT>0)return;
  if(S.doorClosed){a.doorHold+=dt;if(a.doorHold>1.3)retreat(a,R()<.5?2:4,'repel');return;}
  a.grace-=dt;if(a.grace<=0)DE.Game.scare('announcer');}}
function choTick(dt){const c=F.cho;
 if(c.cd>0){c.cd-=dt;return;}
 const f=.55+choAgr()*.22;
 if(c.stage===0){c.t+=dt;if(c.t>c.next){c.t=0;c.next=(9+R()*7)/f;c.stage=1;DE.Audio.whisper(.6);DE.Audio.setChoir(1);
  hint('cho1','В вентиляции шёпот. Пока тихо — но слушай.','warn');}return;}
 if(c.stage===1){c.t+=dt;if(c.t>c.next){c.t=0;c.next=(8+R()*6)/f;c.stage=2;DE.Audio.scratch(.7);DE.Audio.setChoir(2);DE.World.flicker();
  hint('cho2','ХОР поёт в вентиляции. Готовь тон-генератор [T].','warn');}return;}
 if(c.stage===2){c.t+=dt;if(c.t>c.next){c.t=0;c.next=99;c.stage=3;c.grace=clamp((5.6-choAgr()*.25)*G.DIFFS[S.diff].grace,3.6,7.5);
  DE.Audio.scratch(.8);DE.Audio.setChoir(3);hint('cho3','ОН СПУСКАЕТСЯ. Включи тон 1 кГц [T]!','bad');}return;}
 if(c.stage===3){if(S.surgeT>0||S.diff<2&&F.ann.state==='door')return;
  c.grace-=dt;if(c.grace<=0)DE.Game.scare('choir');}}
function windowSurge(){
 if(S.pos!=='window'||S.windowPenalty||S.surgeT<=0)return;
 S.windowPenalty=true;S.windowGlitch=.48;S.power=Math.max(0,S.power-3);
 DE.World.shake(.41);DE.Audio.artifacts();
}
function viewTick(dt){const v=F.view;if(S.night<2||S.breaker)return;
 if(v.fakeT>0)v.fakeT-=dt;
 v.fakeNext-=dt;if(v.fakeNext<=0){v.fakeNext=20+R()*15;v.fakeCh=(R()*8)|0;if(v.fakeCh===v.ch)v.fakeCh=(v.fakeCh+1)%8;v.fakeT=4;}
 if(v.state==='idle'){v.cd-=dt;if(v.cd<=0){v.state='intrude';v.ch=(R()*8)|0;v.t=0;
  v.limit=clamp((13-viewAgr()*.5)*G.DIFFS[S.diff].grace,9,15);
  if(G.firstIntrusion){v.limit+=4;G.firstIntrusion=false;}
  DE.Audio.beep(1200,1);DE.Audio.artifacts();
  DE.Story?.unlockJournal('purge');
  DE.UI.toast('Вторжение сигнала: канал '+(v.ch+1),'warn');
  hint('view','ЗРИТЕЛЬ проступает в канале. Открой его [1–8] и удерживай ОЧИСТКУ [R].','warn');}return;}
 v.t+=dt;if(v.t>=v.limit){v.state='idle';v.cd=10+R()*6;
  S.surgeT=6;S.breaker=true;S.viewerStrike=.75;S.power=Math.max(0,S.power-6);
  S.windowPenalty=false;windowSurge();
  S.stats.surges++;S.doorClosed=false;S.lamp=false;
  DE.Audio.fan?.(false);
  if(F.sil.sight==='camera'){
   // The automatic trip disconnects the feed and locks the channel selector.
   F.sil.active=false;F.sil.sight='';F.sil.t=0;
  }
  if(S.monitor){S.monitor=false;DE.Audio.monDown();}
  if(S.toneT>0){S.toneT=0;S.toneCd=0;S.maskT=0;DE.Audio.tone(false);DE.Audio.setMask(false);}
  DE.Audio.scare('viewer');DE.World.shake(.37);
  DE.Story?.unlockJournal('breaker');
  hint('breaker','Автомат справа [D]. Верни рычаг, чтобы зажечь свет и включить монитор.','warn');
  DE.UI.toast('СКАЧОК. Защита восстановится через 6 с. Автомат справа.','bad');}}
function purgeTick(dt){
 if(S.purgeHeld&&S.monitor&&S.surgeT<=0&&!S.blackout){
  if(S.purgeChannel!==S.cam){S.purgeChannel=S.cam;S.purgeProg=0;}
  S.purgeProg+=dt/1.2;
  if(S.purgeProg>=1){S.purgeProg=0;S.purgeHeld=false;const v=F.view;
   if(v.state==='intrude'&&S.cam===v.ch){v.state='idle';v.cd=12+R()*8;S.stats.purges++;S.power=Math.max(0,S.power-.4);
    DE.Audio.purgeOk();DE.UI.toast('Канал '+(v.ch+1)+' очищен.','');}
   else{S.power=Math.max(0,S.power-2);DE.Audio.purgeFail();DE.UI.toast('Канал чист. Лишний расход энергии.','warn');}}}
 else{S.purgeProg=0;S.purgeChannel=-1;}}
function editorTick(dt){
 const e=F.ed;
 if(S.night<2||S.night===2&&S.hour<2)return;
 if(e.stage===3){
  if(S.surgeT>0||S.recovered)return;
  if(S.demagHeld&&S.pos==='rack'&&!S.monitor){
   S.demagProg+=dt/1.4;
   if(S.demagProg>=1){
    S.power=Math.max(0,S.power-1.5);S.stats.repels++;S.demagProg=0;S.demagHeld=false;
    e.stage=1;e.t=0;e.next=16+R()*10;DE.Audio.tapeCreep?.(false);DE.Audio.demag?.();
    DE.UI.toast('Катушка остановилась. Лента ушла под пол.','');return;
   }
  }else S.demagProg=0;
  e.grace-=dt;if(e.grace<=0)DE.Game.scare('editor');return;
 }
 // A feed may reveal a pose, but a hostile move never plays in front of its camera.
 if(S.monitor&&(e.stage===1&&S.cam===2||e.stage===2&&S.cam===5)&&e.t<e.next+2){
  e.t+=dt;return;
 }
 e.t+=dt;if(e.t<e.next)return;
 e.t=0;e.stage++;e.next=e.stage===1?12+R()*7:8+R()*5;
 if(e.stage!==3)return;
 e.grace=G.DIFFS[S.diff].editorGrace;
 DE.Audio.tapeCreep?.(true);DE.Story?.unlockJournal('demag');
 hint('ed','Плёнка под стойкой. Справа [D] удерживай СТОП / ДЕМАГ.','warn');
}
function silenceTick(dt){
 const f=F.sil;
 if(S.night<3)return;
 if(!f.active){
  let arrives=false;
  if(S.night===4&&f.scheduled.length&&S.t/(S.hourLen*6)>=f.scheduled[0]){
   f.scheduled.shift();arrives=true;
  }else if(S.night===3&&!f.checked&&S.t/S.hourLen>=f.eligibleAt&&(S.phoneAnswered||S.fanOffT>12)){
   f.checked=true;arrives=R()<.57;
  }
  if(arrives){f.active=true;f.sight='';f.age=0;f.t=0;f.phase++;S.clockDisturb=1.5;DE.Audio.silenceWhisper?.();}
  else return;
 }
 f.age+=dt;
 if(!f.sight){
  if(S.monitor&&S.cam===7&&S.monAnim>.55&&DE.Cams.canSee?.(7)!==false)f.sight='camera';
  else if(S.pos==='window'&&!S.monitor&&S.monAnim<.14&&!S.viewerStrike&&S.posAge>=.23&&DE.World.canSeeSilence?.()!==false)f.sight='window';
  else if(f.age>=10)f.active=false;
  return;
 }
 if(f.sight==='camera'&&S.cam!==7||f.sight==='window'&&S.pos!=='window'){
  f.active=false;f.sight='';return;
 }
 f.t+=dt;
 if(f.t>=2.2){DE.save.secret0612Found=true;DE.persist();DE.Game.scare('0612');}
}
function timedEvents(dt){
 const at=(id,h,m,fn)=>{if(!S.events[id]&&S.t>=S.hourLen*(h+m/60)){S.events[id]=true;fn();}};
 if(S.night===1){
  at('distant',1,15,()=>DE.Audio.step(-.34,.25));
  at('starter',2,30,()=>{DE.World.flicker();DE.Audio.fluorescent?.();});
 }
 if(S.night===2)at('clock',4,0,()=>{S.clockDisturb=2;});
 if(S.night===3)at('call',3,0,()=>{
  S.phoneRung=true;S.phoneT=13;DE.Audio.phone();DE.UI.toast('Телефон на столе звонит…','warn');
 });
 if(S.phoneT>0){
  S.phoneT=Math.max(0,S.phoneT-dt);
  if(S.phoneT===0)DE.Audio.stopRing?.();
 }
 if(S.clockDisturb>0)S.clockDisturb=Math.max(0,S.clockDisturb-dt);
 else {
  if(S.night===4)S.tapeCounter=Math.min(600,Math.floor(600*S.t/(S.hourLen*6)));
  S.clockTick-=dt;if(S.clockTick<=0){S.clockTick+=1;DE.Audio.clockTick?.();}
 }
}
function heatTick(dt){
 const cooling=S.fanOn&&S.surgeT<=0;
 S.fanOffT=S.fanOn?0:S.fanOffT+dt;
 S.temperature=clamp(S.temperature+dt*(cooling?-8:82/16),18,100);
 S.heatSpasm=Math.max(0,S.heatSpasm-dt);
 if(S.temperature>99.999&&!S.overheated){
  S.overheated=true;S.heatSpasm=1.5;S.power=Math.max(0,S.power-4);
  DE.Audio.beep(1520,2);DE.World.shake(.14);
  DE.UI.toast('ПЕРЕГРЕВ. Включи «Орбиту-2» на стойке.','bad');
  if(F.ann.state==='cooldown')F.ann.cd=Math.min(F.ann.cd,1.25);
  F.cho.cd=Math.min(F.cho.cd,2);
 }
 if(S.temperature<88)S.overheated=false;
 if(S.temperature>=88){
  if(F.ann.state==='roam')F.ann.moveT+=dt*.65;
  if(F.cho.stage&&F.cho.stage<3)F.cho.t+=dt*.5;
 }
 const heat=clamp((S.temperature-31)/69,0,1);
 S.heatFx=clamp(heat*.72+S.heatSpasm/1.5*.28,0,1);
 DE.Audio.setHeat?.(S.fanOn?0:heat);
}
function microTick(dt){
 const quietForMelody=S.threat<.45&&S.surgeT<=0&&!S.blackout&&!F.sil.active&&F.view.state!=='intrude'&&
  !S.phoneT&&!S.clockDisturb&&!S.toneT&&S.maskT<=0&&!F.ann.knocked;
 if(S.micro){
  S.micro.time+=dt;
  if(S.micro.kind==='clock'&&!S.micro.second&&S.micro.time>=.16){
   S.micro.second=true;
   if(S.threat<.5&&S.surgeT<=0&&!F.sil.active)DE.Audio.clockTick?.();
  }
  if(S.micro.time>=S.micro.duration||S.threat>=.5||S.surgeT>0||F.sil.active||
    S.micro.kind==='reflection'&&S.pos!=='window'||S.micro.kind==='melody'&&!quietForMelody){
   if(S.micro.kind==='melody')DE.Audio.stopDistantMelody?.();
   S.micro=null;
  }
 }
 S.monitorHeld=S.monitor?S.monitorHeld+dt:0;
 const moment=S.hourLen*(3+4/60);
 const incident=!S.events.incident&&S.t>=moment;
 if(incident)S.events.incident=true;
 if(S.micro||S.microCount>=2||S.t-S.microLast<90||S.threat>=.5||S.surgeT>0||S.blackout||F.sil.active||
   F.view.state==='intrude'||S.phoneT>0)return;
 if(!incident&&(S.t<S.microAt||S.t>=moment-90&&S.t<moment))return;
 const melody=!S.events.melody&&S.t>=2*S.hourLen&&quietForMelody;
 const kind=incident?'clock':melody?'melody':S.monitorHeld>=4&&S.microCount===0?'breath':
  S.monitor?'chair':S.pos==='window'?'reflection':'breath';
 const duration={breath:.68,reflection:.35,chair:.50,clock:.78,melody:7.35}[kind];
 S.micro={kind,time:0,duration,channel:S.cam};
 S.microCount++;S.microLast=S.t;S.microAt=moment+S.hourLen*1.23;
 if(kind==='breath')DE.Audio.phantomBreath?.();
 if(kind==='clock')DE.Audio.clockTick?.();
 if(kind==='melody'){
  S.events.melody=true;
  DE.Audio.distantMelody?.(DE.seed%2?-.6:.5);
 }
}
function threatTick(dt){let th=0;const a=F.ann,c=F.cho,v=F.view;
 if(a.state==='door')th=1;else if(a.state==='near')th=Math.max(th,.65);
 if(c.stage===3)th=Math.max(th,.85);else if(c.stage===2)th=Math.max(th,.5);
 if(v.state==='intrude')th=Math.max(th,.35);
 if(F.ed.stage===3)th=Math.max(th,.75);
 if(F.sil.sight&&F.sil.active)th=Math.max(th,.9);
 if(S.blackout)th=1;S.threat=th;
 DE.Audio.setDoorPresence?.(!S.blackout&&a.state==='door');
 S.dreadAcc+=dt;if(S.dreadAcc>.25){S.dreadAcc=0;DE.Audio.setDread(th);}
 if(th>=.65&&!S.blackout){S.heartAcc+=dt;const iv=1.15-th*.55;if(S.heartAcc>iv){S.heartAcc=0;DE.Audio.heart();}}}
DE.Game={};
// The same visible cue surface is used by HUD and timing simulations.
DE.Game.cues=function(){return {
 door:S.blackout?'':F.ann.state==='door'?'urgent':F.ann.knocked?'knock':'',
 vent:S.blackout?'':F.cho.stage===3?'urgent':F.cho.stage===2?'song':'',
 channel:!S.blackout&&F.view.state==='intrude'?F.view.ch:-1,
 editor:!S.blackout&&F.ed.stage===3,breaker:S.breaker,silence:F.sil.active&&S.clockDisturb>0,
 silhouette:F.sil.active?F.sil.sight:''
};};
function tickShutter(dt){
 const previous=S.door;
 S.door+=((S.doorClosed?1:0)-S.door)*Math.min(1,dt*4.5);
 if(previous<.97&&S.door>=.97||previous>.03&&S.door<=.03)DE.Audio.clank();
}
DE.Game.tick=function(dt){
 if(S.mode==='prologue'||S.mode==='twilight'||S.mode==='intro2'||S.mode==='intro3'){tickShutter(dt);DE.Story.tick(dt);return;}
 if(S.mode==='scare'){
  S.scare.t+=dt;
  if(S.scare.t>=S.scare.duration&&!S.scare.vhs){S.scare.vhs=true;DE.Audio.vhs?.();}
  if(S.scare.t>=S.scare.duration+.30){S.mode='dead';DE.UI.showDead(S.scare.type);}return;}
 if(S.mode==='dawn'){
  const transfer=S.night===3&&S.phoneAnswered&&S.copyBFlipped;
  S.dawnT+=dt;
  if(S.dawnT>=(transfer?.07:2.6)){S.mode='win';DE.UI.showWin();}
  return;
 }
 if(S.mode!=='play')return;
 S.posAge+=dt;
 S.t+=dt;const h=Math.floor(S.t/S.hourLen);
 if(h!==S.hour&&h<6){S.hour=h;if(!S.blackout&&S.night!==4){DE.Audio.chime();DE.UI.toast(('0'+h).slice(-2)+':00 — эфир держится','');}}
 if(S.t>=S.hourLen*6&&!S.blackout){S.hour=6;S.tapeCounter=600;DE.Game.dawn();return;}
 const D=G.DIFFS[S.diff];
 let drain=S.night>=3?.058:.071;
 if(S.doorClosed)drain+=.20;if(S.monitor)drain+=.07;if(S.lamp)drain+=.04;
 if(!S.blackout){
  heatTick(dt);
  S.power=Math.max(0,S.power-(drain*D.drain+(S.breaker?.03:0)+(S.fanOn&&S.surgeT<=0?.025:0))*dt);
  if(S.power<=0)DE.Game.blackoutStart();
  if(S.power<25)hint('pwr','Энергия на исходе. Отключай лишнее.','bad');}
 tickShutter(dt);
 if(S.toneT>0){S.toneT=Math.max(0,S.toneT-dt);if(S.toneT<=0){DE.Audio.tone(false);S.maskT=2.5;S.toneCd=7.5;}}
 if(S.maskT>0){S.maskT-=dt;if(S.maskT<=0)DE.Audio.setMask(false);}
 if(S.toneCd>0)S.toneCd-=dt;
 S.recovered=false;
 if(S.viewerStrike>0)S.viewerStrike=Math.max(0,S.viewerStrike-dt);
 if(S.windowGlitch>0)S.windowGlitch=Math.max(0,S.windowGlitch-dt);
 if(S.surgeT>0){S.surgeT=Math.max(0,S.surgeT-dt);if(S.surgeT<1e-8){
  S.surgeT=0;S.recovered=true;S.toneCd=0;
  if(F.ann.state==='door')F.ann.grace=Math.max(F.ann.grace,D.surgeGrace);
  if(F.cho.stage===3)F.cho.grace=Math.max(F.cho.grace,D.surgeGrace);
  if(F.ed.stage===3)F.ed.grace=Math.max(F.ed.grace,D.surgeGrace);
  DE.Audio.fan?.(S.fanOn);
  DE.Audio.beep(660,1);DE.UI.toast('Заслонка, лампа и тон снова доступны.','');
 }}
 if(S.blackout){blackoutTick(dt);return;}
 else{
  // The supply trip is evaluated first, so a simultaneous deadline freezes fairly.
  purgeTick(dt);viewTick(dt);
  if(!S.recovered){
   if(S.night!==1||S.t>=S.hourLen)annTick(dt);
   if(S.mode==='play'&&(S.night!==1||S.t>=3*S.hourLen))choTick(dt);
  }
  if(S.mode==='play')editorTick(dt);
  if(S.mode==='play')silenceTick(dt);else return;
  timedEvents(dt);}
 if(S.mode==='play'){threatTick(dt);microTick(dt);}};
const interactive=()=>S.mode==='play'||S.mode==='prologue';
const controls=()=>interactive()&&!S.blackout&&S.surgeT<=0;
const taught=(id)=>{if(S.mode==='prologue')DE.Story.action(id);};
DE.Game.door=function(){if(!controls())return;
 S.doorClosed=!S.doorClosed;DE.Audio.doorMotor();taught(S.doorClosed?'closed':'opened');};
DE.Game.lamp=function(){if(!controls())return;
 S.lamp=!S.lamp;DE.Audio.lamp();
 if(S.lamp&&S.mode==='play'){
  const a=F.ann;
  if(a.state==='near'){retreat(a,4,'lamp');DE.UI.toast('Шаги отступили от света.','');}
  if(a.state==='door'&&!S.doorClosed){a.grace*=.60;DE.Audio.knock(-.82);}
 }
 if(S.lamp)taught('lamp');};
DE.Game.tone=function(){if(!controls()||S.toneCd>0||S.toneT>0||S.power<=2.5)return;
 if(S.mode==='prologue'){
  S.toneT=2.5;DE.Audio.tone(true);taught('tone');return;
 }
 S.power-=2.5;S.toneT=2.5;S.stats.tones++;DE.Audio.tone(true);DE.Audio.setMask(true);
 const c=F.cho;if(c.stage>0){c.stage=0;c.t=0;c.cd=10+R()*6;DE.Audio.setChoir(0);DE.Audio.screech();S.stats.repels++;
  DE.UI.toast('Хор отступил от тона.','');}
 const a=F.ann;if(a.state==='roam'&&a.node!==0){a.node=a.prevNode;a.walkT=0;}};
DE.Game.monitor=function(on){if(!interactive()||S.blackout||S.breaker&&on||S.surgeT>0&&on)return;
 if(on===S.monitor)return;S.monitor=on;
 if(on){DE.Audio.monUp();taught('monitor');if(S.mode==='play')hint('mon','Каналы 1–8. Смотри на него — он замрёт. Но не дольше 6 секунд.','');}
 else{S.purgeHeld=false;S.purgeProg=0;DE.Audio.monDown();}};
DE.Game.position=function(pos){
 if(!(interactive()||S.mode==='twilight')||!['center','door','rack','window'].includes(pos)||S.pos===pos)return;
 if(S.monitor&&pos!=='center')DE.Game.monitor(false);
 S.pos=pos;S.posAge=0;S.demagHeld=false;DE.Audio.setListen?.(pos==='door');
 if(S.mode==='play'&&!S.blackout)windowSurge();
 DE.Audio.step(pos==='door'?-.42:pos==='center'?0:.45,.105);
 taught(pos);
};
DE.Game.fan=function(){
 if(!interactive()||S.pos!=='rack'||S.blackout||S.monitor||S.surgeT>0)return;
 S.fanOn=!S.fanOn;DE.Audio.fan?.(S.fanOn,true);taught(S.fanOn?'fan-on':'fan-off');
};
DE.Game.breaker=function(){
 if(S.mode!=='play'||S.pos!=='rack'||!S.breaker||S.surgeT>0||S.blackout||S.monitor)return;
 S.breaker=false;DE.Audio.fluorescent?.();DE.World.flicker();
 DE.UI.toast('Автомат включён. Камеры и верхний свет восстановлены.','');
};
DE.Game.demag=function(on){
 S.demagHeld=Boolean(on&&S.mode==='play'&&S.pos==='rack'&&!S.monitor&&!S.blackout);
 if(!S.demagHeld)S.demagProg=0;
};
DE.Game.copyB=function(){
 if(S.mode!=='play'||S.night!==3||!S.phoneAnswered||S.pos!=='rack'||S.monitor||S.surgeT>0||S.blackout)return;
 S.copyBFlipped=!S.copyBFlipped;DE.Audio.copyBSwitch?.();
};
DE.Game.phone=function(){if(!interactive()||S.blackout)return;
 if(S.phoneT>0){S.phoneT=0;DE.Audio.stopRing?.();DE.Audio.phonePickup?.();
  if(S.mode==='prologue'){taught('phone');return;}
  S.phoneAnswered=true;
  if(DE.Story)DE.Story.phone();
  else{DE.Audio.voice();DE.UI.toast('«…он всё ещё в эфире… не гаси передатчик… слышишь?…»','warn');}}
 else DE.UI.toast('В трубке — только ровный носитель сигнала.','');};
function blackoutTick(dt){
 S.blackoutT+=dt;
 const p=S.blackoutPlan,t=S.blackoutT;
 if(S.blackoutPhase===1&&t>=1.8){S.blackoutPhase=2;DE.Audio.blackout?.(3);}
 if(S.blackoutPhase===2&&t>=p.jingleAt){
  S.blackoutPhase=3;S.jingled=true;
  if(DE.Audio.blackout)DE.Audio.blackout(2);else DE.Audio.jingle();
 }
 if(S.blackoutPhase===3&&t>=p.silenceAt){S.blackoutPhase=4;DE.Audio.blackout?.(3);}
 if(!p.stepped&&t>=p.stepAt){p.stepped=true;if(DE.Audio.blackoutStep)DE.Audio.blackoutStep();else DE.Audio.step(-.75,.65);}
 if(t>=p.attackAt)DE.Game.scare('blackout');
}
DE.Game.blackoutStart=function(){
 if(S.blackout)return;
 const jingleAt=3.3+R(),silenceAt=jingleAt+7+2*R(),pause=1.5+2*R();
 S.blackout=true;S.blackoutT=0;S.blackoutPhase=1;S.jingled=false;S.threat=1;
 S.blackoutPlan={jingleAt,silenceAt,stepAt:silenceAt+pause*.55,attackAt:silenceAt+pause,stepped:false};
 S.scareAt=S.blackoutPlan.attackAt;
 S.doorClosed=false;S.lamp=false;S.phoneT=0;DE.Audio.stopRing?.();if(S.monitor){S.monitor=false;DE.Audio.monDown();}
 DE.Audio.setChoir(0);DE.Audio.tone(false);DE.Audio.setMask(false);DE.Audio.stopTape?.();
 DE.Audio.stopDistantMelody?.();
 DE.Audio.tapeCreep?.(false);DE.Audio.setDoorPresence?.(false);
 if(DE.Audio.blackout)DE.Audio.blackout(1);else DE.Audio.powerDown();
 DE.UI.toast('Питание иссякло. Передатчик замолкает…','bad');};
const durations={announcer:1.50,blackout:1.50,choir:1.50,editor:1.45,'0612':1.60};
DE.Game.scare=function(type){
 if(S.scare)return;
 S.scare={type,t:0,duration:durations[type]||1.50,vhs:false};S.mode='scare';S.monitor=false;S.viewerStrike=0;S.micro=null;
 DE.Audio.setChoir(0);DE.Audio.tone(false);DE.Audio.tapeCreep?.(false);DE.Audio.setDoorPresence?.(false);
 DE.Audio.stopRing?.();DE.Audio.stopTape?.();
 if(type==='blackout')DE.Audio.blackout?.(4);
 DE.Audio.scare(type==='blackout'?'announcer':type);DE.UI.setMode('scare');
};
DE.Game.dawn=function(){if(S.mode!=='play')return;S.mode='dawn';S.dawnT=0;S.monitor=false;S.doorClosed=false;S.lamp=false;
 if(!(S.night===3&&S.phoneAnswered&&S.copyBFlipped))DE.Audio.victory();
 DE.Audio.setChoir(0);DE.Audio.tone(false);DE.Audio.setMask(false);DE.Audio.setDread(0);
 DE.Audio.tapeCreep?.(false);DE.Audio.setDoorPresence?.(false);DE.Audio.stopRing?.();DE.Audio.stopTape?.();
 DE.UI.setMode('dawn');};
})();
