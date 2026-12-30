const nodemailer = require('nodemailer');
let transport;
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const send = m => (transport ||= nodemailer.createTransport(process.env.SMTP_URL, { connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000 })).sendMail({ from: process.env.MAIL_FROM, ...m });
const page = inner => `<div style="font:16px/1.5 Arial,sans-serif;color:#24121a;max-width:560px">${inner}</div>`;
const button = (url, text) => `<p><a href="${esc(url)}" style="background:#6b1233;color:#fff;padding:12px 18px;border-radius:6px;text-decoration:none;font-weight:bold;display:inline-block">${esc(text)}</a></p>`;

const sendLogin = (to, link) => send({ to, subject: 'Your sign-in link for Scholarship finder',
  text: `Open this link to turn on deadline reminders and save your bookmarks:\n${link}\n\nIt works once, for 30 minutes. If you did not ask for this, ignore this email.`,
  html: page(`<p>Open this link to turn on deadline reminders and save your bookmarks.</p>${button(link, 'Sign in')}<p>It works once, for 30 minutes. If you did not ask for this, ignore this email.</p>`) });

const left = d => d === 0 ? 'closes today' : d === 7 ? '1 week left' : d === 1 ? '1 day left' : `${d} days left`;
function reminder(user, items) {
  const site = process.env.SITE_URL, off = `${site}/api/unsubscribe?u=${user.unsub}`, first = items[0];
  const subject = items.length === 1 ? `${first.s.name}: ${left(first.days)}. Apply now` : `${items.length} scholarship deadlines are close. Apply now`;
  const note = 'Dates can change, so check the official page before you apply.';
  return { to: user.email, subject,
    text: `These scholarships you bookmarked are closing soon.\n\n${items.map(x => `${left(x.days)}: ${x.s.name}, ${x.s.uni}\nDeadline: ${x.s.deadline}\n${x.s.url}`).join('\n\n')}\n\n${note}\nYour bookmarks: ${site}\nStop these emails: ${off}`,
    html: page(`<p>These scholarships you bookmarked are closing soon.</p>${items.map(x => `<p style="border-top:1px solid #e3d7dc;padding-top:14px"><strong style="color:#b3123c">${esc(left(x.days))}</strong><br><strong>${esc(x.s.name)}</strong><br>${esc(x.s.uni)}<br>Deadline: ${esc(x.s.deadline)}</p>${button(x.s.url, 'Open the official page')}`).join('')}<p>${note}</p><p style="font-size:14px"><a href="${esc(site)}">Your bookmarks</a> &nbsp; <a href="${esc(off)}">Stop these emails</a></p>`),
    headers: { 'List-Unsubscribe': `<${off}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } };
}
module.exports = { send, sendLogin, reminder, left };
