/* Поверхности и геометрия аппаратной «Волна-9». */
(function(){
"use strict";
const DE=window.DE=window.DE||{};
const W=DE.World={hotspots:[]};
const T=window.THREE;
const P=DE._W={reels:[],monGlowMats:[],glows:[],time:0,yaw:0,pitch:0,shakeA:0,staticAcc:0,faceMode:'card',faceAcc:0,flickT:0,flickSeed:0,hoverM:null,silhT:99,annP:{},choP:{},annPhase:0,choEmergence:null,texCache:{},canCache:{},geoCache:{},pr:1.25};
P.T=T;
/* общие unit-геометрии: сотни боксов делят одну геометрию */
P.geo={box:new T.BoxGeometry(1,1,1),pln:new T.PlaneGeometry(1,1),sph:new T.SphereGeometry(1,12,10)};
P.cv=function(w,h,fn,contextOptions){const c=document.createElement('canvas');c.width=w;c.height=h;
 const result=fn(c.getContext('2d',contextOptions),w,h);return result instanceof HTMLCanvasElement?result:c;};
P.tx=function(c){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;};
P.cached=function(name,w,h,fn){if(P.canCache[name])return P.canCache[name];const c=P.cv(w,h,fn,{willReadFrequently:true});P.canCache[name]=c;return c;};
P.ctex=function(name,w,h,fn){if(P.texCache[name])return P.texCache[name];const t=P.tx(P.cached(name,w,h,fn));P.texCache[name]=t;return t;};
P.localizedTexture=function(name,w,h,paint){
 const texture=P.ctex(name,w,h,paint),canvas=texture.image;
 DE.bus.on('language',()=>{
  const ctx=canvas.getContext('2d');
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);
  paint(ctx,w,h);ctx.restore();texture.needsUpdate=true;
 });
 return texture;
};
P.rng=function(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296;};};
P.speckle=function(x,w,h,n,a){for(let i=0;i<n;i++){x.fillStyle='rgba('+(Math.random()<.5?'0,0,0':'255,255,255')+','+(Math.random()*a)+')';x.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2,1+Math.random()*2);}};
P.stains=function(x,w,h,n,col){for(let i=0;i<n;i++){const r=8+Math.random()*40,cx=Math.random()*w,cy=Math.random()*h;
 const g=x.createRadialGradient(cx,cy,1,cx,cy,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(cx-r,cy-r,r*2,r*2);}};
P.cracks=function(x,w,h,n){x.strokeStyle='rgba(10,12,10,.4)';x.lineWidth=1;
 for(let i=0;i<n;i++){let px=Math.random()*w,py=Math.random()*h;x.beginPath();x.moveTo(px,py);
  for(let k=0;k<5;k++){px+=(Math.random()-.5)*30;py+=Math.random()*22;x.lineTo(px,py);}x.stroke();}};
P.mat=function(o){return new T.MeshStandardMaterial(o);};
const detailMaterials=[], detailTextures=new Set();
let detailRequested=false, detailGeneration=0;
P.highTexture=function(base,width,height,paint,linear=false){
 const texture=new T.CanvasTexture(P.cv(width,height,paint,{willReadFrequently:true}));
 texture.colorSpace=linear?T.NoColorSpace:base.colorSpace;
 texture.wrapS=base.wrapS;texture.wrapT=base.wrapT;
 texture.repeat.copy(base.repeat);texture.offset.copy(base.offset);texture.center.copy(base.center);texture.rotation=base.rotation;
 texture.anisotropy=Math.min(8,P.renderer.capabilities.getMaxAnisotropy());
 detailTextures.add(texture);
 return texture;
};
P.highMaterial=function(material,properties,build){
 detailMaterials.push({material,build,base:Object.fromEntries(properties.map(key=>[key,material[key]]))});
 return material;
};
P.setTextureDetail=function(enabled,atBoot=false){
 if(detailRequested===enabled)return;
 detailRequested=enabled;
 const generation=++detailGeneration;
 if(!enabled){
  for(const {material,base} of detailMaterials){
   Object.assign(material,base);material.needsUpdate=true;
  }
  for(const texture of detailTextures)texture.dispose();
  detailTextures.clear();
  W.detailReady=Promise.resolve(false);
  return;
 }
 const pending=[...new Set(detailMaterials.map(({build})=>build))];
 const variants=new Map(), uploads=[];
 const afterFrame=callback=>requestAnimationFrame(()=>{
  if(typeof requestIdleCallback==='function')requestIdleCallback(callback,{timeout:32});
  else setTimeout(callback,0);
 });
 W.detailReady=new Promise(resolve=>{
  function warm(){
   if(generation!==detailGeneration){resolve(false);return;}
   if(P.contextLost){afterFrame(warm);return;}
   do{
    if(uploads.length)P.renderer.initTexture(uploads.shift());
    else{
     const build=pending.shift();
     if(!build)break;
     const maps=build();
     variants.set(build,maps);
     for(const value of new Set(Object.values(maps))){
      if(value?.isTexture)uploads.push(value);
     }
    }
   }while(atBoot&&(pending.length||uploads.length));
   if(pending.length||uploads.length){afterFrame(warm);return;}
   for(const {material,build} of detailMaterials){
    Object.assign(material,variants.get(build));material.needsUpdate=true;
   }
   resolve(true);
  }
  if(atBoot)warm();
  else afterFrame(warm);
 });
};
P.surfaceDetail=function(base,name,bumpScale,width=1024,height=1024,baseRelief){
 let seed=4173;
 for(const ch of name)seed=Math.imul(seed,31)+ch.charCodeAt(0);
 const streaks=name==='desk'||name==='breaker';
 const grain=(ctx,w,h,relief)=>{
  const rnd=P.rng(seed), tile=P.cv(256,256,(g,tw,th)=>{
   const colors=relief?['#fff2df29','#244c5143']:['#c5b49d29','#09151937'];
   for(let i=0;i<2300;i++){
    const x=rnd()*tw,y=rnd()*th,color=rnd()>.54?0:1;
    g.fillStyle=colors[color];g.fillRect(x,y,.7+rnd()*(streaks?9:2.3),.64+rnd()*.88);
   }
  },{willReadFrequently:true});
  ctx.fillStyle=ctx.createPattern(tile,'repeat');ctx.fillRect(0,0,w,h);
  for(let i=0;i<154;i++){
   const x=rnd()*w,y=rnd()*h,r=2+rnd()*12;
   ctx.strokeStyle=relief?'#365b5b50':'#2830352c';
   ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+r*.52,y+r*.31,x+r,y+r*(streaks?.06:.75));ctx.stroke();
  }
 };
 return ()=>{
  const map=P.highTexture(base,width,height,(ctx,w,h)=>{
   ctx.drawImage(base.image,0,0,w,h);grain(ctx,w,h,false);
  });
  const relief=P.highTexture(base,width,height,(ctx,w,h)=>{
   if(baseRelief)ctx.drawImage(baseRelief.image,0,0,w,h);
   else{ctx.fillStyle='#83ebeb';ctx.fillRect(0,0,w,h);}
   grain(ctx,w,h,true);
  },true);
  map.name=name+' · high color';
  relief.name=name+' · high relief';
  return {map,bumpMap:relief,bumpScale,roughnessMap:relief};
 };
};
P.detailSurface=function(material,name,bumpScale,width,height){
 return P.highMaterial(material,['map','bumpMap','bumpScale','roughnessMap'],P.surfaceDetail(material.map,name,bumpScale,width,height));
};
P.surface=function(name,base){return P.ctex('surface-'+name,256,256,(ctx,w,h)=>{
 let seed=0;for(const ch of name)seed=(seed*31+ch.charCodeAt(0))|0;
 const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296;};
 ctx.fillStyle=base;ctx.fillRect(0,0,w,h);
 for(let i=0;i<8500;i++){
  const tone=rnd()>.48?'215,205,175':'24,32,33';
  ctx.fillStyle=`rgba(${tone},${rnd()*.12})`;
  ctx.fillRect(rnd()*w,rnd()*h,1+rnd()*3,1);
 }
 for(let i=0;i<35;i++){
  const x=rnd()*w,y=rnd()*h,len=7+rnd()*80;
  ctx.strokeStyle=`rgba(${rnd()>.55?'218,195,146':'18,20,18'},${.045+rnd()*.12})`;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+len,y+rnd()*5-2.5);ctx.stroke();
 }
});};
P.box=function(w,h,d,m,x,y,z,p,shadow){const M=new T.Mesh(P.geo.box,m);M.scale.set(w,h,d);M.position.set(x,y,z);if(shadow){M.castShadow=true;M.receiveShadow=true;}(p||P.scene).add(M);return M;};
P.pln=function(w,h,m,x,y,z,p,rx,ry){const M=new T.Mesh(P.geo.pln,m);M.scale.set(w,h,1);M.position.set(x,y,z);if(rx)M.rotation.x=rx;if(ry)M.rotation.y=ry;M.receiveShadow=true;(p||P.scene).add(M);return M;};
P.cyl=function(rt,rb,h,m,x,y,z,p,seg){seg=seg||14;const key=rt+'_'+rb+'_'+h+'_'+seg;
 let g=P.geoCache[key];if(!g){g=new T.CylinderGeometry(rt,rb,h,seg);P.geoCache[key]=g;}
 const M=new T.Mesh(g,m);M.position.set(x,y,z);M.castShadow=true;(p||P.scene).add(M);return M;};
