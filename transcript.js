// Turns transcript text into a list of courses with subject and credits. No page code here, so it can be tested.
// Each subject belongs to an area. University rules use either: "20 credits in maths", or "a course in linear algebra".
const SUBJECTS = {
  algebra: ['Algebra', 'maths'], calculus: ['Calculus and analysis', 'maths'], statistics: ['Statistics and probability', 'maths'], discrete: ['Discrete maths and logic', 'maths'], numerical: ['Numerical methods', 'maths'], maths: ['Other maths', 'maths'],
  programming: ['Programming', 'computing'], algorithms: ['Algorithms and data structures', 'computing'], theory: ['Theory of computing', 'computing'], architecture: ['Computer architecture', 'computing'], networks: ['Networks and security', 'computing'], software: ['Software engineering', 'computing'], databases: ['Databases', 'computing'], ai: ['AI and machine learning', 'computing'], computing: ['Other computing', 'computing'],
  physics: ['Physics', 'physics'], chemistry: ['Chemistry', 'chemistry'], biology: ['Biology', 'biology'], health: ['Health and nutrition', 'health'], environment: ['Agriculture and environment', 'environment'],
  mechanics: ['Mechanics, heat and fluids', 'mechanics'], electrical: ['Electrical and electronics', 'electrical'], engineering: ['Other engineering', 'engineering'],
  economics: ['Economics', 'economics'], business: ['Business and finance', 'business'], project: ['Project or internship', 'project'], other: ['Other subjects', 'other'] };
const AREAS = { maths:'Maths and statistics', computing:'Computing', physics:'Physics', chemistry:'Chemistry', biology:'Biology', health:'Health and nutrition', environment:'Agriculture and environment', mechanics:'Mechanics, heat and fluids', electrical:'Electrical and electronics', engineering:'Other engineering', economics:'Economics', business:'Business and finance', project:'Project or internship', other:'Other subjects' };

// First match wins, so the narrow or misleading titles come first
const TITLES = [
  ['other', /philosoph|use of english|communication skill|entrepreneur|peace|citizenship|nigerian people|\bculture|french|\bhistory/], ['project', /\bproject\b|thesis|dissertation|internship|industrial (training|attachment|work)|\bsiwes\b|seminar/],
  ['physics', /quantum|statistical (mechanic|physic)|physic|optic|electromagnet|astronom|nuclear/],
  ['architecture', /digital (logic|design|system|electronic)|logic design|computer (architect|organi[sz])|microprocessor|assembly/],
  ['maths', /(linear|integer|dynamic|mathematical) programming|operations? research|optimi[sz]ation/],
  ['ai', /artificial intel|machine learning|deep learning|neural net|data mining|data science|computer vision|natural language|expert system|pattern recog/],
  ['algorithms', /algorithm|data struct/], ['theory', /automata|formal (language|method)|compil|theory of comput|computability|complexity theory|programming language (theory|concept)/],
  ['numerical', /numeric/], ['algebra', /algebra|matri(x|ces)|vector (space|analysis|and)/], ['statistics', /statistic|probab|stochastic|econometric|biometr|regression|design of experiment/],
  ['calculus', /calculus|differenti|integral|(real|complex|mathematical|functional|fourier) analysis|\banalysis (i|1|2|3)+\b/], ['discrete', /discrete|combinator|graph theory|set theory|number theory|mathematical logic|\blogic\b/],
  ['maths', /mathemat|\bmaths?\b|geometr|topolog|trigonometr/],
  ['databases', /data ?base|\bsql\b/], ['networks', /computer network|network|cyber|cryptograph|data communicat|information security|computer security/], ['software', /software|systems? analysis|object.oriented (analysis|design)|human.computer|project management/],
  ['programming', /programming|\bjava\b|python|\bc\+\+/], ['computing', /comput|operating system|information (system|tech)|\bweb\b|internet|mobile app|\bict\b|distributed system|cloud/],
  ['mechanics', /thermodynam|fluid|heat (and mass )?transfer|aerodynam|strength of material|(engineering|applied|solid|structural|continuum|technical) mechanic|\bstatics\b|\bdynamics\b|mechanics of/],
  ['electrical', /electr|circuit|signal|control (system|engineer)|telecom|power system|instrumentation/],
  ['health', /nutrition|\bfood|health|anatom|physiolog|pharma|medic|nurs|epidemi|patholog|disease/], ['chemistry', /chemi/], ['environment', /agric|\bcrop|\bsoil|environment|ecolog|climate|forest|fisher|animal (science|production)|horticult/], ['biology', /biolog|botan|zoolog|genetic|microb|biochem|\bcell\b/],
  ['economics', /econom/], ['business', /account|financ|marketing|business|manage|audit|banking|organi[sz]ation|commerc|taxation/], ['engineering', /engineer|drawing|workshop|material|manufactur|machine|design|structur|survey|mechanic/],
];
// Used only when the title says nothing clear
const PREFIX = { maths:/^(MTH|MAT|MATH|MTS|MA)$/, statistics:/^(STA|STAT|STT|STS)$/, computing:/^(CSC|CSE|CS|COM|COMP|CIT|CPE|IFT|IT|ICT|SEN|INF|CPT|CYB|COS|DTS)$/, physics:/^(PHY|PHYS|PHS)$/, chemistry:/^(CHM|CHEM|CHE|ICH)$/, biology:/^(BIO|BIOL|BCH|MCB|BOT|ZOO|GEB)$/, economics:/^(ECO|ECON|ECN)$/, business:/^(ACC|BUS|FIN|MGT|MKT|BFN|BUA)$/, electrical:/^(EEE|ELE|ECE|EE)$/, mechanics:/^(MEE|MCE)$/, engineering:/^(ENG?R|GEE|CVE|CEE|TME|ENGR)$/, other:/^(GST|GNS|GES|GSP|ENT|ENG|SSC)$/ };
function subjectOf(title, code = '') {
  const t = title.toLowerCase(), hit = TITLES.find(([, r]) => r.test(t)); if (hit) return hit[0];
  const c = (/^[A-Z]+/.exec(code) || [''])[0]; return Object.keys(PREFIX).find(k => PREFIX[k].test(c)) || 'other';
}

