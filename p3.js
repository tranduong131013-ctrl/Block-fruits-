/* ───────── trạng thái ───────── */
const app=$('#app'),cv=$('#cv'),ctx=cv.getContext('2d');
const E=[],PR=[],PK=[],FX=[],DN=[],PT=[],EB=[];
let ONL=null;   // module chơi online (p6.js) gán vào đây; bản chơi một mình để null
const G={
  state:'menu',t:0,kills:0,coins:0,auto:matchMedia('(pointer:coarse)').matches,
  p:null,w:{},pa:{},rerolls:2,pending:0,chest:false,cards:[],cardMode:'level',
  cam:{x:0,y:0},shake:0,uid:0,wp:null,boss:null,wpIdx:0,
  waveType:null,waveUntil:0,nextWave:45,waveIdx:0,spawnAcc:0,autoV:{x:0,y:0},hurtT:0
};
const REDUCED=matchMedia('(prefers-reduced-motion:reduce)').matches;
const dmgMul=()=>TUNE.dmg*(1+0.10*(G.pa.power||0));
const magnetR=()=>30*(1+0.3*(G.pa.magnet||0));
const speedMul=()=>1+0.08*(G.pa.boots||0);
const cdMul=()=>1-0.08*(G.pa.clock||0);
const armorMul=()=>1-0.08*(G.pa.armor||0);
function newPlayer(){return{idx:0,fi:0,w:null,pa:null,x:0,y:0,hp:100,maxHp:100,lvl:1,xp:0,need:needFor(1),face:1,inv:0,flash:0,anim:0};}

/* ───────── nhập liệu: bàn phím + cần điều khiển chạm/chuột ───────── */
const keys=new Set();
const joy={id:null,ox:0,oy:0,dx:0,dy:0,on:false};
function inputDir(){
  let x=0,y=0;
  if(keys.has('a')||keys.has('arrowleft'))x-=1;
  if(keys.has('d')||keys.has('arrowright'))x+=1;
  if(keys.has('w')||keys.has('arrowup'))y-=1;
  if(keys.has('s')||keys.has('arrowdown'))y+=1;
  if(joy.on){x+=joy.dx;y+=joy.dy;}
  const m=Math.hypot(x,y);
  if(m>1){x/=m;y/=m;}
  return{x,y,m:Math.min(1,m)};
}
const joyEl=$('#joy'),joyK=$('#joyK');
const JOY_R=46;
app.addEventListener('pointerdown',e=>{
  if(G.state!=='play'||joy.id!==null)return;
  if(e.target.closest('button'))return;
  joy.id=e.pointerId;joy.on=true;joy.ox=e.clientX;joy.oy=e.clientY;joy.dx=joy.dy=0;
  const r=app.getBoundingClientRect();
  joyEl.style.left=(e.clientX-r.left)+'px';joyEl.style.top=(e.clientY-r.top)+'px';
  joyK.style.transform='translate(0,0)';joyEl.hidden=false;
  try{app.setPointerCapture(e.pointerId);}catch(_){}
});
app.addEventListener('pointermove',e=>{
  if(e.pointerId!==joy.id)return;
  let dx=e.clientX-joy.ox,dy=e.clientY-joy.oy;const d=Math.hypot(dx,dy);
  if(d>JOY_R){dx=dx/d*JOY_R;dy=dy/d*JOY_R;}
  joyK.style.transform='translate('+dx+'px,'+dy+'px)';
  const k=Math.hypot(dx,dy)/JOY_R;
  if(k<0.12){joy.dx=joy.dy=0;}else{joy.dx=dx/JOY_R;joy.dy=dy/JOY_R;}
});
function joyEnd(e){
  if(e.pointerId!==joy.id)return;
  joy.id=null;joy.on=false;joy.dx=joy.dy=0;joyEl.hidden=true;
}
app.addEventListener('pointerup',joyEnd);
app.addEventListener('pointercancel',joyEnd);
addEventListener('blur',()=>{keys.clear();});
