/* CrazyGames HTML5 SDK v3. Standalone uses the same interface without the SDK. */
(function(){
'use strict';
const DE=window.DE;
const isCrazy=window.DE_PLATFORM==='crazygames';
const gameplayModes=new Set(['play','prologue']);
const adSpacing=180000;
let sdk=null,initialized=null,inGameplay=false,loading=false,adBusy=false,adsOff=false,adSeen=false,blocked=false;
let lastMidgame=-Infinity;
function gameEvent(name){
 try{sdk?.game?.[name]?.();}catch{}
}
function callSDKScript(){
 if(window.CrazyGames?.SDK)return Promise.resolve(window.CrazyGames.SDK);
 const script=document.getElementById('crazy-sdk');
 if(!script)return Promise.resolve(null);
 return new Promise(resolve=>{
  const finish=()=>{
   clearTimeout(timer);
   script.removeEventListener('load',finish);
   script.removeEventListener('error',finish);
   resolve(window.CrazyGames?.SDK||null);
  };
  const timer=setTimeout(finish,2200);
  script.addEventListener('load',finish,{once:true});
  script.addEventListener('error',finish,{once:true});
 });
}
function setPlatformMute(settings){
 DE.Audio?.setPlatformMute(Boolean(settings?.muteAudio));
}
async function connect(){
 if(!isCrazy)return;
 const candidate=await callSDKScript();
 if(!candidate)return;
 let timeout;
 try {
  const ready=await Promise.race([
   Promise.resolve(candidate.init()).then(()=>true),
   new Promise(resolve=>{timeout=setTimeout(()=>resolve(false),3000);})
  ]);
  if(!ready||!['crazygames','local'].includes(candidate.environment))return;
  sdk=candidate;
  loading=true;
  gameEvent('loadingStart');
  try{candidate.game.addSettingsChangeListener?.(setPlatformMute);}catch{}
  if(candidate.environment==='crazygames'){
   try {
    Promise.resolve(candidate.ad.hasAdblock?.()).then(value=>{
     if(value){blocked=true;DE.bus.emit('ads');}
    }).catch(()=>{});
   }catch{}
  }
 }catch{}finally{clearTimeout(timeout);}
}
function init(){return initialized??=connect();}
function applySettings(){try{setPlatformMute(sdk?.game?.settings);}catch{}}
function finishLoading(){if(loading){loading=false;gameEvent('loadingStop');}}
function locale(){try{return sdk?.user?.systemInfo?.locale||'';}catch{return '';}}
function readSave(key){try{return sdk?.data?.getItem(key)||null;}catch{return null;}}
function writeSave(key,value){try{sdk?.data?.setItem(key,value);}catch{}}
function syncGameplay(mode){
 const next=gameplayModes.has(mode)&&!adBusy;
 if(next===inGameplay)return;
 inGameplay=next;
 gameEvent(next?'gameplayStart':'gameplayStop');
}
function available(){return sdk?.environment==='crazygames'&&!adsOff&&!blocked;}
// SDK v3 signals whether a session allows ads through the request callbacks.
// A delivered midgame ad enables the optional rewarded offer. Basic Launch stays clean.
function canReward(){return available()&&adSeen;}
function transition(kind,screen,proceed){
 if(adBusy||DE.S.mode!==screen)return;
 const legal=kind==='midgame'&&(screen==='dead'||screen==='win')||kind==='rewarded'&&screen==='dead';
 if(!legal||!available()||kind==='rewarded'&&!canReward()||kind==='midgame'&&performance.now()-lastMidgame<adSpacing){
  if(kind==='midgame')proceed(false);
  return;
 }
 if(kind==='midgame')lastMidgame=performance.now();
 adBusy=true;syncGameplay(DE.S.mode);
 let done=false,started=false;
 let timer=setTimeout(()=>finish(false),8500);
 DE.bus.emit('ads');
 function finish(rewarded,error){
  if(done)return;
  done=true;clearTimeout(timer);
  if(error?.code==='adsDisabled')adsOff=true;
  if(error?.code==='adblock')blocked=true;
  if(started)DE.Audio.setAdMute(false);
  adBusy=false;
  DE.bus.emit('ads');
  if(DE.S.mode!==screen)return;
  if(kind==='midgame'||rewarded)proceed(kind==='rewarded'&&rewarded);
 }
 try{
  Promise.resolve(sdk.ad.requestAd(kind,{
   adStarted(){
    if(done||started)return;
    started=true;
    if(kind==='midgame')adSeen=true;
    clearTimeout(timer);timer=setTimeout(()=>finish(false),100000);
    DE.Audio.setAdMute(true);
   },
   adFinished:()=>finish(started),
   adError:error=>finish(false,error)
  })).catch(error=>finish(false,error));
 }catch(error){finish(false,error);}
}
DE.Platform={isCrazy,init,finishLoading,applySettings,locale,readSave,writeSave,syncGameplay,canReward,transition,
 get busy(){return adBusy;},happytime:()=>gameEvent('happytime')};
init();
})();
