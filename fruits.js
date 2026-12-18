/* ───────── bộ máy trái năng lực ─────────
   Dùng chung cho bản chơi một mình (trình duyệt) và máy chủ online (Node): cả hai nạp nguyên văn file này,
   nên mọi trái hoạt động giống hệt nhau. Không dùng DOM, chỉ dùng dữ liệu trong data.js.

   makeEngine(env) nhận:
     E            mảng quái (mỗi quái có x,y,r,dead,boss,hf[],kx,ky,slowT)
     PR           mảng đạn của người chơi (engine tự thêm/xoá)
     t()          thời gian ván chơi (giây)
     hurt(e,base,kx,ky,quiet,owner)   gây sát thương (host tự nhân hệ số sức mạnh, tính hạ gục...)
     fx(code,x,y,a,b,c,d)             hiệu ứng thuần hình ảnh (host vẽ hoặc gửi cho máy khách)
     heal(p,v)                        hồi máu cho người chơi
   Người chơi p cần có: x,y,face,idx,hp,maxHp,dead,w (trạng thái từng trái),pa (nâng cấp phụ).

   Mã hiệu ứng (fx): b sét(x,y,rad) · q sóng(x,y,R,màu) · z vùng(x,y,rad,dur,kiểu,prad) · o nổ(x,y,rad,kiểu) · m bom(x,y,fuse)
                     l tia(x,y,góc,dài,rộng,kiểu) · c phun lửa(x,y,góc,dài,cung,kiểu) · a vuốt(x,y,góc,tầm,kiểu,hướng) · f biến hình(x,y,số,bật) */
const FORM_KEYS=WKEYS.filter(k=>WDEF[k].form);
const newWeapon=key=>({lvl:1,cd:WDEF[key].form?5:0.4,ang:0,tick:0,act:0,tk:0});
function formKeyOf(p){for(const k of FORM_KEYS)if(p.w[k])return k;return null;}

/* ba thẻ chọn khi lên cấp / mở rương / bắt đầu ván (giống nhau ở cả hai chế độ) */
function buildCardsFor(w,pa,mode,lvl){
  if(mode==='start'){
    const a=STARTERS.slice(),out=[];
    while(out.length<3&&a.length){const i=(Math.random()*a.length)|0;out.push({kind:'w',key:a[i],from:0,to:1});a.splice(i,1);}
    return out;
  }
  const owned=WKEYS.filter(k=>w[k]),hasForm=owned.some(k=>WDEF[k].form),pool=[];
  for(const k of WKEYS){
    const d=WDEF[k],o=w[k];
    if(!o){
      if(owned.length>=MAXSLOTS)continue;
      if(d.form){
        if(hasForm)continue;
        if(mode!=='chest'&&lvl<5)continue;
        pool.push({c:{kind:'w',key:k,from:0,to:1},wt:mode==='chest'?2.5:(d.wt||0.4)});
      }else pool.push({c:{kind:'w',key:k,from:0,to:1},wt:d.wt||1});
    }else if(o.lvl<MAXLV)pool.push({c:{kind:'w',key:k,from:o.lvl,to:o.lvl+1},wt:1.7});
  }
  for(const k of PKEYS){const l=pa[k]||0;if(l<MAXLV)pool.push({c:{kind:'p',key:k,from:l,to:l+1},wt:l?1.3:1});}
  const wl=pool.filter(x=>x.c.kind==='w');
  pool.push({c:{kind:'heal'},wt:0.45});
  const out=[];
  while(out.length<3&&pool.length){
    let sum=0;for(const x of pool)sum+=x.wt;
    let r=Math.random()*sum,i=0;for(;i<pool.length;i++){r-=pool[i].wt;if(r<=0)break;}
    if(i>=pool.length)i=pool.length-1;
    out.push(pool[i].c);pool.splice(i,1);
  }
  while(out.length<3)out.push({kind:'coin'});
  /* luôn có ít nhất một thẻ trái để lượt chọn nào cũng có ích */
  if(wl.length&&!out.some(c=>c.kind==='w')){
    let sum=0;for(const x of wl)sum+=x.wt;
    let r=Math.random()*sum,pk=wl[0].c;for(const x of wl){r-=x.wt;if(r<=0){pk=x.c;break;}}
    out[(Math.random()*3)|0]=pk;
  }
  /* rương kho báu: nếu còn chỗ thì chắc chắn có một trái biến hình để chọn */
  if(mode==='chest'&&!hasForm&&owned.length<MAXSLOTS){
    const fc=wl.filter(x=>WDEF[x.c.key].form);
    if(fc.length&&!out.some(c=>c.kind==='w'&&WDEF[c.key].form))out[(Math.random()*3)|0]=fc[(Math.random()*fc.length)|0].c;
  }
  return out;
}

