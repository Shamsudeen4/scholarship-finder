{
const $ = id => document.getElementById(id), KEY = 'scholarship-finder-v1';
const FIELDS = { computing:'Computing, data and AI', engineering:'Engineering', business:'Business and economics', health:'Medicine and health', environment:'Agriculture and environment', science:'Natural sciences', social:'Social science and policy', education:'Education', humanities:'Arts and humanities', law:'Law', other:'Something else' };
const COUNTRIES = [...new Set(PROGRAMMES.map(s => s.country))];
const NAMES = { ready:'You can apply', ask:'Likely, confirm first', fix:'Something missing', no:'Not eligible' };
const KEYS = { ok:'Met', ask:'Confirm', later:'Later', fix:'Missing', no:'Not met' };
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const opts = o => Object.entries(o).map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
const PAGES = ['home', 'profile', 'matches', 'whatif', 'bookmarks', 'account'], STEPS = ['Places', 'Studies', 'About you', 'Papers'];
const FLAGS = { Mexico:'mx', Brazil:'br', Chile:'cl', Argentina:'ar', France:'fr', Switzerland:'ch', Netherlands:'nl', Belgium:'be', Ireland:'ie', Denmark:'dk', Finland:'fi', 'Hong Kong':'hk', Taiwan:'tw', India:'in', Indonesia:'id', Malaysia:'my', Thailand:'th', Germany:'de', Hungary:'hu', Sweden:'se', 'Türkiye':'tr', 'Europe (several countries)':'eu', 'United Kingdom':'gb', 'United States':'us', Canada:'ca', Italy:'it', 'Saudi Arabia':'sa', Qatar:'qa', 'United Arab Emirates':'ae', China:'cn', Singapore:'sg', 'South Korea':'kr', Japan:'jp', Australia:'au', 'New Zealand':'nz', Rwanda:'rw', 'South Africa':'za', Cameroon:'cm', Egypt:'eg', Mauritius:'mu', Ghana:'gh', Uganda:'ug', 'Africa (several countries)':'africa' };
// Europe and Africa have a union flag. The others have none, so they show the flags of the countries listed.
const REGIONS = { 'North America':0, 'South America':0, 'Europe':'eu', 'Africa':'africa', 'Middle East':0, 'Asia':0, 'Oceania':0 };
const img = f => `<img class="flag" src="flags/${f}.svg" alt="" width="64" height="48">`, flagOf = s => img(FLAGS[s.country] || 'world');
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
$('field').innerHTML = '<option value="">Choose</option>' + opts(FIELDS);
const world = WORLD.map(n => `<option>${n}</option>`).join('');
$('nat').innerHTML = '<option value="">Choose</option>' + world; $('studied').innerHTML = $('nat').innerHTML;
const tick = (id, text) => `<label><input type="checkbox" id="${id}">${text}</label>`;
$('docs').innerHTML = Object.entries(DOCS).map(([k, t]) => tick('d-' + k, t)).join('');
const TESTS = { ielts:'IELTS', toefl:'TOEFL iBT', gre:'GRE' };
$('tests').innerHTML = Object.entries(TESTS).map(([k, n]) => tick('t-' + k, n)).join('');
const icon = k => `<svg aria-hidden="true"><use href="#i-${k}"/></svg>`;
$('dest').innerHTML = Object.entries(REGIONS).map(([c, k]) => { const n = PROGRAMMES.filter(s => CONTINENTS[c].includes(s.country)).length;
  return `<button type="button" data-go="${c}"><span class="flags">${k ? img(k) : CONTINENTS[c].slice(0, 4).map(x => img(FLAGS[x])).join('')}</span><span><b>${c}</b>${n} ${n === 1 ? 'programme' : 'programmes'}</span></button>`; }).join('');
// Only worth a filter when there are enough of them
if (PROGRAMMES.filter(s => s.englishTiming === 'enrol').length >= 4) $('noielts').insertAdjacentHTML('beforeend', `<option value="later">${LATER}</option>`);
$('place').innerHTML = '<option value="all">Everywhere</option>' + Object.keys(REGIONS).map(c => `<option>${c}</option>`).join('') + '<option value="own">My own choice</option>';
$('about').textContent = `${PROGRAMMES.length} programmes, list updated ${CHECKED}. Rules and dates change, so confirm on the official page before you apply or pay any fee.`;

const inputs = [...$('form').querySelectorAll('input:not([type=file]),select')], sets = [...$('form').querySelectorAll('fieldset')];
let started = false, saved = [], tab = 'open', touched = false, page = 'home', step = 0, find = '', picked = [], courses = [], plans = {}, allSteps = false, bTab = 'todo', sure = false;
// The demo keeps the student's own details here while the example is on the page. Nothing from the demo is ever stored or sent
let demo = false, real = null;
const listed = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l[0] || '';
// Saved answers that the form cannot show, such as a country that is not in our list. They stay saved until the student gives a new answer
let held = {};
// What is kept in this browser
const read = k => { try { return JSON.parse(localStorage.getItem(KEY + k)); } catch { return null; } }, write = (k, x) => { try { x ? localStorage.setItem(KEY + k, JSON.stringify(x)) : localStorage.removeItem(KEY + k); } catch {} };
// Whose details are on this device, so the next person who signs in here never gets them
const owner = () => read('-owner');
// What the student is looking at on Matches. It lasts as long as this browser tab, so they come back to the same place
let kind = 'fund', limit = 10; const spot = {}, PER = 10;
// Number fields that can be wrong. Each group is saved together: a grade means nothing without its scale.
const between = (id, lo, hi, text, step) => () => { const e = $(id), v = +e.value; return e.validity.badInput || (e.value !== '' && !(v >= lo && v <= hi && (!step || v / step % 1 === 0))) ? text : ''; };
const LIMITS = [
  [['grade', 'scale', 'best', 'pass'], () => $('scale').value === '-' ? $('grade').value === '' && !$('grade').validity.badInput ? '' : 'Choose your grading scale first.' : $('grade').validity.badInput ? gradeProblem(NaN, +$('best').value, +$('pass').value) : $('grade').value === '' && $('scale').value ? '' : gradeProblem($('grade').value === '' ? +$('pass').value : +$('grade').value, ...['best', 'pass'].map(k => $(k).value === '' ? NaN : +$(k).value)), 1],
  [['units'], between('units', 10, 600, 'Total credit units must be between 10 and 600.'), 1],
  [['age'], between('age', 15, 99, 'Enter an age between 15 and 99.', 1), 2],
  [['years'], between('years', 0, 60, 'Enter 0 or more years, up to 60.'), 2],
  [['ielts'], between('ielts', 0, 9, 'IELTS scores go from 0 to 9, in steps of 0.5.', .5), 3],
  [['toefl', 'tscale'], () => { const k = $('tscale').value; return !k ? $('toefl').value === '' ? '' : 'Choose the scale of your score first.' : k === '6' ? between('toefl', 1, 6, 'On the new scale, TOEFL scores go from 1 to 6, in steps of 0.5.', .5)() : between('toefl', 0, 120, 'On the old scale, TOEFL scores go from 0 to 120.', 1)(); }, 3],
  [['greS'], between('greS', 260, 340, 'GRE scores go from 260 to 340.', 1), 3]];
for (const [[id]] of LIMITS) { const e = $(id); if (id === 'grade') { e.setAttribute('aria-describedby', 'conv'); continue; }
  const m = document.createElement('small'); m.className = 'err'; m.id = 'err-' + id; m.hidden = true; e.after(m); e.setAttribute('aria-describedby', [e.getAttribute('aria-describedby'), m.id].filter(Boolean).join(' ')); }
const good = {}; // The last right value of each field. A wrong one is never saved or used.
const UNIT = 'Credit units must be between 0.5 and 60.', unitOk = v => v >= .5 && v <= 60;
const settle = () => { for (const [ids, wrong] of LIMITS) if (!wrong()) for (const id of ids) good[id] = $(id).value; };
const state = () => (settle(), { v: Object.fromEntries(inputs.map(e => [e.id, e.type === 'checkbox' ? e.checked : e.id in held && e.value === EMPTY[e.id] ? held[e.id] : good[e.id] ?? e.value])), saved, touched, picked, courses, plans, ...(sure && { sure }) });
let EMPTY = {}; settle(); const blank = JSON.stringify(state()); EMPTY = JSON.parse(blank).v;
// What we need before we can say anything about a match. The rest can stay empty, and we then ask the student to confirm that rule
const NEED = [['level', 'the level you are applying for', 1], ['field', 'your course area', 1], ['studied', 'where you studied', 1], ['taught', 'if your school taught in English', 1], ['nat', 'your nationality', 2]];
const lacking = () => NEED.filter(([id]) => $(id).value === (id === 'taught' ? '-' : ''));
const load = d => { if (!d?.v) return;
  // Before the student changed anything, older versions stored the example's details here. On a device without an account they are nobody's, so they go
  if (!d.touched && !owner()) d.v = {};
  const v = d.v, any = Object.keys(v).length > 0;
  // Details saved by the first version of this form
  if (!d.picked) { d.picked = COUNTRIES.filter((c, i) => v['c-' + i]); if (COUNTRIES.every((c, i) => v['c-' + i] !== false)) d.picked = [];
    v['t-ielts'] = !!v.ielts; v['t-toefl'] = !!v.toefl; v['t-gre'] = !!v.gre; if (v.studied === 'other' && WORLD.includes(v.nat) && ![...NATIVE, ...EUROPE].includes(v.nat)) v.studied = v.nat; }
  // Before the number of referees and the TOEFL scale were asked
  d.v = { ...EMPTY, ...v };
  if (any && !('refs' in v)) d.v.refs = v['d-referees'] ? '2' : '0';
  if (!('tscale' in v)) d.v.tscale = v.toefl ? '120' : '';
  held = {}; const hold = id => { if (d.v[id] !== EMPTY[id]) held[id] = d.v[id]; $(id).value = EMPTY[id]; };
  for (const e of inputs) { e.type === 'checkbox' ? e.checked = d.v[e.id] : e.value = d.v[e.id]; if (e.matches('select') && e.selectedIndex < 0) hold(e.id); }
  saved = d.saved || []; touched = !!d.touched; sure = !!d.sure; picked = (d.picked || []).filter(c => COUNTRIES.includes(c)); courses = d.courses || []; plans = d.plans || {};
  // Wrong numbers saved before these checks existed are not used, but they are not cleared either
  for (const [ids, wrong] of LIMITS) if (wrong()) { hold(ids[0]); if (wrong()) ids.slice(1).forEach(hold); }
  settle(); };
const store = () => { if (demo) return; try { localStorage.setItem(KEY, JSON.stringify(state())); } catch {} };
try { load(JSON.parse(localStorage.getItem(KEY))); } catch {}

const filled = d => !!d?.v && (d.courses?.length > 0 || inputs.some(e => e.id !== 'span' && (d.v[e.id] ?? EMPTY[e.id]) !== EMPTY[e.id]));
// Puts `top` over `under`. An empty answer never replaces a filled one. A grade or score moves together with its scale
function over(top, under) {
  const v = { ...EMPTY, ...under.v }, has = k => (top.v[k] ?? EMPTY[k]) !== EMPTY[k], sets = [['grade', 'scale', 'best', 'pass'], ['toefl', 'tscale']];
  for (const e of inputs) if (has(e.id) && !sets.some(s => s.includes(e.id))) v[e.id] = top.v[e.id];
  for (const s of sets) if (has(s[0]) || v[s[0]] === EMPTY[s[0]]) for (const k of s) if (has(k)) v[k] = top.v[k];
  return { ...under, ...top, v, courses: top.courses?.length ? top.courses : under.courses || [], picked: top.picked?.length ? top.picked : under.picked || [] };
}
const sound = () => courses.map(c => unitOk(c.units) ? c : { ...c, units: null });
let online = false, user = null, timer;
const num = id => { const v = good[id] ?? $(id).value; return v === '' ? NaN : +v; };
const profile = () => ({ nat: $('nat').value, age: num('age') || 0, level: $('level').value, field: $('field').value, grade: num('grade'), best: num('best'), pass: num('pass'),
  studied: NATIVE.includes($('studied').value) ? 'native' : EUROPE.includes($('studied').value) ? 'europe' : 'other', studiedIn: $('studied').value, taught: $('taught').value === '1', years: Number.isFinite(num('years')) ? num('years') : null, ielts: $('t-ielts').checked && num('ielts') || 0, toefl: $('t-toefl').checked && good.tscale === '120' && num('toefl') || 0, toefl6: $('t-toefl').checked && good.tscale === '6' && num('toefl') || 0, refs: +$('refs').value || 0, done: Object.fromEntries(saved.filter(id => plans[id]?.done.length).map(id => [id, plans[id].done])), gre: $('t-gre').checked,
  ects: $('level').value === 'bachelor' || !courses.length ? null : toEcts(sound(), num('span'), num('units')),
  docs: Object.fromEntries(Object.keys(DOCS).map(k => [k, $('d-' + k).checked])), countries: picked.length ? [...picked, 'Worldwide'] : COUNTRIES });

// Can we match? Only with the needed details. Details that nobody typed and nobody is signed in for do not count
let known = false;
const knows = () => demo || (!lacking().length && (touched || !!user));
// An account from before this check can hold the example's details. Only the student can say if they are theirs
const doubt = () => { if (!user || demo || sure) return false; const { v } = state(); return isExample({ v, courses }) || (!touched && inputs.some(e => !['span'].includes(e.id) && v[e.id] !== EMPTY[e.id])); };
const item = c => `<li class="${c.state}"><b>${KEYS[c.state]}</b><span>${esc(c.text)}</span></li>`;
const left = d => d < 0 ? 'Closed' : d === 0 ? 'Closes today' : d === 1 ? 'day left' : 'days left';
const day = iso => `${+iso.slice(8)} ${MON[iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}`;
const where = s => s.region === 'Erasmus Mundus' ? s.uni + (s.uni === s.region ? ', several countries in Europe' : ', Erasmus Mundus') : s.uni + ', ' + (s.region === 'Nationwide' ? s.country : s.region + (s.uni === s.region ? '' : ', ' + s.country));
const laterTag = x => x.scoreLater && x.status !== 'no' ? `<span class="tag later">${LATER}</span>` : '';
let opened = new Set();
// Amber under 7 days, red once closed
const urge = d => d === null ? '' : d < 0 ? 'gone' : d < 7 ? 'hot' : '';
// One block per rule: met, to confirm, missing, not met
const strip = checks => `<span class="strip" aria-hidden="true">${['ok', 'ask', 'later', 'fix', 'no'].flatMap(k => checks.filter(c => c.state === k).map(() => `<i class="${k === 'ok' ? 'ready' : k}"></i>`)).join('')}</span>`;
// The plan starts on the day of the bookmark, so its dates do not move every day
const TODAY = () => { const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`; };
const planned = () => { let n = 0; for (const id of saved) if (!plans[id]) { plans[id] = { from: TODAY(), done: [] }; n++; } if (n) store(); };
// Applied: kept in the plan, so it syncs with the account and stops the reminder emails
const BY = Object.fromEntries(PROGRAMMES.map(s => [s.id, s])), half = id => saved.includes(id) && halfSent(BY[id], plans[id]?.done);
const applied = id => saved.includes(id) && !!plans[id]?.done.includes('send') && !half(id);
function setApplied(id, on) {
  const o = plans[id] ||= { from: TODAY(), done: [] }, rest = o.done.filter(k => k !== 'send');
  if (on) { if (!saved.includes(id)) saved = [...saved, id]; plans[id] = { ...o, done: [...rest, 'send'], applied: TODAY(), result: 'waiting' }; }
  else plans[id] = { from: o.from, done: rest, ...(o.costs && { costs: o.costs }) };
  store(); push(); draw();
}
let toastT;
const toast = html => { clearTimeout(toastT); $('toast').innerHTML = html; if (html) toastT = setTimeout(() => { if (!$('toast').contains(document.activeElement)) $('toast').innerHTML = ''; }, 12000); };
function iApplied(id) {
  if (half(id)) return both(id, true);
  const had = saved.includes(id), s = BY[id]; setApplied(id, true); if (half(id)) { toast(`<span>One question about ${esc(s.name)}: did you send both steps?</span>`); return $(page).querySelector(`[data-both="${id}"]`)?.focus(); } if (page === 'matches' && find) go('matches');
  toast(`<span>${esc(s.name)} moved to Applied.</span><div><button type="button" data-undo="${id}" data-had="${had}">Undo</button><button type="button" data-applied="1">See it</button></div>`);
  $(page === 'bookmarks' ? 'bHead' : 'head').focus({ preventScroll: true });
}
// “Did you send both steps?” Nothing in the plan changes before the student answers
const short = iso => day(iso).slice(0, daysLeft(iso) < 300 && daysLeft(iso) > -60 ? -5 : undefined);
const halfText = x => { const t = x.parts.at(-1); return `Step 1 done, step ${x.parts.length} ${t.wait > 0 ? 'opens ' + short(t.opens) : t.days < 0 ? 'closed ' + short(t.closes) : 'closes ' + short(t.closes)}`; };
const halfHtml = x => `<div class="both" role="group" aria-label="${esc(x.s.name)}"><p><b>${halfText(x)}</b></p><p>Did you send both steps? ${esc(x.parts.map((t, i) => `${i + 1}. ${t.name}`).join('. '))}.${x.parts.at(-1).days < 0 ? '' : ' Your reminders stay on until you answer.'}</p><div class="row"><button type="button" class="btn" data-both="${x.s.id}" data-yes="1">Yes, both</button><button type="button" class="btn line" data-both="${x.s.id}">No, only step 1</button></div></div>`;
function both(id, yes) {
  const { applied: on, result, ...o } = plans[id], s = BY[id];
  plans[id] = yes ? { ...o, done: [...new Set([...s.steps.slice(0, -1).map((t, i) => 's' + i), ...o.done])], applied: on, result: result || 'waiting' } : { ...o, done: [...new Set([...o.done.filter(k => k !== 'send'), 's0'])] };
  store(); push(); draw(); toast(yes ? `<span>${esc(s.name)} moved to Applied.</span><div><button type="button" data-applied="1">See it</button></div>` : `<span>Thank you. ${esc(s.steps.at(-1).name)} is your next step, and we keep reminding you.</span>`);
  $(page === 'bookmarks' ? 'bHead' : 'head').focus({ preventScroll: true });
}
const LOOK = { waiting: 'ask', interview: 'ask', accepted: 'ready', rejected: 'no' };
function appliedCard({ s }) {
  const o = plans[s.id], r = o.result || 'waiting';
  return `<article id="p-${s.id}" class="sent">${flagOf(s)}<div><p class="tag ${LOOK[r]}">${RESULTS[r]}</p><h3>${esc(s.name)}</h3><p>${esc(where(s))}</p><p class="money">${esc(s.money)}</p>${s.invited ? `<p class="soft">${esc(s.invited)}</p>` : ''}</div>
<div class="when">${o.applied ? `<span>Applied</span><b>${day(o.applied)}</b>` : '<b>Applied</b>'}</div>
<div class="act"><label class="f">What happened?<select id="r-${s.id}" data-result="${s.id}">${Object.entries(RESULTS).map(([k, t]) => `<option value="${k}" ${k === r ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label class="f">Date you applied<input type="date" id="a-${s.id}" data-when="${s.id}" min="2020-01-01" max="${TODAY()}" value="${o.applied || ''}"></label><a href="${esc(s.url)}" target="_blank" rel="noopener">Official page</a><button type="button" data-unapply="${s.id}">I have not applied yet</button></div></article>`;
}
const byText = t => t.done ? '' : t.late ? '<span class="by hot">Do it now</span>' : t.by ? `<span class="by ${urge(daysLeft(t.by))}">${t.by === TODAY() ? 'Today' : 'By ' + day(t.by).slice(0, daysLeft(t.by) < 300 ? -5 : undefined)}</span>` : '';
const stepHtml = (t, id, place) => { const key = `${place}-${t.key}-${t.own ? id : ''}`, names = place === 'todo' ? t.names.map(s => t.names.length > 1 ? s.name : `${s.name}, ${s.uni}`) : [], test = t.key === 'test';
  return `<li class="${t.done ? 'done' : ''}">${test ? `<i class="dot" aria-hidden="true"></i>` : `<input type="checkbox" id="${key}" data-step-key="${t.key}" data-of="${t.own ? id : ''}" ${t.need ? `data-need="${t.need}"` : ''} ${t.done ? 'checked' : ''}>`}<div><${test ? 'b' : `label for="${key}"`}>${esc(t.title)}</${test ? 'b' : 'label'}>${names.length ? `<small>For ${esc(names.length > 2 ? `${names.slice(0, 2).join(', ')} and ${names.length - 2} more` : names.join(' and '))}</small>` : ''}${t.done ? '' : `${t.hint ? `<small>${esc(t.hint)}</small>` : ''}${test ? '<a href="#profile" data-scores="1">Add my score</a>' : ''}${t.list ? place === 'todo' ? `<a href="#p-${id}" data-plan-of="${id}">See what to check</a>` : `<ul>${t.list.map(c => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}`}</div>${byText(t)}</li>`; };
function planHtml(x, plan) {
  const id = x.s.id; if (!known || !plan) return '';
  return `<details class="plan" data-id="plan-${id}" ${opened.has('plan-' + id) ? 'open' : ''}><summary>Application plan: ${plan.ready} of ${plan.total} done</summary><i class="meter" aria-hidden="true"><u style="width:${plan.ready / plan.total * 100}%"></u></i>
${plan.short ? '<p class="warn small">Time is short for a test. Ask if you can send your score later.</p>' : ''}<ul class="steplist">${plan.steps.map(t => stepHtml(t, id, 'card')).join('')}</ul>${x.s.deadline ? '<p class="soft small">The dates are our suggestion. Only the deadline is fixed.</p>' : '<p class="soft small">There is no closing date yet, so start with the first step.</p>'}</details>`;
}
// Each dated step with its own countdown
const datesHtml = x => `<ol class="dates">${x.parts.map((t, i) => `<li class="${t.done ? 'done' : t.days < 0 ? 'gone' : i === x.s.step ? 'now' : ''}"><span><b>${esc(t.name)}</b><small>${t.wait > 0 ? `${day(t.opens)} to ${day(t.closes)}` : `Closes ${day(t.closes)}`}${t.time ? ', ' + esc(t.time) : ''}</small></span><em class="${t.done ? '' : urge(t.days)}">${t.done ? 'Done' : t.days < 0 ? 'Closed' : t.wait > 0 ? `Opens in ${t.wait} ${t.wait === 1 ? 'day' : 'days'}` : t.days ? `${t.days} ${left(t.days)}` : 'Closes today'}</em></li>`).join('')}</ol>`;
function partDone(id, key, on) {
  const s = PROGRAMMES.find(x => x.id === id); if (on && !saved.includes(id)) saved = [...saved, id]; const o = plans[id] ||= { from: TODAY(), done: [] };
  o.done = on ? [...new Set([...o.done, key])] : o.done.filter(k => k !== key); store(); push(); draw();
  const next = s.steps[+key.slice(1) + 1]; toast(on ? `<span>${esc(s.steps[+key.slice(1)].name)} is done. Next: ${esc(next.name)}, ${next.opens && next.opens > TODAY() ? 'opens ' + day(next.opens) : 'closes ' + day(next.closes)}.</span><div><button type="button" data-part="${id}" data-key="${key}" data-off="1">Undo</button></div>` : ''); $('p-' + id)?.querySelector('[data-part],[data-apply],a')?.focus({ preventScroll: true });
}
function card(x, plan) {
  const { s, days, status, checks } = x;
  const open = checks.filter(c => c.state !== 'ok').sort((a, b) => 'no fix ask later'.indexOf(a.state) - 'no fix ask later'.indexOf(b.state)), ok = checks.filter(c => c.state === 'ok');
  const wait = s.opens ? daysLeft(s.opens) : 0, on = saved.includes(s.id), n = k => open.filter(c => c.state === k).length;
  const sum = [n('no') && `${n('no')} not met`, n('fix') && `${n('fix')} missing`, n('ask') && `${n('ask')} to confirm`, n('later') && `${n('later')} for later`, `${ok.length} met`].filter(Boolean).join(', ');
  const canApply = known && ['ready', 'ask'].includes(status) && !s.later && wait <= 0 && !(days < 0);
  const why = open.find(c => c.state === (status === 'no' ? 'no' : 'fix'));
  const many = s.steps && x.parts, rules = known ? null : rulesOf(s); mid = many && s.step < many.length - 1;
  return `<article id="p-${s.id}">${flagOf(s)}<div>${known ? `<div class="tags"><p class="tag ${status}">${s.later && status === 'ready' ? 'You fit the rules' : NAMES[status]}</p>${laterTag(x)}</div>` : ''}<h3>${esc(s.name)}</h3><p>${esc(where(s))}</p><p class="money">${esc(s.money)}</p><p class="soft">${esc(known ? x.english : englishShort(s))}</p>${known && why ? `<p class="why ${why.state}">${esc(why.text)}</p>` : ''}${known ? strip(checks) : ''}${many ? datesHtml(x) : ''}${half(s.id) ? halfHtml(x) : ''}</div>
<div class="when">${days === null ? `<b class="${s.later ? '' : 'live'}">${s.later ? 'Opens later' : 'Open now'}</b>` : `${days > 0 ? `<p class="num ${urge(days)}">${days}</p>` : ''}<span class="${urge(days)}">${left(days)}</span><span>${day(s.deadline)}</span>${many ? `<small>${esc(s.part.name)}</small>` : ''}`}</div>
<div class="act"><button type="button" data-save="${s.id}" aria-pressed="${on}" aria-label="${on ? 'Remove bookmark' : 'Bookmark'}: ${esc(s.name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-bookmarks"/></svg>${on ? 'Bookmarked' : 'Bookmark'}</button>${s.later || wait > 0 || half(s.id) ? '' : mid ? `<button type="button" data-part="${s.id}" data-key="s${s.step}" aria-label="Step ${s.step + 1} done: ${esc(s.part.name)}, ${esc(s.name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-check"/></svg>Step ${s.step + 1} done</button>` : `<button type="button" data-apply="${s.id}" aria-label="I applied: ${esc(s.name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-check"/></svg>I applied</button>`}<a class="${canApply ? 'btn' : ''}" href="${esc(s.url)}" target="_blank" rel="noopener">${canApply ? 'Apply on official site' : 'Official page'}</a>${page === 'bookmarks' && days !== null && days >= 0 ? `<a href="${esc(googleLink(x))}" target="_blank" rel="noopener">Add next reminder to Google Calendar</a>` : ''}${page === 'bookmarks' || find ? `<button type="button" data-letter="${s.id}" aria-label="Plan my letter: ${esc(s.name)}">Plan my letter</button>` : ''}</div>
${page === 'bookmarks' ? planHtml(x, plan) : ''}<details data-id="${s.id}" ${opened.has(s.id) ? 'open' : ''}><summary>Rules${known ? `: ${sum}` : ''}</summary><ul ${rules ? 'class="plain"' : ''}>${rules ? rules.map(t => `<li>${esc(t)}</li>`).join('') : [...open, ...ok].map(item).join('')}</ul><p class="soft small">${esc([wait > 0 ? `Opens ${day(s.opens)}.` : '', s.later, s.invited, s.dateNote, ...(s.notes || []), s.source ? '' : s.official ? 'Source: official website.' : 'Source: scholarship listings, so check the official website.'].filter(Boolean).join(' '))}</p>${s.source ? `<p class="soft small">Rules read on ${day(s.checked)} on the official site: ${[s.source].flat().map((u, i, l) => `<a href="${esc(u)}" target="_blank" rel="noopener">${l.length > 1 ? 'page ' + (i + 1) : 'see the page'}</a>`).join(', ')}.</p>` : ''}<p class="soft small checked">${s.source ? `Last checked ${day(s.checked)}.` : `Rules not yet read one by one on the official page. List updated ${CHECKED}.`} <button type="button" class="link" data-report="${s.id}">Report a mistake</button></p></details></article>`;
}

// Asks for a new answer where the saved one cannot be used
const OLD = { europe: 'Europe', native: 'an English-speaking country', other: 'another country' };
function heldNotes() {
  for (const e of inputs) { const on = e.id in held && e.value === EMPTY[e.id], id = 'held-' + e.id; let m = $(id); if (!on && !m) continue;
    if (!m) { m = document.createElement('small'); m.id = id; m.className = 'warn held'; e.after(m); e.setAttribute('aria-describedby', [e.getAttribute('aria-describedby'), id].filter(Boolean).join(' ')); }
    m.hidden = !on; if (on) m.textContent = `Your saved answer is “${OLD[held[e.id]] || held[e.id]}”. ${e.matches('select') ? 'It is not in our list. Please choose again.' : 'We cannot use this number. Please type it again.'}`; }
}
let sortOwn = true; // False while “Best match” is not possible, so the list is by date
let regionWas = ''; // A region chosen before the page was reloaded
function draw() {
  settle(); heldNotes(); const p = profile(), need = lacking(); known = knows();
  const ask = doubt(), offer = known && !demo && !user && online;
  $('demoBar').hidden = !demo; document.body.classList.toggle('on-demo', demo);
  for (const b of document.querySelectorAll('.try')) b.hidden = known || touched;
  $('sample').textContent = demo ? 'These are the example student’s details. Changes here are not saved.' : known ? '' : 'Fill in what you can. Your matches show once we have the main details.';
  $('doubt').hidden = !ask; if (ask) $('doubtT').textContent = `Your account says: ${[p.level && $('level').selectedOptions[0].text, FIELDS[p.field], p.nat, Number.isFinite(p.grade) && `a grade of ${p.grade}`, p.age && `age ${p.age}`].filter(Boolean).join(', ')}. That is the same as our example student, so they may have been saved by mistake.`;
  for (const [[id], wrong] of LIMITS) { const t = wrong(), m = id === 'grade' ? $('conv') : $('err-' + id), say = t || (id === 'grade' && $('grade').value === '' ? 'No grade yet? Leave it empty, and we ask you to confirm each grade rule.' : '');
    if (m.textContent !== say) m.textContent = say; m.hidden = !say; m.classList.toggle('soft', !t); m.classList.toggle('warn', !!t); t ? $(id).setAttribute('aria-invalid', 'true') : $(id).removeAttribute('aria-invalid'); }
  for (const e of document.querySelectorAll('.own')) e.hidden = !!$('scale').value;
  for (const [k, id] of [['ielts', 'ielts'], ['toefl', 'toefl'], ['gre', 'greS']]) $(id).parentNode.hidden = !$('t-' + k).checked;
  $('tscale').parentNode.hidden = !$('t-toefl').checked; $('toefl').placeholder = `For example ${$('tscale').value === '6' ? '4.5' : '90'}`;
  subjects(); where2go();
  $('d-waec').parentNode.hidden = !WA.includes(p.nat);

  // Matches
  $('place').value = !picked.length ? 'all' : Object.keys(REGIONS).find(c => picked.length === CONTINENTS[c].length && CONTINENTS[c].every(x => picked.includes(x))) || 'own';
  $('place').lastElementChild.hidden = $('place').value !== 'own';
  let all = search(PROGRAMMES, p).filter(x => !applied(x.s.id));
  const openNow = all.filter(x => !x.later && can(x)), live = openNow.filter(x => x.s.funded).length, plain = openNow.length - live;
  $('view').innerHTML = p.countries.filter(c => FLAGS[c]).map(c => img(FLAGS[c])).join('');
  $('liveN').hidden = $('liveB').hidden = !known; $('keepP').hidden = !offer;
  $('liveN').textContent = known ? live : ''; $('liveT').textContent = !known ? `To see your matches, add ${listed(need.map(n => n[1]))}.` : `${live === 1 ? 'scholarship' : 'scholarships'} you can apply to, or likely can.${plain ? ` Also ${plain} ${plain === 1 ? 'course' : 'courses'} without confirmed funding.` : ''}`;
  home(all, live, p); if (page === 'whatif') drawWhatIf(p);
  // No details yet: everything that is still open, nearest deadline first, with no word on who fits
  if (!known) all = bookmarks(PROGRAMMES.filter(s => p.countries.includes(s.country) && !applied(s.id)), PROGRAMMES.map(s => s.id), p).filter(x => (x.days === null || x.days >= 0) && !(x.s.part?.after && x.s.missed >= 0));
  const sortNow = $('sort').value; $('sort').options[0].hidden = $('sort').options[0].disabled = !known; $('noielts').options[1].hidden = $('noielts').options[1].disabled = !known; if (!known && $('noielts').value === '1') $('noielts').value = '';
  if (!known && sortNow === 'match') { $('sort').value = 'date'; sortOwn = false; } else if (known && !sortOwn) { $('sort').value = 'match'; sortOwn = true; }
  const regions = [...new Set(all.map(x => x.s.region))].filter(r => r !== 'Nationwide').sort(), r0 = $('region').value || regionWas; regionWas = '';
  $('region').innerHTML = '<option value="">All states and regions</option>' + regions.map(r => `<option>${r}</option>`).join('');
  $('region').value = regions.includes(r0) ? r0 : '';
  const q = $('q').value.trim(), { test, close } = finder(PROGRAMMES, q);
  all = all.filter(x => (!$('region').value || x.s.region === $('region').value) && (!$('noielts').value || ($('noielts').value === 'later' ? x.s.englishTiming === 'enrol' : x.noIelts)) && test(x.s));
  // Scholarships and courses without confirmed funding are never mixed or counted together
  const KINDS = { fund: ['Scholarships', x => x.s.funded], course: ['Courses without confirmed funding', x => !x.s.funded] };
  const GROUPS = !known ? { open: ['All', () => true] } : { open: ['Can apply or likely', x => !x.later && can(x)], fix: [NAMES.fix, x => !x.later && x.status === 'fix'], later: ['Opens later', x => x.later], no: [NAMES.no, x => !x.later && x.status === 'no'] };
  if (!known) tab = 'open'; $('tabs').hidden = !known;
  const pickOf = (k, g) => all.filter(x => KINDS[k][1](x) && GROUPS[g][1](x));
  // A search opens the tab that holds its results
  if (q && !find && !pickOf(kind, tab).length) { const other = Object.keys(KINDS).sort(k => k === kind ? -1 : 1).flatMap(k => Object.keys(GROUPS).map(g => [k, g])).find(([k, g]) => pickOf(k, g).length); if (other) [kind, tab] = other; }
  const n = k => pickOf(kind, 'open').filter(x => x.status === k).length, good = n('ready') + n('ask'), found = all.filter(KINDS[kind][1]).length, noun = c => kind === 'fund' ? c === 1 ? 'scholarship' : 'scholarships' : c === 1 ? 'course' : 'courses';
  $('head').textContent = q && !good && found ? 'Search results' : n('ready') ? `${n('ready')} ${noun(n('ready'))} ready to apply${n('ask') ? `, ${n('ask')} possible` : ''}` : n('ask') ? `${n('ask')} possible ${noun(n('ask'))}` : `No ${noun(2)} you can apply to yet`;
  $('sub').textContent = q && !good && found ? 'Found, but not one you can apply to yet. See why below.' : n('ready') ? `You meet every rule we found for ${n('ready')}.${n('ask') ? ` ${n('ask')} more ${n('ask') === 1 ? 'looks' : 'look'} possible, with details to confirm.` : ''}` : n('ask') ? 'Open “Rules” on the first one, and confirm its open points on the official page.' : 'See “What if?” for the change that opens the most, or try more places.';
  if (!known) { $('head').textContent = `${found} ${noun(found)} to browse`; $('sub').textContent = { date: 'Nearest deadline first.', fund: 'Full funding first. Where the amount is not confirmed, it comes later.' }[$('sort').value]; }
  $('tell').hidden = !!find || (known && !offer);
  $('tell').innerHTML = known ? '<p>These details are only on this device. <a href="#account">Create an account to save these</a></p>' : `<p>${touched && need.length ? `Almost there. To see which ones fit you, add ${esc(listed(need.map(n => n[1])))}.` : 'Add your details to see which ones fit you.'}</p><a class="btn" href="#profile">Add my details</a>`;
  if (known && good && $('sort').value === 'fund') $('sub').textContent += ' Full funding comes first. Where the amount is not confirmed, it comes later.';
  if (close && found) $('sub').textContent = `No exact match for “${q}”, so these are close spellings. ` + $('sub').textContent;
  const on = ['region', 'noielts'].filter(id => $(id).value).length + ($('place').value !== 'all') + (tab !== 'open'); $('filtB').textContent = on ? `Filters (${on} on)` : 'Filters';
  const pressed = (pre, data, k, t, c, now) => `<button type="button" id="${pre}${k}" data-${data}="${k}" aria-pressed="${k === now}">${t} <span>${c}</span></button>`;
  $('kinds').innerHTML = Object.entries(KINDS).map(([k, [t]]) => pressed('kind-', 'kind', k, t, pickOf(k, tab).length, kind)).join('');
  $('tabs').innerHTML = Object.entries(GROUPS).map(([g, [t]]) => pressed('tab-', 'tab', g, t, pickOf(kind, g).length, tab)).join('');
  const got = q ? PROGRAMMES.filter(s => applied(s.id) && test(s)) : [];
  const show = sortBy(pickOf(kind, tab), $('sort').value), some10 = show.slice(0, limit);
  $('list').innerHTML = page !== 'matches' ? '' : some10.map(x => card(x)).join('') || `<div class="empty"><p>${q && got.length ? `You already applied to ${esc(got[0].name)}. It is under Bookmarks, in Applied.` : q ? `Nothing found for “${esc(q)}” ${known ? 'with your level, course and places' : 'here'}.` : !known ? 'Nothing open here right now. Try another part of the world.' : p.level !== 'master' ? 'Nothing here. Look under “Opens later”. This first version mostly covers master’s programmes.' : 'Nothing here. Try more places, or look under “Something missing”.'}</p><div class="row">${q && $('place').value === 'all' ? '<button type="button" class="btn" data-go="clear">Clear the search</button>' : picked.length || on ? '<button type="button" class="btn" data-go="all">Search everywhere</button>' : ''}${q ? '' : tab === 'open' && pickOf(kind, 'fix').length ? '<button type="button" class="btn line" data-tab="fix">See what is missing</button>' : ''}</div></div>`;
  $('moreB').hidden = !!find || show.length <= PER; $('moreT').textContent = `Showing ${some10.length} of ${show.length}`; $('moreGo').hidden = some10.length >= show.length;
  $('foot').textContent = `${PROGRAMMES.length} programmes in the database, list updated ${CHECKED}.`;

  // One programme opened from the home page
  $('one').hidden = !find; $('oneB').textContent = known ? demo ? 'Change the details' : 'Update my details' : 'Add my details'; $('one').firstElementChild.textContent = known ? 'See all my matches' : 'See all scholarships'; $('filters').hidden = !!find;
  if (find) { const x = fit(bookmarks(PROGRAMMES, [find], p)[0], p); $('head').textContent = x.s.funded ? 'Scholarship details' : 'Course details'; $('sub').textContent = demo ? 'Checked against the example student.' : known ? 'Checked against your details.' : 'Add your details to see if it fits you.'; $('list').innerHTML = card(x); }

  // Bookmarks
  const every = bookmarks(PROGRAMMES, saved, p).map(x => fit(x, p)), marks = every.filter(x => !applied(x.s.id)), gone = every.filter(x => applied(x.s.id)).sort((a, b) => (plans[b.s.id].applied || '').localeCompare(plans[a.s.id].applied || '')), ap = bTab === 'applied', plan = new Map(marks.map(x => [x, known ? makePlan(x, p, plans[x.s.id], TODAY()) : null])),
    dated = marks.filter(x => x.days !== null && x.days >= 0), soon = dated.filter(x => x.days < 7);
  $('navCount').hidden = !marks.length; $('navCount').textContent = marks.length;
  $('bHead').textContent = ap ? gone.length ? `${gone.length} ${gone.length === 1 ? 'application' : 'applications'} sent` : 'Applied' : marks.length ? `${marks.length} ${marks.length === 1 ? 'bookmark' : 'bookmarks'}` : 'My bookmarks';
  $('bTabs').hidden = !every.length; $('bTabs').innerHTML = [['todo', 'To apply', marks.length], ['applied', 'Applied', gone.length]].map(([k, t, c]) => `<button type="button" id="b-${k}" data-btab="${k}" aria-pressed="${k === bTab}">${t} <span>${c}</span></button>`).join('');
  $('xlsx').hidden = !every.length; $('cmpB').hidden = ap || marks.length < 2; $('todoPart').hidden = ap;
  const tally = Object.entries(RESULTS).map(([k, t]) => [gone.filter(x => (plans[x.s.id].result || 'waiting') === k).length, t.toLowerCase()]).filter(([c]) => c).map(([c, t]) => `${c} ${t}`).join(', ');
  $('bSub').textContent = ap ? tally ? tally[0].toUpperCase() + tally.slice(1) + '.' : 'Scholarships you have applied to are kept here.' : dated.length ? `Next deadline: ${dated[0].s.name}, ${dated[0].days === 0 ? 'today' : dated[0].days === 1 ? 'tomorrow' : `in ${dated[0].days} days`}.` : 'Keep the scholarships you like here, nearest deadline first.';
  $('soon').hidden = !soon.length;
  $('soon').innerHTML = `<strong>Apply now. ${soon.length} of your bookmarks ${soon.length === 1 ? 'closes' : 'close'} in less than 7 days.</strong><ul>${soon.map(x => `<li><a href="${esc(x.s.url)}" target="_blank" rel="noopener">${esc(x.s.name)}</a>, ${esc(x.s.uni)}: ${x.days ? x.days + ' ' + left(x.days) : 'closes today'}</li>`).join('')}</ul>`;
  $('remind').hidden = !dated.length;
  $('remindText').textContent = `Get reminded 1 week before, 3 days before and on the last day for ${dated.length === 1 ? 'your bookmark' : `all ${dated.length} bookmarks`} with a date.`;
  $('mailMe').textContent = !user ? 'Email me reminders' : user.remind ? 'Email reminders are on' : 'Turn on email reminders';
  $('marks').innerHTML = page !== 'bookmarks' ? '' : ap ? gone.map(appliedCard).join('') || '<div class="empty"><p>Nothing here yet. When you have sent an application, tap “I applied” on that scholarship.</p></div>' : marks.map(x => card(x, plan.get(x))).join('') || (gone.length ? '<div class="empty"><p>You have applied to everything you bookmarked. Well done.</p><a class="btn" href="#matches">Find more scholarships</a></div>' : '') || '<div class="empty"><p>No bookmarks yet. Tap “Bookmark” on any scholarship and it shows here with the days left.</p><a class="btn" href="#matches">Find scholarships</a></div>';
  const steps = nextSteps(marks.map(x => ({ x, plan: plan.get(x) }))), some = steps.slice(0, allSteps ? 99 : 5);
  $('todo').hidden = !marks.length || (known && !steps.length);
  $('todoT').innerHTML = !known ? 'Add your details and we make a step-by-step plan for each bookmark. <a href="#profile">Add my details</a>' : steps.length ? `${steps.length} ${steps.length === 1 ? 'step' : 'steps'} left. A paper you tick here counts for every scholarship.` : '';
  $('todoL').innerHTML = some.map(t => stepHtml(t, t.id, 'todo')).join(''); $('todoAll').hidden = steps.length < 6; $('todoAll').textContent = allSteps ? 'Show fewer steps' : `Show all ${steps.length} steps`;
  timeline(marks.flatMap(x => x.parts.filter(t => !t.done && t.days >= 0).map(t => ({ ...x, t, key: `${x.s.id}-${t.i}`, days: t.days, title: t.name ? `${t.name}, ${x.s.name}` : x.s.name }))).sort((a, b) => a.days - b.days));

  // Account
  $('join').hidden = !!user; $('member').hidden = !user; $('offline').hidden = online;
  $('other').hidden = !user || !read('-other');
  $('navAcc').textContent = user ? 'Account' : 'Sign in';
  $('chipN').textContent = demo ? 'Example student' : user ? user.email.split('@')[0] : touched ? 'My details' : 'Sign in';
  $('chipN').closest('a').hash = demo || user || touched ? '#profile' : '#account'; $('chipT').textContent = known ? `${$('level').selectedOptions[0].text}, ${FIELDS[p.field]}` : user || touched ? 'Add your details' : ''; $('chipT').hidden = !$('chipT').textContent; $('chipN').closest('a').classList.toggle('guest', !demo && !user && !touched);
  $('chipN').closest('a').setAttribute('aria-label', [$('chipN').textContent, $('chipT').textContent].filter(Boolean).join(': '));
  $('face').innerHTML = user && !demo ? esc(user.email[0].toUpperCase()) : icon('account');
  $('nudgeT').textContent = user ? user.remind ? 'On. We email you before your bookmarks close.' : 'Off. Turn them on so you never miss a date.' : 'Sign in and we email you before your bookmarks close.';
  $('nudgeB').textContent = user ? 'Open my account' : 'Sign in';
  $('bell').classList.toggle('on', soon.length > 0); $('bell').setAttribute('aria-label', soon.length ? `Upcoming deadlines: ${soon.length} of your bookmarks ${soon.length === 1 ? 'closes' : 'close'} in less than 7 days` : 'Upcoming deadlines');
  drawBell(marks);
  if (user) { $('who').textContent = user.email; $('mailOn').checked = user.remind; const first = !user.hasPassword; $('pwUser').value = user.email; $('oldBox').hidden = first || user.fresh; $('pwOld').required = !$('oldBox').hidden;
    $('pwSum').textContent = first ? 'Choose a password' : 'Change my password'; $('pwWhy').textContent = first ? 'Then you can sign in on any phone or computer without opening your email.' : user.fresh ? 'Forgot your old one? Choose a new password here.' : ''; $('pwWhy').hidden = !$('pwWhy').textContent; }
}
// The bell: the next dates of the bookmarks, soonest first
function drawBell(marks) {
  const l = marks.flatMap(x => x.parts.filter(t => !t.done && t.days >= 0).map(t => ({ ...x, t }))).sort((a, b) => a.t.days - b.t.days), top = l.slice(0, 5);
  $('bellL').innerHTML = top.length ? `<ul class="bellL">${top.map(({ s, t }) => `<li><button type="button" data-mark="${s.id}">${flagOf(s)}<span><b>${esc(s.name)}</b><small>${t.name ? esc(t.name) + ', ' : ''}${day(t.closes)}</small></span><em class="${urge(t.days)}">${t.wait > 0 ? `Opens in ${t.wait} ${t.wait === 1 ? 'day' : 'days'}` : t.days ? `${t.days} ${left(t.days)}` : 'Closes today'}</em></button></li>`).join('')}</ul><div class="row"><a class="btn line" href="#bookmarks">See all my bookmarks</a></div>`
    : `<p class="soft">${marks.length ? 'None of your bookmarks has a closing date right now.' : 'No deadlines yet. Bookmark a scholarship, and its closing date shows here.'}</p><div class="row">${marks.length ? '<a class="btn" href="#bookmarks">See my bookmarks</a>' : '<a class="btn" href="#matches">Find scholarships</a>'}</div>`;
}
let dotOn = ''; // The dot that was tapped
// One column of the same width for each month, so every month has room for its name
function timeline(show) {
  $('timeBox').hidden = !show.length; if (!show.length) return;
  const at = iso => iso.slice(0, 4) * 12 + +iso.slice(5, 7) - 1, from = at(TODAY()), n = at(show.at(-1).t.closes) - from + 1, levels = [];
  const months = Array.from({ length: n }, (_, i) => { const m = (from + i) % 12, y = Math.floor((from + i) / 12); return `<span style="left:${i / n * 100}%;width:${100 / n}%">${MON[m]}${i && !m ? ` ’${String(y).slice(2)}` : ''}</span>`; }).join('');
  const dots = show.map(x => { const c = x.t.closes, left = (at(c) - from + (c.slice(8) - .5) / new Date(c.slice(0, 4), c.slice(5, 7), 0).getDate()) / n * 100; // Dots that would touch go one row up
    let k = levels.findIndex(l => left - l >= 2800 / (n * 40)); if (k < 0) k = levels.length; levels[k] = left;
    return `<button type="button" class="${known ? x.status : 'plain'}" data-dot="${x.key}" aria-pressed="${x.key === dotOn}" style="left:${left}%;bottom:${8 + k * 28}px" title="${esc(x.title)}, ${day(c)}" aria-label="${esc(x.title)}, closes ${day(c)}"></button>`; }).join('');
  $('time').innerHTML = months + dots; $('time').style.height = 20 + 28 * levels.length + 'px'; $('time').style.minWidth = n * 40 + 'px';
  const x = show.find(x => x.key === dotOn), html = x ? `<div><b>${esc(x.s.name)}</b><span>${esc(x.s.uni)}</span><span>${x.t.name ? esc(x.t.name) + ': closes' : 'Closes'} ${day(x.t.closes)}${x.t.time ? ', ' + esc(x.t.time) : ''}${x.days ? ` (${x.days} ${left(x.days)})` : ' (today)'}</span></div><button type="button" class="btn line" data-mark="${x.s.id}">Go to it</button>` : '<p class="soft">Tap a dot to see the scholarship and its date.</p>';
  if (timeline.now !== html) $('timeT').innerHTML = timeline.now = html; // Read aloud only when it changes
}
let slide = 0, upNext = [];
// Only scholarships this student can apply to today, or likely can. Anything missing or not eligible stays out.
function turn(all, p) {
  // With places picked, only those places: a worldwide award stays in the lists, not here
  if (all) upNext = all.filter(x => x.s.funded && (!picked.length || picked.includes(x.s.country)) && (!known || can(x)) && !x.later && x.days !== null && x.days >= 0 && !(x.s.opens && daysLeft(x.s.opens) > 0)).sort((a, b) => a.days - b.days).slice(0, known ? 5 : 1);
  slide = Math.min(slide, Math.max(0, upNext.length - 1)); $('more').hidden = upNext.length < 2;
  const x = upNext[slide], s = x?.s, d = x?.days;
  const html = s ? `<div><h2>${esc(s.name)}</h2><p>${esc(where(s))}</p>${known ? `<div class="tags"><p class="tag ${x.status}">${NAMES[x.status]}</p>${laterTag(x)}</div>` : ''}<button type="button" class="btn" data-find="${s.id}">View details</button></div><div class="days">${flagOf(s)}<p class="${urge(d)}"><b>${d || 'Today'}</b>${d ? left(d) : 'last day'}</p></div>` : all ? noneNext(all, p) : turn.now;
  if (turn.now !== html) $('slide').innerHTML = turn.now = html; // Read aloud only when it changes
}
// Nothing is closing: say what the student can do about it
function noneNext(all, p) {
  const say = (h, t, b) => `<div class="none"><h2>${h}</h2><p>${esc(t)}</p>${b}</div>`, free = all.filter(x => x.s.funded && can(x) && !x.later).length, best = known && topMoves(p).find(m => m.opened.some(x => x.s.funded));
  if (!known && picked.length) return say('No closing dates coming up', 'Nothing in the places you picked has a closing date right now.', '<a class="btn" href="#matches">See what is there</a>');
  if (!known) return say('No closing dates coming up', 'Some scholarships are open without a fixed date. Look through them all.', '<a class="btn" href="#matches">See all scholarships</a>');
  if (free) return say('No closing dates coming up', `${free} ${free === 1 ? 'scholarship is' : 'scholarships are'} open to you without a fixed date. Apply early.`, '<a class="btn" href="#matches">See my matches</a>');
  if (best) return say('Nothing you can apply for yet', `${wiWords(best.change, p)} and unlock ${some(best.opened)}.`, '<a class="btn" href="#whatif">See how</a>');
  if (picked.length) return say('Nothing you can apply for yet', 'Your places have no open scholarship for you right now. Try the whole world.', '<button type="button" class="btn" data-go="all">Search everywhere</button>');
  return say('Nothing you can apply for yet', 'Check your level, course area and grade, or look at what opens later.', '<a class="btn" href="#profile">Check my details</a>');
}
$('more').onclick = () => { slide = (slide + 1) % upNext.length; turn(); };
const due = x => x.days === null ? 'Open now' : x.days ? `${x.days} ${left(x.days)}` : 'Closes today';
// The front page before we know the student: what closes soon, for everyone
function homeOpen(p) {
  const all = bookmarks(PROGRAMMES.filter(s => p.countries.includes(s.country)), PROGRAMMES.map(s => s.id), p).filter(x => x.s.funded && !x.later && !applied(x.s.id) && (x.days === null || x.days >= 0) && !(x.s.part?.after && x.s.missed >= 0) && !(x.s.opens && daysLeft(x.s.opens) > 0));
  turn(all, p); const first = upNext[0]?.s.id, eng = s => s.rules.eng || {};
  $('heroB').textContent = 'Find my matches'; $('mineH').textContent = 'Scholarships closing soon'; $('tip').hidden = true; $('tip').innerHTML = '';
  $('mine').innerHTML = all.filter(x => x.s.id !== first).slice(0, 3).map(x => `<button type="button" data-find="${x.s.id}"><h3>${esc(x.s.name)}</h3><b>${esc(x.s.money)}</b><span class="soft">${esc(englishShort(x.s))}</span><span class="uni">${flagOf(x.s)}<span>${esc(x.s.uni)}<em class="${urge(x.days)}">${due(x)}</em></span></span></button>`).join('');
  const free = all.filter(x => x.s.englishTiming === 'none' || eng(x.s).none || eng(x.s).moi === true).slice(0, 5);
  $('freeH').textContent = 'Ways around IELTS'; $('freeT').textContent = 'These can take a letter from your school, or ask for no English test.';
  $('free').innerHTML = freeRows(free);
}
const freeRows = l => l.map(x => `<li><button type="button" data-find="${x.s.id}">${flagOf(x.s)}<span><b>${esc(x.s.name)}</b><small>${esc(x.s.uni)}</small></span><i>${icon('go')}</i></button></li>`).join('');
function home(all, live, p) {
  $('mine').classList.toggle('plain', !known); if (!known) return homeOpen(p);
  const top = sortBy(all.filter(x => x.s.funded && !x.later && can(x)), 'match').slice(0, 3);
  turn(all, p);
  $('heroB').textContent = demo ? 'See the example details' : 'Update my details'; $('freeH').textContent = 'No IELTS needed';
  $('mineH').textContent = demo ? `Matches for the example student (${live})` : `Your scholarships (${live})`;
  $('mine').innerHTML = top.map(x => `<button type="button" data-find="${x.s.id}"><span class="tags"><span class="tag ${x.status}">${NAMES[x.status]}</span>${laterTag(x)}</span><h3>${esc(x.s.name)}</h3><b>${esc(x.s.money)}</b>${strip(x.checks)}<span class="uni">${flagOf(x.s)}<span>${esc(x.s.uni)}<em class="${urge(x.days)}">${due(x)}</em></span></span></button>`).join('') || '<p class="panel none">No scholarship you can apply to yet. Try “What if?” above, or add more places in My details.</p>';
  const free = all.filter(x => x.noIelts && x.status !== 'no').sort((a, b) => a.later - b.later || (a.status === 'fix') - (b.status === 'fix')).slice(0, 5);
  $('freeT').textContent = free.length ? `${demo ? 'This student' : 'You'} can prove English another way here.` : 'None found for these details. Add an English proficiency letter if your school was taught in English.';
  $('free').innerHTML = freeRows(free);
  const tip = page === 'home' && topMoves(p)[0]; $('tip').hidden = page !== 'home'; $('tip').innerHTML = `<b>${tip ? '+' + tip.n : '?'}</b><span><strong>What if?${tip ? ` ${esc(wiWords(tip.change, p))} and unlock ${some(tip.opened)}.` : ''}</strong><small>${tip ? 'See which ones, or try another change.' : 'Try a new test score, grade or paper, and see what it opens.'}</small></span>${icon('next')}`;
}

// What if? Changes live here only, until the student saves them
const WI = { ielts: 0, grade: null, refs: null, years: null, docs: {} }; let wi = structuredClone(WI), movesKey = '', moves = [];
// Some entries are courses without confirmed money, so they are counted apart
const some = l => { const f = l.filter(x => x.s.funded).length, o = l.length - f, w = (n, t) => `${n} ${t}${n === 1 ? '' : 's'}`; return [f && `${f} more ${f === 1 ? 'scholarship' : 'scholarships'}`, o && (f ? w(o, 'course') : `${o} more ${o === 1 ? 'course' : 'courses'}`)].filter(Boolean).join(' and '); }, nth = n => n === 1 ? 'a referee' : n === 2 ? 'a second referee' : 'a third referee';
const wiChange = c => ({ ...(c.ielts && { ielts: c.ielts }), ...(c.grade != null && { grade: c.grade }), ...(c.refs != null && { refs: c.refs }), ...(c.years != null && { years: c.years }), ...(c.docs && Object.keys(c.docs).length && { docs: c.docs }) });
const DO = { transcript: 'get your transcript', degree: 'get your degree certificate', passport: 'get a passport', cv: 'write your CV', motivation: 'write a motivation letter', moi: 'get an English proficiency letter', waec: 'add your WAEC or NECO English' };
function wiWords(c, p, list) {
  const l = [c.ielts && `get IELTS ${c.ielts}`, c.grade != null && `${(c.grade - p.grade) * (p.best - p.pass) < 0 ? 'have' : 'reach'} a grade of ${c.grade}`, c.refs != null && (c.refs === refsOf(p) + 1 ? `find ${nth(c.refs)}` : `have ${c.refs} referees`), c.years != null && `have ${c.years} ${c.years === 1 ? 'year' : 'years'} of work`, ...Object.keys(c.docs || {}).map(d => DO[d])].filter(Boolean);
  const t = l.length > 1 && !list ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l.join(', '); return t && t[0].toUpperCase() + t.slice(1);
}
const openList = () => PROGRAMMES.filter(s => !applied(s.id));
const topMoves = p => { const key = JSON.stringify([p, Object.keys(plans).filter(applied), TODAY()]); if (key !== movesKey) { movesKey = key; moves = bestMoves(openList(), p); } return moves; };
const sameMove = m => JSON.stringify(wiChange(m)) === JSON.stringify(wiChange(wi));
function drawWhatIf(p) {
  $('wiAsk').hidden = known; $('wiT0').hidden = $('wiBox').hidden = $('wiOut').hidden = !known; if (!known) return;
  const best = topMoves(p).slice(0, 5), c = wiChange(wi), any = Object.keys(c).length > 0;
  $('moves').innerHTML = best.map((m, i) => `<button type="button" id="move-${i}" data-move="${i}" aria-pressed="${sameMove(m.change)}"><span>${esc(wiWords(m.change, p))}</span><b>+${m.n}</b></button>`).join('') || '<p class="soft">No single change opens a new scholarship. Try two changes together below.</p>';
  const opts = (id, l, none, v) => { const h = `<option value="">${none}</option>` + l.map(([k, t]) => `<option value="${k}">${t}</option>`).join(''); if ($(id).dataset.h !== h) { $(id).innerHTML = h; $(id).dataset.h = h; } $(id).value = v; };
  opts('wiIelts', [5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9].filter(x => x > p.ielts).map(x => [x, x.toFixed(1)]), p.ielts ? `Now ${p.ielts}` : 'None now', wi.ielts || '');
  opts('wiRefs', [1, 2, 3].filter(x => x > p.refs).map(x => [x, x === 3 ? '3 or more' : x]), p.refs ? `Now ${p.refs}${p.refs === 3 ? ' or more' : ''}` : 'None now', wi.refs ?? '');
  $('wiGrade').placeholder = Number.isFinite(p.grade) ? `Now ${p.grade}` : 'For example 3.5'; $('wiYears').placeholder = p.years === null ? '' : `Now ${p.years}`;
  const ds = Object.keys(DOCS).filter(d => !p.docs[d] && (d !== 'waec' || WA.includes(p.nat))).map(d => `<label><input type="checkbox" data-wi-doc="${d}" ${wi.docs[d] ? 'checked' : ''}>${DOCS[d]}</label>`).join(''), had = document.activeElement?.dataset?.wiDoc;
  if ($('wiDocs').dataset.h !== ds) { $('wiDocs').innerHTML = ds; $('wiDocs').dataset.h = ds; if (had) $('wiDocs').querySelector(`[data-wi-doc="${had}"]`)?.focus(); }
  const r = any ? whatIf(openList(), p, c) : null, n = r?.opened.length || 0;
  $('wiN').textContent = r ? `+${n}` : '?';
  $('wiT').textContent = !r ? 'Pick a change to see what it opens.' : n ? `${wiWords(c, p, n)} and unlock ${some(r.opened)}.` : `${wiWords(c, p)}: this opens nothing new by itself.${r.closer.length ? ` It brings ${r.closer.length} closer, so try one more change with it.` : ''}`;
  $('wiNote').textContent = c.ielts ? 'We count on every part of the test reaching its minimum too.' : ''; $('wiNote').hidden = !c.ielts;
  $('wiSave').hidden = !r || demo; $('wiClear').hidden = !any && $('wiGrade').value === '' && $('wiYears').value === '';
  const row = x => `<li><button type="button" data-find="${x.s.id}">${flagOf(x.s)}<span><b>${esc(x.s.name)}</b><small>${esc(where(x.s))}</small><small>${esc(x.s.money)}</small>${x.solved.length ? `<small class="solved"><b>This solves:</b> ${esc(x.solved.join(' '))}</small>` : ''}</span><span class="wis"><span class="tag ${x.status}">${can(x) ? x.status === 'ready' ? 'You could apply' : NAMES.ask : NAMES[x.status]}</span><small>${x.later ? 'Opens later' : x.days === null ? 'Open now' : x.days ? `${x.days} ${left(x.days)}` : 'Closes today'}</small></span></button></li>`;
  const block = (t, d, l) => l.length ? `<section><h2>${t}</h2><p class="soft">${d}</p><ul class="wilist">${l.map(row).join('')}</ul></section>` : '', soon = l => [...l].sort((a, b) => a.later - b.later || (a.days ?? 999) - (b.days ?? 999));
  $('wiOut').innerHTML = !r ? '' : block(`${n} newly open to you`, 'These are closed to you today, or miss something. With this change they are ready or likely.', soon(r.opened)) + block(`${r.ready.length} move from likely to ready`, 'You would then meet every rule we found.', soon(r.ready)) + block(`${r.closer.length} get closer`, 'One thing less to do, but something is still missing.', soon(r.closer).slice(0, 8));
}
$('moves').onclick = e => { const b = e.target.closest('[data-move]'); if (!b) return; const m = moves[b.dataset.move].change, on = sameMove(m); wi = { ...structuredClone(WI), ...(on ? {} : structuredClone(m)) }; wi.docs ||= {}; $('wiGrade').value = wi.grade ?? ''; $('wiYears').value = wi.years ?? ''; $('wiErr').textContent = ''; draw(); $(b.id)?.focus({ preventScroll: true }); if (!on && innerWidth < 760) $('whatif').querySelector('.dark').scrollIntoView({ block: 'nearest' }); };
$('whatif').addEventListener('input', e => { const d = e.target.dataset.wiDoc, p = profile();
  if (d) { if (e.target.checked) wi.docs[d] = true; else delete wi.docs[d]; }
  wi.ielts = +$('wiIelts').value || 0; wi.refs = $('wiRefs').value ? +$('wiRefs').value : null;
  const g = $('wiGrade'), y = $('wiYears'), gBad = !Number.isFinite(p.best) && (g.validity.badInput || g.value !== '') ? 'Choose your grading scale in My details first.' : g.validity.badInput || g.value !== '' ? gradeProblem(g.validity.badInput ? NaN : +g.value, p.best, p.pass) : '', yBad = y.validity.badInput || (y.value !== '' && !(+y.value >= 0 && +y.value <= 60)) ? 'Enter 0 or more years, up to 60.' : '';
  wi.grade = g.value === '' || gBad ? null : +g.value; wi.years = y.value === '' || yBad ? null : +y.value; $('wiErr').textContent = [gBad, yBad].filter(Boolean).join(' ');
  for (const [el, bad] of [[g, gBad], [y, yBad]]) bad ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid'); draw(); });
const wiReset = () => { wi = structuredClone(WI); $('wiGrade').value = $('wiYears').value = $('wiErr').textContent = ''; for (const k of ['wiGrade', 'wiYears']) $(k).removeAttribute('aria-invalid'); };
$('wiClear').onclick = () => { wiReset(); draw(); $('whatif').querySelector('h1').focus(); };
$('wiSave').onclick = () => { const c = wiChange(wi); if (c.ielts) { $('t-ielts').checked = true; $('ielts').value = c.ielts; } if (c.grade != null) $('grade').value = c.grade; if (c.refs != null) $('refs').value = c.refs; if (c.years != null) $('years').value = c.years; for (const d in c.docs) $('d-' + d).checked = true;
  wiReset(); change(); toast('<span>Saved to My details. Only keep it if it is true today.</span><div><a class="btn light" href="#profile">Check my details</a></div>'); $('whatif').querySelector('h1').focus(); };

// Pages. The address keeps the page name, so the back button and shared links work. One opened scholarship is its own step in the history.
// A window (dialog) is a step too: Back closes it first, and the page behind it stays as it was.
const DIALOGS = ['letter', 'report', 'cmp', 'bells'], openOne = () => DIALOGS.find(k => $(k).open);
function openWindow(id) { if ($(id).open) return; try { history.pushState({ ...history.state, win: id }, ''); } catch {} $(id).showModal(); $(id).scrollTop = 0; }
const shut = () => { const k = openOne(); if (k) $(k).close(); };
for (const k of DIALOGS) { $(k).addEventListener('click', e => { if (e.target === $(k) || e.target.closest('[data-close]')) $(k).close(); });
  // Closed with × or Esc: take its step out of the history as well
  $(k).addEventListener('close', () => { if (history.state?.win) history.back(); }); }
try { history.scrollRestoration = 'manual'; } catch {}
const keepSpot = () => { spot[page + (page === 'matches' && find ? '-one' : '')] = scrollY; };
const LOOKING = KEY + '-view', remember = () => { keepSpot(); try { sessionStorage.setItem(LOOKING, JSON.stringify({ kind, tab, limit, spot, sort: sortOwn ? $('sort').value : 'match', region: $('region').value, noielts: $('noielts').value, q: $('q').value })); } catch {} };
const recall = () => { try { const v = JSON.parse(sessionStorage.getItem(LOOKING)); if (!v) return; kind = v.kind === 'course' ? 'course' : 'fund'; if (['open', 'fix', 'later', 'no'].includes(v.tab)) tab = v.tab; limit = Math.max(PER, +v.limit || PER); Object.assign(spot, v.spot); for (const k of ['sort', 'noielts', 'q']) $(k).value = v[k] || ''; if ($('sort').selectedIndex < 0) $('sort').value = 'match'; regionWas = v.region || ''; } catch {} };
addEventListener('pagehide', remember); document.addEventListener('visibilitychange', () => { if (document.hidden) remember(); });
function go(to, back, one = '') {
  to = PAGES.includes(to) ? to : 'home'; if (started) keepSpot();
  const same = started && to === page && one === find, win = openOne(); page = to; find = one;
  // A page change closes any open window. Its step in the history becomes the new page.
  const now = one ? { one } : null; if (!back) try { history[same || win ? 'replaceState' : 'pushState'](now, '', '#' + page); } catch {}
  shut(); started = true;
  for (const id of PAGES) $(id).hidden = id !== page;
  document.querySelectorAll('nav a').forEach(a => a.hash === '#' + (page === 'whatif' ? 'matches' : page) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  // A wrong number left behind goes back to the last right one, so what is shown is what is used
  const wrong = page === 'profile' ? [] : LIMITS.filter(([, w]) => w()); for (const [ids] of wrong) for (const id of ids) $(id).value = good[id] ?? '';
  if (page !== 'bookmarks') bTab = 'todo'; $('xlsxMsg').textContent = ''; toast(wrong.length ? `<span>${esc(wrong[0][0][0] === 'grade' ? 'Your new grade' : 'One of your numbers')} was not saved, because it was out of range.</span>` : ''); draw();
  // Back returns to the same place. So does the list of matches, however the student comes back to it.
  scrollTo(0, same && !back ? 0 : back || page === 'matches' && !find ? spot[page + (find ? '-one' : '')] || 0 : 0);
}
// The first wrong number on a step, with the keyboard placed on it
function stuck(n) {
  const row = n === 1 && [...$('rows').querySelectorAll('[aria-invalid]')][0], hit = LIMITS.find(([, wrong, at]) => at === n && wrong()), e = hit ? $(hit[0][0]) : row;
  if (!e) return false; if (e === row) $('listBox').open = true;
  // With your own scale, the wrong part can be the best grade or the lowest pass
  const at = hit?.[0][0] === 'grade' && !$('scale').value && $('grade').value !== '' ? ['best', 'pass'].map($).find(x => x.value === '') || e : hit?.[0][0] === 'grade' && $('scale').value === '-' ? $('scale') : e;
  at.focus(); at.scrollIntoView({ block: 'center' }); return true;
}
const focusPage = () => $(page).querySelector('div:not([hidden]) > h1, h1')?.focus({ preventScroll: true });
function toStep(n) {
  step = Math.max(0, Math.min(3, n));
  sets.forEach((f, i) => f.hidden = i !== step);
  $('steps').innerHTML = STEPS.map((t, i) => `<button type="button" data-step="${i}" class="${i < step ? 'done' : ''}" ${i === step ? 'aria-current="step"' : ''}>${t}</button>`).join('');
  $('back').hidden = !step; $('fwd').textContent = step === 3 ? 'See my matches' : 'Next';
}
const pick = l => { picked = [...l]; limit = PER; store(); push(); draw(); };

// Places: one part of the world open at a time
let openPlace = '', placesNow = '';
const amount = c => PROGRAMMES.filter(s => s.country === c).length, plain = c => c.replace(/^\w+ \(several countries\)$/, 'Several countries together');
function where2go() {
  $('pickedT').innerHTML = picked.length ? `<b>${picked.length} ${picked.length === 1 ? 'country' : 'countries'} picked:</b> ${esc(picked.map(c => c.replace(' (several countries)', ', several countries')).join(', '))}` : '<b>Searching everywhere.</b>';
  $('none').hidden = !picked.length;
  const now = openPlace + '|' + picked.join(); if (now === placesNow) return; placesNow = now;
  const had = document.activeElement?.closest?.('#places') && document.activeElement.dataset.key;
  $('places').innerHTML = Object.entries(REGIONS).map(([r, k]) => { const l = [...CONTINENTS[r]].sort((a, b) => /several/.test(a) - /several/.test(b) || a.localeCompare(b)), n = l.filter(c => picked.includes(c)).length, on = r === openPlace;
    return `<div><button type="button" data-place="${r}" data-key="${r}" aria-expanded="${on}">${img(k || FLAGS[CONTINENTS[r][0]])}<b>${r}</b><span>${n ? `${n} of ${l.length} picked` : `${l.length} ${l.length === 1 ? 'country' : 'countries'}`}</span>${icon('next')}</button>${on ? `<div class="in"><label><input type="checkbox" data-all="${r}" data-key="all" ${n === l.length ? 'checked' : ''}><b>All of ${r}</b></label>${l.map(c => `<label><input type="checkbox" data-c="${esc(c)}" data-key="${esc(c)}" ${picked.includes(c) ? 'checked' : ''}>${img(FLAGS[c])}<span>${esc(plain(c))}<small>${amount(c)} ${amount(c) === 1 ? 'programme' : 'programmes'}</small></span></label>`).join('')}</div>` : ''}</div>`; }).join('');
  if (had) [...$('places').querySelectorAll('[data-key]')].find(e => e.dataset.key === had)?.focus({ preventScroll: true });
}
$('places').addEventListener('change', e => { e.stopPropagation(); const d = e.target.dataset, on = e.target.checked, l = d.all ? CONTINENTS[d.all] : [d.c];
  picked = on ? [...new Set([...picked, ...l])] : picked.filter(c => !l.includes(c)); change(); });

// Courses from the transcript, counted per subject area
const rowHtml = (c, i) => `<div class="course"><input data-i="${i}" data-k="title" value="${esc(c.title)}" aria-label="Course name" placeholder="Course name"><select data-i="${i}" data-k="subject" aria-label="Subject of ${esc(c.title || 'this course')}">${Object.entries(SUBJECTS).map(([k, [n]]) => `<option value="${k}" ${k === c.subject ? 'selected' : ''}>${n}</option>`).join('')}</select><input data-i="${i}" data-k="units" type="number" inputmode="decimal" min="0.5" max="60" step="0.5" value="${c.units ?? ''}" aria-label="Credit units of ${esc(c.title || 'this course')}" placeholder="Units"><button type="button" data-drop="${i}" aria-label="Remove ${esc(c.title || 'this course')}">×</button><small class="err warn" role="alert" ${c.units == null || unitOk(c.units) ? 'hidden' : ''}>${UNIT}</small></div>`;
const listCourses = () => $('rows').innerHTML = courses.map(rowHtml).join('');
function subjects() {
  $('courses').hidden = !courses.length; $('addFirst').hidden = !!courses.length; if (!courses.length) return;
  const e = toEcts(sound(), num('span'), num('units')), blank = sound().filter(c => !c.units).length, l = e ? Object.entries(e.areas).filter(([k, v]) => v > 0 && k !== 'other').sort((a, b) => b[1] - a[1]) : [];
  $('bars').innerHTML = l.map(([k, v]) => `<div class="bar"><b>${AREAS[k]}</b><span>${Math.round(v)} ECTS</span><i><u style="width:${v / l[0][1] * 100}%"></u></i><small>${esc([...new Set(courses.filter(c => SUBJECTS[c.subject]?.[1] === k && c.units).map(c => SUBJECTS[c.subject][0]))].filter(n => n !== AREAS[k]).join(', '))}</small></div>`).join('') || '<p>Add the credit units of your courses to see this.</p>';
  $('ectsT').textContent = `This is an estimate. ECTS counts 60 credits for each full-time year, so we scale your units to a ${$('span').value}-year degree. The university makes the final decision.`;
  $('listT').textContent = `Check your ${courses.length} ${courses.length === 1 ? 'course' : 'courses'}${blank ? `: ${blank} without units` : ''}`;
}
const addCourse = () => { courses.push({ code: '', title: '', units: null, subject: 'other' }); listCourses(); $('listBox').open = true; change(); $('rows').lastElementChild.querySelector('input').focus(); };
$('addFirst').onclick = $('addRow').onclick = addCourse;
$('clearRows').onclick = () => { courses = []; $('units').value = ''; listCourses(); change(); $('scan').textContent = 'Your courses were removed.'; $('file').focus(); };
$('rows').addEventListener('input', e => { e.stopPropagation(); const { i, k } = e.target.dataset, c = courses[i], v = e.target.value; c[k] = k === 'units' ? unitOk(+v) ? +v : null : v;
  if (k === 'units') { const bad = e.target.validity.badInput || (v !== '' && !unitOk(+v)); bad ? e.target.setAttribute('aria-invalid', 'true') : e.target.removeAttribute('aria-invalid'); e.target.parentNode.querySelector('.err').hidden = !bad; }
  // Typing a name picks the subject, until the student picks one
  if (k === 'subject') c.set = true; if (k === 'title' && !c.set) { c.subject = subjectOf(v, c.code); e.target.nextElementSibling.value = c.subject; } change(); });
$('rows').addEventListener('click', e => { const i = e.target.dataset.drop; if (i === undefined) return; courses.splice(i, 1); listCourses(); change(); ($('rows').children[Math.min(i, courses.length - 1)]?.querySelector('button') || $('addFirst')).focus(); });
const change = () => { touched = true; store(); push(); draw(); };
$('form').addEventListener('input', e => { if (e.target.id === 'file') return;
  if (e.target.id === 'scale' && $('scale').value) [$('best').value, $('pass').value] = $('scale').value === '-' ? ['', ''] : $('scale').value.split(',');
  if (e.target.id === 'tscale') $('toefl').value = ''; // A score means nothing on the other scale
  if (/^t-/.test(e.target.id) && e.target.checked) { change(); return $({ 't-ielts': 'ielts', 't-toefl': $('tscale').value ? 'toefl' : 'tscale', 't-gre': 'greS' }[e.target.id]).focus(); }
  change(); });
// Opens the first needed field that is still empty, and puts the cursor there
function toGap(say) {
  const l = lacking(), gap = l[0]; if (!gap) return false;
  toStep(gap[2]); $(gap[0]).focus({ preventScroll: true }); $(gap[0]).scrollIntoView({ block: 'center' });
  toast(l.length === NEED.length && !say ? '' : `<span>To see your matches, add ${esc(listed(l.map(n => n[1])))}.</span>`); return true;
}
$('form').addEventListener('submit', e => { e.preventDefault(); if (stuck(step)) return; if (step === 3 && toGap(true)) return; if (step === 3) { spot.matches = 0; limit = PER; go('matches'); focusPage(); } else { toStep(step + 1); scrollTo(0, 0); $('steps').children[step].focus({ preventScroll: true }); } });
$('back').onclick = () => { toStep(step - 1); $('steps').children[step].focus({ preventScroll: true }); };
$('none').onclick = () => { picked = []; change(); $('places').querySelector('button').focus(); };
$('place').onchange = () => { const v = $('place').value; if (v !== 'own') pick(v === 'all' ? [] : CONTINENTS[v]); };
for (const id of ['region', 'noielts', 'sort']) $(id).addEventListener('input', () => { if (id === 'sort') sortOwn = true; limit = PER; draw(); });
$('moreGo').onclick = () => { const from = limit; limit += PER; draw(); const c = $('list').children[from]; c.tabIndex = -1; c.focus({ preventScroll: true }); };
$('demoX').onclick = () => { demoOff(); focusPage(); toast('<span>The demo is off. Nothing from it was saved.</span>'); };
$('bell').onclick = () => openWindow('bells');
$('filtB').onclick = () => $('filtB').setAttribute('aria-expanded', $('filt').classList.toggle('open'));
$('q').addEventListener('input', () => { limit = PER; spot.matches = 0; if (page !== 'matches' || find) go('matches'); else { draw(); scrollTo(0, 0); } });
document.addEventListener('toggle', e => { const id = e.target.dataset?.id; if (id) e.target.open ? opened.add(id) : opened.delete(id); }, true);
document.addEventListener('click', e => {
  const t = e.target.closest('a[href^="#"],[data-demo],[data-go],[data-tab],[data-kind],[data-mark],[data-save],[data-step],[data-to],[data-find],[data-place],[data-plan-of],[data-both],[data-dot],[data-scores],[data-letter],[data-report],[data-apply],[data-part],[data-unapply],[data-undo],[data-applied],[data-btab]'); if (!t) return;
  const d = t.dataset;
  if (d.demo) { demoOn(); scrollTo(0, 0); focusPage(); }
  else if (d.letter) openLetter(d.letter);
  else if (d.report) { const s = PROGRAMMES.find(x => x.id === d.report); if ($('report').dataset.id !== s.id) $('rText').value = ''; $('report').dataset.id = s.id; $('rFor').textContent = `${s.name}, ${s.uni}`; $('rMsg').textContent = ''; $('rForm').hidden = false; openWindow('report'); $('rText').focus(); }
  else if (d.apply) iApplied(d.apply);
  else if (d.both) both(d.both, !!d.yes);
  else if (d.dot) { dotOn = d.dot; draw(); $('time').querySelector(`[data-dot="${d.dot}"]`).focus({ preventScroll: true }); }
  else if (d.part) partDone(d.part, d.key, !d.off);
  else if (d.unapply) { setApplied(d.unapply, false); toast('<span>Moved back to To apply.</span>'); $('bHead').focus({ preventScroll: true }); }
  else if (d.undo) { setApplied(d.undo, false); if (d.had === 'false') { saved = saved.filter(x => x !== d.undo); store(); push(); draw(); } toast(''); $(page).querySelector(`[data-apply="${d.undo}"]`)?.focus(); }
  else if (d.applied) { toast(''); if (page !== 'bookmarks') go('bookmarks'); bTab = 'applied'; draw(); scrollTo(0, 0); $('bHead').focus({ preventScroll: true }); }
  else if (d.btab) { bTab = d.btab; toast(''); draw(); $('b-' + bTab).focus(); }
  else if (d.planOf) { e.preventDefault(); opened.add('plan-' + d.planOf); draw(); const c = $('p-' + d.planOf); c.scrollIntoView({ block: 'start' }); c.querySelector('.plan summary').focus({ preventScroll: true }); }
  else if (d.scores) { e.preventDefault(); toStep(3); go('profile'); $('t-ielts').focus(); $('t-ielts').scrollIntoView({ block: 'center' }); }
  else if (d.go) { const c = d.go; limit = PER; spot.matches = 0; kind = 'fund'; if (find) go('matches'); $('region').value = ''; if (c === 'clear') { $('q').value = ''; tab = 'open'; } if (c === 'all' || c === 'clear') { $('noielts').value = ''; tab = 'open'; } else $('q').value = ''; pick(c === 'all' || c === 'clear' ? [] : CONTINENTS[c]); if (page === 'home') { tab = 'open'; go('matches'); focusPage(); } }
  else if (d.place) { openPlace = openPlace === d.place ? '' : d.place; where2go(); }
  else if (d.kind) { kind = d.kind; limit = PER; draw(); $('kind-' + kind).focus({ preventScroll: true }); }
  else if (d.tab) { const own = t.id; tab = d.tab; limit = PER; draw(); (own ? $('tab-' + tab) : $('head')).focus(); }
  else if (d.mark) { go('bookmarks'); const c = $('p-' + d.mark); c.scrollIntoView({ block: 'start' }); c.tabIndex = -1; c.focus({ preventScroll: true }); }
  else if (d.save) { const id = d.save; saved = saved.includes(id) ? saved.filter(x => x !== id) : [...saved, id]; planned(); store(); push(); draw(); document.querySelector(`[data-save="${id}"]`)?.focus({ preventScroll: true }); }
  else if (d.step) { if (+d.step > step && stuck(step)) return; toStep(+d.step); $('steps').children[step].focus({ preventScroll: true }); }
  else if (d.to) $(d.to)?.scrollIntoView({ block: 'start' });
  else if (d.find) { opened.add(d.find); go('matches', false, d.find); focusPage(); }
  else if (!e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); go(t.hash.slice(1)); if (!(t.hash === '#profile' && !t.closest('nav') && !demo && toGap())) focusPage(); }
});
// Ticking a step: papers belong to the student, so they change in My details too
$('bookmarks').addEventListener('change', e => { const { result, when } = e.target.dataset, v = e.target.value;
  if (result || when) { if (when && !(v >= '2020-01-01' && v <= TODAY())) return; plans[result || when][result ? 'result' : 'applied'] = v; const id = e.target.id; store(); push(); draw(); return $(id)?.focus({ preventScroll: true }); }
  const { stepKey: k, of } = e.target.dataset, on = e.target.checked; if (!k) return;
  const list = e.target.closest('ul'), at = [...list.querySelectorAll('[data-step-key]')].indexOf(e.target), id = e.target.id;
  if (of && k === 'send') return on ? iApplied(of) : setApplied(of, false);
  if (of && half(of) && !on) { plans[of].done = plans[of].done.filter(x => x !== 'send' && x !== k); }
  else if (of) { const o = plans[of] ||= { from: TODAY(), done: [] }; o.done = on ? [...new Set([...o.done, k])] : o.done.filter(x => x !== k); }
  else if (k === 'referees') { const n = +e.target.dataset.need, have = +$('refs').value; $('refs').value = on ? Math.max(n, have) : Math.min(n - 1, have); }
  else $(k === 'gre' ? 't-gre' : 'd-' + k).checked = on;
  store(); push(); draw();
  const left = $('todoL').querySelectorAll('[data-step-key]'); ($(id) || left[Math.min(at, left.length - 1)] || $('todoH')).focus({ preventScroll: true }); });
$('mode').onclick = () => theme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); theme();
$('todoAll').onclick = () => { allSteps = !allSteps; draw(); };
// Bookmarks and single programmes can be for another level or course than the student's own
const fit = (x, p) => !known || x.s.levels.includes(p.level) && (!x.s.fields || x.s.fields.includes(p.field)) ? x : { ...x, status: 'no', checks: [{ state: 'no', text: 'It is not for the level or course area in your details.' }, ...x.checks] };
addEventListener('popstate', () => { if (location.hash.startsWith('#login-')) return;
  const to = location.hash.slice(1) || 'home', one = history.state?.one || '', known = PROGRAMMES.some(s => s.id === one) ? one : '';
  if (to === page && known === find) return history.state?.win ? undefined : shut();
  go(to, true, known); focusPage(); });

// Account: only where the site has its server. Bookmarks still work on this device without it.
const DIRTY = KEY + '-unsent', flag = v => { try { v ? localStorage.setItem(DIRTY, '1') : localStorage.removeItem(DIRTY); } catch {} }, unsent = () => { try { return !!localStorage.getItem(DIRTY); } catch { return false; } };
const note = t => { $('accMsg').textContent = t; $('accMsg').scrollIntoView({ block: 'nearest' }); };
async function api(method, path, body) {
  const r = await fetch('/api/' + path, { method, keepalive: true, headers: method === 'GET' ? {} : { 'Content-Type': 'application/json' }, body: method === 'GET' ? undefined : JSON.stringify(body || {}) });
  const d = await r.json().catch(() => null);
  if (!r.ok || !d) throw Object.assign(new Error(d?.error || 'Something went wrong. Please try again.'), { status: r.status });
  return d;
}
const lost = e => { if (e.status === 401) { user = null; note('Please sign in again to keep your changes saved.'); draw(); } };
let queue = Promise.resolve();
// What goes to the account. Never the demo. While we wait for “Are these details yours?”, the account keeps the details it has
const mine = () => { const { saved, ...details } = demo ? real : state(); if (!demo && doubt()) { const had = user.details || { ...JSON.parse(blank) }; return { saved, details: { v: had.v, touched: had.touched, courses: had.courses, picked: details.picked, plans: details.plans } }; } return { saved, details }; };
let edits = 0;
const save = () => { clearTimeout(timer); timer = null; return queue = queue.then(() => { const n = edits; return api('PUT', 'account', mine()).then(d => { if (user?.email === d.user.email) user.details = d.user.details; if (edits === n) flag(false); }); }).catch(lost); };
const push = () => { if (demo) return; edits++; if (user || owner()) flag(true); if (!user) return; clearTimeout(timer); timer = setTimeout(save, 600); };
addEventListener('pagehide', () => { if (timer) save(); });
const show = d => { load(JSON.parse(JSON.stringify(d))); listCourses(); };
const same = (a, b) => { const f = d => JSON.stringify([Object.entries(d.v).sort(), [...d.picked].sort(), d.courses.map(c => [c.code, c.title, c.units, c.subject])]); return f(a) === f(b); };
// The demo: the example's details stay in this page only. Leaving it brings back what the student has on this device
const DEMO = KEY + '-demo', demoFlag = on => { try { on ? sessionStorage.setItem(DEMO, '1') : sessionStorage.removeItem(DEMO); } catch {} };
const fresh = () => { opened = new Set(); wiReset(); limit = PER; slide = 0; tab = 'open'; bTab = 'todo'; toast(''); };
function demoOn() {
  if (demo) return; if (timer) save();
  real = state(); demo = true; demoFlag(true); typedL = { why: {} }; $('lDid').value = $('lGoal').value = '';
  show({ v: { ...EXAMPLE }, touched: true, saved: [], picked: [], courses: [], plans: {} }); toStep(0); fresh(); draw();
}
function demoOff() {
  if (!demo) return; const back = read('') || real; demo = false; real = null; demoFlag(false); recallTyped();
  show(back); toStep(0); fresh(); draw(); if (user) refresh();
}
// The account's copy is used, unless this device has changes that were not sent yet
function welcome(u) {
  if (demo) { demoOff(); welcome(u); return demoOn(); }
  const who = owner(), { saved: _, ...here } = state(), there = u.details; user = u; write('-owner', u.email);
  if (who && who !== u.email) { forgetTyped(); flag(false); write('-other'); show({ ...JSON.parse(blank), ...there, saved: u.saved }); }
  else if (who && unsent()) { saved = [...new Set([...u.saved, ...saved])]; plans = { ...there?.plans, ...plans }; push(); }
  else if (there) { const first = !who; if (first && here.touched && filled(here) && filled(there) && !same(here, there)) write('-other', here);
    const keep = here.touched && !there.touched && (first ? !filled(there) : isExample(here)); show({ ...(keep ? here : there), saved: u.saved, plans: { ...(first && here.plans), ...there.plans } }); if (first) push(); }
  else { saved = who ? u.saved : [...new Set([...u.saved, ...saved])]; push(); }
  planned(); store(); if (!u.hasPassword) $('pwBox').open = true;
}
// Changes made on another device show up when the student comes back to this tab
async function refresh() { if (document.hidden || !user || demo) return; if (unsent()) return save(); const n = edits;
  try { const d = await api('GET', 'account'); if (n !== edits || demo || !user) return; if (d.user) welcome(d.user); else user = null; draw(); } catch {} }
document.addEventListener('visibilitychange', refresh);
// “Are these details yours?” Nothing is cleared before the student answers
$('doubtY').onclick = () => { sure = touched = true; store(); push(); draw(); toast('<span>Thank you. Your details stay as they are.</span>'); focusPage(); };
$('doubtN').onclick = () => { show({ ...state(), v: {}, touched: false, courses: [] }); store(); push(); draw(); toast('<span>Cleared. Your bookmarks are still here.</span><div><a class="btn light" href="#profile">Add my details</a></div>'); focusPage(); };
$('useOther').onclick = () => { const o = read('-other'); if (o) { show({ ...over(o, doubt() ? { v: {} } : state()), touched: true, saved, plans }); store(); push(); } write('-other'); note('Your account now has the details from this device.'); draw(); };
$('dropOther').onclick = () => { write('-other'); note('Kept the details from your account.'); draw(); };
async function connect() {
  if (window.claude || !location.protocol.startsWith('http')) return;
  const link = /^#login-([\w-]{43})$/.exec(location.hash);
  if (link) { demoOff(); history.replaceState(null, '', location.pathname + '#account'); go('account', true); }
  try {
    if (link) try { const d = await api('POST', 'verify', { token: link[1], saved: owner() ? [] : saved }); welcome(d.user); note(d.user.hasPassword ? 'You are signed in.' : 'You are signed in. Now choose a password, so you will not need an email next time.'); } catch (e) { note(e.message); }
    if (!user) { const d = await api('GET', 'account'); if (d.user) welcome(d.user); }
    online = true;
  } catch { online = false; }
  draw();
}
// The emailed link can open in a tab that is already on this page
addEventListener('hashchange', () => { if (location.hash.startsWith('#login-')) connect(); });
const typed = () => $('email').value.trim().toLowerCase(), hand = () => owner() && owner() !== typed() ? [] : saved;
const OFF = 'Sign-in is not switched on here yet.';
$('joinForm').addEventListener('submit', async e => { e.preventDefault(); if (!online) return note(OFF); demoOff();
  if (!$('pw').value) { note('Enter your password. If you do not have one yet, choose “Email me a link”.'); return $('pw').focus(); }
  $('joinGo').disabled = true; note('Signing in…');
  try { const d = await api('POST', 'signin', { email: typed(), password: $('pw').value, saved: hand() }); $('pw').value = ''; welcome(d.user); note('You are signed in.'); draw(); $('member').querySelector('h1').focus(); } catch (x) { note(x.message); }
  $('joinGo').disabled = false; });
$('linkGo').onclick = async () => { if (!online) return note(OFF); if (!$('email').reportValidity()) return; demoOff(); $('linkGo').disabled = true; note('Sending…');
  try { await api('POST', 'login', { email: typed(), saved: hand() }); note('Check your email and open the link. If it is not there, look in spam.'); } catch (x) { note(x.message); }
  $('linkGo').disabled = false; };
$('account').addEventListener('change', e => { for (const id of e.target.dataset.see?.split(' ') || []) $(id).type = e.target.checked ? 'text' : 'password'; });
$('pwForm').addEventListener('submit', async e => { e.preventDefault(); $('pwGo').disabled = true;
  try { user = (await api('POST', 'password', { password: $('pwNew').value, current: $('pwOld').value })).user; $('pwForm').reset(); for (const id of ['pwOld', 'pwNew']) $(id).type = 'password'; $('pwBox').open = false; note('Your password is saved. You can now sign in anywhere with your email and password. Other devices were signed out.'); } catch (x) { note(x.message); lost(x); }
  $('pwGo').disabled = false; draw(); });
$('mailOn').onchange = async () => { try { user = (await api('PUT', 'account', { remind: $('mailOn').checked })).user; note(user.remind ? 'Email reminders are on.' : 'Email reminders are off.'); } catch (x) { note(x.message); lost(x); } draw(); };
$('signOut').onclick = async () => { demoOff(); try { if (unsent()) { await save(); if (unsent()) throw new Error('Your last changes are not saved yet, so you are still signed in. Check your internet and try again.'); } await api('POST', 'account'); user = null; flag(false); write('-owner'); write('-other'); show(JSON.parse(blank)); store(); forgetTyped(); forgetLook(); note('You are signed out. Your details are safe in your account.'); } catch (x) { note(x.message); } draw(); };
let wipeSure = false;
$('wipe').onclick = async () => { demoOff(); if (!wipeSure) { wipeSure = true; $('wipe').textContent = 'Yes, delete it'; return note('This deletes your email, bookmarks, details and plans from our server. Tap again to confirm.'); }
  try { clearTimeout(timer); timer = null; await api('DELETE', 'account'); user = null; flag(false); write('-owner'); write('-other'); note('Your account is deleted. What is on this device stays here.'); } catch (x) { note(x.message); }
  wipeSure = false; $('wipe').textContent = 'Delete my account'; draw(); };

// Reminders: a calendar file, so the phone's own calendar rings even when this site is closed
let downloads = null; window.claude?.use?.('downloads').then(d => downloads = d, () => {});
const NODEMO = 'Exit the demo first. Nothing from the demo is saved or downloaded.';
const giveFile = async (data, filename, type) => { if (downloads) return downloads.save({ filename, data }); if (window.claude) throw new Error('blocked');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); };
$('xlsx').onclick = async () => { const say = t => $('xlsxMsg').textContent = t, p = profile(), today = TODAY();
  if (demo) return say(NODEMO);
  if (!known) { $('xlsxMsg').innerHTML = 'Add your details first, so the tracker shows what you meet and what is missing. <a href="#profile">Add my details</a>'; return; }
  const all = bookmarks(PROGRAMMES, saved, p).map(x => fit(x, p)), rows = [...all.filter(x => !applied(x.s.id)), ...all.filter(x => applied(x.s.id))].map(x => { const { s, checks, status, days } = x, o = plans[s.id], done = applied(s.id), of = k => checks.filter(c => k.includes(c.state)).map(c => c.text), next = !done && makePlan(x, p, o, today)?.steps.find(t => !t.done && !t.after);
    return { name: s.name, uni: s.uni, country: s.country, money: s.money, deadline: s.deadline, parts: x.parts, url: s.url, look: done ? 'done' : days < 0 && days !== null ? 'no' : status, stand: done ? 'Applied' : days < 0 && days !== null ? 'Closed' : s.later && status !== 'no' ? 'Opens later' : NAMES[status], met: of(['ok']), missing: of(['fix', 'no']), confirm: [...of(['ask']), ...of(['later']).map(t => `${LATER}: ${t}`)], next: next?.title, by: next?.by, applied: done && o.applied, result: done && (o.result || 'waiting') }; });
  try { await giveFile(tracker(rows, today), `scholarship-tracker-${today}.xlsx`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); say('Your tracker is downloaded. It is a copy from today, so download it again after you change things here.'); }
  catch { say('The file was not saved. Please try again.'); } };
$('ics').onclick = async () => { if (demo) return $('icsMsg').textContent = NODEMO;
  const data = calendar(bookmarks(PROGRAMMES, saved.filter(id => !applied(id)), profile())), filename = 'scholarship-deadlines.ics', say = t => $('icsMsg').textContent = t;
  try {
    if (downloads) await downloads.save({ filename, data });
    else if (window.claude) return say('The file could not be saved here. Use the Google Calendar links below.');
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'text/calendar' })); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); }
    say('Open the file and add the events to your calendar. Do this again when you add bookmarks.');
  } catch { say('The file was not saved. Try again, or use the Google Calendar links below.'); }
};

$('rForm').addEventListener('submit', async e => { e.preventDefault(); $('rGo').disabled = true; $('rMsg').textContent = 'Sending…';
  try { await api('POST', 'report', { id: $('report').dataset.id, text: $('rText').value }); $('rForm').hidden = true; $('rText').value = ''; $('rMsg').textContent = 'Thank you. We will check it on the official page.'; } catch (x) { $('rMsg').textContent = x.message; }
  $('rGo').disabled = false; });

// Compare two or three bookmarks side by side, with the student's own costs
const COSTS = { fee: 'Application fee', test: 'Language tests', visa: 'Visa', travel: 'Travel', living: 'Living costs a month that are not covered', months: 'Months' };
let picks = [];
const total = c => ['fee', 'test', 'visa', 'travel'].reduce((n, k) => n + (c[k] || 0), 0) + (c.living || 0) * (c.months || 0);
const sumText = c => !Object.keys(c).length ? 'Add your costs' : c.living && !c.months ? `${total(c).toLocaleString('en')} plus living costs: add the months` : total(c).toLocaleString('en');
function drawCompare() {
  const p = profile(), all = bookmarks(PROGRAMMES, saved.filter(id => !applied(id)), p).map(x => fit(x, p)); picks = picks.filter(id => !id || all.some(x => x.s.id === id));
  $('cPick').innerHTML = [0, 1, 2].map(i => `<label class="f">${['First', 'Second', 'Third (optional)'][i]}<select data-pick="${i}">${i === 2 ? '<option value="">None</option>' : ''}${all.filter(x => x.s.id === picks[i] || !picks.includes(x.s.id)).map(x => `<option value="${x.s.id}" ${x.s.id === picks[i] ? 'selected' : ''}>${esc(x.s.name)}, ${esc(x.s.uni)}</option>`).join('')}</select></label>`).join('');
  const l = picks.filter(Boolean).map(id => all.find(x => x.s.id === id)), ul = (a, none) => a.length ? `<ul>${a.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : `<span class="soft">${none}</span>`, of = (x, ...k) => x.checks.filter(c => k.includes(c.state)).map(c => c.text);
  const row = (t, f) => `<tr><th scope="row">${t}</th>${l.map(x => `<td>${f(x)}</td>`).join('')}</tr>`, costs = x => plans[x.s.id]?.costs || {};
  $('cOut').innerHTML = `<table><thead><tr><td></td>${l.map(x => `<th scope="col">${esc(x.s.name)}<small>${esc(where(x.s))}</small></th>`).join('')}</tr></thead><tbody>${known ? row('Where you stand', x => `<span class="tag ${x.status}">${NAMES[x.status]}</span>`) : ''}${row('What you get', x => esc(x.s.money))}${row('Dates', x => x.parts.length ? x.parts.map(t => `<div>${t.name ? `<b>${esc(t.name)}</b><br>` : ''}${day(t.closes)}${t.done ? ', done' : t.days < 0 ? ', closed' : t.days ? `, <span class="${urge(t.days)}">${t.days} ${left(t.days)}</span>` : ', closes today'}</div>`).join('') : esc(x.s.later || 'Open now, no closing date'))}${known ? row('Still missing', x => ul(of(x, 'fix', 'no'), 'Nothing we know of')) + row('To confirm', x => ul(of(x, 'ask'), 'Nothing')) : row('Rules', x => ul(rulesOf(x.s), 'Nothing'))}${known && l.some(x => x.scoreLater) ? row('Needed later', x => ul(of(x, 'later'), 'Nothing')) : ''}${row('English', x => esc(known ? x.english : englishShort(x.s)))}</tbody>
<tbody class="costs"><tr><th colspan="${l.length + 1}" scope="rowgroup">What you would pay yourself</th></tr>${Object.entries(COSTS).map(([k, t]) => row(t, x => `<input type="number" min="0" max="100000000" step="any" inputmode="decimal" data-cost="${k}" data-of="${x.s.id}" value="${costs(x)[k] ?? ''}" aria-label="${t}, ${esc(x.s.name)}">`)).join('')}${row('Your total', x => `<b data-sum="${x.s.id}">${sumText(costs(x))}</b>`)}</tbody></table>`;
}
$('cmpB').onclick = () => { const ids = bookmarks(PROGRAMMES, saved.filter(id => !applied(id)), profile()).map(x => x.s.id), keep = picks.filter(id => ids.includes(id)); picks = [...new Set([...keep, ...ids])].slice(0, Math.max(2, Math.min(3, keep.length || 3))); drawCompare(); openWindow('cmp'); };
$('cPick').addEventListener('change', e => { const i = e.target.dataset.pick; picks[i] = e.target.value; drawCompare(); $('cPick').querySelector(`[data-pick="${i}"]`).focus(); });
$('cOut').addEventListener('input', e => { const { cost, of } = e.target.dataset, v = e.target.value, n = +v; if (!cost) return; const bad = e.target.validity.badInput || n < 0 || n > 1e8; bad ? e.target.setAttribute('aria-invalid', 'true') : e.target.removeAttribute('aria-invalid');
  const o = plans[of] ||= { from: TODAY(), done: [] }, c = { ...o.costs }; if (v === '' || bad) delete c[cost]; else c[cost] = n; o.costs = c; $('cOut').querySelector(`[data-sum="${of}"]`).textContent = bad ? 'Use a number of 0 or more' : sumText(c); store(); push(); });

// Motivation letter. The outline is made here on the device. The AI part only shows when the server has it switched on.
let letterOf = null, letterNow = [], aiOn = null, fuller = false;
const notes = () => ({ why: $('lWhy').value.trim(), did: $('lDid').value.trim(), goal: $('lGoal').value.trim() });
const about = () => { const p = profile(), best = [...courses].filter(c => c.title && c.subject !== 'other').sort((a, b) => (b.units || 0) - (a.units || 0)).slice(0, 5).map(c => c.title); return { level: p.level, field: FIELDS[p.field] || '', place: $('studied').value, grade: Number.isFinite(p.grade) ? `${p.grade} out of ${p.best}` : '', years: p.years || 0, courses: best, notes: notes() }; };
function showLetter(l) { letterNow = l; const t = asText(letterOf, l), n = t.split(GAP).length - 1, mark = x => esc(x).replaceAll(esc(GAP), `<mark>${esc(GAP)}</mark>`);
  $('lOut').innerHTML = l.map(x => `<section><h3>${esc(x.title)}</h3><ul>${x.points.map(p => `<li>${mark(p)}</li>`).join('')}</ul></section>`).join('');
  $('lGaps').textContent = (n ? `${n} ${n === 1 ? 'place needs' : 'places need'} your own example. ` : '') + 'Check the official page for the length and questions they want. This outline is not saved, so copy or download it.'; }
const drawLetter = () => { fuller = false; showLetter(outline(letterOf, about())); };
// What the student typed stays in this browser tab, with its own “why” for each scholarship. Signing out clears it.
const TYPED = KEY + '-letter'; let typedL; const recallTyped = () => { typedL = { why: {} }; try { typedL = { why: {}, ...JSON.parse(sessionStorage.getItem(TYPED)) }; } catch {} $('lDid').value = typedL.did || ''; $('lGoal').value = typedL.goal || ''; }; recallTyped();
const keepTyped = () => { typedL = { did: $('lDid').value, goal: $('lGoal').value, why: { ...typedL.why, [letterOf.id]: $('lWhy').value } }; if (!demo) try { sessionStorage.setItem(TYPED, JSON.stringify(typedL)); } catch {} };
const forgetTyped = () => { typedL = { why: {} }; for (const k of ['lWhy', 'lDid', 'lGoal', 'rText']) $(k).value = ''; try { sessionStorage.removeItem(TYPED); } catch {} };
// Signing out also clears the name, the search and what was open
const forgetLook = () => { $('joinForm').reset(); $('who').textContent = ''; $('pwUser').value = ''; $('pwForm').reset(); for (const k of ['q', 'region', 'noielts']) $(k).value = ''; $('sort').value = 'match'; kind = 'fund'; fresh(); toStep(0); try { sessionStorage.removeItem(LOOKING); } catch {} };
async function openLetter(id) { $('lWhy').value = typedL.why[id] || ''; letterOf = PROGRAMMES.find(s => s.id === id); $('lFor').textContent = `${letterOf.name}, ${letterOf.uni}` + (demo ? '. This uses the example student’s details.' : known ? '' : '. Add your details first, and we fill in more for you.'); $('lMsg').textContent = ''; $('lYes').checked = false; $('lGo').disabled = true; drawLetter(); $('lAi').hidden = !(aiOn && user); openWindow('letter');
  if (online && user && aiOn === null) try { aiOn = (await api('GET', 'letter')).on; $('lAi').hidden = !(aiOn && user); } catch {} }
for (const id of ['lWhy', 'lDid', 'lGoal']) $(id).addEventListener('input', () => { keepTyped(); if (fuller) $('lMsg').textContent = 'This is the simple outline again, with your new words.'; drawLetter(); });
$('lX').onclick = () => $('letter').close();
$('letter').addEventListener('close', () => $(page).querySelector(`[data-letter="${letterOf.id}"]`)?.focus({ preventScroll: true }));
$('lCopy').onclick = async () => { try { await navigator.clipboard.writeText(asText(letterOf, letterNow)); $('lMsg').textContent = 'Copied. Paste it into your document and fill in the gaps.'; } catch { $('lMsg').textContent = 'Copying did not work here. Use Download instead.'; } };
$('lSave').onclick = async () => { if (demo) return $('lMsg').textContent = NODEMO; try { await giveFile(asText(letterOf, letterNow), `letter-outline-${letterOf.id}.txt`, 'text/plain'); $('lMsg').textContent = 'Downloaded.'; } catch { $('lMsg').textContent = 'The file was not saved. Use Copy instead.'; } };
$('lYes').onchange = () => $('lGo').disabled = !$('lYes').checked;
$('lGo').onclick = async () => { if (demo) return $('lMsg').textContent = NODEMO; const s = letterOf; $('lGo').disabled = true; $('lMsg').textContent = 'Writing. This can take up to a minute…';
  try { const d = await api('POST', 'letter', { id: s.id, agree: $('lYes').checked, details: about() }); if (letterOf === s) { showLetter(d.sections); fuller = true; $('lMsg').textContent = 'Here is the fuller outline. Check that every line is true before you use it.'; } } catch (e) { $('lMsg').textContent = e.message; }
  $('lGo').disabled = !$('lYes').checked; };

// Transcript: scan.js gets the text, transcript.js finds the courses, and the student checks the list
$('file').addEventListener('change', async e => {
  const files = [...e.target.files], say = t => $('scan').textContent = t; if (!files.length) return;
  $('file').disabled = true; say('Reading your transcript…');
  try {
    const text = await scan(files, say, t => readCourses(t).length > 4), got = readGrade(text), list = readCourses(text), out = [];
    if (list.length) { courses = list; const n = readTotal(text, list), u = list.reduce((s, c) => s + (c.units || 0), 0); $('units').value = n || u || ''; $('listBox').open = false; listCourses();
      out.push(`Found ${list.length} ${list.length === 1 ? 'course' : 'courses'} and ${u} credit units.`, 'Check the list below, because reading is not perfect.'); }
    if (got) { const o = got.best && [...$('scale').options].find(o => o.value && +o.value.split(',')[0] === got.best);
      if (o) { $('scale').value = o.value; [$('best').value, $('pass').value] = o.value.split(','); } if (o || (!got.best && got.grade <= num('best'))) { $('grade').value = got.grade; out.push(`We also filled in your grade: ${got.grade}.`); } }
    if (list.length || got) { $('d-transcript').checked = true; change(); }
    say(!text.trim() ? 'We could not see any text. Try a sharper photo in good light, or type your courses.' : list.length ? out.join(' ') : (got ? out.join(' ') + ' ' : '') + 'We could not find a list of courses. Try a sharper, straight photo of each page, or type your courses.');
  } catch (x) { say(x?.name === 'PasswordException' ? 'This PDF is locked with a password. Save a copy without one, or upload photos of the pages.' : x?.message === 'type' ? 'This kind of file cannot be read here. Save it as a PDF, JPG or PNG and try again.' : 'That file could not be read. Check your internet, try again, or type your courses.'); }
  $('file').disabled = false; e.target.value = '';
});
const start = d => { load(d); planned(); listCourses(); toStep(0); recall(); const one = PROGRAMMES.some(s => s.id === history.state?.one) ? history.state.one : '';
  let on = false; try { on = !!sessionStorage.getItem(DEMO); } catch {} if (on) demoOn();
  go(location.hash.startsWith('#login-') ? 'account' : location.hash.slice(1), true, location.hash === '#matches' ? one : ''); if (history.state?.win) history.back(); connect(); };
window.claude?.hot?.snapshot?.(() => demo ? real : state());
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start();
}
