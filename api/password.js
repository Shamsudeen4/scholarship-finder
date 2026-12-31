const { route, hash, sid, currentUser, view, visitor, tooMany, forget } = require('../lib/http.js');
const { query } = require('../lib/db.js');
const { lock, fits, problem } = require('../lib/password.js');
// Set or change the password. The old one is needed, unless the student just proved their email with a link.
module.exports = route({ async POST(req, res) {
  const u = await currentUser(req); if (!u) return res.status(401).json({ error: 'Please sign in again.' });
  const bad = problem(req.body.password, u.email); if (bad) return res.status(400).json({ error: bad });
  if (u.pass && !u.fresh) {
    const who = hash('mail ' + u.email);
    if (await tooMany(who, visitor(req))) return res.status(429).json({ error: 'Too many tries. Wait 15 minutes.' });
    if (typeof req.body.current !== 'string' || !await fits(req.body.current, u.pass)) return res.status(400).json({ error: 'Your current password is not right.' });
    await forget(who);
  }
  const [n] = await query('update users set pass = $2 where id = $1 returning *', [u.id, await lock(req.body.password)]);
  // Anyone signed in elsewhere has to use the new password
  await query('delete from sessions where user_id = $1 and hash <> $2', [u.id, hash(sid(req))]);
  await query('update sessions set linked = null where user_id = $1', [u.id]);
  res.status(200).json({ user: view(n) });
} });
