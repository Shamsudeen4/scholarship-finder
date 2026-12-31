// Pure matching logic: no page code here, so it can be tested or moved to a server.
const DOCS = { transcript:'Transcript', degree:'Degree or school certificate', passport:'Passport', cv:'CV', motivation:'Motivation letter', referees:'Two referees', moi:'English proficiency letter from my school', waec:'WAEC or NECO English, C6 or better' };

// Modified Bavarian formula. Also works when 1 is the best grade.
function germanGrade(g, best, pass) {
  if (![g, best, pass].every(Number.isFinite) || best === pass) return null;
  if ((best > pass && (g > best || g < pass)) || (best < pass && (g < best || g > pass))) return null;
  return Math.floor((1 + 3 * (best - g) / (best - pass)) * 10 + 1e-9) / 10;
}
const percent = (g, best, pass) => germanGrade(g, best, pass) === null || best < pass ? null : g / best * 100;
const daysLeft = (iso, now = new Date()) => { const [y, m, d] = iso.split('-').map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5); };

// Returns [state, text, route]. route says how English is proved: letter, degree, waec, exempt, none, test or unknown.
function checkEnglish(e, p) {
  if (e.none) return ['ok', 'The scholarship asks for no IELTS. Your UK university must still confirm your English.', 'none'];
  const score = [e.ielts && 'IELTS ' + e.ielts.toFixed(1), e.toefl && 'TOEFL ' + e.toefl].filter(Boolean).join(' or ');
  const need = e.level ? `English level ${e.level} (about ${score})` : score;
  if ((e.ielts && p.ielts >= e.ielts) || (e.toefl && p.toefl >= e.toefl)) return ['ok', `Your English score meets ${need}.`, 'test'];
  if (e.exempt?.includes(p.nat)) return e.exemptText ? ['ok', e.exemptText, 'exempt'] : ['ask', `${p.nat} is listed as exempt from the English test. Confirm with the department.`, 'exempt'];
  if (e.native && p.studied === 'native') return ['ok', 'Your degree from an English-speaking country replaces the test.', 'degree'];
  if (e.europe && p.studied === 'europe' && p.taught) return ['ok', 'Your English-taught European degree replaces the test.', 'degree'];
  if (e.waec?.includes(p.nat) && p.docs.waec) return ['ok', 'WAEC or NECO English can replace IELTS here. Check the grade and age limit.', 'waec'];
  if (p.taught && e.moi === true) return p.docs.moi ? ['ok', 'Your English proficiency letter replaces IELTS here.', 'letter'] : ['fix', 'Ask your school for an English proficiency letter. It replaces IELTS here.', 'letter'];
  if (e.moi === null && p.taught) return ['ask', 'We could not confirm if your English proficiency letter replaces IELTS here.', 'unknown'];
  if (!need) return ['ask', 'Check which English proof is accepted.', 'unknown'];
  return ['fix', `You need ${need}.` + (e.moi === false && p.taught ? ' An English proficiency letter is not accepted.' : ''), 'test'];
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
  if (r.work) { const h = (p.years || 0) * 1800; h >= r.work ? add('ok', `You have enough work experience (${r.work.toLocaleString('en')} hours).`) : add('no', `Needs ${r.work.toLocaleString('en')} hours of work experience, about ${(r.work / 1800).toFixed(1)} years full time.`); }
  if (r.eng) add(...checkEnglish(r.eng, p).slice(0, 2));
  if (r.gre === false) add('ok', 'GRE is not required.');
  if (r.gre === 'outside-europe') p.gre ? add('ok', 'You have a GRE score. There is no minimum.') : p.studied === 'europe' ? add('ok', 'GRE is not needed with a European degree.') : add('fix', 'Take the GRE. It is needed for degrees from outside Europe, with no minimum score.');
  for (const d of s.docs) p.docs[d] ? add('ok', `${DOCS[d]}: you have it.`) : add('fix', `${DOCS[d]}: still to get.`);
  for (const a of s.ask || []) add('ask', a);
  const status = ['no', 'fix', 'ask'].find(k => c.some(x => x.state === k)) || 'ready';
  // How English could be proved without any test score
  const route = r.eng ? checkEnglish(r.eng, { ...p, ielts: 0, toefl: 0 })[2] : 'unknown';
  return { status, checks: c, route, noIelts: ['letter', 'degree', 'waec', 'exempt', 'none'].includes(route) };
}

