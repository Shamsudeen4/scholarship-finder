const crypto = require('crypto');
const { query } = require('./db.js');
const { PROGRAMMES } = require('../data.js');
const KNOWN = new Set(PROGRAMMES.map(s => s.id));
const NEEDED = ['SITE_URL', 'DATABASE_URL', 'SMTP_URL', 'MAIL_FROM', 'CRON_SECRET'];

const token = () => crypto.randomBytes(32).toString('base64url');
// Only hashes are stored, so a leaked database cannot be used to sign in
const hash = t => crypto.createHash('sha256').update(String(t)).digest('hex');
const cleanSaved = a => Array.isArray(a) ? [...new Set(a.filter(x => KNOWN.has(x)))] : [];
const DAY = /^\d{4}-\d\d-\d\d$/, text = (x, n) => typeof x === 'string' ? x.replace(/\0/g, '').slice(0, n) : '', plain = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
// Keeps only the fields the site uses, at sensible sizes. Null means there is nothing to save.
function cleanDetails(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
  return {
    v: Object.fromEntries(Object.entries(plain(d.v)).filter(([k, x]) => /^[a-zA-Z][\w-]{0,19}$/.test(k) && (typeof x === 'boolean' || typeof x === 'string')).slice(0, 60).map(([k, x]) => [k, typeof x === 'string' ? text(x, 60) : x])),
    touched: d.touched === true,
    ...(d.sure === true && { sure: true }), // The student said that details equal to the example's are their own
    picked: (Array.isArray(d.picked) ? d.picked : []).slice(0, 250).map(x => text(x, 60)).filter(Boolean),
    plans: Object.fromEntries(Object.entries(plain(d.plans)).filter(([k, x]) => KNOWN.has(k) && DAY.test(plain(x).from)).map(([k, x]) => { const done = ['confirm', 's0', 's1', 's2', 'send'].filter(s => Array.isArray(x.done) && x.done.includes(s)), sent = done.includes('send');
      const costs = Object.fromEntries(['fee', 'test', 'visa', 'travel', 'living', 'months'].filter(c => Number.isFinite(x.costs?.[c]) && x.costs[c] >= 0 && x.costs[c] <= 1e8).map(c => [c, x.costs[c]]));
      return [k, { from: x.from, done, ...(Object.keys(costs).length && { costs }), ...(sent && DAY.test(x.applied) && { applied: x.applied }), ...(sent && ['waiting', 'interview', 'accepted', 'rejected'].includes(x.result) && { result: x.result }) }]; })),
  };
}
const cookie = (value, age) => `sid=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${process.env.SITE_URL.startsWith('https:') ? '; Secure' : ''}`;
const sid = req => /(?:^|;\s*)sid=([\w-]{43})(?:;|$)/.exec(req.headers.cookie || '')?.[1];
async function currentUser(req) {
  const s = sid(req);
  return s ? (await query(`select u.*, coalesce(s.linked > now() - interval '30 minutes', false) as fresh from sessions s join users u on u.id = s.user_id where s.hash = $1 and s.expires > now()`, [hash(s)]))[0] || null : null;
}
// The name a student wants to see on the page. Hidden characters go, and it stays short
const cleanName = x => [...text(x, 400).normalize('NFC').replace(/[\p{Cc}\p{Cf}\p{Co}\p{Zl}\p{Zp}]/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, 40).join('').trim();
const view = u => u && { email: u.email, name: u.name || '', saved: u.saved, details: u.details, remind: u.remind, hasPassword: !!u.pass, fresh: !!u.fresh };
const DAYS = 180;
async function startSession(res, id, linked) {
  const s = token();
  await query(`insert into sessions (hash, user_id, expires, linked) values ($1, $2, now() + $3 * interval '1 day', case when $4 then now() end)`, [hash(s), id, DAYS, linked]);
  res.setHeader('Set-Cookie', cookie(s, DAYS * 86400));
}
const visitor = req => hash(process.env.CRON_SECRET + (req.headers['x-real-ip'] || req.socket?.remoteAddress || ''));
// Counts the try before checking the password, so many guesses at once cannot slip through
async function tooMany(who, ip) {
  await query('insert into tries (who, ip) values ($1, $2)', [who, ip]);
  const [n] = await query(`select count(*) filter (where who = $1)::int mine, count(*) filter (where ip = $2)::int here from tries where (who = $1 or ip = $2) and created > now() - interval '15 minutes'`, [who, ip]);
  return n.mine > 10 || n.here > 50;
}
const forget = who => query('delete from tries where who = $1', [who]);

// Wraps a handler: checks settings, method and JSON, and hides error details from visitors.
// Requiring JSON also stops other websites from posting on a student's behalf.
const route = handlers => async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const missing = NEEDED.filter(k => !process.env[k]);
  if (missing.length) { console.error('Missing settings:', missing.join(', ')); return res.status(503).json({ error: 'This is not switched on here yet.' }); }
  const h = handlers[req.method];
  if (!h) return res.status(405).json({ error: 'Not allowed.' });
  try {
    if (req.method !== 'GET' && !handlers.anyBody) {
      if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) return res.status(415).json({ error: 'Send JSON.' });
      let body; try { body = req.body; } catch { return res.status(400).json({ error: 'That request could not be read.' }); }
      if (!body || typeof body !== 'object') return res.status(400).json({ error: 'That request could not be read.' });
    }
    await h(req, res);
  } catch (e) { console.error(e); if (!res.headersSent) res.status(500).json({ error: 'Something went wrong. Please try again.' }); }
};
module.exports = { route, token, hash, cleanSaved, cleanDetails, cleanName, cookie, sid, currentUser, view, startSession, visitor, tooMany, forget };
