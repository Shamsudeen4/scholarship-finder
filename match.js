// Pure matching logic: no page code here, so it can be tested or moved to a server.
const DOCS = { transcript:'Transcript', degree:'Degree or school certificate', passport:'Passport', cv:'CV', motivation:'Motivation letter', moi:'English proficiency letter from my school', waec:'WAEC or NECO English, C6 or better' };

// Modified Bavarian formula. Also works when 1 is the best grade.
function germanGrade(g, best, pass) {
  if (![g, best, pass].every(Number.isFinite) || best === pass) return null;
  if ((best > pass && (g > best || g < pass)) || (best < pass && (g < best || g > pass))) return null;
  return Math.floor((1 + 3 * (best - g) / (best - pass)) * 10 + 1e-9) / 10;
}
const percent = (g, best, pass) => germanGrade(g, best, pass) === null || best < pass ? null : g / best * 100;
// What is wrong with a grade, in words, or '' when it is fine. Every grading scale goes through here, also when 1 is the best grade.
function gradeProblem(g, best, pass) {
  if (![best, pass].every(x => Number.isFinite(x) && x >= 0 && x <= 1000)) return 'Enter the best possible grade and the lowest pass.';
  if (best === pass) return 'The best possible grade and the lowest pass cannot be the same.';
  return Number.isFinite(g) && g >= Math.min(best, pass) && g <= Math.max(best, pass) ? '' : `Enter a grade between ${Math.min(best, pass)} and ${Math.max(best, pass)}.`;
}
const daysLeft = (iso, now = new Date()) => { const [y, m, d] = iso.split('-').map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5); };

// TOEFL has two scales since 21 January 2026. This is the official ETS table: each new score and the lowest old score it stands for.
// https://www.ets.org/toefl/institutions/ibt/score-scale-update.html
const TOEFL = [[6, 114], [5.5, 107], [5, 95], [4.5, 86], [4, 72], [3.5, 58], [3, 44], [2.5, 34], [2, 24], [1.5, 12], [1, 0]];
const oldToefl = n => { const i = TOEFL.findIndex(([s]) => s === n); return i < 0 ? null : [TOEFL[i][1], i ? TOEFL[i - 1][1] - 1 : 120]; };
// 'ok', 'fix', or the text to confirm. Scores on two scales are only compared through the table above.
function checkToefl(e, p) {
  const both = [];
  if (p.toefl6) { const r = oldToefl(p.toefl6);
    if (e.toefl6) both.push(p.toefl6 >= e.toefl6 ? 'ok' : 'fix');
    else if (e.toefl && r) both.push(r[0] >= e.toefl ? 'ok' : r[1] < e.toefl ? 'fix' : `Your TOEFL ${p.toefl6.toFixed(1)} stands for ${r[0]} to ${r[1]} on the old scale, by the official ETS table. They want ${e.toefl}, so ask them.`); }
  if (p.toefl) { if (e.toefl) both.push(p.toefl >= e.toefl ? 'ok' : 'fix'); else if (e.toefl6) both.push(p.toefl >= oldToefl(e.toefl6)[0] ? 'ok' : 'fix'); }
  return both.includes('ok') ? 'ok' : both.find(x => x !== 'fix') || (both.length ? 'fix' : null);
}
// What the scholarship asks for, in words: "IELTS 6.5 or TOEFL 92 (4.5 on the new scale)"
const englishNeed = e => [e.ielts && 'IELTS ' + e.ielts.toFixed(1), e.toefl ? `TOEFL ${e.toefl}` + (e.toefl6 ? ` (${e.toefl6.toFixed(1)} on the new scale)` : '') : e.toefl6 && `TOEFL ${e.toefl6.toFixed(1)} on the new scale`].filter(Boolean).join(' or ');

