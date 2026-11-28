/* МЁРТВЫЙ ЭФИР — модели и анимация угроз */
(function(){
'use strict';

const DE=window.DE, W=DE.World, P=DE._W, T=P.T;
const {box, pln, mat}=P;
const TAU=Math.PI*2;
const safe=DE.safeMode;
const limit=(n)=>Math.max(0,Math.min(1,n));
const mix=(a,b,k)=>a+(b-a)*k;
function sweep(a,b,t){const n=limit((t-a)/(b-a));return n*n*(3-2*n);}

function deformGeo(geometry,seed,amount,weight=()=>1){
 const rnd=P.rng(seed),phase=[rnd()*TAU,rnd()*TAU,rnd()*TAU];
 const pos=geometry.getAttribute('position');
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
  const fold=Math.sin(x*27+y*39+z*31+phase[0])*.59+Math.sin(x*67-y*28+phase[1])*.29;
  const dent=amount*weight(x,y,z);
  pos.setXYZ(i,x+dent*fold,y+dent*Math.sin(z*33+x*54+phase[2])*.32,z-dent*fold*.64);
 }
 pos.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere();
 return geometry;
}

function heightToNormal(canvas,strength){
 const {width:w,height:h}=canvas,src=canvas.getContext('2d').getImageData(0,0,w,h).data;
 return P.cv(w,h,g=>{
  const image=g.createImageData(w,h),out=image.data,k=strength/(255*4);
  for(let y=0;y<h;y++){
   const up=Math.max(0,y-1)*w,down=Math.min(h-1,y+1)*w,row=y*w;
   for(let x=0;x<w;x++){
    const a=Math.max(0,x-1),b=Math.min(w-1,x+1),p=(row+x)*4;
    const horizontal=src[(up+a)*4]+2*src[(row+a)*4]+src[(down+a)*4]
     -src[(up+b)*4]-2*src[(row+b)*4]-src[(down+b)*4];
    const vertical=src[(down+a)*4]+2*src[(down+x)*4]+src[(down+b)*4]
     -src[(up+a)*4]-2*src[(up+x)*4]-src[(up+b)*4];
    const nx=horizontal*k,ny=vertical*k,scale=127/Math.hypot(nx,ny,1);
    out[p]=128+nx*scale;out[p+1]=128+ny*scale;out[p+2]=128+scale;out[p+3]=255;
   }
  }
  g.putImageData(image,0,0);
 });
}

// Each finish owns one pair of maps per active resolution, shared by its meshes and CCTV replicas.
const finishRecipes={
 textile:[31721,.93,.18,1.4],enamel:[83291,.90,.22,2.6],iron:[92183,.91,.15,2.2],
 polyester:[51871,.89,.14,1.85],skin:[74413,.91,.21,2.0],glass:[66901,.90,.12,2.0],
};
const modelMaterials=new Map();
let activeMaps=new Map(),mapResolution=0,wantedResolution=0,artGeneration=0,faceTier=-1;
function finish(material,name){
 if(!modelMaterials.has(name))modelMaterials.set(name,new Set());
 modelMaterials.get(name).add(material);
 material.roughness=1;material.bumpMap=null;
 if(name==='textile'||name==='skin'||name==='glass')material.normalScale.setScalar(name==='glass'?.44:.72);
 return material;
}

function makeLinear(canvas,name){
 const tex=new T.CanvasTexture(canvas);
 tex.colorSpace=T.NoColorSpace;tex.name=name;
 tex.anisotropy=Math.min(8,P.renderer.capabilities.getMaxAnisotropy());
 tex.wrapS=tex.wrapT=T.RepeatWrapping;
 return tex;
}

function makeFinish(name,size){
 const [seed,matte,wet,strength]=finishRecipes[name],random=P.rng(seed);
 const fiber=name==='textile',skin=name==='skin',glossy=name==='polyester'||name==='glass';
 const relief=P.cv(size,size,()=>{}, {willReadFrequently:true}),reliefContext=relief.getContext('2d');
 const levels=reliefContext.createImageData(size,size),rough=reliefContext.createImageData(size,size);
 const drift=Array.from({length:size},(_,x)=>{
  const u=x/size,weather=Math.sin(u*TAU*7+.77)+.57*Math.sin(u*TAU*19);
  return [weather,Math.sin(u*TAU*(fiber?101:27))];
 });
 for(let y=0;y<size;y++){
  const v=y/size,swelling=Math.sin(v*TAU*(fiber?89:5)),seam=Math.cos(v*TAU*3);
  for(let x=0;x<size;x++){
   const [oxidation,weave]=drift[x],n=random(),u=x/size;
   const ridge=Math.sin(v*TAU*11+oxidation*.48);
   const dark=glossy?ridge+oxidation*.48>.96:n>.96&&oxidation+seam>1.10;
   const pit=!fiber&&!glossy&&n<.055&&oxidation+seam>.16;
   const height=128+ridge*(glossy?13:8)+oxidation*7+(n-.5)*(fiber?21:35)
    +weave*swelling*(fiber?28:skin?9:4)-(pit?45:0);
   const wax=glossy?wet+(dark?.67:0):(dark?wet:matte);
   const value=255*limit(wax+(n-.5)*.045+Math.sin(u*TAU*2+v*6)*.014),p=(y*size+x)*4;
   levels.data[p]=levels.data[p+1]=levels.data[p+2]=height;levels.data[p+3]=255;
   rough.data[p]=rough.data[p+1]=rough.data[p+2]=value;rough.data[p+3]=255;
  }
 }
 reliefContext.putImageData(levels,0,0);
 const roughnessMap=makeLinear(P.cv(size,size,g=>{g.putImageData(rough,0,0);}),name+' · roughness');
 const normalMap=size===512?makeLinear(heightToNormal(relief,strength),name+' · normal'):null;
 return {normalMap,roughnessMap};
}

function disposeFinishes(maps){
 for(const {normalMap,roughnessMap} of maps.values()){normalMap?.dispose();roughnessMap.dispose();}
}

W.creatureArt={materials:modelMaterials,ready:Promise.resolve(false),imprint(){
 const maps=[...activeMaps.values()];
 return {tier:faceTier,dims:[P.faceC?.width,P.faceC?.height],mapSize:mapResolution,mapPairs:maps.length,
  normalCount:maps.filter(x=>x.normalMap).length};
}};
P.configureCreatures=function(quality){
 const actor=P.creatures?.ann;
 if(!actor)return;
 const tier=safe?0:quality.tier,size=tier===0?256:512;
 if(faceTier!==tier){
  const previous=P.faceTex;
  faceTier=tier;
  const w=[256,512,768][tier],h=[192,384,576][tier];
  P.faceC=P.cv(w,h,()=>{});P.faceX=P.faceC.getContext('2d');P.faceTex=P.tx(P.faceC);
  P.faceTex.name='Диктор · ЭЛТ';P.faceTex.generateMipmaps=false;P.faceTex.minFilter=T.LinearFilter;
  P.annP.screenMat.emissiveMap=P.faceTex;P.annP.screenMat.needsUpdate=true;
  const kind=actor.face||'card';actor.face='';face(actor,kind,0,actor.mediaTime||0);
  previous?.dispose();
 }
 if(wantedResolution===size)return;
 wantedResolution=size;
 const version=++artGeneration;
 if(size===mapResolution){W.creatureArt.ready=Promise.resolve(true);return;}
 const pending=[...modelMaterials.keys()],next=new Map(),boot=DE.S.mode==='boot';
 W.creatureArt.ready=new Promise(resolve=>{
  const step=()=>{
   if(version!==artGeneration){disposeFinishes(next);resolve(false);return;}
   if(P.contextLost){requestAnimationFrame(step);return;}
   do{
    const name=pending.shift(),maps=makeFinish(name,size);
    next.set(name,maps);
   }while(boot&&pending.length);
   if(pending.length){requestAnimationFrame(step);return;}
   for(const [name,materials] of modelMaterials){
    for(const material of materials){Object.assign(material,next.get(name));material.needsUpdate=true;}
   }
   disposeFinishes(activeMaps);activeMaps=next;mapResolution=size;resolve(true);
  };
  step();
 });
};

function joint(parent,x=0,y=0,z=0){
 const group=new T.Group();
 group.position.set(x,y,z);
 parent.add(group);
 return group;
}

function mesh(parent,geometry,material,x=0,y=0,z=0,shadow=false){
 const model=new T.Mesh(geometry,material);
 model.position.set(x,y,z);
 model.castShadow=shadow;
 model.receiveShadow=shadow;
 parent.add(model);
 return model;
}

function oval(parent,material,x,y,z,sx,sy,sz){
 const model=mesh(parent,P.geo.sph,material,x,y,z);
 model.scale.set(sx,sy,sz);
 return model;
}

function tube(parent,material,points,radius,segments=10){
 const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
 return mesh(parent,new T.TubeGeometry(curve,segments,radius,5,false),material);
}

function rod(parent,material,a,b,ra,rb=ra,shadow=false){
 const start=new T.Vector3(...a), end=new T.Vector3(...b), delta=end.clone().sub(start);
 const body=P.cyl(rb,ra,delta.length(),material,0,0,0,parent,9);
 body.position.copy(start).lerp(end,.5);
 body.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
 body.castShadow=shadow;
 return body;
}

function ring(parent,material,radius,width,x,y,z,sx=1,sy=1){
 const rim=mesh(parent,new T.TorusGeometry(radius,width,6,32),material,x,y,z);
 rim.scale.set(sx,sy,1);
 return rim;
}

function rounded(w,h,r,shape=new T.Shape()){
 const x=w/2,y=h/2;
 shape.moveTo(-x+r,-y);shape.lineTo(x-r,-y);shape.quadraticCurveTo(x,-y,x,-y+r);
 shape.lineTo(x,y-r);shape.quadraticCurveTo(x,y,x-r,y);shape.lineTo(-x+r,y);
 shape.quadraticCurveTo(-x,y,-x,y-r);shape.lineTo(-x,-y+r);shape.quadraticCurveTo(-x,-y,-x+r,-y);
 shape.closePath();
 return shape;
}

function casing(parent,material,w,h,d,r,depth,z,opening,age){
 const outline=rounded(w,h,r);
 if(opening)outline.holes.push(rounded(opening[0],opening[1],opening[2],new T.Path()));
 const geometry=new T.ExtrudeGeometry(outline,{depth:d,steps:1,curveSegments:7,
  bevelEnabled:true,bevelSegments:2,bevelSize:depth,bevelThickness:depth});
 if(age)deformGeo(geometry,age,.005,(x,y)=>Math.min(1,(Math.abs(x)/w+Math.abs(y)/h)**2));
 return mesh(parent,geometry,material,0,0,z,!opening);
}

function fabric(parent,material,sections,sides=12,deform){
 const positions=[],uv=[],index=[];
 sections.forEach(([y,rx,rz,offset],j)=>{
  for(let i=0;i<=sides;i++){
   const angle=i/sides*TAU;
   const x=Math.sin(angle)*rx,z=offset-Math.cos(angle)*rz;
   positions.push(...(deform?deform(x,y,z,angle):[x,y,z]));
   uv.push(i/sides,j/(sections.length-1));
   if(j>0&&i<sides){const q=j*(sides+1)+i;index.push(q,q+1,q-sides-1,q+1,q-sides,q-sides-1);}
  }
 });
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geometry.setIndex(index);
 geometry.computeVertexNormals();
 if(material.userData.fold)deformGeo(geometry,material.userData.fold,.012);
 return mesh(parent,geometry,material,0,0,0,true);
}

function patch(parent,material,points,z){
 const shape=new T.Shape();
 points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));
 shape.closePath();
 return mesh(parent,new T.ShapeGeometry(shape),material,0,0,z);
}

function patina(name,base,grainColor,fiber){
 return P.ctex(name,128,128,(x,w,h)=>{
  let seed=30199;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  x.fillStyle=base;
  x.fillRect(0,0,w,h);
  for(let i=0;i<950;i++){
   x.fillStyle=`rgba(${grainColor},${random()*.24})`;
   x.fillRect(random()*w,random()*h,1+random()*(fiber?1:3),1+random()*(fiber?3:1));
  }
  if(fiber){
   for(let u=1;u<w;u+=8){
    x.fillStyle='rgba(156,157,138,.16)';x.fillRect(u,0,1,h);
    x.fillStyle='rgba(5,8,12,.31)';x.fillRect(u+1,0,1,h);
   }
   return;
  }
  for(let i=0;i<11;i++){
   const px=random()*w,py=random()*h;
   x.strokeStyle='rgba(46,37,26,.28)';
   x.beginPath();x.moveTo(px,py);x.lineTo(px+6+random()*30,py-2+random()*4);x.stroke();
  }
  const stain=x.createLinearGradient(0,h*.7,w,0);
  stain.addColorStop(0,'rgba(53,39,24,.48)');stain.addColorStop(.5,'rgba(53,39,24,0)');
  stain.addColorStop(1,'rgba(187,164,125,.15)');x.fillStyle=stain;x.fillRect(0,0,w,h);
 });
}

function tag(name,parent,text,sub,x,y,z,width,height,color='#bfaf87'){
 const ink=P.ctex(name,192,56,(g,w,h)=>{
  g.fillStyle='#201e1a';g.fillRect(0,0,w,h);
  g.strokeStyle='#81775d';g.strokeRect(2.5,2.5,w-5,h-5);
  g.fillStyle=color;g.font='bold 21px monospace';g.fillText(text,15,25);
  g.fillStyle='#b0a48d';g.font='12px monospace';g.fillText(sub,15,44);
 });
 return pln(width,height,mat({map:ink,emissiveMap:ink,emissive:0x978977,emissiveIntensity:.16,roughness:.8}),x,y,z,parent);
}

