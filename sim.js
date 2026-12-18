'use strict';
/*
  Fruit Survivor Online - mô phỏng nhiều người chơi (chạy trên server).
  Server giữ toàn bộ thế giới: quái, đạn, vật phẩm, boss. Người chơi chỉ báo vị trí của mình
  và chọn thẻ khi lên cấp. Không phụ thuộc thư viện nào, chỉ cần Node.js.
*/
const fs = require('fs');
const path = require('path');

/* data.js + fruits.js dùng chung với bản chơi một mình, nạp nguyên văn để hai bên luôn giống nhau */
const D = new Function(
  fs.readFileSync(path.join(__dirname, 'data.js'), 'utf8') + '\n' +
  fs.readFileSync(path.join(__dirname, 'fruits.js'), 'utf8') +
  '\nreturn {WKEYS,PKEYS,MAXLV,WDEF,PDEF,ED,WAVE_NAMES,WAVE_ORDER,WP_TIMES,WIN_TIME,BASE_SPEED,needFor,TUNE,STARTERS,MAXSLOTS,FORM_KEYS,makeEngine,buildCardsFor,newWeapon};'
)();
const { WKEYS, PKEYS, MAXLV, WDEF, ED, WAVE_NAMES, WAVE_ORDER, WP_TIMES, WIN_TIME, BASE_SPEED, needFor, TUNE, STARTERS, FORM_KEYS, makeEngine, buildCardsFor, newWeapon } = D;

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const TYPES = ['crab', 'jelly', 'skel', 'ghost', 'kraken'];
const PKT = { gem: 0, coin: 1, heart: 2, chest: 3 };
const VIEW_W = 420, VIEW_H = 240;                 // vùng nhìn giả định, dùng để tính vòng sinh quái
const RING_R = Math.hypot(VIEW_W, VIEW_H) / 2;
const FAR_D = RING_R + 120;
const MAX_PLAYERS = 4;
const REVIVE_TIME = 3;                            // giây đứng cạnh bia mộ để cứu đồng đội
const CARD_TIME = 20;                             // hết giờ chọn thẻ thì tự chọn ngẫu nhiên

class Sim {
  constructor() {
    this.t = 0; this.E = []; this.PR = []; this.PK = []; this.EB = [];
    this.P = []; this.ev = []; this.uid = 0;
    /* bộ máy trái dùng chung (fruits.js): máy chủ chỉ cung cấp quái, sát thương và cách gửi hiệu ứng */
    this.eng = makeEngine({
      E: this.E, PR: this.PR,
      t: () => this.t,
      hurt: (e, base, kx, ky, quiet, owner) => this.hurtEnemy(e, base, kx, ky, quiet, owner),
      fx: (code, x, y, a, b, c, d) => {
        if (this.ev.length > 700) return;
        const v = [code, Math.round(x), Math.round(y)], r = n => n === undefined ? undefined : Math.round(n * 100) / 100;
        for (const n of [a, b, c, d]) { if (n === undefined) break; v.push(r(n)); }
        this.ev.push(v);
      },
      heal: (p, v) => { p.hp = Math.min(p.maxHp, p.hp + v); this.ev.push(['g', Math.round(p.x), Math.round(p.y - 12), v]); }
    });
    this.wp = null; this.boss = null; this.wpIdx = 0; this.bossIdx = 0;
    this.waveType = null; this.waveUntil = 0; this.nextWave = TUNE.w0; this.waveIdx = 0;
    this.over = false; this.win = false; this.kills = 0; this.coins = 0;
    this.gHead = new Int32Array(2048); this.gNext = new Int32Array(1024);
  }

