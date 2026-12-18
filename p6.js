/* ───────── chơi online: kết nối máy chủ, sảnh phòng, đồng bộ và vẽ đồng đội ─────────
   Máy chủ giữ toàn bộ thế giới (quái, đạn, vật phẩm, boss). Máy bạn chỉ:
   - gửi vị trí của mình (20 lần/giây) và lựa chọn thẻ,
   - nhận ảnh chụp thế giới (15 lần/giây), nội suy cho mượt rồi vẽ bằng chính bộ vẽ của chế độ một người. */
const CAN_ONLINE=/^https?:$/.test(location.protocol);
const NTYPES=['crab','jelly','skel','ghost','kraken'];
const PKN=['gem','coin','heart','chest'];
const EMO=['👋','👍','❤️','🆘'];
const FXC=new Set(['b','q','z','o','m','l','c','a','f']);   // mã hiệu ứng máy chủ gửi (xem fruits.js)
const NAME_KEY='fruit-survivor-name';
const PSPR=[SPR.player];
for(const m of[{b:'r'},{b:'l'},{b:'p'}])PSPR.push(mk(recolor(PLAYER_ROWS,m)));

const ONCSS=`
.btn.alt{background:var(--lagoon);color:#04211e;box-shadow:0 3px 0 #1d8f83}
.btn.alt:active{box-shadow:0 1px 0 #1d8f83}
.btn[disabled]{opacity:.55;cursor:default}
.inp{display:block;width:100%;padding:9px 12px;margin:0 0 10px;border-radius:10px;border:2px solid var(--reef);background:#08182a;color:var(--foam);font:inherit;font-size:16px;text-align:center;-webkit-user-select:text;user-select:text}
.inp:focus{outline:none;border-color:var(--gold)}
.neterr{min-height:1.3em;color:var(--coral)!important;font-weight:700}
.neterr.ok{color:var(--lagoon)!important}
.stack{display:grid;gap:8px;margin:10px 0 6px}
.stack .btn{width:100%}
.joinrow{display:grid;grid-template-columns:1fr auto;gap:8px;align-items:stretch}
.joinrow .inp{margin:0;text-transform:uppercase;letter-spacing:.3em;text-indent:.3em}
.code{display:inline-block;margin:2px 0 4px;padding:0 14px;border:2px dashed var(--reef);border-radius:12px;font-size:clamp(30px,8vw,42px);font-weight:800;letter-spacing:.2em;text-indent:.2em;color:var(--foam)}
.plist{display:grid;gap:6px;margin:8px 0 10px;text-align:left}
.prow{display:grid;grid-template-columns:12px 1fr auto auto;gap:8px;align-items:center;padding:6px 10px;border-radius:10px;background:#0f2538;border:2px solid var(--reef);font-weight:700;font-size:14px}
.prow.me{border-color:var(--gold)}
.prow b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.prow canvas{width:24px;height:24px;image-rendering:crisp-edges;image-rendering:pixelated}
.dot{width:12px;height:12px;border-radius:50%;flex:none}
.chip{font-size:11px;font-weight:800;padding:0 8px;border-radius:99px;background:#2d5470;line-height:18px;white-space:nowrap}
.chip.ok{background:#2f8a4a}.chip.host{background:var(--gold);color:#2a1a00}
.pick3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:4px 0 10px}
.pk{display:grid;justify-items:center;align-content:start;gap:3px;padding:7px 2px;border-radius:12px;border:2px solid var(--reef);background:#0f2538;font-size:12px;font-weight:700}
.pk canvas{width:34px;height:34px;padding:5px;border-radius:9px;background:#08182a;image-rendering:crisp-edges;image-rendering:pixelated}
.pk.on{border-color:var(--gold);background:#12304a}
.lbl{margin:8px 0 4px;font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--mist);text-align:left}
.tbl{width:100%;border-collapse:collapse;font-size:13px;margin:4px 0 10px}
.tbl th{font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:var(--mist);font-weight:700;text-align:left;padding:4px 6px}
.tbl td{padding:5px 6px;border-top:1px solid var(--reef);text-align:left;font-variant-numeric:tabular-nums}
.tbl .n{text-align:right}.tbl tr.me td{color:var(--gold);font-weight:800}
.tbl .nm{max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.panel p.sm{font-size:12px}
#tags{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.ntag{position:absolute;left:0;top:0;display:flex;flex-direction:column;align-items:center;white-space:nowrap;font-weight:800;font-size:11px;line-height:1.1;text-shadow:0 1px 0 #000,0 0 4px #000;will-change:transform}
.ntag i{font-style:normal;font-size:18px;line-height:1.1}
#roster{display:grid;gap:3px;margin-top:2px}
.rst{display:flex;align-items:center;gap:5px;font-size:11px;font-weight:700;text-shadow:0 1px 0 #000}
.rst .dot{width:8px;height:8px}
.rst b{max-width:62px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700}
.rst .mini{width:34px;height:5px;border-radius:3px;background:rgba(2,8,14,.72);overflow:hidden;flex:none}
.rst .mini i{display:block;height:100%;width:100%;background:var(--coral)}
.rst em{font-style:normal;font-size:10px;color:var(--mist)}
.tmk{position:absolute;left:0;top:0;pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:2px}
.tmk .arr{width:0;height:0;border-left:16px solid currentColor;border-top:10px solid transparent;border-bottom:10px solid transparent;transform-origin:35% 50%;filter:drop-shadow(0 0 3px #000)}
.tmk span{font-size:10px;font-weight:800;white-space:nowrap;color:currentColor;text-shadow:0 1px 0 #000,0 0 5px #000}
#spec{position:absolute;left:50%;bottom:100px;transform:translateX(-50%);width:min(88vw,330px);text-align:center;pointer-events:none;padding:8px 12px;border-radius:12px;background:rgba(40,10,24,.86);border:2px solid var(--coral)}
#spec b{display:block;font-size:15px;color:var(--foam)}
#spec small{display:block;margin-top:2px;font-size:11px;color:var(--mist)}
#spec .bar{height:6px;margin-top:6px;border-radius:4px;background:rgba(0,0,0,.5);overflow:hidden}
#spec .bar i{display:block;height:100%;width:0;background:var(--lagoon)}
#emoBtn{position:absolute;right:10px;top:60px;width:38px;height:38px;padding:0;border-radius:10px;border:2px solid var(--reef);background:rgba(4,12,20,.72);font-size:18px;line-height:1}
#emoRow{position:absolute;right:56px;top:60px;display:flex;gap:6px}
#emoRow button{width:38px;height:38px;padding:0;border-radius:10px;border:2px solid var(--reef);background:rgba(4,12,20,.86);font-size:20px;line-height:1}
#net{position:absolute;left:10px;bottom:6px;font-size:10px;font-weight:700;color:var(--mist);pointer-events:none;text-shadow:0 1px 0 #000}
@media (min-width:700px),(orientation:landscape) and (max-height:560px){
  .lobbyp{width:min(640px,100%)}
  .lobby{display:grid;grid-template-columns:1fr 1fr;gap:0 16px;align-items:start}
  .lobby .row2{justify-content:flex-start}
  .lobby p.sm{text-align:left}
  .lobby .code{margin-top:0}
}
@media (orientation:landscape) and (max-height:560px){
  #net{bottom:3px}
  #spec{bottom:84px}
  .lobbyp{padding:8px 14px}
  .lobbyp h1{font-size:26px}
  .lobbyp>p{margin:0 0 6px;font-size:12px}
  .lobby .code{font-size:30px;margin:0 0 4px}
  .lobby .plist{margin:6px 0 0;gap:4px}
  .lobby .prow{padding:3px 8px}
  .lobby .lbl{margin:0 0 4px}
  .lobby .pick3{margin:0 0 8px}
  .pick3{grid-template-columns:repeat(6,1fr);gap:4px}
  .lobby .pk{padding:4px 1px;font-size:10px}
  .lobby .pk canvas{width:28px;height:28px;padding:3px}
  .lobby .btn{min-width:0;padding:6px 14px;font-size:15px}
  .lobby .share .btn{font-size:12px;padding:3px 10px}
  .lobby p.sm{margin:6px 0 0}
  .lobby .neterr{min-height:0}
}
@media (max-height:360px){
  .lobbyp{padding:6px 12px}
  .lobbyp>p{display:none}
  .lobbyp h1{font-size:22px;margin-bottom:4px}
  .lobby .code{font-size:24px}
  .lobby .prow{padding:2px 8px;font-size:13px}
  .lobby .prow canvas{width:18px;height:18px}
  .lobby .plist{gap:3px;margin-top:4px}
  .lobby .pk canvas{width:26px;height:26px;padding:3px}
  .lobby .pk{font-size:11px}
  .lobby p.sm{font-size:11px}
}
`;
{const s=document.createElement('style');s.textContent=ONCSS;document.head.appendChild(s);}
const tagsEl=h('div');tagsEl.id='tags';$('#vig').after(tagsEl);
const rosterEl=h('div');rosterEl.id='roster';rosterEl.hidden=true;$('#hudL').append(rosterEl);
const specEl=h('div');specEl.id='spec';specEl.hidden=true;
specEl.innerHTML='<b>Bạn đã gục</b><small>Đồng đội đứng cạnh bia mộ 3 giây để cứu bạn. Bạn đang xem camera của họ.</small><div class="bar"><i></i></div>';
const specBar=$('i',specEl);
const netEl=h('div');netEl.id='net';netEl.hidden=true;
const emoBtn=h('button',null,'😀');emoBtn.id='emoBtn';emoBtn.type='button';emoBtn.hidden=true;emoBtn.setAttribute('aria-label','Biểu cảm');
const emoRow=h('div');emoRow.id='emoRow';emoRow.hidden=true;
EMO.forEach((e,i)=>{const b=h('button',null,e);b.type='button';b.addEventListener('click',()=>{sendEmote(i);emoRow.hidden=true;b.blur();});emoRow.append(b);});
emoBtn.addEventListener('click',()=>{emoRow.hidden=!emoRow.hidden;emoBtn.blur();});
el.modal.before(specEl,netEl,emoBtn,emoRow);

