/* Волна-9 — резервные 2.5D-каналы для недоступного WebGL. */
(function(){
"use strict";
const DE=window.DE=window.DE||{};DE.Cams={};const K=DE._C={W:800,H:450,layers:[],roll:0,burst:0,t:0,domAcc:0,edge:0};
K.NAMES=['СТУДИЯ А','КОРИДОР СЕВЕР','АРХИВ ЛЕНТ','ВЕСТИБЮЛЬ','ЛЕСТНИЦА','СКЛАД ДЕКОРАЦИЙ','ВЕНТШАХТА','У АППАРАТНОЙ'];
K.SHORT=['1 СТУДИЯ','2 КОРИДОР','3 АРХИВ','4 ВЕСТИБЮЛЬ','5 ЛЕСТНИЦА','6 СКЛАД','7 ВЕНТШАХТА','8 АППАРАТНАЯ'];
K.ENT=[[430,300,1,2],[400,265,.95,2],[350,285,.9,2],[430,290,.95,2],[400,255,.85,2],[480,290,.95,2],null,[500,295,1.3,2]];
function mk(fn){const c=document.createElement('canvas');c.width=K.W;c.height=K.H;fn(c.getContext('2d'));return c;}
function lg(x,x0,y0,x1,y1,st){const g=x.createLinearGradient(x0,y0,x1,y1);st.forEach(s=>g.addColorStop(s[0],s[1]));return g;}
function spk(x,n,a){for(let i=0;i<n;i++){x.fillStyle='rgba('+(Math.random()<.5?'0,0,0':'200,220,200')+','+Math.random()*a+')';x.fillRect(Math.random()*K.W,Math.random()*K.H,2,2);}}
function stain(x,cx,cy,r,col){const g=x.createRadialGradient(cx,cy,1,cx,cy,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(cx-r,cy-r,r*2,r*2);}
function shelf(x,X,Y,W,H,rows,cols,seed){x.fillStyle='#242c26';x.fillRect(X,Y,W,H);
 for(let r=0;r<rows;r++){const ry=Y+r*H/rows;x.fillStyle='#161c17';x.fillRect(X,ry+H/rows-4,W,4);
  for(let c=0;c<cols;c++){const bw=W/cols-4;const hgt=H/rows-10;const hue=['#3a4a42','#4a4238','#38424e','#443a4a'][(r*cols+c+seed)%4];
   x.fillStyle=hue;x.fillRect(X+c*W/cols+2,ry+4,bw,hgt);x.fillStyle='rgba(220,220,200,.25)';x.fillRect(X+c*W/cols+4,ry+8,bw-4,3);}}}
function mannequin(x,X,Y,S,headless){x.fillStyle='#b8b0a0';
 if(!headless){x.beginPath();x.arc(X,Y-62*S,11*S,0,7);x.fill();}
 x.beginPath();x.moveTo(X-14*S,Y-48*S);x.lineTo(X+14*S,Y-48*S);x.lineTo(X+9*S,Y);x.lineTo(X-9*S,Y);x.fill();
 x.fillRect(X-8*S,Y,6*S,34*S);x.fillRect(X+2*S,Y,6*S,34*S);
 x.fillStyle='rgba(0,0,0,.2)';x.fillRect(X-9*S,Y-20*S,18*S,3);}
K.paint=[
[ // 0 СТУДИЯ А
 x=>{x.fillStyle=lg(x,0,0,0,450,[[0,'#161e26'],[1,'#0a0f13']]);x.fillRect(0,0,800,450);
  for(let i=0;i<9;i++){x.fillStyle=i%2?'#1a2430':'#16202a';x.fillRect(i*26,0,26,300);x.fillRect(800-26-i*26,0,26,300);}
  x.strokeStyle='#4a7a5a';x.lineWidth=3;for(let i=1;i<4;i++){x.beginPath();x.arc(400,120,i*26,-2.5,-.6);x.stroke();}
  x.fillStyle='#7a9a84';x.font='bold 30px Courier New';x.textAlign='center';x.fillText('ВОЛНА-9',400,210);
  stain(x,120,80,70,'rgba(60,45,25,.2)');stain(x,680,140,60,'rgba(40,35,20,.2)');spk(x,340,.08);},
 x=>{x.fillStyle='#1e2620';x.beginPath();x.moveTo(120,330);x.lineTo(680,330);x.lineTo(720,380);x.lineTo(80,380);x.fill();
  x.fillStyle='rgba(255,255,255,.04)';x.fillRect(120,330,560,4);
  for(let i=0;i<3;i++){const X=260+i*140;x.fillStyle='#10161a';x.fillRect(X-22,290,44,8);x.fillRect(X-20,250,40,42);x.fillRect(X-18,298,6,34);x.fillRect(X+12,298,6,34);
   x.strokeStyle='#2a343a';x.beginPath();x.moveTo(X+40,332);x.lineTo(X+40,270);x.stroke();x.fillStyle='#2a343a';x.beginPath();x.arc(X+40,266,7,0,7);x.fill();}
  x.fillStyle='#0d1216';x.fillRect(560,240,60,90);x.fillStyle='rgba(120,200,140,.15)';x.fillRect(566,246,48,30);},
 x=>{x.fillStyle='#242e28';x.fillRect(210,340,240,70);x.fillStyle='#1a221c';x.fillRect(210,340,240,10);
  x.fillStyle='#c8c0a8';x.font='14px Courier New';x.textAlign='center';x.fillText('НОВОСТИ · ВОЛНА-9',330,382);
  x.fillStyle='#d8d2c0';x.fillRect(250,332,40,8);x.fillRect(310,334,30,6);
  x.fillStyle=lg(x,0,380,0,450,[[0,'#181f1a'],[1,'#0c110d']]);x.fillRect(0,380,800,70);
  x.strokeStyle='rgba(0,0,0,.3)';for(let i=0;i<6;i++){x.beginPath();x.moveTo(i*150,450);x.lineTo(200+i*80,380);x.stroke();}},
 x=>{x.fillStyle='#05080a';x.fillRect(640,180,26,270);x.beginPath();x.moveTo(600,180);x.lineTo(706,180);x.lineTo(690,140);x.lineTo(616,140);x.fill();
  x.fillRect(654,120,10,26);x.beginPath();x.arc(659,112,16,0,7);x.fill();
  x.fillStyle='rgba(255,80,60,.5)';x.beginPath();x.arc(659,112,3,0,7);x.fill();
  x.strokeStyle='#05080a';x.lineWidth=5;x.beginPath();x.moveTo(0,30);x.quadraticCurveTo(200,90,380,40);x.stroke();
  x.fillStyle=lg(x,0,0,120,0,[[0,'rgba(0,0,0,.75)'],[1,'rgba(0,0,0,0)']]);x.fillRect(0,0,120,450);
  x.fillStyle=lg(x,800,0,680,0,[[0,'rgba(0,0,0,.75)'],[1,'rgba(0,0,0,0)']]);x.fillRect(680,0,120,450);}],
[ // 1 КОРИДОР СЕВЕР
 x=>{x.fillStyle='#0d1216';x.fillRect(0,0,800,450);x.fillStyle='#1a2228';x.fillRect(330,150,140,180);
  x.fillStyle='#0a0e11';x.fillRect(368,190,64,140);x.fillStyle='#3a5a44';x.fillRect(376,168,48,12);
  x.fillStyle='rgba(140,220,160,.14)';x.beginPath();x.arc(400,174,40,0,7);x.fill();
  stain(x,400,320,80,'rgba(30,25,15,.3)');},
 x=>{x.fillStyle=lg(x,0,0,330,0,[[0,'#2c3833'],[1,'#171f1b']]);x.beginPath();x.moveTo(0,0);x.lineTo(330,150);x.lineTo(330,330);x.lineTo(0,450);x.fill();
  x.fillStyle=lg(x,800,0,470,0,[[0,'#2c3833'],[1,'#171f1b']]);x.beginPath();x.moveTo(800,0);x.lineTo(470,150);x.lineTo(470,330);x.lineTo(800,450);x.fill();
  x.fillStyle='#10161a';x.beginPath();x.moveTo(0,0);x.lineTo(800,0);x.lineTo(470,150);x.lineTo(330,150);x.fill();
  for(let i=0;i<4;i++){const k=i/4,x0=140+k*220,w=90-k*55,y=40+k*95;x.fillStyle='rgba(200,240,210,'+(.5-k*.3)+')';x.fillRect(x0,y,w,8-k*4);x.fillRect(800-x0-w,y,w,8-k*4);}
  x.strokeStyle='#232c26';x.lineWidth=4;x.beginPath();x.moveTo(0,120);x.lineTo(330,190);x.stroke();x.beginPath();x.moveTo(800,120);x.lineTo(470,190);x.stroke();
  x.strokeStyle='rgba(0,0,0,.3)';x.lineWidth=2;x.beginPath();x.moveTo(0,300);x.lineTo(330,290);x.stroke();},
 x=>{x.fillStyle=lg(x,0,330,0,450,[[0,'#1c241e'],[1,'#0e130f']]);x.beginPath();x.moveTo(0,450);x.lineTo(330,330);x.lineTo(470,330);x.lineTo(800,450);x.fill();
  x.strokeStyle='rgba(0,0,0,.4)';for(let i=1;i<6;i++){const k=i/6;x.beginPath();x.moveTo(330-330*k,330+120*k);x.lineTo(470+330*k,330+120*k);x.stroke();}
  x.fillStyle='#141c18';x.beginPath();x.moveTo(120,120);x.lineTo(210,160);x.lineTo(210,360);x.lineTo(120,410);x.fill();
  x.beginPath();x.moveTo(680,120);x.lineTo(590,160);x.lineTo(590,360);x.lineTo(680,410);x.fill();
  x.fillStyle='rgba(200,220,200,.05)';x.beginPath();x.moveTo(360,330);x.lineTo(440,330);x.lineTo(520,450);x.lineTo(280,450);x.fill();spk(x,280,.07);},
 x=>{x.fillStyle='#04070a';x.fillRect(0,0,70,450);x.fillRect(730,0,70,450);x.fillRect(0,0,800,42);
  x.fillStyle='rgba(0,0,0,.5)';x.fillRect(70,0,30,450);x.fillRect(700,0,30,450);
  x.fillStyle='#0a0d0a';x.fillRect(30,60,14,300);}],
[ // 2 АРХИВ ЛЕНТ
 x=>{x.fillStyle='#0c110e';x.fillRect(0,0,800,450);shelf(x,180,90,440,220,4,10,1);x.fillStyle='rgba(0,0,0,.45)';x.fillRect(180,90,440,220);
  stain(x,400,60,90,'rgba(70,55,30,.25)');},
 x=>{shelf(x,60,60,240,330,5,5,2);shelf(x,500,60,240,330,5,5,3);
  x.fillStyle='#d8d2b8';x.font='13px Courier New';x.textAlign='left';x.fillText('ЭФИР 1987',80,110);x.fillText('НОЧНОЙ КАНАЛ',520,170);
  x.fillStyle='rgba(200,60,50,.5)';x.fillRect(80,120,60,4);
  x.fillStyle='#1a201a';x.fillRect(340,300,120,90);x.fillStyle='rgba(220,220,200,.15)';x.fillRect(348,308,104,20);},
 x=>{x.fillStyle='#141a15';x.fillRect(0,390,800,60);shelf(x,-40,120,140,330,5,3,4);
  x.fillStyle='rgba(0,0,0,.55)';x.fillRect(0,120,100,330);
  x.fillStyle='#2a2620';x.fillRect(600,360,80,50);x.fillStyle='rgba(220,220,200,.2)';x.fillRect(608,368,64,8);},
 x=>{x.fillStyle=lg(x,400,0,400,240,[[0,'rgba(220,240,200,.16)'],[1,'rgba(220,240,200,0)']]);x.beginPath();x.moveTo(370,0);x.lineTo(430,0);x.lineTo(520,240);x.lineTo(280,240);x.fill();
  x.strokeStyle='#0a0d0a';x.lineWidth=3;x.beginPath();x.moveTo(400,0);x.lineTo(400,40);x.stroke();x.fillStyle='#1a201a';x.beginPath();x.arc(400,52,16,0,7);x.fill();
  x.fillStyle='rgba(230,250,210,.5)';x.beginPath();x.arc(400,58,7,0,7);x.fill();}],
[ // 3 ВЕСТИБЮЛЬ
 x=>{x.fillStyle=lg(x,0,0,0,450,[[0,'#18202a'],[1,'#0d1216']]);x.fillRect(0,0,800,450);
  x.fillStyle='#101820';x.fillRect(310,140,180,220);x.strokeStyle='#2a3a44';x.strokeRect(310,140,90,220);x.strokeRect(400,140,90,220);
  x.fillStyle='#c8d6c9';x.font='bold 26px Courier New';x.textAlign='center';x.fillText('ВОЛНА-9',400,100);
  x.strokeStyle='#7a8a80';x.beginPath();x.arc(620,130,26,0,7);x.stroke();x.beginPath();x.moveTo(620,130);x.lineTo(620,112);x.moveTo(620,130);x.lineTo(632,136);x.stroke();
  stain(x,200,300,70,'rgba(50,40,25,.2)');},
 x=>{x.fillStyle='#26302a';x.fillRect(520,280,240,90);x.fillStyle='#1a221c';x.fillRect(520,280,240,12);
  x.fillStyle='#c8c0a8';x.font='12px Courier New';x.fillText('ПРОПУСКНОЙ СТОЛ',640,330);
  x.fillStyle='#1c241e';x.fillRect(120,300,60,70);x.strokeStyle='#2a4a34';x.lineWidth=4;
  for(let i=0;i<6;i++){x.beginPath();x.moveTo(150,300);x.quadraticCurveTo(150+(i-2.5)*26,240,150+(i-2.5)*40,210+Math.abs(i-2.5)*14);x.stroke();}
  x.fillStyle='#141a16';x.fillRect(60,360,180,16);x.fillRect(70,376,10,40);x.fillRect(220,376,10,40);
  x.fillStyle='rgba(220,220,200,.1)';x.fillRect(540,250,60,30);},
 x=>{x.fillStyle=lg(x,0,370,0,450,[[0,'#1e2620'],[1,'#0d110e']]);x.fillRect(0,370,800,80);
  x.strokeStyle='rgba(0,0,0,.45)';for(let i=0;i<10;i++){x.beginPath();x.moveTo(i*90-40,450);x.lineTo(310+i*20,370);x.stroke();}spk(x,260,.07);},
 x=>{x.fillStyle='#05080a';x.fillRect(0,0,90,450);x.fillStyle='rgba(0,0,0,.5)';x.fillRect(90,0,40,450);
  x.strokeStyle='#3a3226';x.lineWidth=5;x.beginPath();x.moveTo(130,330);x.quadraticCurveTo(400,380,670,330);x.stroke();
  x.fillStyle='#3a3226';x.fillRect(126,300,8,60);x.fillRect(666,300,8,60);}],
[ // 4 ЛЕСТНИЦА
 x=>{x.fillStyle='#0e1310';x.fillRect(0,0,800,450);x.fillStyle='#161e18';x.fillRect(300,80,200,160);
  x.fillStyle='rgba(80,220,120,.7)';x.font='bold 20px Courier New';x.textAlign='center';x.fillText('ВЫХОД',400,120);
  x.fillStyle='rgba(80,220,120,.12)';x.beginPath();x.arc(400,114,50,0,7);x.fill();
  stain(x,600,200,80,'rgba(40,35,20,.25)');},
 x=>{x.fillStyle='#1c241e';for(let i=0;i<7;i++){x.fillRect(120+i*26,330-i*26,220-i*26,14);x.fillStyle='rgba(255,255,255,.04)';x.fillRect(120+i*26,330-i*26,220-i*26,3);x.fillStyle='#1c241e';}
  for(let i=0;i<6;i++){x.fillRect(460+i*24,180+i*24,220-i*24,14);}
  x.strokeStyle='#2e3a32';x.lineWidth=5;x.beginPath();x.moveTo(130,300);x.lineTo(320,140);x.stroke();x.beginPath();x.moveTo(470,160);x.lineTo(640,320);x.stroke();
  for(let i=0;i<5;i++){x.beginPath();x.moveTo(150+i*36,290-i*32);x.lineTo(150+i*36,320-i*32);x.stroke();}},
 x=>{x.fillStyle='#141a15';for(let i=0;i<4;i++){x.fillRect(60-i*10,394+i*16,360+i*20,16);}
  x.fillStyle=lg(x,0,380,0,450,[[0,'rgba(20,26,21,0)'],[1,'#0b0f0c']]);x.fillRect(0,380,800,70);spk(x,240,.07);},
 x=>{x.fillStyle='#05080a';x.fillRect(700,0,100,450);x.strokeStyle='#05080a';x.lineWidth=14;x.beginPath();x.moveTo(700,120);x.lineTo(800,200);x.stroke();
  x.fillStyle='rgba(0,0,0,.55)';x.fillRect(0,0,60,450);}],
[ // 5 СКЛАД ДЕКОРАЦИЙ
 x=>{x.fillStyle='#0b0e14';x.fillRect(0,0,800,450);x.fillStyle='#101622';x.fillRect(140,40,520,300);
  x.fillStyle='#c8c4b0';x.beginPath();x.arc(430,150,70,0,7);x.fill();x.fillStyle='#0b0e14';x.beginPath();x.arc(460,135,62,0,7);x.fill();
  x.fillStyle='rgba(220,220,200,.5)';for(let i=0;i<24;i++)x.fillRect(160+Math.random()*480,60+Math.random()*240,2,2);
  stain(x,300,320,90,'rgba(30,25,15,.3)');},
 x=>{mannequin(x,240,330,1.2,false);mannequin(x,380,335,1.35,true);mannequin(x,560,330,1.15,false);
  x.fillStyle='rgba(0,0,0,.35)';x.fillRect(180,360,460,10);
  x.fillStyle='#1a2028';x.fillRect(620,250,70,110);x.fillStyle='rgba(220,220,200,.1)';x.fillRect(628,258,54,20);},
 x=>{x.fillStyle='#242c24';x.fillRect(60,330,130,90);x.fillRect(90,270,100,60);x.strokeStyle='#161c16';x.strokeRect(60,330,130,90);x.strokeRect(90,270,100,60);
  x.fillStyle='#3a4238';x.fillRect(620,300,40,110);x.fillRect(680,320,36,90);
  x.strokeStyle='#2a322a';x.lineWidth=6;x.beginPath();x.moveTo(720,420);x.lineTo(760,180);x.stroke();x.beginPath();x.moveTo(750,420);x.lineTo(790,180);x.stroke();
  for(let i=0;i<5;i++){x.beginPath();x.moveTo(726+i*7,396-i*46);x.lineTo(756+i*7,396-i*46);x.stroke();}},
 x=>{x.fillStyle='#b0a898';x.beginPath();x.moveTo(800,240);x.quadraticCurveTo(700,250,660,300);x.lineTo(676,318);x.quadraticCurveTo(720,272,800,272);x.fill();
  x.fillStyle='#b0a898';x.beginPath();x.arc(662,308,13,0,7);x.fill();
  x.fillStyle='rgba(0,0,0,.6)';x.fillRect(0,0,50,450);spk(x,320,.09);}],
[ // 6 ВЕНТШАХТА
 x=>{x.fillStyle='#0a0d0b';x.fillRect(0,0,800,450);
  for(let i=6;i>=0;i--){const k=i/6,w=760-k*560,h=420-k*310;x.strokeStyle='rgba('+(70-k*40)+','+(84-k*48)+','+(74-k*42)+',1)';x.lineWidth=14-k*9;
   x.strokeRect(400-w/2,225-h/2,w,h);}
  x.fillStyle='#020302';x.fillRect(330,175,140,100);
  x.fillStyle='rgba(120,90,50,.15)';x.fillRect(330,175,140,8);},
 x=>{x.strokeStyle='#2c342c';x.lineWidth=8;x.beginPath();x.moveTo(60,60);x.lineTo(340,185);x.stroke();x.beginPath();x.moveTo(740,60);x.lineTo(460,185);x.stroke();
  x.strokeStyle='#222a22';x.lineWidth=4;x.beginPath();x.moveTo(60,400);x.lineTo(340,265);x.stroke();x.beginPath();x.moveTo(740,400);x.lineTo(460,265);x.stroke();
  for(let i=0;i<5;i++){x.fillStyle='#3a423a';x.beginPath();x.arc(120+i*55,95+i*24,3,0,7);x.fill();x.beginPath();x.arc(680-i*55,95+i*24,3,0,7);x.fill();}},
 x=>{x.fillStyle='#0d110e';for(let i=0;i<7;i++)x.fillRect(0,i*68,800,16);
  x.fillStyle='rgba(0,0,0,.6)';x.fillRect(0,0,800,20);x.fillRect(0,430,800,20);spk(x,220,.08);}],
[ // 7 У АППАРАТНОЙ
 x=>{x.fillStyle='#0d1216';x.fillRect(0,0,800,450);x.fillStyle='#1a2228';x.fillRect(0,60,800,300);
  x.fillStyle='#10161a';x.fillRect(0,40,800,26);for(let i=0;i<12;i++){x.fillStyle='#232c32';x.fillRect(20+i*66,46,40,14);}
  x.fillStyle='#2a343a';x.fillRect(120,140,90,120);x.strokeStyle='#141c20';x.strokeRect(120,140,90,120);x.fillStyle='rgba(220,180,80,.4)';x.fillRect(135,155,60,8);
  stain(x,700,340,70,'rgba(40,35,20,.25)');},
 x=>{x.fillStyle='#26302c';x.fillRect(520,110,180,290);x.strokeStyle='#141c18';x.lineWidth=4;x.strokeRect(520,110,180,290);
  x.fillStyle='#0a0e0c';x.fillRect(560,150,100,70);x.fillStyle='#c8d6c9';x.font='bold 15px Courier New';x.textAlign='center';x.fillText('АППАРАТНАЯ-2',610,260);
  x.fillStyle='#3a4a40';x.beginPath();x.arc(688,270,7,0,7);x.fill();
  x.fillStyle='#b8ac8a';x.fillRect(300,150,70,95);x.fillStyle='#3a3226';x.font='11px Courier New';x.fillText('НЕ ГАСИТЬ',335,190);x.fillText('ЭФИР',335,206);
  x.fillStyle='rgba(120,220,140,.12)';x.fillRect(560,150,100,70);},
 x=>{x.fillStyle=lg(x,0,360,0,450,[[0,'#1c241e'],[1,'#0d110e']]);x.fillRect(0,360,800,90);
  x.fillStyle='#2a3a44';x.fillRect(150,330,60,60);x.fillStyle='#1a242c';x.fillRect(150,330,60,10);
  x.strokeStyle='#3a3226';x.lineWidth=5;x.beginPath();x.moveTo(185,330);x.lineTo(215,240);x.stroke();
  x.fillStyle='#c8b840';x.beginPath();x.moveTo(420,392);x.lineTo(450,330);x.lineTo(480,392);x.fill();x.fillStyle='#1a1a10';x.font='10px Courier New';x.fillText('МОКРО',450,378);
  x.fillStyle='rgba(200,220,200,.05)';x.beginPath();x.moveTo(520,400);x.lineTo(700,400);x.lineTo(720,450);x.lineTo(500,450);x.fill();spk(x,260,.07);},
 x=>{x.fillStyle='#04070a';x.fillRect(0,0,60,450);x.fillRect(760,0,40,450);x.fillRect(0,0,800,34);
  x.fillStyle='rgba(0,0,0,.5)';x.fillRect(60,0,24,450);}]];
K.drawAnn=function(x,cx,cy,s,t,lean,phase,glow){x.save();x.translate(cx,cy);x.scale(s*(1+lean*.18),s*(1+lean*.18));x.rotate(Math.sin(t*.8)*.02+lean*.07);
 const sw=Math.sin(phase||t*3)*.5;
 x.fillStyle='#14181f';
 x.save();x.translate(-9,-72);x.rotate(sw*.3);x.fillRect(-6,0,12,72);x.restore();
 x.save();x.translate(9,-72);x.rotate(-sw*.3);x.fillRect(-6,0,12,72);x.restore();
 x.fillStyle='#0a0d10';x.fillRect(-17,-6,16,6);x.fillRect(1,-6,16,6);
 x.fillStyle='#1c2230';x.beginPath();x.moveTo(-25,-152);x.lineTo(25,-152);x.lineTo(19,-70);x.lineTo(-19,-70);x.fill();
 x.fillStyle='#14181f';x.fillRect(-20,-92,40,6);
 x.fillStyle='#b0aca0';x.beginPath();x.moveTo(-8,-150);x.lineTo(8,-150);x.lineTo(0,-118);x.fill();
 x.fillStyle='#7a1f1f';x.fillRect(-3,-146,6,34);
 x.fillStyle='#1c2230';x.save();x.translate(-28,-148);x.rotate(-sw*.25);x.fillRect(-5,0,9,66);x.fillStyle='#cfc8b8';x.fillRect(-5,62,9,10);x.restore();
 x.fillStyle='#1c2230';x.save();x.translate(28,-148);x.rotate(sw*.25);x.fillRect(-4,0,9,66);x.fillStyle='#cfc8b8';x.fillRect(-4,62,9,10);x.restore();
 x.save();x.rotate(lean*.12+Math.sin(t*1.3)*.03);x.shadowColor='#9fe8c0';x.shadowBlur=glow?22:0;
 x.fillStyle='#6a7076';x.fillRect(-23,-198,46,40);x.shadowBlur=0;
 x.fillStyle='#4a5056';x.fillRect(-25,-200,50,4);x.fillRect(-25,-162,50,4);
 x.fillStyle='#0a0f0a';x.fillRect(-18,-193,36,28);
 const cols=['#9a9a9a','#9a9a30','#309a9a','#309a30','#9a309a','#9a3030','#30309a'];
 cols.forEach((c,i)=>{x.fillStyle=c;x.fillRect(-18+i*36/7,-193,36/7+1,8);});
 x.strokeStyle='#8fa88f';x.beginPath();x.arc(0,-176,9,0,7);x.stroke();
 x.strokeStyle='#4a5056';x.lineWidth=2;x.beginPath();x.moveTo(-8,-200);x.lineTo(-16,-218);x.moveTo(8,-200);x.lineTo(16,-218);x.stroke();x.restore();
 x.restore();};
K.build=function(ch){return K.layers[ch]||(K.layers[ch]=K.paint[ch].map(mk));};
})();