  /* ───────── người chơi ───────── */
  addPlayer(id, name, starter) {
    if (this.P.length >= MAX_PLAYERS) return null;
    let idx = 0; while (this.P.some(p => p.idx === idx)) idx++;
    const k = STARTERS.includes(starter) ? starter : 'ice';
    const a = idx * TAU / 4;
    const p = {
      id, idx, name, x: idx ? Math.cos(a) * 26 : 0, y: idx ? Math.sin(a) * 26 : 0, hp: 100, maxHp: 100, lvl: 1, xp: 0, need: needFor(1),
      w: {}, pa: {}, inv: 1.5, dead: false, revive: 0, diedAt: 0, pending: 0, chestPending: 0, cards: null, cardMode: 'level', cardDeadline: 0,
      rerolls: 2, kills: 0, dmg: 0, coins: 0, face: 1, lastPos: 0, out: [], msgs: [], emote: null, emoteUntil: 0, view: { w: 430, h: 250 }, lastSt: '', snapN: 0
    };
    p.w[k] = newWeapon(k);
    this.P.push(p);
    return p;
  }
  removePlayer(id) { const i = this.P.findIndex(p => p.id === id); if (i >= 0) this.P.splice(i, 1); }
  getPlayer(id) { return this.P.find(p => p.id === id) || null; }

  /* vị trí do máy người chơi báo lên. Mỗi người có "ngân sách quãng đường" nạp đều theo thời gian thật
     (tốc độ chạy + 25% dung sai), nên gửi dồn nhiều gói cũng không thể chạy nhanh hơn mức cho phép. */
  setPos(p, x, y, nowMs) {
    if (p.dead || !Number.isFinite(x) || !Number.isFinite(y)) return;
    const dt = Math.min(0.6, Math.max(0, (nowMs - p.lastPos) / 1000)); p.lastPos = nowMs;
    const sp = BASE_SPEED * (1 + 0.08 * (p.pa.boots || 0)) * this.eng.speedMul(p) * 1.25, cap = sp * 0.6 + 6;
    p.mb = Math.min(cap, (p.mb == null ? cap : p.mb) + sp * dt);
    let dx = x - p.x, dy = y - p.y; const d = Math.hypot(dx, dy);
    if (d > p.mb) { dx *= p.mb / d; dy *= p.mb / d; }
    p.mb -= Math.hypot(dx, dy);
    if (Math.abs(dx) > 0.1) p.face = dx < 0 ? -1 : 1;
    p.x += dx; p.y += dy;
  }
  /* bấm nút biến hình */
  form(p) {
    if (p.dead || p.cards || !this.eng.tryForm(p)) return;
    p.msgs.push(['ban', WDEF[this.eng.formKey(p)].fb, '', 1500]);
  }
  emote(p, k) { if (Number.isInteger(k) && k >= 0 && k < 4) { p.emote = k; p.emoteUntil = this.t + 2.5; } }

  /* ───────── hệ số ───────── */
  hpMul() { const t = this.t; return 1 + t / TUNE.hpT + Math.pow(t / TUNE.hpQ, TUNE.hpE); }
  xpMul() { return 1 + this.t / TUNE.xpT; }
  dmgMul(p) { return TUNE.dmg * (1 + 0.10 * (p.pa.power || 0)); }
  magnetR(p) { return 30 * (1 + 0.3 * (p.pa.magnet || 0)); }
  speedMul(p) { return 1 + 0.08 * (p.pa.boots || 0); }
  cdMul(p) { return 1 - 0.08 * (p.pa.clock || 0); }
  armorMul(p) { return 1 - 0.08 * (p.pa.armor || 0); }
  ban(title, sub, ms) { this.ev.push(['ban', title, sub, ms]); }

