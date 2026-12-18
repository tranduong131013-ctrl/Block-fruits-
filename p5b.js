/* ───────── giao diện: HUD, banner, bảng chọn, vòng đời ván chơi ───────── */
const el={
  timer:$('#timer'),sub:$('#sub'),hpf:$('#hpf'),hpt:$('#hpt'),xpf:$('#xpf'),plvl:$('#plvl'),
  bossBar:$('#bossBar'),bossF:$('#bossF'),edge:$('#edge'),edgeArr:$('#edgeArr'),edgeLbl:$('#edgeLbl'),
  auto:$('#autoBtn'),pause:$('#pauseBtn'),banner:$('#banner'),banT:$('#banT'),banS:$('#banS'),
  slots:$('#slots'),modal:$('#modal'),hudL:$('#hudL'),hudC:$('#hudC'),xp:$('#xp'),
  form:$('#formBtn'),formIco:$('#formIco'),formLbl:$('#formLbl')
};
const last={};
function setText(k,node,v){if(last[k]!==v){last[k]=v;node.textContent=v;}}
function setW(k,node,pct){const v=clamp(pct,0,100).toFixed(1)+'%';if(last[k]!==v){last[k]=v;node.style.width=v;}}
function h(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;}

let banTimer=0;
function banner(title,sub,ms){
  el.banT.textContent=title;el.banS.textContent=sub||'';el.banS.hidden=!sub;
  el.banner.classList.add('show');clearTimeout(banTimer);
  banTimer=setTimeout(()=>el.banner.classList.remove('show'),ms||2500);
}
function updateEdge(){
  const wp=G.wp;
  if(!wp||G.state==='menu'){el.edge.hidden=true;return;}
  const sx=wp.x-camX,sy=wp.y-camY;
  if(sx>26&&sx<VW-26&&sy>26&&sy<VH-26){el.edge.hidden=true;return;}
  const dx=wp.x-G.p.x,dy=wp.y-G.p.y,dist=Math.hypot(dx,dy)||1;
  const vx=sx-VW/2,vy=sy-VH/2;
  const k=Math.min((VW/2-30)/Math.abs(vx||1e-6),(VH/2-34)/Math.abs(vy||1e-6));
  const W=app.clientWidth,H=app.clientHeight;
  const px=clamp((VW/2+vx*k)*PS,86,W-86),py=clamp((VH/2+vy*k)*PS,56,H-86);
  el.edge.hidden=false;el.edge.style.left=px+'px';el.edge.style.top=py+'px';
  el.edgeArr.style.transform='rotate('+Math.atan2(vy,vx)+'rad)';
  setText('edgeLbl',el.edgeLbl,'VÒNG XOÁY · '+Math.round(dist/8)+' m · '+Math.ceil(wp.dur-wp.t)+' s');
}
/* nút BIẾN HÌNH: hiện khi có trái biến hình; vòng quanh nút cho biết thời gian hồi chiêu / còn lại */
let formShown=null;
function updateFormBtn(){
  const p=G.p,k=(p&&p.w&&G.state!=='menu')?ENG.formKey(p):null;
  if(!k){if(formShown!==null){formShown=null;el.form.hidden=true;}return;}
  if(formShown!==k){
    formShown=k;el.form.hidden=false;
    const c=el.formIco.getContext('2d');c.clearRect(0,0,8,8);c.drawImage(ICO[WDEF[k].icon],0,0);
  }
  const w=p.w[k],s=WDEF[k].lv[w.lvl-1];
  let pct,txt,cls;
  if(w.act>0){pct=w.act/s.dur*100;txt=Math.ceil(w.act)+' s';cls='act';}
  else if(w.cd>0){pct=clamp((1-w.cd/s.cd)*100,0,99);txt=Math.ceil(w.cd)+' s';cls='cd';}
  else{pct=100;txt='BIẾN HÌNH';cls='rdy';}
  setText('fl',el.formLbl,txt);
  if(last.fc!==cls){last.fc=cls;el.form.className=cls;}
  const v=Math.round(pct)+'%';if(last.fp!==v){last.fp=v;el.form.style.setProperty('--p',v);}
}
let hudHidden=null;
function updateHUD(){
  const p=G.p,hide=G.state==='menu'||!p;
  if(hide!==hudHidden){hudHidden=hide;for(const n of[el.hudL,el.hudC,el.pause,el.xp,el.slots])n.style.visibility=hide?'hidden':'';}
  if(hide){el.edge.hidden=true;updateFormBtn();return;}
  updateFormBtn();
  setText('timer',el.timer,fmtTime(G.t));
  setText('sub',el.sub,ONL&&ONL.active?ONL.sub():(NARROW?'':'Đảo Hoang · ')+G.kills+' đã diệt · '+G.coins+' xu');
  setText('hpt',el.hpt,Math.ceil(p.hp)+' / '+p.maxHp);
  setW('hpw',el.hpf,p.hp/p.maxHp*100);
  setW('xpw',el.xpf,p.xp/p.need*100);
  setText('lvl',el.plvl,'Nv. '+p.lvl);
  if(G.boss){el.bossBar.hidden=false;setW('bw',el.bossF,G.boss.hp/G.boss.maxHp*100);}else el.bossBar.hidden=true;
  updateEdge();
  if(ONL&&ONL.active)ONL.hud();
}
function updateAutoBtn(){el.auto.textContent='TỰ ĐỘNG: '+(G.auto?'BẬT':'TẮT');el.auto.classList.toggle('on',G.auto);}
function toggleAuto(){G.auto=!G.auto;updateAutoBtn();}