// Returns [state, text, route]. route says how English is proved: letter, degree, waec, exempt, none, test or unknown.
function checkEnglish(e, p) {
  if (e.none) return ['ok', 'The scholarship asks for no IELTS. Your UK university must still confirm your English.', 'none'];
  const score = englishNeed(e), toefl = checkToefl(e, p), parts = e.min ? ' ' + e.min : '';
  const need = e.level ? `English level ${e.level} (about ${score})` : score;
  if ((e.ielts && p.ielts >= e.ielts) || toefl === 'ok') return ['ok', `Your English score meets ${need}.${parts}`, 'test'];
  if (p.taught && e.degreeIn?.includes(p.studiedIn)) return ['ok', `Your English-taught degree from ${p.studiedIn} replaces the test.`, 'degree'];
  if (e.exempt?.includes(p.nat)) return e.exemptText ? ['ok', e.exemptText, 'exempt'] : ['ask', `${p.nat} is listed as exempt from the English test. Confirm with the department.`, 'exempt'];
  if (e.native && p.studied === 'native') return ['ok', 'Your degree from an English-speaking country replaces the test.', 'degree'];
  if (e.europe && p.studied === 'europe' && p.taught) return ['ok', 'Your English-taught European degree replaces the test.', 'degree'];
  if (e.waec?.includes(p.nat) && p.docs.waec) return ['ok', 'WAEC or NECO English can replace IELTS here. Check the grade and age limit.', 'waec'];
  if (p.taught && e.moi === true) return p.docs.moi ? ['ok', 'Your English proficiency letter replaces IELTS here.', 'letter'] : ['fix', 'Ask your school for an English proficiency letter. It replaces IELTS here.', 'letter'];
  if (e.moi === null && p.taught) return ['ask', 'We could not confirm if your English proficiency letter replaces IELTS here.', 'unknown'];
  if (toefl && toefl !== 'fix') return ['ask', toefl, 'test'];
  if (!need) return ['ask', 'Check which English proof is accepted.', 'unknown'];
  return ['fix', `You need ${need}.${parts}` + (e.moi === false && p.taught ? ' An English proficiency letter is not accepted.' : ''), 'test'];
}

// When the score is needed, from `englishTiming`. 'enrol': the student can apply first, so a missing score is for later and never counts as missing.
const LATER = 'Apply now, IELTS later', ASK_LATER = 'Ask the school if you can send IELTS later.';
const laterText = s => s.englishLater || `You can apply now without IELTS. If admitted, you need ${englishNeed(s.rules.eng || {}) || 'an English score'} before you enrol.`;
const dueText = s => s.englishDue || 'You need it when you apply.';
function englishFor(s, p) {
  const e = s.rules.eng, t = s.englishTiming, has = p.ielts || p.toefl || p.toefl6;
  if (t === 'none') return ['ok', 'No English test is needed.', 'none'];
  // No score is listed: it depends on the course
  if (!e || !(englishNeed(e) || e.none || e.exempt || e.moi)) {
    if (t && has) return ['ask', 'You have an English score. Check that it is enough for your course.', 'unknown'];
    return t === 'enrol' ? ['later', laterText(s), 'test'] : ['ask', t === 'apply' ? `Check which English score your course asks for. ${dueText(s)}` : `Check which English proof is accepted.${t ? ' ' + ASK_LATER : ''}`, 'unknown'];
  }
  const r = checkEnglish(e, p); if (r[0] !== 'fix' || r[2] !== 'test') return r;
  return t === 'enrol' ? ['later', laterText(s), 'test'] : t ? ['fix', `${r[1]} ${t === 'unknown' ? ASK_LATER : dueText(s)}`, 'test'] : r;
}