// The round that applies today: the later one once the first has closed
const current = (s, now) => s.next && daysLeft(s.deadline, now) < 0 ? { ...s, deadline: s.next } : s;
const withDays = (s, p, now) => { s = current(s, now); return { s, later: !!s.later, days: s.deadline ? daysLeft(s.deadline, now) : null, ...match(s, p) }; };

// Bookmarks ignore the search filters. Nearest deadline first, then undated, then closed.
function bookmarks(list, ids, p, now) {
  const rank = x => x.days === null ? 1e5 + x.later : x.days < 0 ? 1e6 - x.days : x.days;
  return list.filter(s => ids.includes(s.id)).map(s => withDays(s, p, now)).sort((a, b) => rank(a) - rank(b));
}

// Reminder days before each deadline. A reminder day that has passed is skipped.
const REMIND = [[7, '1 week left'], [3, '3 days left'], [0, 'Last day']];
const reminders = x => x.days === null ? [] : REMIND.filter(([n]) => x.days > n || (n === 0 && x.days === 0)).map(([n, label]) => {
  const [y, m, d] = x.s.deadline.split('-').map(Number);
  return { n, title: `${label}: ${x.s.name}, ${x.s.uni}`, day: new Date(Date.UTC(y, m - 1, d - n)).toISOString().slice(0, 10).replace(/-/g, '') };
});
const about = x => `Deadline: ${x.s.deadline}. Check the official page and apply: ${x.s.url}`;

// A calendar file with an alarm at 9:00 on each reminder day, in the phone's own time zone
function calendar(items, now = new Date()) {
  const esc = t => t.replace(/[\\;,]/g, '\\$&'), stamp = now.toISOString().replace(/[-:]|\.\d+/g, '');
  const fold = l => { let r = '', n = 0; for (const c of l) { const b = new TextEncoder().encode(c).length; if (n + b > 73) { r += '\r\n '; n = 1; } r += c; n += b; } return r; };
  const events = items.flatMap(x => reminders(x).flatMap(r => ['BEGIN:VEVENT', `UID:${x.s.id}-${r.n}@scholarship-finder`, `DTSTAMP:${stamp}`, `DTSTART:${r.day}T090000`, 'DURATION:PT30M', `SUMMARY:${esc(r.title)}`, `DESCRIPTION:${esc(about(x))}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(r.title)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT']));
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Scholarship finder//EN', ...events, 'END:VCALENDAR', ''].map(fold).join('\r\n');
}
const googleLink = x => { const r = reminders(x)[0]; return r && 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: r.title, dates: `${r.day}T090000/${r.day}T093000`, details: about(x) }); };

function search(list, p, now) {
  return list.filter(s => s.levels.includes(p.level) && (!s.fields || s.fields.includes(p.field)) && p.countries.includes(s.country))
    .map(s => withDays(s, p, now))
    .filter(x => x.days === null || x.days >= 0).sort((a, b) => (a.days ?? 9999) - (b.days ?? 9999));
}

// Finds "CGPA: 4.21 / 5.00" style grades in transcript text.
function readGrade(text) {
  const t = text.replace(/\s+/g, ' ');
  const m = [...t.matchAll(/(?:cumulative\s+(?:grade\s+point\s+average|gpa)|c\.?g\.?p\.?a\.?|final\s+(?:grade|average)|overall\s+(?:average|percentage|gpa)|\bgpa\b)[^0-9]{0,30}(\d{1,3}(?:\.\d{1,2})?)\s*(%)?(?:\s*(?:\/|out of|of)\s*(\d{1,3}(?:\.\d{1,2})?))?/gi)].pop();
  if (!m) return null;
  return { grade: +m[1], best: m[2] ? 100 : m[3] ? +m[3] : null };
}
if (typeof module !== 'undefined') module.exports = { checkEnglish, germanGrade, percent, match, search, bookmarks, current, reminders, calendar, googleLink, readGrade, daysLeft };
