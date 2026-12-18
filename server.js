'use strict';
/*
  Fruit Survivor Online - máy chủ.
  Chỉ cần Node.js 18 trở lên, KHÔNG cần cài thư viện nào:  node server.js
  - Phát trang game (index.html) và nhận kết nối WebSocket ở /ws trên cùng một cổng.
  - Phòng chơi 1-4 người, mô phỏng 30 lần/giây, gửi dữ liệu 15 lần/giây.
  - Bảng xếp hạng lưu ở thư mục data/ (đổi bằng biến môi trường DATA_DIR).
*/
const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { Sim, MAX_PLAYERS, STARTERS } = require('./sim.js');
const Codec = require('./codec.js');

const PORT = +process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const MAX_CONN = +process.env.MAX_CONN || 300;
const MAX_ROOMS = +process.env.MAX_ROOMS || 60;
const MAX_PER_IP = +process.env.MAX_PER_IP || 20;
const TICK_MS = 1000 / 30;
const MAX_PAYLOAD = 4096;
const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/* ───────── bảng xếp hạng ───────── */
const LB_FILE = path.join(DATA_DIR, 'leaderboard.json');
let board = [];
try { fs.mkdirSync(DATA_DIR, { recursive: true }); board = JSON.parse(fs.readFileSync(LB_FILE, 'utf8')).list || []; } catch (_) { board = []; }
board = board.filter(e => e && typeof e.name === 'string' && Number.isFinite(e.time)).slice(0, 200);
let lbDirty = false, lbTimer = null;
const lbSort = (a, b) => b.time - a.time || b.kills - a.kills || b.lvl - a.lvl || a.at - b.at;
function lbSaveSoon() {
  lbDirty = true; if (lbTimer) return;
  lbTimer = setTimeout(() => { lbTimer = null; lbSaveNow(); }, 2000);
}
function lbSaveNow() {
  if (!lbDirty) return; lbDirty = false;
  try { const tmp = LB_FILE + '.tmp'; fs.writeFileSync(tmp, JSON.stringify({ v: 1, list: board })); fs.renameSync(tmp, LB_FILE); } catch (e) { console.error('Không lưu được bảng xếp hạng:', e.message); }
}
function lbAdd(e) {
  /* mỗi tên chỉ giữ tối đa 3 thành tích tốt nhất để một người không chiếm cả bảng */
  board.push(e); board.sort(lbSort);
  const seen = new Map(); board = board.filter(x => { const n = (seen.get(x.name) || 0) + 1; seen.set(x.name, n); return n <= 3; }).slice(0, 50);
  lbSaveSoon();
  return board.indexOf(e) + 1;               // 0 nếu không lọt top
}
const lbTop = n => board.slice(0, n).map(e => ({ name: e.name, time: e.time, kills: e.kills, lvl: e.lvl, party: e.party, win: e.win ? 1 : 0 }));