const AREA = { maths:'maths and statistics', computing:'computer science', natural:'natural sciences', health:'health or nutrition', mechanics:'mechanics, heat and fluids', economics:'economics', data:'maths, statistics and computer science', physics:'physics', electrical:'electronics or information technology' };
const PARTS = { natural: ['physics', 'chemistry', 'biology'], data: ['maths', 'computing'] };
const TOPIC = { algebra:'linear algebra', calculus:'calculus', statistics:'statistics and probability', discrete:'discrete maths', programming:'programming', algorithms:'algorithms and data structures', theory:'theory of computing', architecture:'computer architecture', networks:'computer networks', software:'software engineering', databases:'databases', maths:'maths' };
const and = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l[0];
// Credits in one subject, from the student's transcript. Our count is an estimate, so a small gap only asks to confirm.
function checkCredits(x, p) {
  const e = p.ects, rule = `${x.min} ECTS in ${AREA[x.of]}`;
  if (!e) return ['ask', `Needs ${rule}. Upload your transcript to check.`];
  const have = (PARTS[x.of] || [x.of]).reduce((n, a) => n + (e.areas[a] || 0), 0), part = have / e.total, close = have >= x.min * .75;
  // Some universities accept a share of the degree when it has no ECTS. Less than that is for them to decide.
  if (x.share && e.local && e.years >= 4 && close) return [part >= x.share ? 'ok' : 'ask', `By our estimate, about ${Math.round(part * 100)}% of your degree is ${AREA[x.of]}. About two thirds is enough for a four-year degree without ECTS.` + (part >= x.share ? '' : ' With less, ask the department.')];
  const text = `By our estimate, you have about ${Math.round(have)} ECTS in ${AREA[x.of]}. They want ${x.min}.`;
  return have >= x.min ? ['ok', text] : x.soft ? ['ask', text + ' ' + (x.soft === true ? 'Some degrees are excused, so see the note below.' : x.soft)] : close ? ['ask', text + ' It is close, so ask the department.'] : e.sure ? ['no', text] : ['ask', text + ' We may have missed some courses, so check your list.'];
}
function checkCourses(r, p) {
  const names = l => and(l.map(k => TOPIC[k])), verb = r.advised ? 'They recommend' : 'They want';
  if (!p.ects) return ['ask', `${verb} courses in ${names(r.courses)}. Upload your transcript to check.`];
  const miss = r.courses.filter(k => k === 'maths' ? !p.ects.areas.maths : !(k in p.ects.topics));
  return miss.length ? ['ask', `${verb} courses in ${names(r.courses)}. We did not see ${names(miss)} in your transcript.`] : ['ok', `Your transcript shows the courses they ${r.advised ? 'recommend' : 'want'}: ${names(r.courses)}.`];
}

// The one-line label on a card. It is made from the same result as the rules list, so the two can never disagree.
function englishLabel([state, , route], e, p) {
  if (route === 'none' && !e) return 'No English test needed';
  if (!e) return 'English proof to confirm';
  const need = englishNeed(e);
  if (route === 'test') return state === 'ok' ? `Your ${e.ielts && p.ielts >= e.ielts ? 'IELTS' : 'TOEFL'} meets the rule` : state === 'ask' ? 'Your TOEFL score is close: confirm it' : p.ielts || p.toefl || p.toefl6 ? `Your English score is below ${need}` : `${need || 'IELTS or TOEFL'} needed`;
  if (route === 'letter') return state === 'ok' ? 'No IELTS needed: they accept your English proficiency letter' : 'No IELTS needed if you get an English proficiency letter';
  if (route === 'exempt') return state === 'ok' ? 'No IELTS needed: your country is on the exempt list' : 'You may not need IELTS: confirm the exemption';
  return { degree: 'No IELTS needed: your degree counts', waec: 'No IELTS needed: they accept WAEC or NECO English', none: 'No IELTS asked by the scholarship' }[route] || (need ? `${need}, or a letter from your school: confirm` : 'English proof to confirm');
}

