/* Волна-9 — video routing, CRT signal and the monitor HUD. */
(function () {
'use strict';
const DE = window.DE, C = DE.Cams, K = DE._C;
const safe = new URLSearchParams(location.search).get('safe') === '1';
const W = K.W, H = K.H, TAU = Math.PI * 2;
const clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value));
let view, context, raw, frameBuffer, feeds, hud, grain, scan, vignette, viewerFrame;
let viewerTime=-Infinity, viewerProgress=-1;
let refresh = Infinity, lastCh = -1, lastTier = -1;
let lastBackend = 'canvas2d', lastCreature = -1, lastPurges = 0, purgeFlush = 0;
let signalChannel = -1, signalBackend = '', syncUntil = 0, paintedSignal = '';

function cameraBackend() {return feeds?.available ? 'webgl' : 'canvas2d';}

K.annPose = function (ann, ch) {
  if (ch === 6 || ann.node !== ch) return 0;
  if (ann.state === 'door') return 5;
  if (ann.state === 'near') return ann.knocked ? 4 : 3;
  if (ann.state === 'roam' || ann.state === 'cooldown') return ann.irrit >= 3.2 ? 2 : 1;
  return 0;
};

function surface(w, h) {
  const node = document.createElement('canvas');
  node.width = w; node.height = h;
  return node;
}

function preparePost() {
  const noise = [];
  for (let k = 0; k < 5; k++) {
    const image = surface(448, 252), x = image.getContext('2d');
    const buffer = x.createImageData(448, 252);
    for (let i = 0; i < buffer.data.length; i += 4) {
      const g = Math.random() * 256 | 0;
      buffer.data[i] = g * .91; buffer.data[i + 1] = g; buffer.data[i + 2] = g * .95; buffer.data[i + 3] = 255;
    }
    x.putImageData(buffer, 0, 0); noise.push(image);
  }
  grain = noise;
  scan = surface(W, H);
  const x = scan.getContext('2d');
  x.fillStyle = '#0000000f';
  for (let i = 0; i < H; i += 3) x.fillRect(0, i, W, 1);
  vignette = surface(W, H);
  const v = vignette.getContext('2d');
  const edges = v.createRadialGradient(W * .5, H * .49, 180, W * .5, H * .53, W * .57);
  edges.addColorStop(0, '#03101700'); edges.addColorStop(.67, '#030b121c'); edges.addColorStop(1, '#02050676');
  v.fillStyle = edges; v.fillRect(0, 0, W, H);
}

C.init = function () {
  view = document.getElementById('camview');
  context = view.getContext('2d', {alpha: false});
  raw = surface(W, H);
  frameBuffer = raw.getContext('2d', {alpha: false});
  viewerFrame=surface(560,315).getContext('2d',{alpha:false});
  hud = Object.fromEntries(['camname', 'timestamp', 'sigfill', 'purgering', 'purge'].map(id => [id, document.getElementById(id)]));
  if (!safe) preparePost();
  try {
    feeds = !safe && K.createFeeds ? K.createFeeds() : null;
  } catch (error) {
    console.warn('CCTV WebGL initialization failed. Using the Canvas2D feeds.', error);
  }
  lastBackend = cameraBackend();
  view.dataset.backend = lastBackend;
  C.ready = feeds && !feeds.software
    ? feeds.prime(() => DE.S.monAnim < .02 && ['boot','menu','brief','prologue','twilight','intro2','intro3','play'].includes(DE.S.mode)).catch(error => {
      if (feeds && feeds.available) console.warn('CCTV scene preparation was interrupted.', error);
    })
    : Promise.resolve();
  feeds?.warmDetail();
  DE.bus.on('quality',()=>feeds?.warmDetail());
};

Object.defineProperty(C, 'backend', {get: () => lastBackend});
Object.defineProperty(C, 'postEnabled', {get: () => !safe && cameraBackend() === 'webgl'});

