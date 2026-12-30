const { route } = require('../lib/http.js');
const { query } = require('../lib/db.js');
const html = (res, inner) => { res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.status(200).send(`<!DOCTYPE html><html lang="en"><meta name="viewport" content="width=device-width"><meta name="referrer" content="no-referrer"><title>Email reminders</title><body style="font:18px/1.5 system-ui,sans-serif;max-width:520px;margin:15vh auto;padding:0 20px">${inner}`); };
module.exports = route({ anyBody: true,
  // A button, because mail scanners open links by themselves
  async GET(req, res) { html(res, '<h1>Stop deadline emails?</h1><p>Your bookmarks stay saved.</p><form method="post"><button style="font:inherit;padding:12px 18px">Stop the emails</button></form>'); },
  async POST(req, res) { await query('update users set remind = false where unsub = $1', [String(req.query.u || '')]); html(res, '<h1>Emails stopped</h1><p>You can turn them on again under My bookmarks.</p>'); },
});
