/* ───────── mô phỏng: quái, chiêu thức, vật phẩm, sự kiện ───────── */
let VW=400,VH=225,PS=2;   // kích thước vùng nhìn (px game) và hệ số phóng, cập nhật ở resize()
const hpMul=()=>{const t=G.t;return 1+t/TUNE.hpT+Math.pow(t/TUNE.hpQ,TUNE.hpE);};
const xpMul=()=>1+G.t/TUNE.xpT;
function spawnEnemy(type,x,y){
  const d=ED[type],hp=d.hp*(d.boss?1:hpMul());
  const e={id:++G.uid,type,spr:SPR[d.spr],x,y,hp,maxHp:hp,spd:d.spd*rand(0.9,1.1)*(d.boss?1:1+G.t/TUNE.spdT),dmg:d.dmg*(d.boss?1:1+G.t/TUNE.edT),r:d.r,xp:d.xp,
    wob:!!d.wob,boss:!!d.boss,scale:d.scale||1,kx:0,ky:0,flash:0,slowT:0,hf:[0,0,0,0],waveId:0,face:1,dead:false,shoot:2,gi:-1};
  E.push(e);return e;
}
function ringPos(extra){const R=Math.hypot(VW,VH)/2+(extra||26),a=rand(0,TAU);return{x:G.p.x+Math.cos(a)*R,y:G.p.y+Math.sin(a)*R};}
function pickType(){
  const t=G.t,w={crab:1,jelly:1};
  if(t>25)w.skel=Math.min(1.6,(t-25)/40);
  if(t>80)w.ghost=Math.min(1.4,(t-80)/50);
  if(G.waveType&&G.t<G.waveUntil&&w[G.waveType])w[G.waveType]*=5;
  let sum=0;for(const k in w)sum+=w[k];
  let r=Math.random()*sum;for(const k in w){r-=w[k];if(r<=0)return k;}
  return'crab';
}
function desired(){
  const t=G.t;let n=TUNE.n0+TUNE.n1*t+Math.pow(t/60,TUNE.nE)*TUNE.n2;
  if(G.waveType&&t<G.waveUntil)n*=TUNE.wm;
  return Math.min(TUNE.cap,Math.round(n));
}

/* sát thương + hạ gục */
function addDN(x,y,s,col,big){DN.push({x:x+rand(-4,4),y,t:0,dur:big?0.9:0.65,s:String(s),col,sc:big?2:1});if(DN.length>70)DN.shift();}
function burst(x,y,n,col){
  for(let i=0;i<n;i++){const a=rand(0,TAU),s=rand(20,60);PT.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:0,dur:rand(0.25,0.5),col});}
  if(PT.length>260)PT.splice(0,PT.length-260);
}
function dropPickup(type,x,y,v){PK.push({type,x,y,v,fly:false,sp:60,bob:rand(0,TAU)});}
function hurtEnemy(e,base,kx,ky,quiet){
  if(e.dead)return;
  let d=base*dmgMul();const crit=Math.random()<0.1;if(crit)d*=2;
  d=Math.max(1,Math.round(d));e.hp-=d;e.flash=0.08;
  if(kx||ky){const m=Math.hypot(kx,ky)||1,k=Math.min(m,140)/m,bm=e.boss?0.15:1;e.kx+=kx*k*bm;e.ky+=ky*k*bm;}
  if(!quiet||crit||Math.random()<0.3)addDN(e.x,e.y-e.r-4,d,crit?'o':'w',crit);
  if(e.hp<=0)killEnemy(e);
}
function killEnemy(e){
  if(e.dead)return;
  e.dead=true;G.kills++;
  burst(e.x,e.y,e.boss?26:5,e.boss?'#b77cff':'#eaf5f2');
  if(e.boss){
    G.boss=null;dropPickup('chest',e.x,e.y,1);
    for(let i=0;i<10;i++)dropPickup('gem',e.x+rand(-18,18),e.y+rand(-18,18),5);
    if(!REDUCED)G.shake=Math.max(G.shake,8);
    banner('HẢI QUÁI ĐÃ BỊ HẠ','Nhặt rương kho báu!',3000);
    return;
  }
  dropPickup('gem',e.x,e.y,Math.max(1,Math.round((Math.random()<0.06?5:e.xp)*xpMul())));
  if(Math.random()<0.035)dropPickup('heart',e.x+rand(-4,4),e.y+rand(-4,4),1);
  else if(Math.random()<0.08)dropPickup('coin',e.x+rand(-5,5),e.y+rand(-5,5),1);
}
function hurtPlayer(d){
  const p=G.p;
  if(p.inv>0||G.state!=='play')return;
  const n=Math.max(1,Math.round(d*armorMul()*ENG.takeMul(p)));
  p.hp-=n;p.inv=0.55;p.flash=0.18;
  addDN(p.x,p.y-12,'-'+n,'r',false);
  if(!REDUCED)G.shake=Math.max(G.shake,5);
  if(p.hp<=0){p.hp=0;endRun(false);}
}

