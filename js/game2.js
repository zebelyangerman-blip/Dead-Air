/* МЁРТВЫЙ ЭФИР v2 — UI/ввод/цикл: фикс-шаг, адаптивное качество, пост-оверлей, финал, защита от сбоев */
(function(){
"use strict";
const DE=window.DE=window.DE||{};const G=DE._G,S=DE.S,F=DE.F;
const $=id=>document.getElementById(id);
const {t,Platform}=DE;
const DISCLAIMER_KEY=Platform.isCrazy?'deadair_disclaimer_crazygames':'deadair_disclaimer_v121';
let hudAcc=0,pickAcc=0,last=0,errShown=false,hintTO=null,contextLost=false;
let frameEMA=16,adaptAcc=0,qualityChangedAt=0,vhsNoise=null,vhsFrame=-1;
let needsRender=true,cover=false;
let finState=null,endState=null,archiveSelection=0,journalPage=0,pauseFrom='play',journalFrom='play',settingsFrom='menu',subtitleUntil=0;
let camButtons=[];
const active=()=>S.mode==='play'||S.mode==='prologue';
const intro=()=>S.mode==='intro2'||S.mode==='intro3';
const stage=()=>active()||intro()||S.mode==='twilight';
const CAUSES={announcer:'Последний кадр передачи. Под треснувшим стеклом кинескопа вспыхнула пара белых точек.',
choir:'Хор спустился из вентиляции. Десятки рупоров пели твоё имя. Теперь ты поёшь с ними — вентшахта №7 звучит богаче.',
blackout:'Питание иссякло, и передатчик замолк. В темноте Диктор пропел позывной станции — и подписал тебя своим голосом.',
editor:'Монтажёр протянул плёнку через пульт. Последний кадр уже склеен.',
'0612':'ОБНАРУЖЕНА АНОМАЛИЯ 06:12. Исходящая сводка «Маяк-1» теперь доступна в архиве.'};
const WINNOTES=['Дежурный оставил ключ от ящика с актами. В архиве появился фрагмент эфира от 17 ноября 1987 года.','На верхней полке — кассета «Копия Б». На этикетке рука Ковача вывела «06:12». Запись доступна в архиве.',''];
function toast(msg,cls){const box=$('toasts');if(!DE.save.assistCues||S.mode!=='play')return;const d=document.createElement('div');d.className='toast '+(cls||'');d.textContent=DE.i18n.toast(msg);
 box.appendChild(d);while(box.children.length>4)box.removeChild(box.firstChild);setTimeout(()=>{if(d.parentNode)d.parentNode.removeChild(d);},4200);}
function hint(msg,cls,dur){const h=$('hint');if(!DE.save.assistCues||S.mode!=='play')return;h.textContent=t(msg);h.className='show';clearTimeout(hintTO);hintTO=setTimeout(()=>{h.className='';},(dur||4)*1000);}
function clearFx(){
 $('vhs').classList.add('hidden');subtitle('',0);
 clearCueText();
}
function clearCueText(){
 const tb=$('toasts');if(tb)while(tb.firstChild)tb.removeChild(tb.firstChild);
 const h=$('hint');if(h)h.className='';clearTimeout(hintTO);}
function subtitle(line,seconds,speaker='Р. КОВАЧ'){
 $('subtitle-line').textContent=line?(speaker?t(speaker)+'  /  ':'')+line:'';
 subtitleUntil=line?seconds:0;$('subtitle-line').classList.toggle('hidden',!line);
}
function paintVhs(time){
 if(DE.safeMode||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const frame=Math.floor(time*46);
 if(frame===vhsFrame)return;
 vhsFrame=frame;
 const x=$('vhs').firstElementChild.getContext('2d');
 const img=vhsNoise||(vhsNoise=x.createImageData(256,144)),d=img.data;
 let noise=(frame+4361)|0;
 for(let y=0,i=0;y<144;y++){
  const gain=y%3===0?.74:1,burst=(y+frame*8)%65<3;
  for(let px=0;px<256;px++,i+=4){
   noise=(Math.imul(noise,1664525)+1013904223)|0;
   const v=(burst?228:103+(noise>>>25))*gain;
   d[i]=v*.89;d[i+1]=v;d[i+2]=v*1.06;d[i+3]=255;
  }
 }
 x.putImageData(img,0,0);
}
function setMode(m){if(['play','prologue','intro2','intro3','twilight'].includes(m)&&contextLost)return false;
 const fromDisclaimer=S.mode==='disclaimer';
 if((S.mode==='archive'||S.mode==='finale')&&m!==S.mode)DE.Audio.stopTape();
 S.mode=m;needsRender=true;
 if(m!=='play'){S.purgeHeld=false;S.demagHeld=false;}
 if(m==='pause'||m==='journal')DE.Audio.suspend();
 ['disclaimer','menu','archive','pause','dead','win','finale','journal','settings','confirm-new','credits','telemetry','post-credits-dark','interlude'].forEach(id=>$(id).classList.add('hidden'));
 $('hud').classList.toggle('hidden',!(active()||m==='pause'||m==='dawn'));
 $('live-cues').classList.toggle('hidden',m!=='play'||!DE.save.assistCues);
 $('lesson').classList.toggle('hidden',m!=='prologue'&&m!=='twilight');
 if(!stage()&&m!=='pause'&&m!=='journal'&&!(m==='settings'&&settingsFrom==='pause'))subtitle('',0);
 if(m==='disclaimer'){
  $('disclaimer').classList.remove('hidden');
  if(window.self===window.top)$('disclaimer-accept').focus();
 }
 if(m==='menu'){$('menu').classList.toggle('disclaimer-entry',fromDisclaimer);$('menu').classList.remove('hidden');refreshMenu();const b=$('boot');if(b)b.classList.add('hidden');}
 if(m==='pause')$('pause').classList.remove('hidden');
 if(m==='settings'){$('settings').classList.remove('hidden');syncSettings();$('settings-back').focus();}
 if(m==='confirm-new'){$('confirm-new').classList.remove('hidden');$('confirm-cancel').focus();}
 if(intro()){ $('interlude').classList.remove('hidden');updateInterlude(); }
 if(m==='journal'){$('journal').classList.remove('hidden');drawJournal();$('journal-close').focus();}
 if(m==='dead'){$('dead').classList.remove('hidden');refreshAdButtons();}
 if(m==='win')$('win').classList.remove('hidden');
 if(m==='finale')$('finale').classList.remove('hidden');
 if(['credits','telemetry','post-credits-dark'].includes(m))$(m).classList.remove('hidden');
 if(m==='archive'){$('archive').classList.remove('hidden');refreshArchive();$('archive-back').focus();}
 if(m==='menu'){S.monitor=false;DE.input.yawT=0;DE.input.pitchT=0;}
 DE.Audio.setMode?.(m);
 Platform.syncGameplay(m);
 if(active())updateHUD();return true;}
function statsHTML(){
 const time=String(Math.min(6,S.hour)).padStart(2,'0')+':'+String(Math.floor((S.t%S.hourLen)/S.hourLen*60)).padStart(2,'0');
 return t('ПРОДЕРЖАЛСЯ: {time} · ПИТАНИЕ: {power}%',{time,power:Math.round(S.power)})+
 '<br>'+t('ОТРАЖЕНО АТАК: {repels} · ОЧИЩЕНО КАНАЛОВ: {purges} · ТОНОВ: {tones} · СКАЧКОВ: {surges}',S.stats);
}
function computeResults(){const p=Math.round(S.power);const rank=p>=40&&S.stats.surges===0?'S':(p>=25?'A':(p>=12?'B':'C'));
 const key='n'+S.night+'d'+S.diff;const old=DE.save.best[key];
 if(!old||p>old.power)DE.save.best[key]={power:p,rank:rank};
 if(S.night<3){
  DE.save.currentShift=S.night+1;
  DE.save.archiveProgress=Math.max(DE.save.archiveProgress,S.night+1);
  DE.save.unlocked=Math.max(DE.save.unlocked,S.night+1);
 }
 if(S.night===1)DE.Story.unlockJournal('missing');
 if(S.night===2)DE.Story.unlockJournal('shaft');
 if(S.night===3){
  DE.save.shift3Won=true;DE.save.copyBSwitchFlipped=S.copyBFlipped&&S.phoneAnswered;
  DE.save.campaignComplete=!DE.save.copyBSwitchFlipped;
  DE.save.currentShift=DE.save.copyBSwitchFlipped?4:3;
 }
 if(S.night===4){DE.save.shift4Won=true;DE.save.campaignComplete=true;}
 DE.updateUnlocks();DE.persist();
 return {p,rank};}
function showDead(type){$('dead-cause').textContent=t(CAUSES[type]||CAUSES.announcer);$('dead-stats').innerHTML=statsHTML();setMode('dead');}
function nextShift(){return S.night<3?S.night+1:0;}
function showWinPanel(res,finale){$('win-title').textContent=t(finale?'СТАНЦИЯ ЗАКРЫТА':'06:00 — ЭФИР УДЕРЖАН');
 $('win-rank').textContent=t('РАНГ {rank}',res);$('win-stats').innerHTML=statsHTML();
 $('win-note').textContent=t(S.night===3?'Контрольная запись осталась в архиве.':WINNOTES[S.night-1]);
 $('btn-next').textContent=t(nextShift()?'СЛЕДУЮЩАЯ СМЕНА →':'В МЕНЮ');
 $('btn-menu2').hidden=!nextShift();
 setMode('win');}
function showWin(){const res=computeResults();
 if(S.night>=3){Platform.happytime();startFinale(res);}else showWinPanel(res,false);}
/* --- финал смены 3 --- */
function startFinale(res){
 if(S.night===3&&DE.save.copyBSwitchFlipped){
  DE.Audio.stopTape();DE.Audio.amb(false);DE.Audio.lineOff();
  $('finchapter').textContent='06:00';$('finchapter').classList.remove('hidden');
  $('fintext').classList.add('hidden');$('finhint').style.opacity='0';$('finskip').hidden=true;
  const render=DE.Story.deck($('fincanvas'));
  finState={res,t:0,transfer:true,render};setMode('finale');render(0,-1);
  return;
 }
 const pages=S.night===4?DE.Story.trueFinale:DE.Story.finale;
 const render=DE.Story.deck($('fincanvas'),pages);
 finState={res,t:0,page:-1,pages,render,paintAt:0,pageAt:0,unplugged:false};setMode('finale');
 render(0,-1);$('finchapter').classList.add('hidden');$('fintext').classList.add('hidden');
 $('finskip').hidden=S.night===4;$('finhint').style.opacity='0';DE.Audio.signoff();}
function finaleAdvance(){if(!finState)return;
 if(finState.transfer||S.night===4)return;
 DE.Audio.stopTape();
 const page=finState.pages[++finState.page];
 if(!page){const res=finState.res;finState=null;showWinPanel(res,true);return;}
 $('finchapter').textContent=page.time+' / '+page.title;$('finchapter').classList.remove('hidden');
 $('fintext').textContent=page.text;$('fintext').classList.remove('hidden');$('finhint').style.opacity='1';
 finState.pageAt=finState.t;
 if(page.tone===1)DE.Audio.playTape(S.night===4?'tape-6':'tape-4');
 else if(page.tone===2&&S.night!==4)DE.Audio.lineOff();
 finState.render(finState.t,finState.page);
}
function finaleTick(dt){if(!finState)return;finState.t+=dt;
 if(finState.transfer){
  if(finState.t>=1.25){startNight(4,DE.save.diff);return;}
  if(finState.t>=.63&&$('finchapter').textContent==='06:00'){
   $('finchapter').textContent='06:12';DE.Audio.camSwitch();
  }
  DE.Story.transfer($('fincanvas'),finState.render,finState.t);return;
 }
 if(S.night===4){
  const f=finState;
  if(f.t>=3.7){startCredits();return;}
  const page=f.t>=1.30?1:0;
  if(page===1&&!f.unplugged&&f.t>=1.76){
   f.unplugged=true;DE.Audio.lineOff();DE.Audio.amb(false);DE.Audio.fan?.(false);
  }
  f.render(f.t,page,Math.max(0,f.t-1.30));
  $('fincanvas').style.opacity=String(Math.min(1,Math.max(0,(3.6-f.t)/.75)));
  return;
 }
 if(finState.page<0&&finState.t>=2.45){finaleAdvance();return;}
 if(finState.t<finState.paintAt)return;
 finState.paintAt=finState.t+1/24;
 const age=finState.t-finState.pageAt;
 if(S.night===4&&finState.page===1&&!finState.unplugged&&age>.46){finState.unplugged=true;DE.Audio.lineOff();}
 finState.render(finState.t,finState.page,age);
}
function startCredits(){
 finState=null;endState={time:0,whispered:false};$('fincanvas').style.opacity='1';
 DE.Audio.amb(false);DE.Audio.fan?.(false);setMode('credits');
}
function skipCredits(){
 if(S.mode!=='credits')return;
 endState.time=0;setMode('post-credits-dark');
}
function endTick(dt){
 if(!endState)return;
 endState.time+=dt;
 const t=endState.time;
 if(S.mode==='credits'&&t>=7){skipCredits();return;}
 if(S.mode==='post-credits-dark'&&t>=2){
  endState.time=0;setMode('telemetry');DE.Audio.postCreditsRelay?.();
  return;
 }
 if(S.mode!=='telemetry')return;
 DE.Story.telemetry($('telemetry-canvas'),t);
 const lines=$('telemetry-lines').children;
 lines[1].hidden=t<.55;lines[2].hidden=t<1.25;
 if(t>=2.25&&!endState.whispered){endState.whispered=true;DE.Audio.postCreditsWhisper?.();}
 if(t>=3.9){
  DE.save.postCreditsSeen=true;DE.persist();endState=null;
  document.body.classList.add('ending-cut');toMenu();
  setTimeout(()=>document.body.classList.remove('ending-cut'),220);
 }
}
function refreshArchive(){
 $('archive-unlock').hidden=!DE.save.shift3Won||DE.save.shift4Unlocked;
 $('archive-replay').hidden=!DE.save.shift4Unlocked;
 $('archive-result').textContent='';$('archive-pin').value='';
 const story=DE.Story,list=$('archive-list');
 list.replaceChildren(...story.records.map((record,i)=>{
  const b=document.createElement('button');b.type='button';b.dataset.record=i;
  b.textContent=story.available(i)?record.title:t('Запись закрыта');b.disabled=!story.available(i);
  return b;
 }));
 const selected=story.available(archiveSelection)?archiveSelection:story.records.findIndex((_,i)=>story.available(i));
 if(selected>=0)selectRecord(selected);
 else {
  $('archive-code').textContent=t('КАРТОТЕКА / ОПЕЧАТАНО');$('archive-name').textContent=t('Записи заперты');
  $('archive-text').textContent=t('Заверши первую смену, чтобы открыть две плёнки.');
  $('archive-transcript').hidden=true;$('archive-play').hidden=true;
 }
}
function selectRecord(i){
 if(!DE.Story.available(i))return;
 DE.Audio.stopTape();archiveSelection=i;
 const record=DE.Story.records[i];
 for(const b of $('archive-list').children)b.setAttribute('aria-pressed',String(+b.dataset.record===i));
 $('archive-code').textContent=record.code;$('archive-name').textContent=record.title;$('archive-text').textContent=record.text;
 $('archive-transcript').textContent=record.spoken?(DE.save.lang==='en'?'“'+record.spoken+'”':'«'+record.spoken+'»'):'';
 $('archive-transcript').hidden=!record.spoken;
 $('archive-play').hidden=!record.sample;archivePlayState(false);
}
function archivePlayState(playing){
 $('archive-play-label').textContent=t(playing?'ОСТАНОВИТЬ':'ПРОСЛУШАТЬ');
 $('archive-play').querySelector('use').setAttribute('href',playing?'#icon-stop':'#icon-play');
}
function refreshMenu(){
 $('btn-continue').disabled=!DE.save.campaignStarted||DE.save.campaignComplete;
 syncSettings();
}
function syncSettings(){
 $('quality').value=DE.save.quality;$('difficulty').value=DE.save.diff;$('hints').checked=DE.save.assistCues;
 $('voice-lang').value=DE.save.voiceLang;
 $('vol').value=$('vol2').value=Math.round(DE.save.vol*100);$('volval').textContent=$('vol').value;
}
function startNight(n,d,skip=false,reserve=0){
 if(contextLost)return;
 clearFx();finState=null;endState=null;DE.clock.acc=0;G.reset(n,d);
 S.power+=reserve;
 Object.assign(DE.save,{campaignStarted:true,campaignComplete:false,currentShift:n});DE.persist();
 DE.Story.unlockJournal('reserve');DE.Story.unlockJournal('node');
 if(n>=2)DE.Story.unlockJournal('kovach');if(n>=3)DE.Story.unlockJournal('copy');
 if(!skip&&n===1&&!DE.save.prologueDone)DE.Story.prologue();
 else if(!skip&&n===2&&!DE.save.shift2IntroDone)DE.Story.interlude(2);
 else if(!skip&&n===3&&!DE.save.shift3IntroDone)DE.Story.interlude(3);
 else DE.Story.nightStart();
}
function prepareAudio(){
 DE.Audio.init();DE.Audio.resume();DE.Audio.setVolume(DE.save.vol);
}
function acceptDisclaimer(){
 if(S.mode!=='disclaimer')return;
 try{sessionStorage.setItem(DISCLAIMER_KEY,'1');}catch{}
 if(Platform.isCrazy&&!DE.save.campaignStarted){newCampaign();return;}
 if(Platform.isCrazy&&!DE.save.campaignComplete){
  prepareAudio();startNight(DE.save.currentShift,DE.save.diff);return;
 }
 prepareAudio();setMode('menu');$('btn-start').focus();
}
function refreshAdButtons(){
 for(const id of ['btn-retry','btn-menu','btn-menu2','btn-next','btn-rewarded'])$(id).disabled=Platform.busy;
 $('btn-rewarded').hidden=S.mode!=='dead'||!Platform.canReward();
}
function retry(kind='midgame'){
 const {night,diff}=S;
 DE.Audio.resume();
 Platform.transition(kind,'dead',rewarded=>startNight(night,diff,true,rewarded?10:0));
}
function advanceShift(){
 const n=nextShift();
 if(n){
  const {diff}=S;
  Platform.transition('midgame','win',()=>startNight(n,diff));
 }else if(!Platform.busy)toMenu();
}
function newCampaign(){
 if(contextLost)return;
 prepareAudio();DE.newCampaign();startNight(1,1);DE.Audio.click();
}
function toMenu(){clearFx();finState=null;endState=null;G.reset(1,DE.save.diff);setMode('menu');DE.Audio.amb(true,'night');}
function updateInterlude(){
 $('intro-clock').textContent=S.night===2?'18.11.1996 · 23:42':'19.11.1996 · 23:50';
 $('intro-listen').hidden=Boolean(S.intro?.started);
 $('intro-listen').textContent=t(S.night===2?'ВНУТРЕННИЙ ТЕЛЕФОН':'КАССЕТА · ДЛЯ ВОРОНОВА');
}
function cue(id,text,urgent=false){const node=$(id);node.hidden=!text;
 if(node.textContent!==text)node.textContent=text;
 node.classList.toggle('urgent',urgent);}
function updateHUD(){const vs=S.t/S.hourLen*3600,hh=Math.min(6,Math.floor(vs/3600)),mm=Math.floor(vs/60)%60;
 $('clock').textContent=S.day?'16:40':S.night===4||S.clockDisturb>0?'06:12':('0'+hh).slice(-2)+':'+('0'+mm).slice(-2);
 $('nightlabel').textContent=S.day?t('17.11.1996 · ПРИЁМ СМЕНЫ'):S.night===4?t('КОПИЯ Б · ЛЕНТА {frame} / 600',{frame:String(S.tapeCounter).padStart(3,'0')}):t('СМЕНА {night} · ВОЛНА-9 · {diff}',{night:S.night,diff:t(G.DIFFS[S.diff].name)});
 const p=Math.round(S.power);$('pwrtxt').textContent=$('monpower').textContent=t('ПИТАНИЕ {power}%',{power:p});
 const pf=$('pwrfill');pf.style.width=Math.min(100,p)+'%';pf.className=p<15?'crit':(p<35?'low':'');
 const use=1+(S.doorClosed?1:0)+(S.monitor?1:0)+(S.lamp?1:0)+(S.toneT>0?1:0);
 $('usage').textContent='▮'.repeat(use)+'▯'.repeat(Math.max(0,5-use));
 const eth=Math.max(0,Math.min(1,1-(F.view.state==='intrude'?.35:0)-(S.surgeT>0?.5:0)-(S.blackout?1:0)));
 $('ethfill').style.width=(eth*100)+'%';$('ethfill').className=eth<.4?'crit':'';
 const di=$('door-ind');di.textContent=t(S.doorClosed?'ЗАСЛОНКА·ЗАКР':'ЗАСЛОНКА·ОТКР');di.className=S.doorClosed?'on':'';
 const li=$('lamp-ind');li.textContent=t(S.lamp?'ЛАМПА·ВКЛ':'ЛАМПА·ВЫКЛ');li.className=S.lamp?'on':'';
 const ti=$('tone-ind');ti.textContent=t(S.toneT>0?'ТОН·Активен':S.toneCd>0?'ТОН·{time}с':'ТОН·ГОТОВ',{time:Math.ceil(S.toneCd)});ti.className=S.toneT>0?'on':(S.toneCd>0?'cd':'');
 const signals=DE.Game.cues();
 if(DE.save.assistCues){
  cue('cue-door',t(signals.door==='urgent'?'У ЗАСЛОНКИ · Q':signals.door==='knock'?'СТУК В КОРИДОРЕ':''),signals.door==='urgent');
  cue('cue-vent',t(signals.vent==='urgent'?'ХОР СПУСКАЕТСЯ · T':signals.vent==='song'?'ПЕНИЕ В ВЕНТИЛЯЦИИ':''),signals.vent==='urgent');
  cue('cue-signal',signals.channel>=0?t('ВТОРЖЕНИЕ · КАНАЛ {ch}',{ch:signals.channel+1}):'',true);
  cue('cue-editor',signals.editor?t('ШЕЛЕСТ ПЛЁНКИ · СТОЙКА [D]'):'',signals.editor);
  cue('cue-breaker',signals.breaker?t(S.surgeT>0?'ЗАЩИТА ВЕРНЁТСЯ ЧЕРЕЗ {time} С':'АВТОМАТ ВЫБИТ · СТОЙКА [D]',{time:Math.ceil(S.surgeT)}):'',signals.breaker);
  cue('cue-silence',signals.silence?'···':'');
 }else for(const node of $('cues').children)node.hidden=true;
 $('desk-actions').classList.toggle('hidden',S.pos!=='center'||S.monitor||S.blackout);
 $('rack-actions').classList.toggle('hidden',S.pos!=='rack'||S.monitor||S.blackout);
 $('racktemp').classList.toggle('hidden',!DE.save.assistCues||S.pos!=='rack');
 $('racktemp').textContent=t('СТОЙКА {temp}%',{temp:Math.round(S.temperature)});
 $('racktemp').classList.toggle('hot',S.temperature>90);
 const fanLabel=t(S.fanOn?'ОРБИТА-2 · ВКЛ':'ОРБИТА-2 · ВЫКЛ');
 if($('fan-label').textContent!==fanLabel)$('fan-label').textContent=fanLabel;
 $('breaker-button').disabled=S.surgeT>0;
 $('demag-button').disabled=S.surgeT>0;
 $('demag-button').firstElementChild.style.width=(S.demagProg*100)+'%';
 $('phone-button').classList.toggle('ringing',S.phoneT>0);
 $('montab').disabled=S.breaker||S.surgeT>0;
 document.querySelectorAll('[data-pos]').forEach(b=>b.setAttribute('aria-current',String(S.pos===b.dataset.pos)));
 camButtons.forEach((b,i)=>{b.classList.toggle('cur',i===S.cam);
  b.setAttribute('aria-pressed',String(i===S.cam));
  b.classList.toggle('intr',F.view.state==='intrude'&&F.view.ch===i);
  b.classList.toggle('disturbed',i===7&&signals.silence);
  if(i===6){b.classList.remove('v1','v2','v3');if(F.cho.stage>0)b.classList.add('v'+Math.min(3,F.cho.stage));}});}
const rooms=[['СТУДИЯ',125,40,57],['КОРИДОР',123,99,61],['АРХИВ',61,65,44],['ВЕСТИБЮЛЬ',229,39,68],
  ['ЛЕСТНИЦА',199,100,53],['СКЛАД',30,113,43],['ВЕНТШАХТА',262,137,60],['ПОРОГ',118,145,53]];
function updateMap(){
 camButtons.forEach((b,i)=>{
  const number=(DE.save.lang==='en'?'K':'К')+(i+1);
  b.firstElementChild.textContent=number;b.lastElementChild.textContent=t(rooms[i][0]);
  b.setAttribute('aria-label',number+' · '+t(DE._C.NAMES[i]));
 });
}
function buildMap(){
 camButtons=rooms.map(([,x,y,width],i)=>{
  const b=document.createElement('button'),label=document.createElement('span'),number=document.createElement('strong');
  b.type='button';b.className=i===6?'cambtn vent':'cambtn';b.dataset.cam=i;
  b.style.setProperty('--x',x/3+'%');b.style.setProperty('--y',y/2.1+'%');b.style.setProperty('--w',width/3+'%');
  b.setAttribute('aria-pressed','false');
  b.append(number,label);b.addEventListener('click',()=>DE.Cams.switchTo(i));return b;
 });
 $('cammap').append(...camButtons);
 updateMap();
}
/* --- адаптивное качество --- */
function adaptQuality(dt){
 if(DE.save.quality!=='auto'||DE.safeMode||S.mode!=='play'||S.monAnim>.15||contextLost)return;
 frameEMA+=(dt*1000-frameEMA)*.035;adaptAcc+=dt;
 if(adaptAcc<3)return;
 adaptAcc=0;
 const tier=DE.quality.tier,time=performance.now(),since=time-qualityChangedAt;
 if(frameEMA>23&&tier>0&&since>7500){DE.setQuality('auto',tier-1);qualityChangedAt=time;}
 else if(frameEMA<17.5&&tier<2&&since>26000){DE.setQuality('auto',tier+1);qualityChangedAt=time;}
}
function drawJournal(){
 const pages=DE.Story.journal.filter(p=>DE.save.journalUnlocked.includes(p.id));
 if(!pages.length)return;
 journalPage=Math.max(0,Math.min(pages.length-1,journalPage));
 const p=pages[journalPage];
 $('journal-date').textContent=p.date;$('journal-title').textContent=p.title;
 $('journal-text').textContent=p.text;$('journal-note').textContent=p.note||'';
 $('journal-page').textContent=(journalPage+1)+' / '+pages.length;
 $('journal-prev').disabled=journalPage===0;$('journal-next').disabled=journalPage===pages.length-1;
}
function journalOpen(){if(!active()||S.monitor||S.blackout)return;journalFrom=S.mode;journalPage=0;setMode('journal');}
function journalClose(){if(!contextLost&&setMode(journalFrom))DE.Audio.resume();}
function pause(){pauseFrom=S.mode;setMode('pause');}
function resume(){if(!contextLost&&setMode(pauseFrom))DE.Audio.resume();}
function settings(from){settingsFrom=from;setMode('settings');}
function settingsBack(){setMode(settingsFrom);$(settingsFrom==='pause'?'pause-settings':'btn-settings').focus();}
function setDifficulty(diff){
 if(!G.DIFFS[diff])return;
 DE.save.diff=diff;DE.persist();
 if(settingsFrom!=='pause'||!stageMode(pauseFrom))return;
 const hourLen=G.DIFFS[diff].hourLen,dt=S.t*(hourLen/S.hourLen-1);
 S.t+=dt;S.microAt+=dt;S.microLast+=dt;S.hourLen=hourLen;S.diff=diff;
}
const stageMode=m=>['play','prologue','intro2','intro3','twilight'].includes(m);
function bind(){const A=DE.Audio;
 const positions={KeyA:'door',KeyS:'center',KeyD:'rack',KeyW:'window'};
 $('disclaimer-accept').addEventListener('click',acceptDisclaimer);
 for(const button of document.querySelectorAll('[data-lang]'))button.addEventListener('click',()=>DE.i18n.set(button.dataset.lang));
 $('voice-lang').addEventListener('change',e=>{DE.save.voiceLang=e.target.value==='ru'?'ru':'auto';DE.persist();});
 DE.bus.on('ads',refreshAdButtons);
 DE.bus.on('language',()=>{
  updateMap();clearCueText();
  $('btn-resume').textContent=t(contextLost?'ВОССТАНОВЛЕНИЕ WEBGL…':'ПРОДОЛЖИТЬ');
  if(DE.safeMode)$('quality').title=t('Безопасный режим использует низкое качество');
  if(active()||S.mode==='pause'||S.mode==='settings'&&settingsFrom==='pause')updateHUD();
 });
 window.addEventListener('keydown',e=>{const c=e.code;
  if(Platform.busy)return;
  if(S.mode==='disclaimer'){
   if(!e.target.closest?.('[data-lang]')&&(c==='Enter'||c==='NumpadEnter'||c==='Space')){e.preventDefault();if(!e.repeat)acceptDisclaimer();}
   return;
  }
  if(c==='Space'&&S.mode==='credits'){e.preventDefault();if(!e.repeat)skipCredits();return;}
  if(c==='Space'&&(active()||S.mode==='finale')&&e.target.id!=='finskip'){e.preventDefault();if(e.repeat)return;
   if(S.mode==='finale'){finaleAdvance();return;}
   DE.Game.monitor(!S.monitor);return;}
  if(e.repeat)return;
  if(e.target.closest?.('input, select')&&c!=='Escape')return;
  if(positions[c]&&active())DE.Game.position(positions[c]);
  else if(c==='KeyF')DE.Game.fan();else if(c==='KeyB')DE.Game.breaker();else if(c==='KeyG')DE.Game.demag(true);
  else if(c==='KeyJ')journalOpen();
  else if(c==='KeyQ')DE.Game.door();else if(c==='KeyE')DE.Game.lamp();else if(c==='KeyT')DE.Game.tone();
  else if(c==='KeyR'&&S.mode==='play'&&S.monitor)S.purgeHeld=true;
  else if(c==='Escape'){
   if(stage())pause();
   else if(S.mode==='pause')resume();
   else if(S.mode==='journal')journalClose();
   else if(S.mode==='settings')settingsBack();
   else if(S.mode==='confirm-new'){setMode('menu');$('btn-start').focus();}
   else if(S.mode==='archive'){setMode('menu');$('btn-archive').focus();}
  }
  else if(c==='KeyM'){A.setMute(!A.muted);toast(A.muted?'Звук выключен':'Звук включён','');}
  else if(c==='Enter'&&intro()){e.preventDefault();DE.Story.playInterlude();}
  else if(c==='Enter'&&active()&&S.phoneT>0){e.preventDefault();DE.Game.phone();}
  else if(c==='Enter'&&!e.target.closest?.('button')){if(S.mode==='dead')retry();
   else if(S.mode==='finale')finaleAdvance();
   else if(S.mode==='win')advanceShift();}
  else if(/^Digit[1-8]$/.test(c)&&active()){const i=+c.slice(5)-1;if(!S.monitor)DE.Game.monitor(true);if(S.monitor)DE.Cams.switchTo(i);}});
 window.addEventListener('keyup',e=>{if(e.code==='KeyR')S.purgeHeld=false;if(e.code==='KeyG')DE.Game.demag(false);});
 window.addEventListener('pointermove',e=>{const mx=e.clientX/window.innerWidth*2-1,my=e.clientY/window.innerHeight*2-1;
  DE.input.mx=mx;DE.input.my=my;
  if((active()||intro())&&!S.monitor){DE.input.yawT=-mx*(S.pos==='center'?.74:.22);DE.input.pitchT=-my*.16;}});
 $('gl').addEventListener('pointerdown',e=>{A.resume();if(!(active()||intro())||S.monitor||S.monAnim>.1)return;
  const mx=e.clientX/window.innerWidth*2-1,my=-(e.clientY/window.innerHeight*2-1);
  const h=DE.World.pick(mx,my);if(!h)return;
  if(intro()){
   if(h.id===(S.night===2?'phone':'intro-tape'))DE.Story.playInterlude();
   return;
  }
  if(h.id==='door')DE.Game.door();else if(h.id==='lamp')DE.Game.lamp();else if(h.id==='tone')DE.Game.tone();
  else if(h.id==='monitor')DE.Game.monitor(true);else if(h.id==='phone')DE.Game.phone();
  else if(h.id==='memo')toast('«Кулер гремит, но не ломай. Без него слышно, как они дышат за дверью».','');
  else if(h.id==='journal')journalOpen();else if(h.id==='fan')DE.Game.fan();else if(h.id==='breaker')DE.Game.breaker();
  else if(h.id==='copy-b')DE.Game.copyB();
  else if(h.id==='demag'){e.currentTarget.setPointerCapture(e.pointerId);DE.Game.demag(true);}
  else if(h.id==='reels')DE.Game.position('rack');
  else if(h.id.startsWith('pos-'))DE.Game.position(h.id.slice(4));});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])$('gl').addEventListener(ev,()=>DE.Game.demag(false));
 $('gl').addEventListener('contextmenu',e=>e.preventDefault());
 $('montab').addEventListener('click',()=>{A.resume();if(active())DE.Game.monitor(!S.monitor);});
 document.querySelectorAll('[data-pos]').forEach(b=>b.addEventListener('click',()=>DE.Game.position(b.dataset.pos)));
 $('phone-button').addEventListener('click',()=>DE.Game.phone());
 $('journal-button').addEventListener('click',journalOpen);
 $('journal-close').addEventListener('click',journalClose);
 $('journal-prev').addEventListener('click',()=>{journalPage--;drawJournal();});
 $('journal-next').addEventListener('click',()=>{journalPage++;drawJournal();});
 $('fan-button').addEventListener('click',()=>DE.Game.fan());
 $('breaker-button').addEventListener('click',()=>DE.Game.breaker());
 $('demag-button').addEventListener('pointerdown',e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);DE.Game.demag(true);});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])$('demag-button').addEventListener(ev,()=>DE.Game.demag(false));
 $('mon-close').addEventListener('click',()=>DE.Game.monitor(false));
 $('purge').addEventListener('pointerdown',e=>{e.preventDefault();if(S.mode==='play'&&S.monitor)S.purgeHeld=true;});
 $('purge').addEventListener('pointerup',()=>S.purgeHeld=false);
 $('purge').addEventListener('pointerleave',()=>S.purgeHeld=false);
 $('purge').addEventListener('pointercancel',()=>S.purgeHeld=false);
 $('btn-start').addEventListener('click',()=>{
  prepareAudio();A.amb(true,'night');
  if(DE.save.campaignStarted)setMode('confirm-new');else newCampaign();
 });
 $('btn-continue').addEventListener('click',()=>{prepareAudio();startNight(DE.save.currentShift,DE.save.diff);});
 $('menu').addEventListener('pointerdown',()=>{
  if(!A.ready){prepareAudio();A.amb(true,'night');}
 });
 $('confirm-start').addEventListener('click',newCampaign);
 $('confirm-cancel').addEventListener('click',()=>{setMode('menu');$('btn-start').focus();});
 $('btn-settings').addEventListener('click',()=>{prepareAudio();A.amb(true,'night');settings('menu');});
 $('pause-settings').addEventListener('click',()=>settings('pause'));
 $('settings-back').addEventListener('click',settingsBack);
 $('intro-listen').addEventListener('click',()=>DE.Story.playInterlude());
 $('btn-archive').addEventListener('click',()=>{prepareAudio();setMode('archive');});
 $('archive-back').addEventListener('click',()=>{setMode('menu');$('btn-archive').focus();});
 $('archive-list').addEventListener('click',e=>{const b=e.target.closest('button[data-record]');if(b)selectRecord(+b.dataset.record);});
 $('archive-unlock').addEventListener('submit',e=>{
  e.preventDefault();
  if($('archive-pin').value!=='0612'||!DE.save.shift3Won){$('archive-result').textContent=t('Код не принят');return;}
  Object.assign(DE.save,{archiveCode:true,currentShift:4,campaignComplete:false});
  DE.updateUnlocks();DE.persist();refreshArchive();$('archive-replay').focus();
 });
 $('archive-replay').addEventListener('click',()=>{
  if(!DE.save.shift4Unlocked)return;
  prepareAudio();startNight(4,DE.save.diff,true);
 });
 $('archive-play').addEventListener('click',()=>{
  if(A.tapePlaying()){A.stopTape();return;}
  A.init();A.resume();A.setVolume(DE.save.vol);
  if(A.playTape(DE.Story.records[archiveSelection].sample,false,()=>archivePlayState(false)))archivePlayState(true);
 });
 $('btn-resume').addEventListener('click',resume);
 $('btn-restart').addEventListener('click',()=>{A.resume();startNight(S.night,S.diff,true);});
 $('btn-quit').addEventListener('click',()=>{A.resume();toMenu();});
 $('btn-retry').addEventListener('click',()=>retry());
 $('btn-rewarded').addEventListener('click',()=>retry('rewarded'));
 $('btn-menu').addEventListener('click',()=>toMenu());
 $('btn-menu2').addEventListener('click',()=>toMenu());
 $('btn-next').addEventListener('click',advanceShift);
 $('finale').addEventListener('click',()=>finaleAdvance());
 $('finskip').addEventListener('click',e=>{e.stopPropagation();if(finState){const r=finState.res;finState=null;showWinPanel(r,true);}});
 $('credits').addEventListener('click',skipCredits);
 const volSync=v=>{DE.save.vol=v/100;DE.persist();A.setVolume(DE.save.vol);$('vol').value=v;$('vol2').value=v;$('volval').textContent=v;};
 $('vol').addEventListener('input',e=>volSync(+e.target.value));
 $('vol2').addEventListener('input',e=>volSync(+e.target.value));
 $('hints').addEventListener('change',e=>{DE.save.assistCues=e.target.checked;DE.persist();clearCueText();});
 $('difficulty').addEventListener('change',e=>setDifficulty(+e.target.value));
 $('quality').addEventListener('change',e=>{DE.save.quality=e.target.value;DE.persist();DE.setQuality(e.target.value);});
 const resetHeld=()=>{S.purgeHeld=false;DE.Game.demag(false);DE.input.yawT=0;DE.input.pitchT=0;};
 document.addEventListener('click',e=>{if(e.target.closest?.('button:not(:disabled)'))A.click();},true);
 window.addEventListener('blur',()=>{resetHeld();if(stage())pause();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){resetHeld();if(stage())pause();}});
 window.addEventListener('resize',()=>{if(!contextLost)DE.World.resize();needsRender=true;});
 const glc=$('gl');
 glc.addEventListener('webglcontextlost',e=>{e.preventDefault();contextLost=true;DE._W.contextLost=true;
  resetHeld();$('btn-resume').disabled=true;$('btn-resume').textContent=t('ВОССТАНОВЛЕНИЕ WEBGL…');
  if(stage())pause();});
 glc.addEventListener('webglcontextrestored',()=>{contextLost=false;DE._W.contextLost=false;
  DE.World.resize();DE.World.applyQuality?.(DE.quality);DE._W.postFX?.resize();needsRender=true;
  $('btn-resume').disabled=false;$('btn-resume').textContent=t('ПРОДОЛЖИТЬ');});
 window.addEventListener('error',e=>{if(S.mode==='boot'&&!errShown){errShown=true;window.__bootFail(t('Критическая ошибка: {detail}',{detail:e.message||t('неизвестно')}));}else console.error(e.message);});}
