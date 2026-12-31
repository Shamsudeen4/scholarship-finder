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
    picked: (Array.isArray(d.picked) ? d.picked : []).slice(0, 250).map(x => text(x, 60)).filter(Boolean),
    courses: (Array.isArray(d.courses) ? d.courses : []).slice(0, 200).map(plain).map(c => ({ code: text(c.code, 20), title: text(c.title, 120), units: Number.isFinite(c.units) && c.units > 0 && c.units <= 1000 ? c.units : null, subject: text(c.subject, 20) || 'other' })),
    plans: Object.fromEntries(Object.entries(plain(d.plans)).filter(([k, x]) => KNOWN.has(k) && DAY.test(plain(x).from)).map(([k, x]) => [k, { from: x.from, done: ['confirm', 'send'].filter(s => Array.isArray(x.done) && x.done.includes(s)) }])),
  };
}
const cookie = (value, age) => `sid=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${process.env.SITE_URL.startsWith('https:') ? '; Secure' : ''}`;
const sid = req => /(?:^|;\s*)sid=([\w-]{43})(?:;|$)/.exec(req.headers.cookie || '')?.[1];
async function currentUser(req) {
  const s = sid(req);
  return s ? (await query('select u.* from sessions s join users u on u.id = s.user_id where s.hash = $1 and s.expires > now()', [hash(s)]))[0] || null : null;
}
const view = u => u && { email: u.email, saved: u.saved, details: u.details, remind: u.remind };

// Wraps a handler: checks settings, method and JSON, and hides error details from visitors.
// Requiring JSON also stops other websites from posting on a student's behalf.
const route = handlers => async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const missing = NEEDED.filter(k => !process.env[k]);
  if (missing.length) { console.error('Missing settings:', missing.join(', ')); return res.status(503).json({ error: 'Email reminders are not set up yet.' }); }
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
module.exports = { route, token, hash, cleanSaved, cleanDetails, cookie, sid, currentUser, view };