/* chiêu thức: toàn bộ trái chạy trong fruits.js (dùng chung với máy chủ online) */
const FORM_COL=['#72d36c','#ffd84d','#aab6c6','#ff8a3d'];
/* hiệu ứng thuần hình ảnh; tham số theo thứ tự như trong fruits.js. Bản online cũng gọi hàm này khi nhận sự kiện từ máy chủ */
function spawnFx(c,x,y,p1,p2,p3,p4){
  if(FX.length>160)return;
  switch(c){
    case'b':FX.push({k:'bolt',x,y,t:0,dur:0.35,rad:p1,seed:Math.random()*1000});break;
    case'q':FX.push({k:'ring',x,y,t:0,dur:0.45,R:p1,c1:p2===1?'#ffe0b0':'#cfe6ff',c2:p2===1?'#e08a3f':'#7fb4ff'});break;
    case'z':FX.push({k:'zone',x,y,t:0,dur:p2,rad:p1,st:p3|0,prad:p4||0});break;
    case'o':FX.push({k:'boom',x,y,t:0,dur:0.42,rad:p1,st:p2|0});burst(x,y,p2?12:16,p2?'#b77cff':'#ffb02e');if(!REDUCED&&!(p2|0))G.shake=Math.max(G.shake,2);break;
    case'm':FX.push({k:'mine',x,y,t:0,dur:p1});break;
    case'l':FX.push({k:'line',x,y,ang:p1,len:p2,wid:p3,st:p4|0,t:0,dur:p4===1?0.28:0.22});break;
    case'c':FX.push({k:'cone',x,y,ang:p1,len:p2,arc:p3,st:p4|0,t:0,dur:0.17,seed:(Math.random()*1000)|0});break;
    case'a':FX.push({k:'claw',x,y,ang:p1,len:p2,st:p3|0,dir:p4||1,t:0,dur:0.2});break;
    case'f':{
      const col=FORM_COL[(p1|0)-1]||'#fff';
      if(p2){
        burst(x,y,26,col);
        FX.push({k:'ring',x,y,t:0,dur:0.55,R:46,c1:'#ffffff',c2:col});
        if(!REDUCED)G.shake=Math.max(G.shake,3);
      }else burst(x,y,12,col);
      break;
    }
  }
}
const ENG=makeEngine({
  E,PR,
  t:()=>G.t,
  hurt:(e,base,kx,ky,quiet)=>hurtEnemy(e,base,kx,ky,quiet),
  fx:spawnFx,
  heal:(p,v)=>{p.hp=Math.min(p.maxHp,p.hp+v);addDN(p.x,p.y-12,'+'+v,'g',false);}
});
/* bấm nút / phím biến hình (bản online gửi yêu cầu lên máy chủ) */
function doForm(){
  if(ONL&&ONL.active)return ONL.form();
  if(G.state!=='play')return false;
  const p=G.p,k=ENG.formKey(p);
  if(!k||!ENG.tryForm(p))return false;
  banner(WDEF[k].fb,'',1500);
  return true;
}
function updateFX(dt){
  for(let i=FX.length-1;i>=0;i--){
    const f=FX[i];f.t+=dt;
    if(f.t>=f.dur){FX[i]=FX[FX.length-1];FX.pop();}
  }
  for(let i=DN.length-1;i>=0;i--){const d=DN[i];d.t+=dt;d.y-=22*dt;if(d.t>=d.dur)DN.splice(i,1);}
  for(let i=PT.length-1;i>=0;i--){const q=PT[i];q.t+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=0.94;q.vy*=0.94;if(q.t>=q.dur){PT[i]=PT[PT.length-1];PT.pop();}}
}
function updateEB(dt){
  const p=G.p;
  for(let i=EB.length-1;i>=0;i--){
    const b=EB[i];b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
    const dx=b.x-p.x,dy=b.y-p.y;
    if(dx*dx+dy*dy<49){hurtPlayer(b.dmg);b.life=0;}
    if(b.life<=0){EB[i]=EB[EB.length-1];EB.pop();}
  }
}