/* ───────── WebSocket tự viết (RFC 6455, chỉ phần cần dùng) ───────── */
class WS {
  constructor(socket) {
    this.s = socket; this.buf = Buffer.alloc(0); this.frag = null; this.open = true; this.lastRx = Date.now();
    this.onmessage = null; this.onclose = null;
    socket.setNoDelay(true); socket.setTimeout(0);
    socket.on('data', d => { try { this._data(d); } catch (e) { this.close(1011); } });
    socket.on('close', () => this._closed());
    socket.on('error', () => { });
    socket.on('end', () => { try { socket.end(); } catch (_) { } });
  }
  _data(d) {
    this.lastRx = Date.now();
    this.buf = this.buf.length ? Buffer.concat([this.buf, d]) : d;
    for (; ;) {
      if (!this.open) return;
      const b = this.buf; if (b.length < 2) return;
      const fin = !!(b[0] & 0x80), op = b[0] & 0x0f, masked = !!(b[1] & 0x80);
      let len = b[1] & 0x7f, off = 2;
      if (b[0] & 0x70) return this.close(1002);            // bit dự phòng phải bằng 0
      if (!masked) return this.close(1002);                // khung từ trình duyệt luôn có mặt nạ
      if (len === 126) { if (b.length < 4) return; len = b.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (b.length < 10) return; if (b.readUInt32BE(2)) return this.close(1009); len = b.readUInt32BE(6); off = 10; }
      if (len > MAX_PAYLOAD) return this.close(1009);
      if (op >= 8 && (len > 125 || !fin)) return this.close(1002);
      if (b.length < off + 4 + len) return;
      const mask = b.subarray(off, off + 4), pl = Buffer.allocUnsafe(len);
      for (let i = 0; i < len; i++) pl[i] = b[off + 4 + i] ^ mask[i & 3];
      this.buf = b.subarray(off + 4 + len);
      if (op === 8) return this.close(1000);
      if (op === 9) { this._frame(10, pl); continue; }
      if (op === 10) continue;
      if (op === 1 || op === 2 || op === 0) {
        if (op !== 0) { if (this.frag) return this.close(1002); this.frag = { op, parts: [pl], size: len }; }
        else { if (!this.frag) return this.close(1002); this.frag.parts.push(pl); this.frag.size += len; }
        if (this.frag.size > MAX_PAYLOAD) return this.close(1009);
        if (fin) {
          const data = Buffer.concat(this.frag.parts), isText = this.frag.op === 1; this.frag = null;
          if (isText && this.onmessage) this.onmessage(data.toString('utf8'));
        }
        continue;
      }
      return this.close(1002);
    }
  }
  _frame(op, payload) {
    if (!this.open && op !== 8) return;
    const len = payload.length, head = Buffer.from([0x80 | op, len]);       // payload điều khiển luôn < 126 byte
    try { this.s.write(Buffer.concat([head, payload])); } catch (_) { }
  }
  send(str) {
    if (!this.open || this.s.destroyed) return false;
    if (this.s.writableLength > 262144) return false;                          // máy nhận quá chậm: bỏ qua gói này
    const payload = Buffer.from(str, 'utf8'), len = payload.length; let head;
    if (len < 126) head = Buffer.from([0x81, len]);
    else if (len < 65536) { head = Buffer.alloc(4); head[0] = 0x81; head[1] = 126; head.writeUInt16BE(len, 2); }
    else { head = Buffer.alloc(10); head[0] = 0x81; head[1] = 127; head.writeUInt32BE(0, 2); head.writeUInt32BE(len, 6); }
    try { this.s.write(Buffer.concat([head, payload])); } catch (_) { return false; }
    return true;
  }
  sendBin(buf) {
    if (!this.open || this.s.destroyed) return false;
    if (this.s.writableLength > 262144) return false;
    const len = buf.length; let head;
    if (len < 126) head = Buffer.from([0x82, len]);
    else if (len < 65536) { head = Buffer.alloc(4); head[0] = 0x82; head[1] = 126; head.writeUInt16BE(len, 2); }
    else { head = Buffer.alloc(10); head[0] = 0x82; head[1] = 127; head.writeUInt32BE(0, 2); head.writeUInt32BE(len, 6); }
    try { this.s.write(Buffer.concat([head, Buffer.from(buf.buffer, buf.byteOffset, buf.byteLength)])); } catch (_) { return false; }
    return true;
  }
  ping() { this._frame(9, Buffer.alloc(0)); }
  close(code) {
    if (!this.open) return; this.open = false;
    try { const p = Buffer.alloc(2); p.writeUInt16BE(code || 1000, 0); this.s.write(Buffer.concat([Buffer.from([0x88, 2]), p])); this.s.end(); } catch (_) { }
    setTimeout(() => { try { this.s.destroy(); } catch (_) { } }, 1000).unref();
    this._closed();
  }
  terminate() { this.open = false; try { this.s.destroy(); } catch (_) { } this._closed(); }
  _closed() { this.open = false; if (this.onclose) { const f = this.onclose; this.onclose = null; f(); } }
}

/* ───────── trạng thái chung ───────── */
const conns = new Set(), rooms = new Map(), ipCount = new Map();
const now = () => Date.now();
const J = o => JSON.stringify(o);