const longDay = iso => new Date(iso + 'T00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
// How many referees a scholarship wants, and how many the student has. 3 means three or more.
const refsFor = s => s.rules.refs ?? (s.docs.includes('referees') ? 2 : 0), refsOf = p => p.refs ?? (p.docs.referees ? 2 : 0);

// Returns {status, checks}. ready: meets every rule. ask: nothing against you, confirm details.
// fix: something you can still get. no: a rule you do not meet.
function match(s, p) {
  const r = s.rules, c = [], add = (state, text) => c.push({ state, text });
  if (r.nat) r.nat.includes(p.nat) ? add('ok', `Open to applicants from ${p.nat}.`) : add('no', `Not open to applicants from ${p.nat}.`);
  if (r.age) { const max = r.age[p.level]; !p.age ? add('ask', `You must be ${max} or younger.`) : p.age <= max ? add('ok', `You are within the age limit of ${max}.`) : add('no', `The age limit is ${max}.`); }
  if (r.german) { const g = germanGrade(p.grade, p.best, p.pass);
    if (g === null) add('ask', `Needs a German grade of ${r.german} or better.`);
    else if (g <= r.german) add('ok', `Your grade is about ${g.toFixed(1)} in Germany, by our estimate. The cutoff is ${r.german}.`);
    else add(r.soft ? 'ask' : 'no', `Your grade is about ${g.toFixed(1)} in Germany and the cutoff is ${r.german}.` + (r.soft ? ' ' + r.soft : '')); }
  if (r.pct) { const min = r.pctHealth && p.field === 'health' ? r.pctHealth : r.pct[p.level] ?? r.pct, v = percent(p.grade, p.best, p.pass), label = r.pctText || min + '%';
    v === null ? add('ask', `Needs at least ${label}.`) : v >= min ? add('ok', `Your grade is ${Math.floor(v)}%. The minimum is ${label}.`) : add(r.pctSoft ? 'ask' : 'no', `Your grade is ${Math.floor(v)}% and the minimum is ${label}.` + (r.pctSoft ? ' ' + r.pctSoft : '')); }
  for (const x of r.credits || []) add(...checkCredits(x, p));
  if (r.courses) add(...checkCourses(r, p));
  if (r.workFree?.includes(p.nat)) add('ask', 'They set no minimum hours of work for your country, but you must show proof of the work you have done.');
  else if (r.work) { const h = (p.years || 0) * 1800; p.years === null ? add('ask', `Needs ${r.work.toLocaleString('en')} hours of work experience, about ${(r.work / 1800).toFixed(1)} years full time. Add your years of work to check.`) : h >= r.work ? add('ok', `You have enough work experience (${r.work.toLocaleString('en')} hours).`) : add('no', `Needs ${r.work.toLocaleString('en')} hours of work experience, about ${(r.work / 1800).toFixed(1)} years full time.`); }
  const english = englishFor(s, p);
  // Without a rule, say so once: often `ask` already mentions it
  if (r.eng || s.englishTiming || !(s.ask || []).some(t => /english|ielts|toefl|language/i.test(t))) add(...english.slice(0, 2));
  if (r.gre === false) add('ok', 'GRE is not required.');
  if (r.gre === 'outside-europe') p.gre ? add('ok', 'You have a GRE score. There is no minimum.') : p.studied === 'europe' ? add('ok', 'GRE is not needed with a European degree.') : add('fix', 'Take the GRE. It is needed for degrees from outside Europe, with no minimum score.');
  const need = refsFor(s), have = refsOf(p);
  if (need) have >= need ? add('ok', `${need === 1 ? 'One referee' : need === 2 ? 'Two referees' : need + ' referees'}: you have enough.`) : add('fix', `You need ${need} ${need === 1 ? 'referee' : 'referees'}, and you have ${have || 'none yet'}.`);
  for (const d of s.docs) if (d !== 'referees') p.docs[d] ? add('ok', `${DOCS[d]}: you have it.`) : add('fix', `${DOCS[d]}: still to get.`);
  if (s.missed >= 0) add('ask', `“${s.steps[s.missed].name}” closed on ${longDay(s.steps[s.missed].closes)}. You can only go on if you finished it in time.`);
  for (const a of s.ask || []) add('ask', a);
  const status = ['no', 'fix', 'ask'].find(k => c.some(x => x.state === k)) || 'ready';
  // How English could be proved without any test score
  const route = s.englishTiming === 'none' ? 'none' : r.eng ? checkEnglish(r.eng, { ...p, ielts: 0, toefl: 0, toefl6: 0 })[2] : 'unknown';
  return { status, checks: c, route, english: english[0] === 'later' ? 'English score needed before you enrol, not to apply' : englishLabel(english, r.eng, p), scoreLater: english[0] === 'later', noIelts: ['letter', 'degree', 'waec', 'exempt', 'none'].includes(route) };
}

// The rules in plain words, for a visitor who gave no details yet. Nothing here says if anyone fits.
const LEVEL = { bachelor: 'a bachelor’s', master: 'a master’s', phd: 'a PhD' };
const perLevel = (x, unit = '') => { const e = typeof x === 'object' ? Object.entries(x) : [[0, x]]; return new Set(e.map(([, v]) => v)).size === 1 ? e[0][1] + unit : and(e.map(([k, v]) => `${v}${unit} for ${LEVEL[k]}`)); };
function englishRule(s) {
  const e = s.rules.eng || {}, t = s.englishTiming, need = englishNeed(e), more = [e.moi === true && 'If your school taught in English, a letter from it can replace the test.', e.moi === false && 'A letter from your school is not accepted.', e.waec && 'WAEC or NECO English can count for some countries.', e.native && 'A degree from an English-speaking country can replace the test.', e.exempt && 'Some countries do not need a test.'].filter(Boolean).join(' ');
  if (t === 'none') return 'No English test is needed.'; if (e.none) return 'The scholarship asks for no IELTS. Your university must still confirm your English.';
  if (t === 'enrol') return laterText(s); if (!need) return more || 'Check which English proof is accepted.';
  return `You need ${e.level ? `English level ${e.level} (about ${need})` : need}.${e.min ? ' ' + e.min : ''}${more ? ' ' + more : ''}${t === 'apply' ? ' ' + dueText(s) : ''}`;
}
const englishShort = s => { const e = s.rules.eng || {}, need = englishNeed(e); return s.englishTiming === 'none' ? 'No English test needed' : e.none ? 'No IELTS asked by the scholarship' : s.englishTiming === 'enrol' ? LATER : need ? need + (e.moi === true ? ', or a letter from your school' : '') : 'English proof to confirm'; };
function rulesOf(s) {
  const r = s.rules, l = [], need = refsFor(s), papers = s.docs.filter(d => d !== 'referees').map(d => DOCS[d]);
  if (r.nat) l.push(r.nat.length < 8 ? `Open to applicants from ${and(r.nat)}.` : `Open to applicants from ${r.nat.length} countries. Add your details to see if yours is one.`);
  if (r.age) l.push(`The age limit is ${perLevel(r.age)}.`);
  if (r.german) l.push(`Needs a German grade of ${r.german} or better.${r.soft ? ' ' + r.soft : ''}`);
  if (r.pct) l.push(`Needs a grade of at least ${r.pctText || perLevel(r.pct, '%')}${r.pctHealth && !r.pctText ? `, or ${r.pctHealth}% for health courses` : ''}.${r.pctSoft ? ' ' + r.pctSoft : ''}`);
  for (const x of r.credits || []) l.push(`Needs ${x.min} ECTS in ${AREA[x.of]}.`);
  if (r.courses) l.push(`${r.advised ? 'They recommend' : 'They want'} courses in ${and(r.courses.map(k => TOPIC[k]))}.`);
  if (r.work) l.push(`Needs ${r.work.toLocaleString('en')} hours of work experience, about ${(r.work / 1800).toFixed(1)} years full time.`);
  l.push(englishRule(s));
  if (r.gre === 'outside-europe') l.push('The GRE is needed for degrees from outside Europe.');
  if (need) l.push(`You need ${need} ${need === 1 ? 'referee' : 'referees'}.`);
  if (papers.length) l.push(`Papers: ${papers.join(', ')}.`);
  return [...l, ...(s.ask || [])];
}

// Search that forgives small spelling mistakes. Close spellings are used only when nothing matches exactly.
const words = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9ı]+/).filter(Boolean);
// How many letters to change, add, remove or swap, up to `max`
function typos(a, b, max) {
  let old = [], row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const next = [i];
    for (let j = 1; j <= b.length; j++) { next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], old[j - 2] + 1); }
    if (Math.min(...next) > max) return max + 1; old = row; row = next; }
  return row[b.length];
}
function finder(list, q) {
  const text = s => [s.name, s.uni, s.country, s.region].join(' '), t = q.trim().toLowerCase(), want = words(q); if (!t) return { test: () => true, close: false };
  const exact = s => text(s).toLowerCase().includes(t) || (want.length > 0 && want.every(w => words(text(s)).join(' ').includes(w)));
  if (!want.length || list.some(exact)) return { test: exact, close: false };
  const near = w => { const max = w.length > 7 ? 2 : w.length > 3 ? 1 : 0; return s => words(text(s)).some(x => x.startsWith(w) || (max && [x, x.slice(0, w.length), x.slice(0, w.length + 1)].some(y => typos(w, y, max) <= max))); };
  const all = want.map(near); return { test: s => all.every(f => f(s)), close: true };
}

