const { route, visitor } = require('../lib/http.js');
const { query } = require('../lib/db.js');
const { sendReport } = require('../lib/mail.js');
const { PROGRAMMES } = require('../data.js');
const EACH = 5, ALL = 30; // Reports in 24 hours: from one visitor, and emails to the owner from everyone
// A student tells us that something about a scholarship is wrong. It is kept in the database and emailed to the site's own address.
module.exports = route({ async POST(req, res) {
  const s = PROGRAMMES.find(x => x.id === req.body.id), text = typeof req.body.text === 'string' ? req.body.text.replace(/[\0-\x08\x0b-\x1f]/g, ' ').trim().slice(0, 500) : '';
  if (!s || text.length < 5) return res.status(400).json({ error: 'Write a few words about what is wrong.' });
  const who = visitor(req); await query('insert into tries (who, ip) values ($1, $2)', ['report ' + who, 'report']);
  const [n] = await query(`select count(*) filter (where who = $1)::int mine, count(*)::int every from tries where ip = 'report' and created > now() - interval '1 day'`, ['report ' + who]);
  if (n.mine > EACH) return res.status(429).json({ error: 'You sent several reports today. Please try again tomorrow.' });
  await query('insert into reports (programme, text) values ($1, $2)', [s.id, text]);
  if (n.every <= ALL) await sendReport(s, text).catch(e => console.error('report not emailed:', e.code || e.message)); // It is safe in the database either way
  res.status(200).json({ ok: true });
} });
