// Motivation letter outline, from the student's own details and the scholarship's rules. No page code and no AI here.
// It never makes anything up: whatever we do not know is marked GAP for the student to fill in.
const GAP = '[add your example]';
const LEVELS = { bachelor: 'a bachelor’s degree', master: 'a master’s degree', phd: 'a PhD' };
// What the scholarship says it looks for, apart from papers, grades and dates
const LOOKS_FOR = /leader|communit|volunt|return|your country|impact|goal|research plan|short plan|excellen|talent|financial need|merit|rank students|hours of work|work experience|strong record/i;
const values = s => [...(s.ask || []), ...(s.notes || [])].filter(t => LOOKS_FOR.test(t));
// d: { level, field, place, grade, years, courses: [titles], notes: { why, did, goal } }
function outline(s, d) {
  const n = k => (d.notes?.[k] || '').trim(), want = values(s), list = (d.courses || []).slice(0, 5), out = [];
  const add = (title, points) => out.push({ title, points: points.filter(Boolean) });
  add('1. Who you are and what you want', [`I am applying for ${s.name}, ${s.uni}, to study for ${LEVELS[d.level] || GAP + ': the degree you want'}.`, `${d.field && d.place ? `My field is ${d.field}, and I studied in ${d.place}. ` : ''}${GAP}: the name of your degree and school.`]);
  add('2. Why this place', [n('why') || `${GAP}: one course, teacher or project there that fits your plans, and why.`, n('why') && `${GAP}: name one course, teacher or project there that proves you looked closely.`]);
  add('3. What prepared you', [list.length && `Courses that helped me: ${list.join(', ')}.`, d.grade && `My grade is ${d.grade}. Use this only if it is a strong point.`, n('did') || `${GAP}: one project or result you are proud of. Say what you did, how, and what changed.`]);
  add('4. Your experience', [d.years > 0 ? `I have ${d.years} ${d.years === 1 ? 'year' : 'years'} of full-time work. ${GAP}: your job, and one thing you improved.` : `${GAP}: a school project, volunteering or part-time work. You do not need a job for this part.`]);
  if (want.length) add('5. What this scholarship looks for', want.map(t => `They say: “${t}” ${GAP}: one true story that answers this.`));
  add(`${want.length ? 6 : 5}. What you will do after`, [n('goal') || `${GAP}: the work you want to do, where, and who it will help.`]);
  add(`${want.length ? 7 : 6}. Close`, ['Say in one sentence how this scholarship makes the plan possible. Thank them.']);
  return out;
}
const asText = (s, sections) => `${s.name}, ${s.uni}\nMotivation letter outline\n\n${sections.map(x => `${x.title}\n${x.points.map(p => '- ' + p).join('\n')}`).join('\n\n')}\n`;
// A last check on text from an AI: a number the student or the scholarship never gave is not trusted, so the point becomes a gap.
function honest(sections, source) {
  const known = new Set(source.match(/\d+(?:[.,]\d+)?/g) || []);
  return sections.map(x => ({ title: x.title, points: x.points.map(p => (p.match(/\d+(?:[.,]\d+)?/g) || []).every(n => known.has(n)) ? p : `${GAP}: we removed a sentence here, because it had a number you did not give.`) }));
}
if (typeof module !== 'undefined') module.exports = { GAP, outline, asText, honest, values };