P.regHot=function(mesh,id,label){mesh.material=mesh.material.clone();W.hotspots.push({mesh:mesh,id:id,label:label});};
/* светящийся спрайт (безопасный «bloom» без кастомных шейдеров) */
P.glowTex=function(){return P.ctex('glow',128,128,(x,w,h)=>{const g=x.createRadialGradient(64,64,2,64,64,62);
 g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(.35,'rgba(255,255,255,.28)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,h);});};
P.addGlow=function(color,size,x,y,z,parent){const m=new T.SpriteMaterial({map:P.glowTex(),color:color,transparent:true,opacity:.5,blending:T.AdditiveBlending,depthWrite:false});
 const s=new T.Sprite(m);s.scale.set(size,size,1);s.position.set(x,y,z);(parent||P.scene).add(s);P.glows.push(s);return s;};
/* --- текстуры surfaces --- */
P.wallCanvas=function(){return P.cached('wall',768,768,(ctx,w,h)=>{
 const rnd=P.rng(1659), dado=Math.round(h*.64);
 const coat=ctx.createLinearGradient(0,0,0,h);
 coat.addColorStop(0,'#65645a');coat.addColorStop(.21,'#909084');coat.addColorStop(.56,'#787a71');
 coat.addColorStop(.64,'#6c6a60');coat.addColorStop(.644,'#535752');coat.addColorStop(.651,'#344347');
 coat.addColorStop(.84,'#38454a');coat.addColorStop(1,'#263236');ctx.fillStyle=coat;ctx.fillRect(0,0,w,h);
 for(let i=0;i<540;i++){
  const x=rnd()*w,y=rnd()*h,r=3+rnd()*42,patch=ctx.createRadialGradient(x,y,0,x,y,r);
  const a=.009+rnd()*.055;
  patch.addColorStop(0,`rgba(${rnd()>.44?'213,198,169':'39,47,47'},${a})`);
  patch.addColorStop(1,'rgba(75,73,65,0)');ctx.fillStyle=patch;ctx.fillRect(x-r,y-r,r*2,r*2);
 }
 for(let i=0;i<13000;i++){
  const x=rnd()*w,y=rnd()*h;ctx.fillStyle=rnd()>.56?'rgba(190,181,148,.09)':'rgba(42,45,43,.11)';
  ctx.fillRect(x,y,.5+rnd()*1.7,.6+rnd()*2.5);
 }
 for(const x of [104,338,592]){
  const drip=ctx.createLinearGradient(0,0,0,dado*.71);
  drip.addColorStop(0,'rgba(59,51,37,.19)');drip.addColorStop(1,'rgba(64,50,33,0)');ctx.fillStyle=drip;
  for(let i=0;i<14;i++)ctx.fillRect(x+(rnd()-.5)*55,0,.7+rnd()*1.6,rnd()*dado*.84);
 }
 ctx.lineWidth=1;
 for(const [x,y] of [[92,246],[473,283],[670,393],[250,118],[318,658]]){
  let px=x,py=y;ctx.beginPath();ctx.moveTo(px,py);
  for(let i=0;i<9;i++){px+=(rnd()-.43)*19;py+=2+rnd()*13;ctx.lineTo(px,py);}ctx.strokeStyle='rgba(33,36,37,.27)';ctx.stroke();
 }
 for(let i=0;i<90;i++){
  const x=rnd()*w,y=dado+(rnd()-.5)*18;
  ctx.fillStyle=rnd()>.38?'rgba(165,149,127,.42)':'rgba(42,44,39,.38)';ctx.fillRect(x,y,1+rnd()*8,.55+rnd()*2.8);
 }
 const wallAO=ctx.createLinearGradient(0,0,0,h);
 wallAO.addColorStop(0,'#171c1b58');wallAO.addColorStop(.115,'#171c1b00');
 wallAO.addColorStop(.80,'#08151700');wallAO.addColorStop(1,'#081517b0');
 ctx.fillStyle=wallAO;ctx.fillRect(0,0,w,h);
});};
P.wallBump=function(){return P.cached('wallb',256,256,(x,w,h)=>{x.fillStyle='#808080';x.fillRect(0,0,w,h);
 for(let i=0;i<40;i++){x.fillStyle='rgba('+(Math.random()<.5?'40,40,40':'200,200,200')+',.3)';x.fillRect(Math.random()*w,Math.random()*h,3+Math.random()*8,2+Math.random()*5);}P.speckle(x,w,h,600,.2);});};
P.floorCanvas=function(){return P.cached('floor',512,512,(ctx,w,h)=>{
 const rnd=P.rng(2209),s=w/4;
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){
  const x=i*s,y=j*s;
  ctx.fillStyle=['#484945','#414340','#4c4943','#4c4b45'][(i*3+j*7+i*j)%4];ctx.fillRect(x,y,s,s);
  ctx.fillStyle='rgba(194,187,162,.15)';ctx.fillRect(x+2,y+2,s-2,1);ctx.fillRect(x+2,y+2,1,s-2);
  ctx.fillStyle='#282b27';ctx.fillRect(x,y,s,1.7);ctx.fillRect(x,y,1.7,s);
 }
 for(let i=0;i<17500;i++){
  ctx.fillStyle=rnd()>.6?'rgba(170,167,149,.22)':'rgba(17,25,28,.17)';
  ctx.fillRect(rnd()*w,rnd()*h,.6+rnd()*2.3,.6+rnd()*1.4);
 }
 for(let i=0;i<34;i++){
  const x=rnd()*w,y=rnd()*h;ctx.strokeStyle=i%3?'rgba(186,180,163,.10)':'rgba(24,23,19,.15)';
  ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+7,y+11,x+11+rnd()*35,y+13+rnd()*9);ctx.stroke();
 }
});};
P.roomFloorCanvas=function(ctx,w,h){
 const tiles=P.floorCanvas();
 for(let y=0;y<3;y++)for(let x=0;x<4;x++)ctx.drawImage(tiles,x*w/4,y*h/3,w/4,h/3);
 const px=ctx.createLinearGradient(0,0,w,0),py=ctx.createLinearGradient(0,0,0,h);
 for(const gradient of [px,py]){
  gradient.addColorStop(0,'#161b1bc8');gradient.addColorStop(.075,'#151a1a37');gradient.addColorStop(.22,'#151a1a00');
  gradient.addColorStop(.78,'#151a1a00');gradient.addColorStop(.95,'#10161637');gradient.addColorStop(1,'#15191aa7');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
 }
 const desk=ctx.createRadialGradient(w*.48,h*.29,w*.03,w*.48,h*.29,w*.31);
 desk.addColorStop(0,'#121711ad');desk.addColorStop(.55,'#1317105b');desk.addColorStop(1,'#13171000');
 ctx.fillStyle=desk;ctx.fillRect(0,0,w,h);
};
P.metalCanvas=function(){return P.cached('metal',512,96,(ctx,w,h)=>{
 const rnd=P.rng(763),steel=ctx.createLinearGradient(0,0,0,h);
 steel.addColorStop(0,'#626762');steel.addColorStop(.07,'#878779');steel.addColorStop(.22,'#676c65');
 steel.addColorStop(.72,'#4c5251');steel.addColorStop(.9,'#373f42');steel.addColorStop(1,'#666b64');
 ctx.fillStyle=steel;ctx.fillRect(0,0,w,h);
 for(let i=0;i<2200;i++){
  const rgb=rnd()>.42?'168,157,136':'21,30,35';ctx.fillStyle=`rgba(${rgb},${rnd()*.16})`;
  ctx.fillRect(rnd()*w,rnd()*h,1+rnd()*16,.5+rnd()*1.2);
 }
 for(let i=0;i<9;i++){
  const px=rnd()*w,py=rnd()*h;ctx.strokeStyle='rgba(182,171,138,.3)';ctx.beginPath();
  ctx.moveTo(px,py);ctx.lineTo(px+8+rnd()*34,py+(rnd()-.5)*4);ctx.stroke();
 }
});};
P.dampGlass=function(){return P.cached('damp-glass',768,512,(ctx,w,h)=>{
 const rnd=P.rng(9309),pane=ctx.createLinearGradient(0,0,0,h);
 pane.addColorStop(0,'rgba(122,171,178,.32)');pane.addColorStop(.26,'rgba(98,139,147,.023)');
 pane.addColorStop(.74,'rgba(67,103,115,.028)');pane.addColorStop(1,'rgba(135,170,169,.24)');
 ctx.fillStyle=pane;ctx.fillRect(0,0,w,h);
 for(const x of [13,372,754]){
  const edge=ctx.createLinearGradient(x-24,0,x+24,0);
  edge.addColorStop(0,'rgba(169,187,168,0)');edge.addColorStop(.5,'rgba(165,193,187,.25)');edge.addColorStop(1,'rgba(169,187,168,0)');
  ctx.fillStyle=edge;ctx.fillRect(x-24,0,48,h);
 }
 for(let i=0;i<2500;i++){
  const x=rnd()*w,edge=rnd()<.53,j=rnd(),y=edge?j*j*95:h-j*j*130;
  ctx.fillStyle=`rgba(177,201,193,${rnd()*.20})`;ctx.fillRect(x,y,.55+rnd()*1.8,.9+rnd()*2.9);
 }
 for(let i=0;i<80;i++){
  const x=rnd()*w,y=rnd()*h,d=3+rnd()*42,glint=ctx.createLinearGradient(0,y,0,y+d);
  glint.addColorStop(0,'rgba(177,192,183,0)');glint.addColorStop(.75,'rgba(177,192,183,.18)');glint.addColorStop(1,'rgba(207,216,204,.27)');
  ctx.fillStyle=glint;ctx.fillRect(x,y,.8+rnd()*1.35,d);
 }
});};
P.concreteCanvas=function(){return P.cached('conc',256,256,(x,w,h)=>{x.fillStyle='#3a3f3c';x.fillRect(0,0,w,h);
 P.speckle(x,w,h,1600,.14);P.stains(x,w,h,6,'rgba(25,22,18,.3)');P.cracks(x,w,h,4);
 x.strokeStyle='rgba(0,0,0,.25)';x.lineWidth=2;for(let i=1;i<3;i++){x.beginPath();x.moveTo(0,i*h/3);x.lineTo(w,i*h/3);x.stroke();}});};
P.ceilCanvas=function(){return P.cached('ceil',256,256,(x,w,h)=>{x.fillStyle='#202723';x.fillRect(0,0,w,h);
 x.strokeStyle='rgba(0,0,0,.4)';for(let i=0;i<=4;i++){x.beginPath();x.moveTo(i*w/4,0);x.lineTo(i*w/4,h);x.stroke();x.beginPath();x.moveTo(0,i*h/4);x.lineTo(w,i*h/4);x.stroke();}
 P.stains(x,w,h,4,'rgba(70,55,30,.22)');P.speckle(x,w,h,400,.08);});};
P.logoCanvas=function(){return P.cached('logo',256,360,(x,w,h)=>{x.fillStyle='#141c22';x.fillRect(0,0,w,h);x.strokeStyle='#7cd694';x.lineWidth=3;
 for(let i=1;i<5;i++){x.beginPath();x.arc(w/2,140,i*24,-2.4,-0.7);x.stroke();}
 x.fillStyle='#e8f4e9';x.font='bold 44px Courier New';x.textAlign='center';x.fillText('ВОЛНА-9',w/2,250);x.font='16px Courier New';x.fillStyle='#7d9a84';x.fillText('ТЕЛЕСТАНЦИЯ',w/2,282);x.fillText('основана 1962',w/2,306);P.speckle(x,w,h,300,.12);});};
P.cardCanvas=function(){return P.cached('card',256,360,(x,w,h)=>{x.fillStyle='#0c0f0c';x.fillRect(0,0,w,h);
 const cols=['#b8b8b8','#b8b840','#40b8b8','#40b840','#b840b8','#b84040','#4040b8'];
 cols.forEach((c,i)=>{x.fillStyle=c;x.fillRect(i*w/7,0,w/7+1,110);});
 x.strokeStyle='#9aa89a';x.lineWidth=2;x.strokeRect(14,124,w-28,180);x.beginPath();x.arc(w/2,214,70,0,7);x.stroke();
 x.fillStyle='#c8d6c9';x.font='bold 30px Courier New';x.textAlign='center';x.fillText('В-9',w/2,224);x.font='15px Courier New';x.fillText('ВЕЩАНИЕ ОКОНЧЕНО',w/2,330);P.speckle(x,w,h,260,.1);});};
P.notePaper=function(ctx,w,h,palette,seed){
 const random=P.rng(seed);
 const paper=ctx.createLinearGradient(0,0,w,h);
 paper.addColorStop(0,palette[1]);paper.addColorStop(.37,palette[0]);paper.addColorStop(1,palette[1]);
 ctx.fillStyle=paper;ctx.fillRect(0,0,w,h);
 for(let i=0;i<Math.ceil(w*h/50);i++){
  ctx.fillStyle=random()>.48?'rgba(255,245,212,.15)':'rgba(90,66,37,.14)';
  ctx.fillRect(random()*w,random()*h,.45+random()*2.8,.25+random()*.58);
 }
 for(const [side,height,radius] of [[.06,.25,.26],[.89,.87,.34],[.42,.98,.17]]){
  const x=side*w,y=height*h,r=radius*Math.min(w,h);
  const stain=ctx.createRadialGradient(x,y,0,x,y,r);
  stain.addColorStop(0,'rgba(93,66,32,.19)');stain.addColorStop(1,'rgba(93,66,32,0)');
  ctx.fillStyle=stain;ctx.fillRect(x-r,y-r,2*r,2*r);
 }
 ctx.strokeStyle='rgba(74,50,25,.27)';ctx.lineWidth=1;ctx.strokeRect(.5,.5,w-1,h-1);
};
P.memoTexture=function(){return P.localizedTexture('memo',512,680,(ctx,w,h)=>{
 ctx.scale(2,2);
 const width=w/2,height=h/2;
 const outline=new Path2D('M6 14 L248 11 L251 329 L233 333 L9 335 L5 262 Z');
 ctx.save();ctx.clip(outline);
 P.notePaper(ctx,width,height,['#e2d6b5','#bda780'],45973);
 ctx.strokeStyle='rgba(70,48,26,.38)';ctx.lineWidth=2;ctx.stroke(outline);
 const crease=ctx.createLinearGradient(0,174,0,182);
 crease.addColorStop(0,'rgba(78,53,23,0)');crease.addColorStop(.47,'rgba(78,53,23,.17)');
 crease.addColorStop(.53,'rgba(255,244,211,.29)');crease.addColorStop(1,'rgba(255,244,211,0)');
 ctx.fillStyle=crease;ctx.fillRect(5,174,width-10,8);
 ctx.fillStyle='#33281d';ctx.textAlign='center';ctx.font='bold 24px "Courier New",monospace';
 ctx.fillText(DE.save.lang==='en'?'DUTY MEMO':'ПАМЯТКА',width/2,48);
 ctx.fillStyle='#736049';ctx.fillRect(21,55,width-42,1);
 ctx.fillStyle='#32271e';ctx.textAlign='left';ctx.font='bold 14px "Courier New",monospace';
 const lines=DE.save.lang==='en'
  ?['1. Keep the signal','   alive until 06:00.','','2. Don’t look at HIM','   for over 6 seconds.','','3. Singing in the vent?','   Use the 1 kHz tone.','','','4. Eye in the static?','   Purge that channel.','','5. He uses the hallway.','   Listen for steps.']
  :['1. Эфир должен дышать','   до 06:00.','','2. На НЕГО не смотри','   дольше 6 секунд.','','3. Тон 1 кГц — друг.','   Поют в вентиляции —','   включай тон.','','4. Глаз в помехах?','   Очисти канал.','','5. Он идёт по коридору.','   Слушай шаги.'];
 lines.forEach((line,i)=>ctx.fillText(line,23,77+i*16.4,width-46));
 ctx.restore();
 for(const [x,y,angle] of [[12,4,-.09],[198,3,.095]]){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  const strip=new Path2D('M0 2 L9 1 L49 2 L47 7 L50 11 L47 16 L49 20 L1 21 L3 16 L1 11 L3 7 Z');
  const tape=ctx.createLinearGradient(0,0,0,21);
  tape.addColorStop(0,'rgba(190,156,92,.94)');tape.addColorStop(.25,'rgba(215,185,123,.94)');
  tape.addColorStop(.84,'rgba(181,140,77,.81)');tape.addColorStop(1,'rgba(137,101,53,.92)');
  ctx.fillStyle=tape;ctx.fill(strip);ctx.strokeStyle='rgba(89,68,39,.34)';ctx.lineWidth=.7;ctx.stroke(strip);
  ctx.restore();
 }
});};
P.clockCanvas=function(){return P.cached('clock',128,128,(x,w,h)=>{x.fillStyle='#c9c4b4';x.beginPath();x.arc(64,64,60,0,7);x.fill();
 x.strokeStyle='#222';x.lineWidth=4;x.stroke();x.fillStyle='#222';x.font='bold 15px Courier New';x.textAlign='center';x.textBaseline='middle';
 for(let i=1;i<=12;i++){const a=i/12*Math.PI*2-Math.PI/2;x.fillText(''+i,64+Math.cos(a)*46,64+Math.sin(a)*46);}});};
P.rackCanvas=function(){return P.cached('rack',256,512,(x,w,h)=>{x.fillStyle='#23282c';x.fillRect(0,0,w,h);
 for(let u=0;u<8;u++){const y=u*h/8;x.fillStyle='#1a1f22';x.fillRect(6,y+4,w-12,h/8-8);
  x.fillStyle='#2c3338';x.fillRect(12,y+10,w-24,10);
  for(let k=0;k<6;k++){x.fillStyle=['#3a4a42','#4a4238','#38424e'][k%3];x.fillRect(16+k*36,y+30,26,h/8-46);}
  x.fillStyle='rgba(120,220,140,.5)';x.fillRect(w-26,y+12,6,6);x.fillStyle='rgba(220,120,80,.4)';x.fillRect(w-26,y+24,6,6);}
 P.speckle(x,w,h,500,.1);});};
P.silhCanvas=function(){return P.cached('silh',192,384,(ctx,w,h)=>{
 const shade=ctx.createLinearGradient(0,0,w,h);
 shade.addColorStop(0,'#11191d');shade.addColorStop(.35,'#0c1217');shade.addColorStop(1,'#05080b');
 ctx.fillStyle=shade;ctx.shadowColor='#0c1113';ctx.shadowBlur=6;
 ctx.beginPath();ctx.moveTo(70,31);ctx.bezierCurveTo(76,13,105,10,119,29);
 ctx.bezierCurveTo(128,44,122,70,117,81);ctx.lineTo(121,94);ctx.quadraticCurveTo(140,98,152,114);
 ctx.bezierCurveTo(164,157,167,204,162,231);ctx.lineTo(142,235);ctx.lineTo(139,218);
 ctx.quadraticCurveTo(140,242,133,279);ctx.lineTo(131,359);ctx.lineTo(104,367);ctx.lineTo(92,274);
 ctx.lineTo(84,352);ctx.lineTo(53,365);ctx.lineTo(57,255);ctx.lineTo(49,223);ctx.lineTo(45,239);
 ctx.lineTo(25,234);ctx.quadraticCurveTo(29,150,44,117);ctx.quadraticCurveTo(56,103,78,95);
 ctx.lineTo(80,82);ctx.bezierCurveTo(68,67,64,52,70,31);ctx.closePath();ctx.fill();
});};
P.drawFace=function(mode){const x=P.faceX,w=128,h=96;x.fillStyle='#050805';x.fillRect(0,0,w,h);
 if(mode==='card'){const cols=['#9a9a9a','#9a9a30','#309a9a','#309a30','#9a309a','#9a3030','#30309a'];cols.forEach((c,i)=>{x.fillStyle=c;x.fillRect(i*w/7,0,w/7+1,26);});
  x.strokeStyle='#8fa88f';x.beginPath();x.arc(64,58,26,0,7);x.stroke();x.fillStyle='#c8d6c9';x.font='bold 15px Courier New';x.textAlign='center';x.fillText('В-9',64,63);}
 else if(mode==='smile'){x.fillStyle='#e8f4e9';x.beginPath();x.arc(42,38,9,0,7);x.fill();x.beginPath();x.arc(86,38,9,0,7);x.fill();
  x.strokeStyle='#e8f4e9';x.lineWidth=5;x.beginPath();x.arc(64,52,30,.35,Math.PI-.35);x.stroke();x.fillStyle='#e8f4e9';for(let i=0;i<5;i++)x.fillRect(40+i*11,66,5,9);}
 else if(mode==='static'){for(let i=0;i<900;i++){const v=Math.random()*255|0;x.fillStyle='rgb('+v+','+v+','+v+')';x.fillRect(Math.random()*w,Math.random()*h,3,2);}}
 else if(mode==='off'){x.fillStyle='rgba(120,150,130,.05)';x.fillRect(8,8,40,20);}
 P.faceTex.needsUpdate=true;};
})();
