// Ghép các file trong client_src/ thành index.html (trang game một-file mà server.js phát đi).
// Chỉ cần chạy khi sửa code giao diện/game:   node build_client.js
const fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const p1 = R('client_src/p1.html'), i = p1.indexOf('</style>') + '</style>'.length;
const head = p1.slice(0, i), body = p1.slice(i);
// data.js (số liệu 16 trái) và fruits.js (bộ máy chạy trái) dùng chung với máy chủ nên nằm ngoài client_src
const parts = ['client_src/p2.js', 'data.js', 'fruits.js', 'client_src/p3.js', 'client_src/p4.js', 'client_src/p5a.js', 'client_src/p5b.js', 'codec.js', 'client_src/p6.js', 'client_src/p7.js'];
const js = "(()=>{'use strict';\n" + parts.map(R).join('\n') + '\n})();\n';
new Function(js);   // kiểm tra cú pháp
const html = '<!doctype html>\n<html lang="vi"><head><meta charset="utf-8">'
  + '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">'
  + '<meta name="theme-color" content="#06101a">\n' + head + '\n</head><body>\n' + body + '<script>\n' + js + '</script>\n</body></html>\n';
fs.writeFileSync(path.join(__dirname, 'index.html'), html);
console.log('Đã tạo index.html (' + Math.round(html.length / 1024) + ' KB)');