// The round that applies today: the later one once the first has closed
// With several dated steps, it is the first step that is not done and not past. `done` holds 's0', 's1' and so on, and 'send' for the last one.
const stepKey = (s, i) => i === s.steps.length - 1 ? 'send' : 's' + i;
// An old “I applied” on a scholarship with two steps does not say which step was sent. Until the student tells us, only step 1 counts.
// A last step marked `optional` is not asked about: the application is complete without it.
const halfSent = (s, done = []) => !!s?.steps && done.includes('send') && !s.steps.at(-1).optional && s.steps.some((t, i) => stepKey(s, i) !== 'send' && !done.includes(stepKey(s, i)));
const doneOf = (s, done = []) => halfSent(s, done) ? [...new Set([...done.filter(k => k !== 'send'), 's0'])] : done;
const current = (s, now, done = []) => { if (!s.steps) return round(s, now); done = doneOf(s, done);
  const open = s.steps.findIndex((t, i) => !done.includes(stepKey(s, i)) && daysLeft(t.closes, now) >= 0), step = open < 0 ? s.steps.length - 1 : open, t = s.steps[step];
  return { ...s, step, part: t, opens: t.opens, deadline: t.closes, missed: s.steps.findIndex((x, i) => i < step && !done.includes(stepKey(s, i))) }; };
