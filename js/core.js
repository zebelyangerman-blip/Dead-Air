/* МЁРТВЫЙ ЭФИР v2 — ядро: детерминированный RNG, шина событий, сохранения с миграцией, качество, фикс-шаг */
(function(){
"use strict";
const DE=window.DE=window.DE||{};
/* --- детерминированный RNG (mulberry32) для тестируемого AI --- */
DE.setSeed=function(seed){let a=(seed>>>0)||1;DE.seed=a;
 DE.rng=function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};};
DE.setSeed(((Date.now()&0xffffffff)^(Math.random()*0xffffffff))>>>0);
/* --- шина событий (для новых кросс-системных сигналов; без циклических зависимостей) --- */
const subs={};
DE.bus={on(t,f){(subs[t]=subs[t]||[]).push(f);return f;},
 off(t,f){const a=subs[t];if(a){const i=a.indexOf(f);if(i>=0)a.splice(i,1);}},
 emit(t,p){const a=subs[t];if(a)for(let i=0;i<a.length;i++){try{a[i](p);}catch(e){console.error('[bus:'+t+']',e);}}}};
/* Сохранения релиза и миграция предыдущих версий. */
let LS=null;
try{LS=window.localStorage||(typeof localStorage!=='undefined'?localStorage:null);}catch(e){}
const KEY='deadair_v7';
const own=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
DE.save={unlocked:1,best:{},vol:.8,assistCues:false,diff:1,quality:'auto',archivePhone:false,prologueDone:false,
 shift3Won:false,shift4Unlocked:false,archiveCode:false,secret0612Found:false,shift4Won:false,journalUnlocked:[],
 currentShift:1,campaignStarted:false,campaignComplete:false,archiveProgress:1,
 shift2IntroDone:false,shift3IntroDone:false,copyBSwitchFlipped:false,postCreditsSeen:false,lang:null,voiceLang:'auto'};
function readLocal(key){try{return LS?.getItem(key)||null;}catch{return null;}}
DE.updateUnlocks=function(){
 const save=DE.save;
 save.shift4Unlocked=save.shift4Unlocked||save.shift3Won&&(save.copyBSwitchFlipped||save.archiveCode);
 save.unlocked=save.shift4Unlocked?4:Math.min(3,save.unlocked);
};
DE.newCampaign=function(){
 Object.assign(DE.save,{unlocked:1,best:{},diff:1,prologueDone:false,currentShift:1,campaignStarted:true,
  campaignComplete:false,shift2IntroDone:false,shift3IntroDone:false,shift3Won:false,copyBSwitchFlipped:false,archiveCode:false});
 DE.persist();
};
DE.loadSave=function(){try{
 const stored=DE.Platform?.readSave(KEY)||readLocal(KEY),current=stored||readLocal('deadair_v6');
 const raw=current||readLocal('deadair_v5')||readLocal('deadair_v2')||readLocal('deadair_v1');
 if(!raw)return;
 const o=JSON.parse(raw);
 if(!o||typeof o!=='object')return;
 DE.save.unlocked=Math.max(1,Math.min(3,o.unlocked|0||1));
 DE.save.best=o.best&&typeof o.best==='object'&&!Array.isArray(o.best)?o.best:{};
 DE.save.diff=Number.isInteger(o.diff)&&o.diff>=0&&o.diff<=2?o.diff:1;
 DE.save.vol=Number.isFinite(o.vol)?Math.max(0,Math.min(1,o.vol)):.8;
 DE.save.assistCues=current?o.assistCues===true:false;
 DE.save.archivePhone=o.archivePhone===true;
 DE.save.prologueDone=o.prologueDone===true;
 DE.save.shift3Won=o.shift3Won===true||!current&&[0,1,2].some(d=>Number.isFinite(DE.save.best['n3d'+d]?.power));
 DE.save.shift4Won=o.shift4Won===true;
 DE.save.archiveCode=o.archiveCode===true;
 DE.save.shift4Unlocked=o.shift4Unlocked===true||!current&&DE.save.shift3Won&&(DE.save.archivePhone||DE.save.archiveCode);
 DE.save.archiveProgress=Math.max(1,Math.min(3,(current?o.archiveProgress:o.unlocked)|0||1));
 DE.save.copyBSwitchFlipped=Boolean(current)&&o.copyBSwitchFlipped===true;
 DE.save.shift2IntroDone=Boolean(current)&&o.shift2IntroDone===true;
 DE.save.shift3IntroDone=Boolean(current)&&o.shift3IntroDone===true;
 DE.save.postCreditsSeen=Boolean(current)&&o.postCreditsSeen===true;
 DE.save.campaignStarted=current?o.campaignStarted===true:DE.save.prologueDone||DE.save.unlocked>1||Object.keys(DE.save.best).length>0;
 DE.save.campaignComplete=current?o.campaignComplete===true:DE.save.shift4Won||DE.save.shift3Won&&!DE.save.shift4Unlocked;
 DE.save.currentShift=current?Math.max(1,Math.min(DE.save.shift4Unlocked?4:3,o.currentShift|0||1)):
  DE.save.shift4Unlocked?4:DE.save.unlocked;
 DE.save.secret0612Found=o.secret0612Found===true;
 DE.save.journalUnlocked=Array.isArray(o.journalUnlocked)?o.journalUnlocked.filter(id=>typeof id==='string'):[];
 DE.save.quality=own(DE.QUAL,o.quality)?o.quality:'auto';
 DE.save.lang=o.lang==='ru'||o.lang==='en'?o.lang:null;
 DE.save.voiceLang=o.voiceLang==='ru'?'ru':'auto';
 DE.updateUnlocks();
 if(!stored)DE.persist();
}catch(e){}};
DE.persist=function(){
 const data=JSON.stringify(DE.save);
 try{LS?.setItem(KEY,data);}catch(e){}
 DE.Platform?.writeSave(KEY,data);
};
/* --- пресеты качества --- */
DE.safeMode=new URLSearchParams(location.search).get('safe')==='1';
DE.QUAL={low:{pr:.75,glow:false,grain:false,shadow:512,dust:65},
 med:{pr:1,glow:true,grain:true,shadow:896,dust:130},
 high:{pr:1.33,glow:true,grain:true,shadow:1536,dust:200},
 auto:{pr:1,glow:true,grain:true,shadow:896,dust:130}};
const tiers=['low','med','high'];
DE.quality=Object.assign({level:'auto',tier:1},DE.QUAL.auto);
DE.setQuality=function(level,autoTier=1){
 if(!own(DE.QUAL,level))level='auto';
 const tier=DE.safeMode?0:(level==='auto'?Math.max(0,Math.min(2,autoTier)):tiers.indexOf(level));
 Object.assign(DE.quality,DE.QUAL[tiers[tier]],{level,tier});
 if(DE.safeMode)Object.assign(DE.quality,{glow:false,grain:false,dust:0});
 DE.bus.emit('quality',DE.quality);
};
/* --- фиксированный шаг симуляции (защита от спирали смерти) --- */
DE.clock={acc:0,step:1/60,
 frame(dt,fn){this.acc+=Math.min(dt,.1);let n=0;
  while(this.acc>=this.step&&n<6){fn(this.step);this.acc-=this.step;n++;}}};
})();
