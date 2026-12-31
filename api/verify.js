const { route, token, hash, cleanSaved, startSession, view } = require('../lib/http.js');
const { query } = require('../lib/db.js');
module.exports = route({ async POST(req, res) {
  // Renaming the hash makes the link work once, and keeps the row for the rate limit
  const [l] = await query(`with old as (select * from logins where hash = $1 and created > now() - interval '30 minutes' for update), gone as (update logins set hash = 'used-' || hash where hash in (select hash from old) returning 1) select * from old`, [hash(req.body.token)]);
  if (!l) return res.status(400).json({ error: 'That link has expired or was already used. Ask for a new one.' });
  const [u] = await query('insert into users (email, saved, unsub) values ($1, $2, $3) on conflict (email) do update set email = excluded.email returning *', [l.email, '[]', token()]);
  const saved = cleanSaved([...u.saved, ...l.saved, ...cleanSaved(req.body.saved)]);
  // New accounts start with reminders on. Signing in again never undoes a student's choice to stop them.
  const [user] = await query('update users set saved = $2 where id = $1 returning *', [u.id, JSON.stringify(saved)]);
  await startSession(res, u.id, true);
  res.status(200).json({ user: view({ ...user, fresh: true }) });
} });