C.switchTo = function (ch) {
  const S = DE.S;
  if (!Number.isInteger(ch) || ch < 0 || ch >= K.NAMES.length) return;
  if(S.mode==='prologue'&&S.monitor)DE.Story.action('cam'+ch);
  if(S.cam===ch)return;
  S.cam = ch;
  K.roll = safe ? 0 : .12;
  K.domAcc = Infinity;
  DE.Audio.camSwitch();
};
C.canSee = ch => lastCh===ch&&paintedSignal==='live'&&(lastCreature&128)!==0;
C.glitch = function () {
  K.roll = safe ? 0 : Math.max(K.roll, .23);
  K.burst = .58;
};
C.edgePulse = function () {K.edge = 1;};
C.reset = function () {
  K.roll = 0; K.burst = 0; K.t = 0; K.edge = 0; K.domAcc = Infinity;
  refresh = Infinity; lastCh = -1; lastTier = -1; lastCreature = -1; lastPurges = 0; purgeFlush = 0;
  signalChannel = -1; signalBackend = ''; syncUntil = 0; paintedSignal = '';
  viewerTime=-Infinity;viewerProgress=-1;
};

function fallback(x, ch, t, S, F, annPose) {
  const entry = K.ENT[ch], layers = K.build(ch);
  const sway = (safe ? .16 : 1) * (Math.sin(t * .7) * 3 + (DE.input.mx || 0) * 7);
  x.fillStyle = '#030607'; x.fillRect(0, 0, W, H);
  layers.forEach((layer, i) => {
    if (entry && entry[3] === i && annPose) {
      const lean = annPose === 2 ? .64 : annPose >= 4 ? .42 : .09;
      const distance = annPose >= 3 ? .76 + (annPose - 3) * .16 : .9;
      K.drawAnn(x, entry[0] + sway * .5 + (annPose >= 4 ? 18 : 0), entry[1], entry[2] * distance,
        annPose * 2.4, lean, annPose === 3 ? .57 : .04, !safe);
    }
    const parallax = (i + 1) / layers.length;
    x.filter = 'saturate(.30) contrast(1.08) brightness(.80)';
    x.drawImage(layer, -12 + parallax * sway, -9 + Math.sin(t * .8) * parallax, W + 24, H + 18);
    x.filter = 'none';
  });
  if (ch === 6 && F.cho.stage >= 2) {
    const advanced = F.cho.stage >= 3;
    x.save(); x.lineJoin = 'round'; x.lineCap = 'round';
    for (const side of [-1, 1]) {
      const depth = (side < 0 ? 5 : 4) / 6;
      const rib = (400 + side * (760 - depth * 560) / 2) * (W + 24) / W - 12 + sway / layers.length;
      const hand = rib - side * 12, y = side < 0 ? 232 : 195;
      const elbowX = 400 + side * 66, elbowY = 192 - (advanced ? 15 : 0) + side * 10;
      x.strokeStyle = '#211e1a'; x.lineWidth = advanced ? 7 : 5;
      x.beginPath(); x.moveTo(400 + side * 24, 234); x.lineTo(elbowX, elbowY); x.lineTo(hand, y); x.stroke();
      x.strokeStyle = '#66584a'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(400 + side * 23, 232); x.lineTo(elbowX, elbowY + 2); x.lineTo(hand, y - 2); x.stroke();
      x.fillStyle = '#7b6953';
      x.beginPath(); x.arc(elbowX, elbowY, 4, 0, TAU); x.fill();
      x.beginPath(); x.arc(hand, y, 4, 0, TAU); x.fill();
      const gap = advanced ? 3 : 6;
      x.strokeStyle = '#8c7762'; x.lineWidth = 2.4;
      for (const jaw of [-1, 1]) {
        x.beginPath(); x.moveTo(hand, y + 2 * jaw); x.lineTo(rib + side * 3, y + (gap + 3) * jaw);
        x.lineTo(rib + side * 6, y + gap * jaw); x.stroke();
      }
    }
    x.restore();
    x.fillStyle = '#090802c8';
    x.beginPath();x.ellipse(400, 236, advanced ? 95 : 51, advanced ? 60 : 34, 0, 0, TAU);x.fill();
    for (const off of (advanced ? [-58, -1, 56] : [-14, 14])) {
      x.fillStyle = '#c69a68'; x.beginPath(); x.arc(400 + off, 221 + Math.abs(off) * .16, advanced ? 13 : 3, 0, TAU);x.fill();
      if (advanced) {x.fillStyle = '#27170f';x.beginPath();x.arc(400 + off, 221 + Math.abs(off) * .16, 9, 0, TAU);x.fill();}
    }
  }
  if((ch===2&&F.ed?.stage===1)||(ch===5&&F.ed?.stage===2)){
    const low=ch===5;x.save();x.translate(low?485:531,low?345:304);
    x.rotate(low?-.37:-.14);
    const coat = x.createLinearGradient(-43,-59,40,28);
    coat.addColorStop(0,'#57594d'); coat.addColorStop(.4,'#232a28'); coat.addColorStop(1,'#11191a');
    x.fillStyle=coat;
    x.beginPath();x.moveTo(-43,43);x.bezierCurveTo(-45,-3,-40,-49,-18,-66);
    x.lineTo(-6,-64);x.lineTo(11,-47);x.quadraticCurveTo(39,-57,44,-26);
    x.lineTo(37,53);x.lineTo(26,48);x.lineTo(18,57);x.lineTo(6,50);x.lineTo(-8,56);
    x.lineTo(-15,46);x.lineTo(-30,55);x.fill();
    x.strokeStyle='#121919';x.lineWidth=2.5;
    x.beginPath();x.moveTo(-19,-57);x.lineTo(-9,-31);x.lineTo(-14,-19);x.lineTo(-5,27);x.stroke();
    x.beginPath();x.moveTo(19,-46);x.lineTo(6,-24);x.lineTo(10,-12);x.lineTo(2,22);x.stroke();

    x.save(); x.translate(0,-82); x.rotate(-.16);
    x.beginPath(); x.moveTo(-17,-11); x.bezierCurveTo(-23,-21,-10,-35,5,-33);
    x.bezierCurveTo(21,-32,22,-20,19,-7); x.lineTo(21,2); x.lineTo(15,13);
    x.lineTo(9,24); x.lineTo(-4,26); x.lineTo(-13,19); x.lineTo(-16,8); x.lineTo(-21,1); x.closePath();
    x.clip();
    const gauze=x.createLinearGradient(-19,-11,21,10);
    gauze.addColorStop(0,'#242927'); gauze.addColorStop(.63,'#a7a68b'); gauze.addColorStop(1,'#57584d');
    x.fillStyle=gauze; x.fillRect(-24,-36,49,67);
    for(let i=0;i<12;i++){
      const y=-34+i*5.3, bend=Math.sin(i*2.7)*5;
      x.strokeStyle=i%3===0?'#252722':'#7c7d68'; x.lineWidth=i%3===0?2.8:1.1;
      x.beginPath(); x.moveTo(-24,y-2); x.quadraticCurveTo(1,y+3+bend,24,y-4+bend); x.stroke();
    }
    for(const side of [-1,1]){
      x.fillStyle='#0b1213';x.beginPath();x.ellipse(side*8,-4+side,7,4.8,side*.25,0,TAU);x.fill();
      x.fillStyle='#6b7b75';x.fillRect(side*8-1,-3+side,2,1);
    }
    x.fillStyle='#181a17';x.fillRect(-10,13,21,5);
    x.fillStyle='#846e52';for(let i=0;i<5;i++)x.fillRect(-8+i*3.7,13+(i%2),1.5,2);
    x.restore();
    for(const side of [-1,1]){
      x.strokeStyle='#13181a';x.lineWidth=3.1;
      x.beginPath();x.moveTo(side*14,-78);x.bezierCurveTo(side*26,-64,side*8,-50,side*28,-30-side*7);x.stroke();
      x.strokeStyle='#454b44';x.lineWidth=.8;
      x.beginPath();x.moveTo(side*15,-78);x.bezierCurveTo(side*27,-64,side*9,-50,side*29,-30-side*7);x.stroke();
    }
    x.strokeStyle='#101516';x.lineWidth=3.6;
    x.beginPath();x.moveTo(-12,-24);x.bezierCurveTo(-28,-3,43,28,31,59);x.stroke();
    x.restore();
  }
  if (S.micro?.kind === 'chair' && S.micro.channel === ch) {
    x.fillStyle = '#00070a50'; x.fillRect(0, 0, W, H);
  }
  if(ch===7&&F.sil?.active){
    x.save();x.translate(W*.59,H*.65);x.fillStyle='#0b1114ed';
    x.beginPath();x.moveTo(-44,101);x.lineTo(-41,-37);x.lineTo(-17,-80);x.lineTo(24,-74);x.lineTo(51,-32);x.lineTo(39,101);x.fill();
    x.fillStyle='#080e11';
    x.beginPath();x.moveTo(-13,-66);x.lineTo(-21,-90);x.lineTo(-18,-115);
    x.lineTo(-6,-130);x.lineTo(12,-127);x.lineTo(24,-112);x.lineTo(25,-88);x.lineTo(17,-67);x.fill();
    const shift=DE._W.silenceStaticShift(t);
    x.globalAlpha=safe?.70:shift?.96:.78;
    x.drawImage(DE._W.canCache['sil-broken-static'],-32+shift*7,-135-shift*2,67,79);
    x.restore();
  }
}

