# Звук «Мёртвый эфир» 1.0

`js/audio-bank.js` содержит дорожки Ogg Vorbis 44 100 Гц в `data:` URI. Микшер декодирует их в Web Audio и работает при запуске через `file://`. Дневной и ночной фон и тема меню сведены в стерео. Остальные дорожки моно, чтобы панорама динамически задавалась игрой. SHA-256 в таблицах считается по байтам отдельного файла Ogg после декодирования Base64.

Записи Kenney из каталога Patch получены как оригинальные файлы `src`, чьи SHA-256 сверены с каталогом. Материал Freesound получен как общедоступные превью HQ с проверкой лицензии CC0 на страницах записей. `cam-open` и `cam-close` используют MP3-превью, которое перекодировано в Ogg Vorbis после монтажа. Телефон FeTAp 611-2 заменяет запись ТА-68. Все три телефонных клипа происходят из одной серии DrNI. [Каталог Patch](https://patch.gg/create/toolbox/assets) · [Условия CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)

Сюжетные реплики на оригинальном русском тексте игры синтезированы локально, голос Piper `ru_RU-denis-medium` версии `v1.0.0`. Родная частота 22 050 Гц, при подготовке банк приведён к 44 100 Гц. Банк включает шесть архивных записей, четыре актуальные реплики Пролога, две интерлюдии, телефонную запись в 03:00, голос Тишины и шёпот после титров. Подача Воронова в конце шестой записи выделена паузой, тембром и отсутствием рупорной обработки основной реплики. Движок синтеза и модель в игре не распространяются. [Карточка модели Denis и лицензия обучающих данных CC0](https://huggingface.co/rhasspy/piper-voices/blob/v1.0.0/ru/ru_RU/denis/medium/MODEL_CARD) · [Репозиторий голосов MIT](https://huggingface.co/rhasspy/piper-voices/tree/v1.0.0)

Переходы, микширование и сжатие подготовлены локальным FFmpeg 9.0.2 из портативного пакета imageio-ffmpeg 0.8.1. В синтезированных эффектах и позывном использован оригинальный звуковой материал проекта. Все привлечённые записи имеют лицензию CC0 1.0. [Портативный FFmpeg](https://pypi.org/project/imageio-ffmpeg/0.8.1/)

## Дорожки и контрольные суммы

| Слот | ID | Секунды | Монтаж и исходники | SHA-256 Ogg |
| --- | --- | ---: | --- | --- |
| 1 | `amb-day` | 10 | Стерео, EQ, десятисекундная петля помещения с тихими часами. `day`, `clock` | `919c826cfa501e93395977fa200774d72f7ef7a605e0f91a2aa8164179369a2f` |
| 2 | `amb-night` | 11 | Стерео, гул балласта, два дальних щелчка, перекрёстный стык. `night`, `fluor` | `104d1666153255eba8df3a72cde5c37c41bcd0c986de8f471bfd086c7b591862` |
| 3 | `fan-orbita` | 6.0 | Стабильный ход крыльчатки, EQ, перекрёстный стык. `fan` Ослаблен гул ниже 110 Гц. | `f8b72fc84ff6f8977b7cd07a805632ffb07fb287bcf0ff567355f4e9e54d870e` |
| 4 | `fan-switch` | 0.53 | Чёткий контакт и раскрутка крыльчатки. `patch-switch_001.ogg`, `fan` | `c781703cd716d53fe8c4c170f14a76f0faaec10f1df387e8e2ae6c478a10bffe` |
| 5 | `fluorescent-start` | 0.53 | Стартер и два коротких импульса балласта. `fluor`, `night` | `b6e1408ad9e856a7478814252587dc59baaf623a8e21908187aed803ea645cc6` |
| 6 | `lamp-corridor` | 0.28 | Реле, короткое послезвучие балласта. `old/metalLatch.ogg`, `night` | `b421dad7ccc643d708a9ed7a665402cca139bf2653f140912f27a753b405291f` |
| 7 | `shutter-run` | 0.9 | Слой редуктора, скрежет стали, низкий тон двигателя. `old/mechanical1.wav`, `old/squeakyclick2.wav` | `5416564b641d34e7d7ad0a51bb4934671fc97ee7b5f6f4e653e99fee9c782242` |
| 8 | `shutter-slam` | 0.76 | Удар с саб-слоем и короткими отражениями коридора. `old/clank1.wav` | `8ea54bb997ddb52b7fb7e3f01a2156f1b0cc0990b264cc1df2ee6db9aa5c01d6` |
| 9 | `cam-open` | 0.42 | Фрагмент включения и тихая строчная частота. `crt` | `70b34fbeb52617a0794b9303f7e49f32d56efb999e9677bbbfafdcc063d5a52b` |
| 9 | `cam-close` | 0.36 | Фрагмент выключения с падением высоты. `crt` | `43693d5884e3ec4cf182a902169e68b2a1444de065700d8e4a4bddaf00119051` |
| 10 | `cam-switch` | 0.15 | Щелчок и 60 мс помехи. `patch-switch_001.ogg`, `patch-glitch_001.ogg` | `c1431b2bb46da9eab75b1b9ec42d5188434813db154013ccfe7c43d63e97f8dc` |
| 11 | `step-far-1` | 0.66 | Дальний шаг, отражение, низкочастотный фильтр. `old/footstep_concrete_000.ogg`, `old/squeakyclick2.wav` Добавлены поздние отражения. | `e9a66643fa3efd115c954a96c977c785caaa371858670842767891b761a1c4cf` |
| 11 | `step-far-2` | 0.66 | Дальний шаг, отражение, низкочастотный фильтр. `patch-footstep_concrete_001.ogg`, `old/squeakyclick2.wav` Добавлены поздние отражения. | `b5eb269d786eb0ade3fc5eee313e7f7347c49e4dcbc057ebb87feed761a26cee` |
| 11 | `step-far-3` | 0.66 | Дальний шаг, отражение, низкочастотный фильтр. `patch-footstep_concrete_002.ogg`, `old/squeakyclick2.wav` Добавлены поздние отражения. | `7b7c6fc38cc75663b335c09abdfa03c01e1caccfe8a5d1e3e60fe6996afa2317` |
| 11 | `step-near-1` | 0.3471 | Ближний шаг, излом кожи, упругий низ. `old/footstep_concrete_000.ogg`, `old/squeakyclick2.wav` Поднят мидбас 90–250 Гц. | `99e35779502d877d648bd017d607413ff43e9bd272f31ad96641cb1deed3252d` |
| 11 | `step-near-2` | 0.3471 | Ближний шаг, излом кожи, упругий низ. `patch-footstep_concrete_001.ogg`, `old/squeakyclick2.wav` Поднят мидбас 90–250 Гц. | `a9690ab641de1e0cbfb0991a85d4baa0ce22111c9b89f1057cec422d05bcd60c` |
| 11 | `step-near-3` | 0.3471 | Ближний шаг, излом кожи, упругий низ. `patch-footstep_concrete_002.ogg`, `old/squeakyclick2.wav` Поднят мидбас 90–250 Гц. | `51d7ce0c42cbe19fc1917feec5c3fb35648a74317335d4b062e1d7572019f136` |
| 12 | `door-knock` | 0.55 | Двойной удар через стальную дверь. `knock` | `66566a4eb03f404d0bdeb93aff5c99509ac427e060a0f5d09e7e4e6392ba9cff` |
| 13 | `ann-breath` | 3.3 | Хриплое дыхание, 50 Гц кинескопа, перекрёстный стык. `breath` | `6e8bf9739bbe15ba730e8161c2a7c680766cf5bf54d742e59548ade6592cb4a9` |
| 14 | `choir-whisper` | 2.65 | Два сдвинутых радио-шёпота, задержка, полосовой фильтр. `whisper` | `906ae465ad61fd2d97a1447f23445905e4f677999b92d40b41c818c4915559a3` |
| 15 | `choir-drone` | 6.15 | Реальные вокальные слои, рупорный EQ, перегруз и перекрёстный стык. `drone` | `0b75de42392c3f51a94732770121f24aced77f38bcd50c4a08228f9c461a2d98` |
| 16 | `vent-scrape` | 0.74 | Скрежет в коробе, короткий металлический дребезг. `old/squeakyclick2.wav`, `old/rattle1.wav` | `0221f2c371271f5ab4de755a22edf53173aa14553c0ab967cba2575fff23c24b` |
| 17 | `tone-1khz` | 1 | Синтез 1 кГц и слабые гармоники, целое число периодов. Синтез проекта | `a37961b5e8176deab53edbea8a406e00ab6651154cf3030ada0a742630aca0b9` |
| 17 | `tape-motor` | 0.75 | Пуск мотора катушек, обрезка. `tape` | `17d3f12a431d4dfe69c1fe0fb2ce89f32210be7244f98b10b1144d86049bbcc1` |
| 18 | `tape-creep` | 4.05 | Шелест протяжки, скрип, перекрёстный стык. `tape`, `tape-bad` | `8fc6c9e45d3c8f7736b673d2b8de1412f40e8076726a26640ae250f5bf87b1f4` |
| 19 | `tape-demag` | 1.1 | Ускоренная отмотка, электромагнитный импульс, контакт размагничивания. `tape-bad`, `old/metalLatch.ogg` | `efb9d7a6c173ad257550350b9e343c85e6d68a3599c1a557e1218672c3252512` |
| 20 | `viewer-static` | 1 | Нарастание аналоговых помех и биения. `static` | `fc7fb9d4529f468a8233d73d4e8fad7b04200223de0ad93edcefe8dd44649572` |
| 21 | `power-surge` | 0.91 | Разряд, хлопок автомата и затухание питания. `zap`, `old/clank1.wav` | `a52e10f7e488a2e73d6b421a77719692cb5d52a65bbf250807abaadebc27f215` |
| 22 | `phone-ring` | 2.85 | Один механический звонок FeTAp 611-2 и пауза повтора. `ring` | `62619164c43c38375ba92beb844ee8e8796b7b11ff4d83dfbebae202e708bbac` |
| 23 | `phone-pickup` | 0.62 | Обрезка снятия трубки. `pickup` | `6946f589210dd4cc87107024db470e8723ad8b2f319940ed9c0f0e719b4960d3` |
| 23 | `phone-hang` | 0.79 | Обрезка укладки трубки. `hangup` | `eed6229394fdfb6cc87464f1042f648b142c79a943fb283047de8b3336dff804` |
| 24 | `blackout-down` | 1.78 | Рубильник, инерция крыльчатки, падение 50→12 Гц. `old/clank1.wav`, `fan` | `9f33eac88b59b89ee2464c352e93bca2f7195d08b7e2f724a52b7bab0daf25ef` |
| 25 | `blackout-jingle` | 9.35 | Оригинальный позывной Волны-9, синтез колокольчиков, шум ленты и отражения; warble применяется в игре. Синтез проекта | `d466345dc5a8aa369bbad658a4165cc1ecbb6a9db60efd63884fd82a3fcb23ea` |
| 25 | `blackout-relay` | 0.11 | Короткий щелчок при обрыве позывного. `patch-switch_001.ogg` | `07faad7f99bb8e741ec02290c0b47cbed0c57759be3d3e43987da3743a6a551a` |
| 26 | `scare-announcer` | 1.5 | Удар 42 Гц, атака до 5 мс, перегруз и усиление 1,2–3,8 кГц. Исходники v5 и `creatures-scream_01.ogg` Мастер 1.0: многополосная компрессия, мягкое насыщение и лимитирование. | `1a50693d2c1a20e4b002a6243d2990bea06b639a75361c50e19b1b278ff4c108` |
| 27 | `scare-choir` | 1.5 | Удар 42 Гц, атака до 5 мс, перегруз и усиление 1,2–3,8 кГц. Исходники v5 и `creatures-roar_02.ogg` Мастер 1.0: многополосная компрессия, мягкое насыщение и лимитирование. | `2d1389f0b47a7b57bb44de4e1af5b9c1b09f85ffd8017f05ab58275a9d6a10bc` |
| 28 | `scare-editor` | 1.45 | Удар 42 Гц, атака до 5 мс, перегруз и усиление 1,2–3,8 кГц. Исходники v5 и `creatures-hurt_03.ogg` Мастер 1.0: многополосная компрессия, мягкое насыщение и лимитирование. | `3aeead353697304c0fd096b8940d4d887b726d10108d62331294df2e669506e5` |
| 28 | `scare-0612` | 1.6 | Удар 42 Гц, атака до 5 мс, перегруз и усиление 1,2–3,8 кГц. Исходники v5 и `voice/scar-voice` Мастер 1.0: многополосная компрессия, мягкое насыщение и лимитирование. | `846c3480164e0b30c9b8d0ff9e72ff34866dfbc76f7ae0a60ec2d137cd4de224` |
| Доп. | `scare-viewer` | 0.75 | Удар 42 Гц, атака до 5 мс, перегруз и усиление 1,2–3,8 кГц. Исходники v5 и `creatures-scream_01.ogg` Мастер 1.0: многополосная компрессия, мягкое насыщение и лимитирование. | `080d8f97c59fa229856e4d9a27cc40cff9309b3eb91cab4123dd57a31deb1808` |
| Доп. | `vhs-cut` | 0.3 | Срыв VHS v5, ровно 300 мс. `static` | `b8758bdf2b336d0973f4384ba7a94dbbd90444b71567de60dbd84c01c3afa5b3` |
| Доп. | `clock-tick` | 0.091 | Один механический такт. `clock` | `13ef21983715fdeb65ce72840b3ec60c2c2c3d0dda0cbd376a7108f0eb39087c` |
| Доп. | `silence-whisper` | 1.1576 | Принял: отдельная мягкая фраза Тишины, полосовой фильтр и шорох. `voice/silence-whisper` | `365aa1315ae6b206fd6678bcaad7e018f71e4e713144fb8ce5a00a3f5368f0a9` |
| Доп. | `tape-1` | 16.8204 | Piper, радиофильтр, лента/фон; тембр и подача под запись. `voice/tape-1`, `voice/count` Счёт идёт после основной реплики. | `cf1faf25bc0b2022e63b1920a0cfb5d1fd922bc134068560f295098163d6ad68` |
| Доп. | `tape-2` | 18.8961 | Piper, радиофильтр, лента/фон; тембр и подача под запись. `voice/tape-2` | `666b6b535061d1994d31bb36b3c9fc4f4ece61cc96e2b9b51ef0516409508710` |
| Доп. | `tape-3` | 13.2536 | Piper, радиофильтр, лента/фон; тембр и подача под запись. `voice/tape-3` | `fbd6911ce44b29b52677eecb917900f4666c0bc93ea02e2a935f902a1ed468fa` |
| Доп. | `tape-4` | 14.3352 | Piper, радиофильтр, лента/фон; тембр и подача под запись. `voice/tape-4` | `1581a792803dc2ae5fda68d48352cb4ea9f094265a8386cad2167cb208a74f5b` |
| Доп. | `tape-5` | 9.1479 | Piper, радиофильтр, лента/фон; тембр и подача под запись. `voice/tape-5` | `9b5b5a9782c97ac7f2bdd2913582a50b790e0979915296b5b1fa626a8e453a37` |
| Доп. | `tape-6` | 12.2657 | Piper, радиофильтр, лента/фон; тембр и подача под запись. `voice/tape-6`, `voice/voronov` | `f92a1955ba7b1c81565d9f64169214a2a5d015c93ef4f8cb69c3412169a78fbc` |
| Доп. | `call` | 9.3179 | Телефонная полоса и послезвучие магнитной ленты. `voice/tape-5` | `e448e4fb4c727e47863bd875223d14ce8753bf59d4de89317215000e55d4497d` |
| Доп. | `prologue-1` | 11.964 | Ковач, Piper, телефонная полоса, короткое эхо и шум линии | `a5460c88825171d25361fc1a5bb3f06f4ce70706669139fb2bc1bea30cb48142` |
| Доп. | `prologue-2` | 12.986 | Ковач, Piper, телефонная полоса, короткое эхо и шум линии | `5b79c8153f777cd7aab6520609acfb9a6f12096391c3f6c26273dc643f027361` |
| Доп. | `prologue-3` | 13.3721 | Ковач, Piper, телефонная полоса, короткое эхо и шум линии | `4bf05090610469ead3ebfe11ae3393dbf29cc7926329ad309de78d26d2817667` |
| Доп. | `prologue-4` | 12.0751 | Ковач, Piper, телефонная полоса, короткое эхо и шум линии | `97f1bfe42e38f0f927108feb215d0602f3e2a174209a6dd2127d22692ad1256a` |
| v6 | `intro-2` | 27.5 | Ковач, Piper, телефонная полоса, короткое эхо и шум линии | `42e721010c0c06e29b070c23c54201cabb336a296f818a23bf873a93ca0d3888` |
| v6 | `intro-3` | 35 | Признание Ковача, Piper, 35 с, шипение и лёгкая детонация ленты, щелчок обрыва | `ab04286c04f521b2dc1307ae53f478987503b7b4093e1a82506004b886e1223f` |
| v6 | `post-credits-whisper` | 1.2 | Piper, придыхание, полосовой фильтр и короткое искажение приёмника | `0212f86d53f5a6bb028cde4bd949fc12f1bfa1af5eae1a5a4659fd020736acd9` |
| v6 | `breath-player` | 5.6 | Дыхание оператора, монтаж и EQ. `breath` (CC0 1.0). Громкость зависит от духоты | `c6030308e92455520b1fffd29fa1af8186fff77fea780af9f651085cb1633653` |
| v6 | `phantom-breath` | 1.37 | Одиночный выдох, преобладает воздушный шум. Синтез проекта и `breath` (CC0 1.0) | `6057d4400606df5d84bd491dff42e5751c436869efefeb3d7ddb828ba57be634` |
| v6 | `switch-copy-b` | 0.38 | Тугой ход тумблера, контакт и резонанс корпуса. Оригинальный синтез проекта | `5cb81344ca5b7b2ac96b85ccd084984d9e3b1059aa2028fb9a3a844e1e3196bb` |
| v6 | `rain-window` | 12 | Тихий дождь по стеклу, 12-секундная петля с перекрёстным стыком. Оригинальный синтез проекта | `6e6f1c74c32c09a7bd0950678cb5492db2ad9c8e3ed61b0394d70ce39b5843ca` |
| 1.0 | `menu-theme` | 18.0 | Синтез проекта (оригинальный материал): расстроенное электропиано, гул и плёночный шум; петля. | `645f3d747e0808c01135a344685a189858718ef52568ad441c76f7c0601b5d91` |
| 1.0 | `dread-drone` | 15.0 | Синтез проекта (оригинальный материал): суб-гул, биения и резонансы металла; петля. | `37a9b091366439494f9a3a36883ed7c723931102520fdc81f76ff0585941a8a7` |
| 1.0 | `distant-melody` | 7.35 | Синтез проекта (оригинальный материал): ноты позывного «Волны-9», полоса динамика, отражения и радиопомехи; петля в файле, однократное проигрывание в смене. | `e686dcd9c4bfcf44c1230872e62ce8fce847978405caf1958dab12ab721c7d48` |

## Исходные материалы

Частота в таблице относится к фактически использованному входному файлу. Для превью Freesound она может отличаться от параметров оригинала.

| Ключ | Запись, автор и ссылка | Входной формат, Гц | SHA-256 входного файла |
| --- | --- | --- | --- |
| `breath` | [Breathing](https://freesound.org/people/Baconation/sounds/592449/), Baconation. [Превью HQ](https://cdn.freesound.org/previews/592/592449_10870880-hq.ogg) | `vorbis`, 44100 | `004c74bc5864f4f90357bf59a8a87e58f48eca171bd9700c87efce6b86a163bd` |
| `clock` | [Mechanical clock ticking 2](https://freesound.org/people/LukaCafuka/sounds/784052/), LukaCafuka. [Превью HQ](https://cdn.freesound.org/previews/784/784052_16236894-hq.ogg) | `vorbis`, 96000 | `23b03db3e84e5390bfb857a8d05ab0a06db9fffe87a9721be3505e4689e2066e` |
| `creatures-hurt_03.ogg` | `hurt_03.ogg`, rubberduck. [80 CC0 Creature SFX](https://opengameart.org/content/80-cc0-creature-sfx) | `vorbis`, 48000 | `53e0ff510ef43f583befea63af23af1d82ddb993b981f7c3c0e7eb5f0f9d21ab` |
| `creatures-roar_02.ogg` | `roar_02.ogg`, rubberduck. [80 CC0 Creature SFX](https://opengameart.org/content/80-cc0-creature-sfx) | `vorbis`, 48000 | `ceb532ee0fe775d6f86a821099b75f1790ab8022b963cb837c8c1fa4fffee5c2` |
| `creatures-scream_01.ogg` | `scream_01.ogg`, rubberduck. [80 CC0 Creature SFX](https://opengameart.org/content/80-cc0-creature-sfx) | `vorbis`, 48000 | `54da7bba4c4272b0b77dc3fe26a91d0a26d9280797fecb8197d716b47745eb85` |
| `crt` | [TV, CRT, turning on off, static, click (2012).wav](https://freesound.org/people/TRP/sounds/616850/), TRP. [Превью HQ](https://cdn.freesound.org/previews/616/616850_97550-hq.mp3) | `mp3 (mp3float)`, 48000 | `9a1447ef4a628886d76379717a53db6308c8b16bd160cecf1ef8ea6a172ce5a2` |
| `day` | [Empty Office Space Room Tone with Aircon SFX](https://freesound.org/people/Soup_UnderScore/sounds/708021/), Soup_UnderScore. [Превью HQ](https://cdn.freesound.org/previews/708/708021_14714083-hq.ogg) | `vorbis`, 44100 | `a760e44adb6766e3fe87022fe90a498aa7137e75713beccfd6f40af9021acd22` |
| `drone` | [Eerie Vocal Choir Phrase](https://freesound.org/people/Orboram/sounds/669132/), Orboram. [Превью HQ](https://cdn.freesound.org/previews/669/669132_9959691-hq.ogg) | `vorbis`, 48000 | `c43846da7507174840eb72760df1e19c0291bc39912c693e24948b70f83bf509` |
| `fan` | [electric desk fan start up, run and stop.](https://freesound.org/people/TimBahrij/sounds/191580/), TimBahrij. [Превью HQ](https://cdn.freesound.org/previews/191/191580_3463736-hq.ogg) | `vorbis`, 96000 | `b178225a8b6b735e9f57e18d9a0be5d0fc05fd31e411484ae1a3393a0e7f5b4e` |
| `fluor` | [Light switch fluorescent flickering electric bulb BANFF 190107.flac](https://freesound.org/people/TRP/sounds/574100/), TRP. [Превью HQ](https://cdn.freesound.org/previews/574/574100_97550-hq.ogg) | `vorbis`, 48000 | `e52c4cd5c50c25d976137f56efe1553b3c177744731bcdb3756346dbf6e76a2d` |
| `hangup` | [fetap-hangup.wav](https://freesound.org/people/DrNI/sounds/164035/), DrNI. [Превью HQ](https://cdn.freesound.org/previews/164/164035_154509-hq.ogg) | `vorbis`, 48000 | `9abdf998f1c1aaa2641cad667bbb52c869b00a92137f5e1758d92f0be95f1adf` |
| `knock` | [door metal knock heavy bang from other side.flac](https://freesound.org/people/kyles/sounds/637480/), kyles. [Превью HQ](https://cdn.freesound.org/previews/637/637480_612689-hq.ogg) | `vorbis`, 48000 | `16ce0d3654d378ab540beb67166aee7cd45be62fdd052698a49effc9c10cefa2` |
| `night` | [Factory Fluorescent light buzz](https://freesound.org/people/janbezouska/sounds/537769/), janbezouska. [Превью HQ](https://cdn.freesound.org/previews/537/537769_3287894-hq.ogg) | `vorbis`, 48000 | `0fb5b6456859c2b2986b00892f667d5220ff891b76414e92682023ac43109cb2` |
| `old/clank1.wav` | `clank1.wav`, BMacZero. [Mechanical Sounds](https://opengameart.org/content/mechanical-sounds) | `pcm_s16le ([1][0][0][0] / 0x0001)`, 44100 | `899a46a8423fa0ca349b3c70a07a422d1eaa3a58695ce6facfbae074dd70226f` |
| `old/footstep_concrete_000.ogg` | `footstep_concrete_000.ogg`, Kenney. [Impact Sounds](https://kenney.nl/assets/impact-sounds) · [Каталог Patch](https://patch.gg/api/v1/assets/kenney`3Aimpact-sounds`2Ffootstep_concrete_000.ogg) | `vorbis`, 44100 | `d7267e183067757c92c169de2a379abea592cfca6b39bb2e8feea15221ad79fe` |
| `old/mechanical1.wav` | `mechanical1.wav`, BMacZero. [Mechanical Sounds](https://opengameart.org/content/mechanical-sounds) | `pcm_s16le ([1][0][0][0] / 0x0001)`, 44100 | `de520ad93fa9f4df357b31a8fdef7778d8df994574c861f9337d5241fee5db33` |
| `old/metalLatch.ogg` | `metalLatch.ogg`, Kenney. [Rpg Audio](https://kenney.nl/assets/rpg-audio) · [Каталог Patch](https://patch.gg/api/v1/assets/kenney`3Arpg-audio`2FmetalLatch.ogg) | `vorbis`, 48000 | `ba9ba60b172b3ebc131a940f25793cd2e207aca7af73dc80d637277f060f1708` |
| `old/rattle1.wav` | `rattle1.wav`, BMacZero. [Mechanical Sounds](https://opengameart.org/content/mechanical-sounds) | `pcm_s16le ([1][0][0][0] / 0x0001)`, 44100 | `65ae71cd800986e4e4c0c1a180221c0f240f6ffd9e306f8634c0335a5e3f039a` |
| `old/squeakyclick2.wav` | `squeakyclick2.wav`, BMacZero. [Mechanical Sounds](https://opengameart.org/content/mechanical-sounds) | `pcm_s16le ([1][0][0][0] / 0x0001)`, 44100 | `33adab3bd231593b4d1a7d3735b869275550e469fa6656ff7f836d8c391e5f0e` |
| `patch-footstep_concrete_001.ogg` | `footstep_concrete_001.ogg`, Kenney. [Impact Sounds](https://kenney.nl/assets/impact-sounds) · [Каталог Patch](https://patch.gg/api/v1/assets/kenney`3Aimpact-sounds`2Ffootstep_concrete_001.ogg) | `vorbis`, 44100 | `507a75eb19b897087855a3be3cf11a12d7fa37d143ad535eeebe0b8031c7325d` |
| `patch-footstep_concrete_002.ogg` | `footstep_concrete_002.ogg`, Kenney. [Impact Sounds](https://kenney.nl/assets/impact-sounds) · [Каталог Patch](https://patch.gg/api/v1/assets/kenney`3Aimpact-sounds`2Ffootstep_concrete_002.ogg) | `vorbis`, 44100 | `b21fa546d74941196b25da8a20b7010abd8c05c4fcf93545d1f344e66a664e13` |
| `patch-glitch_001.ogg` | `glitch_001.ogg`, Kenney. [Interface Sounds](https://kenney.nl/assets/interface-sounds) · [Каталог Patch](https://patch.gg/api/v1/assets/kenney`3Ainterface-sounds`2Fglitch_001.ogg) | `vorbis`, 44100 | `da78c642bbd95da2c364ed0e991ebbfc5a4c0d281165d932b5819e0dd31a39d2` |
| `patch-switch_001.ogg` | `switch_001.ogg`, Kenney. [Interface Sounds](https://kenney.nl/assets/interface-sounds) · [Каталог Patch](https://patch.gg/api/v1/assets/kenney`3Ainterface-sounds`2Fswitch_001.ogg) | `vorbis`, 44100 | `3b74efad87f1e69dbd1d05c5ad952ab90859b5a3d11da6ec5bd79b4f03b42afa` |
| `pickup` | [fetap-pickup.wav](https://freesound.org/people/DrNI/sounds/164034/), DrNI. [Превью HQ](https://cdn.freesound.org/previews/164/164034_154509-hq.ogg) | `vorbis`, 48000 | `4c8a739b7e66aff0dcff381e3dda49d10e014aa5f77a14ff718f75043de85de2` |
| `ring` | [fetap-ring.wav](https://freesound.org/people/DrNI/sounds/164036/), DrNI. [Превью HQ](https://cdn.freesound.org/previews/164/164036_154509-hq.ogg) | `vorbis`, 48000 | `461ff39ca810e9157902b906d3b43fc6f8b2600d413902a9a5543361bdb291a7` |
| `static` | [Analog CRT TV Electronic Static Noise](https://freesound.org/people/grcekh/sounds/546047/), grcekh. [Превью HQ](https://cdn.freesound.org/previews/546/546047_12206738-hq.ogg) | `vorbis`, 48000 | `0da4e3580684a28b396dbf139792c948a36fa1eb78f3499e38a2abe0265c2bcf` |
| `tape` | [Reel to Reel tape rewind.wav](https://freesound.org/people/nomenclatures/sounds/261022/), nomenclatures. [Превью HQ](https://cdn.freesound.org/previews/261/261022_4604688-hq.ogg) | `vorbis`, 44100 | `44ca3d08eceefada11715901ad0eabbc99d80185c2e65924a0ac47bd8c7fa5bd` |
| `tape-bad` | [Rewinding Tape Recorder](https://freesound.org/people/Ornitorrinco/sounds/329715/), Ornitorrinco. [Превью HQ](https://cdn.freesound.org/previews/329/329715_1138759-hq.ogg) | `vorbis`, 96000 | `4e4b2255778afc5a2ff90eba74c1f23a2e34e21a777111985481166a6373bfe4` |
| `voice/count` | Оригинальный текст игры, локальный синтез. [Карточка модели Denis](https://huggingface.co/rhasspy/piper-voices/blob/v1.0.0/ru/ru_RU/denis/medium/MODEL_CARD) | `pcm_s16le ([1][0][0][0] / 0x0001)`, 22050 | `c0d8335ffb3813770e72b94d6c7d1153c3d213fa6f9803f2913c868efdbcd678` |
| `voice/prologue-1` | Оригинальный текст игры, локальный синтез. [Карточка модели Denis](https://huggingface.co/rhasspy/piper-voices/blob/v1.0.0/ru/ru_RU/denis/medium/MODEL_CARD) | `pcm_s16le ([1][0][0][0] / 0x0001)`, 22050 | `4b0b5c5b08a52632cc7cf80426a216a016ee765be48e13249a74cd57bf43524f` |
| `voice/prologue-2` | Оригинальный текст игры, локальный синтез. [Карточка модели Denis](https://huggingface.co/rhasspy/piper-voices/blob/v1.0.0/ru/ru_RU/denis/medium/MODEL_CARD) | `pcm_s16le ([1][0][0][0] / 0x0001)`, 22050 | `5ded9886a2e73ca8ca61c94ae3cace09cce21323b25eb2be77a714f15a2aa9a1` |
| `voice/prologue-3` | Оригинальный текст игры, локальный синтез. [Карточка модели Denis](https://huggingface.co/rhasspy/piper-voices/blob/v1.0.0/ru/ru_RU/denis/medium/MODEL_CARD) | `pcm_s16le ([1][0][0][0] / 0x0001)`, 22050 | `5346fe4104b96a6e42198c01b07eb6fdd6a9111263d0405b7c0075edb13a53e7` |
| `voice/prologue-4` | Оригинальный текст игры, локальный синтез. [Карточка модели Denis](https://huggingface.co/rhasspy/piper-voices/blob/v1.0.0/ru/ru_RU/denis/medium/MODEL_CARD) | `pcm_s16le ([1][0][0][0] / 0x0001)`, 22050 | `d00102179ac94bf45088d52ccc03e6c7d207f2ad60c878d81deae5e5a2dfbf04` |
| `voice/scar-voice` | Оригинальный текст игры, локальный синтез. [Карточка модели Denis](https://huggingface.co/rhasspy/piper-voices/blob/v1.0.0/ru/ru_RU/denis/medium/MODEL_CARD) | `pcm_s16le ([1][0][0][0] / 0x0001)`, 22050 | `faa0bf8f0bb4cb7b27a91c45e4eecc90fd6589d6aac71ed7a2df04b5487c93ab` |
| `voice/silence-whisper` | Оригинальный текст игры, локальный синтез. [Карточка модели Denis](https://huggingface.co/rhasspy/piper-voices/blob/v1.0.0/ru/ru_RU/denis/medium/MODEL_CARD) | `pcm_s16le ([1][0][0][0] / 0x0001)`, 22050 | `59e2dcffe11540ed0e578df96fa31b653b892d356c34df8dc6988816ef2f5b69` |
| `voice/tape-1` | Оригинальный текст игры, локальный синтез. [Карточка модели Denis](https://huggingface.co/rhasspy/piper-voices/blob/v1.0.0/ru/ru_RU/denis/medium/MODEL_CARD) | `pcm_s16le ([1][0][0][0] / 0x0001)`, 22050 | `7a4d1cc762053c55bffd6749e99edd4022100349736813dbd50c5a55f37266f0` |
| `voice/tape-2` | Оригинальный текст игры, локальный синтез. [Карточка модели Denis](https://huggingface.co/rhasspy/piper-voices/blob/v1.0.0/ru/ru_RU/denis/medium/MODEL_CARD) | `pcm_s16le ([1][0][0][0] / 0x0001)`, 22050 | `20ca5f71e786ceeb89cf933d5f45d60e935a6f2dbd96a7dd249a8ec916b52370` |
| `voice/tape-3` | Оригинальный текст игры, локальный синтез. [Карточка модели Denis](https://huggingface.co/rhasspy/piper-voices/blob/v1.0.0/ru/ru_RU/denis/medium/MODEL_CARD) | `pcm_s16le ([1][0][0][0] / 0x0001)`, 22050 | `19c3409ae7b4cb88d70425397a54c13382125f4fe72d30b80254d309e2d2bb81` |
| `voice/tape-4` | Оригинальный текст игры, локальный синтез. [Карточка модели Denis](https://huggingface.co/rhasspy/piper-voices/blob/v1.0.0/ru/ru_RU/denis/medium/MODEL_CARD) | `pcm_s16le ([1][0][0][0] / 0x0001)`, 22050 | `9d47b0b56eefeb4f4b0451fc801f88e3d77fce244a9a81d77426a42a2f000b06` |
| `voice/tape-5` | Оригинальный текст игры, локальный синтез. [Карточка модели Denis](https://huggingface.co/rhasspy/piper-voices/blob/v1.0.0/ru/ru_RU/denis/medium/MODEL_CARD) | `pcm_s16le ([1][0][0][0] / 0x0001)`, 22050 | `eaf9c9d0395714b6d14dfcfb3da9273728754845ecfa9a8056c78ce00724b533` |
| `voice/tape-6` | Оригинальный текст игры, локальный синтез. [Карточка модели Denis](https://huggingface.co/rhasspy/piper-voices/blob/v1.0.0/ru/ru_RU/denis/medium/MODEL_CARD) | `pcm_s16le ([1][0][0][0] / 0x0001)`, 22050 | `d9e3d20ed08d73e2e791f7e69af019cc97d144d909845f334f83027877a542f6` |
| `voice/voronov` | Оригинальный текст игры, локальный синтез. [Карточка модели Denis](https://huggingface.co/rhasspy/piper-voices/blob/v1.0.0/ru/ru_RU/denis/medium/MODEL_CARD) | `pcm_s16le ([1][0][0][0] / 0x0001)`, 22050 | `fefbe70a33626cf2023ff067375a31c65a1c6fbddd0088623d944570840891c4` |
| `whisper` | [Ghostly Whispering](https://freesound.org/people/qubodup/sounds/194628/), qubodup. [Превью HQ](https://cdn.freesound.org/previews/194/194628_71257-hq.ogg) | `vorbis`, 48000 | `66ffb7acd90355ebf04382a72c9ddff8ce751c4c7ae8cde45e94acb9050ab2b4` |
| `zap` | [ELECTRIC_ZAP_001.wav](https://freesound.org/people/JoelAudio/sounds/136542/), JoelAudio. [Превью HQ](https://cdn.freesound.org/previews/136/136542_1206321-hq.ogg) | `vorbis`, 44100 | `40658edfd9e12569d122660dfa7c58e831cd0f0271156680040360863fa3d9ca` |

SHA-256 всего `js/audio-bank.js` — `60b07e045f3afc701947bdba3c9f3d18a66bf53b1a887f716d0f4073a2c8f370`.

## Записи Piper для 1.0

Локальный синтез речи с частотой 22 050 Гц перед приведением к 44 100 Гц.

| ID | SHA-256 исходного WAV |
| --- | --- |
| `prologue-1` | `4536605a1d4a0a14425c3e5af91384ea9474bb9a1e08914582e2ee85a98d11a0` |
| `prologue-2` | `02210e0d6033f3ce3be4a0024b985bc94ae73ff4ac27c5a1ac219504bb11b51b` |
| `prologue-3` | `858196b4d4e8b23e3549ec9cd5d83548f7e1baaf701a4a8b8745aa7855fd4188` |
| `prologue-4` | `5471eef4de456207fced121e951ed133e75fcd81c0bac80720d4bf6b5a2b1c9b` |
| `intro-2` | `237db691679022a70be09c3cb9a6877f6a3257da17b81960f1185821b86629f1` |
| `intro-3` | `2231fd016253ad9a788f03191fb6d1e89ee9bbeace88d7c09fb216ddf35109b6` |
| `post-credits-whisper` | `5af7fdcb705a7d299a789422f318f8b9c79c4f97543877446cf2973c5e78d621` |

## Английская озвучка v1.3 / English voice

The fifteen English recordings use the locally run Piper 1.8.0 voice `en_US-joe-medium` at its native 22,050 Hz. The model repository is MIT-licensed and the model card identifies the OHF Voice dataset and the rdh base training material as CC0. The voice model and Piper are build tools. The game distributes the rendered clips in `js/audio-voice-en.js`.

- [Pinned Joe model, configuration and model card](https://huggingface.co/rhasspy/piper-voices/tree/5ec43b186ef915a195d3ddbcfd9916e76c503c3f/en/en_US/joe/medium)
- [Joe model card and dataset license](https://huggingface.co/rhasspy/piper-voices/blob/5ec43b186ef915a195d3ddbcfd9916e76c503c3f/en/en_US/joe/medium/MODEL_CARD)
- [OHF Voice Datasets](https://github.com/OHF-Voice/voice-datasets) · [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)
- ONNX SHA-256 `abf4b998e34045cbd00eaf050de2de620f81ded6eb8b85a24b022a1c2b3f08d2`
- ONNX configuration SHA-256 `9b91a652090ffa8a49e36569afa9acc8ead2b3a22a950e8e6ca11914f3e85d56`

The English cast uses one Piper model with different delivery and processing for Kovach, archive speakers, The Silence and Voronov. The telephone clips have a 290–3300 Hz bandpass, line hum and a short reflection. The cassette clips have hiss and slight pitch fluctuation. The two whispers layer breath-shaped noise over the speech envelope. On `tape-6`, the relay drops out and Voronov answers in a lower, near-dry voice after a pause. Local FFmpeg 9.0.2 encodes the mix as mono Ogg Vorbis at 44,100 Hz.

To regenerate, download the pinned ONNX and configuration files to the model staging folder and run `python scripts/build_voice_en.py --staging PATH` from the source root. The script uses the project's local toolchain by default and accepts explicit `--piper-path` and `--ffmpeg` paths.

The hashes below apply to the decoded Base64 Ogg bytes.

| Clip | Seconds | SHA-256 Ogg |
| --- | ---: | --- |
| `prologue-1` | 11.9640 | `30f4f1561704282bdac1e6224c9eadec7b86a1ac449cc1856ef1ef19557b2ef2` |
| `prologue-2` | 12.9860 | `0e83bf12e4c9605a858709681bfb364bcb1be30dd745280d321464ed5a713ffc` |
| `prologue-3` | 13.3721 | `6d6bd941b68d0fb3cd89aa91e58300ea3809541b7fbf1a167e90feb25ca3bc6c` |
| `prologue-4` | 12.0751 | `6996abe4c389706034b8e5db8d8a026cb9c2bfa599719c88921861facb9eeba7` |
| `intro-2` | 27.5000 | `3a7513f87145746637ad133207d2b52053f40c52811a38872c2418b04ab41859` |
| `intro-3` | 35.0000 | `f8b778dcf1ec623f44d6ecfd20ca9aacf451c473843aca9656d7053ae7e8878b` |
| `call` | 9.3179 | `ea9f863a977550a5d6f68bb3031be3ed94d8fcf58974e6d407dd3d871fc31cdc` |
| `silence-whisper` | 1.1576 | `a41746b5846a6ddd91b0d17e2453c3006c30ee66658d95ade50fabd68c5d3582` |
| `post-credits-whisper` | 1.2000 | `9c7bd7115607a066a808679a64866c748409331152f46d9cbb7a345112993650` |
| `tape-1` | 16.8204 | `be72b45784f004d60d744421aef8d56d5fa09e9e980cf04ca6fcd0f5708639c8` |
| `tape-2` | 18.8961 | `4179c0765354545e973ca8ccea860cee1c85aeb4987fdf794b88f809f1b23482` |
| `tape-3` | 13.2628 | `c11c46d7b1a1f58d89cc173287750acfe1155af2e839803aa698b9b8d04fd5ec` |
| `tape-4` | 14.3352 | `c308d42fd284e0d5d7d8953b05520a10a96b5b4edb46f068ea2ed55b7912a9eb` |
| `tape-5` | 9.1479 | `93ec9420bd1595b4f5a8a4a07aec46bd07a23bd7573ca1906b194f301f44db81` |
| `tape-6` | 12.2657 | `fa2b5567d02b33f570066436018a99b80a7b8d519b6176dadd510be746b0f829` |