/* ───────── trạng thái mạng và ván chơi ───────── */
const NET={ws:null,open:false,ready:false,id:'',name:'',online:0,rooms:0,lobby:null,rtt:0,wantRoom:'',screen:''};
const RUN={formT:0,on:false,you:'',players:[],idx:0,snaps:[],off:0,hasOff:false,rt:-1,delay:0.15,stKey:'',first:true,sendT:0,lx:0,ly:0,deadline:0,cardsAt:0,cdEl:null,rrWait:false,emote:-1,fa:-1,myKills:0};
const OTH=[],OPM=new Map(),EM=new Map();
let emGen=0,pingTimer=0,rzTimer=0,myTag=null;

const nameOf=id=>{const p=RUN.players.find(q=>q.id===id);return p?p.name:'Đồng đội';};
const colorOf=id=>{const i=RUN.players.findIndex(q=>q.id===id);return PCOL[(i<0?0:i)%4];};
function btn(text,cls,fn){const b=h('button',cls,text);b.type='button';b.addEventListener('click',fn);return b;}
function panelNet(title,sub){const p=h('div','panel');p.append(h('h1',null,title));if(sub)p.append(h('p',null,sub));return p;}
const errLine=()=>h('p','neterr','');
function say(msg,ok){const n=$('.neterr',el.modal);if(n){n.textContent=msg;n.classList.toggle('ok',!!ok);}}
const fmtN=n=>{n=Math.round(n||0);return n>=10000?(n/1000).toFixed(1)+'k':String(n);};
function loadName(){try{return localStorage.getItem(NAME_KEY)||'';}catch(_){return'';}}
function saveName(n){try{localStorage.setItem(NAME_KEY,n);}catch(_){}}
function cleanName(s){return String(s||'').replace(/[^\p{L}\p{M}\p{N} _.\-]/gu,'').replace(/\s+/g,' ').trim().slice(0,12);}
function send(o){const ws=NET.ws;if(ws&&ws.readyState===1)ws.send(JSON.stringify(o));}
function sendEmote(k){if(RUN.on&&!G.p.dead)send({t:'emote',k});}