/* quái: di chuyển, tách nhau bằng lưới, chạm người chơi */
const GC=24,GN=64,gHead=new Int16Array(GN*GN),gNext=new Int16Array(512);
function updateEnemies(dt){
  const p=G.p;
  gHead.fill(-1);
  const ox=p.x-GN*GC/2,oy=p.y-GN*GC/2;
  for(let i=0;i<E.length;i++){
    const e=E[i];
    if(e.dead){e.gi=-1;continue;}
    const cx=((e.x-ox)/GC)|0,cy=((e.y-oy)/GC)|0;
    if(cx<0||cy<0||cx>=GN||cy>=GN){e.gi=-1;continue;}
    const idx=cy*GN+cx;gNext[i]=gHead[idx];gHead[idx]=i;e.gi=idx;
  }
  const farD=Math.hypot(VW,VH)/2+120;
  for(let i=0;i<E.length;i++){
    const e=E[i];if(e.dead)continue;
    const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;
    const sp=e.spd*(e.slowT>G.t?0.55:1);
    let vx=dx/d*sp,vy=dy/d*sp;
    if(e.wob){const s=Math.sin(G.t*4+e.id)*0.7;vx+=-dy/d*sp*s;vy+=dx/d*sp*s;}
    e.x+=(vx+e.kx)*dt;e.y+=(vy+e.ky)*dt;
    const dec=Math.max(0,1-8*dt);e.kx*=dec;e.ky*=dec;
    if(vx<-2)e.face=-1;else if(vx>2)e.face=1;
    if(e.flash>0)e.flash-=dt;
    if(e.gi>=0&&!e.boss){
      const cx=e.gi%GN,cy=(e.gi/GN)|0;
      for(let yy=cy-1;yy<=cy+1;yy++){
        if(yy<0||yy>=GN)continue;
        for(let xx=cx-1;xx<=cx+1;xx++){
          if(xx<0||xx>=GN)continue;
          for(let j=gHead[yy*GN+xx];j!==-1;j=gNext[j]){
            if(j<=i)continue;
            const o=E[j];if(o.dead)continue;
            const ax=e.x-o.x,ay=e.y-o.y,dd=ax*ax+ay*ay,mr=(e.r+o.r)*0.85;
            if(dd<mr*mr&&dd>0.0001){
              const dist=Math.sqrt(dd),push=Math.min((mr-dist)*0.5,60*dt),nx=ax/dist,ny=ay/dist;
              e.x+=nx*push;e.y+=ny*push;if(!o.boss){o.x-=nx*push;o.y-=ny*push;}
            }
          }
        }
      }
    }
    if(d<e.r+4)hurtPlayer(e.dmg);
    if(d>farD&&!e.boss){const pos=ringPos(20);e.x=pos.x;e.y=pos.y;}
    if(e.boss){
      e.shoot-=dt;
      if(e.shoot<=0){e.shoot=3.2;const n=10,off=rand(0,TAU);for(let k=0;k<n;k++){const a=off+k*TAU/n;EB.push({x:e.x,y:e.y,vx:Math.cos(a)*58,vy:Math.sin(a)*58,life:4,dmg:8});}}
    }
  }
}

/* vật phẩm */
function gainXP(v){const p=G.p;p.xp+=v;while(p.xp>=p.need){p.xp-=p.need;p.lvl++;p.need=needFor(p.lvl);G.pending++;}}
function collect(k){
  const p=G.p;
  if(k.type==='gem')gainXP(k.v);
  else if(k.type==='coin')G.coins+=k.v;
  else if(k.type==='heart'){const h=Math.round(p.maxHp*0.15);p.hp=Math.min(p.maxHp,p.hp+h);addDN(p.x,p.y-12,'+'+h,'g',false);}
  else if(k.type==='chest'){G.coins+=20;G.pending++;G.chest=true;banner('RƯƠNG KHO BÁU','Chọn một phần thưởng miễn phí!',2200);}
}
function updatePickups(dt){
  const p=G.p,R=magnetR();
  for(let i=PK.length-1;i>=0;i--){
    const k=PK[i],dx=p.x-k.x,dy=p.y-k.y,d=Math.hypot(dx,dy)||1;
    if(k.type!=='chest'){
      if(!k.fly&&d<R&&(k.type!=='heart'||p.hp<p.maxHp))k.fly=true;
      if(k.fly){k.sp+=520*dt;const m=Math.min(k.sp*dt,d);k.x+=dx/d*m;k.y+=dy/d*m;}
    }
    if(d<(k.type==='chest'?12:6)){collect(k);PK[i]=PK[PK.length-1];PK.pop();}
  }
  if(PK.length>380){
    for(let i=PK.length-1;i>=0&&PK.length>300;i--){
      const k=PK[i];
      if(k.type==='gem'&&Math.hypot(k.x-p.x,k.y-p.y)>360){gainXP(k.v);PK[i]=PK[PK.length-1];PK.pop();}
    }
  }
}

