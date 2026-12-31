// What the updater may believe. The AI only suggests: nothing is published unless these checks pass.
const LOCALES = ['en', 'de', 'fr', 'es', 'it', 'pt', 'nl', 'sv', 'da', 'nb', 'fi', 'pl', 'cs', 'hu', 'tr'];
const MONTHS = Array.from({ length: 12 }, (_, m) => [...new Set(LOCALES.flatMap(l => ['long', 'short'].map(month => new Intl.DateTimeFormat(l, { day: 'numeric', month, timeZone: 'UTC' }).formatToParts(new Date(Date.UTC(2027, m, 9))).find(p => p.type === 'month').value.toLowerCase().replace(/\.$/, ''))))].filter(n => /^\p{L}{3,}/u.test(n)));
const LISTINGS = /(^|\.)(scholars4dev|opportunitydesk|scholarshipportal|mastersportal|phdportal|bachelorsportal|studyportals|afterschoolafrica|scholarship-positions|scholarshipscorner|opportunitiesforafricans|scholarshipsads|scholarshiproar|wemakescholars|findamasters|findaphd|topuniversities|timeshighereducation|studyabroad|scholarships|facebook|linkedin|medium|wikipedia|reddit|youtube)\./;

const clean = (t, max = 200) => String(t ?? '').normalize('NFC').replace(/[\p{C}<>`]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, max).trim();
const plain = t => String(t ?? '').normalize('NFKC').toLowerCase().replace(/\]\([^)]*\)/g, ']').replace(/[*_#|[\]\\>]/g, ' ').replace(/[‐‑‒–—−]/g, '-').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
const host = u => { try { const x = new URL(u); return x.protocol === 'https:' || x.protocol === 'http:' ? x.hostname.toLowerCase().replace(/^www\d?\./, '') : ''; } catch { return ''; } };
// The part of an address that one school or funder owns: cs.tu-dresden.de gives tu-dresden.de, and x.ox.ac.uk gives ox.ac.uk
const site = u => { const p = (host(u) || '').split('.'); return p.slice(p.length > 2 && p.at(-1).length === 2 && /^(ac|edu|gov|gob|gouv|gv|go|co|com|org|or|net)$/.test(p.at(-2)) ? -3 : -2).join('.'); };
const within = (h, d) => h === d || h.endsWith('.' + d);
const realDate = d => /^20\d\d-\d\d-\d\d$/.test(d || '') && !isNaN(Date.parse(d)) && new Date(d + 'T00:00Z').toISOString().slice(0, 10) === d;
// 2026/27 counts as 2026 only, so an old page about 2026/27 can't prove a date in 2027
const years = t => new Set([...plain(t).matchAll(/(?<!\d)(20\d\d)(?:\s*[/-]\s*(?:20)?\d\d(?!\d))?(?!\d)/g)].map(m => +m[1]));

function dateIn(date, text) {
  const [y, m, d] = date.split('-').map(Number), t = plain(text), day = `0?${d}`, mon = `0?${m}`, names = MONTHS[m - 1].join('|');
  return [`(?<!\\d)${day}(?:st|nd|rd|th|er|º|°)?\\.?,?\\s*(?:of |de |del |d')?(?:${names})(?!\\p{L})`, `(?<!\\p{L})(?:${names})\\.?\\s*${day}(?:st|nd|rd|th)?(?!\\d)`,
    `(?<!\\d)${y}\\s*[-./年]\\s*${mon}\\s*[-./月]\\s*${day}(?!\\d)`, `(?<!\\d)${mon}月\\s*${day}日`, `(?<!\\d)${day}\\.\\s?${mon}\\.(?!\\d\\d?\\.)`,
    // 05/04/2027 could be April or May, so slashes only count when the day is over 12 or equals the month
    ...(d > 12 || d === m ? [`(?<!\\d)(?:${day}[/-]${mon}|${mon}[/-]${day})[/-](?:20)?${y % 100}(?!\\d)`] : [])].some(r => new RegExp(r, 'u').test(t));
}
// pages: [{url, text}] that the AI really opened. home: the official site
function proven(quote, pages, home) { const q = plain(quote); return q.length >= 8 && pages.some(p => within(host(p.url), home) && plain(p.text).includes(q)); }
function provenDate(date, quote, yearQuote, pages, home) {
  if (!realDate(date)) return 'it is not a real date';
  if (!proven(quote, pages, home)) return 'the quoted text is not on the official page';
  if (!dateIn(date, quote)) return 'the quoted text does not give that date';
  const y = +date.slice(0, 4), own = years(quote);
  if (own.size) return own.has(y) ? null : 'the page gives another year';
  if (!proven(yearQuote, pages, home)) return 'the page does not say which year';
  const seen = years(yearQuote); return seen.has(y) || (+date.slice(5, 7) >= 7 && seen.has(y + 1)) ? null : 'the page is about another year';
}
// Turns an answer into {deadline, next, opens}, or {why} when it can't be trusted
function dates(answer, pages, home, today) {
  if (answer.status !== 'dates') return { why: { no_next_round: 'the next round is not published', open_no_date: 'it is open, but no closing date is given', ended: 'the page says it has ended', unclear: 'the page was not clear' }[answer.status] || 'the page was not clear' };
  const limit = new Date(Date.parse(today) + 550 * 864e5).toISOString().slice(0, 10), ahead = answer.rounds.filter(r => !realDate(r.deadline) || r.deadline >= today).sort((a, b) => a.deadline < b.deadline ? -1 : 1);
  if (!ahead.length) return { why: 'only past dates are published' };
  for (const r of ahead) { const bad = r.deadline > limit ? 'it is too far away' : provenDate(r.deadline, r.quote, r.year_quote, pages, home); if (bad) return { why: `${clean(r.deadline, 12)}: ${bad}` }; }
  const [first, second] = [...new Set(ahead.map(r => r.deadline))], o = answer.opens;
  return { deadline: first, ...(second && { next: second }), ...(o && o.date <= first && !provenDate(o.date, o.quote, o.year_quote, pages, home) && { opens: o.date }) };
}
module.exports = { clean, plain, host, site, within, realDate, years, dateIn, proven, provenDate, dates, LISTINGS };
