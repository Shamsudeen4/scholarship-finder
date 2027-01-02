const { route, token, hash, cleanSaved, cleanName, visitor } = require('../lib/http.js');
const { query } = require('../lib/db.js');
const { sendLogin, sendJoin } = require('../lib/mail.js');
const { lock, problem } = require('../lib/password.js');
// Sends a sign-in link. With a name and password it is a new account, which starts once the link is opened
module.exports = route({ async POST(req, res) {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@<>,;:"()[\]\\]+@[^\s@<>,;:"()[\]\\]+\.[^\s@<>,;:"()[\]\\.]{2,}$/.test(email)) return res.status(400).json({ error: 'Check your email address.' });
  const join = req.body.name !== undefined, name = cleanName(req.body.name);
  if (join) { const bad = name ? problem(req.body.password, email) : 'Enter your name.'; if (bad) return res.status(400).json({ error: bad }); }
  const ip = visitor(req);
  const [n] = await query(`select count(*) filter (where email = $1 and created > now() - interval '15 minutes')::int mine, count(*) filter (where ip = $2 and created > now() - interval '1 hour')::int here from logins where email = $1 or ip = $2`, [email, ip]);
  if (n.mine >= 3 || n.here >= 20) return res.status(429).json({ error: 'Too many tries. Please wait 15 minutes, and check your spam folder.' });
  // The key stays in the browser that chose the password. Without it, someone could register your email with a password they know
  const t = token(), key = join ? token() : null;
  await query('insert into logins (hash, email, ip, saved, name, pass, made_on) values ($1, $2, $3, $4, $5, $6, $7)', [hash(t), email, ip, JSON.stringify(cleanSaved(req.body.saved)), join ? name : null, join ? await lock(req.body.password) : null, key && hash(key)]);
  // After the # so the code never reaches server logs, and mail scanners that open links do not use it up
  // The answer is the same when the email has an account already, so nobody can find out who is registered
  const old = join && (await query('select 1 from users where email = $1', [email])).length;
  await (join && !old ? sendJoin : sendLogin)(email, `${process.env.SITE_URL}/#login-${t}`);
  res.status(200).json({ ok: true, ...(key && { key }) });
} });
