const nodemailer = require('nodemailer');
const { LATER, laterText } = require('../match.js');
// The student may apply first and send the score later
const english = x => x.s.englishTiming === 'enrol' && !/IELTS|English/.test(x.part || '') ? `${LATER}: ${laterText(x.s)}` : '';
let transport;
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const send = m => (transport ||= nodemailer.createTransport(process.env.SMTP_URL, { connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000 })).sendMail({ from: process.env.MAIL_FROM, ...m });
const page = inner => `<div style="font:16px/1.5 Arial,sans-serif;color:#0f172a;max-width:560px">${inner}</div>`;
const button = (url, text) => `<p><a href="${esc(url)}" style="background:#2563eb;color:#fff;padding:12px 18px;border-radius:6px;text-decoration:none;font-weight:bold;display:inline-block">${esc(text)}</a></p>`;

const sendLogin = (to, link) => send({ to, subject: 'Your sign-in link for Scholarship finder',
  text: `Open this link to sign in. You can then choose a password, so you will not need an email next time:\n${link}\n\nIt works once, for 30 minutes. If you did not ask for this, ignore this email.`,
  html: page(`<p>Open this link to sign in. You can then choose a password, so you will not need an email next time.</p>${button(link, 'Sign in')}<p>It works once, for 30 minutes. If you did not ask for this, ignore this email.</p>`) });

const sendJoin = (to, link) => send({ to, subject: 'Confirm your email for Scholarship finder',
  text: `Open this link to finish creating your account. Use the same phone or computer where you registered:\n${link}\n\nIt works once, for 30 minutes. If you did not ask for this, ignore this email.`,
  html: page(`<p>Open this link to finish creating your account. Use the same phone or computer where you registered.</p>${button(link, 'Confirm my email')}<p>It works once, for 30 minutes. If you did not ask for this, ignore this email.</p>`) });

const left = d => d === 0 ? 'closes today' : d === 7 ? '1 week left' : d === 1 ? '1 day left' : `${d} days left`;
const when = x => new Date(x.s.deadline + 'T00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) + (x.time ? ', ' + x.time : '');
function reminder(user, items) {
  const site = process.env.SITE_URL, off = `${site}/api/unsubscribe?u=${user.unsub}`, first = items[0];
  const subject = items.length === 1 ? `${first.part ? `${first.part}, ` : ''}${first.s.name}: ${left(first.days)}${first.part ? '' : '. Apply now'}` : `${items.length} scholarship deadlines are close. Apply now`;
  const note = 'Dates can change, so check the official page before you apply.';
  return { to: user.email, subject,
    text: `These scholarships you bookmarked are closing soon.\n\n${items.map(x => `${left(x.days)}: ${x.s.name}, ${x.s.uni}\n${x.part || 'Deadline'}: ${when(x)}\n${english(x) ? english(x) + '\n' : ''}${x.s.url}`).join('\n\n')}\n\n${note}\nYour bookmarks: ${site}\nStop these emails: ${off}`,
    html: page(`<p>These scholarships you bookmarked are closing soon.</p>${items.map(x => `<p style="border-top:1px solid #e2e8f0;padding-top:14px"><strong style="color:#b45309">${esc(left(x.days))}</strong><br><strong>${esc(x.s.name)}</strong><br>${esc(x.s.uni)}<br>${esc(x.part || 'Deadline')}: ${esc(when(x))}${english(x) ? '<br>' + esc(english(x)) : ''}</p>${button(x.s.url, 'Open the official page')}`).join('')}<p>${note}</p><p style="font-size:14px"><a href="${esc(site)}">Your bookmarks</a> &nbsp; <a href="${esc(off)}">Stop these emails</a></p>`),
    headers: { 'List-Unsubscribe': `<${off}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } };
}
const sendReport = (s, text) => send({ to: process.env.MAIL_FROM, subject: `Mistake reported: ${s.name}`.slice(0, 150), text: `A student reported a mistake.\n\nScholarship: ${s.name}, ${s.uni} (${s.id})\nPage: ${s.url}\n\nWhat they wrote:\n${text}\n\nCheck the official page before you change anything.` });
module.exports = { sendReport, send, sendLogin, sendJoin, reminder, left };