function crtSurface(){
 const positions=[],uv=[],ids=[],cols=16,rows=12;
 for(let j=0;j<=rows;j++){
  const v=j/rows, b=v*2-1, cut=1-.078*Math.pow(Math.abs(b),12);
  for(let i=0;i<=cols;i++){
   const u=i/cols,a=u*2-1;
   positions.push(.175*a*cut,.128*b*(1-.074*Math.pow(Math.abs(a),12)),.177+.023*(1-a*a)*(1-b*b));
   uv.push(u,v);
   if(i<cols&&j<rows){const n=j*(cols+1)+i;ids.push(n,n+1,n+cols+1,n+1,n+cols+2,n+cols+1);}
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setIndex(ids);geo.computeVertexNormals();
 return geo;
}

let knuckleBone;
function phalanx(parent,material,x,y,z,len,radius,tilt=0){
 knuckleBone??=deformGeo(new T.CylinderGeometry(.70,1,1,8,4),60042,.062);
 const bone=mesh(parent,knuckleBone,material,x,y,z);
 bone.scale.set(radius,len,radius);bone.rotation.x=tilt;
 return bone;
}

function handRig(wrist,shell,inner,side){
 oval(wrist,shell,0,-.031,.004,.044,.057,.025);
 oval(wrist,shell,side*.016,-.031,.015,.033,.045,.020).rotation.z=side*.31;
 const digits=[];
 for(let finger=0;finger<5;finger++){
  const thumb=finger===4;
  const xx=thumb?side*.039:(finger-1.5)*.024;
  const length=thumb?.047:.056+Math.sin((finger+.5)*Math.PI/4)*.029;
  const pivot=joint(wrist,xx,thumb?-.028:-.074,thumb?.015:0);
  const tip=joint(pivot,0,-length*.58,0);
  const width=thumb?.011:.009;
  pivot.rotation.z=thumb?side*.66:(finger-1.5)*.03;
  oval(pivot,shell,0,.004,.003,width*1.19,width*.88,width*.96);
  phalanx(pivot,shell,0,-length*.29,0,length*.60,width*.81,0);
  oval(tip,shell,0,0,0,width*.92,width*.81,width*.80);
  phalanx(tip,shell,0,-length*.14,.003,length*.30,width*.67,-.18);
  oval(tip,inner,0,-length*.25,.008,width*.59,width*.58,width*.57);
  phalanx(tip,shell,0,-length*.335,.009,length*.23,width*.55,-.27);
  if(!thumb)tube(wrist,inner,[[xx*.27,-.001,-.015],[xx*.69,-.048,-.022],[xx,-.067,-.012]],.0024,5);
  digits.push({pivot,tip});
 }
 return digits;
}

function buildAnn(){
 const root=P.ann=joint(P.scene), hips=joint(root,0,.92,0), spine=joint(hips,0,.075,0);
 root.visible=false;root.name='Диктор';
 const wool=patina('ann-wool','#303949','175,164,137',true);
 const anodized=patina('ann-case','#928369','211,181,117',false);
 const suit=finish(mat({map:wool,emissive:0x222835,emissiveIntensity:.06}),'textile');suit.userData.fold=5127;
 const lapel=finish(mat({map:wool,color:0x989ea0}),'textile');
 const shirt=finish(mat({color:0xafa08c}),'textile');
 const tie=mat({color:0x74352e,roughness:.69});
 const leather=mat({color:0x201b1b,roughness:.68});
 const shell=finish(mat({color:0xc3ab8c,map:anodized,metalness:.22}),'enamel');
 const brass=finish(mat({color:0x786144,metalness:.42}),'iron');
 const metal=mat({color:0x32302c,map:anodized,metalness:.38,roughness:.6});
 const rubber=mat({color:0x1b1a1b,roughness:.7});
 const pilot=mat({color:0x692615,emissive:0xf06732,emissiveIntensity:.7});
 fabric(spine,suit,[[.0,.125,.08,0],[.04,.22,.124,0],[.20,.18,.13,0],[.39,.20,.134,-.012],[.52,.25,.127,0],[.57,.183,.106,0],[.595,.068,.075,0]]);
 fabric(hips,suit,[[-.1,.142,.083,0],[-.045,.167,.107,0],[.09,.171,.115,0],[.16,.13,.085,0]]);
 patch(spine,shirt,[[-.118,.532],[.117,.532],[.072,.322],[0,.277],[-.084,.354]],.136);
 patch(spine,tie,[[0,.493],[.036,.467],[.025,.409],[.051,.292],[.011,.248],[-.029,.283],[-.014,.411],[-.034,.464]],.14);
 patch(spine,lapel,[[-.157,.552],[-.09,.543],[-.049,.378],[.014,.248],[-.121,.359],[-.12,.416],[-.148,.427]],.151);
 patch(spine,lapel,[[.153,.554],[.095,.541],[.06,.366],[-.004,.244],[.103,.337],[.105,.419],[.151,.441]],.151);
 box(.088,.013,.009,shirt,.12,.388,.155,spine).rotation.z=.07;
 box(.026,.02,.007,brass,-.117,.447,.157,spine).rotation.z=-.13;
 for(let i=0;i<3;i++)oval(spine,leather,0,.086+i*.06,.137,.011,.011,.005);
 tube(spine,lapel,[[0,.235,.132],[-.007,.138,.134],[-.008,.041,.126]],.004,5);
 const limbs=[];
 for(const side of [-1,1]){
  const hip=joint(hips,side*.119,-.017,0), knee=joint(hip,0,-.445,.003), ankle=joint(knee,0,-.406,0);
  const shoulder=joint(spine,side*.226,.503,0), elbow=joint(shoulder,0,-.342,0), wrist=joint(elbow,0,-.307,.002);
  fabric(hip,suit,[[-.447,.052,.056,0],[-.36,.06,.068,0],[-.19,.073,.073,0],[-.03,.087,.094,0],[.056,.051,.07,0]]);
  fabric(knee,suit,[[-.415,.048,.056,0],[-.195,.055,.054,-.012],[-.05,.061,.06,-.004],[.01,.048,.052,0]]);
  oval(ankle,leather,0,-.008,.042,.063,.046,.13);
  box(.127,.022,.221,rubber,0,-.039,.036,ankle);
  tube(ankle,brass,[[-.038,.026,.05],[0,.038,.038],[.037,.026,.052]],.004,5);
  fabric(shoulder,suit,[[-.35,.045,.047,0],[-.18,.055,.064,-.003],[-.05,.069,.078,0],[.042,.053,.057,0]]);
  fabric(elbow,suit,[[-.293,.045,.049,0],[-.15,.049,.052,.006],[-.026,.054,.056,0],[.025,.041,.042,0]]);
  rod(elbow,shirt,[0,-.277,0],[0,-.316,0],.045,.042);
  for(let i=0;i<3;i++)oval(elbow,brass,side*.042,-.268+i*.026,.019,.004,.007,.006);
  const bone=finish(mat({color:0x554637,metalness:.13}),'skin');
  const digits=handRig(wrist,bone,rubber,side);
  wrist.children[0].scale.multiplyScalar(.86);
  digits.forEach(({pivot})=>pivot.scale.y=1.47);
  limbs.push({hip,knee,ankle,shoulder,elbow,wrist,digits});
 }
 rod(spine,metal,[0,.564,0],[0,.704,.007],.046,.057);
 for(const side of [-1,1]){
  patch(spine,shirt,[[side*.029,.608],[side*.106,.562],[side*.084,.515],[side*.047,.549]],.141);
  tube(spine,rubber,[[side*.039,.684,-.001],[side*.073,.604,.044],[side*.058,.553,.121],
   [side*.024,.515,.142],[side*.016,.457,.139]],.0064,14);
 }
 const head=joint(spine,0,.763,.006);
 casing(head,shell,.397,.319,.30,.037,.012,-.198,null,31951);
 casing(head,metal,.368,.278,.027,.043,.011,.106,null,27863);
 casing(head,metal,.377,.291,.006,.045,.003,.144,[.338,.258,.036]);
 casing(head,rubber,.361,.278,.023,.038,.008,.142,[.322,.235,.023]);
 const screenMat=mat({color:0x060a0c,roughness:.81,metalness:.08,emissive:0xe6ffe9,emissiveIntensity:1.5});
 const screen=mesh(head,crtSurface(),screenMat);
 screen.scale.set(.941,.94,1);
 const crack=P.ctex('ann-fracture',512,384,(g,w,h)=>{
  const center=[374,126];
  const paths=[
   [[480,21],[431,65],[410,88],center,[386,161],[368,202],[379,234],[362,282],[373,352]],
   [[500,180],[457,172],[423,151],center,[333,138],[315,155],[273,161],[237,199],[207,211]],
   [[407,0],[398,53],[384,70],center,[358,99],[336,80],[323,49],[284,32]],
   [[512,237],[471,217],[426,225],[398,203],[386,161]],
   [[367,197],[328,224],[322,263],[297,297]],
   [[411,87],[448,100],[464,125],[505,132]],
   [[333,138],[300,114],[269,111],[244,83]],
  ];
  for(const route of paths){
   for(const [color,width,delta] of [['rgba(0,10,12,.76)',3.3,1.1],['rgba(201,229,213,.76)',1.15,0]]){
    g.strokeStyle=color;g.lineWidth=width;g.beginPath();
    route.forEach(([x,y],i)=>i?g.lineTo(x+delta,y):g.moveTo(x+delta,y));g.stroke();
   }
  }
  const sheen=g.createLinearGradient(0,0,w,h);
  sheen.addColorStop(0,'#c1e6e927');sheen.addColorStop(.31,'#b8d6cf00');
  sheen.addColorStop(.83,'#9cc4c000');sheen.addColorStop(1,'#c1e6e924');
  g.fillStyle=sheen;g.fillRect(0,0,w,h);
 });
 const pane=finish(mat({map:crack,emissiveMap:crack,emissive:0xacd6cd,emissiveIntensity:.19,
  transparent:true,depthWrite:false,opacity:.71,metalness:.23}),'glass');
 const glass=mesh(head,screen.geometry,pane,0,0,.0032);
 glass.scale.copy(screen.scale);
 glass.renderOrder=1;
 const underGlass=mesh(head,screen.geometry,new T.MeshBasicMaterial({map:crack,color:0xaac9c6,
  transparent:true,depthWrite:false,opacity:.28}),0,0,.0015);
 underGlass.scale.copy(screen.scale);underGlass.renderOrder=1;
 for(let i=0;i<7;i++){
  box(.012,.10,.007,rubber,-.123+.037*i,0,-.211,head);
  box(.005,.027,.016,rubber,.213,-.013+i*.022,-.057,head);
 }
 for(const side of [-1,1])for(const y of [-.127,.118]){
  const screw=mesh(head,new T.CylinderGeometry(.008,.008,.005,9),brass,side*.172,y,.172);
  screw.rotation.x=Math.PI/2;
  box(.010,.0016,.0015,rubber,side*.172,y,.175,head).rotation.z=.9+side*.66+y*2;
 }
 tag('ann-serial',head,'ВОЛНА 09','ТЕЛЕМОНИТОР',-.093,-.153,.122,.17,.045);
 rod(head,brass,[.115,-.145,.127],[.115,-.145,.15],.014);
 oval(head,pilot,.152,-.144,.133,.007,.007,.005);
 rod(head,metal,[-.083,.159,-.061],[-.082,.205,-.065],.019,.014);
 rod(head,brass,[.072,.159,-.05],[.087,.207,-.075],.016,.011);
 const aerial=joint(head,-.082,.2,-.065);
 tube(aerial,brass,[[0,0,0],[-.056,.11,0],[-.134,.248,-.025]],.005);
 oval(aerial,brass,-.134,.248,-.025,.01,.01,.01);
 const snapped=joint(head,.087,.204,-.075);
 tube(snapped,metal,[[0,0,0],[.035,.093,-.032],[.081,.122,-.04]],.006);
 tube(head,rubber,[[.13,-.095,-.183],[.105,-.225,-.212],[.057,-.33,-.095]],.011);
 P.annL=new T.PointLight(0xc7e8d4,0,4.1,1.8);P.scene.add(P.annL);
 P.annGlow=P.addGlow(0x9fe8c0,.57,0,0,.217,head);
 P.annGlow.material.opacity=0;
 const keyLight=new T.PointLight(0xffd7bd,0,3.2,2);P.scene.add(keyLight);
 const grips=[-1,1].map(side=>{
  const wrist=joint(P.scene);
  wrist.visible=false;
  const dark=finish(mat({color:0x332e28,metalness:.05,emissive:0x141819,emissiveIntensity:.13}),'skin');
  const fingers=handRig(wrist,dark,rubber,side);
  fingers.forEach(({pivot})=>pivot.scale.y=1.34);
  tube(wrist,dark,[[.013,.097,-.021],[.009,.062,-.026],[-.011,.01,-.01],[.008,-.059,.021]],.029);
  return {wrist,fingers,side};
 });
 P.annP={screenMat};
 return {root,hips,spine,head,limbs,keyLight,aerial,snapped,pilot,grips,
  eye:new T.Vector3(0,.014,.168),drawT:0,face:'',impactPlayed:false};
}

function speaker(parent,size,enamel,rust,bell,collar,light,seed){
 const horn=joint(parent);
 horn.scale.setScalar(size);
 const outer=[[.071,-.158],[.076,-.12],[.104,-.08],[.143,-.035],[.195,.029],[.249,.072],[.26,.093]];
 const inner=[[.251,.097],[.227,.077],[.176,.042],[.119,-.003],[.08,-.071],[.057,-.128],[.053,-.15]];
 const make=(profile,material)=>{
  const geometry=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),32);
  const detail=mesh(horn,deformGeo(geometry,seed,.018,(_,y)=>limit((y+.035)*7)),material);
  detail.rotation.x=Math.PI/2;
 };
 make(outer,enamel);make(inner,bell);
 mesh(horn,deformGeo(new T.TorusGeometry(.257,.012,7,36),seed+1,.014),collar,0,0,.094);
 ring(horn,rust,.195,.007,0,0,.037);
 ring(horn,collar,.114,.006,0,0,-.011);
 oval(horn,collar,0,0,-.149,.071,.071,.015);
 oval(horn,light,0,0,-.13,.041,.038,.018);
 for(let i=0;i<4;i++){
  const a=(i+.5)*Math.PI/2;
  oval(horn,collar,.244*Math.cos(a),.244*Math.sin(a),.099,.013,.01,.008);
 }
 return horn;
}

function perforatedMembrane(){
 const shape=new T.Shape();shape.absarc(0,0,.073,0,TAU,false);
 for(let row=-3;row<=3;row++)for(let col=-3;col<=3;col++){
  const x=(col+(row%2)*.5)*.019,y=row*.017;
  if(x*x+y*y>.062**2)continue;
  const hole=new T.Path();hole.absarc(x,y,.0038,0,TAU,true);shape.holes.push(hole);
 }
 return new T.ExtrudeGeometry(shape,{depth:.004,curveSegments:4,bevelEnabled:false});
}

