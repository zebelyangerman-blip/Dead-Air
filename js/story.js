/* Волна-9: контрольные записи и финальный просмотр. */
(function () {
'use strict';
const DE = window.DE;
const tapeOneLead='Гроза ушёл из кадра. Стул пустой. Кто считает в обратном канале? Вырубайте! Нет, не вырубайте! Оно в фидер пошло!';
const tapeOneCount='Один. Два. Три. Четыре. Пять. Шесть. Семь. Восемь. Девять. Десять. Одиннадцать. Двенадцать.';
const tapeSixLead='Ретранслятор номер один, «Маяк-один». Приём подтверждён. Контур разомкнут. Обратный маршрут проложен. Воронов, ответьте. Мы слышим вас на городской частоте.';
const records = [
 {code:'АКТ 09 / 17.11.87',title:'Пауза в эфире',sample:'tape-1',
  text:'03:04. Диктор Валентин Гроза вышел из кадра. Камера продолжала снимать пустой стул. На обратной дорожке кто-то считал до двенадцати.',
  spoken:tapeOneLead+' '+tapeOneCount},
 {code:'АРХИВ / 18.11.87',title:'Катушка № 14',sample:'tape-2',
  text:'Последняя заметка Петра Савельева, монтажёра. После этой записи его видели только на камере архива.',
  spoken:'Говорит Пётр Савельев, архив лент. Я попробовал вырезать из мастер-ленты отметку три ноль четыре. Катушка номер четырнадцать размоталась по всему полу. На плёнке только шорох и чьё-то дыхание у головки. Ножницы я оставил на монтажном столе. На обратной дорожке кто-то сводит наши голоса.'},
 {code:'УЗЕЛ 07 / 19.11.87',title:'Демонтаж шахты',sample:'tape-3',
  text:'Рапорт последней бригады, спускавшейся к рупорам системы оповещения.',
  spoken:'Акт по вентшахте номер семь. Громкоговорители узла ноль семь сбросили в глухой колодец. Теперь по ночам, пока работает передатчик, диффузоры сами воспроизводят обрывки прошлых эфиров. Дежурный техник шахты числится пропавшим.'},
 {code:'КОПИЯ Б / 06:12',title:'Кто подал сигнал',sample:'tape-4',
  text:'Р. Ковач дважды прослушал катушку. Во второй раз слово «Принял» прозвучало в трубке до запуска ленты.',
  spoken:'Копия Б. Шесть двенадцать. Это мой голос, а запись сделана до того, как я пришёл на смену. Пока держим несущую, сигнал заперт в здании. Надо разомкнуть обратную линию. Если лента ответит «Принял», не отвечай.'},
 {code:'ВХОДЯЩЕЕ / 03:00',title:'Звонок без номера',sample:'tape-5',
  text:'Студийную линию сняли со стены в 1987-м. Переходник на пульте принял этот звонок 20 ноября 1996-го.',
  spoken:'Воронов… не выходи в шесть утра. Я вышел, и теперь я на плёнке. Он всё ещё в эфире. Услышишь «Принял» — ничего не отвечай.'},
 {code:'ИСХОДЯЩЕЕ / МАЯК-1',title:'Секретная сводка 06:12',sample:'tape-6',
  text:'ОБНАРУЖЕНА АНОМАЛИЯ 06:12. Автоотчёт исходящей линии Центрального Ретранслятора № 1. Последнее слово произносит А. Воронов.',
  spoken:tapeSixLead+' […] Принял.'}
];
const finale = [
 {time:'06:00',image:'ЭФИРНАЯ ЛИНИЯ',title:'Рассвет',text:'Воронов сверяет показания. В шесть утра городская частота чиста. Станция закрыта.',tone:0},
 {time:'06:12',image:'ОБРАТНАЯ ЛИНИЯ',title:'Копия Б',text:'На настенных часах шесть ровно. На магнитной ленте ты слышишь голос Ковача. У обратной линии есть ещё одна дорожка.',tone:1},
 {time:'06:12',image:'ГОТОВНОСТЬ / ЛЕНТА Б',title:'Последняя отметка',text:'Воронов сверяет отметку на ленте. На втулке от руки выбито 0612. На ночном пульте загорается вход Б.',tone:2}
];
const trueFinale = [
 {time:'06:12',image:'ЛЕНТА Б · 600',title:'Последний виток',text:'Счётчик доходит до 600. На столе всё ещё лежат ключи, оставленные Ковачом днём.',tone:0},
 {time:'06:12',image:'РАЗЪЁМ Б / ОТКЛЮЧЁН',title:'Размыкание',text:'Воронов вытягивает штекер обратной линии. В прозрачном гнезде гаснет красная точка. Лента останавливается.',tone:2},

];
const journal = [
 {id:'reserve',title:'Резервная дорожка',date:'17.11.1986',text:'Обратная линия позволяет проверить, дошла ли несущая до передатчика. Копию Б хранить отдельно от эфирной ленты. Контроль ведётся в наушниках. Студийные динамики отключить.',note:'Почему в пустой студии в три ночи уровень микрофона +4 дБ?'},
 {id:'node',title:'Паспорт здания',date:'06.09.1962',text:'Телестанция «Волна-9». Фундамент над старым подземным кабельным узлом. Коллектор и вентиляционный ствол № 7 связывают аппаратную с законсервированным техническим ярусом.',note:'Ключ от коллектора с 1987 года не выдаётся.'},
 {id:'missing',title:'Катушка № 14',date:'18.11.1987',text:'Савельев пропал при монтаже. Катушка размотана по полу архива. На записи шорох и дыхание прямо у головки. Ножницы остались на монтажном столе.'},
 {id:'kovach',title:'Записка Ковача',date:'19.11.1996',text:'Телефонный разговор принят в 23:42. Ковач обещал приехать завтра. Отдельно попросил проверить реверс бобины.'},
 {id:'purge',title:'Заражение канала',date:'19.11.1996',text:'Подними монитор. Выбери отмеченный канал и удерживай R до завершения очистки. Ложная рябь проходит сама.'},
 {id:'breaker',title:'Сработал автомат',date:'19.11.1996',text:'Заслонка, лампа и тон возвращаются через шесть секунд. Для камер и верхнего света повернись к стойке D и подними рычаг. Выбитый автомат даёт утечку.'},
 {id:'demag',title:'Обратный ход ленты',date:'19.11.1996',text:'Слышен шорох справа, катушка идёт назад. Стойка D. Удерживай СТОП / ДЕМАГ 1,4 с, пока плёнка не уйдёт под пол.'},
 {id:'shaft',title:'Акт по шахте № 7',date:'19.11.1987',text:'Рупоры узла 07 сбросили в глухой колодец шахты. Ночью их диффузоры самовозбуждаются и повторяют части старых передач.'},
 {id:'copy',title:'Пересменка',date:'20.11.1996',text:'Ковач девять лет держал передатчик ночью. Пока горит несущая, сигнал в здании. При выключении до рассвета он уходит в городской фидер.',note:'Студийный телефон отключён. Если позвонит в 03:00, возьми трубку.'}
];
const recordsEN=[
 ['REPORT 09 / 17.11.87','Dead Air','03:04. Announcer Valentin Groza stepped out of frame. The camera kept rolling on an empty chair. On the return track, someone counted to twelve.'],
 ['ARCHIVE / 18.11.87','Reel #14','Film editor Pyotr Savelyev’s last note. After this recording, the only place anyone saw him was on the archive camera.'],
 ['NODE 07 / 19.11.87','Shaft Dismantling','The last crew’s report from the public address horns below the station.'],
 ['COPY B / 06:12','Who Sent the Signal','R. Kovach listened to the reel twice. The second time, “Copy” came through the handset before the tape started.'],
 ['INBOUND / 03:00','Unknown Caller','The studio line was torn off the wall in 1987. The desk adapter took this call on November 20, 1996.'],
 ['OUTBOUND / MAYAK-1','Classified Report 06:12','06:12 ANOMALY DETECTED. Automated outbound log from Central Relay Station #1. The last word is spoken by A. Voronov.']
].map(([code,title,text],i)=>({code,title,text,sample:records[i].sample,spoken:DE.VoiceTextEN?.[records[i].sample]}));
const finaleEN=[
 ['BROADCAST LINE','Dawn','Voronov checks the readings. At six in the morning, the city frequency is clear. The station is closed.'],
 ['RETURN LINE','Copy B','The wall clock reads six sharp. You can hear Kovach’s voice on the tape. The return line has one more track.'],
 ['STANDBY / TAPE B','The Last Mark','Voronov checks the mark on the reel. Someone punched 0612 into the hub by hand. Input B lights up on the night console.']
].map(([image,title,text],i)=>({...finale[i],image,title,text}));
const trueFinaleEN=[
 ['TAPE B · 600','The Last Turn','The counter reaches 600. Kovach’s keys are still on the desk where he left them that afternoon.'],
 ['JACK B / DISCONNECTED','Breaking the Circuit','Voronov pulls the return-line plug. The red point inside the clear jack goes dark. The tape stops.']
].map(([image,title,text],i)=>({...trueFinale[i],image,title,text}));
const journalEN=[
 ['Backup Track','The return line lets you check that the carrier reached the transmitter. Store Copy B separately from the broadcast tape. Monitor on headphones. Switch off the studio speakers.','Why does the mic in an empty studio spike by four decibels at three in the morning?'],
 ['Building Record','Volna-9 Television Station. Built over an old underground cable junction. The service tunnel and ventilation shaft #7 connect the booth to the sealed maintenance level.','No service tunnel keys issued since 1987.'],
 ['Reel #14','Savelyev vanished while editing. The reel unwound across the archive floor. There’s rustling on the tape and breathing right at the head. The scissors are still on the editing table.'],
 ['Kovach’s Note','Call received at 23:42. Kovach promised to come in tomorrow. He specifically asked me to check the reel’s reverse transport.'],
 ['Channel Contamination','Raise the monitor. Select the marked channel and hold R until the purge completes. False interference clears on its own.'],
 ['Breaker Tripped','The shutter, lamp, and tone return after six seconds. For cameras and overhead lights, turn to the rack [D] and reset the lever. A tripped breaker leaks power.'],
 ['Reverse Tape','Rustling at the right. The reel is running backwards. Turn to the rack [D]. Hold STOP / DEGAUSS for 1.4 seconds until the tape retreats under the floor.'],
 ['Shaft #7 Report','The horns from node 07 were dropped into a blind well in the shaft. At night the cones resonate on their own and replay pieces of old broadcasts.'],
 ['Shift Handover','Kovach kept the transmitter on overnight for nine years. The carrier keeps the signal in the building. If you cut it before dawn, it goes out on the city feed.','The studio phone is disconnected. If it rings at 03:00, pick up.']
].map(([title,text,note],i)=>({...journal[i],title,text,note}));
function unlockJournal(id) {
 if(DE.save.journalUnlocked.includes(id))return;
 DE.save.journalUnlocked.push(id);DE.persist();
}
function available(i) {
 const s=DE.save;
 return i<2?s.archiveProgress>=2:i<4?s.archiveProgress>=3:i===4?s.archivePhone:s.secret0612Found||s.shift4Won;
}
function phone() {
 DE.save.archivePhone=true;DE.updateUnlocks();DE.persist();
 DE.Audio.voice();
}
const VOICE={
 "prologue-1": "В аппаратной душно, вытяжка сдохла ещё в девяностом. Держи «Орбиту» включённой, иначе угоришь и стойка поплывёт. Хотя... если покажется, что в коридоре кто-то ходит, глуши её на секунду и слушай.",
 "prologue-2": "Заслонка тяжёлая, жрёт ток, просто так не опускай. В коридоре лампа дохлая, но если подойдёшь к проёму и посветишь — до поворота пробивает. Охрана внизу спит, так что если услышишь шаги... лучше прикройся.",
 "prologue-3": "А, это старая наводка с архивной плёнки, вечно кажется, будто в студии кто-то сидит. Если вылезет такая рябь — сразу переключай канал, не пялься, иначе блок питания просаживает. Старая трубка, сам понимаешь...",
 "prologue-4": "В вентшахте акустический резонанс. Ночью завывает так, будто хор поёт — не пугайся, бей по тону один килогерц, сразу затихнет. Всё, я на последний автобус. До шести утра несущую не ронять."
};
// Cues use clip time, including the telephone and cassette lead-ins.
const interludeCues={
 'intro-2':[
  [.13,'Воронов... ты ещё на месте?'],
  [1.67,'Слава богу.'],
  [2.56,'Я... я видел сводку за прошлую ночь.'],
  [4.49,'Ты слышал его в коридоре, да?'],
  [6.28,'Послушай, я не мог тебе сразу сказать, ты бы просто сбежал.'],
  [9.63,'Станцию списывают послезавтра, осталось две ночи.'],
  [12.53,'Если в камерах пойдёт чужое лицо из помех — не жди, чисти канал, иначе выбьет автомат на правом щитке.'],
  [18.36,'И... посматривай на бобину справа.'],
  [20.26,'Если лента сама пойдёт назад — жми размагничивание.'],
  [23.38,'Савельев когда-то не успел... Я завтра приеду лично, обещаю.']
 ],
 'intro-3':[
  [.51,'Воронов, я не приду.'],
  [2.05,'Я вышел вчера в шесть ровно... а сегодня утром нашёл на столе кассету с моим голосом, записанную в шесть двенадцать.'],
  [8.52,'Прости меня.'],
  [9.61,'В восемьдесят седьмом это я замкнул обратную линию, когда Гроза был в кадре.'],
  [14.09,'С тех пор, пока передатчик держит несущую, они остаются внутри.'],
  [18.19,'Продержись последнюю ночь.'],
  [19.85,'Если в три часа зазвонит студийный телефон — это уже не станция... но возьми трубку.'],
  [24.70,'И запомни: на магнитофоне справа под крышкой есть переключатель «Копия Б».'],
  [28.94,'Не трогай его, если хочешь просто уйти.'],
  [31.40,'А если хочешь понять, куда уходит сигнал...']
 ]
};
function captionsRU(id){
 if(Object.hasOwn(VOICE,id))return {speaker:'Р. КОВАЧ',cues:[[.13,VOICE[id]]]};
 if(Object.hasOwn(interludeCues,id))return {speaker:'Р. КОВАЧ',cues:interludeCues[id]};
 if(id==='call')return {speaker:'Р. КОВАЧ',cues:[[.10,records[4].spoken]]};
 if(id==='silence-whisper')return {speaker:'ОБРАТНАЯ ЛИНИЯ',cues:[[.031,'Принял...']]};
 if(id==='post-credits-whisper')return {speaker:'МАЯК-1',cues:[[.07,'Принял...']]};
 const record=records.find(record=>record.sample===id);
 if(!record)return null;
 if(id==='tape-1')return {speaker:'АРХИВ',cues:[[.13,tapeOneLead],[8.683,tapeOneCount]]};
 if(id==='tape-6')return {speaker:'МАЯК-1',cues:[[.13,tapeSixLead],[11.487,'Принял.']]};
 return {speaker:'АРХИВ',cues:[[.13,record.spoken]]};
}
function captions(id,voiceLang){
 const ru=captionsRU(id);
 if(!ru)return null;
 const en=DE.VoiceCuesEN?.[id];
 const english=DE.save.lang==='en'&&en;
 const times=voiceLang==='en'&&en?en:ru.cues;
 const text=english?en:ru.cues;
 return {speaker:DE.t(ru.speaker),cues:times.map(([at],i)=>[at,text[i]?.[1]||''])};
}
const lessons=[
 {label:'Внутренний телефон [Enter].',need:['phone','rack','fan-off','fan-on']},
 {label:'Проверь заслонку [Q], коридор [A] и лампу [E].',need:['closed','opened','door','lamp']},
 {id:'cameras',label:'Подними монитор [Space] и проверь каналы 1–8.',need:['monitor',...Array.from({length:8},(_,i)=>'cam'+i)]},
 {label:'Опусти монитор [Space] и проверь тон [T].',need:['tone']}
];
function timedVoice(id,onPhone,seconds){
 const duration=DE.Audio.tapeDuration?.(id)||seconds;
 DE.Audio.playTape(id,onPhone);
 return duration+.12;
}
function speak(i){
 const p=DE.S.prologue,id='prologue-'+(i+1);
 p.voice=timedVoice(id,true,Math.max(4,VOICE[id].length/16));
}
function prologue() {
 const s=DE.S;
 s.day=true;s.phoneT=Infinity;s.prologue={step:0,seen:new Set(),voice:0,started:false,t:0};
 DE.Audio.resume();DE.Audio.amb(true,'day');DE.Audio.fan?.(true);
 DE.UI.setMode('prologue');DE.Audio.phone();
}
function trainingAction(id) {
 const s=DE.S,p=s.prologue;
 if(!p||!lessons[p.step].need.includes(id)||id==='tone'&&s.monitor)return;
 p.seen.add(id);
 if(p.step===0&&id==='phone'&&!p.started){p.started=true;speak(0);}
}
function nightStart() {
 const s=DE.S;
 s.day=false;s.pos='center';s.phoneT=0;s.monitor=false;s.monAnim=0;s.lamp=false;s.fanOn=true;s.doorClosed=false;
 DE.Audio.stopRing?.();DE.Audio.stopTape();DE.Audio.tone(false);DE.Audio.setListen?.(false);DE.Audio.rain?.(false);
 DE.Audio.setHeat?.(0);
 s.toneT=0;DE.Audio.amb(true,'night');DE.Audio.fan?.(true);
 DE.UI.setMode('play');
}
function interlude(n){
 const s=DE.S;
 s.pos='center';s.intro={t:0,voice:0,voiceT:0,started:false,hang:false};
 if(n===2){s.phoneT=Infinity;DE.Audio.phone();}
 DE.Audio.amb(true,'night');DE.Audio.fan?.(true);DE.Audio.rain?.(n===2);
 DE.UI.setMode('intro'+n);
}
function playInterlude(){
 const s=DE.S,p=s.intro,n=s.night;
 if(!p||p.started||s.mode!=='intro'+n)return;
 const id='intro-'+n;
 p.started=true;s.phoneT=0;
 if(n===2){DE.Audio.stopRing?.();DE.Audio.phonePickup?.();}
 p.voice=timedVoice(id,n===2,n===2?27.5:35);
 DE.UI.updateInterlude?.();
}
function tickInterlude(dt){
 const s=DE.S,p=s.intro;
 p.t+=dt;
 if(s.night===2&&!p.started&&p.t>=5.8)playInterlude();
 if(!p.started)return;
 p.voiceT+=dt;
 if(DE.Audio.tapePlaying())return;
 if(!p.hang&&p.voiceT>=p.voice-.04){
  p.hang=true;if(s.night===2)DE.Audio.phoneHang?.();
 }
 if(p.voiceT>=p.voice+1.15){
  DE.save[s.night===2?'shift2IntroDone':'shift3IntroDone']=true;
  DE.persist();DE.UI.subtitle('',0);nightStart();
 }
}
function tick(dt) {
 const s=DE.S,p=s.prologue;
 if(s.mode==='intro2'||s.mode==='intro3'){tickInterlude(dt);return;}
 if(s.mode==='twilight'){
  s.twilightT+=dt;
  if(s.twilightT>=4.1&&!s.events.relay){s.events.relay=true;DE.Audio.fluorescent?.();DE.World.flicker();}
  if(s.twilightT>=4.5){DE.save.prologueDone=true;DE.persist();nightStart();}
  return;
 }
 p.t+=dt;
 if(!s.events.dayFootstep&&p.t>=3.6){s.events.dayFootstep=true;DE.Audio.step(-.64,.13);}
 if(s.toneT>0){s.toneT=Math.max(0,s.toneT-dt);if(!s.toneT)DE.Audio.tone(false);}
 if(p.voice>0)p.voice-=dt;
 if(p.voice>0||DE.Audio.tapePlaying()||!lessons[p.step].need.every(id=>p.seen.has(id))||p.step===1&&s.doorClosed)return;
 if(p.step===lessons.length-1){
  DE.Audio.phoneHang?.();s.monitor=false;s.pos='center';s.lamp=false;DE.UI.setMode('twilight');return;
 }
 p.step++;p.seen.clear();speak(p.step);
}
function telemetry(canvas,time){
 const x=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 const glow=x.createRadialGradient(w*.48,h*.46,30,w*.51,h*.46,w*.62);
 glow.addColorStop(0,'#162d21');glow.addColorStop(.55,'#0b1610');glow.addColorStop(1,'#020503');
 x.fillStyle=glow;x.fillRect(0,0,w,h);
 x.strokeStyle='#36523c';x.strokeRect(44.5,45.5,w-89,h-91);
 x.strokeStyle='#4e6d4f39';x.lineWidth=1;x.beginPath();
 for(let px=45;px<w-44;px+=43.5){x.moveTo(px,46);x.lineTo(px,h-46);}
 for(let y=45;y<h-44;y+=37.4){x.moveTo(46,y);x.lineTo(w-46,y);}
 x.stroke();
 x.fillStyle='#03070458';for(let y=46;y<h-46;y+=4)x.fillRect(45,y,w-90,1);
 x.font='15px monospace';x.fillStyle='#759173';x.fillText('V-9 / TX ROUTE TRACE',61,72);x.fillText('06:12:00',w-137,h-64);
 x.strokeStyle='#a8de93';x.shadowColor='#6de68b';x.shadowBlur=7;x.lineWidth=1.4;x.beginPath();
 for(let px=49;px<w-49;px+=2){
  const u=px-49,carrier=time<.55?.85:time<1.5?1.5:.26;
  const gate=Math.max(0,Math.sin(u*.018-time*6))**2;
  const y=h*.64+carrier*(Math.sin(u*.11+time*13)*gate*27+Math.sin(u*.66)*1.7);
  if(px===49)x.moveTo(px,y);else x.lineTo(px,y);
 }
 x.stroke();x.shadowBlur=0;
}
function transfer(canvas,render,time){
 const switched=time>=.63;
 render(1.56,-1);
 const x=canvas.getContext('2d'),cx=399,cy=196,r=101;
 x.fillStyle='#080e0e';x.fillRect(72,83,656,244);
 x.strokeStyle='#8c9785';x.lineWidth=2;
 x.beginPath();x.arc(cx,cy,r,0,Math.PI*2);x.stroke();
 for(let i=0;i<60;i++){
  const a=i*Math.PI/30,edge=r-5,cut=i%5===0?12:5;
  const sn=Math.sin(a),cs=Math.cos(a);
  x.strokeStyle=i%5===0?'#adc1a3':'#4b6259';x.lineWidth=i%5===0?2:1;
  x.beginPath();x.moveTo(cx+sn*edge,cy-cs*edge);x.lineTo(cx+sn*(edge-cut),cy-cs*(edge-cut));x.stroke();
 }
 const angles=[Math.PI+(switched?Math.PI/30:0),switched?Math.PI*.4:0];
 x.strokeStyle=switched?'#d2b483':'#babdad';x.lineCap='round';
 angles.forEach((a,i)=>{
  x.lineWidth=i?3:6;x.beginPath();x.moveTo(cx,cy);
  x.lineTo(cx+Math.sin(a)*(i?74:51),cy-Math.cos(a)*(i?74:51));x.stroke();
 });
 if(time>=.63&&time<.75){
  x.fillStyle='#b7c8b868';
  for(let i=0;i<4;i++)x.fillRect(72,103+44*i+time*26,656,1+i*.65);
 }
}
function deck(canvas,pages=DE.Story.finale) {
 const x=canvas.getContext('2d'), w=canvas.width, h=canvas.height;
 const panel=x.createLinearGradient(0,0,0,h);
 panel.addColorStop(0,'#333c40');panel.addColorStop(.27,'#181f23');panel.addColorStop(1,'#2e3638');
 const glass=x.createRadialGradient(340,196,18,389,212,390);
 glass.addColorStop(0,'#273532');glass.addColorStop(.66,'#111c1b');glass.addColorStop(1,'#070e10');
 const colors=['#b6b4a2','#aaa044','#558e90','#587f68','#885e83','#8f4f48','#4a5d78'];
 function label(text, left, top, size, color='#b8c3b7'){
  x.fillStyle=color;x.font=`${size}px Consolas, monospace`;x.fillText(DE.t(text),left,top);
 }
 return function render(time, page, pageAge=0) {
  const screen=pages[page], opened=Math.max(0,Math.min(1,time/1.52));
  x.fillStyle=panel;x.fillRect(0,0,w,h);
  x.fillStyle='#111719';x.fillRect(37,33,726,355);
  x.strokeStyle='#72817c';x.strokeRect(35.5,31.5,729,358);
  x.fillStyle=glass;x.fillRect(45,40,710,340);
  label('ВОЛНА–9 / КОНТРОЛЬНЫЙ ВХОД',64,73,18);
  label('КАТУШКА 02 / КОПИЯ Б',67,355,16,'#899f95');
  label(screen?screen.time:'06:00',636,73,25,screen?.tone===2?'#b9c6bd':'#e9c097');
  for(const pos of [[19,19],[781,19],[19,431],[781,431]]){
   x.strokeStyle='#657471';x.beginPath();x.arc(...pos,5,0,Math.PI*2);x.moveTo(pos[0]-3,pos[1]);x.lineTo(pos[0]+3,pos[1]);x.stroke();
  }
  if(!screen){
   const height=166*Math.pow(1-opened,2);
   x.globalAlpha=.74+opened*.13;
   colors.forEach((color,i)=>{x.fillStyle=color;x.fillRect(92+i*88,215-height/2,89,Math.max(height,1));});
   x.globalAlpha=1;
   label(time<1.58?'СВЕРКА ПЕРЕДАТЧИКА':'ПЕРЕХОД НА ОБРАТНУЮ ЛИНИЮ',91,318,16,'#cbaa8d');
  } else {
   x.strokeStyle='#9ba79b39';x.lineWidth=1;
   for(let j=0;j<7;j++){x.beginPath();x.moveTo(86,121+j*28);x.lineTo(715,121+j*28);x.stroke();}
   for(let j=0;j<16;j++){x.beginPath();x.moveTo(86+j*42,121);x.lineTo(86+j*42,289);x.stroke();}
   if(!DE.safeMode){x.fillStyle='#00000021';for(let y=115;y<300;y+=5)x.fillRect(86,y,629,1);}
   x.strokeStyle=screen.tone===2?'#9aa99f':'#cfbd8f';x.lineWidth=1.5;x.beginPath();
   for(let px=86;px<=715;px+=3){
    const envelope=Math.max(0,Math.cos(px*.018-time*1.6));
    const signal=screen.tone===2?0:Math.sin(px*.135+time*7)*Math.sin(px*.045-time*2)*envelope*(screen.tone===1?40:23);
    x.lineTo(px,207+signal);
   }
   x.stroke();
   label(screen.image,87,319,17,'#d4c5a7');
   if(screen.tone===1){x.fillStyle='#b26750';x.fillRect(701,307,13,9);}
   if((pages===trueFinale||pages===trueFinaleEN)&&page===1){
    const r=Math.min(1,Math.max(0,(pageAge-.16)/.94)),p=r*r*(3-2*r);
    const metal=x.createLinearGradient(110,111,110,288);
    metal.addColorStop(0,'#697574');metal.addColorStop(.18,'#3e4b4b');metal.addColorStop(.8,'#1b2729');metal.addColorStop(1,'#4b5652');
    x.fillStyle=metal;x.fillRect(104,116,572,169);
    x.strokeStyle='#849089';x.strokeRect(103.5,115.5,573,170);
    for(const [px,py] of [[124,135],[654,135],[124,268],[654,268]]){
     x.fillStyle='#152123';x.beginPath();x.arc(px,py,5,0,Math.PI*2);x.fill();
     x.strokeStyle='#79847d';x.beginPath();x.moveTo(px-3,py+2);x.lineTo(px+3,py-2);x.stroke();
    }
    label('ВХОД Б',170,147,17,'#ded4b5');
    const py=208,tip=266+197*p;
    x.beginPath();x.ellipse(244,py,33,51,0,0,Math.PI*2);x.fillStyle='#a0926b';x.fill();
    x.beginPath();x.ellipse(245,py,24,41,0,0,Math.PI*2);x.fillStyle='#0d1819';x.fill();
    x.strokeStyle='#6e7c70';x.stroke();
    x.fillStyle=p>.12?'#532d22':'#ef7145';x.beginPath();x.arc(179,203,5,0,Math.PI*2);x.fill();
    x.beginPath();x.moveTo(tip+114,py);x.bezierCurveTo(tip+168,py+3,632,234,698,281);
    x.lineWidth=16;x.strokeStyle='#0e1515';x.stroke();
    x.beginPath();x.moveTo(tip+114,py-4);x.bezierCurveTo(tip+168,py-1,632,230,698,277);
    x.lineWidth=3;x.strokeStyle='#4c5450';x.stroke();
    x.fillStyle='#a1a197';x.fillRect(tip-17,py-12,37,24);
    x.fillStyle='#070d0e';x.fillRect(tip-14,py-5,22,8);
    const sheath=x.createLinearGradient(0,py-23,0,py+23);
    sheath.addColorStop(0,'#56605a');sheath.addColorStop(.26,'#272e2b');sheath.addColorStop(1,'#0c1112');
    x.fillStyle=sheath;x.fillRect(tip+8,py-22,119,44);
    for(let i=0;i<10;i++){x.fillStyle=i%2?'#768077':'#1c2323';x.fillRect(tip+14+i*10,py-21,2,42);}
    if(r>0&&r<1){
     x.globalAlpha=Math.min(1,(1-r)*3);
     x.fillStyle='#93836c';x.beginPath();x.ellipse(tip+51,py-27,38,11,-.21,0,Math.PI*2);x.fill();
     x.fillStyle='#857661';x.beginPath();x.ellipse(tip+56,py+26,34,11,.24,0,Math.PI*2);x.fill();
     x.globalAlpha=1;
    }
   }
  }
  for(let row=0;row<2;row++){
   label(row?'Б':'А',43,409+17*row,13,'#a4b0a3');
   for(let i=0;i<35;i++){
    const useful=page<2 && i<(row===1?15+Math.sin(time*3.8)*8:20+Math.sin(time*5)*5);
    x.fillStyle=useful?(i>21?'#b68558':'#90b599'):'#111b1d';
    x.fillRect(62+i*10,400+17*row,7,9);
   }
  }
  label(page===2?'МАГНИТНАЯ ЛЕНТА ОСТАНОВЛЕНА':'ВОСПРОИЗВЕДЕНИЕ',451,421,14,'#afbdad');
 };
}

DE.Story={
 get records(){return DE.save.lang==='en'?recordsEN:records;},
 get finale(){return DE.save.lang==='en'?finaleEN:finale;},
 get trueFinale(){return DE.save.lang==='en'?trueFinaleEN:trueFinale;},
 get journal(){return DE.save.lang==='en'?journalEN:journal;},
 lessons,available,phone,captions,deck,unlockJournal,prologue,action:trainingAction,tick,nightStart,interlude,playInterlude,telemetry,transfer
};
})();
