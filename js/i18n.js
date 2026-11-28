/* Shared English copy. Russian literals remain the original script and labels. */
(function(){
'use strict';
const DE=window.DE;
const EN={
 'МЁРТВЫЙ ЭФИР · Чёрный канал · 1.3':'DEAD AIR · BLACK CHANNEL · 1.3',
 'МЁРТВЫЙ':'DEAD','МЁРТВЫЙ ЭФИР':'DEAD AIR','ЧЁРНЫЙ КАНАЛ':'BLACK CHANNEL','ЧЁРНЫЙ КАНАЛ ·':'BLACK CHANNEL ·',
 'ЭФИР':'ON AIR','СМЕНА 1 · ВОЛНА-9':'SHIFT 1 · VOLNA-9','НЕТ СИГНАЛА':'NO SIGNAL',
 'ПИТАНИЕ 100%':'POWER 100%','СИГНАЛ':'SIGNAL','ВТОРЖЕНИЕ':'INTRUSION',
 'МОНИТОР НАБЛЮДЕНИЯ':'CCTV MONITOR','Позиции в аппаратной':'Control room positions',
 'Дверь':'Door','Пульт':'Console','Стойка':'Rack','Стекло':'Window',
 'ДВЕРЬ':'DOOR','ПУЛЬТ':'CONSOLE','СТОЙКА':'RACK','СТЕКЛО':'WINDOW',
 'ТРУБКА':'HANDSET','ЖУРНАЛ':'JOURNAL','ОРБИТА-2 · ВКЛ':'ORBITA-2 · ON',
 'АВТОМАТ':'BREAKER','СТОП / ДЕМАГ':'STOP / DEGAUSS','ОЧИСТКА КАНАЛА':'PURGE CHANNEL','удерживать':'hold','В АППАРАТНУЮ':'BACK TO BOOTH',
 'План этажа Волны-9 и камеры наблюдения':'Volna-9 floor plan and security cameras',
 '[ ВЫ · АПП. №2 ]':'[ YOU · BOOTH #2 ]','ВОЛНА–9 / ЭТАЖ 01':'VOLNA–9 / FLOOR 01',
 'КАН.1 — СТУДИЯ А':'CAM 1 — STUDIO A',
 'ВНИМАНИЕ':'WARNING',
 'Для полного погружения и точного определения направления звуков рекомендуется играть в наушниках. В игре присутствуют резкие звуки и вспышки света (безопасный режим без вспышек:':'Headphones are recommended for immersion and directional sound. This game has sudden loud sounds and flashing lights (flash-free mode:',
 'ПРИНЯТЬ И ПРОДОЛЖИТЬ':'ACCEPT AND CONTINUE','ПРИНЯТЬ И НАЧАТЬ ПРОЛОГ':'ACCEPT AND START PROLOGUE',
 'Язык':'Language','Озвучка':'Voice Audio','По языку интерфейса':'Match interface (Auto)','Оригинал (RU) + субтитры':'Russian original + subtitles',
 'НОВАЯ ИГРА':'NEW GAME','ПРОДОЛЖИТЬ':'CONTINUE','Служебные разделы':'Station resources',
 'АРХИВ':'ARCHIVE','НАСТРОЙКИ':'SETTINGS','Начать смену заново?':'Start a new game?',
 'Текущий прогресс будет сброшен. Открытые записи Архива сохранятся.':'Your current run will reset. Unlocked archive recordings will be kept.',
 'НАЧАТЬ ЗАНОВО':'START OVER','ОТМЕНА':'CANCEL','Настройки':'Settings','Громкость':'Volume','ГРОМКОСТЬ':'VOLUME',
 'Графика':'Graphics','Авто':'Auto','Низкое':'Low','Среднее':'Medium','Высокое':'High',
 'Режим смены':'Shift settings','Сложность':'Difficulty','Стандарт · Оператор':'Standard · Operator','Стажёр':'Trainee','Гл. инженер':'Chief Engineer',
 'Визуальные сигналы (для игры без звука)':'Visual cues (for playing without sound)','НАЗАД':'BACK',
 'ВОЛНА–9 · АППАРАТНАЯ №2':'VOLNA–9 · CONTROL BOOTH #2','Контрольные записи':'Station Recordings','В МЕНЮ':'MAIN MENU',
 'Записи станции':'Station recording list','ПРОСЛУШАТЬ':'PLAY RECORDING','ОСТАНОВИТЬ':'STOP',
 'КОД ВХОДА Б':'INPUT B CODE','ПРОВЕРИТЬ':'VERIFY','Служебный выход Б':'Service output B',
 'Воспроизвести Копию Б на отметке 06:12':'Play Copy B at 06:12',
 'Записи открываются после смен. Звонок сохраняется, если снять трубку.':'Recordings unlock after shifts. Answer the call to add it to the archive.',
 'Вечерняя запись':'Evening recording','Предыдущая страница':'Previous page','Следующая страница':'Next page','ЗАКРЫТЬ ЖУРНАЛ':'CLOSE JOURNAL',
 'ПАУЗА · ЭФИР УДЕРЖИВАЕТСЯ':'PAUSED · STILL ON AIR','НАЧАТЬ СМЕНУ ЗАНОВО':'RESTART SHIFT','ВЫЙТИ В МЕНЮ':'QUIT TO MENU',
 'СИГНАЛ ПОТЕРЯН':'SIGNAL LOST','ПОВТОРИТЬ СМЕНУ':'RETRY SHIFT',
 '+10% РЕЗЕРВ ПИТАНИЯ НА ПОВТОР (РЕКЛАМА)':'RETRY WITH +10% RESERVE POWER (AD)',
 '06:00 — ЭФИР УДЕРЖАН':'06:00 — SIGNAL HELD','СЛЕДУЮЩАЯ СМЕНА →':'NEXT SHIFT →','СТАНЦИЯ ЗАКРЫТА':'STATION CLOSED',
 'НАЖМИ ПРОБЕЛ / КЛИК — ДАЛЬШЕ':'PRESS SPACE OR CLICK TO CONTINUE','ПРОПУСТИТЬ ФИНАЛ':'SKIP ENDING',
 'Титры':'Credits','«Волна-9» · аппаратная № 2':'Volna-9 · Control Booth #2','Эфир завершён':'Broadcast ended','ПРОПУСТИТЬ ТИТРЫ':'SKIP CREDITS',
 'Исходящая телеметрия':'Outbound telemetry','ВОЛНА-9 · ОБРАТНЫЙ КОНТУР РАЗОМКНУТ':'VOLNA-9 · RETURN CIRCUIT OPEN',
 'ПЕРЕАДРЕСАЦИЯ НЕСУЩЕЙ...':'REROUTING CARRIER...',
 'РЕТРАНСЛЯТОР № 1 («МАЯК-1») — ПРИЁМ ПОДТВЕРЖДЁН':'RELAY STATION #1 ("MAYAK-1") — SIGNAL RECEIVED',
 'ВОЛНА-9 · ЗАПУСК ОБОРУДОВАНИЯ':'VOLNA-9 · POWERING UP','АВАРИЯ ОБОРУДОВАНИЯ':'EQUIPMENT FAILURE',
 'ПЕРЕЗАПУСТИТЬ':'RESTART','Для игры нужен JavaScript.':'JavaScript is required to play.',
 'Не удалось загрузить {file}. Распакуйте архив целиком.':'Could not load {file}. Extract the entire archive.',
 'Ошибка запуска: {detail}':'Launch error: {detail}','Ошибка инициализации: {detail}':'Initialization error: {detail}',
 'Критическая ошибка: {detail}':'Critical error: {detail}','неизвестно':'unknown error',
 'ВОССТАНОВЛЕНИЕ WEBGL…':'RESTORING WEBGL…','Безопасный режим использует низкое качество':'Safe mode uses low quality',
 'Р. КОВАЧ':'R. KOVACH','МАЯК-1':'MAYAK-1','ОБРАТНАЯ ЛИНИЯ':'RETURN LINE',
 'Последний кадр передачи. Под треснувшим стеклом кинескопа вспыхнула пара белых точек.':'The broadcast’s last frame. Two pinpoints of white flared behind the cracked CRT glass.',
 'Хор спустился из вентиляции. Десятки рупоров пели твоё имя. Теперь ты поёшь с ними — вентшахта №7 звучит богаче.':'The Choir came down through the vent. Dozens of horns sang your name. Now you sing with them. Shaft #7 has one more voice.',
 'Питание иссякло, и передатчик замолк. В темноте Диктор пропел позывной станции — и подписал тебя своим голосом.':'The power ran dry. In the dark, The Announcer sang the station call sign and signed off in your name.',
 'Монтажёр протянул плёнку через пульт. Последний кадр уже склеен.':'The Editor ran the tape through the console. The last frame is already spliced.',
 'ОБНАРУЖЕНА АНОМАЛИЯ 06:12. Исходящая сводка «Маяк-1» теперь доступна в архиве.':'06:12 ANOMALY DETECTED. The Mayak-1 outbound report is now in the archive.',
 'Дежурный оставил ключ от ящика с актами. В архиве появился фрагмент эфира от 17 ноября 1987 года.':'The previous operator left the key to the reports drawer. A fragment of the November 17, 1987 broadcast is now in the archive.',
 'На верхней полке — кассета «Копия Б». На этикетке рука Ковача вывела «06:12». Запись доступна в архиве.':'Copy B is on the top shelf. Kovach wrote “06:12” on the label. The tape is now in the archive.',
 'Контрольная запись осталась в архиве.':'The control recording is still in the archive.',
 'ПРОДЕРЖАЛСЯ: {time} · ПИТАНИЕ: {power}%':'SURVIVED UNTIL {time} · POWER {power}%',
 'ОТРАЖЕНО АТАК: {repels} · ОЧИЩЕНО КАНАЛОВ: {purges} · ТОНОВ: {tones} · СКАЧКОВ: {surges}':'ATTACKS REPELLED {repels} · CHANNELS PURGED {purges} · TONES {tones} · SURGES {surges}',
 'РАНГ {rank}':'RANK {rank}','Запись закрыта':'Recording locked','КАРТОТЕКА / ОПЕЧАТАНО':'FILES / SEALED',
 'Записи заперты':'Recordings sealed','Заверши первую смену, чтобы открыть две плёнки.':'Finish the first shift to unlock two tapes.',
 'Код не принят':'Code rejected','ВНУТРЕННИЙ ТЕЛЕФОН':'INTERNAL LINE','КАССЕТА · ДЛЯ ВОРОНОВА':'CASSETTE · FOR VORONOV',
 '17.11.1996 · ПРИЁМ СМЕНЫ':'17 NOV 1996 · HANDOVER','КОПИЯ Б · ЛЕНТА {frame} / 600':'COPY B · TAPE {frame} / 600',
 'СМЕНА {night} · ВОЛНА-9 · {diff}':'SHIFT {night} · VOLNA-9 · {diff}',
 'СТАЖЁР':'TRAINEE','ОПЕРАТОР':'OPERATOR','ГЛ. ИНЖЕНЕР':'CHIEF ENGINEER',
 'ПИТАНИЕ {power}%':'POWER {power}%','ЗАСЛОНКА·ЗАКР':'SHUTTER·CLOSED','ЗАСЛОНКА·ОТКР':'SHUTTER·OPEN',
 'ЛАМПА·ВКЛ':'LAMP·ON','ЛАМПА·ВЫКЛ':'LAMP·OFF','ТОН·Активен':'TONE·ACTIVE','ТОН·{time}с':'TONE·{time}s','ТОН·ГОТОВ':'TONE·READY',
 'У ЗАСЛОНКИ · Q':'AT THE SHUTTER · Q','СТУК В КОРИДОРЕ':'KNOCKING IN THE HALL','ХОР СПУСКАЕТСЯ · T':'THE CHOIR IS DESCENDING · T',
 'ПЕНИЕ В ВЕНТИЛЯЦИИ':'SINGING IN THE VENT','ВТОРЖЕНИЕ · КАНАЛ {ch}':'INTRUSION · CHANNEL {ch}',
 'ШЕЛЕСТ ПЛЁНКИ · СТОЙКА [D]':'TAPE RUSTLE · RACK [D]','ЗАЩИТА ВЕРНЁТСЯ ЧЕРЕЗ {time} С':'DEFENSES RESTORE IN {time} S',
 'АВТОМАТ ВЫБИТ · СТОЙКА [D]':'BREAKER TRIPPED · RACK [D]','СТОЙКА {temp}%':'RACK {temp}%','ОРБИТА-2 · ВЫКЛ':'ORBITA-2 · OFF',
 'СТУДИЯ':'STUDIO','КОРИДОР':'CORRIDOR','ВЕСТИБЮЛЬ':'LOBBY','ЛЕСТНИЦА':'STAIRS','СКЛАД':'STORAGE','ВЕНТШАХТА':'VENT','ПОРОГ':'BOOTH',
 'СТУДИЯ А':'STUDIO A','КОРИДОР СЕВЕР':'NORTH CORRIDOR','АРХИВ ЛЕНТ':'TAPE ARCHIVE','СКЛАД ДЕКОРАЦИЙ':'PROP STORAGE','У АППАРАТНОЙ':'BOOTH LANDING',
 'КАН.{ch} — {name}':'CAM {ch} — {name}',
 'Звук выключен':'Sound muted','Звук включён':'Sound on',
 '«Кулер гремит, но не ломай. Без него слышно, как они дышат за дверью».':'“The fan rattles. Leave it alone. Turn it off and you can hear them breathing behind the door.”',
 'Проверь «Орбиту-2» на стойке [D · F].':'Check the Orbita-2 at the rack [D · F].',
 'ПЕРЕДАЧА СМЕНЫ':'SHIFT HANDOVER','ВОЛНА-9 · ЭФИР':'VOLNA-9 · ON AIR',
 'Внутренний телефон [Enter].':'Answer the internal phone [Enter].',
 'Проверь заслонку [Q], коридор [A] и лампу [E].':'Check the shutter [Q], corridor [A], and lamp [E].',
 'Подними монитор [Space] и проверь каналы 1–8.':'Raise the monitor [Space] and check cameras 1–8.',
 'Опусти монитор [Space] и проверь тон [T].':'Lower the monitor [Space] and test the tone [T].',
 'МОНИТОР НАБЛЮДЕНИЯ [SPACE]':'CCTV MONITOR [SPACE]','ЗАПИСКА КОВАЧА':'KOVACH’S NOTE','МАГНИТОФОН':'TAPE DECK',
 'ПЛОМБА · КОНТУР Б':'SEAL · CIRCUIT B','КОПИЯ Б':'COPY B','СТОП / ДЕМАГ · УДЕРЖИВАТЬ':'STOP / DEGAUSS · HOLD',
 'ОРБИТА-2 · ПИТАНИЕ [F]':'ORBITA-2 · POWER [F]','АВТОМАТ · ВЕРНУТЬ РЫЧАГ [B]':'BREAKER · RESET LEVER [B]',
 'ЖУРНАЛ ДЕЖУРНОГО [J]':'DUTY JOURNAL [J]','ДЛЯ ВОРОНОВА':'FOR VORONOV','ЗАСЛОНКА [Q]':'SHUTTER [Q]',
 'ТЕЛЕФОН':'TELEPHONE','ЛАМПА [E]':'LAMP [E]','ОКНО В СТУДИЮ А [W]':'STUDIO A WINDOW [W]',
 'ПРИСЛУШАТЬСЯ У ЗАСЛОНКИ [A]':'LISTEN BY THE SHUTTER [A]','ТОН-ГЕНЕРАТОР 1 кГц [T]':'1 kHz TONE GENERATOR [T]',
 'ПАМЯТКА ИНЖЕНЕРА':'ENGINEER’S MEMO',
 'Заслонка выдержала. Шаги удаляются.':'The shutter held. Footsteps receding.',
 'Он в коридоре у аппаратной. Проверь дверь лампой [E] или закрой заслонку [Q].':'He’s in the corridor. Check the door with the lamp [E] or close the shutter [Q].',
 'Он злится под твоим взглядом. Отвернись!':'Watching him makes him angry. Look away!',
 'Помеха ударила по питанию.':'Interference hit the power supply.',
 'ОН У ДВЕРИ. Закрой заслонку [Q]!':'HE’S AT THE DOOR. Close the shutter [Q]!',
 'В вентиляции шёпот. Пока тихо — но слушай.':'Whispers in the vent. Stay quiet and listen.',
 'ХОР поёт в вентиляции. Готовь тон-генератор [T].':'THE CHOIR is singing in the vent. Get the tone ready [T].',
 'ОН СПУСКАЕТСЯ. Включи тон 1 кГц [T]!':'IT’S COMING DOWN. Start the 1 kHz tone [T]!',
 'ЗРИТЕЛЬ проступает в канале. Открой его [1–8] и удерживай ОЧИСТКУ [R].':'THE VIEWER is breaking through. Select its channel [1–8] and hold PURGE [R].',
 'Автомат справа [D]. Верни рычаг, чтобы зажечь свет и включить монитор.':'Breaker at the rack [D]. Reset it to restore lights and the monitor.',
 'СКАЧОК. Защита восстановится через 6 с. Автомат справа.':'SURGE. Defenses will return in 6 seconds. Breaker at the rack.',
 'Канал чист. Лишний расход энергии.':'The channel was clear. Power wasted.',
 'Катушка остановилась. Лента ушла под пол.':'The reel stopped. Tape slid back under the floor.',
 'Плёнка под стойкой. Справа [D] удерживай СТОП / ДЕМАГ.':'Tape under the rack. Look right [D] and hold STOP / DEGAUSS.',
 'Телефон на столе звонит…':'The telephone is ringing…','ПЕРЕГРЕВ. Включи «Орбиту-2» на стойке.':'OVERHEAT. Switch on the Orbita-2 at the rack.',
 'Энергия на исходе. Отключай лишнее.':'Power is low. Switch off anything you don’t need.',
 'Заслонка, лампа и тон снова доступны.':'Shutter, lamp, and tone are back online.',
 'Шаги отступили от света.':'The footsteps retreated from the light.','Хор отступил от тона.':'The Choir retreated from the tone.',
 'Каналы 1–8. Смотри на него — он замрёт. Но не дольше 6 секунд.':'Cameras 1–8. Watching him makes him hold still. Keep each look under six seconds.',
 'Автомат включён. Камеры и верхний свет восстановлены.':'Breaker reset. Cameras and overhead lights restored.',
 '«…он всё ещё в эфире… не гаси передатчик… слышишь?…»':'“…he’s still on air… keep the transmitter on… can you hear me?…”',
 'В трубке — только ровный носитель сигнала.':'Nothing but a steady carrier in the handset.',
 'Питание иссякло. Передатчик замолкает…':'Power depleted. The transmitter is going quiet…',
 'ВОЛНА–9 / КОНТРОЛЬНЫЙ ВХОД':'VOLNA–9 / MONITOR INPUT','КАТУШКА 02 / КОПИЯ Б':'REEL 02 / COPY B',
 'СВЕРКА ПЕРЕДАТЧИКА':'TRANSMITTER CHECK','ПЕРЕХОД НА ОБРАТНУЮ ЛИНИЮ':'SWITCHING TO RETURN LINE',
 'ВХОД Б':'INPUT B','А':'A','Б':'B','МАГНИТНАЯ ЛЕНТА ОСТАНОВЛЕНА':'TAPE STOPPED','ВОСПРОИЗВЕДЕНИЕ':'PLAYBACK'
};
function t(key,vars){
 if(typeof key!=='string')return key;
 const value=DE.save.lang==='en'?(EN[key]??key):key;
 return vars?value.replace(/\{(\w+)\}/g,(m,k)=>vars[k]??m):value;
}
function toast(text){
 if(DE.save.lang!=='en')return text;
 return t(text.replace(/^Вторжение сигнала: канал (\d+)$/,'Signal intrusion: channel $1')
  .replace(/^Канал (\d+) очищен\.$/,'Channel $1 purged.')
  .replace(/ — эфир держится$/,' — still on air'));
}
const staticText=[],staticAttrs=[];
function initDOM(){
 const walker=document.createTreeWalker(document.documentElement,NodeFilter.SHOW_TEXT);
 for(let node; (node=walker.nextNode());){
  if(node.parentElement.closest('script,style'))continue;
  const key=node.data.trim(), lead=node.data.match(/^\s*/)[0], trail=node.data.match(/\s*$/)[0];
  if(Object.hasOwn(EN,key))staticText.push([node,key,lead,trail]);
 }
 for(const node of document.querySelectorAll('[aria-label],[title]')){
  for(const attr of ['title','aria-label']){
   const key=node.getAttribute(attr);
   if(Object.hasOwn(EN,key))staticAttrs.push([node,attr,key]);
  }
 }
}
function applyDOM(){
 document.documentElement.lang=DE.save.lang;
 for(const [node,key,lead,trail] of staticText){
  const value=DE.save.lang==='en'&&node.parentElement?.matches('#title > span')?'AIR':t(key);
  node.data=lead+value+trail;
 }
 for(const [node,attr,key] of staticAttrs)node.setAttribute(attr,t(key));
 for(const button of document.querySelectorAll('[data-lang]'))button.setAttribute('aria-pressed',String(button.dataset.lang===DE.save.lang));
}
function fromLocale(locale){return /^(ru|be|uk|kk)(?:[-_]|$)/i.test(locale||'')?'ru':'en';}
function set(lang){
 if((lang!=='ru'&&lang!=='en')||DE.save.lang===lang)return;
 DE.save.lang=lang;DE.persist();applyDOM();DE.bus.emit('language',lang);
}
DE.t=t;
DE.i18n={t,toast,initDOM,applyDOM,fromLocale,set,voiceLocale:()=>DE.save.voiceLang==='ru'?'ru':DE.save.lang};
})();