const NOT_CODE = 'JAN FEB MAR APR MAY JUN JUNE JUL JULY AUG SEP SEPT OCT NOV DEC PAGE YEAR LEVEL SESSION BOX TEL NO DATE TOTAL ROOM REG MATRIC UNITS ISO DOB'.split(' ');
const CODE = /(^|[^A-Za-z0-9])([A-Z]{2,5})[ \-.\/]{0,2}(\d{3,4})([A-Z]{0,2})(?![A-Za-z0-9])/g;
const STOP = /\b(total|gpa|c\.?g\.?p\.?a|semester|session|average|page|matric|registration|date|birth|name|faculty|department|address|registrar|signature|course (title|code)|cumulative|degree|classification|class of|key|legend|grading)\b/i;
const NUM = /^\d{1,3}([.,]\d{1,2})?%?$/, GRADE = /^(A|B|C|D|E|F|P|S|AB|BC|CD|DE|EF)[+\-*]?$/, WORD = /^(pass(ed)?|fail(ed)?|credit|distinction|cr|units?|ects|[-–—|:;,.*]+)$/i;

// Splits "Linear Algebra 3 A 15" into the title and what follows it, ignoring specks that text recognition adds
const fix = x => /^[cC¢(]{1,2}$/.test(x) ? 'C' : /^[a-f]$/.test(x) ? x.toUpperCase() : x;
function split(text) {
  const w = text.replace(/[|\[\]{}_~=]+/g, ' ').trim().split(/\s+/).filter(Boolean), long = w.findLastIndex(x => /[A-Za-z]{4}/.test(x) && !WORD.test(x));
  let i = w.findIndex((x, k) => k > long && NUM.test(x)); if (i < 0) i = w.length;
  const tail = w.slice(i).map(fix), head = w.slice(0, i), has = () => tail.some(x => GRADE.test(x));
  while (head.length > 1 && (WORD.test(head.at(-1)) || (GRADE.test(head.at(-1)) && !has()))) tail.unshift(head.pop());
  while (head.length > 1 && /^(\W+|[a-hj-uw-zA-HJ-UW-Z0o]{1,2}|oo|OO)$/.test(head.at(-1))) head.pop();
  while (head.length > 1 && /^(\W+|[A-Za-z]|oo|OO|CO|Co|0+)$/.test(head[0])) head.shift();
  const nums = tail.filter(x => NUM.test(x)).map(x => parseFloat(x.replace(',', '.')));
  return { title: head.join(' ').replace(/\b(Il|ll|lI|1l)\b/g, 'II').replace(/^[\s\-–:.,]+|[\s\-–:.,]+$/g, ''), nums, grade: (tail.find(x => GRADE.test(x)) || '').replace('*', ''), failed: tail.some(x => /^fail/i.test(x)) };
}

// Finds which number is the credit value: not the score, not the grade point, not credits times grade point
function creditColumn(rows) {
  const count = {}; for (const r of rows) if (r.nums.length) count[r.nums.length] = (count[r.nums.length] || 0) + 1;
  const width = +Object.keys(count).sort((a, b) => count[b] - count[a])[0] || 0, full = rows.filter(r => r.nums.length === width);
  const col = i => full.map(r => r.nums[i]), mostly = f => full.filter(f).length >= full.length * .85;
  const ok = [...Array(width).keys()].filter(i => {
    if (!mostly(r => r.nums[i] <= 30 && r.nums[i] * 2 % 1 === 0)) return false;
    const by = {}; let fixed = true; // A grade point always has the same value for the same letter
    for (const r of full) if (r.grade) { if (r.grade in by && by[r.grade] !== r.nums[i]) fixed = false; by[r.grade] = r.nums[i]; }
    const v = Object.values(by); if (fixed && v.length > 1 && new Set(v).size === v.length && full.length > v.length) return false;
    const others = [...Array(width).keys()].filter(k => k !== i);
    return !others.some(a => others.some(b => a < b && new Set(col(i)).size > 1 && mostly(r => Math.abs(r.nums[a] * r.nums[b] - r.nums[i]) < .05) && !mostly(r => r.nums[a] === 1 || r.nums[b] === 1)));
  });
  return { width, at: ok.length ? ok[0] : -1 };
}

function readCourses(text) {
  const lines = text.split(/\r?\n/).map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean), rows = []; let open = null;
  for (const raw of lines) {
    const line = raw.replace(/\b([A-Za-z]{3}) ?(\d{3})(?!\d)/g, (m, a, n) => Object.values(PREFIX).some(r => r.test(a.toUpperCase())) ? a.toUpperCase() + ' ' + n : m);
    // Two semesters printed side by side give two courses on one line
    const at = [...line.matchAll(CODE)].filter(m => !NOT_CODE.includes(m[2]));
    if (/matric|registration n|session\b/i.test(line) && at.length < 2) { open = null; continue; }
    if (!at.length) { if (open && !open.nums.length && !STOP.test(line)) { const s = split(open.title + ' ' + line); Object.assign(open, s); } open = null; continue; }
    at.forEach((m, i) => { const s = split(line.slice(m.index + m[0].length, at[i + 1]?.index)); rows.push(open = { code: m[2] + ' ' + m[3] + m[4], ...s }); });
  }
  let found = rows.filter(r => r.title.replace(/[^A-Za-z]/g, '').length > 2);
  // Many transcripts outside Africa and America print no course codes
  if (found.length < 3) { const plain = lines.filter(l => !STOP.test(l)).map(l => ({ code: '', ...split(l) })).filter(r => r.nums.length && /[A-Za-z]{4}/.test(r.title) && r.title.length < 90); if (plain.length > found.length) found = plain; }
  const { width, at } = creditColumn(found), seen = new Map();
  for (const r of found) {
    // One number too many means the title ends in one, as in "Programming 1"
    const extra = r.nums.length - width; if (extra === 1 && width) r.title += ' ' + r.nums.shift();
    const u = r.nums.length === width && at >= 0 ? r.nums[at] : null;
    if (r.failed || /^F/.test(r.grade)) continue;
    const c = { code: r.code, title: r.title, units: u > 0 && u <= 60 ? u : null, subject: subjectOf(r.title, r.code) }, key = c.code || c.title.toLowerCase();
    if (!seen.has(key) || (seen.get(key).units === null && c.units !== null)) seen.set(key, c); // A repeated course counts once
  }
  return [...seen.values()];
}
const sum = l => l.reduce((n, c) => n + Math.max(0, c.units || 0), 0);
// The total printed on the transcript, if it fits the courses found
function readTotal(text, courses) {
  const n = [...text.replace(/\s+/g, ' ').matchAll(/total (?:number of )?(?:credit |course )?(?:units?|credits?|hours?|load|ects)(?: \w+){0,2}[^0-9a-z]{0,8}(\d{2,3})\b/gi)].map(m => +m[1]).filter(x => x >= sum(courses) && x <= 400);
  return n.length ? Math.max(...n) : null;
}

// ECTS counts 60 credits for a full-time year, so local units are scaled to the length of the degree
function toEcts(courses, years, total) {
  const all = Math.max(total || 0, sum(courses)); if (!all || !years) return null;
  const k = 60 * years / all, areas = {}, topics = {};
  for (const c of courses) { const a = SUBJECTS[c.subject]?.[1] || 'other'; areas[a] = (areas[a] || 0) + (c.units || 0) * k; topics[c.subject] = (topics[c.subject] || 0) + (c.units || 0) * k; }
  return { areas, topics, years, total: 60 * years, local: Math.abs(k - 1) > .1, sure: courses.length >= 15 && sum(courses) >= all * .7 && courses.filter(c => !c.units).length <= courses.length * .15 };
}
if (typeof module !== 'undefined') module.exports = { SUBJECTS, AREAS, subjectOf, readCourses, readTotal, toEcts };