// Every dated step of a scholarship with its own countdown. One with a single deadline has one step without a name.
const parts = (s, now, had = [], done = doneOf(s, had)) => s.steps ? s.steps.map((t, i) => ({ ...t, i, key: stepKey(s, i), days: daysLeft(t.closes, now), wait: t.opens ? Math.max(0, daysLeft(t.opens, now)) : 0, done: done.includes(stepKey(s, i)) || done.includes('send') }))
  : s.deadline ? [{ i: 0, key: 'send', opens: s.opens, closes: s.deadline, days: daysLeft(s.deadline, now), wait: s.opens ? Math.max(0, daysLeft(s.opens, now)) : 0, done: done.includes('send') }] : [];
const round = (s, now) => s.next && daysLeft(s.deadline, now) < 0 ? { ...s, deadline: s.next } : s;
const withDays = (s, p, now) => { const done = p.done?.[s.id] || []; s = current(s, now, done); return { s, later: !!s.later, days: s.deadline ? daysLeft(s.deadline, now) : null, parts: parts(s, now, done), ...match(s, p) }; };

// Bookmarks ignore the search filters. Nearest deadline first, then undated, then closed.
function bookmarks(list, ids, p, now) {
  const rank = x => x.days === null ? 1e5 + x.later : x.days < 0 ? 1e6 - x.days : x.days;
  return list.filter(s => ids.includes(s.id)).map(s => withDays(s, p, now)).sort((a, b) => rank(a) - rank(b));
}