/* ───────── kết nối ───────── */
function connect(){
  disconnect();
  let ws;
  try{ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws');}
  catch(_){down('Không mở được kết nối tới máy chủ.','Không kết nối được');return;}
  ws.binaryType='arraybuffer';NET.ws=ws;
  ws.onopen=()=>{
    if(NET.ws!==ws)return;
    NET.open=true;send({t:'hello',name:NET.name});send({t:'view',w:VW,h:VH});
    clearInterval(pingTimer);pingTimer=setInterval(()=>send({t:'ping',n:Date.now()}),4000);
  };
  ws.onmessage=ev=>{
    if(NET.ws!==ws)return;
    if(typeof ev.data==='string'){let m;try{m=JSON.parse(ev.data);}catch(_){return;}if(m&&m.t)onMsg(m);}
    else onBin(ev.data);
  };
  ws.onclose=()=>{
    if(NET.ws!==ws)return;
    const was=NET.open;NET.ws=null;NET.open=false;NET.ready=false;clearInterval(pingTimer);
    down(was?'Kết nối tới máy chủ đã bị ngắt. Có thể mạng yếu hoặc máy chủ vừa khởi động lại.':'Không kết nối được tới máy chủ. Kiểm tra mạng rồi thử lại.',was?'Mất kết nối':'Không kết nối được');
  };
  ws.onerror=()=>{};
}
function disconnect(){
  const ws=NET.ws;NET.ws=null;NET.open=false;NET.ready=false;clearInterval(pingTimer);
  if(ws){try{ws.close();}catch(_){}}
}
function down(msg,title){
  if(RUN.on)endLocal();
  NET.lobby=null;NET.screen='down';
  const p=panelNet(title||'Mất kết nối',msg);
  const st=h('div','stack');
  st.append(btn('Thử lại','btn',showOnlineMenu),btn('Về menu','btn ghost',()=>{NET.wantRoom='';showMenu();}));
  p.append(st);showModal(p);
}

function onMsg(m){
  switch(m.t){
    case'welcome':
      NET.id=m.id;NET.name=m.name;NET.online=m.online;NET.rooms=m.rooms;NET.ready=true;saveName(NET.name);
      if(NET.wantRoom){const c=NET.wantRoom;NET.wantRoom='';send({t:'join',code:c});showWait('Đang vào phòng '+c+'…');}
      else showChoose();
      break;
    case'lobby':
      NET.lobby=m;
      if(!RUN.on&&(NET.screen==='lobby'||NET.screen==='choose'||NET.screen==='wait'))showLobby();
      break;
    case'left':NET.lobby=null;if(!RUN.on&&NET.screen!=='choose'&&NET.screen!=='over'&&NET.screen!=='board')showChoose();break;
    case'err':netError(m.m);break;
    case'go':beginRun(m);break;
    case'cards':onCards(m);break;
    case'over':onOver(m);break;
    case'pong':NET.rtt=Math.max(0,Date.now()-m.n);break;
  }
}
function netError(m){
  if(NET.screen==='wait')showChoose();
  if($('.neterr',el.modal))say(m,false);else banner(m,'',2600);
}

/* ───────── các màn hình: kết nối, chọn phòng, sảnh, kết quả, bảng xếp hạng ───────── */
function openOnline(){if(NET.ready&&NET.open)showChoose();else showOnlineMenu();}
function showOnlineMenu(){
  NET.screen='connect';G.state='menu';
  const p=panelNet('Chơi online','Chơi chung 2–4 người, cứu nhau khi gục và lên bảng xếp hạng của máy chủ.');
  if(NET.wantRoom)p.append(h('p','sm','Bạn được mời vào phòng '+NET.wantRoom+'. Nhập tên rồi bấm nút bên dưới.'));
  const inp=document.createElement('input');inp.className='inp';inp.maxLength=12;inp.placeholder='Tên của bạn (tối đa 12 ký tự)';
  inp.autocomplete='off';inp.spellcheck=false;inp.setAttribute('aria-label','Tên của bạn');inp.value=NET.name||loadName();
  const err=errLine();
  const go=btn(NET.wantRoom?'Vào phòng '+NET.wantRoom:'Kết nối','btn',()=>{
    NET.name=cleanName(inp.value);saveName(NET.name);
    err.textContent='Đang kết nối…';err.classList.add('ok');go.disabled=true;connect();
  });
  inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')go.click();});
  inp.addEventListener('keyup',e=>e.stopPropagation());
  const row=h('div','row2');
  row.append(go,btn('Về menu','btn ghost',()=>{disconnect();NET.wantRoom='';showMenu();}));
  p.append(inp,err,row);showModal(p);
}
function showWait(text){
  NET.screen='wait';
  const p=panelNet(text,'');p.append(errLine());showModal(p);
}
function showChoose(){
  NET.screen='choose';G.state='menu';
  const p=panelNet('Chơi online','Xin chào '+NET.name+'! Máy chủ đang có '+NET.online+' người và '+NET.rooms+' phòng.');
  const st=h('div','stack');
  st.append(btn('Ghép nhanh','btn',()=>{send({t:'quick'});showWait('Đang tìm phòng…');}));
  st.append(btn('Tạo phòng riêng','btn alt',()=>{send({t:'create'});showWait('Đang tạo phòng…');}));
  p.append(st);
  p.append(h('div','lbl','Có mã phòng của bạn bè?'));
  const jr=h('div','joinrow');
  const ci=document.createElement('input');ci.className='inp';ci.maxLength=4;ci.placeholder='MÃ';ci.autocomplete='off';ci.spellcheck=false;
  ci.setAttribute('autocapitalize','characters');ci.setAttribute('aria-label','Mã phòng');
  const doJoin=()=>{const c=ci.value.toUpperCase().replace(/[^A-Z0-9]/g,'');if(c.length<4){say('Mã phòng gồm 4 ký tự.',false);return;}send({t:'join',code:c});showWait('Đang vào phòng '+c+'…');};
  ci.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')doJoin();});
  ci.addEventListener('keyup',e=>e.stopPropagation());
  jr.append(ci,btn('Vào phòng','btn',doJoin));
  p.append(jr,errLine());
  const row=h('div','row2');
  row.append(btn('Bảng xếp hạng','btn ghost',()=>showBoard(showChoose)),btn('Về menu','btn ghost',()=>{disconnect();showMenu();}));
  p.append(row);showModal(p);
}
function copyText(t,okMsg){
  const done=()=>say(okMsg,true);
  const fb=()=>{
    const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;left:-999px;top:0';document.body.appendChild(a);a.select();
    let ok=false;try{ok=document.execCommand('copy');}catch(_){}a.remove();
    if(ok)done();else say('Không sao chép được, hãy tự ghi lại: '+t,false);
  };
  try{if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(t).then(done,fb);return;}}catch(_){}
  fb();
}
function shareRoom(code){
  const url=location.origin+'/?room='+code;
  if(navigator.share){navigator.share({title:'Fruit Survivor',text:'Vào phòng '+code+' chơi Fruit Survivor cùng mình!',url}).catch(()=>{});}
  else copyText(url,'Đã sao chép đường dẫn mời. Dán cho bạn bè nhé!');
}
function showLobby(){
  const m=NET.lobby;if(!m){showChoose();return;}
  NET.screen='lobby';G.state='menu';
  const me=m.players.find(q=>q.id===NET.id)||{},host=m.host===NET.id;
  const p=panelNet('Phòng chơi',m.pub?'Phòng công khai: ai bấm Ghép nhanh cũng có thể vào.':'Gửi mã hoặc đường dẫn này cho bạn bè để cùng vào.');
  p.classList.add('lobbyp');
  const grid=h('div','lobby'),L=h('div'),R=h('div');grid.append(L,R);
  L.append(h('div','code',m.code));
  const sh=h('div','row2 share');
  sh.append(btn('Sao chép mã','btn ghost',()=>copyText(m.code,'Đã sao chép mã phòng.')),btn('Gửi lời mời','btn ghost',()=>shareRoom(m.code)));
  L.append(sh);
  const list=h('div','plist');
  m.players.forEach((q,i)=>{
    const r=h('div','prow'+(q.id===NET.id?' me':''));
    const d=h('i','dot');d.style.background=PCOL[i%4];
    r.append(d,h('b',null,q.name),iconCanvas(q.starter));
    r.append(q.id===m.host?h('span','chip host','Chủ phòng'):h('span','chip'+(q.ready?' ok':''),q.ready?'Sẵn sàng':'Đang chọn'));
    list.append(r);
  });
  L.append(list);
  R.append(h('div','lbl','Trái khởi đầu của bạn'));
  const pk=h('div','pick3');
  for(const k of STARTERS){
    const b=h('button','pk'+(me.starter===k?' on':''));b.type='button';
    b.append(iconCanvas(WDEF[k].icon),h('span',null,WDEF[k].short));
    b.addEventListener('click',()=>send({t:'starter',k}));pk.append(b);
  }
  R.append(pk);
  const nReady=m.players.filter(q=>q.ready||q.id===m.host).length;
  const row=h('div','row2');
  if(!host)row.append(btn(me.ready?'Huỷ sẵn sàng':'Sẵn sàng','btn'+(me.ready?' ghost':' alt'),()=>send({t:'ready',r:!me.ready})));
  if(host)row.append(btn('Bắt đầu ('+nReady+'/'+m.players.length+' sẵn sàng)','btn',()=>send({t:'start'})));
  row.append(btn('Rời phòng','btn ghost',()=>send({t:'leave'})));
  R.append(row);
  R.append(h('p','sm',host?'Bạn là chủ phòng nên bấm Bắt đầu khi mọi người đã sẵn sàng. Chơi một mình trong phòng vẫn được tính vào bảng xếp hạng.':'Chờ chủ phòng bấm Bắt đầu. Khi đồng đội gục, hãy chạy tới bia mộ và đứng cạnh 3 giây để cứu họ.'));
  R.append(errLine());
  p.append(grid);
  showModal(p);
}
function showOver(m){
  NET.screen='over';
  const win=!!m.win;
  const p=panelNet(win?'Cả đội sống sót!':'Cả đội đã gục',win?'Các bạn đã trụ được 10 phút giữa biển quái.':'Trụ được '+fmtTime(m.time)+' · cả đội hạ '+m.kills+' quái.');
  const t=h('table','tbl'),hd=h('tr');
  for(const c of['Thuyền viên','Cấp','Quái','Sát thương','Kết quả'])hd.append(h('th',c==='Thuyền viên'||c==='Kết quả'?null:'n',c));
  t.append(hd);
  m.players.forEach(q=>{
    const r=h('tr',q.id===NET.id?'me':null),nm=h('td','nm',q.name);
    r.append(nm,h('td','n',String(q.lvl)),h('td','n',String(q.kills)),h('td','n',fmtN(q.dmg)),h('td',null,q.dead?'☠ '+fmtTime(q.surv):'✔ sống sót'));
    t.append(r);
  });
  p.append(t);
  p.append(h('p',null,m.rank>0?'Thành tích của bạn đứng hạng '+m.rank+' trên bảng xếp hạng máy chủ.':'Lần này chưa lọt top 50 của bảng xếp hạng.'));
  const row=h('div','row2');
  row.append(btn('Về phòng','btn',()=>{if(NET.lobby)showLobby();else showChoose();}),btn('Bảng xếp hạng','btn ghost',()=>showBoard(()=>showOver(m))));
  p.append(row);showModal(p);
}
function showBoard(back){
  NET.screen='board';
  const p=panelNet('Bảng xếp hạng','Thời gian sống sót lâu nhất trên máy chủ này.');
  const box=h('div');box.append(h('p',null,'Đang tải…'));
  p.append(box,btn('Quay lại','btn',back));showModal(p);
  fetch('/api/leaderboard',{cache:'no-store'}).then(r=>r.json()).then(d=>{
    if(NET.screen!=='board')return;
    box.replaceChildren();
    if(!d.list||!d.list.length){box.append(h('p',null,'Chưa có ai trên bảng. Hãy là người đầu tiên!'));return;}
    const t=h('table','tbl'),hd=h('tr');
    ['#','Tên','Thời gian','Quái','Cấp','Đội'].forEach((c,i)=>hd.append(h('th',i>=2?'n':null,c)));
    t.append(hd);
    d.list.forEach((e,i)=>{
      const r=h('tr',e.name===NET.name?'me':null);
      r.append(h('td',null,String(i+1)),h('td','nm',e.name),h('td','n',fmtTime(e.time)+(e.win?' ★':'')),h('td','n',String(e.kills)),h('td','n',String(e.lvl)),h('td','n',String(e.party)));
      t.append(r);
    });
    box.append(t);
  }).catch(()=>{if(NET.screen==='board'){box.replaceChildren(h('p','neterr','Không tải được bảng xếp hạng.'));}});
}

