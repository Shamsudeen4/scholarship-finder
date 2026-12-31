// Weekly update of the scholarship list. Checks the dates in data.js, looks for new scholarships and rewrites the UPDATES and ADDED parts of data.js.
const fs = require('fs'), path = require('path'), { clean, plain, host, site, within, realDate, proven, dates, LISTINGS } = require('./rules.js');
const ROOT = path.join(__dirname, '..'), KEYS = ['deadline', 'next', 'opens', 'later', 'dateNote'];
const PART = /const UPDATES = (\{[\s\S]*?\n\});\nconst ADDED = (\[[\s\S]*?\n\]);/;
const day = (d, l = 'en-GB') => new Intl.DateTimeFormat(l, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(d + 'T00:00Z'));
const str = { type: 'string' }, orNull = s => ({ anyOf: [s, { type: 'null' }] }), obj = p => ({ type: 'object', properties: p, required: Object.keys(p), additionalProperties: false }), list = items => ({ type: 'array', items });
const DATE = { type: 'string', format: 'date' };
const TIMES = {
  status: { type: 'string', enum: ['dates', 'no_next_round', 'open_no_date', 'ended', 'unclear'] },
  rounds: list(obj({ deadline: DATE, quote: str, year_quote: orNull(str) })),
  opens: orNull(obj({ date: DATE, quote: str, year_quote: orNull(str) })),
};
const HOW = `status: "dates" when an application deadline that has not passed is published with its year clear. "no_next_round" when the last round has closed and the next is not published. "open_no_date" when it is open without a closing date. "ended" when it will not run again. Otherwise "unclear".
rounds: every deadline still to come for international applicants, for the scholarship itself if it has its own deadline. If two official pages disagree, give the earlier date. quote is the exact words that give the day and month. year_quote is the exact words on the page that show which year or intake it is for, or null when quote already has the year.
opens: when applications open, or null.
Use an empty list for rounds when there are none.`;

function read(text) { const [, u, a] = PART.exec(text); return { updates: JSON.parse(u), added: JSON.parse(a), ...new Function(text + ';return { PROGRAMMES, CONTINENTS, WORLD }')() }; }
function write(text, updates, added, today) {
  const u = Object.entries(updates).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n'), a = added.map(x => JSON.stringify(x)).join(',\n');
  return text.replace(PART, () => `const UPDATES = {\n${u && u + '\n'}};\nconst ADDED = [\n${a && a + '\n'}];`).replace(/const CHECKED = '[^']*'/, () => `const CHECKED = '${day(today)}'`);
}
const times = s => Object.fromEntries(KEYS.filter(k => k in s).map(k => [k, s[k]]));
const lastDate = s => [s.deadline, s.next].filter(Boolean).sort().at(-1);