function makeEngine(env){
  const E=env.E,PR=env.PR,RG=[],AR=[],PI2=Math.PI*2;
  const rnd=(a,b)=>a+Math.random()*(b-a);
  const cdm=p=>1-0.08*(p.pa.clock||0);
  const angDiff=(a,b)=>{const d=a-b;return Math.atan2(Math.sin(d),Math.cos(d));};

  /* ── tìm mục tiêu ── */
  function nearest(p,n,maxD){
    const best=[],m2=maxD*maxD;
    for(const e of E){
      if(e.dead)continue;
      const dx=e.x-p.x,dy=e.y-p.y,d2=dx*dx+dy*dy;
      if(d2>m2)continue;
      if(best.length<n||d2<best[best.length-1].d2){best.push({e,d2});best.sort((a,b)=>a.d2-b.d2);if(best.length>n)best.pop();}
    }
    return best.map(b=>b.e);
  }
  function nearestTo(x,y,maxD){
    let be=null,bd=maxD*maxD;
    for(const e of E){if(e.dead)continue;const dx=e.x-x,dy=e.y-y,d2=dx*dx+dy*dy;if(d2<bd){bd=d2;be=e;}}
    return be;
  }
  /* điểm có nhiều quái tụ lại nhất trong tầm (lấy mẫu vài quái cho nhẹ) */
  function densest(p,range,rad){
    const c=[],r2=range*range;
    for(const e of E){if(e.dead)continue;const dx=e.x-p.x,dy=e.y-p.y;if(dx*dx+dy*dy<r2)c.push(e);}
    if(!c.length)return null;
    let best=null,bn=-1;const m=Math.min(10,c.length),q=rad*rad*1.7;
    for(let i=0;i<m;i++){
      const a=c[(Math.random()*c.length)|0];let n=0;
      for(const b of c){const dx=b.x-a.x,dy=b.y-a.y;if(dx*dx+dy*dy<q)n++;}
      if(n>bn){bn=n;best=a;}
    }
    return best;
  }
  const anyNear=(p,r)=>{const r2=r*r;for(const e of E){if(e.dead)continue;const dx=e.x-p.x,dy=e.y-p.y;if(dx*dx+dy*dy<r2)return true;}return false;};

  /* ── đòn đánh theo hình dạng ── */
  function lineHit(p,x,y,ang,len,wid,dmg,kn){
    const ux=Math.cos(ang),uy=Math.sin(ang);
    for(const e of E){
      if(e.dead)continue;
      const dx=e.x-x,dy=e.y-y,al=dx*ux+dy*uy;
      if(al<-e.r||al>len+e.r)continue;
      if(Math.abs(-dx*uy+dy*ux)<wid+e.r)env.hurt(e,dmg,ux*kn*3,uy*kn*3,false,p);
    }
  }
  function cone(p,a,rng,arc,dmg,kn){
    const ux=Math.cos(a),uy=Math.sin(a);
    for(const e of E){
      if(e.dead)continue;
      const dx=e.x-p.x,dy=e.y-p.y,lim=rng+e.r;
      if(dx*dx+dy*dy>lim*lim)continue;
      const d=Math.hypot(dx,dy);
      if(d>6&&Math.abs(angDiff(Math.atan2(dy,dx),a))>arc+e.r/d)continue;
      env.hurt(e,dmg,ux*kn*2.5+dx/(d||1)*kn,uy*kn*2.5+dy/(d||1)*kn,true,p);
    }
  }
  function blast(owner,x,y,rad,dmg,kn,quiet){
    for(const e of E){
      if(e.dead)continue;
      const dx=e.x-x,dy=e.y-y,rr=rad+e.r;
      if(dx*dx+dy*dy<rr*rr){const d=Math.hypot(dx,dy)||1;env.hurt(e,dmg,dx/d*kn*3,dy/d*kn*3,quiet,owner);}
    }
  }
  function ring(p,R,dmg,kn,col){
    RG.push({x:p.x,y:p.y,t:0,dur:0.45,R,dmg,kn,prev:0,hit:new Set(),owner:p});
    env.fx('q',p.x,p.y,R,col|0);
  }

  /* ── từng loại trái thường ── */
  function orbit(p,w,s,dt,t){
    w.ang=(w.ang||0)+s.spd*dt;const orbs=w.orbs=[];
    for(let i=0;i<s.n;i++){
      const a=w.ang+i*PI2/s.n,ox=p.x+Math.cos(a)*s.rad,oy=p.y+Math.sin(a)*s.rad;orbs.push({x:ox,y:oy});
      for(const e of E){
        if(e.dead||e.hf[p.idx]>t)continue;
        const dx=e.x-ox,dy=e.y-oy,rr=e.r+6;
        if(dx*dx+dy*dy<rr*rr){e.hf[p.idx]=t+0.45;env.hurt(e,s.dmg,dx*3,dy*3,true,p);}
      }
    }
  }
  function shard(p,w,s,dt){
    w.cd-=dt;if(w.cd>0)return;
    const tg=nearest(p,s.n,240);
    if(!tg.length){w.cd=0.25;return;}
    w.cd=s.cd*cdm(p);
    for(let k=0;k<s.n;k++){
      const tt=tg[k]||tg[0];let a=Math.atan2(tt.y-p.y,tt.x-p.x);
      if(!tg[k])a+=(k-tg.length+1)*0.22;
      PR.push({k:0,x:p.x,y:p.y,vx:Math.cos(a)*170,vy:Math.sin(a)*170,dmg:s.dmg,pierce:s.pierce,life:1.5,hit:[],owner:p,hr:3});
    }
  }
  function strike(p,w,s,dt){
    w.cd-=dt;if(w.cd>0)return;
    const cand=[];
    for(const e of E){if(e.dead)continue;const dx=e.x-p.x,dy=e.y-p.y;if(dx*dx+dy*dy<190*190)cand.push(e);}
    if(!cand.length){w.cd=0.3;return;}
    w.cd=s.cd*cdm(p);
    for(let k=0;k<s.n;k++){
      const tt=cand[(Math.random()*cand.length)|0],x=tt.x,y=tt.y;
      env.fx('b',x,y,s.rad);
      for(const e of E){if(e.dead)continue;const dx=e.x-x,dy=e.y-y,rr=s.rad+e.r;if(dx*dx+dy*dy<rr*rr)env.hurt(e,s.dmg,dx*2,dy*2,false,p);}
    }
  }
  function quake(p,w,s,dt){w.cd-=dt;if(w.cd>0)return;w.cd=s.cd*cdm(p);ring(p,s.rad,s.dmg,s.kn,0);}
  function aura(p,w,s,dt){
    w.tick=(w.tick||0)-dt;
    if(w.tick>0)return;
    w.tick=0.35;
    for(const e of E){if(e.dead)continue;const dx=e.x-p.x,dy=e.y-p.y,rr=s.rad+e.r;if(dx*dx+dy*dy<rr*rr)env.hurt(e,s.dmg,0,0,true,p);}
  }
  function boom(p,w,s,dt){
    w.cd-=dt;if(w.cd>0)return;
    const tg=nearest(p,1,s.rng+70);
    if(!tg.length){w.cd=0.3;return;}
    w.cd=s.cd*cdm(p);
    const base=Math.atan2(tg[0].y-p.y,tg[0].x-p.x),tt=s.rng/s.sp;
    for(let i=0;i<s.n;i++){
      const a=base+(s.n===1?0:(i-(s.n-1)/2)*0.65);
      PR.push({k:1,x:p.x,y:p.y,vx:Math.cos(a)*s.sp,vy:Math.sin(a)*s.sp,dmg:s.dmg,pierce:999,life:tt*2+2,hit:[],owner:p,hr:7,ph:0,tt,sp:s.sp});
    }
  }
  function pool(p,w,s,dt,t){
    w.cd-=dt;if(w.cd>0)return;
    let ok=false;
    for(let i=0;i<s.n;i++){
      const tg=densest(p,170,s.rad);
      if(!tg)break;
      ok=true;
      const x=tg.x+rnd(-8,8),y=tg.y+rnd(-8,8);
      AR.push({k:'pool',x,y,rad:s.rad,dur:s.dur,t:0,tick:0.15,dmg:s.dmg,owner:p});
      env.fx('z',x,y,s.rad,s.dur,0,0);
    }
    w.cd=ok?s.cd*cdm(p):0.35;
  }
  function nova(p,w,s,dt){
    w.cd-=dt;if(w.cd>0)return;
    if(!anyNear(p,s.rng+20)){w.cd=0.3;return;}
    w.cd=s.cd*cdm(p);
    w.ang=(w.ang||0)+0.45;
    const sp=150;
    for(let i=0;i<s.n;i++){
      const a=w.ang+i*PI2/s.n;
      PR.push({k:2,x:p.x,y:p.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,dmg:s.dmg,pierce:s.pierce,life:s.rng/sp,hit:[],owner:p,hr:2});
    }
  }
  function mine(p,w,s,dt){
    w.cd-=dt;if(w.cd>0)return;
    if(!anyNear(p,130)){w.cd=0.3;return;}
    w.cd=s.cd*cdm(p);
    for(let i=0;i<s.n;i++){
      const x=p.x+(i?rnd(-14,14):0),y=p.y+(i?rnd(-14,14):0);
      AR.push({k:'mine',x,y,fuse:s.fuse+i*0.12,rad:s.rad,dmg:s.dmg,kn:s.kn,owner:p});
      env.fx('m',x,y,s.fuse+i*0.12);
    }
  }
  function punch(p,w,s,dt){
    w.cd-=dt;if(w.cd>0)return;
    const tg=nearest(p,s.n,s.len+30);
    if(!tg.length){w.cd=0.25;return;}
    w.cd=s.cd*cdm(p);
    for(let k=0;k<s.n;k++){
      const tt=tg[k]||tg[0];let a=Math.atan2(tt.y-p.y,tt.x-p.x);
      if(!tg[k])a+=(k-tg.length+1)*0.4;
      lineHit(p,p.x,p.y,a,s.len,s.wid,s.dmg,s.kn);
      env.fx('l',p.x,p.y,a,s.len,s.wid,1);
    }
  }
  function beam(p,w,s,dt){
    w.cd-=dt;if(w.cd>0)return;
    const tg=nearest(p,1,s.len);
    if(!tg.length){w.cd=0.25;return;}
    w.cd=s.cd*cdm(p);
    const base=Math.atan2(tg[0].y-p.y,tg[0].x-p.x);
    for(let k=0;k<s.n;k++){
      const a=base+(k-(s.n-1)/2)*0.32;
      lineHit(p,p.x,p.y,a,s.len,s.wid,s.dmg,0);
      env.fx('l',p.x,p.y,a,s.len,s.wid,0);
    }
  }
  function well(p,w,s,dt){
    w.cd-=dt;if(w.cd>0)return;
    let ok=false;
    for(let i=0;i<s.n;i++){
      const tg=densest(p,150,s.prad*0.6);
      if(!tg)break;
      ok=true;
      const x=tg.x+rnd(-10,10),y=tg.y+rnd(-10,10);
      AR.push({k:'well',x,y,rad:s.rad,prad:s.prad,pull:s.pull,dur:s.dur,t:0,tick:0.2,dmg:s.dmg,owner:p});
      env.fx('z',x,y,s.rad,s.dur,1,s.prad);
    }
    w.cd=ok?s.cd*cdm(p):0.4;
  }

  /* ── trái biến hình ── */
  function formStep(p,k,w,s,dt){
    const on=w.act>0;
    if(on){
      w.act-=dt;
      formAttack(p,k,w,s,dt,true);
      if(w.act<=0){w.act=0;w.cd=s.cd*cdm(p);env.fx('f',p.x,p.y,FORM_KEYS.indexOf(k)+1,0);}
    }else{
      if(w.cd>0)w.cd-=dt;
      formAttack(p,k,w,s,dt,false);
    }
  }
  function formAttack(p,k,w,s,dt,on){
    if(k==='giant'&&on){   // người khổng lồ nghiền nát quái đứng sát
      w.ck=(w.ck||0)-dt;
      if(w.ck<=0){w.ck=0.25;for(const e of E){if(e.dead)continue;const dx=e.x-p.x,dy=e.y-p.y,rr=s.crush+e.r;if(dx*dx+dy*dy<rr*rr)env.hurt(e,s.cdmg,dx*2,dy*2,true,p);}}
    }
    if(k==='phoenix'&&on){   // hồi máu dần, gom lại rồi hiện số cho đỡ rối
      w.hacc=(w.hacc||0)+s.heal*dt;
      if(w.hacc>=4){const v=Math.round(w.hacc);w.hacc-=v;env.heal(p,v);}
    }
    w.tk=(w.tk||0)-dt;
    if(w.tk>0)return;
    if(k==='dragon'){
      const rng=on?s.rng:s.brng,arc=on?s.arc:s.barc,dmg=on?s.dmg:s.bdmg,tg=nearest(p,1,rng*1.5);
      if(!tg.length&&!on){w.tk=0.3;return;}
      let a=tg.length?Math.atan2(tg[0].y-p.y,tg[0].x-p.x):(p.face<0?Math.PI:0);
      if(on){if(w.aim===undefined)w.aim=a;w.aim+=angDiff(a,w.aim)*Math.min(1,dt*12);a=w.aim;}
      w.tk=on?s.t:s.bcd*cdm(p);
      cone(p,a,rng,arc,dmg,on?s.kn:3);
      env.fx('c',p.x,p.y,a,rng,arc,on?1:0);
    }else if(k==='leopard'){
      const rng=on?s.rng:s.brng,arc=on?s.arc:s.barc,dmg=on?s.dmg:s.bdmg,tg=nearest(p,1,rng*1.8);
      if(!tg.length){w.tk=0.15;return;}
      const a=Math.atan2(tg[0].y-p.y,tg[0].x-p.x);
      w.tk=on?s.t:s.bcd*cdm(p);
      w.sw=-(w.sw||1);
      cone(p,a,rng,arc,dmg,on?10:6);
      env.fx('a',p.x,p.y,a,rng,on?1:0,w.sw);
    }else if(k==='giant'){
      const R=on?s.rng:s.brng,dmg=on?s.dmg:s.bdmg;
      if(!anyNear(p,R*1.1)){w.tk=0.25;return;}
      w.tk=on?s.t:s.bcd*cdm(p);
      ring(p,R,dmg,on?s.kn:20,1);
    }else if(k==='phoenix'){
      const n=on?s.n:s.bn,dmg=on?s.dmg:s.bdmg,tg=nearest(p,n,260);
      if(!tg.length){w.tk=0.3;return;}
      w.tk=on?s.t:s.bcd*cdm(p);
      for(let i=0;i<n;i++){
        const tt=tg[i%tg.length];let a=Math.atan2(tt.y-p.y,tt.x-p.x);
        if(i>=tg.length)a+=((i/tg.length|0)%2?1:-1)*0.3;
        PR.push({k:3,x:p.x,y:p.y,vx:Math.cos(a)*150,vy:Math.sin(a)*150,dmg,pierce:on?s.pierce:1,life:2.4,hit:[],owner:p,hr:3,sp:150,te:tt});
      }
    }
  }
  function tryForm(p){
    if(p.dead)return false;
    const k=formKeyOf(p);if(!k)return false;
    const w=p.w[k];if(w.act>0||w.cd>0)return false;
    const s=WDEF[k].lv[w.lvl-1];
    w.act=s.dur;w.tk=0;w.ck=0;w.aim=undefined;
    env.fx('f',p.x,p.y,FORM_KEYS.indexOf(k)+1,1);
    return true;
  }
  /* chế độ tự động: biến hình khi bị vây hoặc gặp boss */
  function wantForm(p){
    const k=formKeyOf(p);if(!k||p.dead)return false;
    const w=p.w[k];if(w.act>0||w.cd>0)return false;
    let near=0,boss=false;
    for(const e of E){
      if(e.dead)continue;
      const dx=e.x-p.x,dy=e.y-p.y,d2=dx*dx+dy*dy;
      if(d2<80*80)near++;
      if(e.boss&&d2<150*150)boss=true;
    }
    return near>=9||boss||(p.hp<p.maxHp*0.5&&near>=4);
  }
  const formOn=p=>{const k=formKeyOf(p);return k&&p.w[k].act>0?k:null;};

  /* ── cập nhật toàn bộ ── */
  function updatePlayer(p,dt,t){
    const W=p.w;
    for(const k in W){
      const w=W[k],d=WDEF[k];if(!d)continue;
      const s=d.lv[w.lvl-1];
      switch(d.type){
        case'orbit':orbit(p,w,s,dt,t);break;
        case'shard':shard(p,w,s,dt);break;
        case'strike':strike(p,w,s,dt);break;
        case'ring':quake(p,w,s,dt);break;
        case'aura':aura(p,w,s,dt);break;
        case'boom':boom(p,w,s,dt);break;
        case'pool':pool(p,w,s,dt,t);break;
        case'nova':nova(p,w,s,dt);break;
        case'mine':mine(p,w,s,dt);break;
        case'punch':punch(p,w,s,dt);break;
        case'beam':beam(p,w,s,dt);break;
        case'well':well(p,w,s,dt);break;
        case'form':formStep(p,k,w,s,dt);break;
      }
    }
  }
  function updatePR(dt){
    for(let i=PR.length-1;i>=0;i--){
      const q=PR[i];q.life-=dt;
      if(q.k===1){   // lưỡi dao xoay: bay ra rồi quay về chủ
        if(q.ph===0){q.tt-=dt;if(q.tt<=0){q.ph=1;q.hit.length=0;}}
        if(q.ph===1){
          const o=q.owner;
          if(o.dead)q.life=0;
          else{const dx=o.x-q.x,dy=o.y-q.y,d=Math.hypot(dx,dy);if(d<9)q.life=0;else{const sp=q.sp*1.2;q.vx=dx/d*sp;q.vy=dy/d*sp;}}
        }
      }else if(q.k===3){   // lông lửa tự tìm quái
        if(!q.te||q.te.dead)q.te=nearestTo(q.x,q.y,220);
        if(q.te){
          const cur=Math.atan2(q.vy,q.vx),da=angDiff(Math.atan2(q.te.y-q.y,q.te.x-q.x),cur),na=cur+Math.max(-5*dt,Math.min(5*dt,da));
          q.vx=Math.cos(na)*q.sp;q.vy=Math.sin(na)*q.sp;
        }
      }
      q.x+=q.vx*dt;q.y+=q.vy*dt;
      if(q.life>0)for(const e of E){
        if(e.dead||q.hit.includes(e.id))continue;
        const dx=e.x-q.x,dy=e.y-q.y,rr=e.r+q.hr;
        if(dx*dx+dy*dy<rr*rr){
          q.hit.push(e.id);env.hurt(e,q.dmg,q.vx*0.06,q.vy*0.06,q.k===2,q.owner);
          if(q.k===0)e.slowT=env.t()+1.2;
          if(--q.pierce<=0){q.life=0;break;}
        }
      }
      if(q.life<=0){PR[i]=PR[PR.length-1];PR.pop();}
    }
  }
  function updateRG(dt){
    for(let i=RG.length-1;i>=0;i--){
      const f=RG[i];f.t+=dt;
      const r=f.R*Math.min(1,f.t/f.dur);
      for(const e of E){
        if(e.dead||f.hit.has(e.id))continue;
        const dx=e.x-f.x,dy=e.y-f.y,d=Math.hypot(dx,dy)||1;
        if(d<=r+e.r&&d>=f.prev-e.r-4){f.hit.add(e.id);env.hurt(e,f.dmg,dx/d*f.kn*3,dy/d*f.kn*3,false,f.owner);}
      }
      f.prev=r;
      if(f.t>=f.dur){RG[i]=RG[RG.length-1];RG.pop();}
    }
  }
  function updateAR(dt,t){
    for(let i=AR.length-1;i>=0;i--){
      const a=AR[i];let done=false;
      if(a.k==='pool'){
        a.t+=dt;a.tick-=dt;
        if(a.tick<=0){
          a.tick=0.5;
          for(const e of E){if(e.dead)continue;const dx=e.x-a.x,dy=e.y-a.y,rr=a.rad+e.r;if(dx*dx+dy*dy<rr*rr){env.hurt(e,a.dmg,0,0,true,a.owner);e.slowT=t+0.8;}}
        }
        done=a.t>=a.dur;
      }else if(a.k==='well'){
        a.t+=dt;a.tick-=dt;
        const pr2=a.prad*a.prad;
        for(const e of E){
          if(e.dead)continue;
          const dx=a.x-e.x,dy=a.y-e.y,d2=dx*dx+dy*dy;
          if(d2<pr2&&d2>1){
            const d=Math.sqrt(d2),pl=a.pull*(e.boss?0.15:1)*(0.4+0.6*(1-d/a.prad)),m=Math.min(d,pl*dt);
            e.x+=dx/d*m;e.y+=dy/d*m;
          }
        }
        if(a.tick<=0){
          a.tick=0.35;
          for(const e of E){if(e.dead)continue;const dx=e.x-a.x,dy=e.y-a.y,rr=a.rad+e.r;if(dx*dx+dy*dy<rr*rr)env.hurt(e,a.dmg,0,0,true,a.owner);}
        }
        if(a.t>=a.dur){done=true;blast(a.owner,a.x,a.y,a.rad*1.9,a.dmg*2.5,16,false);env.fx('o',a.x,a.y,a.rad*1.9,1);}
      }else if(a.k==='mine'){
        a.fuse-=dt;
        if(a.fuse<=0){done=true;blast(a.owner,a.x,a.y,a.rad,a.dmg,a.kn,false);env.fx('o',a.x,a.y,a.rad,0);}
      }
      if(done){AR[i]=AR[AR.length-1];AR.pop();}
    }
  }
  function update(dt,players){
    const t=env.t();
    for(const p of players){if(!p.dead)updatePlayer(p,dt,t);}
    updatePR(dt);updateRG(dt);updateAR(dt,t);
  }
  function reset(){RG.length=0;AR.length=0;PR.length=0;}

  return{
    update,reset,tryForm,wantForm,RG,AR,
    formKey:formKeyOf,
    formOn,
    /* số hiệu trái biến hình đang bật (1..4), 0 nếu không biến hình */
    formIdx:p=>{const k=formOn(p);return k?FORM_KEYS.indexOf(k)+1:0;},
    speedMul:p=>{const k=formOn(p);return k?WDEF[k].lv[p.w[k].lvl-1].spd:1;},
    takeMul:p=>{const k=formOn(p);return k?WDEF[k].lv[p.w[k].lvl-1].take:1;}
  };
}