/* ───────── bắt đầu và kết thúc ván ───────── */
function makeTag(ci){
  const d=h('div','ntag');d.style.color=PCOL[ci%4];d.hidden=true;
  const e=h('i');e.hidden=true;d.append(e,h('span'));tagsEl.append(d);return d;
}
function makeMk(ci){
  const d=h('div','tmk');d.style.color=PCOL[ci%4];d.hidden=true;
  d.append(h('i','arr'),h('span'));el.modal.before(d);return d;
}
function addOther(id){
  const i=RUN.players.findIndex(q=>q.id===id),ci=i<0?OTH.length+1:i;
  const o={id,name:nameOf(id),ci,other:true,spr:PSPR[ci%4],fi:0,x:0,y:0,hp:100,face:1,dead:false,busy:false,inv:0,invf:false,flash:0,anim:0,rv:0,fa:-1,fl:0,ll:0,em:-1,lvl:1,
    tag:makeTag(ci),mk:makeMk(ci),row:null,_t:'',_e:'',_l:'',_w:''};
  const r=h('div','rst'),d=h('i','dot'),mini=h('span','mini'),bar=h('i'),st=h('em');
  d.style.background=PCOL[ci%4];mini.append(bar);r.append(d,h('b',null,o.name),mini,st);rosterEl.append(r);
  o.row={r,bar,st};
  OPM.set(id,o);OTH.push(o);return o;
}
function removeOther(o){
  OPM.delete(o.id);o.tag.remove();o.mk.remove();o.row.r.remove();
  if(RUN.on)banner(o.name+' đã rời trận','',2000);
}
function beginRun(m){
  RUN.on=true;ONL.active=true;RUN.you=m.you;RUN.players=m.players;
  RUN.idx=Math.max(0,m.players.findIndex(q=>q.id===m.you));
  RUN.snaps.length=0;RUN.hasOff=false;RUN.rt=-1;RUN.delay=0.15;RUN.stKey='';RUN.first=true;RUN.sendT=0;RUN.rrWait=false;RUN.emote=-1;RUN.fa=-1;RUN.cdEl=null;
  for(const o of OTH){o.tag.remove();o.mk.remove();}
  EM.clear();OPM.clear();OTH.length=0;rosterEl.replaceChildren();
  m.players.forEach(q=>{if(q.id!==m.you)addOther(q.id);});
  E.length=PR.length=PK.length=FX.length=DN.length=PT.length=EB.length=0;
  Object.assign(G,{t:0,kills:0,coins:0,w:{},pa:{},rerolls:2,pending:0,chest:false,chestOpen:false,cards:[],shake:0,wp:null,boss:null,hurtT:0});
  G.autoV={x:0,y:0};
  const p=G.p=newPlayer();p.w=G.w;p.pa=G.pa;p.spr=PSPR[RUN.idx%4];p.ci=RUN.idx;p.dead=false;p.rv=0;p.inv=1.5;p.other=false;
  const a=RUN.idx*TAU/4;p.x=RUN.idx?Math.cos(a)*26:0;p.y=RUN.idx?Math.sin(a)*26:0;G.cam.x=p.x;G.cam.y=p.y;
  RUN.lx=p.x;RUN.ly=p.y;
  if(!myTag)myTag=makeTag(0);
  myTag.style.color=PCOL[RUN.idx%4];
  joy.id=null;joy.on=false;joyEl.hidden=true;
  $('#pname').textContent=NET.name;
  rosterEl.hidden=!OTH.length;emoBtn.hidden=false;emoRow.hidden=true;netEl.hidden=false;specEl.hidden=true;
  G.state='play';hideModal();renderSlots();updateAutoBtn();
  banner('BẮT ĐẦU!',OTH.length?'Đồng đội gục? Đứng cạnh bia mộ 3 giây để cứu họ.':'Bạn chơi một mình trong phòng này.',3200);
  send({t:'view',w:VW,h:VH});
}
function endLocal(){
  RUN.on=false;ONL.active=false;RUN.snaps.length=0;RUN.cdEl=null;
  for(const o of OTH){o.tag.remove();o.mk.remove();}
  OTH.length=0;OPM.clear();EM.clear();rosterEl.replaceChildren();rosterEl.hidden=true;
  if(myTag)myTag.hidden=true;
  emoBtn.hidden=true;emoRow.hidden=true;netEl.hidden=true;specEl.hidden=true;
  E.length=PR.length=PK.length=FX.length=DN.length=PT.length=EB.length=0;G.wp=null;G.boss=null;
  $('#pname').textContent='Thuyền trưởng';
  joy.id=null;joy.on=false;joyEl.hidden=true;
  G.state='menu';hideModal();
}
function onOver(m){if(!RUN.on)return;endLocal();showOver(m);}
function leaveRun(){send({t:'leave'});endLocal();NET.lobby=null;showChoose();}

