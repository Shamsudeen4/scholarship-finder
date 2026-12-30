const { route, token, hash, cleanSaved } = require('../lib/http.js');
const { query } = require('../lib/db.js');
const { sendLogin } = require('../lib/mail.js');
module.exports = route({ async POST(req, res) {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@<>,;:"()[\]\\]+@[^\s@<>,;:"()[\]\\]+\.[^\s@<>,;:"()[\]\\.]{2,}$/.test(email)) return res.status(400).json({ error: 'Check your email address.' });
  const ip = hash(process.env.CRON_SECRET + (req.headers['x-real-ip'] || req.socket?.remoteAddress || ''));
  const [n] = await query(`select count(*) filter (where email = $1 and created > now() - interval '15 minutes')::int mine, count(*) filter (where ip = $2 and created > now() - interval '1 hour')::int here from logins where email = $1 or ip = $2`, [email, ip]);
  if (n.mine >= 3 || n.here >= 20) return res.status(429).json({ error: 'Too many tries. Please wait 15 minutes, and check your spam folder.' });
  const t = token();
  await query('insert into logins (hash, email, ip, saved) values ($1, $2, $3, $4)', [hash(t), email, ip, JSON.stringify(cleanSaved(req.body.saved))]);
  // After the # so the code never reaches server logs, and mail scanners that open links do not use it up
  await sendLogin(email, `${process.env.SITE_URL}/#login-${t}`);
  res.status(200).json({ ok: true });
} });