async function update({ text, ask, state = {}, checked = {}, today, universities = [], log = () => {}, fatal = () => false, parallel = 3 }) {
  const { updates, added, PROGRAMMES, CONTINENTS, WORLD } = read(text), places = Object.values(CONTINENTS).flat();
  const report = { changed: [], closed: [], added: [], unsure: [], failed: [], same: 0, stopped: false, asked: 0, due: 0 };
  const known = new Set(PROGRAMMES.filter(s => s.official).map(s => site(s.url)));
  const official = d => !LISTINGS.test(d + '.') && (known.has(d) || universities.some(u => within(d, u)) || /(^|\.)(edu|gov|mil|int)$|\.(ac|edu|gov|gob|gouv|gv|go)\.[a-z]{2}$|\.europa\.eu$|^europa\.eu$/.test(d));
  const each = async (items, work) => { const q = [...items]; let end = null;
    await Promise.all(Array.from({ length: parallel }, async () => { while (q.length && !end && !report.stopped) { const x = q.shift();
      try { report.asked++; await work(x); } catch (e) { if (e.budget) { report.stopped = true; report.asked--; } else if (fatal(e)) end = e; else { report.failed.push(`${x.id || x.name || x}: ${clean(e.message, 120)}`); log('failed', x.id || x.name || x, e.message); } } } }));
    if (end) throw end; };

  // 1. A round that has closed with nothing after it. This needs no AI.
  for (const s of PROGRAMMES) if (!s.later && s.deadline && lastDate(s) < today) { updates[s.id] = { later: `The last round closed on ${day(lastDate(s))}. The next dates are not published yet.` }; report.closed.push({ id: s.id, name: s.name, uni: s.uni, was: lastDate(s), url: s.url }); for (const k of KEYS) delete s[k]; Object.assign(s, updates[s.id]); }

  // 2. Dates of what is already listed
  const check = async s => {
    const home = site(s.url), question = { domains: [home], schema: obj({ ...TIMES, other: orNull(str) }), prompt: `Today is ${today}. Check the application dates of this scholarship for international students.
Name: ${s.name}\nSchool or funder: ${s.uni}, ${s.country}\nLevels: ${s.levels.join(', ')}\nPage: ${s.url}
Open that page first. If it does not give the dates, search ${home} for the right page and open it.
${HOW}
other: anything else important for students that changed or that disagrees between pages, in one short sentence, or null.` };
    const one = await ask(question), got = dates(one.answer, one.pages, home, today), unsure = why => report.unsure.push({ id: s.id, name: s.name, uni: s.uni, why, url: s.url });
    checked[s.id] = today;
    if (one.answer.other) unsure('note: ' + clean(one.answer.other));
    if (got.why) { if (one.answer.status !== 'no_next_round' || s.deadline) unsure(got.why); else report.same++; return; }
    if (got.deadline === s.deadline && (!got.next || got.next === s.next)) { report.same++; return; }
    if (got.deadline === s.next && s.deadline >= today) return unsure(`the page no longer shows ${s.deadline}`);
    // A change is only published when a second, separate look agrees
    const two = await ask(question), again = dates(two.answer, two.pages, home, today);
    if (again.why || again.deadline !== got.deadline) return unsure(`two checks did not agree on ${got.deadline}`);
    const now = { deadline: got.deadline, ...(got.next && got.next === again.next && { next: got.next }), ...(got.opens && got.opens === again.opens && { opens: got.opens }) };
    if (now.deadline === s.deadline) { if (!now.next) { report.same++; return; } now.opens = now.opens || s.opens; if (!now.opens) delete now.opens; if (s.dateNote) now.dateNote = s.dateNote; }
    report.changed.push({ id: s.id, name: s.name, uni: s.uni, was: s.deadline || (s.later ? 'opens later' : 'no date'), now: now.deadline + (now.next ? ', then ' + now.next : ''), url: s.url });
    updates[s.id] = now;
  };
  const soon = new Date(Date.parse(today) + 30 * 864e5).toISOString().slice(0, 10), rested = new Date(Date.parse(today) - 3 * 864e5).toISOString().slice(0, 10);
  const due = PROGRAMMES.filter(s => !(checked[s.id] > rested)).sort((a, b) => (checked[a.id] || '') < (checked[b.id] || '') ? -1 : (checked[a.id] || '') > (checked[b.id] || '') ? 1 : 0), urgent = due.filter(s => s.deadline && s.deadline <= soon);
  report.due = due.length;
  await each(urgent, check);

  // 3. New scholarships: first find names anywhere, then read each one's own official page
  const taken = new Set(PROGRAMMES.map(s => plain(s.name + s.uni))), found = new Map();
  await each(Object.keys(CONTINENTS), async c => {
    const have = PROGRAMMES.filter(s => CONTINENTS[c].includes(s.country)).map(s => `${s.name}, ${s.uni}`);
    const { answer } = await ask({ searches: 4, fetches: 1, schema: obj({ found: list(obj({ name: str, uni: str, country: str, official_url: str })) }), prompt: `Today is ${today}. Find up to 5 scholarships in ${c} (${CONTINENTS[c].join(', ')}) that are open to international students, with a deadline still to come. Look for bachelor's, master's and PhD places. Prefer full funding and wide eligibility, and prefer ones announced recently.
official_url must be the page about it on the school's or funder's own website, copied from a search result, never a listing or news site.
Leave out these, which are already listed:\n${have.join('\n')}` });
    for (const f of answer.found.slice(0, 5)) { const d = site(f.official_url), k = plain(f.name + f.uni); if (!host(f.official_url) || taken.has(k) || PROGRAMMES.some(s => s.url === f.official_url)) continue;
      if (!official(d)) { report.unsure.push({ name: clean(f.name), uni: clean(f.uni), why: `new, but ${clean(d, 60)} could not be confirmed as an official website`, url: clean(f.official_url, 300) }); continue; }
      found.set(k, { ...f, url: f.official_url }); taken.add(k); }
  });
  await each(found.values(), async f => {
    const home = site(f.url), unsure = why => report.unsure.push({ name: clean(f.name), uni: clean(f.uni), why: 'new: ' + why, url: clean(f.url, 300) });
    const question = { domains: [home], schema: obj({ ...TIMES, own_site: { type: 'boolean' }, for_internationals: { type: 'boolean' }, asks_money: { type: 'boolean' }, name: str, uni: str, country: { type: 'string', enum: [...new Set(places), 'other'] }, region: str,
      levels: list({ type: 'string', enum: ['bachelor', 'master', 'phd'] }), fields: list({ type: 'string', enum: ['computing', 'engineering', 'business', 'health', 'environment', 'science', 'social', 'education', 'humanities', 'law', 'other'] }), funded: { type: 'boolean' }, money: str, money_quote: orNull(str),
      english: orNull(obj({ ielts: orNull({ type: 'number' }), toefl: orNull({ type: 'number' }), quote: str })), docs: list({ type: 'string', enum: ['transcript', 'degree', 'passport', 'cv', 'motivation', 'referees'] }), only_some_countries: { type: 'boolean' }, ask: list(str) }),
      prompt: `Today is ${today}. Read the official page of this scholarship and describe it for students.\nName: ${clean(f.name)}\nSchool or funder: ${clean(f.uni)}\nPage: ${f.url}
Open that page first. If something is missing, search ${home} and open the right page.
${HOW}
own_site: true only if this website belongs to the school or funder itself. asks_money: true if students must pay to get the scholarship (a normal university application fee does not count).
uni: the school's name. country: where students study. region: the city or state. fields: only the listed ones, or an empty list for all subjects.
money: what it pays, under 80 characters. money_quote: the exact words that say so, or null. funded: true if it pays money or tuition.
english: the lowest accepted scores with the exact words, or null. only_some_countries: true if not every nationality can apply.
ask: up to 3 short sentences on rules a student must check, such as the grade, age or nationality rule.` };
    const { answer: x, pages } = await ask(question);
    if (!x.own_site || x.asks_money || !x.for_internationals || !x.levels.length) return unsure(x.asks_money ? 'it asks students for money' : 'the page did not show an official scholarship for international students');
    if (x.country === 'other') return unsure('its country is not on the site yet');
    const got = dates(x, pages, home, today); if (got.why) return unsure(got.why);
    const two = await ask(question), again = dates(two.answer, two.pages, home, today); if (again.why || again.deadline !== got.deadline) return unsure(`two checks did not agree on ${got.deadline}`);
    if (!two.answer.own_site || two.answer.asks_money || !two.answer.for_internationals || two.answer.country !== x.country) return unsure('two checks did not agree');
    const name = clean(x.name, 90), uni = clean(x.uni, 90), k = plain(name + uni); if (!name || !uni || PROGRAMMES.some(s => plain(s.name + s.uni) === k)) return;
    const base = plain(uni + ' ' + name).normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48).replace(/-$/, '') || 'new'; let id = base, n = 2; while (PROGRAMMES.some(s => s.id === id)) id = `${base}-${n++}`;
    const paid = x.money_quote && proven(x.money_quote, pages, home), e = x.english && proven(x.english.quote, pages, home) ? x.english : null, okScore = (v, lo, hi) => typeof v === 'number' && v >= lo && v <= hi && plain(e.quote).includes(String(v));
    const eng = e && { ...(okScore(e.ielts, 4, 9) && { ielts: e.ielts }), ...(okScore(e.toefl, 1, 120) && { toefl: e.toefl }), moi: null };
    const levels = [...new Set(x.levels)], fields = [...new Set(x.fields)];
    const entry = { id, name, uni, country: x.country, region: clean(x.region, 60) || x.country, levels, ...(fields.length && { fields }), deadline: got.deadline, ...(got.next && got.next === again.next && { next: got.next }), ...(got.opens && got.opens === again.opens && { opens: got.opens }),
      ...(paid && x.funded && { funded: true }), money: (paid && clean(x.money, 90)) || 'The amount was not confirmed', rules: eng && (eng.ielts || eng.toefl) ? { eng } : {}, docs: x.docs.length ? [...new Set(x.docs)] : ['transcript', 'degree'],
      ask: [...(x.only_some_countries ? ['Only some nationalities can apply. Check that yours is accepted.'] : []), ...x.ask.slice(0, 3).map(t => clean(t, 180)).filter(Boolean), 'This was added automatically. Check the grade and English rules on the official page.'], url: new URL(f.url).href, official: true };
    added.push(entry); PROGRAMMES.push(entry); checked[id] = today; report.added.push({ id, name, uni, now: entry.deadline, url: entry.url });
  });

  // 4. Everything else, starting with what was checked longest ago
  await each(due.filter(s => !urgent.includes(s)), check);
  report.spent = state.spent; return { text: write(text, updates, added, today), checked, report };
}