function updateFeed(dt, t, ch, S, F, annPose, creature) {
  const quality = DE.quality || {tier: 1};
  const tier = safe ? 0 : quality.tier;
  const engine = cameraBackend();
  const rate = engine === 'webgl' && feeds.software ? [20,16,13][tier] : tier >= 2 ? 36 : tier === 1 ? 31 : 24;
  const redraw = refresh >= 1 / rate || creature !== lastCreature;
  if (!redraw && lastCh === ch && lastTier === tier && engine === lastBackend) {refresh += dt; return;}
  const delta = Math.min(.16, Math.max(dt, refresh));
  let source = null;
  if (engine === 'webgl') {
    try {
      source = feeds.draw(ch, delta, t, S, F, tier, annPose);
    } catch (error) {
      if (feeds.available) {
        console.warn('CCTV WebGL rendering failed. Using the Canvas2D feeds.', error);
        feeds.dispose(); feeds = null;
      }
    }
  }
  const width = source?.width || W, height = source?.height || H;
  if (raw.width !== width || raw.height !== height || view.width !== width || view.height !== height) {
    raw.width = view.width = width; raw.height = view.height = height;
    frameBuffer.setTransform(width / W, 0, 0, height / H, 0, 0);
    context.setTransform(width / W, 0, 0, height / H, 0, 0);
  }
  if (source) frameBuffer.drawImage(source, 0, 0, W, H);
  else fallback(frameBuffer, ch, t, S, F, annPose);
  view.dataset.buffer = `${width}x${height}`;
  lastBackend = source ? 'webgl' : 'canvas2d';
  view.dataset.backend = lastBackend;
  view.dataset.channel = String(ch + 1);
  lastCh = ch; lastTier = tier; lastCreature = creature; refresh = dt;
}

