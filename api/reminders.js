const crypto = require('crypto');
const { route, hash } = require('../lib/http.js');
const { query } = require('../lib/db.js');
const { send, reminder } = require('../lib/mail.js');
const { due } = require('../lib/due.js');
const same = (a, b) => crypto.timingSafeEqual(Buffer.from(hash(a)), Buffer.from(hash(b)));

// Runs once a day. Each reminder is recorded before sending, so running twice never sends it twice.
async function run(now = new Date(), budget = 240000) {
  const stop = Date.now() + budget, out = { sent: 0, failed: 0, unfinished: false };
  await query(`delete from logins where created < now() - interval '1 day'`);
  await query(`delete from tries where created < now() - interval '1 day'`);
  await query('delete from sessions where expires < now()');
  let last = 0;
  for (;;) {
    const users = await query(`select * from users where remind and saved <> '[]' and id > $1 order by id limit 200`, [last]);
    if (!users.length) return out;
    for (const u of users) {
      if (Date.now() > stop) { out.unfinished = true; return out; }
      last = u.id;
      const items = due(u.saved.filter(id => !u.details?.plans?.[id]?.done.includes('send')), now); // Nothing for applications already sent
      if (!items.length) continue;
      const key = JSON.stringify(items.map(x => ({ programme: x.s.id, deadline: x.s.deadline, stage: x.stage })));
      const claimed = await query('insert into sent (user_id, programme, deadline, stage) select $1, programme, deadline, stage from jsonb_to_recordset($2::jsonb) as r(programme text, deadline text, stage int) on conflict do nothing returning programme', [u.id, key]);
      const mine = items.filter(x => claimed.some(c => c.programme === x.s.id)); if (!mine.length) continue;
      try { await send(reminder(u, mine)); out.sent++; }
      catch (e) { // Put it back so tomorrow's run tries again
        out.failed++; console.error('reminder not sent:', e.code || e.message);
        for (const x of mine) await query('delete from sent where user_id = $1 and programme = $2 and deadline = $3 and stage = $4', [u.id, x.s.id, x.s.deadline, x.stage]);
      }
    }
  }
}
module.exports = route({ async GET(req, res) {
  if (!same(req.headers.authorization || '', `Bearer ${process.env.CRON_SECRET}`)) return res.status(401).json({ error: 'Not allowed.' });
  const out = await run(); console.log('reminders', out);
  res.status(out.failed ? 500 : 200).json(out);
} });
module.exports.run = run;