/* ô kỹ năng ở đáy màn hình */
function slotEl(icon,lv,cls){
  const d=h('div','slot '+cls+(lv>=MAXLV?' max':''));d.appendChild(iconCanvas(icon));d.appendChild(h('b',null,String(lv)));return d;
}
function renderSlots(){
  el.slots.replaceChildren();
  const rw=h('div','srow'),rp=h('div','srow');
  for(const k of WKEYS){const w=G.w[k];if(w)rw.appendChild(slotEl(WDEF[k].icon,w.lvl,'w'));}
  for(const k of PKEYS){const l=G.pa[k];if(l)rp.appendChild(slotEl(PDEF[k].icon,l,'p'));}
  if(rw.children.length)el.slots.appendChild(rw);
  if(rp.children.length)el.slots.appendChild(rp);
}

/* bảng chọn */
function showModal(node){el.modal.replaceChildren(node);el.modal.hidden=false;}
function hideModal(){el.modal.hidden=true;el.modal.replaceChildren();}
const BEST_KEY='fruit-survivor-best';
function loadBest(){try{const v=JSON.parse(localStorage.getItem(BEST_KEY)||'null');return v&&typeof v.time==='number'?v:null;}catch(_){return null;}}
function saveBest(){try{const b=loadBest();if(!b||G.t>b.time)localStorage.setItem(BEST_KEY,JSON.stringify({time:Math.floor(G.t),kills:G.kills}));}catch(_){}}
const COARSE=matchMedia('(pointer:coarse)').matches;