/* thẻ lên cấp do máy chủ gửi (cùng định dạng với bản một người) */
function onCards(m){
  if(!RUN.on)return;
  G.cards=m.cards;G.rerolls=m.rerolls;G.cardMode='level';G.chestOpen=m.mode==='chest';G.p.lvl=m.lvl;
  RUN.deadline=performance.now()/1000+m.secs;RUN.cardsAt=performance.now()/1000;RUN.rrWait=false;
  G.state='levelup';joy.id=null;joy.on=false;joyEl.hidden=true;
  renderCards();
  const panel=el.modal.firstChild;
  if(panel){RUN.cdEl=h('p','sm','');panel.append(RUN.cdEl);last.cd=null;updateCountdown();}
}
function updateCountdown(){
  if(G.state!=='levelup'||!RUN.cdEl)return;
  const s=Math.max(0,Math.ceil(RUN.deadline-performance.now()/1000));
  setText('cd',RUN.cdEl,'Tự chọn ngẫu nhiên sau '+s+' giây. Trận vẫn chạy nhưng bạn được bảo vệ trong lúc chọn.');
}

/* ───────── nhận dữ liệu thế giới ───────── */
function onBin(ab){
  if(!RUN.on)return;
  let s;try{s=Codec.decode(ab);}catch(_){return;}
  if(!s||!s.head||!s.head.me)return;
  const nowS=performance.now()/1000,T=s.head.T,o=T-nowS;
  if(!RUN.hasOff||Math.abs(o-RUN.off)>0.5){RUN.off=o;RUN.hasOff=true;RUN.rt=-1;}
  else RUN.off+=(o-RUN.off)*0.03;
  const sn=RUN.snaps;
  if(sn.length&&T<=sn[sn.length-1].T)return;
  s.T=T;s.evDone=false;s.ei=null;s.pi=null;
  sn.push(s);if(sn.length>14)sn.shift();
  applyHead(s.head);
}
function applyStats(st){
  const p=G.p;p.maxHp=st.mh;p.lvl=st.lv;p.need=st.nd;G.rerolls=st.rr;RUN.myKills=st.k;
  const key=JSON.stringify([st.w,st.pa]);
  G.w={};for(const k in st.w)G.w[k]={lvl:st.w[k],cd:0};
  G.pa=Object.assign({},st.pa);p.w=G.w;p.pa=G.pa;
  if(key!==RUN.stKey){RUN.stKey=key;renderSlots();}
}
function applyHead(head){
  const p=G.p,me=head.me;
  p.hp=me.hp;p.xp=me.xp;p.dead=!!me.dead;p.rv=me.rv;
  RUN.emote=me.em;
  if(head.st)applyStats(head.st);
  { const fk=ENG.formKey(p);if(fk&&me.fm){const w=G.w[fk];w.act=me.fm[0];w.cd=me.fm[1];} }
  if(RUN.first){p.x=me.x;p.y=me.y;G.cam.x=p.x;G.cam.y=p.y;RUN.first=false;}
  else if(p.dead){p.x=me.x;p.y=me.y;}
  else if(Math.hypot(me.x-p.x,me.y-p.y)>100){p.x=me.x;p.y=me.y;}
  G.kills=head.K;G.coins=head.C;
  G.boss=head.bs?{hp:head.bs[0],maxHp:head.bs[1]}:null;
  if(head.wp){const w=head.wp;G.wp={x:w[0],y:w[1],r:w[2],t:w[3],dur:w[4],b:w[3],t0:head.T};}else G.wp=null;
  if(head.m)for(const v of head.m)if(v[0]==='ban')banner(v[1],v[2],v[3]);
  /* hết giờ chọn thẻ: máy chủ đã tự chọn thay, đóng bảng */
  if(G.state==='levelup'&&!me.busy&&performance.now()/1000-RUN.cardsAt>0.3){hideModal();G.state='play';RUN.cdEl=null;banner('Hết giờ chọn','Đã chọn ngẫu nhiên giúp bạn.',1800);}
}