// Reminder days before each deadline. A reminder day that has passed is skipped.
const REMIND = [[7, '1 week left'], [3, '3 days left'], [0, 'Last day']];
// Each dated step has its own reminders, and one on the day it opens.
const before = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d - n)).toISOString().slice(0, 10).replace(/-/g, ''); };
const reminders = x => (x.parts || parts(x.s)).filter(t => !t.done && t.days >= 0).flatMap(t => { const what = t.name ? `${t.name}, ${x.s.name}` : `${x.s.name}, ${x.s.uni}`, id = t.name ? `p${t.i}-` : '', info = `${t.name ? t.name + ' closes' : 'Deadline'}: ${t.closes}${t.time ? ', ' + t.time : ''}. ${x.s.englishTiming === 'enrol' && !/IELTS|English/.test(t.name || '') ? `${LATER}: ${laterText(x.s)} ` : ''}Check the official page and apply: ${x.s.url}`;
  return [...(t.name && t.wait > 0 ? [{ n: 'open', uid: id + 'open', title: `Opens today: ${what}`, day: before(t.opens, 0), info }] : []),
    ...REMIND.filter(([n]) => t.days > n || (n === 0 && t.days === 0)).map(([n, label]) => ({ n, uid: id + n, title: `${label}: ${what}`, day: before(t.closes, n), info }))]; }).sort((a, b) => a.day.localeCompare(b.day));