function showMenu(){
  G.state='menu';
  const panel=h('div','panel'),best=loadBest();
  panel.append(h('h1',null,'Fruit Survivor'));
  panel.append(h('p',null,'Sống sót 10 phút giữa bầy quái trên Đảo Hoang. Nhân vật tự đánh, bạn lo chạy, nhặt kinh nghiệm và chọn trái năng lực.'));
  panel.append(h('p',null,COARSE?'Chạm và kéo bất kỳ đâu để di chuyển. Nút TỰ ĐỘNG giúp nhân vật tự né và tự nhặt.':'Di chuyển bằng WASD hoặc phím mũi tên. Phím T bật tắt chế độ tự động, phím P tạm dừng.'));
  if(best)panel.append(h('p',null,'Kỷ lục: '+fmtTime(best.time)+' · '+best.kills+' quái'));
  const b=h('button','btn','Bắt đầu');b.type='button';b.addEventListener('click',startRun);
  const row=h('div','row2');row.append(b);
  if(ONL)ONL.menuButton(row);
  panel.append(row);showModal(panel);b.focus();
}
function startRun(){
  E.length=PR.length=PK.length=FX.length=DN.length=PT.length=EB.length=0;
  Object.assign(G,{t:0,kills:0,coins:0,w:{},pa:{},rerolls:2,pending:0,chest:false,chestOpen:false,cards:[],shake:0,wp:null,boss:null,wpIdx:0,bossIdx:0,waveType:null,waveUntil:0,nextWave:TUNE.w0,waveIdx:0,hurtT:0});
  G.autoV={x:0,y:0};G.p=newPlayer();G.p.w=G.w;G.p.pa=G.pa;ENG.reset();G.cam.x=0;G.cam.y=0;
  joy.id=null;joy.on=false;joyEl.hidden=true;
  renderSlots();openCards('start');
}
function buildCards(mode){return buildCardsFor(G.w,G.pa,mode==='start'?'start':(G.chestOpen?'chest':'level'),G.p?G.p.lvl:1);}
function cardInfo(c){
  if(c.kind==='w'){const d=WDEF[c.key];return{name:d.name,icon:d.icon,badge:c.from?'Nv. '+c.from+' → '+c.to:(d.form?'Biến hình':'Mới'),isNew:!c.from,desc:c.from?d.up[c.to-1]:d.desc};}
  if(c.kind==='p'){const d=PDEF[c.key];return{name:d.name,icon:d.icon,badge:c.from?'Nâng cấp':'Mới',isNew:!c.from,desc:d.desc};}
  if(c.kind==='heal')return{name:'Táo Lớn',icon:'heal',badge:'Hồi máu',desc:'Hồi ngay 45% máu.'};
  return{name:'Túi Xu',icon:'coin',badge:'Xu',desc:'+25 xu.'};
}
function openCards(mode){
  G.cardMode=mode;G.state=mode==='start'?'pick':'levelup';
  G.cards=buildCards(mode);renderCards();
}
function renderCards(){
  const mode=G.cardMode,panel=h('div','panel');
  panel.append(h('h1',null,mode==='start'?'Chọn trái khởi đầu':(G.chestOpen?'Rương kho báu!':'Cấp '+G.p.lvl+'!')));
  panel.append(h('p',null,mode==='start'?'Mỗi trái là một kiểu chiến đấu. Bạn sẽ nhặt thêm trái khác khi lên cấp, kể cả trái biến hình ở rương kho báu.':'Chọn một phần thưởng'+(COARSE?'':' (phím 1, 2, 3)')));
  const list=h('div','cards');
  G.cards.forEach((c,i)=>{
    const info=cardInfo(c),b=h('button','card');b.type='button';
    b.append(iconCanvas(info.icon));
    const mid=h('div'),t=h('h3',null,info.name);
    t.append(h('span','badge'+(info.isNew?' new':''),info.badge));
    mid.append(t,h('small',null,info.desc));
    b.append(mid,h('kbd',null,String(i+1)));
    b.addEventListener('click',()=>pickCard(i));
    list.append(b);
  });
  panel.append(list);
  if(mode!=='start'){
    const r=h('button','btn ghost','Đổi lựa chọn ('+G.rerolls+')'+(COARSE?'':' · R'));r.type='button';r.disabled=G.rerolls<=0;
    r.addEventListener('click',reroll);panel.append(r);
  }else{
    const r=h('button','btn ghost','Xem 3 trái khác'+(COARSE?'':' · R'));r.type='button';
    r.addEventListener('click',reroll);panel.append(r);
  }
  showModal(panel);
}
function applyCard(c){
  const p=G.p;
  if(c.kind==='w')G.w[c.key]=Object.assign(G.w[c.key]||newWeapon(c.key),{lvl:c.to});
  else if(c.kind==='p'){G.pa[c.key]=c.to;if(c.key==='vital'){p.maxHp+=20;p.hp=Math.min(p.maxHp,p.hp+20);}}
  else if(c.kind==='heal'){const v=Math.round(p.maxHp*0.45);p.hp=Math.min(p.maxHp,p.hp+v);addDN(p.x,p.y-12,'+'+v,'g',false);}
  else G.coins+=25;
  renderSlots();
}
function pickCard(i){
  if(ONL&&ONL.active)return ONL.pickCard(i);
  const c=G.cards[i];
  if(!c||(G.state!=='levelup'&&G.state!=='pick'))return;
  applyCard(c);hideModal();
  if(G.cardMode==='start'){G.state='play';banner('BẮT ĐẦU!','Chạy, né, và để trái năng lực lo phần còn lại.',2600);return;}
  G.pending=Math.max(0,G.pending-1);G.state='play';
  if(G.pending>0)openLevelUp();
}
function reroll(){
  if(ONL&&ONL.active)return ONL.reroll();
  if(G.state==='pick'&&G.cardMode==='start'){G.cards=buildCards('start');renderCards();return;}
  if(G.rerolls<=0||G.cardMode==='start'||G.state!=='levelup')return;
  G.rerolls--;G.cards=buildCards(G.cardMode);renderCards();
}
function openLevelUp(){G.chestOpen=G.chest;G.chest=false;openCards('level');}