function cleanName(s) {
  s = String(s == null ? '' : s).normalize('NFC').replace(/[^\p{L}\p{M}\p{N} _.\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 12);
  return s || 'Thuyền viên ' + ((Math.random() * 900 + 100) | 0);
}
function newCode() {
  for (let n = 0; n < 50; n++) { let c = ''; for (let i = 0; i < 4; i++) c += CODE_CHARS[crypto.randomInt(CODE_CHARS.length)]; if (!rooms.has(c)) return c; }
  return null;
}

class Room {
  constructor(code, pub) { this.code = code; this.pub = pub; this.clients = []; this.host = null; this.state = 'lobby'; this.sim = null; this.last = 0; this.tickN = 0; this.created = now(); }
  lobbyMsg() { return { t: 'lobby', code: this.code, pub: this.pub ? 1 : 0, host: this.host ? this.host.id : null, state: this.state, players: this.clients.map(c => ({ id: c.id, name: c.name, starter: c.starter, ready: c.ready ? 1 : 0 })) }; }
  broadcast(o) { const s = J(o); for (const c of this.clients) c.ws.send(s); }
  sendLobby() { this.broadcast(this.lobbyMsg()); }
}

function leaveRoom(c) {
  const room = c.room; if (!room) return;
  room.clients = room.clients.filter(x => x !== c); c.room = null; c.ready = false;
  if (room.state === 'run' && room.sim) room.sim.removePlayer(c.id);
  if (!room.clients.length) { rooms.delete(room.code); return; }
  if (room.host === c) room.host = room.clients[0];
  room.sendLobby();
}
function joinRoom(c, room) {
  leaveRoom(c);
  room.clients.push(c); c.room = room; c.ready = false;
  if (!room.host) room.host = c;
  room.sendLobby();
}
function err(c, m) { c.ws.send(J({ t: 'err', m })); }

function startRun(room) {
  room.sim = new Sim(); room.state = 'run'; room.last = now(); room.tickN = 0;
  for (const c of room.clients) { c.p = room.sim.addPlayer(c.id, c.name, c.starter); c.p.view = c.view; }
  const players = room.clients.map(c => ({ id: c.id, name: c.name }));
  for (const c of room.clients) c.ws.send(J({ t: 'go', you: c.id, players }));
  room.sendLobby();
}
function finishRun(room) {
  const r = room.sim.result(), n = r.players.length, ranks = {};
  for (const p of r.players) {
    ranks[p.id] = lbAdd({ name: p.name, time: p.dead ? p.surv : r.time, kills: p.kills, lvl: p.lvl, party: n, win: r.win && !p.dead, at: now() });
  }
  for (const c of room.clients) c.ws.send(J({ t: 'over', win: r.win ? 1 : 0, time: r.time, kills: r.kills, players: r.players, rank: ranks[c.id] || 0 }));
  room.state = 'lobby'; room.sim = null;
  for (const c of room.clients) { c.ready = false; c.p = null; }
  room.sendLobby();
}

function tick() {
  const t = now();
  for (const room of rooms.values()) {
    if (room.state !== 'run' || !room.sim) continue;
    try {
      const sim = room.sim, dt = Math.min(0.1, (t - room.last) / 1000); room.last = t; room.tickN++;
      sim.step(dt);
      for (const c of room.clients) { const p = c.p; if (p && p.out.length) for (const m of p.out.splice(0)) c.ws.send(J(m)); }
      if (room.tickN % 2 === 0) {
        for (const c of room.clients) { if (c.p) { const s = sim.snapshot(c.p); c.ws.sendBin(Codec.encode(s.head, s.cx, s.cy, s.en, s.pk, s.pr, s.eb)); } }
        sim.ev.length = 0;
      }
      if (sim.over) finishRun(room);
    } catch (e) {
      console.error('Lỗi trong phòng', room.code, e);
      try { room.broadcast({ t: 'err', m: 'Phòng gặp lỗi và đã đóng.' }); } catch (_) { }
      for (const c of room.clients) { c.room = null; c.p = null; c.ready = false; }
      rooms.delete(room.code);
    }
  }
}

/* ───────── xử lý tin nhắn từ người chơi ───────── */
function onMessage(c, raw) {
  c.tokens = Math.min(80, c.tokens + (now() - c.tokT) / 1000 * 50); c.tokT = now();
  if (c.tokens < 1) { if (++c.spam > 300) c.ws.close(1008); return; }
  c.tokens -= 1;
  let m; try { m = JSON.parse(raw); } catch (_) { return; }
  if (!m || typeof m !== 'object' || typeof m.t !== 'string') return;
  const room = c.room;
  switch (m.t) {
    case 'hello':
      if (c.hello) return;
      c.hello = true; c.name = cleanName(m.name);
      c.ws.send(J({ t: 'welcome', id: c.id, name: c.name, online: conns.size, rooms: rooms.size }));
      return;
    case 'ping': c.ws.send(J({ t: 'pong', n: m.n })); return;
  }
  if (!c.hello) return;
  switch (m.t) {
    case 'name': if (!room || room.state === 'lobby') { c.name = cleanName(m.name); if (room) room.sendLobby(); } return;
    case 'create': {
      if (rooms.size >= MAX_ROOMS) return err(c, 'Máy chủ đang đầy phòng, thử lại sau.');
      const code = newCode(); if (!code) return err(c, 'Không tạo được phòng.');
      const r = new Room(code, false); rooms.set(code, r); joinRoom(c, r); return;
    }
    case 'quick': {
      let r = null;
      for (const x of rooms.values()) if (x.pub && x.state === 'lobby' && x.clients.length < MAX_PLAYERS) { r = x; break; }
      if (!r) {
        if (rooms.size >= MAX_ROOMS) return err(c, 'Máy chủ đang đầy phòng, thử lại sau.');
        const code = newCode(); if (!code) return err(c, 'Không tạo được phòng.');
        r = new Room(code, true); rooms.set(code, r);
      }
      joinRoom(c, r); return;
    }
    case 'join': {
      const code = String(m.code == null ? '' : m.code).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
      const r = rooms.get(code);
      if (!r) return err(c, 'Không tìm thấy phòng ' + code + '.');
      if (r.state !== 'lobby') return err(c, 'Phòng này đang chơi, đợi ván sau nhé.');
      if (r.clients.length >= MAX_PLAYERS) return err(c, 'Phòng đã đủ ' + MAX_PLAYERS + ' người.');
      joinRoom(c, r); return;
    }
    case 'leave': leaveRoom(c); c.ws.send(J({ t: 'left' })); return;
    case 'starter': if (room && room.state === 'lobby' && STARTERS.includes(m.k)) { c.starter = m.k; room.sendLobby(); } return;
    case 'ready': if (room && room.state === 'lobby') { c.ready = !!m.r; room.sendLobby(); } return;
    case 'start': if (room && room.state === 'lobby' && room.host === c) startRun(room); return;
    case 'p': {
      if (!room || room.state !== 'run' || !room.sim || !c.p) return;
      room.sim.setPos(c.p, +m.x, +m.y, now()); return;
    }
    case 'view': { const w = Math.min(700, Math.max(100, +m.w || 430)), h = Math.min(700, Math.max(100, +m.h || 250)); c.view = { w, h }; if (c.p) c.p.view = c.view; return; }
    case 'pick': if (room && room.state === 'run' && room.sim && c.p) room.sim.pick(c.p, m.i); return;
    case 'reroll': if (room && room.state === 'run' && room.sim && c.p) room.sim.reroll(c.p); return;
    case 'form': {
      if (!room || room.state !== 'run' || !room.sim || !c.p) return;
      if (now() - c.formT < 250) return; c.formT = now(); room.sim.form(c.p); return;
    }
    case 'emote': {
      if (!room || room.state !== 'run' || !room.sim || !c.p) return;
      if (now() - c.emoteT < 900) return; c.emoteT = now(); room.sim.emote(c.p, m.k); return;
    }
  }
}

function onConnect(ws, ip) {
  const c = { ws, id: crypto.randomBytes(4).toString('hex'), name: '', hello: false, room: null, p: null, view: { w: 430, h: 250 }, starter: 'ice', ready: false, tokens: 80, tokT: now(), spam: 0, emoteT: 0, formT: 0, ip };
  conns.add(c);
  ws.onmessage = raw => { try { onMessage(c, raw); } catch (e) { console.error('Lỗi xử lý tin nhắn:', e); } };
  ws.onclose = () => {
    conns.delete(c);
    const n = (ipCount.get(ip) || 1) - 1; if (n <= 0) ipCount.delete(ip); else ipCount.set(ip, n);
    try { leaveRoom(c); } catch (e) { console.error(e); }
  };
  return c;
}

/* ───────── HTTP: trang game và API nhỏ ───────── */
const INDEX = path.join(__dirname, 'index.html');
let indexCache = null;
function getIndex() {
  let st; try { st = fs.statSync(INDEX); } catch (_) { return null; }
  if (!indexCache || indexCache.mtime !== st.mtimeMs) {
    const raw = fs.readFileSync(INDEX);
    indexCache = { mtime: st.mtimeMs, raw, gz: zlib.gzipSync(raw, { level: 9 }) };
  }
  return indexCache;
}
const SEC = {
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'SAMEORIGIN',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self' ws: wss:; frame-ancestors 'self'"
};
function sendJSON(res, obj) { const s = J(obj); res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*', ...SEC }); res.end(s); }

const server = http.createServer((req, res) => {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { Allow: 'GET, HEAD' }); return res.end(); }
    const p = (req.url || '/').split('?')[0];
    if (p === '/' || p === '/index.html') {
      const ix = getIndex();
      if (!ix) { res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Thiếu file index.html cạnh server.js'); }
      const gz = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', ...(gz ? { 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' } : {}), ...SEC });
      return res.end(req.method === 'HEAD' ? undefined : (gz ? ix.gz : ix.raw));
    }
    if (p === '/api/leaderboard') return sendJSON(res, { list: lbTop(20), online: conns.size, rooms: rooms.size });
    if (p === '/healthz') return sendJSON(res, { ok: true, online: conns.size, rooms: rooms.size });
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', ...SEC }); res.end('Không tìm thấy');
  } catch (e) { try { res.writeHead(500); res.end(); } catch (_) { } }
});
/* chỉ nhận kết nối WebSocket từ chính trang game của máy chủ này (chặn trang web lạ mượn trình duyệt người chơi để kết nối vào).
   Cần mở thêm tên miền khác thì đặt ALLOWED_ORIGINS="https://a.com,https://b.com"; ALLOW_ANY_ORIGIN=1 để tắt kiểm tra. */