function choirRib(parent,metal,i,side){
 const y=.21-i*.105, r=1-i*.11;
 tube(parent,metal,[[side*.045,y,-.102],[side*.19*r,y-.065,-.04],
  [side*.177*r,y-.097,.08],[side*.066,y-.104,.139]],.017-i*.0015);
}

function buildCho(){
 const root=P.cho=joint(P.scene), thorax=joint(root);
 root.visible=false;root.name='Хор';
 const porcelain=patina('cho-enamel','#515950','189,170,132',false);
 const scarring=patina('cho-copper','#694b32','189,122,80',false);
 const enamel=finish(mat({map:porcelain,metalness:.55,side:T.DoubleSide}),'enamel');
 const rust=finish(mat({map:scarring,metalness:.34,side:T.DoubleSide}),'iron');
 const bellTone=P.ctex('cho-bell',96,128,(g,w,h)=>{
  const shades=g.createLinearGradient(0,0,0,h);
  shades.addColorStop(0,'#030303');shades.addColorStop(.47,'#080606');
  shades.addColorStop(.79,'#443e31');shades.addColorStop(1,'#63614e');
  g.fillStyle=shades;g.fillRect(0,0,w,h);
  for(let px=0;px<w;px+=6){g.fillStyle='rgba(19,16,12,.2)';g.fillRect(px,0,1,h);}
 });
 const bell=finish(mat({color:0x7d8982,map:bellTone,metalness:.37,side:T.DoubleSide}),'iron');
 const collar=mat({color:0x3a2d24,roughness:.59,metalness:.44});
 const tarp=mat({color:0x4d4639,map:porcelain,bumpMap:porcelain,bumpScale:.012,roughness:.86});
 const wire=mat({color:0x4a2820,roughness:.71,metalness:.35});
 const hot=mat({color:0x3a0c04,emissive:0xe6250b,emissiveIntensity:.75});
 const teeth=mat({color:0xaca18a,map:porcelain,roughness:.5,metalness:.22});
 oval(thorax,tarp,0,-.04,-.03,.158,.276,.151);
 oval(thorax,collar,0,-.28,-.067,.144,.203,.108);
 rod(thorax,collar,[0,-.54,-.052],[0,.18,-.121],.042,.048);
 tag('cho-label',thorax,'УЗЕЛ 07','ГРОМКОГОВОРИТЕЛЬ',.021,-.168,.105,.19,.055);
 const filaments=[];
 const mouths=[[-.016,.363,.086,1.02],[.253,.189,.051,.68],[-.222,.137,.101,.76]].map(([x,y,z,size],i)=>{
  const pivot=joint(thorax,x,y,z);
  const from=[x*.53,y-.17,-.126], to=[x,y,-.04];
  rod(thorax,wire,from,to,.047,.043);
  const horn=speaker(pivot,size,enamel,rust,bell,collar,hot,14597+97*i);
  horn.rotation.z=(i-1)*.34;
  const membrane=P.ctex('cho-membrane',128,128,(g,w,h)=>{
   g.fillStyle='#23120e';g.fillRect(0,0,w,h);
   for(let row=0;row<13;row++)for(let col=0;col<13;col++){
    const x=col*10+row%2*5,y=row*10;
    g.fillStyle='#c39c73';g.beginPath();g.arc(x+1,y+1,3.1,0,TAU);g.fill();
    g.fillStyle='#040303';g.beginPath();g.arc(x,y,2.7,0,TAU);g.fill();
   }
  });
  const throat=i?mat({map:membrane,roughness:.67,metalness:.42,emissive:0x44120c,emissiveIntensity:.28}):rust;
  const guard=mesh(horn,i?new T.CircleGeometry(.073,20):perforatedMembrane(),throat,0,0,-.113);
  guard.rotation.z=.51*i;
  tube(horn,hot,[[-.029,-.019,-.131],[.014,-.028,-.132],[.036,.01,-.130],[.013,.036,-.131],[-.013,.025,-.129]],.008,10);
  for(let j=0;j<(i===0?11:3);j++){
   const a=j*TAU/(i===0?11:3),rx=Math.cos(a),ry=Math.sin(a),bend=j%2?1:-1;
   const strand=joint(horn,rx*.041,ry*.041,-.108);
   tube(strand,j%3?wire:teeth,[[0,0,0],[-ry*.044*bend,rx*.048*bend,.030],
    [-rx*.058+ry*.027,-ry*.044,.070],[rx*.044,ry*.051,.123],[rx*.114,ry*.103,.155]],i===0?.0025:.0028,12);
   if(!i)filaments.push(strand);
  }
  return pivot;
 });
 const limbs=[];
 for(const side of [-1,1]){
  for(let i=0;i<5;i++)choirRib(thorax,i%2?collar:rust,i,side);
  for(let i=0;i<2;i++){
   const shoulder=joint(thorax,side*(.133+i*.015),.145-i*.38,-.003-i*.03);
   const link=.313-i*.029, fore=.325-i*.034;
   const elbow=joint(shoulder,0,-link,.03), wrist=joint(elbow,0,-fore,.014);
   oval(shoulder,collar,0,0,0,.055,.053,.045);
   rod(shoulder,teeth,[0,0,0],[0,-link,.03],.032,.025,true);
   rod(shoulder,rust,[side*.028,-.037,-.007],[side*.018,-link,.028],.011,.008);
   oval(elbow,wire,0,0,0,.043,.044,.037);
   rod(elbow,enamel,[0,0,0],[0,-fore,.014],.023,.014,true);
   tube(elbow,wire,[[0,-.01,.017],[side*.052,-.097,.029],[side*.027,-.218,.044],[0,-fore,.027]],.01);
   const jaws=[-1,1].map(branch=>{
    const pincer=joint(wrist,branch*.023,-.012,.012);
    const bend=.072+i*.015;
    tube(pincer,rust,[[0,0,0],[branch*.015,-bend*.49,.011],[branch*.012,-bend,.043],[branch*-.015,-bend-.021,.079]],.009,10);
    rod(pincer,teeth,[branch*.003,-bend,.044],[branch*-.019,-bend-.024,.085],.006,.0017);
    rod(pincer,teeth,[branch*.013,-bend*.53,.018],[branch*-.001,-bend*.81,.033],.004,.0019);
    return pincer;
   });
   limbs.push({side,rank:i,shoulder,elbow,wrist,jaws});
  }
  tube(thorax,wire,[[side*.24,.181,-.06],[side*.365,-.098,-.14],[side*.24,-.43,-.11],[side*.079,-.54,.105]],.015,16);
 }
 const tendrils=[];
 for(let i=0;i<5;i++){
  const tail=joint(thorax,(i-2)*.058,-.405,-.065);
  tube(tail,i%2?wire:rust,[[0,.03,0],[(i-2)*.035,-.097,-.08],[.064-i*.026,-.219,.016],[.038-i*.011,-.345+(i%3)*.033,.104]],.011,12);
  tendrils.push(tail);
 }
 const light=new T.PointLight(0xd9c8a2,0,2.8,2);P.scene.add(light);
 const glow=P.addGlow(0xb72719,.27,0,.343,.19,thorax);glow.material.opacity=0;
 const panel=P.ventGrp?.children.find(child=>child.children.some(part=>part.isInstancedMesh));
 const grille=panel?.children.find(part=>part.isInstancedMesh);
 const hatch=grille?joint(panel,0,-.18,.076):null;
 if(hatch){
  hatch.add(grille);
  grille.position.set(0,.18,-.076);
 }
 const flyingGrille=joint(P.scene);
 flyingGrille.visible=false;
 for(let i=0;i<7;i++){
  const y=-.14+i*.046;
  tube(flyingGrille,rust,[[-.22,y-.023,0],[-.07,y,.028],[.07,y+.017,-.025],[.20,y+.022,.014]],.010,9);
 }
 rod(flyingGrille,collar,[-.225,-.176,0],[-.211,.172,.019],.013);
 rod(flyingGrille,collar,[.198,-.151,.013],[.207,.178,.011],.013);
 P.choP={mouths,limbs};
 return {root,thorax,mouths,limbs,filaments,tendrils,light,glow,hot,hatch,flyingGrille,
  eye:new T.Vector3(0,.34,.092)};
}

function viewerScreen(g,w,h,progress=0,t=0,pupilScale=1,breathRows=0){
 const alpha=g.globalAlpha;
 let seed=(672914+Math.floor(t*18)*15781)>>>0;
 const next=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
 g.save(); g.scale(w/448,h/252);
 const cx=224+Math.sin(t*3)*2, scale=.81+progress*.41;
 const bleed=g.createRadialGradient(cx,101,18,cx,115,162);
 bleed.addColorStop(0,'#727a7b');bleed.addColorStop(.47,'#4b5253');bleed.addColorStop(1,'#081013');
 g.fillStyle=bleed;g.fillRect(0,0,448,252);
 for(let y=0;y<252;y+=2){
  const row=(y-100-breathRows)/scale, shape=Math.abs(row)<84?Math.sqrt(1-(row/85)**2):0;
  const width=row<61?shape*(55+9*Math.sin(row/40)):.28*(row-60)**1.45+27;
  const slip=next()<.082?(next()-.5)*43:Math.sin(y*2.9+t)*1.9;
  const torn=next()*6;
  const left=cx-width*scale+slip-torn, right=cx+width*scale+slip+torn;
  const grain=107+next()*86+shape*21;
  g.globalAlpha=alpha*(.5+progress*.5);
  if(width>3){
   g.fillStyle=`rgb(${grain*.83|0},${grain*.91|0},${grain|0})`;
   g.fillRect(left,y,right-left,1+Number(next()>.77));
   g.fillStyle=next()>.55?'#080d10':'#283035';
   g.fillRect(left+next()*(right-left),y,8+next()*48,1);
   if(next()<.45){g.fillStyle='#bfc9c9';g.fillRect(right-3,y,5+next()*14,1);}
   for(const side of [-1,1]){
    const ty=(row-(side*3-.5))/14;
    if(Math.abs(ty)>1.65)continue;
    const width=Math.sqrt(1.65**2-ty**2)*13*scale;
    const eye=cx+side*25*scale+side*ty*2+slip*.30;
    const bend=Math.sin(y*1.91+t*13)*6+(next()-.5)*7;
    for(let offset=-width;offset<width;offset+=3){
     const fade=Math.exp(-((offset/(13*scale))**2+ty**2)*1.22);
     g.globalAlpha=alpha*(.35+.48*progress)*fade;
     g.fillStyle='#020509';g.fillRect(eye+offset,y,3.7,1.5);
     if(next()<fade*.46){
      g.globalAlpha*=.59;g.fillRect(eye+offset+bend,y,3+next()*9,1);
     }
    }
   }
  }
  g.globalAlpha=alpha*(.21+next()*.43);
  g.fillStyle=next()>.52?'#ced8d6':'#03080d';
  for(let n=0;n<3;n++)g.fillRect(next()*448,y,2+next()*51,1);
 }
 g.translate(cx,100+breathRows);g.scale(scale,scale);
 for(const side of [-1,1]){
  g.save();g.translate(side*25,side*3-.5);g.rotate(side*.13);
  g.scale(1,.62);
  const sink=g.createRadialGradient(0,0,1,0,0,25);
  sink.addColorStop(0,'#000306d9');sink.addColorStop(.44,'#06101599');sink.addColorStop(1,'#08101300');
  g.globalAlpha=alpha*(.46+.37*progress);
  g.fillStyle=sink;g.fillRect(-25,-25,50,50);
  g.translate(Math.sin(t*4+side*.7)*1.4,-1+side*.45);g.scale(pupilScale,3.2*pupilScale);
  const phosphor=g.createRadialGradient(0,0,0,0,0,3);
  phosphor.addColorStop(0,'#d1e6e3e8');phosphor.addColorStop(.36,'#91bfc498');phosphor.addColorStop(1,'#759ea400');
  g.globalAlpha=alpha*(.25+.30*progress+.19*Math.sin(t*17+side)**2);
  g.fillStyle=phosphor;g.fillRect(-3,-3,6,6);
  g.restore();
 }
 g.restore();
 g.save();g.scale(w/448,h/252);
 for(let y=0;y<252;y+=2){
  g.globalAlpha=alpha*(.13+next()*.39);g.fillStyle='#02070a';g.fillRect(0,y,448,1);
 }
 for(let i=0;i<4;i++){
  const y=(t*(37+i*19)+i*67)%252;
  g.globalAlpha=alpha*(.18+progress*.24);g.fillStyle=i%2?'#19262c':'#c1c9c8';g.fillRect(0,y,448,1+i);
 }
 g.restore();
}
DE.paintViewer=viewerScreen;

function glassPalm(g,w,h){
 const rnd=P.rng(162409),sx=w/128,sy=h/160;
 g.scale(sx,sy);
 const pads=[[60,101,33],[24,94,11],[38,61,10],[46,40,10],[62,32,11],[78,39,10],[92,59,9]];
 for(const [x,y,r] of pads){
  const trace=g.createRadialGradient(x,y,r*.27,x,y,r);
  trace.addColorStop(0,'#8198a52b');trace.addColorStop(.59,'#c0d9e27e');trace.addColorStop(1,'#b2dce700');
  g.fillStyle=trace;g.fillRect(x-r,y-r,r*2,r*2);
  for(let i=0;i<40;i++){
   const angle=rnd()*TAU,d=r*Math.sqrt(rnd()),xx=x+Math.cos(angle)*d,yy=y+Math.sin(angle)*d;
   g.fillStyle=i%3?'#d5eff6ae':'#81a4b6a0';g.fillRect(xx,yy,.6+rnd()*.9,.4+rnd()*.8);
  }
 }
 g.strokeStyle='#9abece55';g.lineWidth=.7;
 for(let i=0;i<22;i++){
  const x=28+rnd()*68,y=86+rnd()*44;
  g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+.45,y+4,x+rnd()*1.3,y+5+rnd()*9);g.stroke();
 }
}