function interference(x, t, strength, ch, fake) {
  if (strength <= 0) return;
  const slips = fake ? 7 : strength > .42 ? 5 : 2;
  for (let i = 0; i < slips; i++) {
    const y = (t * (99 + i * 13) + i * 61 + ch * 42) % H;
    const h = 1 + (i % 3 + 1) * strength * 9;
    const dx = Math.sin((t * 25 | 0) * .96 + i * 6.1) * (10 + strength * 34);
    x.drawImage(raw, 0, y * raw.height / H, raw.width, h * raw.height / H, dx, y, W, h);
    x.fillStyle = i % 2 ? '#678b7f43' : '#bd6e4938'; x.fillRect(0, y, W, Math.max(1, h / 4));
  }
}

function appear(x, progress, purge, t) {
  const p = clamp(progress, 0, 1);
  if(p<viewerProgress||t-viewerTime>=1/24||p-viewerProgress>.08){
    const close = clamp((p - .56) / .44,0,1);
    const pupilScale = safe ? 1 : 1 - .22 * close * close;
    const breathRows = safe ? 0 : 2.7 * Math.sin(t * 1.37);
    DE.paintViewer(viewerFrame,viewerFrame.canvas.width,viewerFrame.canvas.height,p,safe?0:t,pupilScale,breathRows);
    viewerTime=t;viewerProgress=p;
  }
  x.save();
  x.globalAlpha = (.67 + .33 * p) * (1 - purge * .77);
  x.drawImage(viewerFrame.canvas,0,0,W,H);
  x.restore();
  if (DE.save.assistCues) intrusionLabel(x,p);
}
function intrusionLabel(x,p){
  x.fillStyle = '#221417ed'; x.fillRect(W / 2 - 91, 11, 182, 25);
  x.fillStyle = '#f08b71'; x.font = 'bold 13px Consolas, monospace'; x.textAlign = 'center';
  x.fillText(DE.t('ВТОРЖЕНИЕ'), W / 2, 28);
  x.strokeStyle = '#c97c6f4f';x.lineWidth = 3;x.beginPath();x.arc(W - 37, 34, 15, 0, TAU);x.stroke();
  x.strokeStyle = '#ed8d73';x.beginPath();x.arc(W - 37, 34, 15, -Math.PI / 2, -Math.PI / 2 + Math.max(.03, p) * TAU);x.stroke();
}