function pauseGame(){
  if(G.state!=='play'||(ONL&&ONL.active))return;
  G.state='paused';joy.id=null;joy.on=false;joyEl.hidden=true;
  const panel=h('div','panel');
  panel.append(h('h1',null,'Tạm dừng'),h('p',null,'Thời gian và quái đều đứng yên.'));
  const b=h('button','btn','Tiếp tục');b.type='button';b.addEventListener('click',resumeGame);
  panel.append(b);showModal(panel);b.focus();
}
function resumeGame(){if(G.state!=='paused')return;hideModal();G.state='play';}
function endRun(win){
  if(G.state==='over')return;
  G.state='over';saveBest();joy.id=null;joy.on=false;joyEl.hidden=true;
  const panel=h('div','panel');
  panel.append(h('h1',null,win?'Sống sót!':'Bạn đã gục'));
  panel.append(h('p',null,win?'Bạn trụ được 10 phút giữa biển quái.':'Bầy quái đã nuốt chửng thuyền trưởng. Thử lại với bộ trái khác.'));
  const st=h('div','stats');
  [['Thời gian',fmtTime(G.t)],['Quái đã diệt',String(G.kills)],['Cấp độ',String(G.p.lvl)],['Xu thu được',String(G.coins)]].forEach(([k,v])=>{
    const s=h('div','stat');s.append(h('b',null,v),h('span',null,k));st.append(s);
  });
  panel.append(st);
  const b=h('button','btn',win?'Chơi lại':'Thử lại');b.type='button';b.addEventListener('click',startRun);panel.append(b);
  setTimeout(()=>{if(G.state==='over'){showModal(panel);b.focus();}},700);
}

/* phím tắt và nút */
addEventListener('keydown',e=>{
  const k=e.key.toLowerCase();
  if(k.startsWith('arrow'))e.preventDefault();
  if(e.repeat&&k!=='w'&&k!=='a'&&k!=='s'&&k!=='d'&&!k.startsWith('arrow'))return;
  keys.add(k);
  if(G.state==='levelup'||G.state==='pick'){
    if(k==='1'||k==='2'||k==='3')pickCard(+k-1);else if(k==='r')reroll();
    return;
  }
  if((k===' '||k==='f')&&G.state==='play'){e.preventDefault();doForm();return;}
  if(k==='p'||k==='escape'){if(ONL&&ONL.active)ONL.menu();else if(G.state==='play')pauseGame();else if(G.state==='paused')resumeGame();}
  else if(k==='t'&&(G.state==='play'||G.state==='paused'||G.state==='netmenu'))toggleAuto();
});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
el.auto.addEventListener('click',()=>{toggleAuto();el.auto.blur();});
el.form.addEventListener('click',()=>{doForm();el.form.blur();});
el.pause.addEventListener('click',()=>{el.pause.blur();if(ONL&&ONL.active)ONL.menu();else if(G.state==='play')pauseGame();else if(G.state==='paused')resumeGame();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseGame();});

/* vòng lặp chính */
let lastT=performance.now();
function frame(now){
  const dt=Math.min(0.05,(now-lastT)/1000||0);lastT=now;
  if(ONL&&ONL.active)ONL.tick(dt);
  else if(G.state==='play')update(dt);
  render();updateHUD();
  requestAnimationFrame(frame);
}
