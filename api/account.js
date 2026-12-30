const { route, hash, cleanSaved, cookie, sid, currentUser, view } = require('../lib/http.js');
const { query } = require('../lib/db.js');
const member = f => async (req, res) => { const u = await currentUser(req); return u ? f(req, res, u) : res.status(401).json({ error: 'Please sign in again.' }); };
module.exports = route({
  async GET(req, res) { res.status(200).json({ user: view(await currentUser(req)) }); },
  PUT: member(async (req, res, u) => {
    const saved = Array.isArray(req.body.saved) ? cleanSaved(req.body.saved) : u.saved, remind = typeof req.body.remind === 'boolean' ? req.body.remind : u.remind;
    const [n] = await query('update users set saved = $2, remind = $3 where id = $1 returning *', [u.id, JSON.stringify(saved), remind]);
    res.status(200).json({ user: view(n) });
  }),
  // Sign out
  async POST(req, res) { const s = sid(req); if (s) await query('delete from sessions where hash = $1', [hash(s)]); res.setHeader('Set-Cookie', cookie('', 0)); res.status(200).json({ ok: true }); },
  // Delete the account and everything stored with it
  DELETE: member(async (req, res, u) => { await query('delete from logins where email = $1', [u.email]); await query('delete from users where id = $1', [u.id]); res.setHeader('Set-Cookie', cookie('', 0)); res.status(200).json({ ok: true }); }),
});
