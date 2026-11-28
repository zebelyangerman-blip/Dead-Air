/* МЁРТВЫЙ ЭФИР — обновление аппаратной, вид оператора и параметры рендера */
(function(){
"use strict";
const DE=window.DE=window.DE||{};const W=DE.World,P=DE._W;
const settle=(current,target,dt,rate)=>target+(current-target)*Math.exp(-dt*rate);
const views={
 center:[0,1.42,1.75,0,-.045],
 door:[-2.85,1.48,-.52,1.56,-.006],
 rack:[1.19,1.52,.18,-1.13,-.08],
 window:[1.12,1.57,-.60,.005,-.022]
};
function updateScreens(S,t){
 const d=P.statBuf.data, roll=Math.floor((t*42)%96);
 for(let y=0,k=0;y<96;y++){
  const scan=(y%2===0?.72:.94)*(Math.abs(y-roll)<4?.48:1);
  for(let x=0;x<128;x++,k+=4){
   const a=(7+Math.random()*141)*scan;
   d[k]=a*.73;d[k+1]=a;d[k+2]=a*.83;d[k+3]=255;
  }
 }
 P.statX.putImageData(P.statBuf,0,0);P.statTex.needsUpdate=true;
 const wx=P.waveX;
 wx.fillStyle='rgba(4,16,10,.53)';wx.fillRect(0,0,128,96);
 wx.fillStyle='rgba(139,182,141,.13)';
 for(let x=8;x<128;x+=14)wx.fillRect(x,4,1,88);
 for(let y=8;y<96;y+=8)wx.fillRect(4,y,120,1);
 wx.fillStyle='#467151';wx.fillRect(0,48,128,1);
 const pulse=S.micro?.kind==='clock'?1-Math.min(1,S.micro.time/.8):0;
 const amplitude=S.toneT>0?27:13.4;
 wx.strokeStyle=S.toneT>0?'#b3d88d':'#68c98b';wx.lineWidth=1.25;wx.beginPath();
 for(let x=0;x<128;x++){
  const y=48+Math.sin(x*.15+t*5.3)*amplitude+Math.sin(x*.4+t*11)*2.7+
   pulse*Math.sin(x*1.48+t*32)*32*Math.exp(-((x-70)**2)/335);
  if(x===0)wx.moveTo(x,y);else wx.lineTo(x,y);
 }
 wx.stroke();P.waveTex.needsUpdate=true;
}
function renderRain(t){
 const g=P.rainGlassCanvas.getContext('2d');
 g.clearRect(0,0,512,320);
 for(const [x,offset,length,speed] of P.rainDrops){
  const y=(offset+t*speed)%348-22;
  g.strokeStyle=length>15?'#8cadcc76':'#6486a95a';g.lineWidth=length>15?1.15:.65;
  g.beginPath();g.moveTo(x,y-length);g.quadraticCurveTo(x+1,y-length*.45,x+2,y);g.stroke();
  g.fillStyle='#b6d3e388';g.fillRect(x+1,y,1.6,2.1);
 }
 P.rainGlass.material.map.needsUpdate=true;
}
function renderWhiteRipple(t,strength){
 const g=P.rainGlassCanvas.getContext('2d');g.clearRect(0,0,512,320);
 for(let i=0;i<6;i++){
  const y=(Math.floor(t*25)*17+i*49)%320;
  const width=90+i*23,x=(i*79+Math.floor(t*12)*29)%(512-width);
  const fade=g.createLinearGradient(x,y,x+width,y);
  fade.addColorStop(0,'#eaf1f800');fade.addColorStop(.46,`rgba(236,242,244,${strength*(.12+i*.023)})`);
  fade.addColorStop(1,'#eaf1f800');g.fillStyle=fade;g.fillRect(x,y,width,i%2?1:2);
 }
 P.rainGlass.material.map.needsUpdate=true;
}
W.update=function(dt,S,F){if(!P.scene)return;P.time+=dt;const t=P.time,cam=P.cam;
 if(P.hoverLight){
  P.hoverLight.material.emissiveIntensity=P.hoverLight.intensity;
  P.hoverLight=null;
 }
 const blackout=S.blackout,surge=S.surgeT>0,scare=S.scare;
 const menu=S.mode==='menu'||S.mode==='settings'||S.mode==='confirm-new';
 const intro=S.mode==='intro2'||S.mode==='intro3';
 const ripple=S.night===4&&F.sil.active&&S.clockDisturb>0&&S.pos==='window'&&!S.blackout;
 P.rainGlass.visible=S.mode==='intro2'||ripple;
 if(P.rainGlass.visible&&t>(P.rainFrame||0)){
  P.rainFrame=t+1/17;
  if(ripple)renderWhiteRipple(t,Math.min(1,S.clockDisturb*1.8));else renderRain(t);
 }
 const day=S.day?(S.mode==='twilight'?Math.max(0,1-S.twilightT/4.5):1):0;
 const emergency=surge||S.breaker||S.night===4;
 const glowOn=DE.quality.glow, powered=!blackout&&!surge, dawn=S.mode==='dawn';
 const release=dawn?Math.min(1,S.dawnT/2):0;
 const voltage=settle(P.voltage??1,powered?1:0,dt,powered?6:22);
 P.voltage=voltage;
 let ballast=1;
 if(P.flickT>0){
  const p=.69-P.flickT;P.flickT-=dt;
  ballast=p<.052?.12:p<.133?.88:p<.20?.18:p<.276?1:p<.32?.48:1;
 }
 if(menu){
  P.menuFlicker-=dt;
  if(P.menuFlicker<=0){P.menuFlicker=7+Math.random()*5;P.flickT=.69;}
  ballast=.69+.31*ballast;
 }
 const roomLevel=scare?.10:menu?.30:1;
 const mi=(32+release*12)*roomLevel*voltage*ballast*(1-day)*(S.breaker?0:S.night===4?.25:1);
 P.mainSpot.intensity=mi;P.mainTube.material.emissiveIntensity=blackout?0:.012+1.46*mi/40;
 P.mainGlow.material.opacity=glowOn?.19*mi/40:0;
 const powerFall=blackout&&S.blackoutPhase===1?Math.max(0,1-S.blackoutT/1.8):blackout?0:1;
 P.ambL.intensity=blackout?(S.blackoutPhase===4?0:.008):(emergency?.081:(.095+.19*voltage)*.73+day*.247)*roomLevel;
 P.hemiL.intensity=blackout?(S.blackoutPhase===4?0:.015):(emergency?.161:(.23+.41*voltage)*.73+day*.363)*roomLevel;
 const bt=S.blackoutT;
 P.emergL.intensity=blackout?(S.blackoutPhase===1?(bt<.40?15:bt<.62?1:bt<.78?9:bt<1.14?1.6:bt<1.35?6:2.2*powerFall):0)
  :emergency?(surge?2.15:3.9):0;
 P.emergGlow.material.opacity=glowOn?P.emergL.intensity*.023:0;
 const hallFlutter=.77+.05*Math.sin(t*3.17+Math.sin(t*.69))
  +.023*Math.sin(t*13.8+Math.sin(t*2.53)*2.1)-.072*Math.max(0,Math.sin(t*1.93)*Math.sin(t*4.7))**6;
 P.corrL.intensity=blackout?0:(3.6+day*2)*voltage*hallFlutter*roomLevel;
 P.corrTube.emissiveIntensity=blackout?0:.025+voltage*.81*hallFlutter*roomLevel;
 P.corrGlow.material.opacity=glowOn&&!blackout?.104*voltage*hallFlutter*roomLevel:0;
 P.dayHall.intensity=day*13;
 P.dayHall.visible=day>.005;
 P.roomPractical.intensity=blackout?0:2.1*voltage*roomLevel;
 if(P.phoneFixture){const ring=S.phoneT>0&&Math.sin(t*7)>.25;
  P.phoneFixture.receiver.rotation.z=ring?Math.sin(t*84)*.030:0;
  P.phoneFixture.bulb.emissiveIntensity=ring?1.6:.08;}
 P.studioLight.intensity=blackout?0:surge?1.0:(9.6+release*5+day*25)*roomLevel;
 P.sunlight.intensity=day*102;P.windowRim.intensity=day*12.8;
 P.sunlight.visible=P.windowRim.visible=day>0;
 P.stationCoat.visible=!blackout;
 if(day>0&&!P.sunWasUp)P.sunlight.shadow.needsUpdate=true;
 P.sunWasUp=day>0;
 P.stagePractical.emissiveIntensity=blackout?0:.025+.96*voltage*roomLevel;
 const signLight=menu?.34+.10*Math.sin(t*.91)+.07*Math.sin(t*9.3):scare?.084:1;
 P.onAir.emissiveIntensity=blackout?0:.025+1.72*voltage*(1-day)**3*signLight;
 P.onAir.color.setScalar(.18+.82*(1-day)**3);
 P.onAirGlow.material.opacity=glowOn?.24*voltage*signLight:0;

 const lampOn=S.lamp&&powered&&!scare&&S.door<.83;
 const lampStrength=225;
 P.lampSpot.intensity=scare?0:settle(P.lampSpot.intensity,lampOn?lampStrength:0,dt,lampOn?23:24);
 const heat=P.lampSpot.intensity/lampStrength;
 P.lampBulb.material.emissiveIntensity=3.1*heat;
 P.lampGlow.material.opacity=glowOn?.38*heat:0;
 P.lampToggle.rotation.x=settle(P.lampToggle.rotation.x,lampOn?.37:-.32,dt,22);
 P.beamDust.visible=!DE.safeMode&&lampOn&&S.pos==='door'&&!S.monitor&&heat>.06;
 if(P.beamDust.visible){
  const position=P.beamDust.geometry.attributes.position;
  P.beamDust.material.opacity=.32*heat;
  for(let i=0;i<P.beamDust.geometry.drawRange.count;i++){
   const [x,y,z,phase]=P.beamSeeds[i];
   position.setXYZ(i,x+.12*Math.sin(t*.47+phase),y+.072*Math.sin(t*.64+phase*2),z+.057*Math.sin(t*.51+phase));
  }
  position.needsUpdate=true;
 }
 P.rackL.intensity=1.05*voltage;P.rackGlow.material.opacity=glowOn?.10*voltage:0;
 P.rackIndicators[0].emissiveIntensity=.67*voltage;
 P.rackIndicators[1].emissiveIntensity=(.30+.45*(S.toneT>0)+.15*Math.max(0,Math.sin(t*4.1)))*voltage;
 P.rackIndicators[2].emissiveIntensity=blackout?0:emergency?(.16+.48*Math.max(0,Math.sin(t*5))):.08+(F.cho.stage>=2?.25:0);

 const travel=(dawn?1-Math.min(1,S.dawnT*1.36):1)*S.door;
 const inMotion=travel>.027&&travel<.973;
 P.shutter.position.y=1.16+(1-travel*travel*(3-2*travel))*2.4;
 P.shutter.position.x=-3.482+(inMotion?Math.sin(t*64)*.0035:0);
 P.doorLedG.material.emissiveIntensity=(travel<=.027?1.09:.07)*voltage;
 P.doorLedR.material.emissiveIntensity=(travel>=.973?1.27:.08)*voltage;
 P.doorTravel.emissiveIntensity=(inMotion?.72:.03)*voltage;

 P.staticAcc+=dt;
 if(P.staticAcc>(DE.quality.tier===0?1/8:1/12)){
  P.staticAcc=0;
  if(powered||surge)updateScreens(S,t);
 }
 const glow=blackout?0:(S.monitor?1.42:.84)*voltage*(S.breaker?.23:1)*roomLevel;
 P.monGlowMats.forEach(m=>{m.emissiveIntensity=blackout||scare?glow:settle(m.emissiveIntensity,glow,dt,10);});
 P.monGlow.intensity=blackout?0:(S.monitor?2.2:1.07)*voltage*roomLevel;
 const preview=S.mode==='twilight'?16+2/3+(7+1/3)*Math.min(1,S.twilightT/4.5):16+2/3;
 P.clockFace.color.setScalar(scare?.07:1);
 const vHour=S.day?preview:S.mode==='intro2'?23.7:S.mode==='intro3'?23+50/60:S.night===4||S.clockDisturb>0?6.2:S.t/S.hourLen;
 P.clockH.rotation.z=-(vHour%12)/12*Math.PI*2;P.clockM.rotation.z=-(vHour%1)*Math.PI*2;
 if(S.night===4)P.clockS.rotation.z=0;
 else if(!S.clockDisturb&&!blackout)P.clockS.rotation.z-=dt*Math.PI/30*(S.micro?.kind==='clock'?3:1);
 const tone=powered&&S.toneT>0;
 const pulling=powered&&F.ed?.stage===3;
 P.reelRate=settle(P.reelRate||0,pulling?-7.7:tone?5.65:S.night===4&&!blackout&&S.clockDisturb<=0?1.8:0,dt,tone?9:4.6);
 P.reels.forEach((reel,i)=>{reel.rotation.x+=dt*P.reelRate*(i===0?1:1.24);});
 P.tapeLamp.emissiveIntensity=blackout?0:.038+Math.abs(P.reelRate)*.22;
 P.reverseLamp.emissiveIntensity=pulling?.63+.65*Math.sin(t*7.8)**2:.03;
 P.editorTape.visible=pulling;P.editorTape.rotation.y=pulling?Math.sin(t*9)*.007:0;
 P.orbitaRate=settle(P.orbitaRate||0,S.fanOn&&!blackout&&!surge?23:0,dt,S.fanOn&&!blackout?4.5:3.9);
 P.orbitaRotor.rotation.z-=dt*P.orbitaRate;
 P.orbitaBlur.material.opacity=DE.safeMode?0:.066*Math.min(1,P.orbitaRate/20);
 P.fanSwitch.rotation.x=settle(P.fanSwitch.rotation.x,S.fanOn?.12:-.23,dt,22);
 P.fanSwitch.material.emissiveIntensity=blackout?0:S.fanOn?.78:.065;
 P.fanHeat.emissiveIntensity=blackout?0:S.temperature>=88?1.7*(.58+.42*Math.sin(t*8)**2):.07;
 P.breakerLever.rotation.x=settle(P.breakerLever.rotation.x,S.breaker?.57:-.54,dt,20);
 P.busLamp.emissiveIntensity=blackout?0:S.breaker?1.15+Math.sin(t*9)**2*.65:.035;
 const unsealed=S.night===3&&S.phoneAnswered&&!blackout;
 P.copyCover.rotation.x=settle(P.copyCover.rotation.x,unsealed?-1.62:0,dt,19);
 P.copySeal.visible=!unsealed;
 P.copySwitch.rotation.x=settle(P.copySwitch.rotation.x,S.copyBFlipped?-.48:.47,dt,24);
 P.copyLamp.emissiveIntensity=unsealed?(S.copyBFlipped?1.12:.36):.019;
 P.introCassette.visible=S.mode==='intro3';
 P.introCassetteLed.emissiveIntensity=S.intro?.started?.78:.16+.7*Math.sin(t*4.9)**2;
 const counter=S.night===4?S.tapeCounter:0;
 if(P.counterPainted!==counter){
  P.counterPainted=counter;const x=P.tapeCounterCtx;
  x.fillStyle='#20261e';x.fillRect(0,0,192,48);x.fillStyle='#b0d29c';x.font='36px monospace';x.textAlign='center';
  x.fillText(String(counter).padStart(3,'0'),96,35);P.tapeCounterTex.needsUpdate=true;
 }
 P.tapeCounterFace.emissiveIntensity=blackout?0:.63;
 W.toneBtn.material.emissiveIntensity=(tone?1.75:S.toneCd>0?.17:.74)*voltage;
 P.toneFace.emissiveIntensity=(tone?.77:.18)*voltage;
 P.meterFace.emissiveIntensity=.35*voltage;
 for(const [i,needle] of P.meterNeedles.entries()){
  const signal=voltage*(tone?.78:.34+.20*Math.sin(t*2.1+i*1.8)**2+.09*Math.sin(t*5.8+i)**2);
  needle.rotation.z=settle(needle.rotation.z,.84-signal*1.68,dt,11);
 }
 P.ventRate=settle(P.ventRate??2.2,powered?2.2+F.cho.stage*2.5:0,dt,3.2);
 P.ventFan.rotation.x+=dt*P.ventRate;
 const rattle=F.cho.stage>=2&&!blackout?(F.cho.stage-1)*.006:0;
 P.ventAlarm.emissiveIntensity=blackout?0:F.cho.stage>=2?.45+F.cho.stage/3*Math.sin(t*11)**2:.026;
 P.ventGrp.position.set(3.44+Math.sin(t*71)*rattle,2.55+Math.sin(t*39)*rattle,.4);
 P.ventDust.material.opacity=settle(P.ventDust.material.opacity,F.cho.stage>=2&&powered?.33:0,dt,4);
 P.ventDust.visible=glowOn&&P.ventDust.material.opacity>.02;
 if(P.ventDust.visible){
  const vp=P.ventDust.geometry.attributes.position;
  for(let i=0;i<vp.count;i++){let y=vp.getY(i)-dt*(.25+(i%3)*.1);if(y<.7)y=2.3;vp.setY(i,y);}vp.needsUpdate=true;
 }
 if(P.dust.visible){
  P.dust.material.opacity=blackout?0:(.17+day*.53)*voltage;
  const dp=P.dust.geometry.attributes.position;
  for(let i=0;i<P.dust.geometry.drawRange.count;i++){
   let y=dp.getY(i)+dt*.02*Math.sin(i+t*.1);let x=dp.getX(i)+dt*.015*Math.cos(i*.7+t*.07);
   if(y>3.1)y=.1;dp.setY(i,y);dp.setX(i,x);
  }dp.needsUpdate=true;
 }
 P.silhT+=dt;
 const imminent=F.ann.state==='near'||F.ann.state==='door'||F.cho.stage>=2||F.view.state==='intrude';
 const reflection=S.micro?.kind==='reflection'&&S.pos==='window';
 P.silh.visible=Boolean(reflection)&&powered&&!scare&&!imminent;
 P.silh.position.set(2.36,1.23,-2.52);
 P.silh.material.opacity=P.silh.visible?.43*Math.min(1,S.micro.time*35,(.35-S.micro.time)*16):0;
 P.pane.material.color.setScalar(scare?.071:1);
 P.pane.material.opacity=blackout?0:(.72+.16*heat+.08*(1-voltage))*(P.silh.visible?.86:1);
 P.updateCreatures(dt,S,F,t);
 const animatedShadow=P.ann.visible||F.cho.stage>=2||Boolean(scare)||S.phoneT>0||P.reelRate>.13;
 // Reuse the shadow between changes of the casters and limit dynamic refreshes.
 if(mi>.3&&t>=P.shadowT&&(animatedShadow||P.shadowAnimated!==animatedShadow||Math.abs(travel-P.shadowDoor)>.003)){
  P.mainSpot.shadow.needsUpdate=true;P.shadowAnimated=animatedShadow;P.shadowDoor=travel;P.shadowT=t+(DE.quality.tier===0?.125:.075);
 }
 let yawT,pitchT;
 const pos=scare||S.viewerStrike>0?'center':S.pos||'center';
 const target=views[pos];
 if(P.positionKey!==pos){
  P.positionFrom.copy(P.positionTo);P.positionAge=0;P.positionKey=pos;
 }
 P.positionAge=Math.min(.32,(P.positionAge||0)+dt);
 const f=P.positionAge/.32,blend=scare?1:f*f*(3-2*f);
 P.positionTo.set(target[0],target[1],target[2]).lerp(P.positionFrom,1-blend);
 if(menu){yawT=-.39+Math.sin(t*.112)*.11;pitchT=Math.sin(t*.075)*.034-.035;}
 else if(intro){yawT=(S.mode==='intro2'?.12:-.12)+DE.input.yawT*.45;pitchT=-.14+DE.input.pitchT*.28;}
 else{yawT=target[3]+DE.input.yawT*(pos==='door'?.32:1);pitchT=target[4]+DE.input.pitchT*(pos==='door'?.38:1);}
 P.yaw+=(yawT-P.yaw)*Math.min(1,dt*5);P.pitch+=(pitchT-P.pitch)*Math.min(1,dt*5);
 P.shakeA*=Math.exp(-dt*3.2);
 const sx=(Math.random()-.5)*P.shakeA,sy=(Math.random()-.5)*P.shakeA;
 cam.position.copy(P.positionTo);
 cam.position.x+=sx*.3;cam.position.y+=Math.sin(t*1.05)*.008+sy*.3+Math.sin(f*Math.PI)*.036;
 cam.rotation.set(P.pitch+Math.sin(t*1.3)*.004+sy,P.yaw+sx,Math.sin(t*.9)*.003+sx*.4);
 if((scare||S.viewerStrike>0)&&P.creatures.aim){
  const impact=P.creatures.impact||0;
  cam.position.x+=P.creatures.cameraDrift||0;
  cam.position.z+=S.viewerStrike>0?-.60*(P.creatures.aimBlend||0):impact*.18;
  const orientation=cam.quaternion.clone();
  cam.lookAt(P.tmpV);
  cam.quaternion.slerp(orientation,1-(P.creatures.aimBlend??1));
  const shake=P.creatures.cameraShake;
  if(shake){cam.rotateZ(shake.roll);cam.rotation.x+=shake.x;cam.rotation.y+=shake.y;}
 }
 const fov=P.creatures.fov||62;
 if(Math.abs(cam.fov-fov)>.05){cam.fov=fov;cam.updateProjectionMatrix();}
 cam.updateMatrixWorld();
 const hover=P.hoverM?.material;
 if(hover?.emissive){
  P.hoverLight={material:hover,intensity:hover.emissiveIntensity};
  hover.emissiveIntensity+=.5+.25*Math.sin(t*8);
 }
};
W.render=function(){
 if(!P.renderer||!P.scene||P.contextLost)return;
 const S=DE.S,c=P.creatures;
 P.silenceVisible=false;
 if(S.pos==='window'&&P.positionAge>=.23&&c.sil.root.visible&&!S.scare){
  const head=c.sil.head.getWorldPosition(P.silenceProjection??=new P.T.Vector3()).project(P.cam);
  P.silenceVisible=Math.abs(head.x)<.96&&Math.abs(head.y)<.96&&head.z>-1&&head.z<1;
 }
 if(!P.postFX){P.renderer.render(P.scene,P.cam);return;}
 const glitch=Math.abs(c.glitch||0)>Math.abs(S.windowGlitch||0)?c.glitch:S.windowGlitch||0;
 P.postFX.render(P.scene,P.cam,{time:P.time,threat:S.threat,glitch,heat:S.scare||S.blackout?0:S.heatFx||0,
  bloom:S.blackout?.38:1,invert:c.invert||0,freeze:c.freeze||false,tier:DE.quality.tier});
};
W.canSeeSilence=function(){return P.silenceVisible===true&&!P.contextLost;};
W.primeRoom=function(){
 // Upload side-wall equipment while the boot screen still covers the room.
 const cam=P.cam, initial=cam.rotation.clone();
 const actors=Object.values(P.creatures).filter(actor=>actor?.root).map(({root})=>[root,root.visible]);
 for(const [root] of actors)root.visible=true;
 try{
  P.renderer.compile(P.scene,cam);
  if(P.postFX&&!DE.safeMode){
   P.postFX.compile(P.scene,cam);
   // Prime the high wall shader during boot even though the monsters now use tangent-space normals.
   const wall=P.scene.children.find(({material})=>material?.map===P.texCache.wall&&material.bumpMap)?.material;
   if(wall&&!wall.roughnessMap){
    wall.roughnessMap=wall.bumpMap;wall.needsUpdate=true;
    try{P.postFX.compile(P.scene,cam);}
    finally{wall.roughnessMap=null;wall.needsUpdate=true;}
   }
  }
 }finally{for(const [root,visible] of actors)root.visible=visible;}
 try{
  for(const yaw of [.88,-.88,0]){
   cam.rotation.set(-.05,yaw,0);cam.updateMatrixWorld();P.renderer.render(P.scene,cam);
  }
 }finally{cam.rotation.copy(initial);cam.updateMatrixWorld();}
};
W.resize=function(){
 if(!P.renderer)return;
 const width=Math.max(1,window.innerWidth),height=Math.max(1,window.innerHeight);
 const pr=Math.min(P.pr,2560/Math.max(width,height),Math.sqrt(3686400/(width*height)));
 if(P.renderer.getPixelRatio()!==pr)P.renderer.setPixelRatio(pr);
 P.cam.aspect=width/height;P.cam.updateProjectionMatrix();
 P.renderer.setSize(width,height);
 P.postFX?.resize();
 P.mainSpot.shadow.needsUpdate=true;
};
W.setPR=function(pr){if(!P.renderer||P.pr===pr)return;P.pr=pr;W.resize();};
W.shake=function(a){P.shakeA=Math.max(P.shakeA,a);};
W.flicker=function(){P.flickT=.69;};
W.silhouette=function(duration=1.74){P.silhT=0;P.silhDur=duration;};
W.pick=function(nx,ny){if(!P.cam)return null;P.rayV.x=nx;P.rayV.y=ny;P.ray.setFromCamera(P.rayV,P.cam);
 const hits=P.ray.intersectObjects(W.hotspots.map(h=>h.mesh),false);
 for(const hit of hits){
  const h=W.hotspots.find(entry=>entry.mesh===hit.object);
  if(h.id==='copy-b'&&(!DE.S.phoneAnswered||DE.S.night!==3))continue;
  let visible=true;
  for(let node=h.mesh;node;node=node.parent)if(!node.visible){visible=false;break;}
  if(visible)return h;
 }
 return null;
};
W.setHover=function(h){P.hoverM=h;};
W.reset=function(){
 if(!P.scene)return;
 P.silhT=99;P.silh.visible=false;P.silh.material.opacity=0;P.ventDust.material.opacity=0;P.beamDust.visible=false;
 P.flickT=0;P.shakeA=0;P.yaw=0;P.pitch=0;P.emergL.intensity=0;P.hoverM=null;
 P.positionKey='center';P.positionAge=.32;P.positionFrom.set(0,1.42,1.75);P.positionTo.copy(P.positionFrom);
 P.orbitaRate=0;
 P.menuFlicker=8.4;
 P.silenceVisible=false;
 P.voltage=1;P.reelRate=0;P.ventRate=2.2;P.lampSpot.intensity=0;
 P.shadowDoor=0;P.shadowAnimated=false;P.shadowT=0;P.mainSpot.shadow.needsUpdate=true;
 P.resetCreatures();
};
W.applyQuality=function(q){
 if(!P.renderer)return;
 const shadow=P.mainSpot.shadow;
 shadow.autoUpdate=false;
 shadow.radius=q.tier===2?3.5:q.tier===1?2.6:2.5;
 P.sunlight.castShadow=q.tier>0&&!DE.safeMode;
 if(shadow.mapSize.x!==q.shadow){
  shadow.mapSize.set(q.shadow,q.shadow);
  if(shadow.map){shadow.map.dispose();shadow.map=null;}
 }
 // Refresh baked shadows when the resolution changes.
 shadow.needsUpdate=true;P.shadowT=0;
 P.glows.forEach(g=>{g.visible=q.glow;});
 P.dust.geometry.setDrawRange(0,Math.min(q.dust,P.dustN));
 P.dust.visible=q.glow&&q.dust>0;
 P.beamDust.geometry.setDrawRange(0,DE.safeMode?0:[15,18,24][q.tier]);
 P.configureCreatures(q);
 P.setTextureDetail(q.level==='high'&&!DE.safeMode,DE.S.mode==='boot');
 W.setPR(q.pr);
};
DE.bus.on('quality',W.applyQuality);
})();