// A calendar file with an alarm at 9:00 on each reminder day, in the phone's own time zone
function calendar(items, now = new Date()) {
  const esc = t => t.replace(/[\\;,]/g, '\\$&'), stamp = now.toISOString().replace(/[-:]|\.\d+/g, '');
  const fold = l => { let r = '', n = 0; for (const c of l) { const b = new TextEncoder().encode(c).length; if (n + b > 73) { r += '\r\n '; n = 1; } r += c; n += b; } return r; };
  const events = items.flatMap(x => reminders(x).flatMap(r => ['BEGIN:VEVENT', `UID:${x.s.id}-${r.uid}@scholarship-finder`, `DTSTAMP:${stamp}`, `DTSTART:${r.day}T090000`, 'DURATION:PT30M', `SUMMARY:${esc(r.title)}`, `DESCRIPTION:${esc(r.info)}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(r.title)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT']));
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Scholarship finder//EN', ...events, 'END:VCALENDAR', ''].map(fold).join('\r\n');
}
const googleLink = x => { const r = reminders(x)[0]; return r && 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: r.title, dates: `${r.day}T090000/${r.day}T093000`, details: r.info }); };

// How much a scholarship pays, from its own money line: 3 tuition and living costs, 2 one of them in full, 1 a part or not known, 0 no confirmed funding
function fundLevel(s) {
  const t = s.money; if (!s.funded) return 0; if (/partial|part of|based on need|not (confirmed|published)|towards|off (tuition|first)|for (some|the 5)|not covered/i.test(t)) return /not covered/i.test(t) ? 2 : 1;
  const fees = /tuition|no tuition|fee/i.test(t), live = /living|month|semester|stipend|housing|salary|rupees|a year/i.test(t); if (/ or both| or a full/i.test(t)) return 2; return /full scholarship|full tuition and (living|support)/i.test(t) || (fees && live) ? 3 : fees || live ? 2 : 1;
}
// The three ways to sort. Each one falls back to the nearest deadline.
const sortBy = (l, how) => { const open = x => x.checks.filter(c => !['ok', 'later'].includes(c.state)).length, due = (a, b) => (a.days ?? 9999) - (b.days ?? 9999), rank = x => ['ready', 'ask', 'fix', 'no'].indexOf(x.status);
  return [...l].sort(how === 'date' ? due : how === 'fund' ? (a, b) => fundLevel(b.s) - fundLevel(a.s) || due(a, b) : (a, b) => rank(a) - rank(b) || open(a) - open(b) || due(a, b)); };

function search(list, p, now) {
  return list.filter(s => s.levels.includes(p.level) && (!s.fields || s.fields.includes(p.field)) && p.countries.includes(s.country))
    .map(s => withDays(s, p, now))
    .filter(x => (x.days === null || x.days >= 0) && !(x.s.part?.after && x.s.missed >= 0)) // Too late to start
    .sort((a, b) => (a.days ?? 9999) - (b.days ?? 9999));
}

// What if? The same search, run with and without a change. opened: was ruled out or missing something, now ready or likely.
// ready: was likely, now ready. closer: still missing something, but less than before. Nothing is saved here.
const can = x => ['ready', 'ask'].includes(x.status), lacks = x => x.checks.filter(c => c.state === 'fix' || c.state === 'no');
function whatIf(list, p, change, now, was) {
  was ||= new Map(search(list, p, now).map(x => [x.s.id, x])); const out = { opened: [], ready: [], closer: [] };
  for (const x of search(list, { ...p, ...change, docs: { ...p.docs, ...change.docs } }, now)) { const b = was.get(x.s.id); if (!b) continue;
    const solved = lacks(b).filter(c => !x.checks.some(y => y.text === c.text && y.state === c.state)).map(c => c.text), hit = { ...x, solved };
    if (can(x) && !can(b)) out.opened.push(hit); else if (x.status === 'ready' && b.status === 'ask') out.ready.push(hit); else if (lacks(x).length < lacks(b).length) out.closer.push(hit); }
  return out;
}
// The single changes that open the most. For each kind, the smallest step that gives most of what that kind can give.
function bestMoves(list, p, now) {
  const was = new Map(search(list, p, now).map(x => [x.s.id, x])), n = c => whatIf(list, p, c, now, was).opened.length, up = p.best > p.pass ? 1 : -1, range = Math.abs(p.best - p.pass), unit = range > 20 ? 1 : .1, moves = [];
  const grades = Number.isFinite(p.grade) && range ? Array.from({ length: 20 }, (_, i) => +(Math.round((p.grade + up * (i + 1) * range / 20) / unit) * unit).toFixed(2)).filter((g, i, l) => l.indexOf(g) === i && (g - p.grade) * up > 0 && (p.best - g) * up >= 0) : [];
  const kinds = [[6, 6.5, 7, 7.5, 8].filter(x => x > (p.ielts || 0)).map(ielts => ({ ielts })), grades.map(grade => ({ grade })), [1, 2, 3].filter(x => x > refsOf(p)).map(refs => ({ refs })), [1, 2, 3, 5].filter(x => x > (p.years || 0)).map(years => ({ years })), ...Object.keys(DOCS).filter(d => !p.docs[d] && d !== 'waec').map(d => [{ docs: { [d]: true } }])];
  for (const k of kinds) { const all = k.map(c => [c, n(c)]), top = Math.max(0, ...all.map(x => x[1])), pick = top && all.find(x => x[1] >= top * .6); if (pick) moves.push({ change: pick[0], n: pick[1], opened: whatIf(list, p, pick[0], now, was).opened }); }
  return moves.sort((a, b) => b.n - a.n);
}

// Finds "CGPA: 4.21 / 5.00" style grades in transcript text.
function readGrade(text) {
  const t = text.replace(/\s+/g, ' ');
  const m = [...t.matchAll(/(?:cumulative\s+(?:grade\s+point\s+average|gpa)|c\.?g\.?p\.?a\.?|final\s+(?:grade|average)|overall\s+(?:average|percentage|gpa)|\bgpa\b)[^0-9]{0,30}(\d{1,3}(?:\.\d{1,2})?)\s*(%)?(?:\s*(?:\/|out of|of)\s*(\d{1,3}(?:\.\d{1,2})?))?/gi)].pop();
  if (!m) return null;
  return { grade: +m[1], best: m[2] ? 100 : m[3] ? +m[3] : null };
}
if (typeof module !== 'undefined') module.exports = { halfSent, doneOf, rulesOf, englishShort, LATER, laterText, englishFor, fundLevel, sortBy, whatIf, bestMoves, finder, checkEnglish, englishNeed, checkToefl, refsFor, refsOf, gradeProblem, germanGrade, percent, match, search, bookmarks, current, parts, reminders, calendar, googleLink, readGrade, daysLeft };
