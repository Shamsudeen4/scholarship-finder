const { route, hash, cleanSaved, cleanDetails, cleanName, cookie, sid, currentUser, view } = require('../lib/http.js');
const { query } = require('../lib/db.js');
const { isExample } = require('../example.js');
// The example student's details are never saved to an account, whatever a page sends. Details that are already there stay until the student answers.
const real = (d, had) => !d || d.sure || !isExample(d) || isExample(had) ? d : { v: {}, touched: false, ...had, picked: d.picked, plans: d.plans };
const member = f => async (req, res) => { const u = await currentUser(req); return u ? f(req, res, u) : res.status(401).json({ error: 'Please sign in again.' }); };
module.exports = route({
  async GET(req, res) { res.status(200).json({ user: view(await currentUser(req)) }); },
  PUT: member(async (req, res, u) => {
    // Only what was sent changes, so two requests at once cannot undo each other
    const { saved, remind } = req.body, details = real(cleanDetails(req.body.details), u.details);
    const name = cleanName(req.body.name); if (req.body.name !== undefined && !name) return res.status(400).json({ error: 'Enter your name.' });
    const [n] = await query('update users set saved = coalesce($2::jsonb, saved), remind = coalesce($3::boolean, remind), details = coalesce($4::jsonb, details), name = coalesce($5, name) where id = $1 returning *',
      [u.id, Array.isArray(saved) ? JSON.stringify(cleanSaved(saved)) : null, typeof remind === 'boolean' ? remind : null, details && JSON.stringify(details), name || null]);
    res.status(200).json({ user: view({ ...n, fresh: u.fresh }) });
  }),
  // Sign out
  async POST(req, res) { const s = sid(req); if (s) await query('delete from sessions where hash = $1', [hash(s)]); res.setHeader('Set-Cookie', cookie('', 0)); res.status(200).json({ ok: true }); },
  // Delete the account and everything stored with it
  DELETE: member(async (req, res, u) => { await query('delete from logins where email = $1', [u.email]); await query('delete from users where id = $1', [u.id]); res.setHeader('Set-Cookie', cookie('', 0)); res.status(200).json({ ok: true }); }),
});