function frame(ts){requestAnimationFrame(frame);if(!last)last=ts;const dt=Math.min(.1,(ts-last)/1000);last=ts;if(dt<=0)return;
 adaptQuality(dt);
 if(!contextLost&&(stage()||S.mode==='scare'||S.mode==='dawn'))DE.clock.frame(dt,DE.Game.tick);
 const m=S.mode;
 if(subtitleUntil>0&&stage()){
  subtitleUntil-=dt;if(subtitleUntil<=0)subtitle('',0);
 }
 if(m==='prologue')$('lesson').textContent=t(S.prologue.step===0&&S.prologue.started?
  'Проверь «Орбиту-2» на стойке [D · F].':DE.Story.lessons[S.prologue.step].label);
 else if(m==='twilight')$('lesson').textContent=t(S.twilightT<3.9?'ПЕРЕДАЧА СМЕНЫ':'ВОЛНА-9 · ЭФИР');
 const signalLost=Boolean(S.scare?.vhs&&m==='scare');
 $('vhs').classList.toggle('hidden',!signalLost);
 if(signalLost)paintVhs(S.scare.t);else vhsFrame=-1;
 document.body.classList.toggle('signal-down',S.blackout&&(m==='play'||m==='scare'));
 const fast=m==='scare'||S.viewerStrike>0;
 const tgt=S.monitor?1:0;
 if(fast)S.monAnim=Math.max(0,S.monAnim-dt/.06);
 else S.monAnim+=(tgt-S.monAnim)*Math.min(1,dt*7);
 if(Math.abs(S.monAnim-tgt)<.01)S.monAnim=tgt;
 const mon=$('monitor'),slide=1-S.monAnim;
 mon.style.transform=DE.safeMode?`translateY(${slide*102}%)`:`perspective(1000px) translateY(${slide*105}%) rotateX(${slide*27}deg)`;
 const interactive=active()&&S.monitor&&S.monAnim>.63;
 mon.classList.toggle('up',interactive);mon.inert=!interactive;
 $('montab').setAttribute('aria-expanded',String(S.monitor));
 const roomActive=!['dead','win','pause','finale','archive','journal','credits','telemetry','post-credits-dark'].includes(m)&&
  !(m==='settings'&&settingsFrom==='pause')&&!contextLost;
 const fullMonitor=S.monAnim>.97&&active();
 if(roomActive){DE.World.update(dt,S,F);if(!fullMonitor)DE.World.render();}
 else if(m==='pause'&&needsRender&&!contextLost&&!cover&&S.monAnim<.97)DE.World.render();
 if(S.monAnim>.04&&roomActive&&(active()||m==='scare'||m==='dawn'))DE.Cams.update(dt,S,F);
 needsRender=false;cover=fullMonitor;
 if(m==='finale')finaleTick(dt);
 if(['credits','telemetry','post-credits-dark'].includes(m))endTick(dt);
 hudAcc+=dt;if(hudAcc>.1){hudAcc=0;if(active()||m==='dawn'||m==='pause')updateHUD();}
 pickAcc+=dt;if(pickAcc>.12){pickAcc=0;
  if((active()||intro())&&!S.monitor&&!S.blackout){const h=DE.World.pick(DE.input.mx,-DE.input.my);const hl=$('hoverlabel');
   const label=h&&h.id!=='monitor'?t(h.label):'';
   hl.textContent=label;hl.style.opacity=label?'1':'0';DE.World.setHover(h?h.mesh:null);$('gl').style.cursor=h?'pointer':'crosshair';}
  else{$('hoverlabel').style.opacity='0';DE.World.setHover(null);}}
}
DE.UI={setMode,toast,hint,showDead,showWin,subtitle,updateInterlude};
DE.boot=async function(){if(DE._booted)return;DE._booted=true;
 try{
 await Platform.init();
 DE.loadSave();
 DE.save.lang??=DE.i18n.fromLocale(Platform.isCrazy?Platform.locale():navigator.language);
 if(Platform.isCrazy&&!DE.save.campaignStarted)$('disclaimer-accept').textContent='ПРИНЯТЬ И НАЧАТЬ ПРОЛОГ';
 DE.i18n.initDOM();DE.i18n.applyDOM();Platform.applySettings();
 DE.setQuality(DE.save.quality||'auto');
 document.documentElement.classList.toggle('safe-mode',DE.safeMode);
 if(DE.safeMode){$('quality').disabled=true;$('quality').title=t('Безопасный режим использует низкое качество');}
 DE.World.init($('gl'));DE.Cams.init();buildMap();bind();
 DE.Audio.vol=DE.save.vol;
 G.reset(1,DE.save.diff);DE.World.primeRoom();
 let accepted=false;
 try{accepted=sessionStorage.getItem(DISCLAIMER_KEY)==='1';}catch{}
 setMode(accepted?'menu':'disclaimer');
 Platform.finishLoading();
 const b=$('boot');if(b)b.classList.add('hidden');
 requestAnimationFrame(frame);
}catch(e){Platform.finishLoading();window.__bootFail(t('Ошибка инициализации: {detail}',{detail:e.message}));throw e;}};
})();