/* sự kiện (số sát thương, quái chết, sét, sóng...) phát đúng lúc ảnh chụp tương ứng được vẽ */
function fireEvents(s){
  const head=s.head,cx=head.c[0],cy=head.c[1],stale=RUN.rt-s.T>1,p=G.p;
  for(const v of head.ev){
    const k=v[0];
    if(k==='ban'){banner(v[1],v[2],v[3]);continue;}
    const x=v[1]+cx,y=v[2]+cy;
    if(k==='h'){if(!stale)addDN(x,y,v[3],v[4]?'o':'w',!!v[4]);}
    else if(k==='k'){burst(x,y,v[3]?26:5,v[3]?'#b77cff':'#eaf5f2');if(v[3]&&!REDUCED)G.shake=Math.max(G.shake,8);}
    else if(FXC.has(k)){if(!stale||k==='f')spawnFx(k,x,y,v[3],v[4],v[5],v[6]);}
    else if(k==='s'){FX.push({k:'splash',x,y,t:0,dur:0.6});if(!REDUCED)G.shake=Math.max(G.shake,6);}
    else if(k==='g')addDN(x,y,'+'+v[3],'g',false);
    else if(k==='pd'){
      addDN(x,y,'-'+v[3],'r',false);
      if(v[4]===RUN.you){p.inv=0.55;p.flash=0.18;if(!REDUCED)G.shake=Math.max(G.shake,5);}
      else{const o=OPM.get(v[4]);if(o)o.flash=0.18;}
    }
    else if(k==='dead'){
      burst(x,y,14,'#8aa6b6');
      if(v[3]!==RUN.you)banner(nameOf(v[3]).toUpperCase()+' ĐÃ GỤC','Chạy tới bia mộ và đứng cạnh 3 giây để cứu!',3600);
    }
    else if(k==='rv'){
      burst(x,y,20,'#6fe07a');
      if(v[3]===RUN.you){p.inv=2.5;banner('BẠN ĐÃ ĐƯỢC CỨU','Cảm ơn đồng đội đi nào!',2400);}
      else banner(nameOf(v[3]).toUpperCase()+' ĐÃ ĐƯỢC CỨU','',2000);
    }
  }
}

/* nội suy: dựng lại E/PK/PR/EB và vị trí đồng đội từ hai ảnh chụp A (cũ) và B (mới) */
const idxMap=a=>{const m=new Map();for(let i=0;i<a.length;i++)m.set(a[i][0],i);return m;};
function interp(A,B,alpha,rt,dt){
  emGen++;E.length=0;
  const bi=B?(B.ei||(B.ei=idxMap(B.en))):null;
  for(const a of A.en){
    const id=a[0];let o=EM.get(id);
    if(!o){
      const ty=NTYPES[a[1]]||'crab',d=ED[ty];
      o={id,type:ty,spr:SPR[d.spr],x:a[2],y:a[3],hp:100,maxHp:100,r:d.r,boss:!!d.boss,scale:d.scale||1,flash:0,face:1,dead:false,gi:-1,g:0};
      EM.set(id,o);
    }
    o.g=emGen;
    let x=a[2],y=a[3];
    if(bi){const j=bi.get(id);if(j!==undefined){const b=B.en[j];x+=(b[2]-x)*alpha;y+=(b[3]-y)*alpha;}}
    const dx=x-o.x;if(dx<-0.04)o.face=-1;else if(dx>0.04)o.face=1;
    o.x=x;o.y=y;o.hp=a[4];o.flash=(a[5]&1)?0.08:0;
    E.push(o);
  }
  if(EM.size>E.length+80)for(const[k,o]of EM)if(o.g!==emGen)EM.delete(k);
  /* vật phẩm */
  PK.length=0;
  const pb=B?(B.pi||(B.pi=idxMap(B.pk))):null;
  for(const a of A.pk){
    let x=a[2],y=a[3],fly=false;
    if(pb){const j=pb.get(a[0]);if(j!==undefined){const b=B.pk[j];x+=(b[2]-x)*alpha;y+=(b[3]-y)*alpha;fly=Math.abs(b[2]-a[2])+Math.abs(b[3]-a[3])>0.5;}}
    PK.push({type:PKN[a[1]]||'gem',x,y,v:a[4],fly,bob:a[0]*0.7});
  }
  /* đạn: đi thẳng nên chỉ cần đẩy theo vận tốc từ ảnh A */
  PR.length=0;const ta=Math.max(0,rt-A.T);
  for(const q of A.pr)PR.push({x:q[0]+q[2]*ta,y:q[1]+q[3]*ta,vx:q[2],vy:q[3],k:q[4]|0});
  EB.length=0;for(const b of A.eb)EB.push({x:b[0],y:b[1]});
  /* đồng đội */
  const al=A.head.pl,bl=B?B.head.pl:null,seen=new Set();
  for(const a of al){
    const id=a[0];let o=OPM.get(id);if(!o)o=addOther(id);
    seen.add(id);
    let x=a[1],y=a[2];
    if(bl){for(const b of bl)if(b[0]===id){x+=(b[1]-x)*alpha;y+=(b[2]-y)*alpha;break;}}
    if(Math.abs(x-o.x)+Math.abs(y-o.y)>0.05)o.anim+=dt*8;
    o.x=x;o.y=y;o.hp=a[3];const f=a[4];
    o.dead=!!(f&1);o.busy=!!(f&2);o.invf=!!(f&4);o.face=(f&8)?-1:1;o.rv=a[5];
    o.fl=a[7];o.ll=a[8];o.em=a[9];o.lvl=a[10];o.fi=a[11]|0;
    o.fa=(a[6]>=0&&a[7])?a[6]+WDEF.fire.lv[a[7]-1].spd*ta:-1;
  }
  for(let i=OTH.length-1;i>=0;i--)if(!seen.has(OTH[i].id)){const o=OTH[i];OTH.splice(i,1);removeOther(o);}
}

