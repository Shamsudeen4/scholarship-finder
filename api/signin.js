const { route, hash, cleanSaved, startSession, view, visitor, tooMany, forget } = require('../lib/http.js');
const { query } = require('../lib/db.js');
const { fits } = require('../lib/password.js');
// Sign in with email and password
module.exports = route({ async POST(req, res) {
  const email = String(req.body.email || '').trim().toLowerCase().slice(0, 254), password = req.body.password;
  if (!email || typeof password !== 'string' || !password) return res.status(400).json({ error: 'Enter your email and password.' });
  const who = hash('mail ' + email);
  if (await tooMany(who, visitor(req))) return res.status(429).json({ error: 'Too many tries. Wait 15 minutes, or use “Email me a link”.' });
  const [u] = await query('select * from users where email = $1', [email]);
  if (!await fits(password, u?.pass)) return res.status(401).json({ error: 'That email and password do not match. No password yet, or forgot it? Use “Email me a link”.' });
  await forget(who);
  const [user] = await query('update users set saved = $2 where id = $1 returning *', [u.id, JSON.stringify(cleanSaved([...u.saved, ...cleanSaved(req.body.saved)]))]);
  await startSession(res, u.id, false);
  res.status(200).json({ user: view(user) });
} });
