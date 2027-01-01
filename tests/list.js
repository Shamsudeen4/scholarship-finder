// Checks the live list in data.js. Add --todo to print what this week's update should look at.
const a = require('assert'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..'), text = fs.readFileSync(path.join(root, 'data.js'), 'utf8');
const read = t => new Function(t + ';return { PROGRAMMES, CONTINENTS, WORLD, CHECKED }')();
const { PROGRAMMES: L, CONTINENTS, WORLD, CHECKED } = read(text), m = require('../match.js'), t = require('../transcript.js');
const flags = eval('(' + /const FLAGS = (\{.*?\});/.exec(fs.readFileSync(path.join(root, 'app.js'), 'utf8'))[1] + ')');
const FIELDS = eval('(' + /const FIELDS = (\{.*?\});/s.exec(fs.readFileSync(path.join(root, 'app.js'), 'utf8'))[1] + ')');
const places = Object.values(CONTINENTS).flat(), DOCS = ['transcript', 'degree', 'passport', 'cv', 'motivation', 'referees', 'moi', 'waec'];
const real = d => /^20\d\d-\d\d-\d\d$/.test(d) && new Date(d + 'T00:00Z').toISOString().slice(0, 10) === d;
const p = { nat: 'Kenya', age: 24, field: 'computing', grade: 3.2, best: 4, pass: 2, studied: 'other', taught: true, years: 2, ielts: 0, toefl: 0, gre: false, docs: {}, ects: null };
a.equal(new Set(L.map(s => s.id)).size, L.length, 'two entries share an id'); a.ok(!isNaN(Date.parse(CHECKED)), 'CHECKED');
for (const s of L) {
  const at = s.id;
  a.match(s.id, /^[a-z0-9-]+$/, at); for (const k of ['name', 'uni', 'country', 'region', 'money']) a.ok(typeof s[k] === 'string' && s[k].trim(), `${at}: ${k}`);
  a.ok(/^https?:\/\/[^\s]+\.[^\s]+$/.test(s.url), `${at}: url`);
  a.ok(s.later || 'deadline' in s, `${at}: needs a deadline or later`);
  if (s.steps) { a.ok(s.steps.length > 1 && s.steps.length < 5 && !s.next, `${at}: steps`); a.equal(s.deadline, s.steps[0].closes, `${at}: deadline must be the first step’s closing day`);
    s.steps.forEach((x, i) => { a.ok(x.name && real(x.closes) && (!x.opens || (real(x.opens) && x.opens <= x.closes)) && (!i || x.closes >= s.steps[i - 1].closes), `${at}: step ${i + 1}`); }); }
  for (const k of ['deadline', 'next', 'opens']) if (s[k]) a.ok(real(s[k]), `${at}: ${k} is not a real date`);
  if (s.next) a.ok(s.deadline && s.next > s.deadline, `${at}: next must be after deadline`); if (s.opens && s.deadline) a.ok(s.opens <= s.deadline, `${at}: opens after it closes`);
  a.ok(s.levels.length && s.levels.every(l => ['bachelor', 'master', 'phd'].includes(l)), `${at}: levels`); for (const f of s.fields || []) a.ok(f in FIELDS, `${at}: field ${f}`);
  if (s.source || s.checked) { a.ok(s.source && real(s.checked), `${at}: source and checked go together`); for (const u of [s.source].flat()) a.match(u, /^https:\/\/\S+$/, `${at}: source`); }
  if (s.englishTiming || s.englishSource) { a.ok(['apply', 'enrol', 'none', 'unknown'].includes(s.englishTiming) && real(s.englishChecked), `${at}: englishTiming`);
    a.match(s.englishSource, /^https:\/\/\S+$/, `${at}: englishSource`); if (s.englishTiming !== 'unknown') a.ok(s.englishQuote?.length > 15, `${at}: needs the exact sentence`); if (s.englishTiming === 'enrol') a.ok(s.rules.eng || s.englishLater, `${at}: what score before enrolment?`); }
  for (const x of s.englishAlso || []) a.ok(x.who && ['apply', 'enrol', 'none', 'unknown'].includes(x.timing) && /^https:/.test(x.source) && x.quote?.length > 15, `${at}: englishAlso`);
  if (s.rules.refs !== undefined) a.ok([1, 2, 3].includes(s.rules.refs), `${at}: refs`);
  for (const n of [...(s.rules.workFree || []), ...(s.rules.eng?.degreeIn || [])]) a.ok(WORLD.includes(n), `${at}: ${n}`);
  for (const d of s.docs) a.ok(DOCS.includes(d), `${at}: paper ${d}`);
  a.ok(s.country === 'Worldwide' || (places.includes(s.country) && fs.existsSync(path.join(root, 'flags', flags[s.country] + '.svg'))), `${at}: ${s.country} needs a continent and a flag`);
  for (const n of [...(s.rules.nat || []), ...(s.rules.eng?.waec || []), ...(s.rules.eng?.exempt || [])]) a.ok(WORLD.includes(n), `${at}: nationality ${n}`);
  for (const k of s.rules.courses || []) a.ok(k in t.SUBJECTS, `${at}: subject ${k}`);
  for (const level of s.levels) a.ok(m.match(s, { ...p, level }).status, at);
}
let old = null; try { old = read(execFileSync('git', ['show', 'HEAD:data.js'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })).PROGRAMMES; } catch {}
if (old) { const now = new Map(L.map(s => [s.id, s])), was = new Map(old.map(s => [s.id, s])), gone = old.filter(s => !now.has(s.id)).map(s => s.id);
  a.deepEqual(gone, [], 'these ids are gone, so students would lose the bookmark. Keep the entry and explain in `later`');
  const added = L.filter(s => !was.has(s.id)), changed = L.filter(s => was.has(s.id) && JSON.stringify(s) !== JSON.stringify(was.get(s.id)));
  for (const s of added) console.log('NEW     ', s.id, s.deadline || s.later || 'open, no date'); for (const s of changed) console.log('CHANGED ', s.id, Object.keys({ ...was.get(s.id), ...s }).filter(k => JSON.stringify(s[k]) !== JSON.stringify(was.get(s.id)[k])).join(', ')); }
if (process.argv.includes('--todo')) {
  const today = new Date(), left = s => m.daysLeft(m.current(s, today).deadline, today), week = Math.floor(Date.now() / 6048e5) % 4;
  const why = (s, i) => s.later ? 'opens later' : !s.deadline ? 'open, no closing date' : left(s) < 0 ? 'closed' : left(s) <= 30 ? `closes in ${left(s)} days` : i % 4 === week ? 'routine check' : null;
  const l = L.map((s, i) => [why(s, i), s]).filter(([w]) => w); console.log(`${l.length} of ${L.length} to check`);
  for (const [w, s] of l.sort((x, y) => x[0].localeCompare(y[0]))) console.log(`- [${w}] ${s.id} | ${s.name}, ${s.uni} | ${s.deadline || '-'}${s.next ? ' then ' + s.next : ''} | ${s.url}`);
}
console.log('list ok,', L.length, 'programmes');