  /* ───────── quái ───────── */
  spawn(type, x, y) {
    const d = ED[type], boss = !!d.boss, hp = d.hp * (boss ? 1 : this.hpMul());
    const e = {
      id: ++this.uid, ty: TYPES.indexOf(type), type, x, y, hp, maxHp: hp,
      spd: d.spd * rnd(0.9, 1.1) * (boss ? 1 : 1 + this.t / TUNE.spdT), dmg: d.dmg * (boss ? 1 : 1 + this.t / TUNE.edT),
      r: d.r, xp: d.xp, wob: !!d.wob, boss, kx: 0, ky: 0, flash: 0, slowT: 0, hf: [0, 0, 0, 0], shoot: 2, dead: false, gi: -1
    };
    this.E.push(e); return e;
  }
  ringPos(alive, extra) {
    const p = alive[(Math.random() * alive.length) | 0], R = RING_R + (extra || 26), a = rnd(0, TAU);
    return { x: p.x + Math.cos(a) * R, y: p.y + Math.sin(a) * R };
  }
  pickType() {
    const t = this.t, w = { crab: 1, jelly: 1 };
    if (t > 25) w.skel = Math.min(1.6, (t - 25) / 40);
    if (t > 80) w.ghost = Math.min(1.4, (t - 80) / 50);
    if (this.waveType && t < this.waveUntil && w[this.waveType]) w[this.waveType] *= 5;
    let sum = 0; for (const k in w) sum += w[k];
    let r = Math.random() * sum; for (const k in w) { r -= w[k]; if (r <= 0) return k; }
    return 'crab';
  }
  desired() {
    const t = this.t; let n = TUNE.n0 + TUNE.n1 * t + Math.pow(t / 60, TUNE.nE) * TUNE.n2;
    if (this.waveType && t < this.waveUntil) n *= TUNE.wm;
    return Math.round(n);
  }

  /* sát thương và hạ gục */
  hurtEnemy(e, base, kx, ky, quiet, owner) {
    if (e.dead) return;
    let d = base * this.dmgMul(owner); const crit = Math.random() < 0.1; if (crit) d *= 2;
    d = Math.max(1, Math.round(d)); e.hp -= d; e.flash = 0.08; owner.dmg += d;
    if (kx || ky) { const m = Math.hypot(kx, ky) || 1, k = Math.min(m, 140) / m, bm = e.boss ? 0.15 : 1; e.kx += kx * k * bm; e.ky += ky * k * bm; }
    if ((!quiet || crit || Math.random() < 0.3) && this.ev.length < 500) this.ev.push(['h', Math.round(e.x), Math.round(e.y - e.r - 4), d, crit ? 1 : 0, owner.idx]);
    if (e.hp <= 0) this.killEnemy(e, owner);
  }
  dropPickup(type, x, y, v) { this.PK.push({ type, x, y, v, to: 0, fly: false, sp: 60, id: ++this.uid }); }
  killEnemy(e, owner) {
    if (e.dead) return;
    e.dead = true; this.kills++; owner.kills++;
    this.ev.push(['k', Math.round(e.x), Math.round(e.y), e.boss ? 1 : 0]);
    if (e.boss) {
      this.boss = null; this.dropPickup('chest', e.x, e.y, 1);
      for (let i = 0; i < 10; i++) this.dropPickup('gem', e.x + rnd(-18, 18), e.y + rnd(-18, 18), 5);
      this.ban('HẢI QUÁI ĐÃ BỊ HẠ', 'Nhặt rương kho báu!', 3000);
      return;
    }
    this.dropPickup('gem', e.x, e.y, Math.max(1, Math.round((Math.random() < 0.06 ? 5 : e.xp) * this.xpMul())));
    if (Math.random() < 0.035) this.dropPickup('heart', e.x + rnd(-4, 4), e.y + rnd(-4, 4), 1);
    else if (Math.random() < 0.08) this.dropPickup('coin', e.x + rnd(-5, 5), e.y + rnd(-5, 5), 1);
  }
  hurtPlayer(p, d) {
    if (p.inv > 0 || p.dead || p.cards) return;
    const n = Math.max(1, Math.round(d * this.armorMul(p) * this.eng.takeMul(p)));
    p.hp -= n; p.inv = 0.55;
    this.ev.push(['pd', Math.round(p.x), Math.round(p.y - 12), n, p.id]);
    if (p.hp <= 0) {
      p.hp = 0; p.dead = true; p.revive = 0; p.diedAt = this.t;
      this.ev.push(['dead', Math.round(p.x), Math.round(p.y), p.id]);
    }
  }

