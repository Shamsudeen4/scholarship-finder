// Turns a bookmark into steps with dates. Pure logic, no page code.
// lead: how many days before the deadline a step should be done. The dates are our suggestion, not a rule of the school.
const STEP = {
  confirm: [45, 'Check the details', ''],
  test: [40, '', 'Book early. Results take time to arrive.'],
  gre: [40, 'Take the GRE', 'Book early. Results take time to arrive.'],
  passport: [40, 'Get your passport', 'Check that it will not expire soon.'],
  transcript: [30, 'Get your transcript', 'Ask your school’s records office. It can take weeks.'],
  degree: [30, 'Get your degree or school certificate', 'Still studying? Ask if a letter from your school is enough.'],
  referees: [30, 'Ask two referees', 'Choose lecturers or managers who know you well, and give them time to write.'],
  moi: [30, 'Get an English proficiency letter', 'Ask your school to confirm that you were taught in English.'],
  cv: [18, 'Write your CV', 'Keep it short, with your studies and work first.'],
  motivation: [14, 'Write your motivation letter', 'Change it for each scholarship: why this course, and why you.'],
  send: [4, 'Send your application', 'Do not wait for the last day. Sites can be slow then.'],
};
for (const k of ['s0', 's1', 's2']) STEP[k] = STEP.send;
const shortDay = iso => new Date(iso + 'T00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const refTitle = n => `Ask ${['', 'one', 'two', 'three'][n] || n} ${n === 1 ? 'referee' : 'referees'}`;
const shiftDay = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
const gap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

// x: a matched bookmark. own: {from: day the plan started, done: steps ticked for this scholarship only}
// Returns null when there is nothing to plan: a rule is not met, or it has closed.
function makePlan(x, p, own, today) {
  const { s, checks, status } = x, r = s.rules, steps = [], done = doneOf(s, own?.done);
  if (status === 'no' || (x.days !== null && x.days < 0)) return null;
  const add = (key, ok, more) => steps.push({ key, title: STEP[key][1], hint: STEP[key][2], done: ok, ...more });
  const confirm = checks.filter(c => c.state === 'ask').map(c => c.text);
  if (confirm.length) add('confirm', done.includes('confirm'), { own: true, list: confirm });
  for (const d of s.docs) if (d !== 'referees') add(d, !!p.docs[d]);
  const need = refsFor(s); if (need) add('referees', refsOf(p) >= need, { title: refTitle(need), need });
  if (r.eng) { const [state, , route] = checkEnglish(r.eng, p), say = englishNeed(r.eng);
    if (route === 'letter') add('moi', state === 'ok');
    else if (route === 'test') add('test', state === 'ok', { ...(s.englishTiming === 'enrol' && { after: true, hint: 'You can apply without it. You need it before you enrol.' }), title: `Get ${say}`, ielts: r.eng.ielts || 0, toefl: r.eng.toefl || 0, toefl6: r.eng.toefl6 || 0 }); }
  if (r.gre === 'outside-europe' && p.studied !== 'europe') add('gre', !!p.gre);
  // Every dated step is its own line, with its own date
  const dated = x.parts?.[0]?.name ? x.parts : null;
  if (dated) for (const t of dated) add(t.key, done.includes(t.key) || done.includes('send'), { own: true, title: t.name, hint: `${t.opens && t.opens > today ? `Opens ${shortDay(t.opens)}. ` : ''}Closes ${shortDay(t.closes)}${t.time ? ', ' + t.time : ''}.`, closes: t.closes, opens: t.opens });
  else add('send', done.includes('send'), { own: true });
  // With less time than usual, every step moves closer together
  const from = own?.from && own.from < today ? own.from : today, total = s.deadline ? Math.max(0, gap(from, s.deadline)) : 0, tight = Math.min(1, total / 50);
  for (const t of steps) if (s.deadline && !t.after) { const left = t.closes ? Math.max(0, gap(from, t.closes)) : total;
    t.by = shiftDay(t.closes || s.deadline, -Math.min(left, Math.ceil(STEP[t.key][0] * (t.closes ? Math.min(1, left / 50) : tight))));
    const opens = t.closes ? t.opens : t.key === 'send' && s.opens; if (opens && t.by < opens) t.by = opens;
    if (t.by < today && !t.done) { t.late = true; t.by = today; } }
  steps.sort((a, b) => !!a.after - !!b.after || STEP[b.key][0] - STEP[a.key][0]);
  const sent = done.includes('send'), now = steps.filter(t => !t.after); // What is needed only after the offer is not part of applying
  return { steps, sent, ready: now.filter(t => t.done).length, total: now.length, short: !sent && x.days !== null && x.days < 21 && now.some(t => ['test', 'gre'].includes(t.key) && !t.done) };
}

// One list for all bookmarks. A paper that several scholarships need shows once, with its earliest date.
function nextSteps(items) {
  const all = [], shared = {};
  for (const { x, plan } of items) if (plan && !plan.sent) for (const t of plan.steps) if (!t.done) {
    if (t.own) { all.push({ ...t, id: x.s.id, names: [x.s] }); continue; }
    const o = shared[t.key]; if (!o) { all.push(shared[t.key] = { ...t, names: [x.s] }); continue; }
    o.names.push(x.s); if (o.after && !t.after) { o.after = false; o.hint = t.hint; } o.late ||= t.late; if (t.by && (!o.by || t.by < o.by)) o.by = t.by;
    if (t.key === 'test') { o.ielts = Math.max(o.ielts, t.ielts); o.toefl = Math.max(o.toefl, t.toefl); o.toefl6 = Math.max(o.toefl6, t.toefl6); o.title = 'Get ' + englishNeed(o); }
    if (t.key === 'referees') { o.need = Math.max(o.need, t.need); o.title = refTitle(o.need); }
  }
  return all.sort((a, b) => (a.by || '9').localeCompare(b.by || '9') || STEP[b.key][0] - STEP[a.key][0]);
}
if (typeof module !== 'undefined') { Object.assign(globalThis, (({ checkEnglish, englishNeed, refsFor, refsOf, doneOf }) => ({ checkEnglish, englishNeed, refsFor, refsOf, doneOf }))(require('./match.js'))); module.exports = { makePlan, nextSteps, STEP }; }