/* ───────── mỗi khung hình ───────── */
function tick(dt){
  const nowS=performance.now()/1000,p=G.p,sn=RUN.snaps;
  if(p.inv>0)p.inv-=dt;if(p.flash>0)p.flash-=dt;
  if(G.shake>0)G.shake=Math.max(0,G.shake-30*dt);
  for(const o of OTH){if(o.flash>0)o.flash-=dt;o.inv=o.invf?(((nowS*14)|0)%2?0.13:0.07):0;}
  if(sn.length){
    const newest=sn[sn.length-1],raw=nowS+RUN.off-RUN.delay,target=Math.min(newest.T,raw);
    let rt=RUN.rt;
    if(rt<0||Math.abs(target-rt)>0.7)rt=target;
    else if(target>rt)rt=Math.min(target,rt+dt*1.5);
    RUN.rt=rt;
    if(raw>newest.T+0.02)RUN.delay=Math.min(0.35,RUN.delay+0.006);else RUN.delay=Math.max(0.12,RUN.delay-0.0004);
    let ai=0;for(let i=sn.length-1;i>=0;i--){if(sn[i].T<=rt+1e-6){ai=i;break;}}
    const A=sn[ai],B=ai+1<sn.length?sn[ai+1]:null;
    const alpha=B?clamp((rt-A.T)/Math.max(0.001,B.T-A.T),0,1):0;
    for(let i=0;i<=ai;i++){const s=sn[i];if(!s.evDone&&s.T<=rt+1e-6){s.evDone=true;fireEvents(s);}}
    interp(A,B,alpha,rt,dt);
    const f=G.w.fire;
    if(f){
      const s=WDEF.fire.lv[f.lvl-1],fa=A.head.me.fa;f.orbs=[];
      if(fa>=0&&!p.dead)for(let i=0;i<s.n;i++){const a=fa+s.spd*(rt-A.T)+i*TAU/s.n;f.orbs.push({x:p.x+Math.cos(a)*s.rad,y:p.y+Math.sin(a)*s.rad});}
    }
    if(G.wp)G.wp.t=G.wp.b+Math.max(0,rt-G.wp.t0);
    if(ai>0)sn.splice(0,ai);
    G.t=rt;
  }
  /* di chuyển ngay trên máy bạn (máy chủ chỉ kiểm tra không chạy quá nhanh) */
  if(G.state==='play'&&!p.dead){
    const inp=inputDir();let mx=inp.x,my=inp.y;
    if(inp.m<0.05&&G.auto){const a=autoDir();mx=a.x;my=a.y;}
    const sp=BASE_SPEED*speedMul()*ENG.speedMul(p);
    p.x+=mx*sp*dt;p.y+=my*sp*dt;
    if(Math.abs(mx)>0.1)p.face=mx<0?-1:1;
    p.anim+=Math.hypot(mx,my)*dt*8;
  }
  { const fk=ENG.formKey(p);
    if(fk){const w=p.w[fk];if(w.act>0)w.act=Math.max(0,w.act-dt);else if(w.cd>0)w.cd=Math.max(0,w.cd-dt);}
    p.fi=ENG.formIdx(p);
    if(G.auto&&G.state==='play'&&!p.dead&&performance.now()-RUN.formT>500&&ENG.wantForm(p))ONL.form(); }
  const nowMs=performance.now();
  if(!p.dead&&nowMs-RUN.sendT>=50){
    const moved=Math.abs(p.x-RUN.lx)+Math.abs(p.y-RUN.ly)>0.05;
    if(moved||nowMs-RUN.sendT>=500){RUN.sendT=nowMs;RUN.lx=p.x;RUN.ly=p.y;send({t:'p',x:Math.round(p.x*10)/10,y:Math.round(p.y*10)/10});}
  }
  /* camera: theo mình, hoặc theo đồng đội còn sống khi đã gục */
  let tx=p.x,ty=p.y;
  if(p.dead){for(const o of OTH)if(!o.dead){tx=o.x;ty=o.y;break;}}
  const cm=G.cam,k=Math.min(1,dt*10);cm.x+=(tx-cm.x)*k;cm.y+=(ty-cm.y)*k;
  updateFX(dt);
  updateCountdown();
}

