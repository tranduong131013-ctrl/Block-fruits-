/* Mã hoá gói dữ liệu nhị phân (snapshot), dùng chung cho server (Node) và trình duyệt.
   Mỗi gói = JSON nhỏ (trạng thái, sự kiện) + các khối nhị phân cho quái, vật phẩm, đạn.
   Toạ độ lưu dạng số nguyên 16 bit, tính tương đối so với tâm vùng nhìn. */
const Codec = (function () {
  const te = new TextEncoder(), td = new TextDecoder();
  const c16 = v => v > 32767 ? 32767 : v < -32768 ? -32768 : v;
  function encode(head, cx, cy, en, pk, pr, eb) {
    const js = te.encode(JSON.stringify(head));
    const buf = new Uint8Array(1 + 2 + js.length + 2 + en.length * 8 + 2 + pk.length * 8 + 2 + pr.length * 8 + 2 + eb.length * 4);
    const dv = new DataView(buf.buffer); let o = 0;
    buf[o++] = 1; dv.setUint16(o, js.length); o += 2; buf.set(js, o); o += js.length;
    dv.setUint16(o, en.length); o += 2;
    for (const e of en) { dv.setUint16(o, e[0] & 65535); buf[o + 2] = (e[1] & 15) | ((e[5] & 15) << 4); dv.setInt16(o + 3, c16(e[2] - cx)); dv.setInt16(o + 5, c16(e[3] - cy)); buf[o + 7] = e[4] & 255; o += 8; }
    dv.setUint16(o, pk.length); o += 2;
    for (const k of pk) { dv.setUint16(o, k[0] & 65535); buf[o + 2] = k[1] & 255; dv.setInt16(o + 3, c16(k[2] - cx)); dv.setInt16(o + 5, c16(k[3] - cy)); buf[o + 7] = Math.min(255, k[4]); o += 8; }
    dv.setUint16(o, pr.length); o += 2;
    for (const q of pr) { dv.setInt16(o, c16(q[0] - cx)); dv.setInt16(o + 2, c16(q[1] - cy)); dv.setUint16(o + 4, ((q[4] & 15) << 12) | (Math.max(-2047, Math.min(2047, q[2])) & 4095)); dv.setInt16(o + 6, c16(q[3])); o += 8; }
    dv.setUint16(o, eb.length); o += 2;
    for (const b of eb) { dv.setInt16(o, c16(b[0] - cx)); dv.setInt16(o + 2, c16(b[1] - cy)); o += 4; }
    return buf;
  }
  function decode(ab) {
    const buf = ab instanceof Uint8Array ? ab : new Uint8Array(ab), dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength); let o = 0;
    if (buf[o++] !== 1) return null;
    const jl = dv.getUint16(o); o += 2;
    const head = JSON.parse(td.decode(buf.subarray(o, o + jl))); o += jl;
    const cx = head.c[0], cy = head.c[1];
    let n = dv.getUint16(o); o += 2; const en = new Array(n);
    for (let i = 0; i < n; i++) { en[i] = [dv.getUint16(o), buf[o + 2] & 15, dv.getInt16(o + 3) + cx, dv.getInt16(o + 5) + cy, buf[o + 7], buf[o + 2] >> 4]; o += 8; }
    n = dv.getUint16(o); o += 2; const pk = new Array(n);
    for (let i = 0; i < n; i++) { pk[i] = [dv.getUint16(o), buf[o + 2], dv.getInt16(o + 3) + cx, dv.getInt16(o + 5) + cy, buf[o + 7]]; o += 8; }
    n = dv.getUint16(o); o += 2; const pr = new Array(n);
    for (let i = 0; i < n; i++) { const w = dv.getUint16(o + 4); pr[i] = [dv.getInt16(o) + cx, dv.getInt16(o + 2) + cy, ((w & 4095) << 20) >> 20, dv.getInt16(o + 6), w >> 12]; o += 8; }
    n = dv.getUint16(o); o += 2; const eb = new Array(n);
    for (let i = 0; i < n; i++) { eb[i] = [dv.getInt16(o) + cx, dv.getInt16(o + 2) + cy]; o += 4; }
    return { head, en, pk, pr, eb };
  }
  return { encode, decode };
})();
if (typeof module !== 'undefined') module.exports = Codec;
