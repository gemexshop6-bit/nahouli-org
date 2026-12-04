/* الناحولي — أورج شرقي — zero-dependency node server */
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const PORT = process.env.PORT || 3000;
const HTML = fs.readFileSync(path.join(__dirname, 'index.html'));
const SKEY = process.env.STATS_KEY || ('k' + crypto.randomBytes(8).toString('hex'));
const ST = { started: Date.now(), total: 0, days: {}, dev: { m: 0, d: 0 }, seen: new Set() };
const day = () => new Date().toISOString().slice(0, 10);
function hit(q) {
  const d = day();
  if (!ST.days[d]) ST.days[d] = { v: 0, u: 0 };
  const ip = (q.headers['x-forwarded-for'] || q.socket.remoteAddress || '').split(',')[0].trim();
  const id = crypto.createHash('sha256').update(ip + '|' + d + '|nahouli-salt').digest('hex').slice(0, 12);
  ST.total++; ST.days[d].v++;
  if (!ST.seen.has(id + d)) { ST.seen.add(id + d); ST.days[d].u++; if (ST.seen.size > 5000) ST.seen.clear(); }
  /Mobi|Android|iPhone/i.test(q.headers['user-agent'] || '') ? ST.dev.m++ : ST.dev.d++;
  const days = Object.keys(ST.days).sort(); while (days.length > 14) delete ST.days[days.shift()];
}
function statsPage() {
  const days = Object.keys(ST.days).sort().reverse();
  let rows = '';
  for (const d of days) { const x = ST.days[d]; rows += '<tr><td>' + d + '</td><td>' + x.v + '</td><td>' + x.u + '</td></tr>'; }
  return '<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>إحصائيات الأورج</title>' +
    '<style>body{font-family:sans-serif;background:#0d0913;color:#eee;padding:24px;max-width:640px;margin:auto}table{width:100%;border-collapse:collapse;margin:12px 0}td,th{border:1px solid #443;padding:6px 10px;text-align:center}h1{font-size:20px;color:#e8b84b}</style></head><body>' +
    '<h1>إحصائيات أورج الناحولي</h1>' +
    '<p>منذ تشغيل السيرفر: ' + new Date(ST.started).toLocaleString('en-GB') + ' (العداد بتصفّر مع كل إعادة تشغيل)</p>' +
    '<p>إجمالي الزيارات: <b>' + ST.total + '</b> — موبايل: ' + ST.dev.m + ' — كمبيوتر: ' + ST.dev.d + '</p>' +
    '<table><tr><th>اليوم</th><th>زيارات</th><th>زائر مختلف (تقريبي)</th></tr>' + rows + '</table></body></html>';
}
http.createServer((q, r) => {
  const u = q.url.split('?')[0];
  if (u === '/health') { r.writeHead(200); return r.end('ok'); }
  if (u === '/s/' + SKEY) { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }); return r.end(statsPage()); }
  if (u === '/' || u === '/index.html') {
    hit(q);
    r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' });
    return r.end(HTML);
  }
  r.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); r.end('مش موجود');
}).listen(PORT, () => console.log('nahouli org on ' + PORT + ' stats: /s/' + SKEY));
