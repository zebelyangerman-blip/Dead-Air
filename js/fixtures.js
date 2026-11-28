/* Original production models for Volna-9. Dimensions are in metres. */
(function () {
'use strict';
const DE = window.DE;
const P = DE._W, T = P.T;
const { box, pln, cyl, mat } = P;
const outlines = new Map();

function outline(w, h, r) {
 const s = new T.Shape(), x = -w / 2, y = -h / 2;
 s.moveTo(x + r, y);
 s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
 s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
 s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
 s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
 return s;
}

function housing(w, h, d, r, material, x, y, z, parent, opening) {
 const key = [w, h, d, r, opening].join('/');
 if (!outlines.has(key)) {
  const s = outline(w, h, r);
  if (opening) s.holes.push(outline(opening[0], opening[1], opening[2]));
  const edge = Math.min(.014, r / 3);
  const geo = new T.ExtrudeGeometry(s, {
   depth: d, bevelEnabled: true, bevelThickness: edge, bevelSize: edge,
   bevelSegments: 2, curveSegments: 5
  });
  geo.translate(0, 0, -d / 2);
  outlines.set(key, geo);
 }
 const part = new T.Mesh(outlines.get(key), material);
 part.position.set(x, y, z);
 part.castShadow = part.receiveShadow = true;
 parent.add(part);
 return part;
}

function group(x, y, z, parent = P.scene) {
 const root = new T.Group(); root.position.set(x, y, z); parent.add(root); return root;
}

function wire(points, radius, material, parent = P.scene) {
 const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
 const mesh = new T.Mesh(new T.TubeGeometry(curve, points.length * 5, radius, 6), material);
 parent.add(mesh);
 return mesh;
}

function instances(parts, material, parent, casts = false) {
 const mesh = new T.InstancedMesh(P.geo.box, material, parts.length);
 const dummy = new T.Object3D();
 parts.forEach(([x, y, z, w, h, d, rx = 0, rz = 0], i) => {
  dummy.position.set(x, y, z); dummy.rotation.set(rx, 0, rz);
  dummy.scale.set(w, h, d); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
 });
 mesh.castShadow = casts; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}

const pigment = (color, roughness = .55, metalness = .05) => mat({ color, roughness, metalness });
const lit = (color, intensity) => mat({ color, emissive: color, emissiveIntensity: intensity });

function decalPaint(w,h,rows,paper,ink) {
 return ctx=>{
  ctx.fillStyle = paper; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = ink; ctx.globalAlpha = .65; ctx.strokeRect(5, 5, w - 10, h - 10);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  rows.forEach(([line, size, y]) => {
   ctx.font = `bold ${size}px Arial`; ctx.fillStyle = ink; ctx.globalAlpha = .95;
   ctx.fillText(line, w / 2, y, w - 20);
  });
  ctx.globalAlpha = 1; P.speckle(ctx, w, h, 180, .16);
 };
}
function decal(id,w,h,rows,paper,ink){
 return P.ctex(id,w,h,decalPaint(w,h,rows,paper,ink));
}
function instrumentLabel(id,w,h,rows,paper,ink,roughness){
 const draw=decalPaint(w,h,rows,paper,ink),map=P.ctex(id,w,h,draw);
 return P.highMaterial(mat({map,roughness}),['map'],()=>({
  map:P.highTexture(map,w*2,h*2,ctx=>{ctx.scale(2,2);draw(ctx);})
 }));
}

function curveGlass() {
 const geo = new T.PlaneGeometry(.45, .304, 28, 20);
 const pos = geo.attributes.position, uv = geo.attributes.uv;
 for (let i = 0; i < pos.count; i++) {
  const a = uv.getX(i) * 2 - 1, b = uv.getY(i) * 2 - 1;
  pos.setXYZ(i, pos.getX(i) * (1 - .043 * Math.pow(b, 8)),
   pos.getY(i) * (1 - .07 * Math.pow(a, 8)), .024 - (a * a + b * b) * .013);
 }
 geo.computeVertexNormals(); return geo;
}

P.buildConsole = function (desktop, screens) {
 const dark = pigment(0x171b1b, .77), trim = mat({map:P.surface('faceplate','#424b4d'),roughness:.57,metalness:.26});
 const beige = mat({ map: P.surface('bakelite', '#988c74'), roughness: .65, metalness: .09 });
 const rubber = pigment(0x171b1b, .82), glass = curveGlass();
 const desk = group(0, .76, -.92);
 const top = housing(3.55, 1.17, .062, .055, desktop, 0, 0, 0, desk);
 top.rotation.x = -Math.PI / 2;
 box(3.49, .045, .04, trim, 0, -.045, .58, desk, true);
 for (const side of [-1, 1]) {
  box(.09, .72, .97, dark, side * 1.62, -.4, -.015, desk, true);
  box(.13, .055, 1.07, trim, side * 1.62, -.72, .015, desk, true);
 }
 box(3.2, .37, .075, dark, 0, -.27, -.39, desk);
 for (const [index, spec] of screens.entries()) {
  const [x, y, z, tex, yaw, size] = spec;
  const crt = group(x, y, z); crt.rotation.y = yaw; crt.scale.setScalar(size);
  const body = housing(.59, .42, .34, .043, index === 1 ? beige : trim, 0, 0, -.035, crt);
  housing(.51, .36, .027, .048, dark, -.016, .008, .152, crt, [.459, .314, .037]);
  const sm = mat({ color: 0x111918, emissive: 0xd9fbf4, emissiveMap: tex, emissiveIntensity: .85, roughness: .38 });
  const screen = new T.Mesh(glass, sm); screen.position.set(-.016, .008, .16); crt.add(screen);
  P.monGlowMats.push(sm); P.monScreens.push({ mat: sm, base: tex });
  P.regHot(body, 'monitor', 'МОНИТОР НАБЛЮДЕНИЯ [SPACE]');
  P.regHot(screen, 'monitor', 'МОНИТОР НАБЛЮДЕНИЯ [SPACE]');
  // Register the final material used by the actual glass.
  P.monGlowMats[P.monGlowMats.length - 1] = screen.material;
  P.monScreens[P.monScreens.length - 1].mat = screen.material;
  const foot = housing(.44, .26, .032, .025, rubber, 0, -.241, -.015, crt);
  foot.rotation.x = -Math.PI / 2;
  instances(Array.from({ length: 7 }, (_, i) => [.235, -.105 + i * .025, .153, .031, .008, .012]), rubber, crt);
  box(.015, .01, .009, lit(index === 1 ? 0xffaf52 : 0x72d6ab, 1.35), .235, -.151, .155, crt);
  const tag = mat({map: decal('crt-id-' + index, 192, 40,
   [[['ТК-210 / RF-1','ВОЛНА · ЦВЕТ','ОСЦИЛЛОГРАФ'][index], 19, 21]], '#283334', '#c2b6a0'), roughness: .75});
  pln(.163, .034, tag, -.154, -.174, .163, crt);
  if(index===1){
   const note=P.localizedTexture('kovach-sticky',768,296,(ctx,w,h)=>{
    ctx.scale(2,2);const width=w/2,height=h/2;
    P.notePaper(ctx,width,height,['#dfcea0','#b7a171'],12907);
    ctx.fillStyle='rgba(122,89,43,.14)';ctx.fillRect(0,0,width,10);
    ctx.fillStyle='#35271e';ctx.font='italic 600 27px Arial,sans-serif';
    const lines=DE.save.lang==='en'
     ?['Fan rattles. Leave it alone.','Turn it off and you hear them','breathing behind the door.']
     :['Кулер гремит, но не ломай.','Без него слышно, как они','дышат за дверью.'];
    for(const [i,line] of lines.entries()){
     ctx.fillText(line,15,37+i*37,width-30);
    }
    ctx.font='italic bold 25px Georgia,serif';ctx.textAlign='right';
    ctx.fillText(DE.save.lang==='en'?'R.K.':'Р.К.',width-17,113);
   });
   const sticky=pln(.258,.101,mat({map:note,roughness:1}),.195,-.211,.181,crt);
   sticky.rotation.z=-.11;P.regHot(sticky,'memo','ЗАПИСКА КОВАЧА');
  }
  wire([[.15,-.12,-.17],[.19,-.22,-.31],[.31,-.25,-.45]], .012, rubber, crt);
 }

 const root = group(.05, .823, -.54);
 root.rotation.x = -Math.PI / 2 + .13;
 housing(1.88, .49, .065, .033, trim, 0, 0, 0, root);
 const paintMixer=(ctx,w,h)=>{
  const finish=ctx.createLinearGradient(0,0,0,h);
  finish.addColorStop(0,'#353b3b');finish.addColorStop(.52,'#303634');finish.addColorStop(1,'#262b2c');
  ctx.fillStyle=finish;ctx.fillRect(0,0,w,h);
  ctx.strokeStyle='#a09b82';ctx.strokeRect(7,7,w-14,h-14);
  ctx.font = 'bold 15px monospace'; ctx.fillStyle = '#cfbfa1';
  for (let i = 0; i < 8; i++) {
   const x = 27 + i * 76;
   ctx.fillText(['ПГМ','ПТС','РЕЗ','ВМ1','ВМ2','ТК1','ТК2','ЗАП'][i], x + 16, 28);
   ctx.strokeStyle = '#7d8069'; ctx.strokeRect(x - 1, 37, 74, 208);
   ctx.fillStyle='#a49980';
   for (let j = 0; j < 10; j++) {
    const y=143+j*9;ctx.fillRect(x+21,y,j%3?4:9,1);ctx.fillRect(x+45,y,j%3?4:9,1);
   }
   ctx.fillStyle='#c8c2ac';ctx.font='9px monospace';ctx.fillText('0',x+50,147);ctx.fillText('–20',x+50,202);ctx.font='bold 15px monospace';
  }
  ctx.font='bold 19px monospace';ctx.fillText('ПВ-08  /  ТРАКТ',666,29);
  ctx.font='12px monospace';ctx.fillText('КОНТРОЛЬНОЕ ПРОСЛУШИВАНИЕ',666,153);
  for (const [i,label] of ['КН. А','КН. Б','ПГМ','ЗАП.'].entries()) ctx.fillText(label,668+i*57,236);
  P.speckle(ctx,w,h,1400,.22);
 };
 const face=P.ctex('mixer-face',960,256,paintMixer);
 const mixer=P.highMaterial(mat({map:face,roughness:.72}),['map'],()=>({
  map:P.highTexture(face,1024,768,ctx=>{ctx.scale(1024/960,3);paintMixer(ctx,960,256);})
 }));
 pln(1.85,.46,mixer,0,0,.046,root);
 const caps = [], tracks = [], keys = [];
 for (let i = 0; i < 8; i++) {
  const x = -.825 + i * .147;
  for (const y of [.116, .063]) {
   const knob = cyl(.015,.019,.026, dark, x,y,.058,root,12); knob.rotation.x = Math.PI/2;
   caps.push([x,.007+y,.076,.006,.013,.003]);
  }
  tracks.push([x,-.118,.05,.012,.145,.006]);
  caps.push([x,-.137+Math.sin(i*3)*.043,.055,.046,.025,.022]);
  keys.push([x,-.013,.048,.048,.025,.017]);
 }
 instances(tracks, rubber, root); instances(caps, beige, root); instances(keys, trim, root);
 for (let i=0;i<4;i++) box(.07,.04,.02,lit([0x604731,0x887044,0x427763,0x813c2d][i],.25),.41+i*.111,-.138,.058,root);
 P.meterNeedles=[];
 const dial=meterTexture();
 P.meterFace=mat({map:dial,emissiveMap:dial,emissive:0xd38b4d,emissiveIntensity:.36,roughness:.59});
 for(let i=0;i<2;i++){
  const x=.49+i*.235;
  housing(.218,.146,.018,.013,dark,x,.066,.052,root);
  pln(.192,.126,P.meterFace,x,.066,.069,root);
  const needle=group(x,.022,.073,root);
  box(.004,.089,.004,lit(0x9e502e,.28),0,.043,0,needle);
  P.meterNeedles.push(needle);
 }
 instances([[-.905,-.211,.05,.013,.013,.01],[-.905,.211,.05,.013,.013,.01],[.905,-.211,.05,.013,.013,.01],[.905,.211,.05,.013,.013,.01]],beige,root);
 P.monGlow = new T.PointLight(0x85bac9, 1.05, 3.9, 2);
 P.monGlow.position.set(-.13, 1.25, -.32); P.scene.add(P.monGlow);
};

function meterTexture(){
 return P.ctex('vu-meter',256,144,(ctx,w,h)=>{
  const glass=ctx.createLinearGradient(0,0,0,h);glass.addColorStop(0,'#7b7253');glass.addColorStop(.24,'#d4c195');glass.addColorStop(1,'#a98454');
  ctx.fillStyle=glass;ctx.fillRect(0,0,w,h);ctx.lineWidth=2;ctx.strokeStyle='#252622';
  ctx.beginPath();ctx.arc(w/2,119,90,-2.45,-.69);ctx.stroke();
  ctx.beginPath();ctx.strokeStyle='#8f3928';ctx.lineWidth=5;ctx.arc(w/2,119,90,-1.13,-.69);ctx.stroke();
  ctx.font='13px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#362a23';
  for(let i=0;i<11;i++){
   const a=-2.45+i*.176;ctx.strokeStyle=i>=8?'#8f3928':'#292821';ctx.lineWidth=i%2===0?2:1;
   ctx.beginPath();ctx.moveTo(128+88*Math.cos(a),119+88*Math.sin(a));ctx.lineTo(128+(i%2?96:101)*Math.cos(a),119+(i%2?96:101)*Math.sin(a));ctx.stroke();
   if(i%2===0)ctx.fillText(['−20','−10','−5','0','+1','+3'][i/2],128+113*Math.cos(a),119+113*Math.sin(a));
  }
  ctx.fillText('dB',128,77);P.speckle(ctx,w,h,550,.17);
 });
}

P.buildRack = function () {
 const frame = pigment(0x273339,.53,.38), steel = mat({map:P.surface('steel','#465359'),roughness:.56,metalness:.32});
 const black = pigment(0x14191b,.82), ivory = pigment(0x9f977c,.69), copper = pigment(0x664f28,.58,.35);
 const rack = group(3.23, 1.18, .87); rack.rotation.y = -Math.PI/2;
 for (const x of [-.34,.34]) box(.058,2.26,.43,steel,x,0,-.03,rack,true);
 for (const y of [-1.105,1.105]) box(.71,.06,.43,steel,0,y,-.03,rack,true);
 box(.63,2.16,.04,black,0,0,-.22,rack);
 const ventSlots = [], screws = [], indicators = [[],[],[]];
 P.rackIndicators = [lit(0x68b88b,.56),lit(0xcd9b43,.40),lit(0xba4738,.12)];
 const labels=['БЛОК ПИТАНИЯ','РЕЗЕРВ','ВХОД СТУДИИ','ЗАПИСЬ Б','НЕСУЩАЯ','РАЗВЁРТКА','КОММУТАТОР','ТЕСТ'];
 const nameplates=P.ctex('rack-nameplates',256,1024,(ctx,w,h)=>{
  for(const [i,name] of labels.entries()){
   const y=62+i*128;ctx.fillStyle='#968873';ctx.fillRect(52,y,w-69,24);
   ctx.fillStyle='#252a28';ctx.font='bold 20px monospace';ctx.fillText(name,59,y+18,w-83);
  }
  P.speckle(ctx,w,h,500,.12);
 });
 for (let i=0;i<8;i++) {
  const y=.93-i*.265;
  box(.64,.234,.04,i%3===0 ? steel : frame,0,y,.16,rack,true);
  for (const x of [-.283,.283]) for (const dy of [-.081,.081]) screws.push([x,y+dy,.188,.019,.015,.007]);
  for (let j=0;j<8;j++) ventSlots.push([-.205+j*.039,y-.042,.186,.019,.070,.005]);
  for(let j=0;j<3;j++)indicators[j].push([.112+j*.045,y-.026,.193,.019,.014,.014]);
 }
 pln(.32,2.12,mat({map:nameplates,transparent:true,alphaTest:.3,roughness:.79}),.127,.057,.185,rack);
 instances(ventSlots,black,rack); instances(screws,copper,rack);
 for(const [i,parts] of indicators.entries())instances(parts,P.rackIndicators[i],rack);
 for (let i=0;i<5;i++) {
  const x=-.25+i*.115;
  wire([[x,.81,.19],[x+.04,.58,.34],[x-.05,.07,.33],[x+.11,-.32,.19]],.012,
   i%2 ? copper : black, rack);
 }
 P.rackGlow=P.addGlow(0x4e9f86,.48,2.98,1.4,.9);
 P.rackL=new T.PointLight(0x79b59c,.35,3,2); P.rackL.position.set(2.78,1.48,.92);P.scene.add(P.rackL);

 const deck = group(2.94,1.23,-1.49); deck.rotation.y=-.58;
 const body = housing(.86,.54,.19,.035,steel,0,0,0,deck);
 P.regHot(body,'reels','МАГНИТОФОН');
 housing(.80,.46,.035,.022,frame,0,0,.119,deck);
 const aluminum = pigment(0x8f9790,.38,.54);
 for (const [i,x] of [-.223,.223].entries()) {
  const axis=group(x,.093,.154,deck);
  axis.rotation.y=Math.PI/2;
  const rotor=group(0,0,0,axis);
  const ring = new T.Mesh(new T.TorusGeometry(.148,.011,8,34), aluminum);
  ring.rotation.y=Math.PI/2; rotor.add(ring);
  const spool=cyl(i?.088:.116,i?.088:.116,.046,black,-.009,0,0,rotor,32);spool.rotation.z=Math.PI/2;
  const hub=cyl(.027,.032,.058,aluminum,.011,0,0,rotor,16);hub.rotation.z=Math.PI/2;
  for(let j=0;j<3;j++) {
   const spoke=group(0,0,0,rotor);spoke.rotation.x=j*Math.PI*2/3;
   box(.013,.127,.031,aluminum,.013,.078,0,spoke);
  }
  P.reels.push(rotor);
 }
 wire([[-.23,-.024,.175],[-.207,-.115,.177],[-.08,-.141,.18],[.07,-.141,.18],[.20,-.10,.177],[.23,-.024,.175]],.006,copper,deck);
 const meter=instrumentLabel('tape-meter',256,64,[['ЗАПИСЬ Б  ·  06:12',24,21],['КОНТРОЛЬНАЯ КОПИЯ',18,47]],'#a99868','#30291e',.6);
 pln(.31,.071,meter,.215,-.17,.157,deck);
 for(let j=0;j<4;j++)box(.057,.028,.018,j===2?copper:ivory,-.29+j*.07,-.177,.151,deck);
 P.tapeLamp=lit(0xd67339,.04);box(.034,.018,.008,P.tapeLamp,.352,.018,.154,deck);
 P.reverseLamp=lit(0xd68632,.06);
 housing(.030,.020,.009,.005,P.reverseLamp,.312,-.107,.166,deck);
 const reverse=decal('reverse-label',256,55,[['ОБРАТНЫЙ ХОД',25,34]],'#645b48','#f0d9a8');
 pln(.132,.027,mat({map:reverse,roughness:.7}),.233,-.109,.164,deck);
 const switchPanel=group(.294,-.187,.167,deck);
 housing(.121,.078,.020,.009,black,0,0,0,switchPanel);
 P.copyCover=group(0,.032,.022,switchPanel);
 const cover=box(.118,.065,.022,pigment(0x493127,.66),0,-.030,0,P.copyCover);
 P.regHot(cover,'copy-b','ПЛОМБА · КОНТУР Б');
 const coverTag=instrumentLabel('copy-seal',256,76,[['КОПИЯ Б',44,45]],'#9f895e','#211d16',.74);
 pln(.105,.033,coverTag,0,-.030,.013,P.copyCover);
 P.copySeal=box(.020,.066,.004,pigment(0xd78e5d,.74),.042,-.025,.014,P.copyCover);
 P.copySwitch=group(0,-.010,.020,switchPanel);
 const switchGrip=box(.025,.039,.023,copper,0,0,.012,P.copySwitch);
 P.regHot(switchGrip,'copy-b','КОПИЯ Б');
 P.copyLamp=lit(0xd79544,.018);
 pln(.049,.020,P.copyLamp,.036,.021,.014,switchPanel);
 const stop=housing(.124,.052,.021,.009,pigment(0x682820,.52),-.196,-.171,.187,deck);
 const label=instrumentLabel('demagnetise',252,60,[['СТОП / ДЕМАГ',25,34]],'#a17b61','#241b14',.8);
 pln(.123,.029,label,-.196,-.171,.202,deck);
 P.regHot(stop,'demag','СТОП / ДЕМАГ · УДЕРЖИВАТЬ');
 P.tapeCounterTex=P.ctex('counter-value',192,48,(x,w,h)=>{x.fillStyle='#22231d';x.fillRect(0,0,w,h);});
 P.tapeCounterCtx=P.tapeCounterTex.image.getContext('2d');
 P.tapeCounterFace=mat({map:P.tapeCounterTex,emissiveMap:P.tapeCounterTex,emissive:0xd5ba8d,emissiveIntensity:.47,roughness:.47});
 pln(.128,.039,P.tapeCounterFace,-.266,-.108,.165,deck);
 const ribbonMat=mat({color:0x160e0a,roughness:.22,metalness:.25,side:T.DoubleSide});
 const path=new T.CatmullRomCurve3([[3.24,.03,-.85],[2.89,.034,-.66],[2.57,.035,-.84],[2.14,.041,-.52],[1.95,.041,-.35]].map(v=>new T.Vector3(...v)));
 P.editorTape=new T.Mesh(new T.TubeGeometry(path,38,.016,4),ribbonMat);
 P.editorTape.scale.y=.48;P.editorTape.visible=false;P.scene.add(P.editorTape);
};

P.buildContourProps=function(){
 const steel=mat({map:P.surface('orbita-shell','#536257'),roughness:.52,metalness:.39});
 const cage=pigment(0x8e9585,.45,.58), rubber=pigment(0x252a27,.9);
 const stand=mat({map:P.surface('rack-worktop','#635848'),roughness:.77});
 box(.68,.068,.56,stand,2.73,.767,.32,null,true);
 for(const z of [.10,.54])box(.055,.73,.055,steel,2.96,.37,z,null,true);
 const fan=group(2.77,.79,.33);fan.rotation.y=-1.22;
 const base=housing(.45,.34,.06,.04,steel,0,.034,-.015,fan);base.rotation.x=-Math.PI/2;
 box(.085,.29,.08,steel,0,.205,-.041,fan,true);
 const motor=cyl(.129,.142,.15,steel,0,.46,-.085,fan,29);motor.rotation.x=Math.PI/2;
 const axial=cyl(.090,.083,.145,cage,0,.46,-.011,fan,25);axial.rotation.x=Math.PI/2;
 const face=group(0,.46,0,fan);P.orbitaRotor=group(0,0,0,face);
 for(let i=0;i<4;i++){
  const arm=group(0,0,0,P.orbitaRotor);arm.rotation.z=i*Math.PI/2;
  const wing=housing(.131,.171,.022,.03,steel,.035,.127,.036,arm);
  wing.rotation.z=-.49;wing.rotation.y=-.32;
 }
 P.orbitaBlur=new T.Mesh(new T.CircleGeometry(.215,32),new T.MeshBasicMaterial({
  color:0xc9d6bc,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending
 }));
 P.orbitaBlur.position.z=.062;face.add(P.orbitaBlur);
 for(const [r,z] of [[.245,-.033],[.251,.045],[.223,.105],[.171,.125],[.106,.136]]){
  const ring=new T.Mesh(new T.TorusGeometry(r,r>.2?.007:.004,6,42),cage);
  ring.position.z=z;face.add(ring);
 }
 const spokes=new T.InstancedMesh(new T.CylinderGeometry(.0035,.0035,1,5),cage,32);
 const axis=new T.Vector3(0,1,0),matrix=new T.Object3D();
 for(let i=0;i<32;i++){
  const a=i*Math.PI*2/32;
  const point=(r,z)=>new T.Vector3(Math.sin(a)*r,Math.cos(a)*r,z);
  const start=point(i<24?.062:.239,i<24?.141:-.031),end=point(i<24?.247:.226,i<24?.045:.107);
  const direction=end.clone().sub(start);
  matrix.position.copy(start).addScaledVector(direction,.5);
  matrix.quaternion.setFromUnitVectors(axis,direction.clone().normalize());
  matrix.scale.set(1,direction.length(),1);matrix.updateMatrix();spokes.setMatrixAt(i,matrix.matrix);
 }
 face.add(spokes);
 const badge=cyl(.061,.063,.015,rubber,0,0,.142,face,25);badge.rotation.x=Math.PI/2;
 const plate=instrumentLabel('orbita-plate',272,64,[['ОРБИТА–2',37,36]],'#a3977d','#332f28',.65);
 pln(.132,.034,plate,0,0,.152,face);
 P.fanSwitch=box(.054,.027,.062,lit(0x4b9f66,.6),.144,.081,.083,fan);
 P.regHot(P.fanSwitch,'fan','ОРБИТА-2 · ПИТАНИЕ [F]');
 P.fanHeat=lit(0xbc421e,.05);box(.027,.012,.027,P.fanHeat,-.143,.076,.078,fan);

 const breaker=group(3.474,1.55,-.37);breaker.rotation.y=-Math.PI/2;
 const iron=P.detailSurface(mat({map:P.surface('power-box','#484d40'),roughness:.59,metalness:.36}),'breaker',.004,1024,768);
 housing(.42,.47,.126,.033,iron,0,0,0,breaker);
 housing(.284,.266,.036,.019,rubber,0,-.035,.068,breaker);
 const handle=group(0,-.017,.09,breaker);P.breakerLever=handle;
 const grip=housing(.132,.155,.065,.017,pigment(0x6b3529,.47),0,0,.017,handle);
 P.regHot(grip,'breaker','АВТОМАТ · ВЕРНУТЬ РЫЧАГ [B]');
 const tag=instrumentLabel('breaker-id',320,92,[['ЩИТ 02  ·  220 В',26,32],['АВТОМАТ ВХОДА',22,69]],'#aba177','#2c2720',.73);
 pln(.296,.085,tag,0,.14,.080,breaker);
 P.busLamp=lit(0xd42919,.035);
 housing(.057,.031,.017,.008,P.busLamp,.125,.056,.084,breaker);
 const busTag=decal('bus-alarm',280,65,[['АВАРИЯ ШИНЫ',32,41]],'#53483f','#e9c9a0');
 pln(.150,.032,mat({map:busTag,roughness:.73}),.013,.057,.095,breaker);
 for(const x of [-.158,.158])for(const y of [-.192,.192]){
  const bolt=cyl(.010,.011,.011,cage,x,y,.071,breaker,8);bolt.rotation.x=Math.PI/2;
 }
 const book=group(.69,.812,-.52);book.rotation.y=-.14;
 const cover=mat({map:P.surface('journal-cloth','#45342a'),roughness:.96});
 const coverTop=box(.35,.016,.259,cover,0,.035,0,book,true);
 box(.344,.012,.256,cover,0,.005,0,book);
 box(.328,.022,.248,pigment(0xbab093,.92),.003,.020,.001,book);
 box(.025,.042,.26,cover,-.166,.020,0,book);
 const bookTag=decal('engineers-book',300,190,[['ВОЛНА–9',28,36],['ЖУРНАЛ',43,89],['ДЕЖУРНОГО',31,124],['1996  /  № 02',21,162]],'#ad9b72','#302c24');
 pln(.171,.11,mat({map:bookTag,roughness:1}),.015,.044,.002,book,-Math.PI/2);
 P.regHot(coverTop,'journal','ЖУРНАЛ ДЕЖУРНОГО [J]');
 P.introCassette=group(.66,.864,-.36);
 P.introCassette.rotation.y=-.22;P.introCassette.visible=false;
 const tape=housing(.157,.102,.023,.011,rubber,0,0,0,P.introCassette);
 tape.rotation.x=-Math.PI/2;P.regHot(tape,'intro-tape','ДЛЯ ВОРОНОВА');
 const tapeNote=decal('voronov-tape',332,105,[['ДЛЯ ВОРОНОВА',34,44],['23:50 · Р. КОВАЧ',23,79]],'#a99873','#302a24');
 pln(.138,.055,mat({map:tapeNote,roughness:.83}),0,.015,-.005,P.introCassette,-Math.PI/2);
 for(const x of [-.033,.033]){
  const spool=cyl(.012,.012,.004,steel,x,.015,.027,P.introCassette,12);
  spool.castShadow=false;
 }
 P.introCassetteLed=lit(0xd74532,.4);
 box(.013,.004,.010,P.introCassetteLed,.057,.015,-.04,P.introCassette);
};

P.buildStationCoat=function(){
 const source=P.creatures.sil,coat=P.stationCoat=group(-3.405,1.43,.773);
 coat.rotation.y=Math.PI/2;
 const garment=source.body.clone(false);
 garment.position.set(0,0,.029);
 for(const child of source.body.children)if(child!==source.head)garment.add(child.clone(true));
 coat.add(garment);
 const wood=mat({map:P.surface('coat-hook','#6c533b'),roughness:.83});
 const steel=pigment(0x303936,.52,.42);
 box(.61,.092,.04,wood,0,.554,-.017,coat);
 wire([[0,.55,.009],[0,.59,.064],[0,.567,.079],[0,.532,.074]],.010,steel,coat);
 wire([[-.204,.429,.036],[-.122,.492,.062],[0,.53,.066],[.124,.495,.062],[.207,.429,.04]],.014,wood,coat);
};

P.buildShutter = function (wallMetal) {
 const trim=mat({map:P.surface('door-trim','#524f44'),roughness:.71,metalness:.38});
 const steel=pigment(0x6e7268,.58,.35),dark=pigment(0x232b2a,.82);
 for (const z of [-1.197,-.004]) {
  box(.17,2.47,.115,trim,-3.48,1.225,z,P.scene,true);
  box(.025,2.39,.044,dark,-3.386,1.196,z,P.scene,true);
 }
 box(.34,.365,1.40,trim,-3.45,2.63,-.6,P.scene,true);
 box(.215,.371,1.247,dark,-3.456,2.986,-.6,P.scene,true);
 box(.023,.073,.962,trim,-3.336,2.95,-.6);
 const rollEnds=[[-3.317,3.106,-.088],[-3.317,3.106,-1.108],[-3.317,2.857,-.088],[-3.317,2.857,-1.108]];
 instances(rollEnds.map(p=>[...p,.024,.028,.032]),steel,P.scene);
 const warning=decal('shutter-mark',512,100,[['ПРОТИВОПОЖАРНАЯ ЗАСЛОНКА',26,33],['РУЧНОЙ ПРИВОД · Ш-02',19,69]],'#97834f','#242318');
 pln(1.14,.197,mat({map:warning,roughness:.74}),-3.269,2.64,-.6,P.scene,0,Math.PI/2);
 P.shutter=group(-3.482,3.56,-.6);
 const slats=[],seams=[],rivets=[];
 for(let i=0;i<19;i++) {
  const y=-1.13+i*.125;
  slats.push([0,y,0,.08,.118,1.205]);
  seams.push([.045,y-.054,0,.018,.016,1.18]);
  for(const z of [-.535,.535])rivets.push([.044,y+.025,z,.012,.022,.024]);
 }
 instances(slats,wallMetal,P.shutter,true);instances(seams,dark,P.shutter);
 instances(rivets,steel,P.shutter);
 box(.12,.10,1.2,steel,.012,-1.145,0,P.shutter,true);
 const hazard = P.ctex('threshold-chevron',768,48,(ctx,w,h)=>{
  ctx.fillStyle='#493b2a';ctx.fillRect(0,0,w,h);ctx.fillStyle='#9c8045';
  for(let x=-30;x<w;x+=51){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+24,0);ctx.lineTo(x+53,h);ctx.lineTo(x+29,h);ctx.fill();}
  P.speckle(ctx,w,h,550,.42);
 });
 const hazardMat=mat({map:hazard,roughness:.74,metalness:.18});
 pln(1.15,.055,hazardMat,.077,-1.149,0,P.shutter,0,Math.PI/2);
 box(.18,.028,1.14,dark,-3.48,.015,-.602,P.scene,true);
 const controls=group(-3.431,1.37,.317);controls.rotation.y=Math.PI/2;
 const panel=housing(.185,.32,.037,.014,trim,0,0,0,controls);
 P.doorLedG=box(.051,.047,.016,lit(0x80ce9b,.9),-.014,.071,.033,controls);
 P.doorLedR=box(.051,.047,.016,lit(0xd45b3e,.1),-.014,-.069,.033,controls);
 P.doorTravel=lit(0xe7ad50,.03);box(.014,.126,.013,P.doorTravel,.057,.004,.032,controls);
 pln(.128,.247,mat({map:decal('fire-shutter-controls',192,256,[['Ш-02',36,23],['ОТКР.',27,95],['ЗАКР.',27,235]],'#aaa086','#3c382f'),roughness:.7}),-.014,.005,.025,controls);
 for(const mesh of [panel,P.doorLedG,P.doorLedR])P.regHot(mesh,'door','ЗАСЛОНКА [Q]');
};

P.buildVent=function () {
 const metal=pigment(0x556062,.51,.42), black=pigment(0x0b1416,.9), edge=pigment(0x333c3a,.74,.25);
 P.ventGrp=group(3.44,2.55,.4);
 const panel=group(-.045,0,0,P.ventGrp);panel.rotation.y=-Math.PI/2;
 P.ventAlarm=lit(0xcf3220,.02);
 housing(.040,.024,.011,.008,P.ventAlarm,.302,.220,.066,panel);
 housing(.81,.54,.075,.043,metal,0,0,.003,panel,[.70,.42,.038]);
 box(.69,.414,.025,black,0,0,-.145,panel);
 P.ventFan=group(-.035,0,0,P.ventGrp);
 const fan=group(0,0,0,P.ventFan);fan.rotation.y=-Math.PI/2;
 const hub=cyl(.046,.05,.045,metal,0,0,0,fan,16);hub.rotation.x=Math.PI/2;
 for(let i=0;i<6;i++) {
  const arm=group(0,0,0,fan);arm.rotation.z=i*Math.PI/3;
  const blade=housing(.104,.133,.021,.023,edge,.043,.1,0,arm);blade.rotation.z=-.38;blade.rotation.y=-.38;
 }
 instances(Array.from({length:6},(_,i)=>[0,-.181+i*.072,.076,.712,.021,.045,-.32]),metal,panel);
};

P.buildPhone=function () {
 const bodyMat=mat({map:P.surface('telephone','#332c29'),roughness:.48}), sole=pigment(0x151615,.74);
 const ivory=pigment(0x9c9280,.66), stripe=pigment(0x544239,.62);
 const phone=group(-1.445,.803,-.53);phone.rotation.y=.19;
 const base=group(0,.023,0,phone);base.rotation.x=-Math.PI/2;
 const body=housing(.306,.247,.065,.045,bodyMat,0,0,0,base);
 P.regHot(body,'phone','ТЕЛЕФОН');
 housing(.285,.223,.02,.03,sole,0,0,-.036,base);
 const receiver=group(-.073,.079,-.009,phone);receiver.rotation.y=-.27;
 const handle=housing(.074,.188,.036,.026,bodyMat,0,0,0,receiver);handle.rotation.x=-Math.PI/2;
 for(const z of [-.08,.08]) {
  const pad=housing(.087,.072,.057,.02,bodyMat,0,0,z,receiver);pad.rotation.x=-Math.PI/2;
  P.regHot(pad,'phone','ТЕЛЕФОН');
 }
 P.regHot(handle,'phone','ТЕЛЕФОН');
 const keys=[];
 for(let a=0;a<4;a++)for(let b=0;b<3;b++)keys.push([.012+b*.035,.067,.077-a*.045,.025,.008,.026]);
 instances(keys,ivory,phone);box(.094,.008,.019,stripe,.047,.063,-.112,phone);
 const bulb=lit(0xeb7948,.08);box(.024,.007,.012,bulb,.082,.069,-.111,phone);
 P.phoneFixture={receiver,bulb};
 const curl=[];
 for(let i=0;i<39;i++){
  const t=i/38,angle=t*13*Math.PI;
  curl.push([-.08-.17*t,.088+.012*Math.cos(angle),-.096+.212*t+Math.sin(angle)*.01]);
 }
 wire(curl,.0048,sole,phone);
};

P.buildLamp=function () {
 const base=mat({map:P.surface('lamp-enamel','#534b3a'),roughness:.41,metalness:.29});
 const pivot=pigment(0x857962,.47,.38),black=pigment(0x14191b,.81);
 const root=group(1.38,.81,-1.18);
 cyl(.116,.128,.034,black,0,.017,0,root,24);
 cyl(.107,.116,.031,base,0,.045,0,root,24);
 const tip=new T.Vector3(-.27,.5,.023);
 const knuckle=new T.Vector3(-.089,.275,-.012);
 const foot=new T.Vector3(.025,.072,0);
 for(const z of [-.027,.027]){
  wire([[foot.x,foot.y,foot.z+z],[knuckle.x,knuckle.y,knuckle.z+z],[tip.x,tip.y,tip.z+z]],.009,pivot,root);
 }
 for(const p of [foot,knuckle,tip]){
  const joint=cyl(.024,.027,.085,black,p.x,p.y,p.z,root,12);joint.rotation.x=Math.PI/2;
 }
 const pivotHead=group(tip.x,tip.y,tip.z,root);
 pivotHead.rotation.z=1.63;
 const outer=new T.Mesh(new T.CylinderGeometry(.073,.037,.098,22,1,true),base);
 outer.position.y=.061;pivotHead.add(outer);
 const rim=new T.Mesh(new T.TorusGeometry(.072,.004,8,26),pivot);
 rim.position.y=.111;rim.rotation.x=Math.PI/2;pivotHead.add(rim);
 cyl(.035,.037,.034,black,0,.007,0,pivotHead,18);
 const shade=new T.Mesh(new T.CylinderGeometry(.071,.036,.094,22,1,true),mat({color:0x9c8256,roughness:.75,side:T.BackSide}));
 shade.position.y=.063;pivotHead.add(shade);
 P.lampBulb=new T.Mesh(P.geo.sph,lit(0xffd593,0));P.lampBulb.scale.set(.028,.032,.028);
 P.lampBulb.position.set(0,.081,0);pivotHead.add(P.lampBulb);
 P.lampGlow=P.addGlow(0xffd99e,.33,0,.12,0,pivotHead);P.lampGlow.material.opacity=0;
 P.regHot(outer,'lamp','ЛАМПА [E]');P.regHot(shade,'lamp','ЛАМПА [E]');
 const toggle=box(.039,.024,.024,base,.016,.065,.063,root);
 P.regHot(toggle,'lamp','ЛАМПА [E]');P.lampToggle=toggle;
};

P.studioDetails=function () {
 const frame=pigment(0x354047,.69), fabric=mat({map:P.surface('drape','#384b59'),roughness:1});
 const platform=group(2.14,0,-5.68), stage=mat({map:P.surface('stage','#423830'),roughness:.76});
 const step=housing(3.4,1.68,.18,.13,stage,0,.085,0,platform);step.rotation.x=-Math.PI/2;
 const curtain=[];
 for(let i=0;i<45;i++) {
  const x=-1.18+i*.126;
  curtain.push([x,1.66,-6.79+Math.sin(i*1.17)*.025,.14,2.93,.071,0,Math.sin(i*.5)*.007]);
 }
 instances(curtain,fabric,P.scene);
 const sign=decal('studio-logo-small',640,160,[['ВОЛНА–9',62,54],['СТУДИЯ А  /  НОВОСТИ',23,118]],'#1d2a34','#9ca8a2');
 box(2.5,.58,.055,frame,1.87,2.52,-6.65,P.scene,true);
 pln(2.41,.49,mat({map:sign,roughness:.73}),1.87,2.52,-6.614);
 const desk=group(2.15,.79,-5.13);desk.rotation.y=-.08;
 housing(2.7,.46,.28,.12,frame,0,0,0,desk);
 const edge=housing(2.77,.46,.055,.11,stage,0,.245,.045,desk);edge.rotation.x=-Math.PI/2;
 const fascia=decal('studio-desk-insert',768,144,[['В–9     /     МЕСТНЫЕ НОВОСТИ',35,67]],'#383d3c','#817d67');
 pln(1.37,.267,mat({map:fascia,roughness:.74}),0,-.03,.156,desk);
 const black=pigment(0x171c20,.82);
 for(let i=0;i<2;i++) {
  const root=group(1.08+i*2.05,0,-4.13);root.rotation.y=.32-i*.71;
  for(let leg=0;leg<3;leg++){
   const tripod=group(0,.42,0,root);tripod.rotation.y=leg*Math.PI*2/3;
   const foot=cyl(.013,.021,.87,frame,0,0,.19,tripod,10);foot.rotation.x=-.40;
  }
  housing(.28,.24,.39,.03,black,0,.98,0,root);
  const lens=cyl(.078,.096,.155,frame,0,1.015,-.258,root,19);lens.rotation.x=Math.PI/2;
  box(.139,.049,.127,black,0,1.123,.048,root);
  box(.041,.021,.013,lit(0xc85434,i===1?.58:.05),.068,1.079,.204,root);
 }
 box(5.18,.097,.083,frame,1.67,2.996,-5.86,P.scene,true);
 for(const x of [.18,2.31,3.62]){
  const fixture=group(x,2.80,-5.78);
  fixture.rotation.x=.72;fixture.rotation.z=(x-1.7)*.13;
  housing(.24,.25,.22,.026,frame,0,0,0,fixture);
  const practical=x===2.31;
  const material=practical?lit(0x718d9d,1.45):frame;
  box(.15,.13,.019,material,0,-.022,.119,fixture);
  for(const side of [-1,1])box(.053,.212,.012,black,side*.104,-.024,.155,fixture).rotation.y=side*.49;
  if(practical)P.stagePractical=material;
 }
};

P.roomDetails=function () {
 const black=pigment(0x1b2425,.78), brown=pigment(0x735541,.72), iron=pigment(0x585e57,.56,.48);
 const green=pigment(0x35454b,.73,.25),ivory=pigment(0xb4a37e,.8);
 const padded=mat({map:P.surface('vinyl','#4c4039'),roughness:.84});
 const floor=group(0,0,0);
 for (const z of [-2.39,2.37]) box(7,.104,.063,green,0,.053,z,floor,true);
 for (const x of [-3.47,3.47]) box(.067,.1,4.87,green,x,.053,0,floor,true);
 box(4.18,.16,.06,iron,-1.41,1.103,-2.46,P.scene,true);
 for (const y of [.21,2.98]) box(.08,.08,4.78,iron,3.43,y,0,P.scene,true);
 const sign=decal('broadcast-sign',640,160,[['ВОЛНА–9',65,55],['АППАРАТНАЯ № 2  /  ВЕЩАНИЕ',28,124]],'#332922','#d8c399');
 box(1.69,.42,.046,brown,-.32,2.53,-2.456,P.scene,true);
 pln(1.63,.373,mat({map:sign,roughness:.76}),-.32,2.53,-2.426);
 const inAir=decal('in-air',256,80,[['ЭФИР',43,42]],'#551c15','#ffbc8b');
 const onAir = mat({map:inAir,emissive:0xff6037,emissiveMap:inAir,emissiveIntensity:.75,roughness:.51});
 box(.69,.225,.083,black,1.80,2.54,-2.436,P.scene,true);
 pln(.63,.172,onAir,1.80,2.54,-2.385);
 P.onAir=onAir;
 P.onAirGlow=P.addGlow(0xc5391d,.73,1.8,2.54,-2.39);
 P.onAirGlow.scale.y=.30;
 const plate=decal('control-line',384,128,[['ЛИНИЯ СВЯЗИ',33,43],['СТУДИЯ  /  АРХИВ  /  ВЕНТ.',18,88]],'#ac9c77','#38342e');
 box(.57,.205,.036,black,-2.63,1.54,-2.447,P.scene,true);
 pln(.53,.165,mat({map:plate,roughness:.84}),-2.63,1.54,-2.422);
 const patchPanel=group(-2.63,1.92,-2.426);
 housing(.59,.31,.054,.024,green,0,0,0,patchPanel);
 const patchLabel=P.ctex('patch-label',512,232,(ctx,w,h)=>{
  ctx.fillStyle='#47463a';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#797966';ctx.strokeRect(8,8,w-16,h-16);
  ctx.font='bold 29px monospace';ctx.fillStyle='#b6ab8d';ctx.textAlign='center';ctx.fillText('КОНТРОЛЬНАЯ ЛИНИЯ',w*.5,44);
  ctx.font='22px monospace';
  for(const [i,label] of ['А','Б','КОНТР.','РЕЗ.'].entries())ctx.fillText(label,84+i*113,198);
  P.speckle(ctx,w,h,450,.2);
 });
 pln(.54,.263,mat({map:patchLabel,roughness:.78}),0,0,.039,patchPanel);
 const sockets=[];
 for(let i=0;i<4;i++)sockets.push([-.178+i*.119,0,.045,.033,.040,.02]);
 instances(sockets,iron,patchPanel);
 instances(sockets.map(([x,y,z])=>[x,y,z+.012,.017,.024,.011]),black,patchPanel);
 wire([[-.178,-.004,.074],[-.191,-.155,.071],[-.127,-.19,.073],[-.056,-.105,.065],[-.06,0,.07]],.009,brown,patchPanel);
 const equipment=group(-2.67,.53,-1.83);
 housing(.87,.96,.44,.036,green,0,0,0,equipment);
 for(let i=0;i<4;i++) {
  const y=.33-i*.215;
  housing(.76,.169,.018,.017,iron,0,y,.236,equipment);
  housing(.225,.032,.029,.009,black,0,y-.018,.26,equipment);
  pln(.109,.034,mat({map:decal('drawer'+i,128,44,[[['ЛЕНТЫ','АКТЫ','СМЕНЫ','КЛЮЧИ'][i],22,23]],'#ad9d78','#40382d'),roughness:.8}),.23,y+.024,.251,equipment);
 }
 const clips=[];
 for(const y of [2.97,2.58,1.72])for(const x of [-1.21,-1.07,-.93,-.79])clips.push([x,y,-2.408,.067,.027,.031]);
 instances(clips,black,P.scene);
 const stool=group(-2.03,0,-.88);
 const seat=housing(.50,.46,.07,.056,padded,0,.55,0,stool);seat.rotation.x=Math.PI/2;
 const back=housing(.45,.37,.065,.04,padded,0,.85,-.22,stool);back.rotation.x=-.1;
 for(const x of [-.183,.183]) for(const z of [-.162,.162]) {
  const foot=cyl(.018,.023,.52,iron,x,.265,z,stool,12);foot.rotation.z=-x*.49;
 }
 for(const x of [-.14,.14])cyl(.014,.015,.37,iron,x,.68,-.222,stool,10);
 const notes=decal('log-sheet',384,512,[['ЖУРНАЛ СМЕНЫ',29,46],['17.11.1996 / 00:00',22,87],['ПЕРЕДАТЧИК · НОРМА',22,142],['А. Н. ПЕТРОВ',21,430]],'#cabe99','#4b4231');
 const log=pln(.38,.49,mat({map:notes,roughness:.85}),.97,.811,-.511,null,-Math.PI/2);log.rotation.z=-.169;
 const file=box(.43,.021,.53,brown,.97,.797,-.511,P.scene,true);file.rotation.y=-.17;
 box(.075,.013,.017,black,.96,.82,-.728).rotation.y=.29;
 for(let i=0;i<5;i++) {
  const x=1.55+(i%2)*.06, y=.815+i*.034;
  const tape=group(x,y,-1.01);tape.rotation.y=(i%3-1)*.11;
  housing(.263,.032,.012,.009,i%2?green:black,0,0,.075,tape);
  box(.266,.029,.143,black,0,0,0,tape,true);
  if(i===3)pln(.211,.021,mat({map:decal('archive-tape-spine',384,40,[['17.11.87  /  ЗАПИСЬ Б',25,21]],'#ad9158','#302a21'),roughness:.82}),0,0,.089,tape);
  else box(.196,.011,.004,ivory,0,0,.09,tape);
 }
 for(let i=0;i<4;i++) {
  const x=-1.23+i*.14;
  wire([[x,3.16,-2.44],[x,2.87,-2.39],[x+.06,2.02,-2.395],[x+.03,1.23,-2.38]],.013,i===1?brown:iron);
 }
 for(let i=0;i<3;i++) {
  wire([[-1.57+i*.08,.7,-1.47],[-1.65+i*.16,.18,-1.39],[-1.56+i*.11,.038,-.89],[-1.9+i*.08,.035,-.27],[-2.96,.056,-.5-i*.08]],.010,i===1?brown:black);
 }
};
})();