function label(x, text, fg) {
  x.fillStyle = '#131c20df'; x.fillRect(W / 2 - 121, H / 2 - 23, 242, 46);
  x.strokeStyle = fg; x.lineWidth = 1; x.strokeRect(W / 2 - 120.5, H / 2 - 22.5, 241, 45);
  x.fillStyle = fg; x.font = 'bold 21px Consolas, monospace'; x.textAlign = 'center'; x.fillText(text, W / 2, H / 2 + 7);
}

function synchronize(x, t) {
  x.fillStyle = '#080d0f'; x.fillRect(0, 0, W, H);
  if (!safe) {
    const jitter = Math.round(Math.sin(t * 900) * W * .08);
    const y = (t * 2310) % H;
    x.globalAlpha = .27;
    x.drawImage(raw, jitter, y - H, W, H); x.drawImage(raw, -jitter, y, W, H);
    x.drawImage(grain[(t * 44 | 0) % grain.length], 0, 0, W, H);
    x.globalAlpha = 1;
    x.fillStyle = '#a9b5ad90'; x.fillRect(0, y, W, 1);
    x.fillStyle = '#52676458'; x.fillRect(jitter, (y + 41) % H, W, 4);
  }
}

function updateHUD(dt, S, ch, intruding, signal) {
  K.domAcc += dt;
  if (K.domAcc < .1) return;
  K.domAcc = 0;
  if (hud.camname) hud.camname.textContent = DE.t('КАН.{ch} — {name}',{ch:ch+1,name:DE.t(K.NAMES[ch])});
  const sec = S.t / S.hourLen * 3600, two = unit => String(Math.floor(unit)).padStart(2, '0');
  if (hud.timestamp) hud.timestamp.textContent = S.day?'17.11.1996 16:40:00':S.night===4?'20.11.1996 06:12:00':`${17+S.night}.11.1996 ${two(sec / 3600)}:${two(sec / 60 % 60)}:${two(sec % 60)}`;
  if (hud.sigfill) hud.sigfill.style.width = `${Math.round(clamp(signal, 8, 100))}%`;
  if (hud.purgering) hud.purgering.style.width = `${S.purgeProg * 100}%`;
  if (hud.purge) hud.purge.classList.toggle('hot', intruding);
}

function noteSignal(mode) {
  if (mode === paintedSignal) return;
  view.dataset.signal = mode; paintedSignal = mode;
  if (mode === 'live') refresh = Infinity;
}

