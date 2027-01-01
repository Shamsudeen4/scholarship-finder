const { route, currentUser } = require('../lib/http.js');
const { query } = require('../lib/db.js');
const writer = require('../lib/writer.js');
const { PROGRAMMES } = require('../data.js');
const EACH = 5, ALL = 100; // AI outlines in 24 hours: for one student, and for the whole site
const line = (x, n) => typeof x === 'string' ? x.replace(/[\0-\x1f<>]/g, ' ').trim().slice(0, n) : '';
module.exports = route({
  async GET(req, res) { res.status(200).json({ on: writer.on() }); },
  async POST(req, res) {
    if (!writer.on()) return res.status(503).json({ error: 'The AI helper is not switched on. Your outline above works without it.' });
    const user = await currentUser(req); if (!user) return res.status(401).json({ error: 'Sign in to use the AI helper.' });
    const b = req.body, s = PROGRAMMES.find(x => x.id === b.id), d = b.details;
    if (!s || !d || typeof d !== 'object' || !['bachelor', 'master', 'phd'].includes(d.level)) return res.status(400).json({ error: 'That request could not be read.' });
    if (b.agree !== true) return res.status(400).json({ error: 'Tick the box first, so we know we may send your details.' });
    const who = 'letter ' + user.id;
    await query('insert into tries (who, ip) values ($1, $2)', [who, 'letter']); // Counted first, so many requests at once cannot slip through
    const [n] = await query(`select count(*) filter (where who = $1)::int mine, count(*)::int every from tries where ip = 'letter' and created > now() - interval '1 day'`, [who]);
    if (n.mine > EACH || n.every > ALL) return res.status(429).json({ error: n.mine > EACH ? `You can use the AI helper ${EACH} times a day. Try again tomorrow.` : 'The AI helper is busy today. Try again tomorrow.' });
    const years = Number(d.years), notes = d.notes && typeof d.notes === 'object' ? d.notes : {};
    try { res.status(200).json({ sections: await writer.write(s, { level: d.level, field: line(d.field, 60), place: line(d.place, 60), grade: line(d.grade, 40), years: years > 0 && years <= 60 ? years : 0, courses: (Array.isArray(d.courses) ? d.courses : []).slice(0, 5).map(c => line(c, 120)).filter(Boolean), notes: { why: line(notes.why, 600), did: line(notes.did, 600), goal: line(notes.goal, 600) } }) }); }
    catch (e) { console.error('letter:', e.status || '', e.message); res.status(502).json({ error: 'The AI helper did not answer. Your outline is still here, so you can go on without it.' }); }
  },
});
