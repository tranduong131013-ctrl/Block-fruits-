/* ───────── dữ liệu trò chơi (dùng chung cho bản một người, máy chủ online và trình duyệt) ───────── */
const TUNE={dmg:1.2,hpT:120,hpQ:138,hpE:3,xpT:600,spdT:1000,cap:300,edT:160,n0:4,n1:0.12,n2:5,nE:1.8,wm:1.15,w0:60,needA:6,needB:4,needC:0.12,regen:0.4,dz:44,dw:1.6};
/* 16 trái: 12 trái thường + 4 trái biến hình (form:true). type = kiểu chiêu, xử lý trong fruits.js */
const WKEYS=['fire','ice','bolt','quake','lava','spin','venom','spike','bomb','rubber','light','dark','dragon','leopard','giant','phoenix'];
const STARTERS=['fire','ice','bolt','spin','spike','rubber'];   // trái được chọn khi bắt đầu ván
const PKEYS=['power','magnet','vital','boots','clock','armor'];
const MAXLV=5;
const MAXSLOTS=5;   // tối đa 5 trái cùng lúc (trong đó tối đa 1 trái biến hình)
const WDEF={
  fire:{name:'Trái Lửa',short:'Lửa',icon:'fire',type:'orbit',desc:'Cầu lửa xoay quanh bạn, thiêu mọi quái chạm vào.',
    up:[null,'+25% sát thương.','+1 cầu lửa.','Vòng xoay rộng hơn, +30% sát thương.','+1 cầu lửa, xoay nhanh hơn.'],
    lv:[{n:3,dmg:11.9,rad:32,spd:2.4},{n:3,dmg:14.9,rad:32,spd:2.4},{n:4,dmg:14.9,rad:32,spd:2.4},{n:4,dmg:19.4,rad:40,spd:2.8},{n:5,dmg:21,rad:40,spd:3.2}]},
  ice:{name:'Trái Băng',short:'Băng',icon:'ice',type:'shard',desc:'Bắn mũi băng vào quái gần nhất và làm chúng chậm lại.',
    up:[null,'+30% sát thương, bắn nhanh hơn.','+1 mũi băng mỗi lượt bắn.','+25% sát thương, bắn nhanh hơn, xuyên thêm 1 quái.','+1 mũi băng, xuyên 3 quái, bắn nhanh hơn.'],
    lv:[{cd:1.2,n:1,dmg:8.6,pierce:1},{cd:1.1,n:1,dmg:11.3,pierce:1},{cd:1.1,n:2,dmg:11.3,pierce:1},{cd:0.95,n:2,dmg:13.8,pierce:2},{cd:0.8,n:3,dmg:16.5,pierce:3}]},
  bolt:{name:'Trái Sét',short:'Sét',icon:'bolt',type:'strike',desc:'Sét đánh xuống quái ngẫu nhiên quanh bạn.',
    up:[null,'+20% sát thương, đánh nhanh hơn.','+1 tia sét, đánh nhanh hơn, vùng nổ lớn hơn.','+17% sát thương, đánh nhanh hơn, vùng nổ lớn hơn.','+1 tia sét, +14% sát thương, đánh nhanh hơn.'],
    lv:[{cd:1.6,n:2,dmg:28,rad:18},{cd:1.4,n:2,dmg:34,rad:20},{cd:1.25,n:3,dmg:36,rad:22},{cd:1.1,n:3,dmg:42,rad:25},{cd:0.95,n:4,dmg:48,rad:28}]},
  quake:{name:'Trái Chấn Động',short:'Chấn Động',icon:'quake',type:'ring',desc:'Phát sóng chấn động, đẩy lùi và gây sát thương cả vòng quanh.',
    up:[null,'Sóng rộng hơn, mạnh hơn, hồi nhanh hơn.','Sóng rộng hơn, mạnh hơn, hồi nhanh hơn.','Sóng rộng hơn, mạnh hơn, hồi nhanh hơn.','Sóng rộng hơn, mạnh hơn, hồi nhanh hơn.'],
    lv:[{cd:3.2,dmg:16.7,rad:64,kn:26},{cd:3,dmg:20,rad:72,kn:30},{cd:2.7,dmg:25,rad:80,kn:34},{cd:2.4,dmg:29,rad:90,kn:38},{cd:2,dmg:35,rad:104,kn:44}]},
  lava:{name:'Trái Dung Nham',short:'Dung Nham',icon:'lava',type:'aura',desc:'Vùng dung nham quanh người đốt liên tục mọi quái bên trong.',
    up:[null,'Vùng nóng rộng hơn, +25% sát thương.','Vùng nóng rộng hơn, +20% sát thương.','Vùng nóng rộng hơn, +33% sát thương.','Vùng nóng rộng hơn, +25% sát thương.'],
    lv:[{rad:30,dmg:5},{rad:36,dmg:6.5},{rad:42,dmg:8},{rad:48,dmg:10},{rad:56,dmg:13}]},

  spin:{name:'Trái Xoay',short:'Xoay',icon:'spin',type:'boom',desc:'Phóng lưỡi dao xoay bay ra rồi quay về, chém xuyên mọi quái trên đường đi và đường về.',
    up:[null,'+25% sát thương.','+1 lưỡi dao.','Bay xa hơn, +20% sát thương, ném nhanh hơn.','+1 lưỡi dao, +25% sát thương, bay rất xa.'],
    lv:[{cd:1.8,n:1,dmg:20,rng:90,sp:140},{cd:1.7,n:1,dmg:25,rng:90,sp:140},{cd:1.7,n:2,dmg:27,rng:90,sp:145},{cd:1.5,n:2,dmg:30,rng:115,sp:150},{cd:1.35,n:3,dmg:39,rng:130,sp:160}]},
  venom:{name:'Trái Độc',short:'Độc',icon:'venom',type:'pool',desc:'Ném bình độc vào chỗ quái đông nhất, tạo vũng độc ăn mòn và làm chậm mọi quái đứng trong đó.',
    up:[null,'Vũng rộng hơn, +20% sát thương.','Ném thêm 1 bình.','Vũng rộng hơn, tồn tại lâu hơn, +15% sát thương.','+1 bình, +30% sát thương, ném nhanh hơn.'],
    lv:[{cd:3.4,n:1,dmg:11.3,rad:28.6,dur:3},{cd:3.3,n:1,dmg:13.2,rad:33,dur:3},{cd:3.2,n:2,dmg:13.2,rad:33,dur:3},{cd:3,n:2,dmg:15.8,rad:39.6,dur:4},{cd:2.6,n:3,dmg:21,rad:41.8,dur:4.5}]},
  spike:{name:'Trái Gai',short:'Gai',icon:'spike',type:'nova',desc:'Bắn một vòng gai nhọn ra mọi hướng quanh bạn.',
    up:[null,'+20% sát thương.','+4 gai mỗi vòng.','Bắn nhanh hơn, gai xuyên 2 quái, bay xa hơn.','+4 gai, +30% sát thương.'],
    lv:[{cd:2.3,n:8,dmg:15.6,rng:85,pierce:1},{cd:2.2,n:8,dmg:18,rng:85,pierce:1},{cd:2.1,n:12,dmg:18,rng:85,pierce:1},{cd:1.8,n:12,dmg:22,rng:100,pierce:2},{cd:1.65,n:16,dmg:28,rng:110,pierce:2}]},
  bomb:{name:'Trái Bom',short:'Bom',icon:'bomb',type:'mine',desc:'Thả bom dưới chân khi bạn chạy. Bom nổ sau chưa đầy 1 giây, hất tung quái xung quanh.',
    up:[null,'+25% sát thương.','Nổ rộng hơn, thả nhanh hơn.','Thả 2 quả mỗi lượt.','Nổ rộng hơn, +30% sát thương, thả nhanh hơn.'],
    lv:[{cd:2.4,n:1,dmg:43,rad:30,fuse:1,kn:22},{cd:2.3,n:1,dmg:52,rad:30,fuse:1,kn:22},{cd:1.9,n:1,dmg:52,rad:38,fuse:0.9,kn:26},{cd:1.8,n:2,dmg:52,rad:38,fuse:0.9,kn:26},{cd:1.6,n:2,dmg:71,rad:46,fuse:0.8,kn:30}]},
  rubber:{name:'Trái Cao Su',short:'Cao Su',icon:'rubber',type:'punch',desc:'Vươn nắm đấm cao su đấm xuyên và hất văng quái gần nhất.',
    up:[null,'+25% sát thương.','Đấm xa hơn, nhanh hơn.','Đấm thêm 1 hướng cùng lúc.','+30% sát thương, đấm 3 hướng, rất xa.'],
    lv:[{cd:1.15,n:1,dmg:13.2,len:62,wid:9,kn:30},{cd:1.1,n:1,dmg:16.7,len:62,wid:9,kn:30},{cd:0.95,n:1,dmg:16.7,len:78,wid:10,kn:34},{cd:0.9,n:2,dmg:16.7,len:78,wid:10,kn:34},{cd:0.8,n:3,dmg:22,len:90,wid:12,kn:40}]},
  light:{name:'Trái Ánh Sáng',short:'Ánh Sáng',icon:'light',type:'beam',desc:'Bắn tia sáng xuyên thấu về phía quái gần nhất, thiêu cháy mọi thứ trên đường đi.',
    up:[null,'+25% sát thương.','+1 tia, bắn nhanh hơn.','Tia dài hơn và dày hơn, +20% sát thương.','+1 tia, +30% sát thương, bắn nhanh hơn.'],
    lv:[{cd:1.9,n:1,dmg:26,len:150,wid:5},{cd:1.8,n:1,dmg:31,len:150,wid:5},{cd:1.5,n:2,dmg:31,len:150,wid:5},{cd:1.4,n:2,dmg:38,len:190,wid:7},{cd:1.2,n:3,dmg:49,len:190,wid:7}]},
  dark:{name:'Trái Bóng Tối',short:'Bóng Tối',icon:'dark',type:'well',desc:'Mở hố đen hút mọi quái lại gần, nghiền nát chúng rồi nổ tung khi khép lại.',
    up:[null,'+25% sát thương.','Hút mạnh và rộng hơn.','Tồn tại lâu hơn, hồi nhanh hơn.','Mở 2 hố đen cùng lúc, +30% sát thương.'],
    lv:[{cd:10.09,n:1,dmg:5.1,rad:30,pull:60,prad:80,dur:2.4},{cd:9.73,n:1,dmg:6,rad:30,pull:60,prad:80,dur:2.4},{cd:9.03,n:1,dmg:6.4,rad:34,pull:77,prad:95,dur:2.6},{cd:8.08,n:1,dmg:7.7,rad:34,pull:77,prad:95,dur:3.2},{cd:7.36,n:2,dmg:9.4,rad:38,pull:89,prad:105,dur:3.4}]},

  /* ── trái biến hình: bấm nút BIẾN HÌNH để hoá thân vài giây, rồi hồi chiêu.
        dur/cd = thời gian biến hình/hồi chiêu (giây), spd = hệ số tốc độ chạy, take = hệ số sát thương nhận vào.
        t,dmg,rng... = chiêu khi biến hình. bcd,bdmg,brng... = chiêu nhỏ khi chưa biến hình. ── */
  dragon:{fb:'HOÁ RỒNG!',name:'Trái Rồng',short:'Rồng',icon:'dragon',type:'form',form:true,wt:0.4,
    desc:'Biến hình thành Rồng, phun lửa liên tục thiêu cả bầy quái. Khi chưa biến hình vẫn thỉnh thoảng phun một hơi lửa.',
    up:[null,'Biến hình lâu hơn, lửa mạnh hơn.','Hồi chiêu nhanh hơn, giáp dày hơn.','Lửa dài và rộng hơn.','Biến hình rất lâu, hồi chiêu ngắn, lửa cực mạnh.'],
    lv:[{dur:8,cd:42,spd:1.15,take:0.8,t:0.1,dmg:4.9,rng:80,arc:0.5,kn:5,bcd:2.6,bdmg:8.3,brng:55,barc:0.45},{dur:9,cd:40,spd:1.15,take:0.78,t:0.1,dmg:6.1,rng:84,arc:0.52,kn:5,bcd:2.5,bdmg:9.9,brng:58,barc:0.45},{dur:10,cd:36,spd:1.2,take:0.72,t:0.1,dmg:6.9,rng:88,arc:0.55,kn:6,bcd:2.4,bdmg:11.6,brng:60,barc:0.48},{dur:11,cd:34,spd:1.2,take:0.7,t:0.1,dmg:8.1,rng:100,arc:0.62,kn:6,bcd:2.2,bdmg:13.2,brng:66,barc:0.5},{dur:13,cd:30,spd:1.25,take:0.65,t:0.1,dmg:10.5,rng:112,arc:0.7,kn:7,bcd:2,bdmg:16.6,brng:72,barc:0.55}]},
  leopard:{fb:'HOÁ BÁO!',name:'Trái Báo',short:'Báo',icon:'leopard',type:'form',form:true,wt:0.4,
    desc:'Biến hình thành Báo, chạy nhanh như gió và cào liên tục vào mọi quái trước mặt. Khi chưa biến hình vẫn thỉnh thoảng vung vuốt.',
    up:[null,'Biến hình lâu hơn, vuốt mạnh hơn.','Hồi chiêu nhanh hơn, chạy nhanh hơn.','Vuốt rộng hơn, cào nhanh hơn.','Biến hình rất lâu, hồi chiêu ngắn, vuốt cực mạnh.'],
    lv:[{dur:8,cd:36,spd:1.45,take:0.85,t:0.2,dmg:9.2,rng:36,arc:1,bcd:1.1,bdmg:11,brng:30,barc:0.9},{dur:9,cd:34,spd:1.5,take:0.83,t:0.19,dmg:11,rng:38,arc:1,bcd:1.05,bdmg:12.9,brng:31,barc:0.9},{dur:10,cd:31,spd:1.55,take:0.8,t:0.18,dmg:12.9,rng:40,arc:1.05,bcd:1,bdmg:14.7,brng:32,barc:0.95},{dur:11,cd:29,spd:1.6,take:0.78,t:0.16,dmg:14.7,rng:44,arc:1.15,bcd:0.95,bdmg:17.5,brng:34,barc:1},{dur:13,cd:26,spd:1.65,take:0.75,t:0.14,dmg:17.5,rng:48,arc:1.25,bcd:0.85,bdmg:21,brng:36,barc:1.05}]},
  giant:{fb:'HOÁ KHỔNG LỒ!',name:'Trái Khổng Lồ',short:'Khổng Lồ',icon:'giant',type:'form',form:true,wt:0.4,
    desc:'Biến hình thành người khổng lồ: giậm chân gây chấn động, nghiền nát quái chạm vào và chịu đòn cực tốt. Khi chưa biến hình vẫn thỉnh thoảng giậm chân.',
    up:[null,'Biến hình lâu hơn, giậm mạnh hơn.','Hồi chiêu nhanh hơn, giáp dày hơn.','Chấn động rộng hơn, nghiền mạnh hơn.','Biến hình rất lâu, hồi chiêu ngắn, giậm cực mạnh.'],
    lv:[{dur:9,cd:46,spd:0.92,take:0.55,t:1.1,dmg:14.4,rng:74,kn:32,crush:14,cdmg:5.1,bcd:4.2,bdmg:10.8,brng:46},{dur:10,cd:44,spd:0.94,take:0.52,t:1.05,dmg:17.1,rng:80,kn:34,crush:15,cdmg:5.95,bcd:4,bdmg:12.6,brng:48},{dur:11,cd:40,spd:0.96,take:0.5,t:1,dmg:21,rng:88,kn:36,crush:16,cdmg:7.65,bcd:3.8,bdmg:14.4,brng:50},{dur:12,cd:37,spd:0.98,take:0.47,t:0.95,dmg:24,rng:98,kn:40,crush:17,cdmg:9.35,bcd:3.5,bdmg:17.1,brng:54},{dur:14,cd:34,spd:1,take:0.45,t:0.85,dmg:30,rng:110,kn:44,crush:19,cdmg:11.9,bcd:3.2,bdmg:21,brng:58}]},
  phoenix:{fb:'HOÁ PHƯỢNG HOÀNG!',name:'Trái Phượng Hoàng',short:'Phượng',icon:'phoenix',type:'form',form:true,wt:0.4,
    desc:'Biến hình thành Phượng Hoàng: bắn mưa lông lửa tự tìm quái và hồi máu dần. Khi chưa biến hình vẫn thỉnh thoảng bắn lông lửa.',
    up:[null,'Biến hình lâu hơn, lông lửa mạnh hơn.','Hồi chiêu nhanh hơn, hồi máu nhiều hơn.','Bắn nhiều lông hơn, lông xuyên 3 quái.','Biến hình rất lâu, hồi chiêu ngắn, mưa lửa cực mạnh.'],
    lv:[{dur:8,cd:42,spd:1.15,take:0.8,t:0.45,n:4,dmg:6,pierce:2,heal:2.16,bcd:1.8,bn:2,bdmg:6},{dur:9,cd:40,spd:1.15,take:0.78,t:0.42,n:4,dmg:7.4,pierce:2,heal:2.88,bcd:1.7,bn:2,bdmg:7.4},{dur:10,cd:36,spd:1.2,take:0.75,t:0.4,n:5,dmg:8,pierce:2,heal:3.6,bcd:1.6,bn:3,bdmg:8},{dur:11,cd:34,spd:1.2,take:0.72,t:0.38,n:6,dmg:9.3,pierce:3,heal:4.32,bcd:1.5,bn:3,bdmg:9.3},{dur:13,cd:30,spd:1.25,take:0.7,t:0.34,n:7,dmg:11.3,pierce:3,heal:5.76,bcd:1.4,bn:4,bdmg:11.3}]}
};
const PDEF={
  power:{name:'Sức Mạnh',icon:'power',desc:'+10% sát thương cho mọi chiêu.'},
  magnet:{name:'Nam Châm',icon:'magnet',desc:'+30% bán kính hút kinh nghiệm.'},
  vital:{name:'Sinh Lực',icon:'vital',desc:'+20 HP tối đa (và hồi lại lượng đó).'},
  boots:{name:'Giày Gió',icon:'boots',desc:'+8% tốc độ chạy.'},
  clock:{name:'Đồng Hồ Cát',icon:'clock',desc:'Chiêu thức hồi nhanh hơn 8%.'},
  armor:{name:'Áo Giáp',icon:'armor',desc:'Giảm 8% sát thương nhận vào.'}
};
const ED={
  crab:{spr:'crab',hp:13,spd:24,dmg:7,r:5,xp:1},
  jelly:{spr:'jelly',hp:8,spd:38,dmg:5,r:5,xp:1,wob:true},
  skel:{spr:'skel',hp:22,spd:30,dmg:9,r:6,xp:2},
  ghost:{spr:'ghost',hp:11,spd:48,dmg:7,r:5,xp:1},
  kraken:{spr:'kraken',hp:520,spd:20,dmg:16,r:13,xp:40,boss:true,scale:2}
};
const WAVE_NAMES={jelly:'ĐỢT SỨA ĐANG TỚI!',crab:'ĐỢT CUA ĐANG TỚI!',skel:'ĐỢT XƯƠNG ĐANG TỚI!',ghost:'ĐỢT MA ĐANG TỚI!'};
const WAVE_ORDER=['jelly','crab','skel','ghost'];
const WP_TIMES=[150,270,390,510];
const WIN_TIME=600;
const BASE_SPEED=72;
const needFor=l=>Math.round(TUNE.needA+TUNE.needB*l+TUNE.needC*l*l);