  updateEB(dt, alive) {
    const EB = this.EB;
    for (let i = EB.length - 1; i >= 0; i--) {
      const b = EB[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      for (const p of alive) { const dx = b.x - p.x, dy = b.y - p.y; if (dx * dx + dy * dy < 49) { this.hurtPlayer(p, b.dmg); b.life = 0; break; } }
      if (b.life <= 0) { EB[i] = EB[EB.length - 1]; EB.pop(); }
    }
  }

  /* quái di chuyển, tách nhau bằng lưới, chạm người chơi */
  updateEnemies(dt, alive) {
    const E = this.E, t = this.t;
    let minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9, cnt = 0;
    for (const e of E) { if (e.dead || e.boss) continue; cnt++; if (e.x < minx) minx = e.x; if (e.x > maxx) maxx = e.x; if (e.y < miny) miny = e.y; if (e.y > maxy) maxy = e.y; }
    const GC = 24; let gw = 0, gh = 0;
    if (cnt) {
      gw = Math.min(180, ((maxx - minx) / GC | 0) + 1); gh = Math.min(180, ((maxy - miny) / GC | 0) + 1);
      if (this.gHead.length < gw * gh) this.gHead = new Int32Array(gw * gh);
      if (this.gNext.length < E.length) this.gNext = new Int32Array(E.length * 2);
      this.gHead.fill(-1, 0, gw * gh);
      for (let i = 0; i < E.length; i++) {
        const e = E[i]; e.gi = -1; if (e.dead || e.boss) continue;
        const cx = ((e.x - minx) / GC) | 0, cy = ((e.y - miny) / GC) | 0; if (cx >= gw || cy >= gh) continue;
        const idx = cy * gw + cx; this.gNext[i] = this.gHead[idx]; this.gHead[idx] = i; e.gi = idx;
      }
    }
    for (let i = 0; i < E.length; i++) {
      const e = E[i]; if (e.dead) continue;
      let bp = null, bd = 1e12;
      for (const p of alive) { const dx = p.x - e.x, dy = p.y - e.y, d2 = dx * dx + dy * dy; if (d2 < bd) { bd = d2; bp = p; } }
      const d = Math.sqrt(bd) || 1, dx = bp.x - e.x, dy = bp.y - e.y;
      const sp = e.spd * (e.slowT > t ? 0.55 : 1);
      let vx = dx / d * sp, vy = dy / d * sp;
      if (e.wob) { const s = Math.sin(t * 4 + e.id) * 0.7; vx += -dy / d * sp * s; vy += dx / d * sp * s; }
      e.x += (vx + e.kx) * dt; e.y += (vy + e.ky) * dt;
      const dec = Math.max(0, 1 - 8 * dt); e.kx *= dec; e.ky *= dec;
      if (e.flash > 0) e.flash -= dt;
      if (e.gi >= 0 && !e.boss) {
        const cx = e.gi % gw, cy = (e.gi / gw) | 0;
        for (let yy = cy - 1; yy <= cy + 1; yy++) {
          if (yy < 0 || yy >= gh) continue;
          for (let xx = cx - 1; xx <= cx + 1; xx++) {
            if (xx < 0 || xx >= gw) continue;
            for (let j = this.gHead[yy * gw + xx]; j !== -1; j = this.gNext[j]) {
              if (j <= i) continue;
              const o = E[j]; if (o.dead) continue;
              const ax = e.x - o.x, ay = e.y - o.y, dd = ax * ax + ay * ay, mr = (e.r + o.r) * 0.85;
              if (dd < mr * mr && dd > 0.0001) {
                const dist = Math.sqrt(dd), push = Math.min((mr - dist) * 0.5, 60 * dt), nx = ax / dist, ny = ay / dist;
                e.x += nx * push; e.y += ny * push; if (!o.boss) { o.x -= nx * push; o.y -= ny * push; }
              }
            }
          }
        }
      }
      const rr = (e.r + 4) * (e.r + 4);
      for (const p of alive) { const ax = p.x - e.x, ay = p.y - e.y; if (ax * ax + ay * ay < rr) this.hurtPlayer(p, e.dmg); }
      if (d > FAR_D && !e.boss) { const pos = this.ringPos(alive, 20); e.x = pos.x; e.y = pos.y; }
      if (e.boss) {
        e.shoot -= dt;
        if (e.shoot <= 0) { e.shoot = 3.2; const n = 10, off = rnd(0, TAU); for (let k = 0; k < n; k++) { const a = off + k * TAU / n; this.EB.push({ x: e.x, y: e.y, vx: Math.cos(a) * 58, vy: Math.sin(a) * 58, life: 4, dmg: 8 }); } }
      }
    }
  }

  /* ───────── vật phẩm, kinh nghiệm, thẻ ───────── */
  gainXP(p, v) { p.xp += v; while (p.xp >= p.need) { p.xp -= p.need; p.lvl++; p.need = needFor(p.lvl); p.pending++; } }
  collect(k, p) {
    if (k.type === 'gem') this.gainXP(p, k.v);
    else if (k.type === 'coin') { p.coins += k.v; this.coins += k.v; }
    else if (k.type === 'heart') { const h = Math.round(p.maxHp * 0.15); p.hp = Math.min(p.maxHp, p.hp + h); this.ev.push(['g', Math.round(p.x), Math.round(p.y - 12), h]); }
    else if (k.type === 'chest') { p.coins += 20; this.coins += 20; p.pending++; p.chestPending++; p.msgs.push(['ban', 'RƯƠNG KHO BÁU', 'Chọn một phần thưởng miễn phí!', 2200]); }
  }
  updatePickups(dt, alive) {
    const PK = this.PK;
    for (let i = PK.length - 1; i >= 0; i--) {
      const k = PK[i], rr = k.type === 'chest' ? 12 : 6;
      let tp = k.to ? alive.find(p => p.id === k.to) : null;
      if (!tp) {
        k.to = 0; k.fly = false;
        let bd = 1e12, bp = null;
        for (const p of alive) {
          if (k.type === 'heart' && p.hp >= p.maxHp) continue;
          const dx = p.x - k.x, dy = p.y - k.y, d2 = dx * dx + dy * dy; if (d2 < bd) { bd = d2; bp = p; }
        }
        if (!bp) continue;
        if (k.type !== 'chest') { const R = this.magnetR(bp); if (bd < R * R) { k.fly = true; k.to = bp.id; tp = bp; k.sp = 60; } }
        if (!tp) { if (bd < rr * rr) { this.collect(k, bp); PK[i] = PK[PK.length - 1]; PK.pop(); } continue; }
      }
      const dx = tp.x - k.x, dy = tp.y - k.y, d = Math.hypot(dx, dy) || 1;
      k.sp += 520 * dt; const m = Math.min(k.sp * dt, d); k.x += dx / d * m; k.y += dy / d * m;
      if (Math.hypot(tp.x - k.x, tp.y - k.y) < rr) { this.collect(k, tp); PK[i] = PK[PK.length - 1]; PK.pop(); }
    }
    if (PK.length > 520 && alive.length) {
      for (let i = 0; i < PK.length && PK.length > 400; i++) {
        const k = PK[i]; if (k.type !== 'gem') continue;
        let bd = 1e12, bp = null; for (const p of alive) { const dx = p.x - k.x, dy = p.y - k.y, d2 = dx * dx + dy * dy; if (d2 < bd) { bd = d2; bp = p; } }
        if (bd > 400 * 400) { this.gainXP(bp, k.v); PK[i] = PK[PK.length - 1]; PK.pop(); i--; }
      }
    }
  }

  /* gộp các viên kinh nghiệm nằm sát nhau để không tràn màn hình và đỡ tốn băng thông */
  mergeGems() {
    const PK = this.PK; let ng = 0; for (const k of PK) if (k.type === 'gem' && !k.fly) ng++;
    if (ng <= 150) return;
    const cells = new Map(); let w = 0;
    for (let i = 0; i < PK.length; i++) {
      const k = PK[i];
      if (k.type === 'gem' && !k.fly) {
        const key = Math.floor(k.x / 16) * 100003 + Math.floor(k.y / 16), o = cells.get(key);
        if (o) { o.v += k.v; continue; }
        cells.set(key, k);
      }
      PK[w++] = k;
    }
    PK.length = w;
  }

  buildCards(p) { return buildCardsFor(p.w, p.pa, p.cardMode, p.lvl); }
  openCards(p) {
    p.cardMode = p.chestPending > 0 ? 'chest' : 'level';
    p.cards = this.buildCards(p); p.cardDeadline = this.t + CARD_TIME;
    p.out.push({ t: 'cards', cards: p.cards, rerolls: p.rerolls, mode: p.cardMode, lvl: p.lvl, secs: CARD_TIME });
  }
  pick(p, i) {
    if (!p.cards || !Number.isInteger(i) || i < 0 || i >= p.cards.length) return;
    const c = p.cards[i];
    if (c.kind === 'w') { if (!p.w[c.key]) p.w[c.key] = newWeapon(c.key); else p.w[c.key].lvl = c.to; }
    else if (c.kind === 'p') { p.pa[c.key] = c.to; if (c.key === 'vital') { p.maxHp += 20; p.hp = Math.min(p.maxHp, p.hp + 20); } }
    else if (c.kind === 'heal') p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.45));
    else if (c.kind === 'coin') { p.coins += 25; this.coins += 25; }
    if (p.cardMode === 'chest' && p.chestPending > 0) p.chestPending--;
    p.pending = Math.max(0, p.pending - 1);
    p.cards = null; p.inv = Math.max(p.inv, 0.8);
  }
  reroll(p) {
    if (!p.cards || p.rerolls <= 0) return;
    p.rerolls--; p.cards = this.buildCards(p); p.cardDeadline = this.t + CARD_TIME;
    p.out.push({ t: 'cards', cards: p.cards, rerolls: p.rerolls, mode: p.cardMode, lvl: p.lvl, secs: CARD_TIME });
  }

  /* hồi sinh đồng đội: đứng gần bia mộ đủ lâu */
  updateRevive(dt) {
    for (const d of this.P) {
      if (!d.dead) continue;
      let near = false;
      for (const a of this.P) { if (a.dead || a.cards) continue; const dx = a.x - d.x, dy = a.y - d.y; if (dx * dx + dy * dy < 26 * 26) { near = true; break; } }
      if (near) d.revive += dt; else d.revive = Math.max(0, d.revive - dt * 0.5);
      if (d.revive >= REVIVE_TIME) {
        d.dead = false; d.revive = 0; d.hp = Math.round(d.maxHp * 0.5); d.inv = 2.5;
        this.ev.push(['rv', Math.round(d.x), Math.round(d.y), d.id]);
      }
    }
  }

  /* sự kiện vòng xoáy và Hải Quái */
  updateEvents(dt, alive) {
    if (this.wpIdx < WP_TIMES.length && this.t >= WP_TIMES[this.wpIdx] && !this.wp && !this.boss) {
      let cx = 0, cy = 0; for (const p of alive) { cx += p.x; cy += p.y; } cx /= alive.length; cy /= alive.length;
      const a = rnd(0, TAU), R = 270;
      this.wp = { x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R, r: 24, t: 0, dur: 55 }; this.wpIdx++;
      this.ban('MỘT VÒNG XOÁY VỪA XUẤT HIỆN', 'Đi theo mũi tên ở mép màn hình. Hải Quái đang chờ bên trong.', 4200);
    }
    if (this.wp) {
      this.wp.t += dt;
      let hit = false;
      for (const p of alive) { const dx = p.x - this.wp.x, dy = p.y - this.wp.y; if (dx * dx + dy * dy < this.wp.r * this.wp.r) { hit = true; break; } }
      if (hit) {
        const idx = this.bossIdx++, np = alive.length, b = this.spawn('kraken', this.wp.x, this.wp.y);
        b.hp = b.maxHp = ED.kraken.hp * (1 + idx * 0.9) * (1 + 0.8 * (np - 1)); b.dmg = ED.kraken.dmg * (1 + idx * 0.2); this.boss = b;
        this.ev.push(['s', Math.round(this.wp.x), Math.round(this.wp.y)]); this.wp = null;
        this.ban('HẢI QUÁI XUẤT HIỆN!', 'Hạ nó để mở rương kho báu.', 3000);
      } else if (this.wp.t >= this.wp.dur) { this.wp = null; this.ban('VÒNG XOÁY ĐÃ KHÉP LẠI', '', 2000); }
    }
  }

  /* ───────── một bước mô phỏng ───────── */
  step(dt) {
    if (this.over) return;
    this.t += dt; const t = this.t;
    const alive = this.P.filter(p => !p.dead);
    for (const p of this.P) {
      if (p.inv > 0) p.inv -= dt;
      if (p.dead) continue;
      if (p.hp < p.maxHp && TUNE.regen > 0) p.hp = Math.min(p.maxHp, p.hp + TUNE.regen * dt);
      if (p.cards && t > p.cardDeadline) this.pick(p, (Math.random() * p.cards.length) | 0);
      if (p.emote !== null && t > p.emoteUntil) p.emote = null;
    }
    this.updateRevive(dt);
    if (alive.length) {
      if (t >= this.nextWave) {
        this.waveType = WAVE_ORDER[this.waveIdx % WAVE_ORDER.length]; this.waveIdx++; this.waveUntil = t + 18; this.nextWave = t + 55;
        this.ban(WAVE_NAMES[this.waveType], '', 2200);
      }
      if (this.waveType && t >= this.waveUntil) this.waveType = null;
      const np = alive.length;
      const cap = Math.min(600, TUNE.cap * (1 + 0.5 * (np - 1)));
      const want = Math.min(cap, Math.round(this.desired() * (1 + 0.65 * (np - 1))));
      let n = Math.min(8, want - this.E.length);
      while (n-- > 0) {
        const pos = this.ringPos(alive), type = this.pickType(); this.spawn(type, pos.x, pos.y);
        if (Math.random() < 0.03 && this.E.length < want - 6) for (let k = 0; k < 5; k++) this.spawn(type, pos.x + rnd(-12, 12), pos.y + rnd(-12, 12));
      }
      this.updateEnemies(dt, alive);
      this.eng.update(dt, this.P); this.updateEB(dt, alive); this.updatePickups(dt, alive); this.updateEvents(dt, alive);
    }
    let w = 0; for (let i = 0; i < this.E.length; i++) if (!this.E[i].dead) this.E[w++] = this.E[i]; this.E.length = w;
    for (const p of this.P) if (!p.dead && p.pending > 0 && !p.cards) this.openCards(p);
    this.tickN = (this.tickN || 0) + 1; if (this.tickN % 30 === 0) this.mergeGems();
    if (!this.P.length || this.P.every(p => p.dead)) { this.over = true; this.win = false; }
    else if (t >= WIN_TIME) { this.over = true; this.win = true; }
  }

  /* ───────── dữ liệu gửi cho từng người chơi ───────── */
  /* trả về phần JSON nhỏ (head) và các mảng quái/vật phẩm/đạn; server mã hoá bằng codec.js */
  snapshot(me) {
    const t = this.t, cam = me.dead ? (this.P.find(q => !q.dead) || me) : me, cx = Math.round(cam.x), cy = Math.round(cam.y);
    const hx = Math.min(330, Math.max(120, me.view.w / 2 + 50)), hy = Math.min(300, Math.max(100, me.view.h / 2 + 50));
    const inb = (x, y) => Math.abs(x - cx) < hx && Math.abs(y - cy) < hy;
    const en = [];
    for (const e of this.E) if (!e.dead && inb(e.x, e.y)) en.push([e.id, e.ty, Math.round(e.x), Math.round(e.y), Math.max(1, Math.ceil(e.hp / e.maxHp * 100)), (e.flash > 0 ? 1 : 0) | (e.slowT > t ? 2 : 0)]);
    const pr = []; for (const q of this.PR) if (inb(q.x, q.y)) pr.push([Math.round(q.x), Math.round(q.y), Math.round(q.vx), Math.round(q.vy), q.k | 0]);
    let pk = []; for (const k of this.PK) if (inb(k.x, k.y)) pk.push([k.id, PKT[k.type], Math.round(k.x), Math.round(k.y), k.v]);
    if (pk.length > 160) { for (const q of pk) { const dx = q[2] - cx, dy = q[3] - cy; q.d = dx * dx + dy * dy; } pk.sort((a, b) => a.d - b.d); pk = pk.slice(0, 160); }   // chỉ gửi 160 vật phẩm gần nhất
    const eb = []; for (const b of this.EB) if (inb(b.x, b.y)) eb.push([Math.round(b.x), Math.round(b.y)]);
    const ev = []; let nh = 0, no = 0;
    for (const v of this.ev) {
      if (v[0] === 'ban') { ev.push(v); continue; }
      if (!inb(v[1], v[2])) continue;
      if (v[0] === 'h') { if (v[5] !== me.idx && !v[4] && (++no % 3)) continue; if (++nh > 40) continue; }   // số sát thương của người khác chỉ hiện một phần
      const w = v[0] === 'h' ? v.slice(0, 5) : v.slice(); w[1] = v[1] - cx; w[2] = v[2] - cy; ev.push(w);          // toạ độ tương đối với tâm
    }
    const pl = [];
    for (const q of this.P) {
      if (q === me) continue;
      pl.push([q.id, Math.round(q.x * 10) / 10, Math.round(q.y * 10) / 10, Math.round(q.hp / q.maxHp * 100),
        (q.dead ? 1 : 0) | (q.cards ? 2 : 0) | (q.inv > 0 ? 4 : 0) | (q.face < 0 ? 8 : 0), Math.round(q.revive / REVIVE_TIME * 100),
        q.w.fire ? Math.round(q.w.fire.ang * 100) / 100 : -1, q.w.fire ? q.w.fire.lvl : 0, q.w.lava ? q.w.lava.lvl : 0, q.emote === null ? -1 : q.emote, q.lvl, this.eng.formIdx(q)]);
    }
    const w = {}; for (const k in me.w) w[k] = me.w[k].lvl;
    /* chỉ số ít đổi (cấp, vũ khí...) chỉ gửi khi thay đổi hoặc mỗi 2 giây để tiết kiệm băng thông */
    const st = { mh: me.maxHp, lv: me.lvl, nd: me.need, rr: me.rerolls, w, pa: me.pa, k: me.kills, c: me.coins };
    const sj = JSON.stringify(st); me.snapN++;
    const head = {
      T: Math.round(t * 100) / 100, c: [cx, cy],
      me: { hp: Math.round(me.hp * 10) / 10, xp: me.xp, dead: me.dead ? 1 : 0, rv: Math.round(me.revive / REVIVE_TIME * 100), busy: me.cards ? 1 : 0, x: Math.round(me.x * 10) / 10, y: Math.round(me.y * 10) / 10, fa: me.w.fire ? Math.round(me.w.fire.ang * 100) / 100 : -1, em: me.emote === null ? -1 : me.emote },
      pl, ev, K: this.kills, C: this.coins
    };
    if (sj !== me.lastSt || me.snapN % 30 === 0) { me.lastSt = sj; head.st = st; }
    const fk = this.eng.formKey(me);
    if (fk) { const fw = me.w[fk]; head.me.fm = [Math.round(fw.act * 10) / 10, Math.round(fw.cd * 10) / 10]; }
    if (me.msgs.length) head.m = me.msgs.splice(0);
    if (this.wp) head.wp = [Math.round(this.wp.x), Math.round(this.wp.y), this.wp.r, Math.round(this.wp.t), this.wp.dur];
    if (this.boss) head.bs = [Math.round(this.boss.hp), Math.round(this.boss.maxHp)];
    if (this.waveType && t < this.waveUntil) head.wv = this.waveType;
    return { head, cx, cy, en, pk, pr, eb };
  }

  result() {
    return {
      win: this.win, time: Math.floor(this.t), kills: this.kills,
      players: this.P.map(p => ({ id: p.id, name: p.name, lvl: p.lvl, kills: p.kills, dmg: Math.round(p.dmg), coins: p.coins, dead: p.dead, surv: Math.floor(p.dead ? p.diedAt : this.t) }))
    };
  }
}

module.exports = { Sim, MAX_PLAYERS, STARTERS, REVIVE_TIME, WIN_TIME, WDEF, FORM_KEYS };