function buildViewer(){
 const root=joint(P.scene,1.75,1.60,-2.87), head=joint(root,0,.22,0);
 root.visible=false;root.name='Зритель';
 const texture=patina('viewer-cloth','#141a1e','102,107,107',true);
 const darkness=finish(mat({map:texture,color:0x5e7178,side:T.DoubleSide,emissive:0x1b242a,emissiveIntensity:.11}),'textile');
 darkness.userData.fold=371604;
 const surface=finish(mat({map:texture,color:0x45545b,emissive:0x1f3038,emissiveIntensity:.16,side:T.DoubleSide}),'textile');
 const pressedSkin=finish(mat({map:texture,color:0x666b6f,emissive:0x36515c,emissiveIntensity:.12}),'skin');
 const seam=mat({color:0x06090b,roughness:.96,emissive:0x262d37,emissiveIntensity:.04});
 const pupil=mat({color:0x070c10,emissive:0xcddce6,emissiveIntensity:.32});
 fabric(root,darkness,[[-1.68,.245,.094,-.14],[-.78,.269,.10,-.12],[-.40,.34,.15,-.12],
  [-.21,.385,.155,-.11],[-.083,.31,.125,-.05],[.054,.13,.093,-.005],[.176,.083,.071,-.012]],18,
  (x,y,z,a)=>[x+.021*Math.sin(y*6),y-.027*Math.sin(a),z+.017*Math.sin(a*3+y*10)]);
 const contactMap=P.ctex('viewer-hand-contact',128,160,glassPalm);
 const palms=[-1,1].map((side,i)=>{
  const x=side*(.385+i*.048),y=-.035+side*.14;
  const palm=joint(root,x,y,.34);palm.rotation.set(Math.PI-.04,.10*side,-.094*side);
  oval(root,darkness,x*.82,y-.39,.041,.082,.30,.096).rotation.z=side*.46;
  rod(root,darkness,[x*.68,y-.44,.05],[x,y+.02,.27],.066,.033);
  const fingers=handRig(palm,pressedSkin,seam,side);
  fingers.forEach(({pivot,tip},finger)=>{
   pivot.rotation.x=.055+finger%3*.028;tip.rotation.x=.09+finger%2*.051;
   if(finger<4)pivot.rotation.z=(finger-1.5)*.19;
  });
  palm.scale.set(1.29,1.61,.78);
  const contact=pln(.24,.286,new T.MeshBasicMaterial({map:contactMap,color:0xaee1f1,
   transparent:true,opacity:0,depthWrite:false}),x,y+.095,.413,root);
  contact.scale.x*=-side;contact.rotation.z=-side*.10;contact.renderOrder=6;
  return {palm,contact,x,y,side};
 });
 fabric(head,darkness,[[-.236,.035,.048,-.040],[-.199,.086,.091,-.035],[-.127,.128,.101,-.032],
  [-.048,.150,.121,-.048],[.023,.149,.115,-.051],[.098,.142,.107,-.047],[.168,.111,.093,-.052],[.219,.077,.057,-.061],[.24,.016,.027,-.065]]);
 const face=joint(head,.014,-.023,.048);
 face.rotation.z=.06;
 fabric(face,surface,[[-.182,.020,.012,-.018],[-.141,.071,.041,-.012],[-.069,.096,.050,-.009],
  [.004,.103,.054,-.011],[.072,.105,.041,-.014],[.111,.086,.028,-.024],[.149,.036,.015,-.027]]);
 for(const side of [-1,1]){
  const socket=joint(head,side*.054,.028,.092); socket.rotation.z=side*.16;
  patch(socket,seam,[[-.029,.001],[-.018,.009],[.014,.007],[.030,-.001],[.012,-.009],[-.016,-.008]],0);
  box(.0024,.0054,.0013,pupil,.004,-.002,.0012,socket);
  tube(head,seam,[[side*.13,.126,.035],[side*.108,.055,.089],[side*.086,-.02,.099],[side*.097,-.085,.071]],.004);
 }
 const condensation=P.ctex('viewer-contact',384,320,(g,w,h)=>{
  let seed=28739;
  const next=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  for(const [x,y,r] of [[188,128,102],[100,166,52],[293,156,55]]){
   const cloud=g.createRadialGradient(x,y,3,x,y,r);
   cloud.addColorStop(0,'#83b4c041');cloud.addColorStop(.43,'#8bacb51b');cloud.addColorStop(1,'#7996aa00');
   g.fillStyle=cloud;g.fillRect(x-r,y-r,r*2,r*2);
  }
  for(let j=0;j<310;j++){
   const x=next()*w,y=next()*h,d=.3+next()*1.5;
   if(((x-192)/180)**2+((y-160)/134)**2>next())continue;
   g.fillStyle='#daeaff7a';g.fillRect(x,y,d,1);
   if(j%9===0){g.fillStyle='#74a2af55';g.fillRect(x,y+.8,1,6+next()*29);}
  }
  for(const [x,y,d] of [[95,190,-1],[283,142,1]]){
   g.save();g.translate(x,y);g.rotate(d*.16);
   g.strokeStyle='#8aadb764';g.lineWidth=2;
   g.beginPath();g.ellipse(0,3,12,16,.09,0,Math.PI);g.stroke();
   for(let n=0;n<4;n++){
    const dx=(n-1.5)*7, length=19+Math.sin((n+1)*Math.PI/5)*9;
    g.beginPath();g.moveTo(dx,-6);g.quadraticCurveTo(dx+d*2,-15,dx+d*3,-length);g.stroke();
    g.fillStyle='#11252a65';g.fillRect(dx+d,-length,2,length-9);
   }
   g.restore();
  }
 });
 const fogPane=pln(1.75,1.47,new T.MeshBasicMaterial({
  map:condensation,transparent:true,opacity:0,depthWrite:false,
 }),0,.008,.409,root);
 fogPane.renderOrder=5;
 const arc=joint(root,0,.035,.421), arcMat=new T.MeshBasicMaterial({color:0xa0daff,transparent:true,opacity:0,
  depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
 for(const side of [-1,1]){
  const bolt=[[side*.58,.61,0],[side*.53,.37,-.006],[side*.61,.285,0],[side*.41,.203,.01],
   [side*.45,.117,.004],[side*.30,-.084,0],[side*.35,-.17,0],[side*.14,-.44,.01]];
  tube(arc,arcMat,bolt,.0032,31);
  tube(arc,arcMat,[bolt[3],[side*.26,.14,0],[side*.23,.19,0],[side*.123,.15,.01]],.0019,12);
  tube(arc,arcMat,[bolt[2],[side*.42,.27,0],[side*.33,.44,0],[side*.12,.48,-.005]],.0016,14);
 }
 const glint=new T.PointLight(0xa8cee0,0,2.6,2);P.scene.add(glint);
 const raster=P.cv(448,252,viewerScreen);
 const screen=P.tx(raster);
 return {root,head,pupil,palms,pressedSkin,raster,context:raster.getContext('2d'),texture:screen,fogPane,glint,arc,arcMat,drawT:0,
  override:false,lockT:0,eye:new T.Vector3(0,-.004,.096)};
}

function film(parent,material,route,width){
 const path=new T.CatmullRomCurve3(route.map(v=>new T.Vector3(...v)));
 const positions=[],uv=[],index=[],steps=16;
 for(let i=0;i<=steps;i++){
  const k=i/steps,p=path.getPointAt(k);
  const tangent=path.getTangentAt(k);
  const edge=new T.Vector3(-tangent.y,tangent.x,.24*Math.sin(k*9)+.045).normalize()
   .multiplyScalar(width*(.49+.047*Math.sin(k*31)+.026*Math.sin(k*73)));
  const lip=new T.Vector3().crossVectors(tangent,edge).normalize().multiplyScalar(.0011);
  positions.push(...p.clone().sub(edge),...p.clone().add(edge),...p.clone().sub(edge).add(lip),...p.clone().add(edge).add(lip));
  uv.push(0,k*3.2,1,k*3.2,0,k*3.2,1,k*3.2);
  if(i<steps){
   const a=i*4,b=a+4;
   index.push(a,a+1,b,a+1,b+1,b,a+2,b+2,a+3,a+3,b+2,b+3,a,b,a+2,b,b+2,a+2,a+1,a+3,b+1,b+1,a+3,b+3);
  }
 }
 const end=steps*4;index.push(0,2,1,1,2,3,end,end+1,end+2,end+1,end+3,end+2);
 const shape=new T.BufferGeometry();
 shape.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 shape.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 shape.setIndex(index);shape.computeVertexNormals();
 return mesh(parent,shape,material);
}

function editorGear(){
 const rim=new T.Shape(),teeth=13;
 for(let i=0;i<teeth*4;i++){
  const a=i*TAU/(teeth*4),r=i%4===1||i%4===2?.0136:.0104;
  const x=Math.cos(a)*r,y=Math.sin(a)*r;
  if(i)rim.lineTo(x,y);else rim.moveTo(x,y);
 }
 rim.closePath();
 const hole=new T.Path();hole.absarc(0,0,.0034,0,TAU,true);rim.holes.push(hole);
 return deformGeo(new T.ExtrudeGeometry(rim,{depth:.004,bevelEnabled:false}),572891,.00031);
}

function buildEditor(){
 const root=joint(P.scene), torso=joint(root,0,1.05,0), head=joint(torso,0,.55,.13);
 root.name='Монтажёр';root.visible=false;
 const overcoat=patina('editor-coat','#35392d','104,109,99',true);
 const skinMap=patina('editor-skin','#63584a','91,79,65',false);
 const steelMap=patina('editor-rollers','#675045','189,136,106',false);
 const muslin=P.ctex('editor-muslin',256,256,(g,w,h)=>{
  const rnd=P.rng(681762);
  g.fillStyle='#898477';g.fillRect(0,0,w,h);
  for(let i=0;i<36;i++){
   const x=rnd()*w,y=rnd()*h,r=12+rnd()*49;
   const stain=g.createRadialGradient(x,y,2,x,y,r);
   stain.addColorStop(0,i%3?'#29170e8f':'#2a343798');stain.addColorStop(1,'#22211900');
   g.fillStyle=stain;g.fillRect(x-r,y-r,r*2,r*2);
  }
  for(let i=0;i<3600;i++){
   const x=rnd()*w,y=rnd()*h;g.fillStyle=i%3?'#b8b6a34b':'#25262472';
   g.fillRect(x,y,1+rnd()*.5,1+rnd()*3);
  }
 });
 const coat=finish(mat({map:overcoat,side:T.DoubleSide}),'textile');coat.userData.fold=9094;
 const skin=finish(mat({map:skinMap,color:0x78716b}),'skin');
 const wrapMat=finish(mat({map:muslin,color:0xada89a,side:T.DoubleSide}),'textile');
 const gauze=finish(mat({map:muslin,color:0xd3cfc0,side:T.DoubleSide}),'textile');
 const oil=mat({color:0x1f2927,roughness:.52,metalness:.48});
 const steel=finish(mat({map:steelMap,metalness:.52,side:T.DoubleSide}),'iron');
 const socket=mat({color:0x020406,roughness:.98});
 const gleam=mat({color:0x14191a,roughness:.31,metalness:.11,emissive:0x8da4af,emissiveIntensity:.023});
 const scaleInk=P.ctex('editor-film',48,96,(g,w,h)=>{
  const sheen=g.createLinearGradient(0,0,w,0);
  sheen.addColorStop(0,'#262423');sheen.addColorStop(.23,'#1e1918');sheen.addColorStop(.6,'#45382c');sheen.addColorStop(1,'#151617');
  g.fillStyle=sheen;g.fillRect(0,0,w,h);
  g.fillStyle='#121718';
  for(let y=0;y<h;y+=16){g.fillRect(3,y+2,5,7);g.fillRect(w-8,y+2,5,7);}
  for(let y=0;y<h;y+=24){g.fillStyle='#0e1111';g.fillRect(8,y+1,w-16,2);g.fillStyle='#6d5742';g.fillRect(9,y+3,w-18,1);}
 });
 scaleInk.wrapT=T.RepeatWrapping;
 const tape=finish(mat({map:scaleInk,metalness:.25,side:T.DoubleSide,emissive:0x382519,emissiveIntensity:.12}),'polyester');
 fabric(torso,coat,[[-.46,.176,.104,0],[-.32,.183,.101,-.015],[-.12,.128,.091,-.035],[.16,.13,.096,-.02],
  [.39,.206,.106,.008],[.48,.139,.101,.023],[.52,.079,.095,.083]],24,
  (x,y,z,a)=>[x-.031*Math.sin(y*4+.7),y+.032*Math.sin(a)*limit((y-.23)*5),z+.019*Math.sin(a*4+y*11)]);
 patch(torso,oil,[[-.12,.44],[-.065,.465],[.002,.36],[-.043,.21],[-.098,.31]],.13);
 patch(torso,oil,[[.103,.452],[.059,.465],[.002,.36],[.043,.21],[.085,.31]],.133);
 for(let i=0;i<8;i++){
  const x=-.167+i*.046, y=-.47+Math.cos(i*23)*.03;
  const rag=patch(torso,coat,[[x-.033,y+.13],[x+.025,y+.15],[x+.029,y-.012],[x+.013,y-.061],[x-.005,y-.078],[x-.018,y-.039]],.089-i%2*.117);
  rag.rotation.x=.12*Math.sin(i*32);
  tube(torso,oil,[[x,y,.097],[x+.014,y-.038,.106],[x-.025,y-.076,.119]],.0025,5);
 }

 for(const side of [-1,1]){
  const leg=joint(root,side*.104,.88,0);
  fabric(leg,coat,[[-.44,.051,.064,.065],[-.21,.063,.06,.016],[.03,.07,.072,0]]);
  rod(leg,oil,[0,-.40,.07],[-side*.017,-.825,.055],.056,.044);
  oval(leg,oil,-side*.017,-.835,.104,.053,.041,.108);
 }
 const arms=[-1,1].map(side=>{
  const upper=joint(torso,side*.183,.394+side*.039,.020),lower=joint(upper,0,-.31,.018),wrist=joint(lower,0,-.334,.019);
  fabric(upper,coat,[[-.343,.045,.052,0],[-.17,.055,.061,0],[.032,.066,.07,0]]);
  fabric(lower,coat,[[-.324,.034,.041,.014],[-.17,.041,.052,0],[0,.049,.053,0]]);
  rod(wrist,steel,[0,.023,0],[0,-.029,0],.025);
  const fingers=handRig(wrist,skin,oil,side);
  film(wrist,tape,[[-.039,.032,-.014],[-.031,.012,.019],[.011,-.005,.025],[.04,-.01,.003]],.011);
  film(wrist,tape,[[.031,.033,.019],[-.023,.011,.034],[-.042,-.034,.019],[.029,-.066,.022]],.009);
  return {upper,lower,wrist,fingers,side};
 });
 const bones=[[-.207,.015,.037,.012],[-.187,.030,.045,.019],[-.152,.043,.070,.007],[-.118,.067,.086,-.014],
  [-.083,.086,.100,-.016],[-.054,.105,.106,-.016],[-.025,.122,.113,-.018],[.004,.124,.118,-.020],
  [.027,.118,.121,-.020],[.046,.116,.120,-.023],[.061,.119,.119,-.022],[.079,.119,.121,-.022],
  [.097,.117,.112,-.022],[.128,.104,.111,-.029],[.161,.097,.104,-.040],[.191,.09,.084,-.042],
  [.226,.072,.071,-.054],[.254,.036,.037,-.065]];
 const sculpt=(x,y,z,a)=>{
  const side=x<0?-1:1,front=-Math.cos(a);
  const orbit=Math.exp(-(((x-side*(side<0?.055:.046))/.032)**2+((y-(side<0?.045:.055))/.025)**2));
  const cheek=Math.exp(-(((Math.abs(x)-.088)/.031)**2+((y+.014-side*.01)/.032)**2));
  const bridge=.020*Math.exp(-((x/.021)**2+((y-.017)/.055)**2));
  const dx=.011*Math.sin(y*14+.47)+.006*Math.sin(a*3+y*26),fold=.0048*Math.sin(y*97+Math.sin(a*2)*1.7);
  return [x+dx,y+side*.009*Math.sin(a)**2,z+fold+Math.max(0,front)*(-.069*orbit+.034*cheek+bridge)];
 };
 const skull=fabric(head,wrapMat,bones,40,sculpt);skull.name='Савельев · вдавленные глазницы и скулы';
 const hood=mesh(head,deformGeo(new T.SphereGeometry(1,18,14),5109,.037),coat,-.018,.145,-.069);
 hood.scale.set(.102,.123,.079);hood.rotation.z=.26;
 const socketGeo=deformGeo(new T.SphereGeometry(1,20,14),42127,.078);
 for(const side of [-1,1]){
  const orbit=joint(head,side*.051+.008,side<0?.046:.055,.041);
  orbit.rotation.z=side*.19+.08;
  mesh(orbit,socketGeo,socket,0,-.002,.001).scale.set(side<0?.024:.027,.0146,.0064);
  const iris=oval(orbit,gleam,side*.003,-.003,.006,side<0?.004:.0035,.0037,.0029);
  iris.rotation.z=side*.25;
  rod(orbit,gleam,[-.002,-.001,.009],[.002,.0002,.0096],.00051,.00022);
  film(orbit,tape,[[-.031,.025,.023],[-.014,.027,.038],[.009,.026,.035],[.034,.014,.026]],.010);
 }
 const fitted=(a,y,raise)=>{
  let i=1;while(i<bones.length-1&&bones[i][0]<y)i++;
  const from=bones[i-1],to=bones[i],n=limit((y-from[0])/(to[0]-from[0]));
  return sculpt(Math.sin(a)*(mix(from[1],to[1],n)+raise),y,
   mix(from[3],to[3],n)-Math.cos(a)*(mix(from[2],to[2],n)+raise),a);
 };
 const layerPlan=[
  [.216,1.05,5.02,-.035,.035,0],[.175,1.12,5.02,.024,.034,0],[.173,1.53,4.84,-.052,.026,1],
  [.139,1.04,4.77,.046,.038,0],[.119,1.24,5.02,-.043,.031,1],[.093,1.09,4.93,.033,.027,0],
  [.082,1.02,3.16,-.044,.014,1],[.083,3.10,5.22,.051,.019,1],
  [-.009,1.05,2.99,-.055,.029,0],[.004,3.19,4.99,.067,.022,1],[-.039,1.38,3.23,-.015,.038,1],
  [-.042,3.44,5.12,.054,.024,0],[-.069,1.11,2.62,.09,.025,0],[-.076,3.58,5.26,-.062,.031,1],
  [-.162,1.07,5.04,.034,.031,0],[-.183,1.30,4.70,-.026,.020,1],
 ];
 for(const [i,[y,from,to,slant,width,black]] of layerPlan.entries()){
  const route=Array.from({length:10},(_,j)=>{
   const u=j/9;return fitted(mix(from,to,u),y+slant*(u-.5)+.007*Math.sin(u*TAU+i),.006+i%3*.003);
  });
  const layer=film(head,black?tape:gauze,route,width);layer.name='Бандаж · слой '+(i+1);
 }
 const tails=[[-.114,.115,.035,-1],[.116,.040,.026,1],[.055,-.124,.087,1]].map(([x,y,z,side],i)=>{
  const pivot=joint(head,x,y,z);
  film(pivot,i%2?gauze:tape,[[0,0,-.005],[side*.033,-.044,.017],[side*.012,-.095,.036],
   [side*.045,-.132,.029],[side*.039,-.209+i*.026,.049]],.021+i*.007);
  return pivot;
 });
 const jaw=joint(head,.009,-.098,.081);jaw.rotation.set(.114,-.12,.14);
 patch(jaw,socket,[[-.077,.015],[-.051,.029],[.024,.022],[.067,.013],[.052,-.037],[-.013,-.052],[-.070,-.034]],.013);
 patch(jaw,steel,[[-.076,.016],[-.056,.029],[.007,.020],[.052,.031],[.070,.012],[.042,.008],[.017,.012],[-.036,.009]],.027);
 patch(jaw,steel,[[-.073,-.023],[-.064,-.034],[-.008,-.052],[.062,-.030],[.057,-.019],[.027,-.025],[-.019,-.033],[-.065,-.014]],.028);
 const gearGeo=editorGear();
 const rollers=[[-.054,.007,.031],[.041,-.017,.037],[.064,.006,.032]].map(([x,y,z],i)=>{
  const axle=joint(jaw,x,y,z);
  mesh(axle,gearGeo,steel).scale.setScalar(i===1?1.22:.86+i*.08);
  const hub=mesh(axle,new T.CylinderGeometry(.0051,.0051,.011,8),oil,0,0,.001);hub.rotation.x=Math.PI/2;
  return axle;
 });
 const pinch=joint(jaw,-.002,-.013,.037);pinch.rotation.set(.22,-.28,-.43);
 const spindle=mesh(pinch,deformGeo(new T.CylinderGeometry(.0062,.008,.068,10,4),31912,.0018),steel);
 spindle.rotation.z=Math.PI/2;
 tube(jaw,steel,[[-.071,.019,.020],[-.066,.010,.038],[-.051,-.016,.050],[-.063,-.027,.038]],.006,10);
 tube(jaw,oil,[[.068,.014,.021],[.071,-.001,.024],[.055,-.019,.035],[.055,-.032,.041]],.0045,9);
 film(jaw,tape,[[-.050,.010,.044],[-.022,.004,.035],[.006,-.014,.048],[.030,-.022,.037],[.008,-.026,.010]],.012);
 const wraps=[];
 for(let i=0;i<6;i++){
  const band=joint(torso,0,.40-i*.108,0);
  film(band,tape,[[-.13,-.045,-.066],[-.176,-.012,.029],[-.096,.009,.103],[.084,.027,.106],[.174,.039,.024],[.088,.051,-.083]],.028+i%2*.012);
  wraps.push(band);
 }
 film(head,tape,[[-.112,.11,-.071],[-.151,.03,.052],[-.118,-.103,.135],[-.039,-.163,.171],[.055,-.13,.178],[.121,-.099,.102]],.043);
 const streamers=[-1,1].map(side=>{
  const strand=joint(torso,side*.10,-.22,-.02);
  film(strand,tape,[[0,.03,0],[side*.15,-.26,.15],[side*.065,-.43,.51],
   [side*.38,-.56,.7],[side*.52,-.63,1.26]],.045);
  return strand;
 });
 const subfloor=joint(P.scene,3.0,.028,.60);
 subfloor.visible=false;
 subfloor.rotation.y=-1.57;
 film(subfloor,tape,[[0,0,0],[-.11,.022,.15],[.08,.008,.58],[.18,.015,.92],[.29,.006,1.32]],.051);
 const lash=joint(P.scene,.12,1.15,1.30);
 lash.visible=false;
 const crossings=[-1,1].map(side=>{
  const strip=joint(lash,0,0,side*.038);
  film(strip,tape,[[-.65,-.25,0],[-.32,.07,side*.04],[.10,.023,.017],[.36,.11,-.026],[.66,.43,0]],side<0?.073:.045);
  return strip;
 });
 const light=new T.PointLight(0xcfd5bd,0,2.8,2);P.scene.add(light);
 const attackHands=[-1,1].map(side=>{
  const wrist=joint(P.scene);wrist.visible=false;
  const digits=handRig(wrist,skin,oil,side);
  film(wrist,tape,[[.042,.023,-.019],[-.046,-.008,.017],[.038,-.037,.023],[-.029,-.068,.012]],.019);
  tube(wrist,oil,[[0,.121,-.018],[.036,.048,.005],[-.021,-.005,.008]],.016,10);
  return {wrist,digits,side};
 });
 return {root,torso,head,arms,rolls:rollers,streamers,wraps,tails,subfloor,lash,crossings,attackHands,light,
  eye:new T.Vector3(0,-.022,.082)};
}

function paintSilenceTag(g,w,h,t){
 g.clearRect(0,0,w,h);
 g.textAlign='center';g.textBaseline='middle';g.font='bold 92px monospace';
 const frame=Math.floor(t*17);
 for(let y=0;y<h;y+=3){
  const shift=Math.sin(y*3.3+frame*7)*2.2+(y%21===0?Math.sin(frame)*14:0);
  g.save();g.beginPath();g.rect(0,y,w,2.2);g.clip();
  g.fillStyle='#721422';g.fillText('06:12',w*.5+shift+6,h*.55+1);
  g.fillStyle='#6291a1';g.fillText('06:12',w*.5+shift-3,h*.55-1);
  g.fillStyle=y%21?'#f3dfe2':'#fffffb';g.fillText('06:12',w*.5+shift,h*.55);
  g.restore();
 }
}

function paintSilenceStatic(g,w){
 const random=P.rng(166907);
 const edges=[
  [24,147,227],[53,107,268],[88,85,295],[124,76,302],[171,88,279],
  [204,106,274],[243,94,251],[286,130,229],[315,160,211],[341,183,192],
 ];
 for(let i=1;i<edges.length;i++){
  const [top,leftTop,rightTop]=edges[i-1],[bottom,leftBottom,rightBottom]=edges[i];
  for(let y=top;y<bottom;y+=3){
   const u=(y-top)/(bottom-top);
   const tear=random()<.18?(random()-.5)*63:(random()-.5)*19;
   const left=mix(leftTop,leftBottom,u)+tear,right=mix(rightTop,rightBottom,u)+tear;
   if(random()<.31)continue;
   for(let x=left;x<right;x+=3+random()*16){
    if(random()<.30)continue;
    const value=36+Math.floor(random()*77);
    g.fillStyle=`rgba(${value-9},${value},${value+8},${.23+random()*.54})`;
    g.fillRect(x,y,Math.min(right-x,4+random()*26),1+random()*2.5);
   }
   if(y%7===0){
    g.fillStyle=y%2?'rgba(57,87,96,.31)':'rgba(87,62,63,.27)';
    g.fillRect(Math.max(0,left-20),y+1,Math.min(w-left+20,(right-left)*.66),1.5);
   }
  }
 }
}

P.silenceStaticShift=function(t){
 const frame=Math.floor(t*9);
 const slip=!safe&&(frame%13===3||frame%13===4||frame%17===10);
 return slip?Math.sin(frame*2.71):0;
};

P.poseSilenceStatic=function(face,t){
 const shift=P.silenceStaticShift(t);
 face.position.set(.004+.037*shift,.020+.013*shift,.108);
 face.material.opacity=safe?.70:shift?.96:.78;
};

function buildSilence(){
 const root=joint(P.scene,1.47,0,-3.45),body=joint(root,0,.98,0),head=joint(body,0,.65,.032);
 root.name='Тишина';root.visible=false;
 const jacket=patina('sil-coat','#121c22','113,154,172',true);
 const fabricMat=finish(mat({map:jacket,emissive:0x1d3441,emissiveIntensity:.14}),'textile');fabricMat.userData.fold=846029;
 const lapel=mat({color:0x3c5260,roughness:.78,emissive:0x4e6f7d,emissiveIntensity:.27});
 const darkFabric=finish(fabricMat.clone(),'textile');
 darkFabric.color.set(0x82919b);darkFabric.emissiveIntensity=.065;
 const darkLapel=lapel.clone();
 darkLapel.color.set(0x202c34);darkLapel.emissiveIntensity=.10;
 const neck=mat({color:0x091318,roughness:.92});
 fabric(body,fabricMat,[[-.30,.176,.117,0],[-.14,.194,.116,0],[.075,.178,.102,0],[.33,.217,.122,0],
  [.425,.252,.122,0],[.482,.233,.115,-.002],[.517,.142,.081,.019],[.553,.104,.076,.017]],22,
  (x,y,z,a)=>[x-.017*Math.sin(y*15),y+.035*Math.sin(a)*limit((y-.29)*5),z-.016*Math.sin(a*4+y*18)]);
 oval(body,neck,0,.535,.012,.075,.107,.074);
 patch(body,lapel,[[-.14,.49],[-.067,.527],[.008,.413],[-.068,.375],[-.12,.419]],.129);
 patch(body,lapel,[[.135,.493],[.069,.527],[.004,.41],[.073,.372],[.121,.436]],.129);
 for(const side of [-1,1]){
  fabric(body,lapel,[[.48,.10,.07,.029],[.526,.106,.081,.019],[.578,.076,.065,.010]],16,
   (x,y,z,a)=>[x,y+side*.095*limit((y-.48)*9)*Math.sin(a),z-.045*Math.cos(a)*side]);
  tube(body,lapel,[[side*.204,.463,.059],[side*.231,.402,.091],[side*.222,.293,.088]],.006,12);
 }
 tube(body,neck,[[.012,.451,.135],[.008,.284,.123],[-.014,.087,.101],[-.018,-.245,.119]],.0064,14);
 for(const side of [-1,1]){
  const arm=joint(body,side*.209,.421,.025);arm.rotation.z=side*.071;
  fabric(arm,fabricMat,[[-.635,.049,.043,0],[-.34,.058,.059,0],[-.14,.077,.073,0],[.062,.077,.077,0]]);
  oval(arm,neck,0,-.697,.016,.037,.078,.026);
  rod(root,fabricMat,[side*.103,.745,0],[side*.12,.077,.017],.089,.052);
  oval(root,neck,side*.12,.056,.063,.053,.049,.095);
 }
 fabric(head,neck,[[-.222,.018,.028,-.039],[-.195,.058,.067,-.028],[-.151,.090,.094,-.025],
  [-.088,.130,.113,-.021],[-.010,.152,.118,-.028],[.071,.154,.121,-.037],[.155,.125,.106,-.051],
  [.199,.092,.077,-.052],[.237,.048,.046,-.062],[.257,.011,.011,-.065]],28,(x,y,z,a)=>[
  x+.017*Math.sin(y*7.8+.71)+.006*Math.sin(a*3),y-.023*Math.sin(a)*limit((y+.13)*5),z+.013*Math.sin(a*2+y*13)
 ]);
 const fuzz=P.ctex('sil-emulsion',384,384,(g,w,h)=>{
  let seed=166907;
  const next=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
  g.beginPath();g.moveTo(110,22);g.bezierCurveTo(162,7,236,5,284,35);
  g.lineTo(314,81);g.lineTo(320,127);g.lineTo(311,190);g.lineTo(277,258);
  g.lineTo(223,321);g.lineTo(182,345);g.lineTo(139,311);g.lineTo(97,248);g.lineTo(77,185);
  g.lineTo(68,109);g.lineTo(86,56);g.closePath();g.clip();
  g.fillStyle='#8ba2b9';g.fillRect(0,0,w,h);
  for(let y=0;y<h;y+=2){
   const tear=y%34<3?24*Math.sin(y*.7):Math.sin(y*19)*4;
   g.fillStyle=y%4?'#161d38cc':'#bdc6d269';g.fillRect(45+tear,y,326,1);
   for(let c=0;c<38;c++){
    const x=32+next()*310+tear,value=24+next()*228|0;
    g.fillStyle=`rgba(${value*.81|0},${value*.90|0},${value},${.50+next()*.48})`;
    g.fillRect(x,y,1+next()*14,1+next()*.8);
   }
  }
 });
 const snow=new T.PlaneGeometry(.385,.463,16,20),verts=snow.getAttribute('position');
 for(let i=0;i<verts.count;i++){
  const x=verts.getX(i),y=verts.getY(i);
  verts.setZ(i,-.039*(x/.192)**2-.017*(y/.23)**2);
 }
 snow.computeVertexNormals();
 const ambientFace=new T.MeshBasicMaterial({
  map:P.ctex('sil-broken-static',384,384,paintSilenceStatic),
  transparent:true,opacity:.78,depthWrite:false,
 });
 const scareFace=new T.MeshBasicMaterial({
  map:fuzz,color:0xb3d2e6,transparent:true,opacity:.43,depthWrite:false,
 });
 const faceGhost=mesh(head,snow,scareFace,.007,.020,.108);
 const coat=[];
 root.traverse(model=>{
  if(model.material===fabricMat)coat.push({model,scare:fabricMat,ambient:darkFabric});
  if(model.material===lapel)coat.push({model,scare:lapel,ambient:darkLapel});
 });
 P.renderer.initTexture(ambientFace.map);
 const numbers=P.cv(384,132,(g,w,h)=>paintSilenceTag(g,w,h,0));
 const timeMap=P.tx(numbers);
 const timeTag=mesh(head,new T.PlaneGeometry(.47,.162),new T.MeshBasicMaterial({
  map:timeMap,color:0xffdddd,transparent:true,opacity:1,depthWrite:false,toneMapped:false,
 }),0,.023,.118);
 timeTag.renderOrder=5;
 const light=new T.PointLight(0xc4eaff,0,2.0,2);P.scene.add(light);
 return {root,body,head,faceGhost,scareFace,ambientFace,coat,usingScareArt:true,
  timeTag,numbers,timeMap,light,tagFrame:-1,eye:new T.Vector3(0,.015,.101)};
}

W.buildEnemies=function(){
 const ann=buildAnn();
 P.creatures={ann,cho:buildCho(),viewer:buildViewer(),ed:buildEditor(),sil:buildSilence(),
  aim:null,impact:0,cameraDrift:0,fov:62,aimBlend:0,glitch:0,invert:0,freeze:false,
  cameraShake:{x:0,y:0,roll:0}};
 const actors=P.creatures;
 actors.attackLights=[actors.ed.light,actors.cho.light,actors.sil.light];
 actors.attackColors=actors.attackLights.map(l=>l.color.getHex());
 P.configureCreatures(DE.quality);
};

function paintAnnouncer(g,w,h,kind,t,tracking=0){
 const scream=kind==='scream', blackout=kind==='blackout', card=kind==='card';
 let seed=(71314+Math.floor(t*19)*75641)>>>0;
 const next=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
 g.save();g.scale(w/512,h/384);
 const back=g.createRadialGradient(248,142,20,256,180,295);
 back.addColorStop(0,card?'#28352d':scream?'#283129':blackout?'#09130f':'#070d10');
 back.addColorStop(1,'#010407');g.fillStyle=back;g.fillRect(0,0,512,384);
 if(card){
  const bars=['#a6a891','#aa9e54','#719b89','#637842','#936e88','#985758','#51668b'];
  bars.forEach((bar,i)=>{g.fillStyle=bar;g.fillRect(24+i*66,24,66,86);});
  g.strokeStyle='#9aafa0';g.lineWidth=2.4;g.strokeRect(24,119,463,234);g.beginPath();
  g.ellipse(256,227,112,94,0,0,TAU);g.moveTo(24,227);g.lineTo(486,227);
  g.moveTo(256,116);g.lineTo(256,320);g.stroke();
  for(let i=0;i<18;i++){
   const grey=83+i*5;g.fillStyle=`rgb(${grey},${grey+7},${grey})`;
   g.fillRect(38+i*24,312,24,19);
  }
  g.fillStyle='#263a32';g.fillRect(141,180,231,83);
  g.fillStyle='#d3dac0';g.textAlign='center';g.font='bold 72px monospace';g.fillText('В-9',256,250);
  g.font='16px monospace';g.fillText('КОНТРОЛЬНАЯ ТАБЛИЦА · ПТС',256,344);
 }
 if(scream){
  g.save();
  const skull=g.createRadialGradient(233,76,24,258,151,262);
  skull.addColorStop(0,'#e0e3bd');skull.addColorStop(.37,'#9ca397');
  skull.addColorStop(.63,'#526051');skull.addColorStop(1,'#0c1514');
  g.fillStyle=skull;g.beginPath();g.moveTo(85,-24);g.bezierCurveTo(169,-9,213,-65,345,-21);
  g.bezierCurveTo(427,1,427,58,420,111);g.lineTo(409,183);g.lineTo(370,225);
  g.bezierCurveTo(348,277,335,309,306,350);g.lineTo(276,389);
  g.bezierCurveTo(255,385,224,370,202,351);g.lineTo(159,286);g.lineTo(139,239);
  g.lineTo(102,234);g.lineTo(79,195);g.bezierCurveTo(64,135,101,136,71,71);g.closePath();g.fill();g.clip();
  for(const side of [-1,1]){
   g.save();g.translate(254+side*14,side*11);g.scale(side,1);
   const hollow=g.createLinearGradient(90,174,58,245);
   hollow.addColorStop(0,'#c3c9ab42');hollow.addColorStop(.31,'#121b21');hollow.addColorStop(1,'#111b2300');
   g.fillStyle=hollow;g.beginPath();g.moveTo(43,164);g.bezierCurveTo(119,151,134,198,162,214);
   g.lineTo(117,245);g.lineTo(60,221);g.lineTo(46,193);g.closePath();g.fill();
   g.strokeStyle='#eef0c667';g.lineWidth=1.4;g.beginPath();g.moveTo(64,185);
   g.bezierCurveTo(92,168,116,183,131,197);g.stroke();g.restore();
  }
  for(let i=0;i<700;i++){
   const x=next()*512,y=next()*384;
   g.fillStyle=i%3?'rgba(3,11,15,.19)':'rgba(222,230,194,.28)';
   g.fillRect(x,y,1+next()*33,1+next()*5);
  }
  for(const side of [-1,1]){
   g.save();g.translate(254+side*(side>0?79:88),side<0?129:113);g.rotate(side*.21);
   const socket=g.createRadialGradient(3,0,6,0,0,83);
   socket.addColorStop(0,'#010203');socket.addColorStop(.54,'#050709');socket.addColorStop(.78,'#0a181c8a');socket.addColorStop(1,'#12181b00');
   g.fillStyle=socket;g.fillRect(-87,-81,174,162);
   g.fillStyle='#010305';g.beginPath();g.moveTo(-47,-29);g.lineTo(-24,-44);g.lineTo(24,-40);
   g.lineTo(56,-22);g.lineTo(51,4);g.lineTo(33,24);g.lineTo(3,30);g.lineTo(-38,13);g.lineTo(-53,-13);g.closePath();g.fill();
   g.strokeStyle='#c6d8c08c';g.lineWidth=2.2;g.beginPath();g.moveTo(-56,9);g.lineTo(-29,33);g.lineTo(5,41);g.lineTo(27,32);g.stroke();
   const twitch=Math.round(2.6*Math.sin(Math.floor(t*21)*18.1+side*.9)),pupil=tracking*6+twitch;
   g.fillStyle='#dcecf9';g.fillRect(pupil-2,-5,5,4);g.fillStyle='#ffffff';g.fillRect(pupil-1,-5,3,2);
   g.restore();
  }
  const mouth=246+Math.sin(t*27)*7;
  g.fillStyle='#142021';g.beginPath();g.moveTo(mouth-28,176);g.lineTo(mouth-8,165);
  g.lineTo(mouth+17,183);g.lineTo(mouth+28,201);g.lineTo(mouth+18,217);
  g.lineTo(mouth+43,235);g.lineTo(mouth+32,267);g.lineTo(mouth+49,293);g.lineTo(mouth+26,337);
  g.lineTo(mouth+14,370);g.lineTo(mouth-8,379);g.lineTo(mouth-31,351);
  g.lineTo(mouth-39,313);g.lineTo(mouth-33,281);g.lineTo(mouth-49,253);g.lineTo(mouth-30,224);
  g.lineTo(mouth-36,203);g.closePath();g.fill();
  g.fillStyle='#010307';g.beginPath();g.moveTo(mouth-12,183);g.lineTo(mouth+12,187);g.lineTo(mouth+13,218);
  g.lineTo(mouth+29,250);g.lineTo(mouth+21,266);g.lineTo(mouth+34,302);g.lineTo(mouth+6,363);
  g.lineTo(mouth-13,354);g.lineTo(mouth-19,309);g.lineTo(mouth-27,247);g.lineTo(mouth-16,220);g.closePath();g.fill();
  g.strokeStyle='#b5bea674';g.lineWidth=1.8;g.beginPath();g.moveTo(mouth+27,215);g.lineTo(mouth+37,234);
  g.lineTo(mouth+30,271);g.lineTo(mouth+44,291);g.lineTo(mouth+34,313);g.stroke();
  for(let i=0;i<8;i++){
   const y=188+i*20+next()*14;
   g.fillStyle=i%2?'#b1c6ba92':'#08131c';g.fillRect(mouth-30-next()*25,y,5+next()*47,1+next()*3);
  }
  g.restore();
 }else if(!card){
  const glow=blackout?.62:.23;
  for(const side of [-1,1]){
   const x=256+side*69+tracking*5,y=blackout?167:149+side*7;
   const phantom=g.createRadialGradient(x,y,1,x,y,blackout?16:9);
   phantom.addColorStop(0,`rgba(190,224,208,${glow})`);phantom.addColorStop(1,'#819e9f00');
   g.fillStyle=phantom;g.fillRect(x-18,y-18,36,36);
   g.fillStyle=blackout?'#adcbb9':'#536963';g.fillRect(x-1,y,blackout?3:2,blackout?3:1.5);
  }
 }
 if(scream&&!safe){
  for(let i=0;i<5;i++){
   const y=Math.floor(next()*367), band=1+Math.floor(next()*6),dx=(next()-.5)*28;
   g.drawImage(g.canvas,0,y*h/384,w,band*h/384,dx,y,512,band);
   g.fillStyle=i%3?'#ab361547':'#dad7b177';g.fillRect(0,y,512,Math.max(1,band*.24));
  }
 }
 for(let y=1;y<384;y+=3){
  g.fillStyle=scream?'#030710a4':'#03081061';g.fillRect(0,y,512,1);
  if((scream||card)&&next()<.63){
   const x=next()*512;g.fillStyle='#b6bfac51';g.fillRect(x,y+1,1+next()*63,1);
   g.fillStyle='#7399ad59';g.fillRect(x+2,y+2,1+next()*27,1);
  }
 }
 if(scream||blackout){
  g.fillStyle='#b2cebc65';g.fillRect(6,(t*137+61)%365,497,1);
 }
 g.restore();
 if(scream&&w>=256&&!safe){
  const triads=P.cached('ЭЛТ · люминофор',6,4,x=>{
   x.fillStyle='#e6534a45';x.fillRect(0,0,1,3);x.fillRect(3,0,1,3);
   x.fillStyle='#70e58b37';x.fillRect(1,0,1,3);x.fillRect(4,0,1,3);
   x.fillStyle='#617ce553';x.fillRect(2,0,1,3);x.fillRect(5,0,1,3);
   x.fillStyle='#00040b67';x.fillRect(0,3,6,1);
  });
  g.save();g.globalCompositeOperation='overlay';g.fillStyle=g.createPattern(triads,'repeat');g.fillRect(0,0,w,h);g.restore();
 }
}
DE.paintAnnouncer=paintAnnouncer;

function face(ann,kind,dt,t,animated=false,tracking=0){
 ann.drawT-=dt;
 if(kind===ann.face&&(!animated||ann.drawT>0))return;
 ann.face=kind;ann.drawT=1/20;ann.mediaTime=t;
 paintAnnouncer(P.faceX,P.faceC.width,P.faceC.height,kind,t,tracking);
 P.faceTex.needsUpdate=true;
}

function motionCue(name,pan){
 if(DE.Audio&&DE.Audio.creatureCue)DE.Audio.creatureCue(name,pan);
}

const annMarks=[
 null,
 {x:-8.20,z:-.54,yaw:1.43,lean:.05,tilt:.12,look:-.13,left:.04,right:.03,light:.07,step:.12,face:'card'},
 {x:-8.20,z:-.53,yaw:1.53,lean:.13,tilt:-.25,look:.05,left:.19,right:.04,light:.13,step:-.07,face:'stare'},
 {x:-4.20,z:-.53,yaw:1.55,lean:.23,tilt:.18,look:-.10,left:.17,right:.17,light:.12,step:.07,face:'stare'},
 {x:-3.69,z:-.61,yaw:1.11,lean:.16,tilt:-.17,look:.03,left:.02,right:.01,light:.74,step:.01,face:'blackout'},
];

function roomAnnPose(S,a){
 if(S.blackout)return S.blackoutPhase===3?4:0;
 if(a.state==='door')return 3;
 if(a.state==='near')return a.knocked?2:1;
 return 0;
}

function activeScare(S,type){
 return S.mode==='scare'&&S.scare?.type===type&&!S.scare.vhs?S.scare:null;
}

function attackBeat(actor,at,contact){
 // Alternate uneven exposures. Safe mode holds emission steady and skips torn frames.
 const frames=[.87,.31,1,.48,.82,.25,.91,.57,.38,1,.53];
 const pulse=safe?.68:frames[Math.floor(at*13)%frames.length];
 const previous=actor.lastAttackFrame;
 actor.lastAttackFrame=at;
 const cut=!safe&&[.231,.637,1.051].some(mark=>previous<mark&&at>=mark&&at<mark+.10)?Math.PI/10:0;
 const leap=sweep(0,contact,at);
 const impact=Math.max(0,1-Math.abs(at-contact)/.14)*.64+.09*leap;
 const shake=safe?0:leap*(.042+.065*impact);
 const k=TAU*at;
 return {actor,leap,pulse,cut,impact,k,shake};
}

function attackAim(beat,blend,fov,glitch){
 const {actor,impact,shake,k}=beat, set=P.creatures;
 set.aim=actor;set.aimBlend=blend;set.fov=fov;
 set.impact=safe?impact*.16:impact*.49;
 set.cameraDrift=Math.sin(k*18)*shake*.24;
 set.cameraShake.x=Math.sin(k*19)*shake*.68;
 set.cameraShake.y=Math.cos(k*23+.6)*shake*.78;
 set.cameraShake.roll=Math.sin(k*21+.43)*shake*.93;
 set.glitch=safe?0:glitch;
}

function screenDepth(width, coverage=.81){
 const aspect=P.cam.aspect||16/9;
 return 1.78-Math.min(.76,Math.max(.33,width/(Math.tan(Math.PI/10)*2*aspect*coverage)));
}

function lockFace(actor,leap,x,y,z){
 if(leap<=0)return;
 const pivot=actor.head||actor.thorax;
 pivot.updateWorldMatrix(true,false);
 P.tmpV.copy(actor.eye).applyMatrix4(pivot.matrixWorld);
 actor.root.position.x+=(x-P.tmpV.x)*leap;
 actor.root.position.y+=(y-P.tmpV.y)*leap;
 actor.root.position.z+=(z-P.tmpV.z)*leap;
}

function updateAnn(dt,S,pose,t){
 const ann=P.creatures.ann,{root,hips,spine,head,limbs,keyLight,grips}=ann;
 const scare=activeScare(S,'announcer')||activeScare(S,'blackout');
 const at=scare?.t??0;
 const mark=annMarks[pose]||annMarks[3];
 root.visible=Boolean(scare||(!S.scare&&pose&&S.door<.97));
 grips.forEach(({wrist})=>{wrist.visible=false;});
 if(!root.visible){
  P.annL.intensity=0;keyLight.intensity=0;P.annGlow.material.opacity=0;
  ann.impactPlayed=false;ann.pose=0;return;
 }
 if(!ann.pose||scare||pose===4){root.position.set(mark.x,0,mark.z);root.rotation.y=mark.yaw;}
 else{
  const step=1-Math.exp(-dt*8);
  root.position.x=mix(root.position.x,mark.x,step);root.position.z=mix(root.position.z,mark.z,step);
  root.rotation.y=mix(root.rotation.y,mark.yaw,step);
 }
 ann.pose=pose;
 let {lean,tilt,look,light,left,right,step}=mark;
 let chosen=mark.face, beat=null;
 if(pose===4&&!scare){
  const melody=Math.max(0,S.blackoutT-(S.blackoutPlan?.jingleAt??S.blackoutT));
  const note=[.91,.48,.82,.30,.72,.50,.64,.86,.32][Math.floor(melody*2.15)%9];
  light=(.20+(.18+.78*note)*Math.exp(-((melody*2.15)%1)*.81))*sweep(0,.24,melody);
  tilt+=Math.sin(melody*1.47)*.042;
 }
 if(scare){
  beat=attackBeat(ann,at,.108);
  const {leap,cut,k,pulse}=beat;
  const recoil=safe?0:Math.sin(k*21)*.025*leap;
  root.rotation.y=mix(mark.yaw,-.11+recoil,leap);
  lean=.22+leap*.15; tilt=-.10+recoil;left=.08+leap*.19;right=.12+leap*.17;
  look=.03+cut;step=.17*(1-leap);chosen='scream';light=.95+.95*pulse;
  if(!ann.impactPlayed&&at>=.105){ann.impactPlayed=true;motionCue('ann-impact',-.08);}
  attackAim(beat,sweep(0,.093,at),62-26*leap,.06+.24*Math.abs(recoil/.025)+Math.abs(cut)*.77);
 }
 hips.position.y=.92-.075*lean;
 hips.rotation.set(0,step*.46,.08*step);
 spine.rotation.set(-lean*.71,-.22*(left-right),tilt*.12);
 head.rotation.set(lean*.30,look,tilt+(beat?.cut||0)*.27);
 ann.aerial.rotation.set(0,.16*step,-.067+(beat?.cut||0)*.47);
 ann.snapped.rotation.z=(beat?.cut||0)*.61;
 limbs.forEach(({hip,knee,ankle,shoulder,elbow,wrist,digits},i)=>{
  const side=i?1:-1,extension=i?right:left;
  hip.rotation.set(-side*step-.15*lean,.01*side,side*.039);
  knee.rotation.set(.11+.13*lean,0,0);
  ankle.rotation.set(side*step*.44,0,side*.025);
  shoulder.rotation.set(-extension,side*.097*extension,side*(.074+.15*extension));
  elbow.rotation.set(-.18-extension*.31,side*.09*extension,0);
  wrist.rotation.set(.22*extension,side*.21*extension,0);
  digits.forEach(({pivot,tip},j)=>{
   const curl=.22+.078*(j%4)-.21*extension;
   pivot.rotation.x=curl;tip.rotation.x=curl*.76;
  });
 });
 if(beat){
  const z=screenDepth(.419);
  const sideReach=(1.78-z)*Math.tan(Math.PI/10)*P.cam.aspect;
  lockFace(ann,beat.leap,.015,1.44,z);
  const grab=sweep(.048,.114,at),relax=sweep(1.23,1.5,at);
  grips.forEach(({wrist,fingers,side})=>{
   wrist.visible=grab>.19;
   wrist.position.set(side*(sideReach*.95+.17*(1-grab)+.035*relax),1.44-(1.78-z)*.32-.15*(1-grab),z+.035);
   wrist.rotation.set(-.19,side*.31,Math.PI+side*(.85+Math.sin(at*11)*.10));
   fingers.forEach(({pivot,tip},i)=>{
    const curl=.27+grab*(.28+.12*Math.sin(at*14+i));
    pivot.rotation.x=curl;tip.rotation.x=curl*1.4;
    if(i<4)pivot.rotation.z=(i-1.5)*.08;
   });
  });
 }
 const mediaTime=pose===4&&!scare?S.blackoutT-(S.blackoutPlan?.jingleAt??0):scare?at:t;
 face(ann,chosen,dt,mediaTime,chosen!=='card'&&!safe,DE.input.mx||0);
 P.annP.screenMat.emissiveIntensity=scare?.66+beat.pulse*1.25:pose===4?light*1.5:S.lamp?1.1:.68;
 ann.pilot.emissiveIntensity=pose===4?.10*light:.18+.14*light;
 P.annL.intensity=scare?light*.36:light;P.annGlow.material.opacity=DE.quality.glow?Math.min(.07,light*(scare?.010:.024)):0;
 keyLight.intensity=scare?.12+.29*beat.pulse:pose===3&&S.lamp?.87:0;
 head.updateWorldMatrix(true,false);
 P.annL.position.set(-.14,-.09,scare?.51:.26).applyMatrix4(head.matrixWorld);
 keyLight.position.set(.21,-.13,scare?.47:.39).applyMatrix4(head.matrixWorld);
}

function updateCho(dt,S,stage,t){
 const cho=P.creatures.cho,{root,thorax,mouths,limbs,filaments,tendrils,light,glow,hatch,flyingGrille}=cho;
 const scare=activeScare(S,'choir'),at=scare?.t??0;
 const approach=scare||stage===3?1:0;
 cho.advance=mix(cho.advance||0,approach,1-Math.exp(-dt*8));
 if(hatch){
  hatch.visible=!scare||at<.056;
  const release=scare?sweep(.013,.076,at):0;
  hatch.rotation.set(.32*cho.advance-.75*release,1.2*release,-.66*release);
  hatch.position.set(.34*release,-.18-.19*release,.076+.45*release);
 }
 flyingGrille.visible=Boolean(scare&&at>=.052&&at<.289);
 if(flyingGrille.visible){
  const fly=sweep(.052,.289,at);
  flyingGrille.position.set(mix(.63,-.72,fly),mix(1.71,1.04,fly),mix(1.13,1.58,fly));
  flyingGrille.rotation.set(.4+fly*3.9,-.52+fly*2.1,-.49-fly*3.1);
 }
 root.visible=Boolean(scare||(!S.scare&&stage>=2));
 if(!root.visible){light.intensity=0;cho.impactPlayed=false;return;}
 const extensionRegular=cho.advance;
 let extension=.29+.51*extensionRegular,drop=.42+.17*extensionRegular;
 let tremble=.09+.095*extensionRegular,headLight=.40+.43*extensionRegular,beat=null;
 root.position.set(3.46-.36*extensionRegular,2.266-.035*extensionRegular,.401);
 root.scale.setScalar(.66+.02*extensionRegular);
 root.rotation.set(.086,-1.74,.30);
 if(scare){
  beat=attackBeat(cho,at,.102);
  const {leap,pulse,cut,k}=beat,jump=safe?0:Math.sin(k*19)*.048;
  extension=.68+.66*leap;drop=.40-.37*leap;
  tremble=(safe?.23:1)*(.15+.44*leap);
  headLight=.21+(.23+pulse*2.82)*leap;
  root.rotation.set(.18-.19*leap+jump,-1.74+1.77*leap,cut*.85-.046*leap);
  root.scale.setScalar(.69+.28*leap);
  if(!cho.impactPlayed&&at>=.087){cho.impactPlayed=true;motionCue('cho-impact',.14);}
  attackAim(beat,sweep(0,.089,at),62-26*leap,.08+.18*Math.abs(jump/.048)+cut*.49);
 }
 thorax.rotation.set(.10+drop*.65,Math.sin(t*8)*.11*tremble,Math.sin(t*10)*.20*tremble);
 mouths.forEach((horn,i)=>{
  const side=i===0?0:i===1?1:-1,w=t*(6+i*1.7)+i*1.9;
  horn.rotation.set(-drop*.58+Math.sin(w)*.23*tremble,side*(.20+extension*.18)+Math.cos(w*.86)*.16*tremble,
   side*.20+Math.sin(w*1.7)*.22*tremble);
  horn.scale.setScalar(1+Math.sin(w*2.1)*.114*tremble);
 });
 filaments.forEach((wire,i)=>wire.rotation.set(Math.sin(t*32+i*2.8)*.064*tremble,
  Math.cos(t*27+i*1.2)*.081*tremble,Math.sin(t*41+i)*.043*tremble));
 limbs.forEach(({shoulder,elbow,wrist,jaws,side,rank})=>{
  const wave=Math.sin(t*(10+rank*.8)+side+rank*2)*tremble;
  shoulder.rotation.set(-extension*(rank?.57:1.11)+wave*.54,.16*side,side*(-.25-extension*(rank?.62:1.02)+wave*.33));
  elbow.rotation.set(-.40-extension*.68+wave*.42,.14*side,side*(.51+wave*.29));
  wrist.rotation.set(-.58+extension*.49+wave*.33,side*.11,side*(-.15+wave*.24));
  const bite=scare?sweep(.049+rank*.013,.125+rank*.02,at):.65*extensionRegular;
  jaws.forEach((jaw,i)=>{jaw.rotation.z=(i?1:-1)*(.36-.52*bite+.051*wave);});
 });
 tendrils.forEach((tail,i)=>tail.rotation.set(drop*.48+Math.sin(t*9+i)*.32*tremble,
  Math.sin(t*7+i)*.29*tremble,(i-2)*-.14+Math.cos(t*11+i)*.26*tremble));
 cho.hot.emissiveIntensity=headLight;
 glow.material.opacity=DE.quality.glow?(.015+.032*extension*(beat?.pulse||1)):0;
 if(beat)lockFace(cho,beat.leap,.012,1.41,screenDepth(.540,.84));
 thorax.updateWorldMatrix(true,false);
 light.position.set(-.195,.406,.39).applyMatrix4(thorax.matrixWorld);
 light.intensity=scare?.13+beat.leap*(.23+beat.pulse*.88):.25+.55*extensionRegular;
}

function updateEditor(dt,S,stage,t){
 const ed=P.creatures.ed,{root,torso,head,arms,rolls,streamers,wraps,tails,subfloor,lash,crossings,attackHands,light}=ed;
 const scare=activeScare(S,'editor');
 subfloor.visible=!S.blackout&&!scare&&stage===3;
 subfloor.rotation.y=-1.57+Math.sin(t*2.4)*.021;
 subfloor.position.z=.60+Math.sin(t*2.4)*.029;
 lash.visible=Boolean(scare&&scare.t>=.045&&scare.t<=.202);
 root.visible=Boolean(scare);
 attackHands.forEach(({wrist})=>{wrist.visible=false;});
 if(!scare){light.intensity=0;return;}
 const at=scare.t,beat=attackBeat(ed,at,.117);
 const {leap,cut,pulse}=beat;
 const chops=Math.floor(at*12)/12;
 const stopFrame=safe?0:Math.sin(chops*56.21)*Math.cos(chops*17.2);
 if(lash.visible){
  const pass=sweep(.045,.202,at);
  lash.position.set(.14,1.11+.67*pass,1.30);
  crossings.forEach((strip,i)=>{
   strip.rotation.z=mix(i?-.65:.23,i?.48:-.53,pass);
   strip.position.y=(i?-1:1)*(.067+.14*pass);
  });
 }
 root.position.set(.45,-.77,.89);
 root.rotation.set(.23-.18*leap,.34-.41*leap+stopFrame*.18*leap,-.25+.17*leap);
 torso.rotation.set(-.38+.18*leap+stopFrame*.11*leap,stopFrame*.12*leap,-.22+.16*leap);
 head.rotation.set(.28-.12*leap+.10*stopFrame*leap,-.07+cut+stopFrame*.17*leap,.07+stopFrame*.10*leap);
 rolls.forEach((r,i)=>{r.rotation.z=(i%2?1:-1)*chops*(14+42*leap);});
 tails.forEach((tail,i)=>tail.rotation.set(.15*Math.sin(chops*38+i)*leap,.12*Math.sin(chops*25+i*2)*leap,
  (i===0?-1:1)*.17*leap+stopFrame*.16*leap));
 wraps.forEach((band,i)=>{band.rotation.x=.15*Math.sin(chops*17+i*.7)*leap;});
 arms.forEach(({upper,lower,wrist,fingers,side})=>{
  upper.rotation.set(-.20-.22*leap,side*.17,side*(.11+leap*.14));
  lower.rotation.set(-.24-.26*leap,-.11*side,0);
  wrist.rotation.set(.12+.13*stopFrame,side*.17,side*.15);
  fingers.forEach(({pivot,tip},i)=>{pivot.rotation.x=.31+i*.095-.14*leap;tip.rotation.x=.26;});
 });
 streamers.forEach((r,i)=>r.rotation.set(-1.12+leap*(.71+Math.sin(chops*27+i)*.31),Math.sin(chops*17+i)*.52,
  (i?1:-1)*(.62-.27*leap)+Math.sin(chops*18+i)*.22));
 lockFace(ed,leap,stopFrame*.015,1.44+stopFrame*.015,screenDepth(.432,.77));
 const grab=sweep(.050,.145,at)*(1-sweep(.82,1.25,at));
 attackHands.forEach(({wrist,digits,side},i)=>{
  wrist.visible=grab>.015;
  wrist.position.set(side*(.224+.135*(1-grab)+.018*stopFrame),1.263+.063*grab-i*.021,screenDepth(.432,.77)+.10);
  wrist.rotation.set(.17+stopFrame*.15,side*.55,Math.PI+side*(.45+.34*grab));
  digits.forEach(({pivot,tip},j)=>{pivot.rotation.x=.31+Math.sin(chops*19+j+i)*.21;tip.rotation.x=.42+.24*grab;});
 });
 head.updateWorldMatrix(true,false);
 light.position.set(-.083,-.205,.135).applyMatrix4(head.matrixWorld);
 light.intensity=.10+leap*(.24+pulse*.76);
 attackAim(beat,sweep(0,.09,at),62-26*leap,at>1.25?-.18:safe?0:-.065-Math.abs(stopFrame)*.21-cut*.68);
}

function updateSilence(S,state,t){
 const sil=P.creatures.sil,{root,body,head,faceGhost,timeTag,numbers,timeMap,light}=sil;
 const scare=activeScare(S,'0612'),at=scare?.t??0;
 const inGlass=state?.active&&S.pos==='window'&&!S.blackout&&!S.monitor;
 root.visible=Boolean(scare||!S.scare&&inGlass);
 if(!root.visible){light.intensity=0;return;}
 if(sil.usingScareArt!==Boolean(scare)){
  sil.usingScareArt=Boolean(scare);
  sil.coat.forEach(entry=>{entry.model.material=scare?entry.scare:entry.ambient;});
  faceGhost.material=scare?sil.scareFace:sil.ambientFace;
 }
 if(scare){
  const beat=attackBeat(sil,at,.122),{leap,pulse,cut,k}=beat;
  const jitter=safe?0:Math.sin(k*24);
  root.position.set(.03,-.123,.83);
  root.rotation.set(0,.043*jitter,.015*jitter);
  body.rotation.set(0,0,0);head.rotation.set(-.045,cut,-.023*jitter+cut*.10);
  lockFace(sil,leap,.012,1.43,screenDepth(.459,.60));
  timeTag.visible=leap>.38;timeTag.material.opacity=safe?.69:.66+.34*pulse;
  timeTag.position.set(.009*jitter,.034+.011*jitter,.106);
  faceGhost.material.opacity=.22+leap*(.33+pulse*.23);
  faceGhost.position.set(-.006*jitter,.020,.108);
  const tagFrame=safe?0:Math.floor(at*17);
  if(sil.tagFrame!==tagFrame){
   sil.tagFrame=tagFrame;paintSilenceTag(numbers.getContext('2d'),numbers.width,numbers.height,at);timeMap.needsUpdate=true;
  }
  head.updateWorldMatrix(true,false);
  light.position.set(-.158,.069,.197).applyMatrix4(head.matrixWorld);
  light.intensity=.065+leap*(.11+pulse*.51);
  attackAim(beat,sweep(0,.086,at),62-26*leap,.10+Math.abs(jitter)*.07+cut*.39);
  P.creatures.invert=safe?0:.99;
 }else{
  root.position.set(1.34,0,-3.15);root.rotation.set(0,-.13,0);
  body.rotation.set(0,0,-.028);head.rotation.set(-.021,.03,0);
  timeTag.visible=false;
  P.poseSilenceStatic(faceGhost,t);
  light.position.set(1.39,1.66,-2.88);
  light.intensity=.13+.026*Math.sin(t*17);
 }
}

function updateViewer(dt,S,state,t){
 const viewer=P.creatures.viewer;
 const carrier=state?.state==='intrude'&&!S.blackout;
 const progress=carrier?limit(state.t/Math.max(1,state.limit)):0;
 const remain=S.viewerStrike||0,at=.75-remain,scare=activeScare(S,'viewer');
 const strike=remain>0&&!S.blackout&&!S.scare;
 const shadow=(carrier||S.surgeT>4.91)&&!S.blackout&&!S.scare;
 viewer.root.visible=Boolean(scare||strike||shadow);
 if(viewer.root.visible){
  const contact=strike?sweep(0,.074,at)*(1-sweep(.27,.54,at)):0;
  const flash=safe?.26:Math.max(0,1-at/.25)*(.35+.65*Math.sin(at*91)**2);
  viewer.root.position.set(1.76,1.63,-2.98+.112*contact);
  viewer.root.rotation.set(.012,-.024,-.010);
  viewer.head.rotation.set(-.095,.035,-.08-.054*contact);
  viewer.root.scale.setScalar(.99);
  viewer.arc.visible=strike&&at<.25&&!safe;
  viewer.arcMat.opacity=flash;
  viewer.fogPane.material.opacity=.16+.52*contact;
  viewer.palms.forEach(({palm,contact:fog,x,y})=>{
   palm.position.set(x,y,.323+.042*contact);fog.material.opacity=.52*contact;
  });
  viewer.pressedSkin.emissiveIntensity=.13+.85*contact;
  viewer.pupil.emissiveIntensity=.28+contact*.15;
  viewer.glint.position.set(1.83,1.96,-2.47);
  viewer.glint.intensity=strike?.09+flash*3.55:.08;
  if(strike){
   const beat=attackBeat(viewer,at,.088);
   attackAim(beat,sweep(0,.084,at)*(1-sweep(.32,.73,at)),62-26*contact,.13*contact);
  }
  if(scare){
   const beat=attackBeat(viewer,scare.t,.101),{leap,cut,pulse}=beat;
   viewer.root.position.set(1.76,1.63,-2.98);
   viewer.root.rotation.set(-.031,.12*leap,-.032);
   viewer.head.rotation.y=cut*.95;
   lockFace(viewer,leap,0,1.44,screenDepth(.42,.78));
   viewer.arc.visible=!safe&&pulse>.46;
   viewer.arcMat.opacity=.54+.29*pulse;
   viewer.fogPane.material.opacity=.11+.13*pulse;
   viewer.pupil.emissiveIntensity=.38;
   viewer.palms.forEach(({palm,contact,side})=>{palm.position.set(side*.123,-.105+side*.024,.129);contact.material.opacity=0;});
   viewer.pressedSkin.emissiveIntensity=.23+.28*pulse;
   viewer.head.updateWorldMatrix(true,false);
   viewer.glint.position.set(-.14,.083,.21).applyMatrix4(viewer.head.matrixWorld);
   viewer.glint.intensity=.07+pulse*.22;
   attackAim(beat,sweep(0,.085,scare.t),62-26*leap,.12+pulse*.12+cut*.41);
  }
 }else viewer.glint.intensity=0;
 viewer.lockT=Math.max(0,viewer.lockT-dt);
 if(viewer.override!==carrier){viewer.override=carrier;viewer.lockT=.12;viewer.drawT=0;}
 if(carrier){
  viewer.drawT-=dt;
  if(viewer.drawT<=0){
   viewer.drawT=1/12;
   viewerScreen(viewer.context,viewer.raster.width,viewer.raster.height,progress,safe?0:t);
   viewer.texture.needsUpdate=true;
  }
 }
 P.monScreens.forEach(({mat,base})=>{
  const want=viewer.lockT>0?P.statTex:carrier?viewer.texture:base;
  if(mat.emissiveMap!==want){mat.emissiveMap=want;mat.needsUpdate=true;}
 });
}

const attackPalettes={
 announcer:[0xffc89d,0x8df1f4,0x728894],blackout:[0xc8e4b0,0x7dbedb,0x9b7558],
 choir:[0xf2c790,0x9ecced,0x9b6f61],editor:[0xffddc3,0xa3c9ec,0x8c9c89],
 viewer:[0xa1c2d9,0x9de3ff,0x7b82a4],'0612':[0xb6d4e6,0x86b7ec,0x8d91ba],
};
const lightMarks=[[-.255,-.167,.240],[.215,.117,-.174],[.204,.006,.231]];

function lightAttack(set,actor,type,time){
 const palette=attackPalettes[type]||attackPalettes.viewer;
 const pulse=safe?.72:.73+.27*Math.sin(time*29+.7)**2;
 const power=type==='viewer'?[.24,.37,.076]:type==='0612'?[.34,1.05,.071]:type==='choir'?[1.24,.96,.22]:[.66,.81,.11];
 const pivot=actor.head||actor.thorax;
 for(const [i,light] of set.attackLights.entries()){
  light.color.setHex(palette[i]);light.intensity=power[i]*pulse;
  light.position.fromArray(lightMarks[i]).add(actor.eye).applyMatrix4(pivot.matrixWorld);
 }
 set.attackLit=true;
}

function resetAttackLights(set){
 if(!set.attackLit)return;
 set.attackLights.forEach((light,i)=>light.color.setHex(set.attackColors[i]));
 set.attackLit=false;
}

P.updateCreatures=function(dt,S,F,t){
 const set=P.creatures;
 resetAttackLights(set);
 set.aim=null;set.impact=0;set.cameraDrift=0;set.aimBlend=0;set.fov=62;
 set.glitch=0;set.invert=0;set.freeze=false;
 set.cameraShake.x=0;set.cameraShake.y=0;set.cameraShake.roll=0;
 const hazards=['play','scare','blackout'].includes(S.mode);
 updateAnn(dt,S,hazards?roomAnnPose(S,F.ann):0,t);
 updateCho(dt,S,hazards&&!S.blackout?F.cho.stage:0,t);
 updateEditor(dt,S,hazards?F.ed?.stage||0:0,t);
 updateSilence(S,hazards?F.sil:null,t);
 updateViewer(dt,S,hazards?F.view:null,t);
 if(set.aim){
  const pivot=set.aim.head||set.aim.thorax;
  pivot.updateWorldMatrix(true,false);
  P.tmpV.copy(set.aim.eye).applyMatrix4(pivot.matrixWorld);
  if(S.scare||S.viewerStrike>0)lightAttack(set,set.aim,S.scare?.type||'viewer',S.scare?.t??(.75-S.viewerStrike));
 }
};

P.resetCreatures=function(){
 const set=P.creatures,{ann,cho,viewer,ed,sil}=set;
 resetAttackLights(set);
 for(const actor of [ann,cho,viewer,ed,sil])actor.root.visible=false;
 ann.pose=0;ann.drawT=0;ann.face='';ann.impactPlayed=false;
 ann.grips.forEach(({wrist})=>{wrist.visible=false;});
 ann.root.position.set(-5.70,0,-.6);ann.root.rotation.set(0,Math.PI/2,0);
 P.annL.intensity=0;ann.keyLight.intensity=0;P.annGlow.material.opacity=0;
 cho.impactPlayed=false;cho.light.intensity=0;cho.advance=0;
 cho.flyingGrille.visible=false;
 if(cho.hatch){cho.hatch.visible=true;cho.hatch.rotation.set(0,0,0);cho.hatch.position.set(0,-.18,.076);}
 ed.subfloor.visible=false;ed.lash.visible=false;ed.light.intensity=0;sil.light.intensity=0;
 ed.attackHands.forEach(({wrist})=>{wrist.visible=false;});
 viewer.glint.intensity=0;viewer.drawT=0;viewer.override=false;viewer.lockT=0;
 P.annP.screenMat.emissiveIntensity=1.38;
 face(ann,'card',0,0);
 P.monScreens.forEach(({mat,base})=>{mat.emissiveMap=base;mat.needsUpdate=true;});
};
})();