C.update = function (dt, S, F) {
  if (!context) return;
  const x = context, ch = S.cam, t = K.t += dt;
  K.roll = Math.max(0, K.roll - dt); K.burst = Math.max(0, K.burst - dt); K.edge = Math.max(0, K.edge - dt * 1.5);
  purgeFlush = Math.max(0, purgeFlush - dt);
  const purges = S.stats?.purges || 0;
  if (purges > lastPurges) purgeFlush = .19;
  lastPurges = purges;
  const intruding = F.view.state === 'intrude' && F.view.ch === ch;
  const fake = F.view.fakeCh === ch && F.view.fakeT > 0;
  const surge = S.surgeT > 0, drop = surge || S.breaker || S.blackout;
  const annPose = K.annPose(F.ann, ch);
  const choPose = ch === 6 && F.cho.stage >= 2 ? F.cho.stage : 0;
  const creature = annPose + choPose * 8 + (intruding ? 32 : 0)+(ch===2&&F.ed?.stage===1||ch===5&&F.ed?.stage===2?64:0)+(ch===7&&F.sil?.active?128:0);
  const backend = cameraBackend();
  const now = performance.now();
  // Frame rate does not extend the physical signal reacquisition window.
  if (drop || S.monAnim < .20) syncUntil = 0;
  else if (signalChannel !== -1 && (signalChannel !== ch || signalBackend !== backend)) syncUntil = now + 120;
  signalChannel = ch; signalBackend = backend;
  const syncing = now < syncUntil;
  const signalMode = drop ? 'outage' : syncing ? 'sync' : 'live';
  noteSignal(signalMode);
  if (drop || syncing) {
    if (drop) {
      x.fillStyle = '#0b1216'; x.fillRect(0, 0, W, H);
      label(x, DE.t('НЕТ СИГНАЛА'), surge ? '#e2a98c' : '#a8ada5');
    } else {
      synchronize(x, t);
      if (lastCh !== ch) updateFeed(dt, t, ch, S, F, annPose, creature);
    }
    updateHUD(dt, S, ch, false, drop ? 8 : 29);
    return;
  }

  const roll = Math.min(1, K.roll / .32);
  const noise = .017 + roll * .24 + K.burst * .17 + (fake ? .062 : 0);
  const signal = 100 * (1 - noise * 1.78 - (intruding ? .29 + Math.sin(t * 28) * .14 : 0));
  updateFeed(dt, t, ch, S, F, annPose, creature);
  // Context loss can happen inside draw, after the signal state above was sampled.
  if (lastBackend !== signalBackend) {
    signalBackend = lastBackend; syncUntil = performance.now() + 120;
    noteSignal('sync'); synchronize(x, t); updateHUD(dt, S, ch, false, 29);
    return;
  }
  if (roll > .09) {
    const d = Math.round(H * roll * roll);
    x.drawImage(raw, 0, d, W, H);x.drawImage(raw, 0, d - H, W, H);
    x.fillStyle = '#becbc18f';x.fillRect(0, d, W, 1 + roll * 5);
    x.fillStyle = '#050d1355';x.fillRect(0, d - 2 - roll * 10, W, 6 + roll * 7);
  } else x.drawImage(raw, 0, 0, W, H);

  if (!safe) {
    interference(x, t, Math.max(roll, K.burst, fake ? .43 : 0, purgeFlush), ch, fake);
    x.globalAlpha = Math.min(.74, noise * (DE.quality && DE.quality.grain === false ? .62 : 1));
    x.drawImage(grain[(t * 23 | 0) % grain.length], -7, -5, W + 14, H + 10);
    x.globalAlpha = 1;
    const bandY = (t * 35 - 65) % (H + 75);
    const band = x.createLinearGradient(0, bandY, 0, bandY + 61);
    band.addColorStop(0, '#111f1c00');band.addColorStop(.52, '#02100f2c');band.addColorStop(1, '#111f1c00');
    x.fillStyle = band;x.fillRect(0, bandY, W, 61);
    x.drawImage(scan, 0, 0);x.drawImage(vignette, 0, 0);
  }
  if (intruding) appear(x, F.view.t / Math.max(.01, F.view.limit), S.purgeProg,t);
  if(ch===7&&F.sil?.active&&S.clockDisturb>0){
    x.strokeStyle='#dbebe8a0';x.lineWidth=2;
    for(let i=0;i<3;i++){const y=(t*51+i*32)%H;x.strokeRect(2,y,W-4,2);}
  }
  if (K.edge > 0) {
    x.strokeStyle = `rgba(209,108,73,${K.edge * .77})`;x.lineWidth = 3 + K.edge * 3;x.strokeRect(3, 3, W - 6, H - 6);
  }
  updateHUD(dt, S, ch, intruding, signal);
};
})();
