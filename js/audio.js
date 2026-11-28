/* DEAD AIR 1.0. Embedded Vorbis playback and spatial Web Audio mixing. */
(function () {
'use strict';
const DE=window.DE=window.DE||{};
const A=DE.Audio={ctx:null,ready:false,vol:.8,muted:false,loadErrors:[]};
const bank=()=>DE.AudioBank||{};
const english=id=>DE.AudioVoiceEN?.[id];
const track=(id,lang=DE.i18n?.voiceLocale())=>lang==='en'&&english(id)?'en:'+id:id;
const decoded=new Map(), pending=new Map(), playing=new Set();
const targets=new WeakMap();
const loopSpecs={
 day:['amb-day','amb',0,80,4800], night:['amb-night','amb',0,44,4500],
 rain:['rain-window','amb',.24,220,3500],
 fan:['fan-orbita','fan',.38,90,1800], breath:['ann-breath','corridor',-.82,28,3900],
 playerBreath:['breath-player','body',0,120,4600],
 choir:['choir-drone','world3d',.68,130,2950], creep:['tape-creep','world3d',.78,130,6800],
 tone:['tone-1khz','controls',0,50,5500],
 theme:['menu-theme','amb',0,34,9800], dread:['dread-drone','dread',0,26,3500]
};
const loops=new Map();
let ctx, master, scareMaster, buses, muffle, tape, heldCall, ring, jingle, melody, generation=0;
let adMute=false,platformMute=false;
let scene='night', ambience=true, raining=false, fanOn=true, listen=false, presence=false;
let dread=0, heat=0, mask=false, choir=0, creeping=false, toneOn=false, phase=0, stepIndex=0;
let horror=false, preload=null, mode='menu', viewerUntil=0;

const cap=(value,low,high)=>Math.max(low,Math.min(high,value));
function gain(value,dest) {
 const node=ctx.createGain();
 node.gain.value=value;
 if(dest)node.connect(dest);
 return node;
}
function filter(type,frequency,dest) {
 const node=ctx.createBiquadFilter();
 node.type=type;
 node.frequency.value=cap(frequency,10,ctx.sampleRate*.47);
 if(dest)node.connect(dest);
 return node;
}
function connectPan(node,value,destination) {
 if(!ctx.createStereoPanner){node.connect(destination);return null;}
 const panner=ctx.createStereoPanner();
 panner.pan.value=cap(value,-1,1);
 node.connect(panner);panner.connect(destination);
 return panner;
}
function ease(param,value,tau=.08) {
 if(targets.get(param)===value)return;
 targets.set(param,value);
 const time=ctx.currentTime;
 if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(time);
 else param.cancelScheduledValues(time);
 param.setTargetAtTime(value,time,tau);
}
function fadeGain(param,value,seconds) {
 if(targets.get(param)===value)return;
 targets.set(param,value);
 const time=ctx.currentTime;
 if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(time);
 else{
  const current=param.value;
  param.cancelScheduledValues(time);param.setValueAtTime(current,time);
 }
 param.linearRampToValueAtTime(value,time+seconds);
}
function clean(source,nodes,ended) {
 playing.add(source);
 source.onended=()=>{
  playing.delete(source);source.disconnect();
  for(const node of nodes)node?.disconnect();
  ended?.();
 };
}
function stop(source) {
 if(source)try{source.stop();}catch{}
}
function decode(id) {
 if(decoded.has(id))return Promise.resolve(decoded.get(id));
 if(pending.has(id))return pending.get(id);
 const uri=id.startsWith('en:')?english(id.slice(3)):bank()[id]?.uri;
 if(!uri||!ctx)return Promise.resolve(null);
 const lookup=Promise.resolve().then(()=>{
  const raw=atob(uri.slice(uri.indexOf(',')+1)), bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  return new Promise((resolve,reject)=>ctx.decodeAudioData(bytes.buffer,resolve,reject));
 }).then(buffer=>{
  decoded.set(id,buffer);return buffer;
 }).catch(()=>{
  A.loadErrors.push(id);return null;
 }).finally(()=>pending.delete(id));
 pending.set(id,lookup);
 return lookup;
}
function playBuffer(buffer,options) {
 const time=ctx.currentTime+(options.at||0);
 const source=ctx.createBufferSource(), volume=gain(options.gain??.5);
 const hp=filter('highpass',options.high??32), lp=filter('lowpass',options.low??10000);
 const spatial=connectPan(volume,options.pan??0,options.dest||buses[options.bus||'world3d']);
 source.buffer=buffer;
 source.playbackRate.value=options.rate??1;
 source.loop=Boolean(options.loop);
 source.connect(hp);hp.connect(lp);lp.connect(volume);
 const chain=[hp,lp,volume,spatial];
 if(options.warble){
  const wobble=ctx.createOscillator(), depth=gain(.025,source.playbackRate);
  wobble.frequency.value=.76;wobble.connect(depth);wobble.start(time);
  chain.push(depth,wobble);
  source.addEventListener('ended',()=>stop(wobble),{once:true});
 }
 clean(source,chain,options.ended);
 source.start(time,options.offset||0);
 if(options.duration)source.stop(time+options.duration);
 return {source,volume,time};
}
function sample(id,options={}) {
 const version=generation;
 const valid=()=>version===generation&&(!options.when||options.when());
 const launch=buffer=>buffer&&valid()?playBuffer(buffer,options):null;
 if(decoded.has(id))return launch(decoded.get(id));
 if(!bank()[id]||!ctx)return null;
 decode(id).then(buffer=>{
  const entry=launch(buffer);
  if(entry)options.started?.(entry.source);
 });
 return null;
}
function blip(f,dur,amount,options={}) {
 if(!ctx)return;
 const time=ctx.currentTime+(options.at||0), osc=ctx.createOscillator();
 const g=gain(.0001), p=connectPan(g,options.pan||0,buses[options.bus||'controls']);
 osc.type=options.type||'sine';
 osc.frequency.value=f;
 if(options.to)osc.frequency.exponentialRampToValueAtTime(options.to,time+dur);
 g.gain.setValueAtTime(.0001,time);
 g.gain.linearRampToValueAtTime(amount,time+(options.attack||.012));
 g.gain.exponentialRampToValueAtTime(.0001,time+dur);
 osc.connect(g);osc.start(time);osc.stop(time+dur+.01);clean(osc,[g,p]);
}
function startLoop(key) {
 if(loops.has(key))return;
 const token={};loops.set(key,token);
 const [id,bus,pan,high,low]=loopSpecs[key];
 decode(id).then(buffer=>{
  if(!buffer||loops.get(key)!==token)return;
  Object.assign(token,playBuffer(buffer,{bus,pan,high,low,loop:true,gain:0}));
  refresh();
 });
}
function loopVolume(key,value,time,linear=false) {
 const loop=loops.get(key);
 if(loop?.volume)(linear?fadeGain:ease)(loop.volume.gain,value,time);
 else if(value>0)startLoop(key);
}
function refresh() {
 if(!ctx)return;
 const live=phase===0&&!horror;
 const atMenu=mode==='menu'||mode==='archive';
 const room=mode==='play'||mode==='prologue'||mode==='intro2'||mode==='intro3'||mode==='twilight';
 const bed=live&&ambience&&room;
 const underTape=mode==='archive'&&tape;
 const themeVolume=mode==='menu'?.28:mode==='archive'?(underTape?.02:.14):0;
 loopVolume('theme',themeVolume,atMenu?.25:1.2,true);
 const dreadMuted=!live||mode==='scare'||ctx.currentTime<viewerUntil;
 const dreadVolume=.02+.22*cap((dread-.35)/.15,0,1);
 const nightDread=DE.S?.hour>=3?.24:dreadVolume;
 loopVolume('dread',!dreadMuted&&mode==='play'?nightDread:0,dreadMuted?.08:.65,true);
 loopVolume('day',bed&&scene==='day'?.16:0,.24);
 loopVolume('night',bed&&scene==='night'?(fanOn?.22:.085)+dread*.075:0,.24);
 loopVolume('rain',live&&raining?.32:0,.35);
 loopVolume('fan',bed&&fanOn?(listen?.15:.39):0,fanOn?.19:.12);
 loopVolume('breath',live&&presence?(listen?.17:!fanOn?.18:0):0,.075);
 const stuffy=live&&!fanOn?heat:0;
 loopVolume('playerBreath',.43*stuffy**1.4,.18);
 if(loops.get('playerBreath')?.source){
  ease(loops.get('playerBreath').source.playbackRate,.92+.26*stuffy,.28);
 }
 loopVolume('choir',live?[0,0,.17,.33,.39][choir]||0:0,.24);
 loopVolume('creep',live&&creeping?.29:0,.13);
 loopVolume('tone',live&&toneOn?.14:0,.028);
 ease(buses.corridor.gain,live?(listen?3.5:1)*(mask?.16:1):0,.075);
 ease(buses.world3d.gain,live?(mask?.14:1):0,.08);
 ease(muffle.frequency,mask?820:Math.min(19000,ctx.sampleRate*.45),.10);
 ease(buses.controls.gain,live?1:0,.035);
 ease(buses.voice.gain,live?1:0,.045);
 ease(buses.fan.gain,tape?(tape.onPhone?.58:.34):1,.13);
 ease(buses.amb.gain,tape&&mode!=='archive'?(tape.onPhone?.60:.29):1,.13);
}
function makeBuses() {
 master=gain(A.muted||adMute||platformMute?0:A.vol*A.vol, null);
 const compressor=ctx.createDynamicsCompressor();
 compressor.threshold.value=-12;compressor.knee.value=8;compressor.ratio.value=12;
 compressor.attack.value=.003;compressor.release.value=.19;
 const limiter=ctx.createWaveShaper(), clampCurve=new Float32Array(4097);
 const limit=Math.pow(10,-.5/20);
 const knee=.80;
 for(let i=0;i<clampCurve.length;i++){
  const sample=2*i/(clampCurve.length-1)-1, level=Math.abs(sample);
  const soft=level<=knee?level:knee+(limit-knee)*Math.tanh((level-knee)/(limit-knee));
  clampCurve[i]=Math.sign(sample)*soft;
 }
 limiter.curve=clampCurve;
 master.connect(compressor);compressor.connect(limiter);limiter.connect(ctx.destination);
 scareMaster=gain(master.gain.value,limiter);
 buses={};muffle=filter('lowpass',19000,master);muffle.Q.value=.48;
 for(const key of ['amb','fan','world3d','corridor','body','controls','voice','cinematic','dread']){
  buses[key]=gain(1,key==='world3d'||key==='corridor'?muffle:master);
 }
 buses.scare=gain(1.55,scareMaster);
}
A.init=function() {
 if(A.ready)return true;
 const AudioContext=window.AudioContext||window.webkitAudioContext;
 if(!AudioContext)return false;
 try {
  ctx=A.ctx=new AudioContext();
  makeBuses();
  A.ready=true;refresh();
  const priority=['phone-ring','phone-pickup','phone-hang','prologue-1','fan-orbita','amb-day','amb-night',
   'lamp-corridor','shutter-run','shutter-slam','cam-open','cam-close','cam-switch','clock-tick',
   'scare-announcer','scare-choir','scare-viewer','scare-editor','scare-0612','vhs-cut','menu-theme','dread-drone'];
  const ids=[...new Set([...priority,...Object.keys(bank())])];
  const prepare=async()=>{
   await decode(track('prologue-1'));
   for(const id of ids)await decode(id);
   return A.loadErrors.length===0;
  };
  preload=prepare();
  return true;
 } catch {
  ctx?.close().catch(()=>{});
  ctx=A.ctx=null;
  return false;
 }
};
A.preload=()=>preload||Promise.resolve(false);
A.resume=()=>{if(ctx?.state==='suspended')ctx.resume().catch(()=>{});};
A.suspend=()=>{if(ctx?.state==='running')ctx.suspend().catch(()=>{});};
function applyVolume(immediate=false){
 if(!master)return;
 const level=A.muted||adMute||platformMute?0:A.vol*A.vol;
 for(const node of [master,scareMaster]){
  if(immediate){
   node.gain.cancelScheduledValues(ctx.currentTime);
   node.gain.value=level;node.gain.setValueAtTime(level,ctx.currentTime);targets.set(node.gain,level);
  }
  else ease(node.gain,level,.045);
 }
}
A.setVolume=value=>{
 A.vol=cap(Number(value)||0,0,1);
 applyVolume();
};
A.setMute=value=>{A.muted=Boolean(value);A.setVolume(A.vol);};
A.setAdMute=value=>{adMute=Boolean(value);applyVolume(adMute);};
A.setPlatformMute=value=>{platformMute=Boolean(value);applyVolume(platformMute);};
A.setMode=value=>{
 mode=value;
 if(mode==='archive'||mode==='menu')A.stopDistantMelody();
 if(tape?.source)renderCaption(tape);
 refresh();
};
A.setScene=value=>{const next=value==='day'?'day':'night';if(scene!==next){scene=next;refresh();}};
A.amb=(on,value)=>{ambience=Boolean(on);if(value)scene=value==='day'?'day':'night';refresh();};
A.rain=value=>{
 const next=Boolean(value);
 if(raining!==next){raining=next;refresh();}
};
A.setDread=value=>{dread=cap(Number(value)||0,0,1);refresh();};
A.setHeat=value=>{
 const next=cap(Number(value)||0,0,1);
 if(heat!==next){heat=next;refresh();}
};
A.setMask=value=>{const next=Boolean(value);if(mask!==next){mask=next;refresh();}};
A.setListen=value=>{const next=Boolean(value);if(listen!==next){listen=next;refresh();}};
A.setDoorPresence=value=>{const next=Boolean(value);if(presence!==next){presence=next;refresh();}};
A.setChoir=value=>{const next=cap(value|0,0,4);if(choir!==next){choir=next;refresh();}};
A.tapeCreep=value=>{const next=Boolean(value);if(creeping!==next){creeping=next;refresh();}};
A.fan=function(on,audible=false) {
 const next=Boolean(on);
 if(fanOn===next)return;
 fanOn=next;
 const loop=loops.get('fan');
 if(loop?.source&&ctx){
  if(next)loop.source.playbackRate.setValueAtTime(.67,ctx.currentTime);
  ease(loop.source.playbackRate,next?1:.59,next?.16:.25);
 }
 if(audible)sample('fan-switch',{gain:.55,pan:.38,rate:next?1:.9,bus:'controls'});
 refresh();
};
A.tone=function(on) {
 const next=Boolean(on);
 if(toneOn===next)return;
 toneOn=next;refresh();
 if(!ctx)return;
 if(next)sample('tape-motor',{gain:.31,pan:.67,bus:'controls'});
 else if(!phase&&!horror){
  blip(3510,2.49,.017,{to:3230,attack:.07});
  blip(3730,2.18,.009,{to:3630,attack:.08});
 }
};
A.tapeDuration=id=>track(id)!==id?DE.VoiceDurationEN[id]:bank()[id]?.seconds||0;
A.tapePlaying=()=>Boolean(tape);
const captionsPaused=()=>mode==='pause'||mode==='journal'||mode==='settings';
function renderCaption(item) {
 if(tape!==item||!item.captions)return;
 const elapsed=ctx.currentTime-item.start;
 let index=-1;
 if(!captionsPaused()){
  for(const [i,[at]] of item.captions.cues.entries()){
   if(elapsed<at)break;
   index=i;
  }
 }
 if(index===item.caption)return;
 item.caption=index;
 const text=item.captions.cues[index]?.[1]||'';
 DE.UI?.subtitle?.(text,text?Infinity:0,item.captions.speaker);
}
function updateCaption(item) {
 if(tape!==item)return;
 renderCaption(item);
 item.frame=requestAnimationFrame(()=>updateCaption(item));
}
function retireTape(item) {
 tape=null;
 item.launch=null;
 if(item.frame)cancelAnimationFrame(item.frame);
 if(item.caption>=0)DE.UI?.subtitle?.('',0);
 item.caption=-1;
 refresh();
}
A.stopTape=function(notify=true) {
 heldCall=null;
 if(!tape)return;
 const item=tape;
 stop(item.source);retireTape(item);
 if(notify)item.done?.();
};
function voiceItem(id,onPhone,done,locale) {
 const asset=track(id,locale);
 return {id,asset,onPhone,done,captions:DE.Story?.captions?.(id,asset!==id?'en':'ru'),source:null,offset:0,caption:-1};
}
DE.bus.on('language',()=>{
 for(const item of [tape,heldCall]){
  if(!item)continue;
  item.captions=DE.Story?.captions?.(item.id,item.asset!==item.id?'en':'ru');item.caption=-2;
 }
 if(tape?.source)renderCaption(tape);
});
function startTape(item,at=0) {
 const {id,asset,onPhone,done}=item;
 const token=item.launch={};
 tape=item;
 refresh();
 const launch=buffer=>{
  if(tape!==item||item.launch!==token)return;
  if(!buffer||item.offset>=buffer.duration){retireTape(item);done?.();return;}
  const special=id==='post-credits-whisper'||id==='silence-whisper';
  const amount=id==='post-credits-whisper'?.57:.39;
  const level=special?amount:onPhone?1.06:1.02;
  const entry=playBuffer(buffer,{
   gain:item.offset>0?0:level,pan:onPhone?-.48:0,offset:item.offset,at,
   high:special?32:onPhone?250:140,low:special?10000:onPhone?3100:5300,bus:special?'cinematic':'voice',
   ended:()=>{if(tape===item&&item.source===entry.source){retireTape(item);done?.();}}
  });
  if(item.offset>0){
   entry.volume.gain.setValueAtTime(0,entry.time);
   entry.volume.gain.linearRampToValueAtTime(level,entry.time+.008);
  }
  item.start=entry.time-item.offset;item.source=entry.source;item.volume=entry.volume;
  if(item.captions)updateCaption(item);
 };
 if(decoded.has(asset))launch(decoded.get(asset));
 else decode(asset).then(launch);
 return true;
}
A.playTape=function(id,onPhone=false,done) {
 if(!ctx||!bank()[id])return false;
 A.stopTape();
 return startTape(voiceItem(id,onPhone,done));
};
A.stopRing=function(){if(ring){const item=ring;ring=null;stop(item.source);}};
A.phone=function() {
 A.stopRing();
 const item=ring={source:null};
 const entry=sample('phone-ring',{
  pan:-.5,gain:.65,bus:'controls',loop:true,duration:DE.S?.mode==='prologue'?0:13,
  when:()=>ring===item,started:source=>{item.source=source;},ended:()=>{if(ring===item)ring=null;}
 });
 if(entry)item.source=entry.source;
};
A.phonePickup=()=>{A.stopRing();sample('phone-pickup',{pan:-.5,gain:.59,bus:'controls'});};
A.phoneHang=()=>sample('phone-hang',{pan:-.5,gain:.60,bus:'controls'});
A.lineOff=()=>A.phoneHang();
A.clockTick=(at=0)=>sample('clock-tick',{pan:.16,gain:.15,at,bus:'controls'});
A.click=()=>sample('fan-switch',{gain:.23,bus:'controls'});
A.beep=(frequency,count=2)=>{
 for(let i=0;i<count;i++)blip(frequency||880,.073,.13,{type:'triangle',at:i*.13});
};
A.camSwitch=()=>sample('cam-switch',{gain:.49,bus:'controls'});
A.monUp=()=>sample('cam-open',{gain:.48,bus:'controls'});
A.monDown=()=>sample('cam-close',{gain:.49,bus:'controls'});
A.doorMotor=()=>sample('shutter-run',{gain:.62,pan:-.65,rate:DE.S?.doorClosed?.96:1.06,bus:'controls'});
A.clank=(at=0)=>sample('shutter-slam',{gain:.65,pan:-.65,at,bus:'controls'});
A.lamp=()=>sample('lamp-corridor',{gain:.56,pan:-.70,bus:'controls'});
A.fluorescent=()=>sample('fluorescent-start',{gain:.44,pan:-.13,bus:'controls'});
A.flicker=A.fluorescent;
A.step=function(pan=0,volume=.4) {
 const near=volume>=.36;
 const variations=[.92,1.05,.88,1.08,.97,.99];
 const index=stepIndex++;
 return sample('step-'+(near?'near':'far')+'-'+(index%3+1),{
  pan,gain:volume*(near?1:.82)*(listen?1:fanOn?.77:1),
  low:near?6200:listen?3300:2200,rate:variations[index%variations.length],bus:'corridor'
 });
};
A.knock=(pan=-.82)=>sample('door-knock',{pan,gain:.57,bus:'corridor'});
A.breath=(pan=-.82)=>{
 if(!listen&&fanOn||presence)return;
 return sample('ann-breath',{pan,gain:.16,bus:'corridor',duration:1.7,high:28});
};
A.phantomBreath=()=>sample('phantom-breath',{pan:0,gain:.24,bus:'world3d',low:4300});
A.copyBSwitch=()=>sample('switch-copy-b',{pan:.61,gain:.64,bus:'controls'});
A.whisper=(pan=.68)=>sample('choir-whisper',{pan,gain:.48,low:6300});
A.scratch=(pan=.72)=>sample('vent-scrape',{pan,gain:.54});
A.demag=()=>sample('tape-demag',{pan:.78,gain:.68,bus:'controls'});
A.artifacts=()=>sample('viewer-static',{pan:.18,gain:.37});
A.stopDistantMelody=()=>{
 if(!melody)return;
 const item=melody;melody=null;stop(item.source);
};
A.distantMelody=(pan=-.6)=>{
 if(!ctx||mode!=='play'||phase||horror)return;
 A.stopDistantMelody();
 const item=melody={source:null};
 const entry=sample('distant-melody',{
  pan,gain:.14,bus:'world3d',high:350,low:2400,when:()=>melody===item,
  started:source=>{item.source=source;},ended:()=>{if(melody===item)melody=null;}
 });
 if(entry)item.source=entry.source;
};
A.silenceWhisper=()=>{
 if(tape?.id!=='call')return A.playTape('silence-whisper');
 const call=tape;
 if(call.source){
  const release=.008;
  const time=ctx.currentTime+release;
  call.offset=Math.max(0,time-call.start);
  fadeGain(call.volume.gain,0,release);
  call.source.stop(time);
  call.source=null;
 }
 retireTape(call);
 heldCall=call;
 const locale=call.asset===call.id?'ru':'en';
 return startTape(voiceItem('silence-whisper',false,()=>{
  if(heldCall!==call)return;
  heldCall=null;startTape(call);
 },locale),.012);
};
A.postCreditsRelay=()=>sample('blackout-relay',{gain:.72,bus:'cinematic'});
A.postCreditsWhisper=()=>A.playTape('post-credits-whisper');
A.screech=()=>sample('vent-scrape',{pan:.72,gain:.48,rate:1.30});
A.irritWarn=()=>sample('viewer-static',{pan:-.34,gain:.24,rate:.67,duration:.42});
A.purgeOk=()=>{blip(660,.10,.12,{type:'triangle'});blip(990,.17,.11,{at:.11,type:'triangle'});};
A.purgeFail=()=>blip(160,.25,.15,{type:'sawtooth',to:105});
A.surge=()=>sample('power-surge',{gain:.75,pan:.51,bus:'controls'});
A.thud=(pan=0)=>sample('shutter-slam',{gain:.22,pan,low:500,rate:.77});
A.chime=()=>{blip(523,1.1,.1,{attack:.016});blip(784,.8,.035,{at:.02});};
A.voice=()=>A.playTape('call',true,()=>A.phoneHang());
A.heart=()=>{blip(55,.11,.13,{to:35});blip(49,.1,.08,{to:32,at:.18});};
A.signoff=()=>{
 sample('phone-hang',{gain:.25,bus:'controls'});
 for(const [i,f] of [587,494,330].entries())blip(f,.5,.055,{type:'triangle',at:i*.31});
};
A.victory=()=>{
 for(const [i,f] of [261.63,329.63,392,523.25].entries())blip(f,3.6,.071,{type:'triangle',attack:1+i*.09,bus:'cinematic'});
};
A.blackout=function(next) {
 if(!ctx||phase===next)return;
 const previous=phase;
 phase=next;
 if(next===1){
  generation++;A.stopTape(false);A.stopRing();A.stopDistantMelody();
  const loopSources=new Set([...loops.values()].map(loop=>loop.source));
  for(const source of playing)if(!loopSources.has(source))stop(source);
  sample('blackout-down',{gain:.83,bus:'cinematic',when:()=>phase===1});
 } else if(next===2){
  const record=jingle={source:null};
  const entry=sample('blackout-jingle',{
   gain:.50,pan:-.68,bus:'cinematic',warble:true,when:()=>phase===2,
   started:source=>{record.source=source;},ended:()=>{if(jingle===record)jingle=null;}
  });
  if(entry)record.source=entry.source;
 } else if(next>=3){
  stop(jingle?.source);jingle=null;
  if(next===3&&previous===2)sample('blackout-relay',{gain:.18,pan:-.69,bus:'cinematic'});
 }
 refresh();
};
A.powerDown=()=>A.blackout(1);
A.jingle=()=>A.blackout(2);
A.blackoutStep=()=>{
 if(phase!==3)return;
 return sample('step-near-'+(stepIndex++%3+1),{gain:.34,pan:-.75,bus:'cinematic',when:()=>phase===3});
};
const scareDefs={
 announcer:['scare-announcer',-.24,.98], choir:['scare-choir',.29,1],
 viewer:['scare-viewer',.30,.84], editor:['scare-editor',.19,.98],
 '0612':['scare-0612',0,1]
};
A.scare=function(type) {
 if(!ctx)return;
 const canonical={ann:'announcer',cho:'choir',ed:'editor',sil:'0612',silence:'0612',blackout:'announcer'}[type]||type;
 const [id,pan,gainValue]=scareDefs[canonical]||scareDefs.announcer;
 A.stopDistantMelody();
 if(canonical!=='viewer'){
  horror=true;A.stopTape(false);A.stopRing();
 }
 else viewerUntil=ctx.currentTime+A.tapeDuration(id);
 refresh();
 sample(id,{gain:gainValue,pan,bus:'scare',high:26,low:9700,ended:refresh});
};
A.vhs=()=>sample('vhs-cut',{gain:.53,bus:'cinematic'});
// Legacy choreography uses this hook. Each scare file includes its synchronized impact.
A.creatureCue=()=>{};
A.reset=function() {
 if(!ctx)return;
 generation++;
 const loopSources=new Set([...loops.values()].map(loop=>loop.source));
 A.stopTape(false);A.stopRing();A.stopDistantMelody();
 for(const source of playing)if(!loopSources.has(source))stop(source);
 jingle=null;phase=0;horror=false;viewerUntil=0;presence=false;creeping=false;
 choir=0;toneOn=false;dread=0;heat=0;listen=false;mask=false;fanOn=true;ambience=true;
 scene='night';raining=false;stepIndex=0;
 if(loops.get('fan')?.source)ease(loops.get('fan').source.playbackRate,1,.15);
 refresh();
};
})();
