/* ───────── vẽ màn hình ───────── */
let camX=0,camY=0,NARROW=false;
function resize(){
  const w=app.clientWidth||innerWidth,h=app.clientHeight||innerHeight;
  NARROW=w<=520;
  /* máy tính: nguyên số lần; điện thoại: phóng to hơn một chút để nhân vật đủ lớn */
  if(COARSE)PS=w>=h?clamp(w/350,2,3.2):clamp(w/180,2,3.2);
  else PS=Math.max(2,Math.round(Math.max(w,h)/420));
  VW=Math.ceil(w/PS);VH=Math.ceil(h/PS);
  cv.width=VW;cv.height=VH;cv.style.width=VW*PS+'px';cv.style.height=VH*PS+'px';
  ctx.imageSmoothingEnabled=false;
}
addEventListener('resize',resize);

const GROUND={base:'#163f57',dark:'#11344a',light:'#1d4f6c',spark:'#4aa3b0',sand:'#7a947f'};
function drawGround(){
  ctx.fillStyle=GROUND.base;ctx.fillRect(0,0,VW,VH);
  const T=16,x0=Math.floor(camX/T),y0=Math.floor(camY/T),x1=Math.floor((camX+VW)/T),y1=Math.floor((camY+VH)/T);
  for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){
    const v=hash2(tx,ty,1),sx=tx*T-camX,sy=ty*T-camY;
    if(v<0.28){ctx.fillStyle=GROUND.dark;ctx.fillRect(sx,sy,T,T);}
    else if(v>0.72&&v<0.9){ctx.fillStyle=GROUND.light;ctx.fillRect(sx,sy,T,T);}
    const u=hash2(tx,ty,2);
    if(u>0.86){const ox=((hash2(tx,ty,3)*12)|0)+2,oy=((hash2(tx,ty,4)*12)|0)+2;ctx.fillStyle=GROUND.spark;ctx.fillRect(sx+ox,sy+oy,3,1);ctx.fillRect(sx+ox+1,sy+oy+1,1,1);}
    else if(u<0.07){const ox=((hash2(tx,ty,5)*12)|0)+2,oy=((hash2(tx,ty,6)*12)|0)+2;ctx.fillStyle=GROUND.sand;ctx.fillRect(sx+ox,sy+oy,1,1);ctx.fillRect(sx+ox+3,sy+oy+2,1,1);}
  }
}
const DECOR=['rock','coral','palm','rock','coral'];
function drawDecor(){
  const CH=160,i0=Math.floor((camX-40)/CH),j0=Math.floor((camY-40)/CH),i1=Math.floor((camX+VW+40)/CH),j1=Math.floor((camY+VH+60)/CH);
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
    const n=Math.floor(hash2(i,j,11)*3.4);
    for(let k=0;k<n;k++){
      const x=i*CH+hash2(i,j,20+k)*CH,y=j*CH+hash2(i,j,40+k)*CH;
      if(Math.hypot(x,y)<30)continue;
      const s=SPR[DECOR[Math.floor(hash2(i,j,60+k)*DECOR.length)]];
      ctx.drawImage(s.c,Math.round(x-s.w/2-camX),Math.round(y-s.h-camY));
    }
  }
}
function drawSpr(s,x,y,face,flash,scale){
  const sc=scale||1,w=s.w*sc,h=s.h*sc,dx=Math.round(x-w/2-camX),dy=Math.round(y-h/2-camY);
  if(dx>VW||dy>VH||dx+w<0||dy+h<0)return;
  const img=flash?(face<0?s.wf:s.wc):(face<0?s.f:s.c);
  if(sc===1)ctx.drawImage(img,dx,dy);else ctx.drawImage(img,dx,dy,w,h);
}
function shadow(x,y,w){
  const sx=Math.round(x-camX),sy=Math.round(y-camY);
  ctx.fillStyle='rgba(0,0,0,.3)';ctx.fillRect(Math.round(sx-w/2),sy,w,1);ctx.fillRect(Math.round(sx-w/2)+1,sy+1,w-2,1);
}
function drawWhirl(wp){
  const sx=wp.x-camX,sy=wp.y-camY;
  if(sx<-60||sy<-60||sx>VW+60||sy>VH+60)return;
  ctx.fillStyle='rgba(6,26,50,.8)';ctx.beginPath();ctx.arc(sx,sy,wp.r,0,TAU);ctx.fill();
  const t=G.t*1.6;
  for(let a=0;a<3;a++)for(let s=0;s<22;s++){
    const ang=t+a*TAU/3+s*0.24,rr=2+s*(wp.r-3)/22;
    ctx.fillStyle=s>16?'#e8fbff':(s>8?'#62e3ea':'#2b9aa9');
    ctx.fillRect(Math.round(sx+Math.cos(ang)*rr),Math.round(sy+Math.sin(ang)*rr),2,2);
  }
  pixCircle(ctx,sx,sy,wp.r,'#62e3ea');
}
function drawBolt(f){
  const sx=Math.round(f.x-camX),sy=Math.round(f.y-camY),a=1-f.t/f.dur;
  ctx.globalAlpha=Math.max(0,a);
  ctx.fillStyle='#fff6b0';ctx.beginPath();ctx.arc(sx,sy,f.rad*(0.5+0.5*(f.t/f.dur)),0,TAU);ctx.fill();
  pixCircle(ctx,sx,sy,f.rad,'#ffd84d');
  if(f.t<0.18){
    let x=sx,y=sy-110,i=0;ctx.fillStyle='#fffbe0';
    while(y<sy){const nx=sx+Math.round((hash2(f.seed|0,i,9)-0.5)*8);ctx.fillRect(Math.min(x,nx),y,Math.abs(nx-x)+2,4);x=nx;y+=4;i++;}
  }
  ctx.globalAlpha=1;
}
function drawFireball(o){
  const x=Math.round(o.x-camX),y=Math.round(o.y-camY);
  ctx.fillStyle='#d84a1c';ctx.fillRect(x-3,y-2,6,4);ctx.fillRect(x-2,y-3,4,6);
  ctx.fillStyle='#f58a2b';ctx.fillRect(x-2,y-2,4,4);
  ctx.fillStyle='#ffd84d';ctx.fillRect(x-1,y-1,2,2);
  if(((G.t*20)|0)%2)ctx.fillRect(x,y-4,1,1);else ctx.fillRect(x+1,y+3,1,1);
}
function drawShard(pr){
  const m=Math.hypot(pr.vx,pr.vy)||1,ux=pr.vx/m,uy=pr.vy/m,x=pr.x-camX,y=pr.y-camY;
  ctx.fillStyle='#2b9aa9';ctx.fillRect(Math.round(x-ux*6)-1,Math.round(y-uy*6)-1,2,2);
  ctx.fillStyle='#62e3ea';ctx.fillRect(Math.round(x-ux*3)-1,Math.round(y-uy*3)-1,3,3);
  ctx.fillStyle='#e8fbff';ctx.fillRect(Math.round(x)-1,Math.round(y)-1,3,3);
}
function pxLine(x0,y0,x1,y1,w,col){
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(x1-x0),Math.abs(y1-y0)))),h=w>>1;
  ctx.fillStyle=col;
  for(let i=0;i<=n;i++)ctx.fillRect(Math.round(x0+(x1-x0)*i/n)-h,Math.round(y0+(y1-y0)*i/n)-h,w,w);
}
/* đạn: 0 mũi băng · 1 lưỡi dao xoay · 2 gai · 3 lông lửa */
function drawProj(pr){
  const k=pr.k|0;
  if(k===0){drawShard(pr);return;}
  const x=pr.x-camX,y=pr.y-camY;
  if(x<-12||y<-12||x>VW+12||y>VH+12)return;
  if(k===1){
    const a0=G.t*16;
    for(let i=0;i<4;i++){
      const a=a0+i*Math.PI/2,c=Math.cos(a),s=Math.sin(a);
      ctx.fillStyle='#8fa3b8';ctx.fillRect(Math.round(x+c*5),Math.round(y+s*5),1,1);
      ctx.fillStyle='#e8eef5';ctx.fillRect(Math.round(x+c*3),Math.round(y+s*3),2,2);
    }
    ctx.fillStyle='#ffffff';ctx.fillRect(Math.round(x)-1,Math.round(y)-1,2,2);
  }else if(k===2){
    const m=Math.hypot(pr.vx,pr.vy)||1,ux=pr.vx/m,uy=pr.vy/m;
    ctx.fillStyle='#8b5a33';ctx.fillRect(Math.round(x-ux*4),Math.round(y-uy*4),1,1);
    ctx.fillStyle='#c9b79a';ctx.fillRect(Math.round(x-ux*2)-1,Math.round(y-uy*2)-1,2,2);
    ctx.fillStyle='#ffffff';ctx.fillRect(Math.round(x+ux*1.5)-1,Math.round(y+uy*1.5)-1,2,2);
  }else{
    const m=Math.hypot(pr.vx,pr.vy)||1,ux=pr.vx/m,uy=pr.vy/m;
    ctx.fillStyle='#d84a1c';ctx.fillRect(Math.round(x-ux*6),Math.round(y-uy*6),1,1);
    ctx.fillStyle='#ff8a3d';ctx.fillRect(Math.round(x-ux*4)-1,Math.round(y-uy*4)-1,2,2);
    ctx.fillStyle='#ffd84d';ctx.fillRect(Math.round(x-ux*2)-1,Math.round(y-uy*2)-1,2,2);
    ctx.fillStyle='#fff6b0';ctx.fillRect(Math.round(x)-1,Math.round(y)-1,2,2);
  }
}
function drawEnemy(e){
  shadow(e.x,e.y+e.spr.h*e.scale/2-1,e.boss?22:Math.max(6,e.spr.w-2));
  drawSpr(e.spr,e.x,e.y+(e.boss?0:Math.sin(G.t*8+e.id)*0.8),e.face,e.flash>0,e.scale);
  if(!e.boss&&e.hp<e.maxHp){
    const bx=Math.round(e.x-camX-5),by=Math.round(e.y-camY-e.spr.h/2-3);
    ctx.fillStyle='#000';ctx.fillRect(bx-1,by-1,12,3);
    ctx.fillStyle='#3a0f14';ctx.fillRect(bx,by,10,1);
    ctx.fillStyle='#ff5a4a';ctx.fillRect(bx,by,Math.max(1,Math.round(10*e.hp/e.maxHp)),1);
  }
}
function drawLava(px,py,lvl){
  const s=WDEF.lava.lv[lvl-1],sx=px-camX,sy=py-camY;
  ctx.globalAlpha=0.2;ctx.fillStyle='#ff6a2b';ctx.beginPath();ctx.arc(sx,sy,s.rad,0,TAU);ctx.fill();ctx.globalAlpha=1;
  pixCircle(ctx,sx,sy,s.rad,'#ff8a3d');
  for(let i=0;i<5;i++){const a=G.t*1.2+i*1.26,rr=s.rad*(0.3+0.6*((G.t*0.7+i*0.37)%1));ctx.fillStyle='#ffd84d';ctx.fillRect(Math.round(sx+Math.cos(a)*rr),Math.round(sy+Math.sin(a)*rr),1,1);}
}
/* ───── hiệu ứng của các trái mới ───── */
function drawZone(f){
  const sx=f.x-camX,sy=f.y-camY,R=f.st?f.prad:f.rad;
  if(sx<-R-8||sy<-R-8||sx>VW+R+8||sy>VH+R+8)return;
  const fade=Math.max(0,Math.min(1,f.t/0.15,(f.dur-f.t)/0.5));
  if(f.st===0){
    ctx.globalAlpha=0.3*fade;ctx.fillStyle='#4fd04a';ctx.beginPath();ctx.arc(sx,sy,f.rad,0,TAU);ctx.fill();
    ctx.globalAlpha=0.9*fade;pixCircle(ctx,sx,sy,f.rad,'#7be05a');
    ctx.globalAlpha=fade;
    for(let i=0;i<6;i++){
      const a=i*2.1+f.x*0.37,rr=f.rad*(0.25+0.6*hash2(i,f.x|0,7)),ph=(G.t*0.8+i*0.19)%1,z=1+(i&1);
      ctx.fillStyle=ph<0.5?'#d6ff9c':'#9be86b';
      ctx.fillRect(Math.round(sx+Math.cos(a)*rr),Math.round(sy+Math.sin(a)*rr*0.8-ph*7),z,z);
    }
  }else{
    ctx.globalAlpha=0.09*fade;ctx.fillStyle='#6a3bb5';ctx.beginPath();ctx.arc(sx,sy,f.prad,0,TAU);ctx.fill();
    ctx.globalAlpha=0.22*fade;pixCircle(ctx,sx,sy,f.prad,'#8a5be0');
    ctx.globalAlpha=fade;ctx.fillStyle='#0a0414';ctx.beginPath();ctx.arc(sx,sy,f.rad,0,TAU);ctx.fill();
    pixCircle(ctx,sx,sy,f.rad,'#b77cff');pixCircle(ctx,sx,sy,f.rad*0.6,'#5a2bb0');
    for(let i=0;i<14;i++){
      const ph=(G.t*0.9+i*0.071)%1,a=i*2.4+ph*4,rr=f.prad*(1-ph);
      ctx.fillStyle=ph>0.7?'#e7d4ff':'#9a6bf0';
      ctx.fillRect(Math.round(sx+Math.cos(a)*rr),Math.round(sy+Math.sin(a)*rr),1,1);
    }
  }
  ctx.globalAlpha=1;
}
function drawMine(f){
  const sx=Math.round(f.x-camX),sy=Math.round(f.y-camY);
  if(sx<-8||sy<-10||sx>VW+8||sy>VH+8)return;
  const left=f.dur-f.t,blink=left<0.45?((f.t*14)|0)%2:((f.t*4)|0)%2;
  ctx.fillStyle='rgba(0,0,0,.3)';ctx.fillRect(sx-3,sy+3,7,1);
  ctx.fillStyle=blink?'#d84a1c':'#343c48';ctx.fillRect(sx-3,sy-2,7,5);ctx.fillRect(sx-2,sy-3,5,7);
  ctx.fillStyle=blink?'#ff8a3d':'#56606e';ctx.fillRect(sx-2,sy-2,2,2);
  ctx.fillStyle='#8b5a33';ctx.fillRect(sx,sy-5,1,2);
  const fl=((f.t*20)|0)%2;ctx.fillStyle=fl?'#ffd84d':'#ff8a3d';ctx.fillRect(sx+fl,sy-6,1,1);
}
function drawBoom(f){
  const sx=f.x-camX,sy=f.y-camY,k=f.t/f.dur,a=Math.max(0,1-k),r=f.rad*(0.35+0.65*Math.min(1,k*2.2));
  if(sx<-r-4||sy<-r-4||sx>VW+r+4||sy>VH+r+4)return;
  ctx.globalAlpha=a*0.45;ctx.fillStyle=f.st?'#4a1f8a':'#ffb02e';ctx.beginPath();ctx.arc(sx,sy,r,0,TAU);ctx.fill();
  ctx.globalAlpha=a;pixCircle(ctx,sx,sy,r,f.st?'#d2b0ff':'#fff6b0');
  if(r>6)pixCircle(ctx,sx,sy,r*0.62,f.st?'#8a5be0':'#ff7a2b');
  ctx.globalAlpha=1;
}
function drawLine(f){
  const k=f.t/f.dur,ux=Math.cos(f.ang),uy=Math.sin(f.ang),sx=Math.round(f.x-camX),sy=Math.round(f.y-camY);
  if(f.st===0){
    const a=Math.max(0,1-k),w=Math.max(1,Math.round(f.wid*(1-k*0.6)));
    ctx.globalAlpha=a*0.55;pxLine(sx,sy,sx+ux*f.len,sy+uy*f.len,w+2,'#ffd84d');
    ctx.globalAlpha=a;pxLine(sx,sy,sx+ux*f.len,sy+uy*f.len,w,'#fffbe0');
    ctx.globalAlpha=1;
  }else{
    const ext=k<0.45?k/0.45:1-(k-0.45)/0.55,L=f.len*ext,ex=Math.round(sx+ux*L),ey=Math.round(sy+uy*L);
    pxLine(sx,sy,ex,ey,3,'#a8437d');pxLine(sx,sy,ex,ey,1,'#f7a6cf');
    ctx.fillStyle='#a8437d';ctx.fillRect(ex-4,ey-4,8,8);
    ctx.fillStyle='#ee6fb0';ctx.fillRect(ex-3,ey-3,6,6);
    ctx.fillStyle='#ffd0e6';ctx.fillRect(ex-2,ey-2,2,2);
  }
}
function drawCone(f){
  const k=f.t/f.dur,a=Math.max(0,1-k),sx=f.x-camX,sy=f.y-camY,big=f.st===1,n=big?34:9;
  ctx.globalAlpha=a;
  for(let i=0;i<n;i++){
    const u=(hash2(f.seed,i,3)*0.85+0.15)*(0.55+0.45*Math.min(1,k*3)),v=(hash2(f.seed,i,4)-0.5)*2*f.arc*u*0.9;
    const an=f.ang+v,r=f.len*u,sz=big&&u<0.45?3:2;
    ctx.fillStyle=u<0.3?'#fff6b0':u<0.6?'#ffd84d':u<0.85?'#ff8a3d':'#d84a1c';
    ctx.fillRect(Math.round(sx+Math.cos(an)*r)-1,Math.round(sy+Math.sin(an)*r)-1,sz,sz);
  }
  ctx.globalAlpha=1;
}
function drawClaw(f){
  const k=f.t/f.dur,a=Math.max(0,1-k),sx=f.x-camX,sy=f.y-camY,prog=Math.min(1,k*2.2);
  ctx.globalAlpha=a;
  for(let j=-1;j<=1;j++){
    const r=f.len*(0.62+0.14*j+0.1*f.st),sz=j===0?2:1;
    ctx.fillStyle=j===0?'#ffffff':'#ffe08a';
    for(let q=0;q<=14;q++){
      const u=q/14;if(u>prog)break;
      const an=f.ang+f.dir*(-0.95+1.9*u)+j*0.07*f.dir;
      ctx.fillRect(Math.round(sx+Math.cos(an)*r),Math.round(sy+Math.sin(an)*r),sz,sz);
    }
  }
  ctx.globalAlpha=1;
}
function drawGrave(a){
  const sx=Math.round(a.x-camX),sy=Math.round(a.y-camY);
  pixCircle(ctx,sx,sy,26,'rgba(99,227,234,.35)');
  shadow(a.x,a.y+SPR.grave.h/2-1,10);
  drawSpr(SPR.grave,a.x,a.y,1,false,1);
  ctx.fillStyle=PCOL[(a.ci|0)%4];ctx.fillRect(sx-1,sy-7,3,2);
  const n=Math.round((a.rv||0)/100*48);
  if(n>0){ctx.fillStyle='#62e3ea';for(let i=0;i<n;i++){const an=-Math.PI/2+i*TAU/48;ctx.fillRect(Math.round(sx+Math.cos(an)*26),Math.round(sy+Math.sin(an)*26),2,2);}}
}
const ACT=[];
function drawFormAura(a,fi,blink){
  const col=FORM_COL[fi-1],sx=Math.round(a.x-camX),sy=Math.round(a.y-camY);
  ctx.globalAlpha=(blink?0.15:0.26)+0.07*Math.sin(G.t*10);ctx.fillStyle=col;
  ctx.beginPath();ctx.ellipse(sx,sy+5,14,5,0,0,TAU);ctx.fill();
  ctx.globalAlpha=blink?0.45:1;
  for(let i=0;i<5;i++){
    const ph=(G.t*1.3+i*0.2+(a.ci|0)*0.1)%1;
    ctx.fillStyle=col;ctx.fillRect(sx+Math.round(Math.sin(i*2.4+G.t*2)*11),sy+6-Math.round(ph*20),1,2);
  }
}
function drawActor(a){
  if(a.dead){drawGrave(a);return;}
  const blink=a.inv>0&&((a.inv*16)|0)%2===0;
  const fi=a.fi|0,spr=fi?FORM_SPR[fi-1]:(a.spr||SPR.player);
  if(fi)drawFormAura(a,fi,blink);
  if(blink)ctx.globalAlpha=0.45;
  const yo=fi?-(spr.h-13)/2:0;   // dạng biến hình cao hơn: giữ nguyên vị trí bàn chân
  shadow(a.x,a.y+6,fi?Math.min(24,spr.w-4):9);
  drawSpr(spr,a.x,a.y+yo+Math.round(Math.sin(a.anim||0)),a.face,a.flash>0,1);
  ctx.globalAlpha=1;
  if(a.other){
    const sx=Math.round(a.x-camX),sy=Math.round(a.y-camY);
    ctx.fillStyle=PCOL[(a.ci|0)%4];ctx.fillRect(sx-4,sy+8,9,1);
    if(a.hp<100){
      const bx=sx-7,by=Math.round(a.y+6.5-spr.h-camY)-4;
      ctx.fillStyle='#000';ctx.fillRect(bx-1,by-1,16,4);
      ctx.fillStyle='#3a0f14';ctx.fillRect(bx,by,14,2);
      ctx.fillStyle=PCOL[(a.ci|0)%4];ctx.fillRect(bx,by,Math.max(1,Math.round(14*a.hp/100)),2);
    }
  }
}
function render(){
  const p=G.p,st=G.state;
  let cxp,cyp;
  if(p&&st!=='menu'){cxp=G.cam.x;cyp=G.cam.y;}
  else{const tt=performance.now()/1000;cxp=Math.cos(tt*0.05)*500+tt*5;cyp=Math.sin(tt*0.04)*300+tt*3;}
  let shx=0,shy=0;
  if(G.shake>0&&!REDUCED){shx=(Math.random()-0.5)*G.shake;shy=(Math.random()-0.5)*G.shake;}
  camX=Math.round(cxp-VW/2+shx);camY=Math.round(cyp-VH/2+shy);
  drawGround();drawDecor();
  if(!p||st==='menu')return;
  // vùng dung nham dưới chân
  const on=ONL&&ONL.active;
  const lv=G.w.lava;
  if(lv&&!p.dead)drawLava(p.x,p.y,lv.lvl);
  if(on)ONL.drawUnder();
  for(const f of FX){if(f.k==='zone')drawZone(f);else if(f.k==='mine')drawMine(f);}
  if(G.wp)drawWhirl(G.wp);
  // vật phẩm
  for(const k of PK){
    const s=k.type==='gem'?(k.v>=25?SPR.gem3:k.v>=5?SPR.gem2:SPR.gem):k.type==='heart'?SPR.heart:k.type==='coin'?SPR.coin:SPR.chest;
    drawSpr(s,k.x,k.y+(k.fly?0:Math.sin(G.t*4+k.bob)),1,false,1);
    if(k.type==='chest'&&((G.t*6)|0)%3===0){ctx.fillStyle='#fff6b0';ctx.fillRect(Math.round(k.x-camX+rand(-6,6)),Math.round(k.y-camY+rand(-6,2)),1,1);}
  }
  // quái + người chơi theo thứ tự y
  E.sort((a,b)=>a.y-b.y);
  ACT.length=0;ACT.push(p);
  if(on)for(const o of ONL.others)ACT.push(o);
  if(ACT.length>1)ACT.sort((a,b)=>a.y-b.y);
  let ai=0;
  for(let i=0;i<E.length;i++){
    const e=E[i];
    while(ai<ACT.length&&ACT[ai].y<=e.y)drawActor(ACT[ai++]);
    drawEnemy(e);
  }
  while(ai<ACT.length)drawActor(ACT[ai++]);
  // đạn, hiệu ứng
  for(const pr of PR)drawProj(pr);
  for(const f of FX){
    if(f.k==='ring'){
      const r=f.R*Math.min(1,f.t/f.dur);ctx.globalAlpha=Math.max(0,1-f.t/f.dur);
      pixCircle(ctx,f.x-camX,f.y-camY,r,f.c1||'#cfe6ff');pixCircle(ctx,f.x-camX,f.y-camY,r-1,f.c2||'#7fb4ff');ctx.globalAlpha=1;
    }else if(f.k==='bolt')drawBolt(f);
    else if(f.k==='boom')drawBoom(f);
    else if(f.k==='line')drawLine(f);
    else if(f.k==='cone')drawCone(f);
    else if(f.k==='claw')drawClaw(f);
    else if(f.k==='splash'){const r=4+f.t/f.dur*30;ctx.globalAlpha=Math.max(0,1-f.t/f.dur);pixCircle(ctx,f.x-camX,f.y-camY,r,'#62e3ea');pixCircle(ctx,f.x-camX,f.y-camY,r*0.6,'#e8fbff');ctx.globalAlpha=1;}
  }
  if(G.w.fire&&G.w.fire.orbs&&!p.dead)for(const o of G.w.fire.orbs)drawFireball(o);
  if(on)ONL.drawOver();
  for(const b of EB){
    const x=Math.round(b.x-camX),y=Math.round(b.y-camY);
    ctx.fillStyle='#ff5a4a';ctx.fillRect(x-2,y-2,4,4);ctx.fillStyle='#ffd84d';ctx.fillRect(x-1,y-1,2,2);
  }
  for(const q of PT){ctx.globalAlpha=Math.max(0,1-q.t/q.dur);ctx.fillStyle=q.col;ctx.fillRect(Math.round(q.x-camX),Math.round(q.y-camY),2,2);}
  ctx.globalAlpha=1;
  for(const d of DN){ctx.globalAlpha=d.t>d.dur*0.7?Math.max(0,(d.dur-d.t)/(d.dur*0.3)):1;drawNum(ctx,d.s,d.x-camX,d.y-camY,d.col,d.sc);}
  ctx.globalAlpha=1;
}