const ALLOW_ANY_ORIGIN = process.env.ALLOW_ANY_ORIGIN === '1';
const EXTRA_ORIGINS = (process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
function originOk(origin, host) {
  if (ALLOW_ANY_ORIGIN) return true;
  let u; try { u = new URL(origin); } catch (_) { return false; }
  if (host && u.host.toLowerCase() === String(host).toLowerCase()) return true;
  return EXTRA_ORIGINS.includes(u.origin.toLowerCase());
}
server.on('upgrade', (req, socket) => {
  try {
    const p = (req.url || '').split('?')[0];
    const key = req.headers['sec-websocket-key'];
    if (p !== '/ws' || String(req.headers.upgrade || '').toLowerCase() !== 'websocket' || !key || req.headers['sec-websocket-version'] !== '13') {
      socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n'); return;
    }
    if (req.headers.origin !== undefined && !originOk(String(req.headers.origin), req.headers.host)) {
      socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n'); return;
    }
    const xff = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    const ip = xff || req.socket.remoteAddress || '?';
    if (conns.size >= MAX_CONN || (ipCount.get(ip) || 0) >= MAX_PER_IP) { socket.end('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n'); return; }
    ipCount.set(ip, (ipCount.get(ip) || 0) + 1);
    const accept = crypto.createHash('sha1').update(key + WS_GUID).digest('base64');
    socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
    onConnect(new WS(socket), ip);
  } catch (e) { try { socket.destroy(); } catch (_) { } }
});

/* nhịp tim: đóng kết nối im lặng quá 45 giây */
setInterval(() => { const t = now(); for (const c of conns) { if (t - c.ws.lastRx > 45000) c.ws.terminate(); else c.ws.ping(); } }, 15000).unref();
/* dọn phòng chờ bỏ quên quá 2 giờ */
setInterval(() => { const t = now(); for (const [k, r] of rooms) if (r.state === 'lobby' && t - r.created > 7200000 && r.clients.length === 0) rooms.delete(k); }, 60000).unref();
const loop = setInterval(tick, TICK_MS);

function shutdown() { clearInterval(loop); lbSaveNow(); try { server.close(); } catch (_) { } setTimeout(() => process.exit(0), 300).unref(); }
process.on('SIGTERM', shutdown); process.on('SIGINT', shutdown);
process.on('uncaughtException', e => console.error('Lỗi không bắt được:', e));

if (require.main === module) {
  server.listen(PORT, () => console.log('Fruit Survivor Online đang chạy: http://localhost:' + PORT + '  (dữ liệu: ' + DATA_DIR + ')'));
}
module.exports = { server, rooms, conns, lbTop, board: () => board };
