/* Сцена, свет и приборы аппаратной «Волна-9». */
(function(){
"use strict";
const DE=window.DE=window.DE||{};const W=DE.World,P=DE._W;
W.init=function(canvas){const T=P.T;
 P.renderer=new T.WebGLRenderer({canvas:canvas,antialias:true,powerPreference:'high-performance'});
 P.pr=DE.quality.pr;
 P.renderer.setSize(window.innerWidth,window.innerHeight);
 P.renderer.outputColorSpace=T.SRGBColorSpace;P.renderer.toneMapping=T.ACESFilmicToneMapping;P.renderer.toneMappingExposure=1.14;
 P.renderer.shadowMap.enabled=true;P.renderer.shadowMap.type=T.PCFShadowMap;P.renderer.setClearColor(0x07090d);
 const scene=P.scene=new T.Scene();scene.fog=new T.FogExp2(0x080a0e,.048);
 P.postFX=DE.PostFX?.create(P.renderer,{crt:false});
 const cam=P.cam=new T.PerspectiveCamera(62,window.innerWidth/window.innerHeight,.05,50);cam.position.set(0,1.42,1.75);cam.rotation.order='YXZ';
 const box=P.box,pln=P.pln,cyl=P.cyl,mat=P.mat,tx=P.tx,ct=P.ctex;
 const wallT=ct('wall',768,768,P.wallCanvas),wallB=ct('wallb',256,256,P.wallBump),floorT=ct('floor',512,512,P.floorCanvas),metalT=ct('metal',512,96,P.metalCanvas),concT=ct('conc',256,256,P.concreteCanvas),ceilT=ct('ceil',256,256,P.ceilCanvas);
 [wallT,floorT,metalT,concT,ceilT].forEach(t=>{t.wrapS=t.wrapT=T.RepeatWrapping;});
 floorT.repeat.set(2,1.5);concT.repeat.set(2,1);ceilT.repeat.set(3,2);
 wallB.colorSpace=T.NoColorSpace;wallB.wrapS=wallB.wrapT=T.RepeatWrapping;wallB.repeat.copy(wallT.repeat);
 const mWall=mat({map:wallT,bumpMap:wallB,bumpScale:.004,roughness:.95}),mWallD=mat({map:wallT,color:0x747b7d,roughness:.96}),mFloor=mat({map:floorT,roughness:.77}),mCeil=mat({map:ceilT,roughness:1}),mMetal=mat({map:metalT,roughness:.56,metalness:.39}),mConc=mat({map:concT,roughness:.93}),mDark=mat({color:0x11161a,roughness:.9}),mPlastic=mat({color:0x7d8288,roughness:.62}),mDesk=mat({map:P.surface('veneered-console','#665647'),roughness:.68});
 const roomFloor=mat({map:ct('room-floor-ao',1024,768,P.roomFloorCanvas),roughness:.81});
 const wallDetail=P.surfaceDetail(wallT,'painted wall',.005);
 for(const wallMat of [mWall,mWallD])P.highMaterial(wallMat,['map','bumpMap','bumpScale','roughnessMap'],wallDetail);
 P.detailSurface(mConc,'corridor concrete',.006);
 P.detailSurface(mFloor,'studio linoleum',.003);
 P.detailSurface(roomFloor,'control-room linoleum',.003,1024,768);
 P.detailSurface(mDesk,'desk',.0035,1024,768);
 pln(7,5,roomFloor,0,0,0,null,-Math.PI/2);pln(7,5,mCeil,0,3.2,0,null,Math.PI/2);
 pln(7,3.2,mWall,0,1.6,2.5,null,0,Math.PI);
 // Map wall sections in room coordinates so the paint line follows through lintels and reveals.
 function wall(w,h,d,x,y,z){
  const mesh=box(w,h,d,mWall,x,y,z), geo=mesh.geometry=P.geo.box.clone();
  const positions=geo.attributes.position,normals=geo.attributes.normal,uv=geo.attributes.uv;
  for(let i=0;i<uv.count;i++){
   const u=Math.abs(normals.getX(i))>.5?(z+positions.getZ(i)*d+2.5)/3.82:(x+positions.getX(i)*w+3.5)/3.76;
   uv.setXY(i,u,(y+positions.getY(i)*h)/3.2);
  }
  mesh.receiveShadow=true;
  return mesh;
 }
 wall(4.2,3.2,.1,-1.4,1.6,-2.55);wall(.6,3.2,.1,3.2,1.6,-2.55);
 wall(2.2,.95,.1,1.8,.475,-2.55);wall(2.2,.85,.1,1.8,2.775,-2.55);
 wall(.1,3.2,1.35,-3.55,1.6,-1.825);wall(.1,3.2,2.55,-3.55,1.6,1.225);wall(.1,.9,1.1,-3.55,2.75,-.6);
 wall(.1,3.2,2.48,3.55,1.6,-1.26);wall(.1,3.2,1.67,3.55,1.6,1.665);
 wall(.1,2.28,.85,3.55,1.14,.40);wall(.1,.39,.85,3.55,3.005,.40);
 const mFrame=mat({map:P.surface('window-trim','#303b3c'),roughness:.64,metalness:.32});
 const mSeal=mat({color:0x1c2527,roughness:.96});
 for(const y of [.95,2.35])box(2.36,.093,.18,mFrame,1.8,y,-2.475,null,true);
 for(const x of [.70,1.8,2.9])box(x===1.8?.049:.087,1.43,.155,mFrame,x,1.65,-2.477,null,true);
 for(const y of [.996,2.301])box(2.17,.018,.017,mSeal,1.8,y,-2.40);
 box(2.39,.045,.254,mFrame,1.8,.924,-2.421,null,true);
 P.pane=pln(2.19,1.365,new T.MeshBasicMaterial({map:ct('damp-glass',768,512,P.dampGlass),transparent:true,opacity:.78,depthWrite:false}),1.8,1.65,-2.496);
 P.pane.renderOrder=3;
 P.regHot(P.pane,'pos-window','ОКНО В СТУДИЮ А [W]');
 P.rainGlassCanvas=P.cv(512,320,()=>{});
 const rainTex=P.tx(P.rainGlassCanvas);
 rainTex.generateMipmaps=false;rainTex.minFilter=T.LinearFilter;
 P.rainGlass=pln(2.17,1.345,new T.MeshBasicMaterial({map:rainTex,transparent:true,depthWrite:false}),1.8,1.65,-2.491);
 P.rainGlass.renderOrder=4;P.rainGlass.visible=false;
 const rainRng=P.rng(182342);
 P.rainDrops=Array.from({length:92},()=>[rainRng()*512,rainRng()*320,4+rainRng()*23,21+rainRng()*36]);
 pln(6,4.5,mFloor,1.6,0,-4.75,null,-Math.PI/2);box(6,3.4,.1,mWallD,1.6,1.7,-7);box(.1,3.4,4.5,mWallD,-1.4,1.7,-4.75);box(.1,3.4,4.5,mWallD,4.6,1.7,-4.75);pln(6,4.5,mCeil,1.6,3.4,-4.75,null,Math.PI/2);
 P.studioDetails();
 P.silh=pln(.71,1.98,new T.MeshBasicMaterial({map:ct('silh',192,384,P.silhCanvas),transparent:true,opacity:0,depthWrite:false}),2.54,1.04,-5.79);
 P.silh.visible=false;
 P.buildShutter(mMetal);
 const threshold=pln(1.17,2.22,new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}),-3.37,1.12,-.60,null,0,Math.PI/2);
 P.regHot(threshold,'pos-door','ПРИСЛУШАТЬСЯ У ЗАСЛОНКИ [A]');
 const corridorStart=-3.55,corridorEnd=-14,span=corridorStart-corridorEnd,mid=(corridorStart+corridorEnd)/2;
 const corridor=new T.Group();corridor.name='Коридор · 10,5 м';scene.add(corridor);
 const floor=mat({map:ct('corridor-floor',1024,192,(x,w,h)=>{
  const block=P.floorCanvas();
  for(let i=0;i<8;i++)x.drawImage(block,i*w/8,0,w/8,h);
  const rim=x.createLinearGradient(0,0,0,h);
  rim.addColorStop(0,'#050707e8');rim.addColorStop(.22,'#00000000');
  rim.addColorStop(.78,'#00000000');rim.addColorStop(1,'#050707e8');
  x.fillStyle=rim;x.fillRect(0,0,w,h);
 }),roughness:.82});
 P.detailSurface(floor,'corridor linoleum',.003,1024,768);
 pln(span,1.47,floor,mid,0,-.6,corridor,-Math.PI/2);
 pln(span,1.5,mCeil,mid,2.9,-.6,corridor,Math.PI/2);
 const wallSlab=(l,r,z)=>box(r-l,2.9,.085,mConc,(l+r)/2,1.45,z,corridor,true);
 const jamb=(x,z,side,id)=>{
  const inset=z+side*.24;
  box(1.03,2.14,.064,mDark,x,1.07,inset,corridor,true);
  for(const dx of [-.55,.55])box(.093,2.28,.20,mFrame,x+dx,1.14,z,corridor,true);
  box(1.19,.12,.20,mFrame,x,2.23,z,corridor,true);
  box(1.08,.62,.082,mConc,x,2.61,z,corridor,true);
  box(.049,.155,.062,mMetal,x+.35,1.03,inset-side*.04,corridor);
  const sign=ct('corridor-room-'+id,192,64,(ctx,w,h)=>{
   ctx.fillStyle='#5f5d4d';ctx.fillRect(0,0,w,h);
   ctx.fillStyle='#1e2928';ctx.font='bold 26px monospace';ctx.fillText(id,14,40,w-28);
   P.speckle(ctx,w,h,120,.25);
  });
  pln(.235,.082,mat({map:sign,roughness:.87}),x,1.65,inset-side*.063,corridor,0,side<0?0:Math.PI);
 };
 for(const [z,side,doors] of [[-1.35,-1,[[-10.25,'УЗЕЛ 07'],[-6.30,'ЩИТОВАЯ']]],[.15,1,[[-8.05,'СЛУЖЕБ.']]]]){
  let left=corridorEnd;
  for(const [at,id] of doors){wallSlab(left,at-.55,z);jamb(at,z,side,id);left=at+.55;}
  wallSlab(left,corridorStart,z);
 }
 const turn=box(.125,2.87,1.15,mConc,-13.63,1.435,-.85,corridor,true);
 turn.rotation.y=-.34;
 box(.8,2.84,.098,mDark,-13.62,1.42,.42,corridor,true);
 const junction=mat({map:P.surface('floor-skirting','#383d36'),roughness:.79});
 for(const z of [-1.309,.106])box(span,.108,.035,junction,mid,.065,z,corridor);
 for(const [y,z,rad] of [[2.67,-1.13,.041],[2.54,-1.08,.024],[2.69,.02,.027]]){
  const pipe=cyl(rad,rad,span,mMetal,mid,y,z,corridor,12);pipe.rotation.z=Math.PI/2;
  for(let x=-4.67;x>-13.5;x-=1.96){
   const joint=cyl(rad+.014,rad+.014,.087,mFrame,x,y,z,corridor,12);joint.rotation.z=Math.PI/2;
   box(.11,.15,.072,mFrame,x,y+.08,z,corridor);
  }
 }
 const cable=new T.CatmullRomCurve3([[-3.60,.026,-.98],[-5.45,.027,-.93],[-7.01,.028,-.59],[-9.27,.029,-.93],[-12.72,.03,-1.03]]
  .map(p=>new T.Vector3(...p)));
 corridor.add(new T.Mesh(new T.TubeGeometry(cable,36,.017,5),mDark));
 const corridorTube=mat({color:0x91acac,emissive:0x9bd9d8,emissiveIntensity:1.9,roughness:.53});
 P.corrTube=corridorTube;
 box(.16,.14,.67,mDark,-11.8,2.665,-.58,corridor);
 box(.105,.035,.602,corridorTube,-11.8,2.583,-.58,corridor);
 P.corrL=new T.PointLight(0x8cc8d1,2.8,4.55,2);P.corrL.position.set(-11.8,2.51,-.62);scene.add(P.corrL);
 P.corrGlow=P.addGlow(0xbde2e6,.52,-11.8,2.57,-.6);
 P.dayHall=new T.PointLight(0xffbb86,0,9,2);P.dayHall.visible=false;P.dayHall.position.set(-5.65,2.45,-.6);scene.add(P.dayHall);
 P.statC=P.cv(128,96,(x)=>{x.fillStyle='#111';x.fillRect(0,0,128,96);});P.statX=P.statC.getContext('2d');P.statTex=tx(P.statC);
 P.statBuf=P.statX.createImageData(128,96);
 P.waveC=P.cv(128,96,(x)=>{x.fillStyle='#041006';x.fillRect(0,0,128,96);});P.waveX=P.waveC.getContext('2d');P.waveTex=tx(P.waveC);
 const cardT=ct('card',256,360,P.cardCanvas);
 P.monScreens=[];
 P.buildConsole(mDesk,[[-.93,1.075,-.96,P.statTex,.23,1.11],[-.19,1.158,-1.117,cardT,.01,1.38],[.55,1.048,-1.02,P.waveTex,-.21,1.07]]);
 P.buildLamp();
 P.lampSpot=new T.SpotLight(0xffdaa1,0,9.0,.36,.65,2);
 P.lampSpot.position.set(-3.01,1.53,-.54);P.lampSpot.target.position.set(-10.4,1.30,-.61);
 scene.add(P.lampSpot,P.lampSpot.target);
 const beamGeometry=new T.BufferGeometry();
 const beamRandom=P.rng(20712);
 P.beamSeeds=Array.from({length:24},()=>{
  const distance=.66+beamRandom()*6.65, angle=beamRandom()*Math.PI*2;
  const radius=Math.sqrt(beamRandom())*Math.min(.48,distance*.23);
  return [-3.01-distance,1.53-distance*.031+Math.sin(angle)*radius,-.54-distance*.009+Math.cos(angle)*radius,beamRandom()*Math.PI*2];
 });
 beamGeometry.setAttribute('position',new T.BufferAttribute(new Float32Array(24*3),3).setUsage(T.DynamicDrawUsage));
 P.beamDust=new T.Points(beamGeometry,new T.PointsMaterial({
  map:P.glowTex(),color:0xd9c293,size:.021,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false
 }));
 P.beamDust.visible=false;P.beamDust.frustumCulled=false;
 corridor.add(P.beamDust);
 const toneBox=box(.36,.13,.26,mMetal,-1.35,.885,-.95,null,true);
 const toneBtn=cyl(.05,.055,.035,mat({color:0x3a0f0a,emissive:0xff2a1a,emissiveIntensity:.8}),-1.35,.965,-.95);
 P.regHot(toneBox,'tone','ТОН-ГЕНЕРАТОР 1 кГц [T]');P.regHot(toneBtn,'tone','ТОН-ГЕНЕРАТОР 1 кГц [T]');W.toneBtn=toneBtn;
 const toneTag=ct('tone-generator',320,112,(ctx,w,h)=>{
  ctx.fillStyle='#28332d';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#879380';ctx.strokeRect(6,6,w-12,h-12);
  ctx.fillStyle='#b9c2a1';ctx.font='bold 42px monospace';ctx.fillText('1 кГц',14,53);
  ctx.font='21px monospace';ctx.fillText('ГЕНЕРАТОР ТОНА',14,90);
 });
 const toneFace=mat({map:toneTag,emissiveMap:toneTag,emissive:0x80bb91,emissiveIntensity:.28,roughness:.74});
 pln(.286,.096,toneFace,-1.35,.886,-.818);P.toneFace=toneFace;
 P.buildPhone();
 cyl(.04,.035,.09,mat({color:0x6a3028,roughness:.6}),.98,.865,-.5);
 P.buildRack();
 P.buildContourProps();
 const cableMat=mat({color:0x22252b,roughness:.81});
 P.buildVent();
 const vdG=new T.BufferGeometry();const vdP=new Float32Array(36);for(let i=0;i<12;i++){vdP[i*3]=3.3-Math.random()*.3;vdP[i*3+1]=2.3-Math.random()*1.4;vdP[i*3+2]=.4+(Math.random()-.5)*.5;}
 vdG.setAttribute('position',new T.BufferAttribute(vdP,3));P.ventDust=new T.Points(vdG,new T.PointsMaterial({map:P.glowTex(),color:0xabaaa0,size:.03,transparent:true,depthWrite:false,opacity:0}));scene.add(P.ventDust);
 const clockG=new T.Group();clockG.position.set(1.76,2.87,-2.48);scene.add(clockG);
 const cf=cyl(.22,.22,.03,mFrame,0,0,0,clockG,24);cf.rotation.x=Math.PI/2;
 P.clockFace=mat({map:ct('clock',128,128,P.clockCanvas),roughness:.7,transparent:true});
 pln(.405,.405,P.clockFace,0,0,.016,clockG);
 P.clockH=new T.Group();P.clockM=new T.Group();P.clockS=new T.Group();[P.clockH,P.clockM,P.clockS].forEach(g=>{g.position.z=.025;clockG.add(g);});
 box(.02,.11,.008,mDark,0,.05,0,P.clockH);box(.014,.16,.008,mDark,0,.075,0,P.clockM);box(.006,.17,.006,mat({color:0x8a2020}),0,.075,0,P.clockS);
 P.roomDetails();
 pln(.6,.85,mat({map:cardT,roughness:.9}),-1.65,1.9,-2.49);
 const memo=pln(.5,.66,mat({map:P.memoTexture(),roughness:1,alphaTest:.4}),-3.49,1.7,1.43,null,0,Math.PI/2);P.regHot(memo,'memo','ПАМЯТКА ИНЖЕНЕРА');
 box(.2,.3,.06,mPlastic,-3.49,1.2,1.6,null,0);box(.04,.06,.03,mDark,-3.47,1.25,1.6);
 box(1.55,.075,.31,mMetal,-.35,3.112,.20);
 const tubeMat=mat({color:0x2a3230,emissive:0xe9e7d2,emissiveIntensity:1.6});
 P.mainTube=cyl(.018,.018,1.37,tubeMat,-.35,3.055,.126,null,12);P.mainTube.rotation.z=Math.PI/2;
 cyl(.018,.018,1.37,tubeMat,-.35,3.055,.264,null,12).rotation.z=Math.PI/2;
 for(const x of [-1.065,.365])box(.066,.09,.28,mFrame,x,3.088,.195);
 P.mainGlow=P.addGlow(0xc0c8ba,1.95,-.35,3.02,.19);P.mainGlow.scale.y=.56;
 box(1.2,.067,.25,mMetal,-2.2,3.12,1.2);
 cyl(.025,.025,1.1,mat({color:0x1a201c,roughness:.74}),-2.2,3.070,1.2,null,12).rotation.z=Math.PI/2;
 P.mainSpot=new T.SpotLight(0xe6deca,40,10,.91,.64,2);P.mainSpot.position.set(-.79,3.024,.176);P.mainSpot.target.position.set(-.27,.60,-1.18);
 P.mainSpot.castShadow=true;P.mainSpot.shadow.mapSize.set(DE.quality.shadow,DE.quality.shadow);P.mainSpot.shadow.bias=-.0005;P.mainSpot.shadow.normalBias=.023;P.mainSpot.shadow.radius=2;P.mainSpot.shadow.intensity=.80;P.mainSpot.shadow.camera.near=.35;P.mainSpot.shadow.camera.far=8;
 scene.add(P.mainSpot);scene.add(P.mainSpot.target);
 box(7,.05,.12,mMetal,0,3.16,2.3);for(let i=0;i<10;i++)box(.03,.04,.12,mDark,-3+i*.66,3.14,2.3);
 box(.03,.03,5,mDark,-3.3,3.16,0);const pipe=cyl(.05,.05,5,mMetal,3.35,3.05,0,null,10);pipe.rotation.x=Math.PI/2;
 P.emergL=new T.PointLight(0xe33217,0,10,2);P.emergL.position.set(0,2.9,1.9);scene.add(P.emergL);
 P.emergGlow=P.addGlow(0xff3020,1.4,0,2.85,1.9);P.emergGlow.material.opacity=0;
 P.ambL=new T.AmbientLight(0xa3b9c0,.27);scene.add(P.ambL);
 P.hemiL=new T.HemisphereLight(0x8098aa,0x746a5c,.63);scene.add(P.hemiL);
 P.studioLight=new T.PointLight(0x91b7d9,18,6.2,2);P.studioLight.position.set(2.25,2.6,-5.41);scene.add(P.studioLight);
 P.sunlight=new T.SpotLight(0xffb475,0,17,.57,.68,1.3);
 P.sunlight.position.set(2.05,2.81,-5.0);P.sunlight.target.position.set(-.7,.68,1.58);
 P.sunlight.castShadow=!DE.safeMode;
 P.sunlight.shadow.autoUpdate=false;P.sunlight.shadow.needsUpdate=true;
 P.sunlight.shadow.mapSize.set(768,768);P.sunlight.shadow.bias=-.00048;P.sunlight.shadow.normalBias=.026;
 P.sunlight.shadow.radius=2.5;P.sunlight.shadow.intensity=.55;P.sunlight.shadow.camera.far=11;
 P.sunlight.visible=false;
 scene.add(P.sunlight,P.sunlight.target);
 P.windowRim=new T.PointLight(0xffc891,0,7,1.4);P.windowRim.position.set(1.75,1.87,-2.32);P.windowRim.visible=false;scene.add(P.windowRim);
 const practical=new T.PointLight(0xee734b,2.75,2.75,2);practical.position.set(1.77,2.59,-2.04);scene.add(practical);
 P.roomPractical=practical;
 const dn=Math.max(DE.quality.dust,200);const dG=new T.BufferGeometry();const dP=new Float32Array(dn*3),rnd=P.rng(9609);
 for(let i=0;i<dn;i++){dP[i*3]=-1.6+rnd()*3.3;dP[i*3+1]=.4+rnd()*2.6;dP[i*3+2]=-1.8+rnd()*2.6;}
 dG.setAttribute('position',new T.BufferAttribute(dP,3));P.dust=new T.Points(dG,new T.PointsMaterial({map:P.glowTex(),color:0xd5cdb4,size:.025,transparent:true,opacity:.24,blending:T.AdditiveBlending,depthWrite:false}));scene.add(P.dust);P.dustN=dn;
 const coil=new T.Mesh(new T.TorusGeometry(.14,.03,8,20),cableMat);coil.rotation.x=Math.PI/2;coil.position.set(-2.6,.03,1.6);scene.add(coil);
 box(.4,.3,.3,mDark,2.6,.15,1.9);
 W.buildEnemies();
 P.buildStationCoat();
 if(!P.faceC){
  P.faceC=P.cv(512,384,()=>{});P.faceX=P.faceC.getContext('2d');P.faceTex=tx(P.faceC);P.drawFace('card');
  P.annP.screenMat.emissiveMap=P.faceTex;P.annP.screenMat.needsUpdate=true;
 }
 P.tmpV=new T.Vector3();P.ray=new T.Raycaster();P.rayV={x:0,y:0};
 P.positionFrom=new T.Vector3(0,1.42,1.75);P.positionTo=P.positionFrom.clone();
 W.resize();W.applyQuality?.(DE.quality);};
})();