/* sự kiện vòng xoáy + Hải Quái */
function updateEvents(dt){
  const p=G.p;
  if(G.wpIdx<WP_TIMES.length&&G.t>=WP_TIMES[G.wpIdx]&&!G.wp&&!G.boss){
    const a=rand(0,TAU),R=270;
    G.wp={x:p.x+Math.cos(a)*R,y:p.y+Math.sin(a)*R,r:24,t:0,dur:55};G.wpIdx++;
    banner('MỘT VÒNG XOÁY VỪA XUẤT HIỆN','Đi theo mũi tên ở mép màn hình. Hải Quái đang chờ bên trong.',4200);
  }
  if(G.wp){
    G.wp.t+=dt;
    const dx=p.x-G.wp.x,dy=p.y-G.wp.y;
    if(dx*dx+dy*dy<G.wp.r*G.wp.r){
      const idx=G.bossIdx++,b=spawnEnemy('kraken',G.wp.x,G.wp.y);
      b.hp=b.maxHp=ED.kraken.hp*(1+idx*0.9);b.dmg=ED.kraken.dmg*(1+idx*0.2);G.boss=b;
      FX.push({k:'splash',x:G.wp.x,y:G.wp.y,t:0,dur:0.6});G.wp=null;
      banner('HẢI QUÁI XUẤT HIỆN!','Hạ nó để mở rương kho báu.',3000);
      if(!REDUCED)G.shake=Math.max(G.shake,6);
    }else if(G.wp.t>=G.wp.dur){G.wp=null;banner('VÒNG XOÁY ĐÃ KHÉP LẠI','',2000);}
  }
}