/* ───────── vẽ thêm cho chế độ online ───────── */
function drawUnder(){for(const o of OTH)if(!o.dead&&o.ll>0)drawLava(o.x,o.y,o.ll);}
function drawOver(){
  for(const o of OTH){
    if(o.dead||o.fa<0||!o.fl)continue;
    const s=WDEF.fire.lv[o.fl-1];
    for(let i=0;i<s.n;i++){const a=o.fa+i*TAU/s.n;drawFireball({x:o.x+Math.cos(a)*s.rad,y:o.y+Math.sin(a)*s.rad});}
  }
}
function hud(){
  const W=app.clientWidth,H=app.clientHeight,p=G.p;
  for(const o of OTH){
    const sx=(o.x-camX)*PS,sy=(o.y-camY)*PS;
    const inView=sx>6&&sx<W-6&&sy>6&&sy<H-6;
    const tg=o.tag,txt=(o.dead?'☠ ':'')+o.name+(o.busy&&!o.dead?' …':'');
    if(inView){
      tg.hidden=false;
      if(o._t!==txt){o._t=txt;tg.lastChild.textContent=txt;}
      const em=o.em>=0?EMO[o.em]||'':'';
      if(o._e!==em){o._e=em;tg.firstChild.textContent=em;tg.firstChild.hidden=!em;}
      const yy=sy-(o.dead?10:(o.fi?FORM_SPR[o.fi-1].h:13)-4)*PS-((o.hp<100&&!o.dead)?5*PS:0);
      tg.style.transform='translate('+Math.round(sx)+'px,'+Math.round(yy)+'px) translate(-50%,-100%)';
    }else tg.hidden=true;
    const mk=o.mk;
    if(inView)mk.hidden=true;
    else{
      const cx=W/2,cy=H/2,vx=sx-cx,vy=sy-cy;
      const k=Math.min((cx-34)/Math.abs(vx||1e-6),(cy-40)/Math.abs(vy||1e-6));
      const px=clamp(cx+vx*k,44,W-44);let py=clamp(cy+vy*k,70,H-100);
      if(px>W-120&&py<112)py=112;   // tránh nút biểu cảm ở góc phải
      mk.hidden=false;
      mk.style.transform='translate('+Math.round(px)+'px,'+Math.round(py)+'px) translate(-50%,-50%)';
      mk.firstChild.style.transform='rotate('+Math.atan2(vy,vx)+'rad)';
      const lbl=(o.dead?'☠ ':'')+o.name+' · '+Math.round(Math.hypot(o.x-p.x,o.y-p.y)/8)+' m';
      if(o._l!==lbl){o._l=lbl;mk.lastChild.textContent=lbl;}
    }
    /* danh sách đồng đội ở góc trái */
    const w=o.dead?'0%':clamp(o.hp,0,100)+'%';
    if(o._w!==w){o._w=w;o.row.bar.style.width=w;}
    const stt=o.dead?'☠ '+Math.round(o.rv)+'%':(o.busy?'…':(o.em>=0?EMO[o.em]||'':''));
    if(o.row._s!==stt){o.row._s=stt;o.row.st.textContent=stt;}
  }
  /* biểu cảm của chính mình trên đầu */
  if(myTag){
    const em=(RUN.emote>=0&&!p.dead)?EMO[RUN.emote]||'':'';
    if(em){
      const sx=(p.x-camX)*PS,sy=(p.y-camY)*PS;
      myTag.hidden=false;
      if(myTag._e!==em){myTag._e=em;myTag.firstChild.textContent=em;myTag.firstChild.hidden=false;myTag.lastChild.textContent='';}
      myTag.style.transform='translate('+Math.round(sx)+'px,'+Math.round(sy-9*PS)+'px) translate(-50%,-100%)';
    }else myTag.hidden=true;
  }
  /* màn hình khi đã gục */
  if(p.dead){specEl.hidden=false;const w=clamp(p.rv,0,100)+'%';if(specBar._w!==w){specBar._w=w;specBar.style.width=w;}}
  else specEl.hidden=true;
  setText('net',netEl,'ping '+NET.rtt+' ms');
}
addEventListener('keydown',e=>{
  if(!ONL||!ONL.active||G.state!=='play'||e.repeat)return;
  if(/^[1-4]$/.test(e.key))sendEmote(+e.key-1);
});
addEventListener('resize',()=>{clearTimeout(rzTimer);rzTimer=setTimeout(()=>{if(NET.open)send({t:'view',w:VW,h:VH});},300);});

ONL={
  active:false,others:OTH,
  menuButton(row){if(CAN_ONLINE)row.append(btn('Chơi online','btn alt',openOnline));},
  boot(){
    const m=/[?&]room=([A-Za-z0-9]{4})(?![A-Za-z0-9])/.exec(location.search);
    if(m&&CAN_ONLINE){NET.wantRoom=m[1].toUpperCase();showOnlineMenu();}
  },
  tick,drawUnder,drawOver,hud,
  sub(){return(NARROW?'':'Phòng '+(NET.lobby?NET.lobby.code:'')+' · ')+G.kills+' đã diệt · '+G.coins+' xu';},
  pickCard(i){
    if(G.state!=='levelup')return;
    if(!G.cards[i])return;
    send({t:'pick',i});G.cards=[];RUN.cdEl=null;hideModal();G.state='play';
  },
  reroll(){
    if(G.state!=='levelup'||G.rerolls<=0||RUN.rrWait)return;
    RUN.rrWait=true;send({t:'reroll'});
  },
  menu(){
    if(G.state==='netmenu'){hideModal();G.state='play';return;}
    if(G.state!=='play')return;
    G.state='netmenu';joy.id=null;joy.on=false;joyEl.hidden=true;
    const p=panelNet('Menu trận đấu','Trận vẫn đang chạy: khi mở menu, nhân vật của bạn đứng yên và vẫn có thể bị tấn công.');
    const st=h('div','stack');
    st.append(btn('Tiếp tục','btn',()=>ONL.menu()),btn('Rời phòng','btn ghost',leaveRun));
    p.append(st);showModal(p);
  },
  form(){
    const p=G.p,fk=ENG.formKey(p);
    if(!RUN.on||p.dead||G.state!=='play'||!fk)return false;
    const w=p.w[fk];if(w.act>0||w.cd>0.05)return false;
    if(performance.now()-RUN.formT<250)return false;
    RUN.formT=performance.now();send({t:'form'});return true;
  },
  reviveTarget(){
    const p=G.p;if(p.dead||p.hp<p.maxHp*0.35)return null;
    let best=null,bd=1100*1100;
    for(const o of OTH){if(!o.dead)continue;const dx=o.x-p.x,dy=o.y-p.y,d=dx*dx+dy*dy;if(d<bd){bd=d;best=o;}}
    return best;
  },
  debug:{NET,RUN,OTH,EM,send,fireEvents}
};
