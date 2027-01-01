// Local server that behaves like Vercel for this project: static files plus api/*.js
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), TYPES = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.svg':'image/svg+xml', '.mjs':'text/javascript', '.gz':'application/gzip', '.txt':'text/plain', '.xml':'application/xml', '.png':'image/png' };
const HEADERS = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'))).headers[0].headers;
const FILES = ['index.html', 'theme.js', 'favicon.svg', 'icon-180.png', 'og.png', 'robots.txt', 'sitemap.xml', 'style.css', 'data.js', 'example.js', 'transcript.js', 'scan.js', 'match.js', 'plan.js', 'tracker.js', 'letter.js', 'app.js', ...['vendor', 'vendor/ocr'].flatMap(d => fs.readdirSync(path.join(ROOT, d)).filter(f => f.includes('.')).map(f => d + '/' + f)), ...fs.readdirSync(path.join(ROOT, 'flags')).map(f => 'flags/' + f)];
const serve = port => new Promise(ok => { const s = http.createServer(async (req, res) => {
  for (const h of HEADERS) res.setHeader(h.key, h.value); // The same security rules as on Vercel
  const u = new URL(req.url, 'http://x'), api = /^\/api\/(\w+)$/.exec(u.pathname);
  if (!api) { const f = u.pathname.slice(1) || 'index.html'; if (!FILES.includes(f)) { res.statusCode = 404; return res.end('Not found'); } res.setHeader('Content-Type', TYPES[path.extname(f)]); return res.end(fs.readFileSync(path.join(ROOT, f))); }
  let raw = ''; for await (const c of req) raw += c;
  req.query = Object.fromEntries(u.searchParams);
  Object.defineProperty(req, 'body', { get: () => /json/.test(req.headers['content-type'] || '') ? raw ? JSON.parse(raw) : undefined : raw });
  res.status = n => { res.statusCode = n; return res; }; res.send = t => res.end(t); res.json = o => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
  const file = path.join(ROOT, 'api', api[1] + '.js'); if (!fs.existsSync(file)) return res.status(404).end();
  await require(file)(req, res);
}).listen(port, () => ok(s)); });
module.exports = serve;
if (require.main === module) { try { process.loadEnvFile(path.join(ROOT, '.env')); } catch {} serve(process.env.PORT || 3000).then(() => console.log('http://localhost:' + (process.env.PORT || 3000))); }
