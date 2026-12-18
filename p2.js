/* ───────── tiện ích ───────── */
const $=(s,el=document)=>el.querySelector(s);
const TAU=Math.PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const rand=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[(Math.random()*a.length)|0];
function hash2(x,y,s){let h=(Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s|0,1442695041))|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return(h>>>0)/4294967296;}
const fmtTime=s=>{s=Math.max(0,Math.floor(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};

/* ───────── pixel art: bảng màu + tạo sprite từ chuỗi ───────── */
const PCOL=['#3f7de0','#e24b3f','#72d36c','#a070e0'];   // màu 4 người chơi (chế độ online)
const PAL={k:'#17111f',w:'#f4f1e8',g:'#b9b3a3',r:'#e24b3f',R:'#8c2433',o:'#f58a2b',y:'#ffd84d',Y:'#b8801c',s:'#f1c79c',S:'#c98f66',b:'#3f7de0',B:'#25469a',c:'#62e3ea',C:'#2b9aa9',p:'#a070e0',P:'#5a3a9a',n:'#8b5a33',N:'#55341d',l:'#72d36c',L:'#2e8a47',m:'#ee6fb0',M:'#a8437d',t:'#3b4259',h:'#7c8796',H:'#56606e',z:'#343c48'};
const sym=half=>half.map(r=>r+[...r].reverse().join(''));
const recolor=(rows,map)=>rows.map(r=>[...r].map(ch=>map[ch]||ch).join(''));
function flipCanvas(c){const f=document.createElement('canvas');f.width=c.width;f.height=c.height;const x=f.getContext('2d');x.translate(c.width,0);x.scale(-1,1);x.drawImage(c,0,0);return f;}
function mk(rows){
  const h=rows.length,w=rows[0].length;
  const base=document.createElement('canvas');base.width=w;base.height=h;
  const bx=base.getContext('2d');
  rows.forEach((row,j)=>{
    if(row.length!==w)console.warn('sprite: hàng',j,'dài',row.length,'khác',w);
    for(let i=0;i<w;i++){const ch=row[i];if(ch!=='.'&&PAL[ch]){bx.fillStyle=PAL[ch];bx.fillRect(i,j,1,1);}}
  });
  const white=document.createElement('canvas');white.width=w;white.height=h;
  const wx=white.getContext('2d');wx.drawImage(base,0,0);wx.globalCompositeOperation='source-in';wx.fillStyle='#fff';wx.fillRect(0,0,w,h);
  return{w,h,c:base,f:flipCanvas(base),wc:white,wf:flipCanvas(white)};
}
const GEM=['..w..','.cwc.','ccwcc','.cCC.','..C..'];
const PLAYER_ROWS=sym(['....kk','...kkw','..kkkk','.kyyyy','..ksss','..ksks','..kssR','..kbbb','.kbbww','.kbbby','..kbbb','..kttk','..kkk.']);
const SPR={
  player:mk(PLAYER_ROWS),
  grave:mk(['..hhhhh..','.hhhhhhh.','hhhhwhhhH','hhhwwwhhH','hhhhwhhhH','hhhhwhhhH','hhhhhhhhH','hhhhhhhhH','hhhhhhhHH','HHHHHHHHH']),
  crab:mk(sym(['k.....','kr....','krrk..','.krrkk','..krrr','..krwk','..krrr','..kRRR','.k.k.k'])),
  jelly:mk(sym(['....CC','..CCcc','.Ccccw','.Cckcc','.Ccccc','..Cccc','..C.c.','...c.c','..c.c.','...c.c','..c.c.'])),
  skel:mk(sym(['..kkrr','.krrrr','.kwkww','.kwwwk','.kwgwg','...kkk','.kwwgg','..kwkw','..kwkw','..kwww','..kwk.','..kwk.','.kkwk.'])),
  ghost:mk(sym(['....PP','..PPpp','.Ppppp','.Pwkpp','.Ppppp','.Ppkkk','.Ppppp','.PpPpP','..P.P.'])),
  kraken:mk(sym(['.....PPP','...PPppp','..Pppppp','.Ppppppp','.Ppyyyyp','.Ppykkyp','.Ppyyyyp','.Ppppppp','.Ppkkkkk','..Pppppp','..PpPppP','..P.Pp.P','.Pp.Pp.P','.P..Pp..','.P..P...','P....P..'])),
  gem:mk(GEM),gem2:mk(recolor(GEM,{c:'b',C:'B'})),gem3:mk(recolor(GEM,{c:'p',C:'P'})),
  heart:mk(['.rr.rr.','rwrrrrr','rrrrrrr','.rrrrR.','..rrR..','...R...']),
  coin:mk(['.YYY.','YyyyY','YywyY','YyyyY','.YYY.']),
  chest:mk(sym(['.NNNNN','NnnnnY','NnnnnY','NYYYYY','NnnnnY','NnnnyY','NnnnnY','NNNNNN'])),
  rock:mk(sym(['...hh','..hhH','.hhHH','hhHHH','HHHHz','.zzzz'])),
  coral:mk(sym(['m....','m..m.','mm.m.','.mmmm','..MMM','..MMM'])),
  palm:mk(sym(['.....lll','..llLLLL','.lLLllLL','lLl..lLL','ll....lL','......nN','......nN','......nN','......nN','......nN','......nN','......nN','......nN','......nN','......nN','.....nnN']))
};

/* sprite các dạng biến hình (thứ tự = FORM_KEYS: rồng, báo, khổng lồ, phượng hoàng) */
const FORM_ROWS={
  dragon:[".....kk............kk.....", "....kwgk..kkkkkk..kgwk....", "....kwwgkklllllLkkgwwk....", ".....kwgklllllllLkgwk.....", "..kk..kwgllllllllgwk..kk..", "kkrrk.kllwyllllywlLk.krrkk", "RrrrrkkllykllllkylLkkrrrrR", "kRRrrrkLlllllllllLLkrrrRRk", "krrRRrrkLlllllllLLkrrRRrrk", "krrrrRRrklllLLllLkrRRrrrrk", "rrrrrrrRRlwllllwlRRrrrrrrr", "kRRRRrrrlllwyywlllrrrRRRRk", ".krrrRRRllYYYYYYllRRRrrrk.", ".krrrrrrllyyyyyyllrrrrrrk.", ".krrRRRllyYYYYYYyllRRRrrk.", "krRRkkrrlyyyyyyyyLrrkkRRrk", ".kkk..kklyYYYYYYyLkk..kkk.", ".......kllyyyyyylLk.......", ".......kLLYYYYYYLLk.......", "......kLLLLyyyyLLLLk......", "......kLLLLLyyLLLLLk......", ".......kwLwkkkkwLwwk......"],
  leopard:["...................k....k....", "..................kYk..kYk...", "....kkk...........kySkkySk...", "..kkYkkk..........kyyyyyYk...", ".kYYkkk...kkkkkk..kyyyyyyYk..", ".kYk...kkkyyykyYkkyyykyggwYk.", "kYk...kyyyykyyyyykyyyyygkwwk.", "kYk..kyykyyyyyyyyyyyyyywwwwwk", ".kYkkyyyyyyyyykyyyykyyywwwwkk", ".kYkYykyyywwwwwwyyyyyyYYwwwk.", "..kYkyyywwkwwwwwkwwYYYYkkwrk.", "...kkyyywYYYwwwwyyywYYYYkkk..", "....kyYYwYYYwwwwwYyYkYYYYk...", "....kyYkYYYYwwwwkkYyYkYYYYk..", "...kyYYkYYYYkkkk..kYyYkYYYYk.", "..kYYYk.kYYk.......kYYYkYYk..", "..kYkk...kk.........kkYYkk...", "...k..................kk....."],
  giant:[".............kkkk.............", "..........kkkggggkkkk.........", ".........kHHHHHHHHHHHk........", ".........kHHHHHHHHHHHk........", ".........kggggggggggk.........", ".........kgyyygggyyyk.........", "...kkkk..kgykygggykyk..kkkk...", "..khhhHkkhggggggggggHkkhhhHk..", ".khhhhhhhhhggwgggwghhhhhhhhHk.", "khhhhhhhhhhhHHHHHHHhhhhhhhhhHk", "khhhhhhhhhhhhgghghhhhhhhhhhhHk", "khhhhhhhhhhgggghggghhhhhhhhhHk", "kHhhhhhhhhggggghgggghhhhhhhHHk", ".khhhhhhhhggggghgggghhhhhhhHk.", "khhhhhhhhhhhhhhhhhhhhhhhhhhhHk", "khhhhhhhhhggggghgggghhhhhhhhHk", "khggghhhhhggggghgggghhhhhgggHk", "kggggghhhhggggghgggghhhhgggggk", "gggggggHhhhgggghggghhHHggggggg", "gggggggkhhhhhgghghhhhHkggggggg", "ghhhhHHttttttyyyyttttttghhhhHH", "kgggggkttttttyyyyttttttkgggggk", ".kgggkkttttttyyyyttttttkkgggk.", "..kkk..kkHHHHHkkHHHHHkk..kkk..", "........kHHHHHkkHHHHHk........", "........kHHHHHkkHHHHHk........", ".......kzzzzzzzzzzzzzzk.......", ".......kzzzzzzzzzzzzzzk.......", "........kkkkkkkkkkkkkk........"],
  phoenix:["k...........kykkyk...........k", "Rk..........kkkrkk..........kR", "rRk........kykyykyk........kRr", "rrRk........kkyykk........kRrr", "krrRk.......kooork.......kRrrk", "krrrRk.....kooooork.....kRrrrk", "krrorRk...kowwoowwrk...kRrorrk", "krooorRk..kowkookwrk..kRrooork", "rrooooRk..krooooorrk..kRoooorr", "rrrooooRk..kooooork..kRoooorrr", "krroooooRk.kooooork.kRooooorrk", ".krroooooRkoooyyoorkRooooorrk.", ".krrroooooRooyyyyooRooooorrrk.", "kRRRrroooooooyyyyooooooorrRRRk", ".krrRRRRRoooyyyyyyoooRRRRRrrk.", "..krrrrrrRooyyyyyyooRrrrrrrk..", "...kkkrrrrroyyyyyyrrrrrrkkk...", "......kkkkkroyyyyrrkkkkk......", "..........kkoyyyyrkk..........", ".........krrrryyrrrrk.........", "........krrkykorkykrrk........", "........krkkykrrkykkrk........", ".......krkkyk.kk.kykkrk.......", "......krk.kyk....kyk.krk......", ".......k...k......k...k......."],
};
const FORM_SPR=['dragon','leopard','giant','phoenix'].map(k=>mk(FORM_ROWS[k]));
const ICO_ROWS={
  fire:['...o....','..oo.o..','..ooyo..','.ooyyoo.','.oyyyyo.','.oyyyyo.','..oyyo..','...oo...'],
  ice:['...w....','..cwc...','..cwc...','.ccwcc..','.ccwcc..','..cwc...','..cCc...','...C....'],
  bolt:['....yyy.','...yyy..','..yyy...','..yyyyy.','....yy..','...yy...','..yy....','.y......'],
  quake:['..wwww..','.w....w.','w..bb..w','w.b..b.w','w.b..b.w','w..bb..w','.w....w.','..wwww..'],
  lava:['...r....','..rrr...','.rrorr..','.rooor..','rrooorr.','rooyoor.','.rooor..','..rrr...'],
  power:['...rr...','..rrrr..','.rrrrrr.','rrrrrrrr','..rrrr..','..rrrr..','..rrrr..','..RRRR..'],
  magnet:['rr....rr','rr....rr','rr....rr','rr....rr','ww....ww','wbb..bbw','.wbbbbw.','..wbbw..'],
  vital:['.rr..rr.','rwrrrrrr','rrrrrrrr','rrrrrrrr','.rrrrrr.','..rrrr..','...rr...','........'],
  boots:['..nn....','..nn....','..nn....','..nnnn..','..nnnnn.','nnnnnnnn','nwwwwwww','........'],
  clock:['wwwwwwww','.wyyyyw.','..wyyw..','...ww...','...ww...','..wyyw..','.wyyyyw.','wwwwwwww'],
  armor:['bbbbbbbb','bwwbbbbb','bwbbbbbB','bbbbbbbB','.bbbbbB.','.bbbbBB.','..bbBB..','...BB...'],
  heal:['...lL...','..lL....','.rrrrrr.','rrwrrrrr','rrrrrrrr','rrrrrrrR','.rrrrrR.','..RRRR..'],
  spin:['...hh...','...hw...','..hwwh..','hhwkkwhh','hwwkkwwh','..hwwh..','...wh...','...hh...'],
  venom:['..nnnn..','...gg...','..gwwg..','.gwllwg.','gwlllLwg','glllllLg','gllLllLg','.gggggg.'],
  spike:['.w.ww.w.','..wwww..','wwhhhhww','.whhHhw.','.whhHhw.','wwhhhhww','..wwww..','.w.ww.w.'],
  bomb:['.....oy.','....o.y.','...nn...','..zzzz..','.zhzzzz.','.zhzzzz.','.zzzzzz.','..zzzz..'],
  rubber:['..rrrr..','.rrrrrr.','rrwwrrrr','rrrrrrrR','rrrrrrrR','.rrrrrR.','.wwwwww.','.wbbbbw.'],
  light:['...yy...','.y.yy.y.','..ywwy..','yyywwyyy','yyywwyyy','..ywwy..','.y.yy.y.','...yy...'],
  dark:['..PPPP..','.PpppPP.','PppPPppP','PpPkkPpP','PpPkkPpP','PppPPppP','.PPpppP.','..PPPP..'],
  dragon:['r......r','rr.ll.rr','.rllllr.','.lwllwl.','.llllll.','.lLllLl.','..lwwl..','...ll...'],
  leopard:['.y....y.','yyy..yyy','yyyyyyyy','ywkyykwy','yyyssyyy','yykkkkyy','.yywwyy.','..yyyy..'],
  giant:['..hhhh..','.hhhhhh.','hhyhhyhh','hhkhhkhh','hhhhhhhh','hhkkkkhh','.hhhhhh.','..HHHH..'],
  phoenix:['...r....','..rrr.r.','.rooorr.','rooyyoor','.rooyor.','..rooor.','...yo...','..y..y..'],
  coin:['..YYYY..','.YyyyyY.','YyywyyyY','YyywyyyY','YyyyyyyY','YyyyyyyY','.YyyyyY.','..YYYY..']
};
const ICO={};for(const k in ICO_ROWS)ICO[k]=mk(ICO_ROWS[k]).c;
function iconCanvas(key){const c=document.createElement('canvas');c.width=8;c.height=8;c.getContext('2d').drawImage(ICO[key],0,0);return c;}

/* ───────── chữ số pixel cho số sát thương (3x5, có viền đen) ───────── */
const GLY={'0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001001001001','8':'111101111101111','9':'111101111001111','-':'000000111000000','+':'000010111010000'};
const GCOL={w:'#ffffff',o:'#ffb02e',r:'#ff5a4a',g:'#6fe07a'};
const GLYPH={};
for(const col in GCOL){
  GLYPH[col]={};
  for(const ch in GLY){
    const c=document.createElement('canvas');c.width=5;c.height=7;const x=c.getContext('2d');const bits=GLY[ch];
    x.fillStyle='#000';
    for(let i=0;i<15;i++)if(bits[i]==='1'){const px=i%3,py=(i/3)|0;x.fillRect(px,py+1,1,1);x.fillRect(px+2,py+1,1,1);x.fillRect(px+1,py,1,1);x.fillRect(px+1,py+2,1,1);}
    x.fillStyle=GCOL[col];
    for(let i=0;i<15;i++)if(bits[i]==='1'){const px=i%3,py=(i/3)|0;x.fillRect(px+1,py+1,1,1);}
    GLYPH[col][ch]=c;
  }
}
function drawNum(ctx,str,x,y,col,sc){
  const gl=GLYPH[col],adv=4*sc,total=(4*str.length+1)*sc;let px=Math.round(x-total/2);const py=Math.round(y);
  for(let i=0;i<str.length;i++){const g=gl[str[i]];if(g)ctx.drawImage(g,px,py,5*sc,7*sc);px+=adv;}
}
function pixCircle(ctx,cx,cy,r,col){
  r=Math.round(r);if(r<1)return;cx=Math.round(cx);cy=Math.round(cy);ctx.fillStyle=col;
  let x=r,y=0,err=1-r;
  while(x>=y){
    ctx.fillRect(cx+x,cy+y,1,1);ctx.fillRect(cx+y,cy+x,1,1);ctx.fillRect(cx-y,cy+x,1,1);ctx.fillRect(cx-x,cy+y,1,1);
    ctx.fillRect(cx-x,cy-y,1,1);ctx.fillRect(cx-y,cy-x,1,1);ctx.fillRect(cx+y,cy-x,1,1);ctx.fillRect(cx+x,cy-y,1,1);
    y++;if(err<0)err+=2*y+1;else{x--;err+=2*(y-x)+1;}
  }
}