function summary(r, model) {
  const safe = t => clean(t, 300).replace(/[|[\]()*_#@]/g, ' ').replace(/\s+/g, ' '), line = (x, t) => `- **${safe(x.name)}**, ${safe(x.uni)}: ${safe(t)}. <${new URL(x.url).href}>`, part = (t, l) => l.length ? [`\n## ${t} (${l.length})`, ...l] : [];
  return ['# Weekly scholarship update', `${r.changed.length} dates changed, ${r.added.length} new, ${r.closed.length} closed, ${r.same} checked with no change, ${r.unsure.length} need a person to look. About $${(r.spent || 0).toFixed(2)} spent with ${model}.`,
    ...(r.stopped ? ['The spending limit was reached, so some scholarships wait for the next run. Those checked longest ago go first.'] : []),
    ...part('New', r.added.map(x => line(x, 'closes ' + x.now))), ...part('Dates changed', r.changed.map(x => line(x, `${x.was} is now ${x.now}`))), ...part('Closed', r.closed.map(x => line(x, 'closed ' + x.was))),
    ...part('Not published, please check', r.unsure.map(x => line(x, x.why))), ...part('Failed', r.failed.map(x => '- ' + safe(x)))].join('\n') + '\n';
}
module.exports = { update, summary, read, write };

if (require.main === module) (async () => {
  if (!process.env.ANTHROPIC_API_KEY) throw new Error('ANTHROPIC_API_KEY is missing. Add it on GitHub under Settings > Secrets and variables > Actions.');
  const asker = require('./ask.js'), model = process.env.UPDATER_MODEL || 'claude-opus-5-6', maxUsd = Number(process.env.UPDATER_MAX_USD || 5);
  if (!(maxUsd > 0 && maxUsd <= 100)) throw new Error('UPDATER_MAX_USD must be a number from 1 to 100');
  const file = path.join(ROOT, 'data.js'), seen = path.join(__dirname, 'checked.json'), today = new Date().toISOString().slice(0, 10);
  let universities = []; try { const r = await fetch('https://raw.githubusercontent.com/Hipo/university-domains-list/master/world_universities_and_domains.json', { signal: AbortSignal.timeout(6e4) }); if (r.ok) universities = [...new Set((await r.json()).flatMap(u => u.domains))].filter(d => d.includes('.')); } catch (e) { console.log('The list of university websites did not load, so fewer new schools can be confirmed:', e.message); }
  const { ask, state } = asker({ model, maxUsd });
  const out = await update({ text: fs.readFileSync(file, 'utf8'), checked: fs.existsSync(seen) ? JSON.parse(fs.readFileSync(seen, 'utf8')) : {}, ask, state, today, universities, fatal: asker.fatal, log: (...a) => console.log(...a) });
  const text = summary(out.report, model); console.log(text); if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, text);
  if (out.report.failed.length > out.report.asked / 2) throw new Error('Most checks failed, so nothing was published.');
  fs.writeFileSync(file, out.text); fs.writeFileSync(seen, JSON.stringify(out.checked, null, 1) + '\n');
})().catch(e => { console.error(e.message); process.exit(1); });