/* chế độ tự động: né bầy quái, nhặt vật phẩm */
const buildPower=()=>{let s=0;for(const k in G.w)s+=G.w[k].lvl;return s;};
const ADIRS=[];for(let i=0;i<16;i++){const a=i*TAU/16;ADIRS.push([Math.cos(a),Math.sin(a)]);}
function autoDir(){
  const p=G.p,near=[];
  for(const e of E){if(e.dead)continue;const dx=e.x-p.x,dy=e.y-p.y;if(dx*dx+dy*dy<16900)near.push(e);}
  /* mục tiêu: vật phẩm đáng nhặt gần nhất (hoặc vòng xoáy nếu đang khỏe) */
  const needHeal=p.hp<p.maxHp*0.65;let tg=null,bd=1e9;
  const rvt=ONL&&ONL.active?ONL.reviveTarget():null;   // online: ưu tiên chạy tới bia mộ đồng đội
  if(rvt){tg=rvt;bd=(rvt.x-p.x)*(rvt.x-p.x)+(rvt.y-p.y)*(rvt.y-p.y);}
  else for(const k of PK){
    const dx=k.x-p.x,dy=k.y-p.y,d2=dx*dx+dy*dy;
    const want=k.type==='heart'?(needHeal&&d2<90000):(k.type==='chest'?d2<160000:d2<48400);
    if(want&&d2<bd){bd=d2;tg=k;}
  }
  let gx=0,gy=0,hasG=false;
  if(tg){const d=Math.sqrt(bd)||1;gx=(tg.x-p.x)/d;gy=(tg.y-p.y)/d;hasG=true;}
  else if(G.wp&&p.hp>p.maxHp*0.6&&buildPower()>=9){const dx=G.wp.x-p.x,dy=G.wp.y-p.y,d=Math.hypot(dx,dy)||1;gx=dx/d;gy=dy/d;hasG=true;}
  else if(near.length&&p.hp>p.maxHp*0.3){
    /* không có gì để nhặt: tiến lại gần bầy quái một chút để chiêu thức cận chiến có đất diễn */
    let ex=0,ey=0,close=0;
    for(const e of near){ex+=e.x-p.x;ey+=e.y-p.y;const dx=e.x-p.x,dy=e.y-p.y;if(dx*dx+dy*dy<2500)close++;}
    if(close<4){const d=Math.hypot(ex,ey)||1;gx=ex/d;gy=ey/d;hasG=true;}
  }
  /* thử 16 hướng, chọn hướng ít nguy hiểm nhất (có xét hướng đang đi để đỡ giật) */
  let best=-1e9,bx=0,by=0;
  for(let i=0;i<16;i++){
    const ux=ADIRS[i][0],uy=ADIRS[i][1];let danger=0;
    for(let s=0;s<2;s++){
      const L=s?44:20,qx=p.x+ux*L,qy=p.y+uy*L;
      for(const e of near){
        const R=e.boss?56:TUNE.dz,dx=e.x-qx,dy=e.y-qy,d2=dx*dx+dy*dy;
        if(d2<R*R){const f=1-Math.sqrt(d2)/R;danger+=f*(e.boss?2.5:1)*TUNE.dw;}
      }
      for(const b of EB){const dx=b.x-qx,dy=b.y-qy,d2=dx*dx+dy*dy;if(d2<1600)danger+=(1-Math.sqrt(d2)/40)*2;}
    }
    let sc=-danger;
    if(hasG)sc+=(ux*gx+uy*gy)*0.9;
    else{const a=G.t*0.5;sc+=(ux*Math.cos(a)+uy*Math.sin(a))*0.25;}
    sc+=(ux*G.autoV.x+uy*G.autoV.y)*0.25;
    if(sc>best){best=sc;bx=ux;by=uy;}
  }
  G.autoV.x+=(bx-G.autoV.x)*0.25;G.autoV.y+=(by-G.autoV.y)*0.25;
  return{x:G.autoV.x,y:G.autoV.y};
}

/* một bước mô phỏng */
function update(dt){
  const p=G.p;G.t+=dt;
  const inp=inputDir();let mx=inp.x,my=inp.y;
  if(inp.m<0.05&&G.auto){const a=autoDir();mx=a.x;my=a.y;}
  const sp=BASE_SPEED*speedMul()*ENG.speedMul(p);
  p.x+=mx*sp*dt;p.y+=my*sp*dt;
  if(Math.abs(mx)>0.1)p.face=mx<0?-1:1;
  p.anim+=Math.hypot(mx,my)*dt*8;
  if(p.inv>0)p.inv-=dt;if(p.flash>0)p.flash-=dt;
  if(p.hp<p.maxHp&&TUNE.regen>0)p.hp=Math.min(p.maxHp,p.hp+TUNE.regen*dt);
  if(G.shake>0)G.shake=Math.max(0,G.shake-30*dt);
  if(G.t>=G.nextWave){
    G.waveType=WAVE_ORDER[G.waveIdx%WAVE_ORDER.length];G.waveIdx++;G.waveUntil=G.t+18;G.nextWave=G.t+55;
    banner(WAVE_NAMES[G.waveType],'',2200);
  }
  if(G.waveType&&G.t>=G.waveUntil)G.waveType=null;
  const want=desired();let n=Math.min(6,want-E.length);
  while(n-->0){
    const pos=ringPos(),type=pickType();spawnEnemy(type,pos.x,pos.y);
    if(Math.random()<0.03&&E.length<want-6)for(let k=0;k<5;k++)spawnEnemy(type,pos.x+rand(-12,12),pos.y+rand(-12,12));
  }
  if(G.auto&&ENG.wantForm(p))doForm();
  updateEnemies(dt);ENG.update(dt,[p]);p.fi=ENG.formIdx(p);updateFX(dt);updateEB(dt);updatePickups(dt);updateEvents(dt);
  let w=0;for(let i=0;i<E.length;i++)if(!E[i].dead)E[w++]=E[i];E.length=w;
  const cm=G.cam;cm.x+=(p.x-cm.x)*Math.min(1,dt*10);cm.y+=(p.y-cm.y)*Math.min(1,dt*10);
  if(G.t>=WIN_TIME&&G.state==='play'){endRun(true);return;}
  if(G.pending>0&&G.state==='play')openLevelUp();
}
