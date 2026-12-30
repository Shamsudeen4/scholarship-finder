{
const $ = id => document.getElementById(id), KEY = 'scholarship-finder-v1';
const FIELDS = { computing:'Computing, data and AI', engineering:'Engineering', business:'Business and economics', health:'Medicine and health', environment:'Agriculture and environment', science:'Natural sciences', social:'Social science and policy', education:'Education', humanities:'Arts and humanities', law:'Law', other:'Something else' };
const NATS = [...new Set([...PROGRAMMES.flatMap(s => s.rules.nat || []), 'Afghanistan','Algeria','Argentina','Benin','Botswana','Cambodia','Cameroon','Chile','China','Congo (DRC)','Côte d’Ivoire','Ethiopia','Gambia','Iran','Kazakhstan','Lebanon','Malawi','Mongolia','Mozambique','Myanmar','Namibia','Nepal','Palestine','Philippines','Russia','Sierra Leone','Singapore','Somalia','Sri Lanka','Sudan','Syria','Togo','Tunisia','United Kingdom','Yemen','Zimbabwe'])].sort((a, b) => a.localeCompare(b)).concat('Another country');
const COUNTRIES = [...new Set(PROGRAMMES.map(s => s.country))];
const NAMES = { ready:'You can apply', ask:'Likely, confirm first', fix:'Something missing', no:'Not eligible' };
const ROUTES = { letter:'No IELTS needed: they accept an English proficiency letter', degree:'No IELTS needed: your degree counts', waec:'No IELTS needed: they accept WAEC or NECO English', exempt:'No IELTS needed: your country is on the exempt list', none:'No IELTS asked by the scholarship', test:'IELTS or TOEFL needed', unknown:'IELTS rule not confirmed' };
const KEYS = { ok:'Met', ask:'Confirm', fix:'Missing', no:'Not met' };
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const opts = o => Object.entries(o).map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
const PAGES = ['home', 'profile', 'matches', 'bookmarks', 'account'], STEPS = ['Studies', 'About you', 'Papers', 'Places'];
const FLAGS = { Germany:'de', Hungary:'hu', Sweden:'se', 'Türkiye':'tr', 'Europe (several countries)':'eu', 'United Kingdom':'gb', 'United States':'us', Canada:'ca', Italy:'it', 'Saudi Arabia':'sa', Qatar:'qa', 'United Arab Emirates':'ae', China:'cn', Singapore:'sg', 'South Korea':'kr', Japan:'jp', Australia:'au', 'New Zealand':'nz', Rwanda:'rw', 'South Africa':'za', Cameroon:'cm', Egypt:'eg', Mauritius:'mu', Ghana:'gh', Uganda:'ug', 'Africa (several countries)':'africa' };
// Europe and Africa have a union flag. The others have none, so they show the flags of the countries listed.
const REGIONS = { 'North America':0, 'Europe':'eu', 'Africa':'africa', 'Middle East':0, 'Asia':0, 'Oceania':0 };
const img = f => `<img class="flag" src="flags/${f}.svg" alt="" width="64" height="48">`, flagOf = s => img(FLAGS[s.country] || 'world');
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
$('field').innerHTML = opts(FIELDS);
$('nat').innerHTML = NATS.map(n => `<option>${n}</option>`).join('');
const tick = (id, text, on) => `<label><input type="checkbox" id="${id}" ${on ? 'checked' : ''}>${text}</label>`;
$('docs').innerHTML = Object.entries(DOCS).map(([k, t]) => tick('d-' + k, t, ['transcript','degree','passport','moi'].includes(k))).join('');
$('countries').innerHTML = COUNTRIES.map((c, i) => tick('c-' + i, c, true)).join('');
$('continents').innerHTML = Object.keys(REGIONS).map(c => `<button type="button" data-go="${c}">${c}</button>`).join('');
const icon = k => `<svg aria-hidden="true"><use href="#i-${k}"/></svg>`;
$('dest').innerHTML = Object.entries(REGIONS).map(([c, k]) => { const n = PROGRAMMES.filter(s => CONTINENTS[c].includes(s.country)).length;
  return `<button type="button" data-go="${c}"><span class="flags">${k ? img(k) : CONTINENTS[c].map(x => img(FLAGS[x])).join('')}</span><span><b>${c}</b>${n} ${n === 1 ? 'programme' : 'programmes'}</span></button>`; }).join('');
$('place').innerHTML = '<option value="all">Everywhere</option>' + Object.keys(REGIONS).map(c => `<option>${c}</option>`).join('') + '<option value="own">My own choice</option>';
$('nat').value = 'Bangladesh';
if (!window.claude) { $('scan').textContent = 'Optional. Choose a PDF and we fill in your grade for you to check. It is read on your device and never uploaded.'; $('file').accept = '.pdf,.txt'; }
$('about').textContent = `${PROGRAMMES.length} programmes, last checked ${CHECKED}. Rules and dates change, so confirm on the official page before you apply or pay any fee.`;

const inputs = [...$('form').querySelectorAll('input:not([type=file]),select')], sets = [...$('form').querySelectorAll('fieldset')];
let saved = [], tab = 'open', touched = false, page = 'home', step = 0, find = '';
const state = () => ({ v: Object.fromEntries(inputs.map(e => [e.id, e.type === 'checkbox' ? e.checked : e.value])), saved, touched });
// A country added since the last visit follows the student's choice for Rwanda, the first African one
const load = d => { if (!d?.v) return; COUNTRIES.forEach((c, i) => { if (!('c-' + i in d.v) && CONTINENTS.Africa.includes(c)) d.v['c-' + i] = d.v['c-' + COUNTRIES.indexOf('Rwanda')]; }); for (const e of inputs) if (e.id in d.v) e.type === 'checkbox' ? e.checked = d.v[e.id] : e.value = d.v[e.id]; saved = d.saved || []; touched = d.touched; };
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(state())); } catch {} };
try { load(JSON.parse(localStorage.getItem(KEY))); } catch {}

let online = false, user = null, timer;
const num = id => $(id).value === '' ? NaN : +$(id).value;
const profile = () => ({ nat: $('nat').value, age: num('age') || 0, level: $('level').value, field: $('field').value, grade: num('grade'), best: num('best'), pass: num('pass'),
  studied: $('studied').value, taught: !!$('taught').value, years: num('years') || 0, ielts: num('ielts') || 0, toefl: num('toefl') || 0, gre: !!$('gre').value,
  docs: Object.fromEntries(Object.keys(DOCS).map(k => [k, $('d-' + k).checked])), countries: COUNTRIES.filter((c, i) => $('c-' + i).checked) });

const item = c => `<li class="${c.state}"><b>${KEYS[c.state]}</b><span>${esc(c.text)}</span></li>`;
const left = d => d < 0 ? 'Closed' : d === 0 ? 'Closes today' : d === 1 ? 'day left' : 'days left';
const day = iso => `${+iso.slice(8)} ${MON[iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}`;
const where = s => s.region === 'Erasmus Mundus' ? s.uni + (s.uni === s.region ? ', several countries in Europe' : ', Erasmus Mundus') : s.uni + ', ' + (s.region === 'Nationwide' ? s.country : s.region + (s.uni === s.region ? '' : ', ' + s.country));
let opened = new Set();
// Amber under 7 days, red once closed
const urge = d => d === null ? '' : d < 0 ? 'gone' : d < 7 ? 'hot' : '';
// One block per rule: met, to confirm, missing, not met
const strip = checks => `<span class="strip" aria-hidden="true">${['ok', 'ask', 'fix', 'no'].flatMap(k => checks.filter(c => c.state === k).map(() => `<i class="${k === 'ok' ? 'ready' : k}"></i>`)).join('')}</span>`;
function card({ s, days, status, checks, route }) {
  const open = checks.filter(c => c.state !== 'ok').sort((a, b) => 'no fix ask'.indexOf(a.state) - 'no fix ask'.indexOf(b.state)), ok = checks.filter(c => c.state === 'ok');
  const wait = s.opens ? daysLeft(s.opens) : 0, on = saved.includes(s.id), n = k => open.filter(c => c.state === k).length;
  const sum = [n('no') && `${n('no')} not met`, n('fix') && `${n('fix')} missing`, n('ask') && `${n('ask')} to confirm`, `${ok.length} met`].filter(Boolean).join(', ');
  const canApply = ['ready', 'ask'].includes(status) && !s.later && wait <= 0 && !(days < 0);
  const why = open.find(c => c.state === (status === 'no' ? 'no' : 'fix'));
  return `<article id="p-${s.id}">${flagOf(s)}<div><p class="tag ${status}">${s.later && status === 'ready' ? 'You fit the rules' : NAMES[status]}</p><h3>${esc(s.name)}</h3><p>${esc(where(s))}</p><p class="money">${esc(s.money)}</p><p class="soft">${ROUTES[route]}</p>${why ? `<p class="why ${why.state}">${esc(why.text)}</p>` : ''}${strip(checks)}</div>
<div class="when">${days === null ? `<b class="${s.later ? '' : 'live'}">${s.later ? 'Opens later' : 'Open now'}</b>` : `${days > 0 ? `<p class="num ${urge(days)}">${days}</p>` : ''}<span class="${urge(days)}">${left(days)}</span><span>${day(s.deadline)}</span>`}</div>
<div class="act"><button type="button" data-save="${s.id}" aria-pressed="${on}" aria-label="${on ? 'Remove bookmark' : 'Bookmark'}: ${esc(s.name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-bookmarks"/></svg>${on ? 'Bookmarked' : 'Bookmark'}</button><a class="${canApply ? 'btn' : ''}" href="${esc(s.url)}" target="_blank" rel="noopener">${canApply ? 'Apply on official site' : 'Official page'}</a>${page === 'bookmarks' && days !== null && days >= 0 ? `<a href="${esc(googleLink({ s, days }))}" target="_blank" rel="noopener">Add next reminder to Google Calendar</a>` : ''}</div>
<details data-id="${s.id}" ${opened.has(s.id) ? 'open' : ''}><summary>Rules: ${sum}</summary><ul>${[...open, ...ok].map(item).join('')}</ul><p class="soft small">${esc([wait > 0 ? `Opens ${day(s.opens)}.` : '', s.later, s.dateNote, ...(s.notes || []), s.official ? 'Source: official website.' : 'Source: scholarship listings, so check the official website.'].filter(Boolean).join(' '))}</p></details></article>`;
}

function draw() {
  const p = profile(), g = germanGrade(p.grade, p.best, p.pass);
  $('sample').hidden = $('example').hidden = touched;
  $('conv').textContent = g === null ? 'Enter a grade between the lowest pass and the best possible.' : '';
  $('conv').hidden = g !== null;
  $('d-waec').parentNode.hidden = !WA.includes(p.nat);

  // Matches
  const same = f => COUNTRIES.every(c => f(c) === p.countries.includes(c));
  $('place').value = same(() => true) ? 'all' : Object.keys(REGIONS).find(c => same(inside(c))) || 'own';
  $('place').lastElementChild.hidden = $('place').value !== 'own';
  let all = search(PROGRAMMES, p);
  const count = (l, k) => l.filter(x => !x.later && x.status === k).length, live = count(all, 'ready') + count(all, 'ask');
  $('view').innerHTML = p.countries.map(c => img(FLAGS[c] || 'world')).join('');
  $('liveN').textContent = live; $('liveT').textContent = `${live === 1 ? 'scholarship or course you' : 'scholarships and courses you'} can apply to, or likely can`;
  home(all, live, p);
  const regions = [...new Set(all.map(x => x.s.region))].filter(r => r !== 'Nationwide').sort(), r0 = $('region').value;
  $('region').innerHTML = '<option value="">All states and regions</option>' + regions.map(r => `<option>${r}</option>`).join('');
  $('region').value = regions.includes(r0) ? r0 : '';
  const q = $('q').value.trim().toLowerCase();
  all = all.filter(x => (!$('region').value || x.s.region === $('region').value) && (!$('fund').value || x.s.funded) && (!$('noielts').value || x.noIelts) && (x.s.name + x.s.uni + x.s.country + x.s.region).toLowerCase().includes(q));
  const later = all.filter(x => x.later); all = all.filter(x => !x.later);
  const n = k => count(all, k), good = n('ready') + n('ask');
  $('head').textContent = good ? `${n('ready')} ready, ${n('ask')} likely` : 'No matches yet';
  if (q && !good && all.length + later.length) $('head').textContent = 'Search results';
  $('sub').textContent = q && !good && all.length + later.length ? 'Found, but not one you can apply to yet. See why below.' : good ? `You meet every rule we found for ${n('ready')}. ${n('ask')} more ${n('ask') === 1 ? 'looks' : 'look'} possible, with details to confirm.` : 'Try more places or clear a filter.';
  const T = { open: ['Can apply or likely', good], fix: [NAMES.fix, n('fix')], later: ['Opens later', later.length], no: [NAMES.no, n('no')] };
  // A search opens the tab that holds its results
  if (q && !find && !T[tab][1]) tab = Object.keys(T).find(k => T[k][1]) || tab;
  $('tabs').innerHTML = Object.entries(T).map(([k, [t, c]]) => `<button type="button" id="tab-${k}" data-tab="${k}" aria-pressed="${k === tab}">${t} <span>${c}</span></button>`).join('');
  const show = tab === 'later' ? later : all.filter(x => tab === 'open' ? ['ready', 'ask'].includes(x.status) : x.status === tab);
  $('list').innerHTML = page !== 'matches' ? '' : show.map(card).join('') || `<div class="empty"><p>${q ? `Nothing found for “${esc($('q').value.trim())}” with your level, course and places.` : !p.countries.length ? 'You have not picked any country yet.' : p.level !== 'master' ? 'Nothing here. Look under “Opens later”. This first version mostly covers master’s programmes.' : 'Nothing here. Try more places, or look under “Something missing”.'}</p>${q && $('place').value === 'all' ? '<button type="button" class="btn" data-go="clear">Clear the search</button>' : '<button type="button" class="btn" data-go="all">Search everywhere</button>'}</div>`;
  $('foot').textContent = `${PROGRAMMES.length} programmes in the database, last checked ${CHECKED}.`;

  // One programme opened from the home page
  $('one').hidden = !find; $('filters').hidden = !!find; if (find) $('example').hidden = true;
  if (find) { const x = fit(bookmarks(PROGRAMMES, [find], p)[0], p); $('head').textContent = 'Closing soon'; $('sub').textContent = touched ? 'Checked against your details.' : 'Checked against an example student. Enter your details to see where you stand.'; $('list').innerHTML = card(x); }

  // Bookmarks
  const marks = bookmarks(PROGRAMMES, saved, p).map(x => fit(x, p)), dated = marks.filter(x => x.days !== null && x.days >= 0), soon = dated.filter(x => x.days < 7);
  $('navCount').hidden = !marks.length; $('navCount').textContent = marks.length;
  $('bHead').textContent = marks.length ? `${marks.length} ${marks.length === 1 ? 'bookmark' : 'bookmarks'}` : 'My bookmarks';
  $('bSub').textContent = dated.length ? `Next deadline: ${dated[0].s.name}, ${dated[0].days === 0 ? 'today' : dated[0].days === 1 ? 'tomorrow' : `in ${dated[0].days} days`}.` : 'Keep the scholarships you like here, nearest deadline first.';
  $('soon').hidden = !soon.length;
  $('soon').innerHTML = `<strong>Apply now. ${soon.length} of your bookmarks ${soon.length === 1 ? 'closes' : 'close'} in less than 7 days.</strong><ul>${soon.map(x => `<li><a href="${esc(x.s.url)}" target="_blank" rel="noopener">${esc(x.s.name)}</a>, ${esc(x.s.uni)}: ${x.days ? x.days + ' ' + left(x.days) : 'closes today'}</li>`).join('')}</ul>`;
  $('remind').hidden = !dated.length;
  $('remindText').textContent = `Get reminded 1 week before, 3 days before and on the last day for ${dated.length === 1 ? 'your bookmark' : `all ${dated.length} bookmarks`} with a date.`;
  $('mailMe').textContent = !user ? 'Email me reminders' : user.remind ? 'Email reminders are on' : 'Turn on email reminders';
  $('marks').innerHTML = page !== 'bookmarks' ? '' : marks.map(card).join('') || '<div class="empty"><p>No bookmarks yet. Tap “Bookmark” on any scholarship and it shows here with the days left.</p><a class="btn" href="#matches">Find scholarships</a></div>';
  timeline(dated);

  // Account
  $('join').hidden = !!user; $('member').hidden = !user; $('offline').hidden = online;
  $('navAcc').textContent = user ? 'Account' : 'Sign in';
  $('chipN').textContent = user ? user.email.split('@')[0] : touched ? 'My details' : 'Example student';
  $('face').innerHTML = user ? esc(user.email[0].toUpperCase()) : icon('account');
  $('nudgeT').textContent = user ? user.remind ? 'On. We email you before your bookmarks close.' : 'Off. Turn them on so you never miss a date.' : 'Sign in and we email you before your bookmarks close.';
  $('nudgeB').textContent = user ? 'Open my account' : 'Sign in';
  $('bell').classList.toggle('on', soon.length > 0); $('bell').setAttribute('aria-label', soon.length ? `${soon.length} of your bookmarks close in less than 7 days` : 'My bookmarks');
  if (user) { $('who').textContent = user.email; $('mailOn').checked = user.remind; }
}
function timeline(show) {
  const now = new Date(), end = Math.max(60, ...show.map(x => x.days)) + 8, used = {};
  let months = '';
  for (let i = 1; i < 13; i++) { const f = new Date(now.getFullYear(), now.getMonth() + i, 1), x = Math.round((f - now) / 864e5) + 1; if (x < end) months += `<span style="left:${x / end * 100}%">${MON[f.getMonth()]}</span>`; }
  $('timeBox').hidden = show.length < 2;
  $('time').innerHTML = months + show.map(x => { const b = Math.round(x.days / end * 30), k = used[b] = (used[b] ?? -1) + 1; return `<button type="button" class="${x.status}" data-to="p-${x.s.id}" style="left:${x.days / end * 100}%;bottom:${7 + k * 20}px" title="${esc(x.s.name)}" aria-label="${esc(x.s.name)}, ${x.days} ${left(x.days)}"></button>`; }).join('');
  $('time').style.height = 26 + 20 * Math.max(1, ...Object.values(used).map(v => v + 1)) + 'px';
}
const NEXT = PROGRAMMES.map(s => current(s)).filter(s => s.deadline && !s.later && daysLeft(s.deadline) >= 0).sort((a, b) => a.deadline.localeCompare(b.deadline)).slice(0, 5);
let slide = 0;
function turn() {
  const s = NEXT[slide], d = s && daysLeft(s.deadline);
  $('slide').innerHTML = s ? `<div><h2>${esc(s.name)}</h2><p>${esc(where(s))}</p><button type="button" class="btn" data-find="${s.id}">View details</button></div><div class="days">${flagOf(s)}<p class="${urge(d)}"><b>${d || 'Today'}</b>${d ? left(d) : 'last day'}</p></div>` : '<div><h2>No dated deadlines right now</h2></div>';
}
$('more').onclick = () => { slide = (slide + 1) % NEXT.length; turn(); };
$('more').hidden = NEXT.length < 2; turn();
const due = x => x.days === null ? 'Open now' : x.days ? `${x.days} ${left(x.days)}` : 'Closes today';
function home(all, live, p) {
  const open = all.filter(x => !x.later && ['ready', 'ask'].includes(x.status)), top = [...open].sort((a, b) => (a.status === 'ask') - (b.status === 'ask') || !a.s.funded - !b.s.funded).slice(0, 3);
  $('heroB').textContent = touched ? 'Update my details' : 'Enter my details';
  $('mineH').textContent = touched ? `Your matches (${live})` : `Matches for an example student (${live})`;
  $('mine').innerHTML = top.map(x => `<button type="button" data-find="${x.s.id}"><span class="tag ${x.status}">${NAMES[x.status]}</span><h3>${esc(x.s.name)}</h3><b>${esc(x.s.money)}</b>${strip(x.checks)}<span class="uni">${flagOf(x.s)}<span>${esc(x.s.uni)}<em class="${urge(x.days)}">${due(x)}</em></span></span></button>`).join('') || '<p class="panel">No matches yet. Add more places in My details.</p>';
  const free = all.filter(x => x.noIelts && x.status !== 'no').sort((a, b) => a.later - b.later || (a.status === 'fix') - (b.status === 'fix')).slice(0, 5);
  $('freeT').textContent = free.length ? `${touched ? 'You' : 'This student'} can prove English another way here.` : 'None found for these details. Add an English proficiency letter if your school was taught in English.';
  $('free').innerHTML = free.map(x => `<li><button type="button" data-find="${x.s.id}">${flagOf(x.s)}<span><b>${esc(x.s.name)}</b><small>${esc(x.s.uni)}</small></span><i>${icon('go')}</i></button></li>`).join('');
  $('chipT').textContent = `${$('level').selectedOptions[0].text}, ${FIELDS[p.field]}`;
}

// Pages. The address keeps the page name, so the back button and shared links work.
function go(to, keep) {
  page = PAGES.includes(to) ? to : 'home';
  for (const id of PAGES) $(id).hidden = id !== page;
  document.querySelectorAll('nav a').forEach(a => a.hash === '#' + page ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (!keep) try { history.pushState(null, '', '#' + page); } catch {}
  find = ''; draw(); scrollTo(0, 0);
}
const focusPage = () => $(page).querySelector('div:not([hidden]) > h1, h1')?.focus({ preventScroll: true });
function toStep(n) {
  step = Math.max(0, Math.min(3, n));
  sets.forEach((f, i) => f.hidden = i !== step);
  $('steps').innerHTML = STEPS.map((t, i) => `<button type="button" data-step="${i}" class="${i < step ? 'done' : ''}" ${i === step ? 'aria-current="step"' : ''}>${t}</button>`).join('');
  $('back').hidden = !step; $('fwd').textContent = step === 3 ? 'See my matches' : 'Next';
}
const inside = c => x => CONTINENTS[c].includes(x) || x === 'Worldwide';
const pick = f => { COUNTRIES.forEach((c, i) => $('c-' + i).checked = f(c)); store(); draw(); };
const change = () => { touched = true; store(); draw(); };
$('form').addEventListener('input', e => { if (e.target.id === 'file') return;
  if (e.target.id === 'scale' && $('scale').value) [$('best').value, $('pass').value] = $('scale').value.split(',');
  if (['best', 'pass'].includes(e.target.id)) $('scale').value = '';
  change(); });
$('form').addEventListener('submit', e => { e.preventDefault(); if (step === 3) { go('matches'); focusPage(); } else { toStep(step + 1); scrollTo(0, 0); $('steps').children[step].focus({ preventScroll: true }); } });
$('back').onclick = () => { toStep(step - 1); $('steps').children[step].focus({ preventScroll: true }); };
$('all').onclick = () => pick(() => true); $('none').onclick = () => pick(() => false);
$('place').onchange = () => { const v = $('place').value; if (v !== 'own') pick(v === 'all' ? () => true : inside(v)); };
for (const id of ['region', 'fund', 'noielts']) $(id).addEventListener('input', draw);
$('q').addEventListener('input', () => { if (page !== 'matches') go('matches'); find = ''; draw(); });
document.addEventListener('toggle', e => { const id = e.target.dataset?.id; if (id) e.target.open ? opened.add(id) : opened.delete(id); }, true);
document.addEventListener('click', e => {
  const t = e.target.closest('a[href^="#"],[data-go],[data-tab],[data-save],[data-step],[data-to],[data-find]'); if (!t) return;
  const d = t.dataset;
  if (d.go) { const c = d.go; find = ''; $('region').value = ''; if (c === 'clear') { $('q').value = ''; tab = 'open'; } if (c === 'all' || c === 'clear') for (const id of ['fund', 'noielts']) $(id).value = ''; else $('q').value = ''; pick(c === 'all' || c === 'clear' ? () => true : inside(c)); if (page === 'home') { tab = 'open'; go('matches'); focusPage(); } }
  else if (d.tab) { tab = d.tab; draw(); $('tab-' + tab).focus(); }
  else if (d.save) { const id = d.save; saved = saved.includes(id) ? saved.filter(x => x !== id) : [...saved, id]; store(); push(); draw(); document.querySelector(`[data-save="${id}"]`)?.focus({ preventScroll: true }); }
  else if (d.step) { toStep(+d.step); $('steps').children[step].focus({ preventScroll: true }); }
  else if (d.to) $(d.to)?.scrollIntoView({ block: 'start' });
  else if (d.find) { opened.add(d.find); go('matches'); find = d.find; draw(); focusPage(); }
  else if (!e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); go(t.hash.slice(1)); focusPage(); }
});
// Bookmarks and single programmes can be for another level or course than the student's own
const fit = (x, p) => x.s.levels.includes(p.level) && (!x.s.fields || x.s.fields.includes(p.field)) ? x : { ...x, status: 'no', checks: [{ state: 'no', text: 'It is not for the level or course area in your details.' }, ...x.checks] };
addEventListener('popstate', () => { if (!location.hash.startsWith('#login-')) go(location.hash.slice(1), true); });

// Account: only where the site has its server. Bookmarks still work on this device without it.
const DIRTY = KEY + '-unsent', flag = v => { try { v ? localStorage.setItem(DIRTY, '1') : localStorage.removeItem(DIRTY); } catch {} }, unsent = () => { try { return !!localStorage.getItem(DIRTY); } catch { return false; } };
const note = t => $('accMsg').textContent = t;
async function api(method, path, body) {
  const r = await fetch('/api/' + path, { method, keepalive: true, headers: method === 'GET' ? {} : { 'Content-Type': 'application/json' }, body: method === 'GET' ? undefined : JSON.stringify(body || {}) });
  const d = await r.json().catch(() => null);
  if (!r.ok || !d) throw Object.assign(new Error(d?.error || 'Something went wrong. Please try again.'), { status: r.status });
  return d;
}
const lost = e => { if (e.status === 401) { user = null; note('Please sign in again to keep your bookmarks saved.'); draw(); } };
let queue = Promise.resolve();
const save = () => { clearTimeout(timer); timer = null; const sent = saved.join(); return queue = queue.then(() => api('PUT', 'account', { saved })).then(() => { if (saved.join() === sent) flag(false); }, lost); };
const push = () => { if (!user) return; flag(true); clearTimeout(timer); timer = setTimeout(save, 400); };
addEventListener('pagehide', () => { if (timer) save(); });
const welcome = u => { user = u; const mix = [...new Set([...u.saved, ...saved])]; if (unsent()) { saved = mix; push(); } else saved = u.saved; store(); };
async function connect() {
  if (window.claude || !location.protocol.startsWith('http')) return;
  const link = /^#login-([\w-]{43})$/.exec(location.hash);
  if (link) { history.replaceState(null, '', location.pathname + '#account'); go('account', true); }
  try {
    if (link) try { const d = await api('POST', 'verify', { token: link[1], saved }); flag(false); welcome(d.user); note(d.user.remind ? 'You are signed in and email reminders are on.' : 'You are signed in. Email reminders are off.'); } catch (e) { note(e.message); }
    if (!user) { const d = await api('GET', 'account'); if (d.user) welcome(d.user); }
    online = true;
  } catch { online = false; }
  draw();
}
// The emailed link can open in a tab that is already on this page
addEventListener('hashchange', () => { if (location.hash.startsWith('#login-')) connect(); });
$('joinForm').addEventListener('submit', async e => { e.preventDefault(); if (!online) return note('No email was sent, because email sign-in is not switched on here yet.'); $('joinGo').disabled = true; note('Sending…');
  try { await api('POST', 'login', { email: $('email').value, saved }); note('Check your email and open the link. If it is not there, look in spam.'); } catch (x) { note(x.message); }
  $('joinGo').disabled = false; });
$('mailOn').onchange = async () => { try { user = (await api('PUT', 'account', { remind: $('mailOn').checked })).user; note(user.remind ? 'Email reminders are on.' : 'Email reminders are off.'); } catch (x) { note(x.message); lost(x); } draw(); };
$('signOut').onclick = async () => { try { if (unsent()) await save(); await api('POST', 'account'); user = null; saved = []; flag(false); store(); note('Signed out. Your bookmarks are safe in your account.'); } catch (x) { note(x.message); } draw(); };
let sure = false;
$('wipe').onclick = async () => { if (!sure) { sure = true; $('wipe').textContent = 'Yes, delete it'; return note('This deletes your email and saved bookmarks from our server. Tap again to confirm.'); }
  try { clearTimeout(timer); timer = null; await api('DELETE', 'account'); user = null; flag(false); note('Your account is deleted. Bookmarks on this device stay here.'); } catch (x) { note(x.message); }
  sure = false; $('wipe').textContent = 'Delete my account'; draw(); };

// Reminders: a calendar file, so the phone's own calendar rings even when this site is closed
let downloads = null; window.claude?.use?.('downloads').then(d => downloads = d, () => {});
$('ics').onclick = async () => {
  const data = calendar(bookmarks(PROGRAMMES, saved, profile())), filename = 'scholarship-deadlines.ics', say = t => $('icsMsg').textContent = t;
  try {
    if (downloads) await downloads.save({ filename, data });
    else if (window.claude) return say('The file could not be saved here. Use the Google Calendar links below.');
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'text/calendar' })); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); }
    say('Open the file and add the events to your calendar. Do this again when you add bookmarks.');
  } catch { say('The file was not saved. Try again, or use the Google Calendar links below.'); }
};

// Transcript reading: PDF text is read in the browser. Photos and scans go to Claude, when the page runs on claude.ai.
const PDF = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
const pdfLib = () => window.pdfjsLib ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = PDF + 'pdf.min.js'; s.onload = () => { pdfjsLib.GlobalWorkerOptions.workerSrc = PDF + 'pdf.worker.min.js'; ok(); }; s.onerror = no; document.head.append(s); });
let ai = null; window.claude?.use?.('sample').then(s => ai = s, () => {});
async function readImage(images) {
  if (!ai || !(await ai.limits()).images) return null;
  const r = await ai.json('This is an academic transcript. Reply with only JSON: {"grade": final cumulative grade as a number or null, "best": best possible grade on its scale as a number or null}. Use null for anything not printed. Never guess.', { images });
  return Number.isFinite(r?.grade) ? { grade: r.grade, best: Number.isFinite(r.best) ? r.best : null } : null;
}
$('file').addEventListener('change', async e => {
  const f = e.target.files[0], say = t => $('scan').textContent = t; if (!f) return;
  say('Reading ' + f.name + '…');
  try {
    let got = null;
    if (f.type.startsWith('image/')) got = await readImage([f]);
    else if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) {
      await pdfLib(); const doc = await pdfjsLib.getDocument({ data: await f.arrayBuffer() }).promise; let text = '';
      for (let i = 1; i <= Math.min(doc.numPages, 12); i++) text += ' ' + (await (await doc.getPage(i)).getTextContent()).items.map(t => t.str).join(' ');
      got = readGrade(text);
      if (!got && ai) { const imgs = [];
        for (let i = Math.max(1, doc.numPages - 2); i <= doc.numPages; i++) { const pg = await doc.getPage(i), v = pg.getViewport({ scale: 1.6 }), c = document.createElement('canvas'); c.width = v.width; c.height = v.height;
          await pg.render({ canvasContext: c.getContext('2d'), viewport: v }).promise; imgs.push(await new Promise(r => c.toBlob(r, 'image/jpeg', .85))); }
        got = await readImage(imgs); }
    } else got = readGrade(await f.text());
    if (!got) say('We could not find a final grade in that file. Please type it below.');
    else { $('grade').value = got.grade; $('d-transcript').checked = true;
      if (got.best) { const o = [...$('scale').options].find(o => +o.value.split(',')[0] === got.best && o.value); $('scale').value = o ? o.value : ''; $('best').value = got.best; if (o) $('pass').value = o.value.split(',')[1]; }
      say(`Found a grade of ${got.grade}${got.best ? ' out of ' + got.best : ''}. Check it, and the scale, below.`); change(); }
  } catch { say('That file could not be read. Please type your grade below.'); }
  e.target.value = '';
});
const start = d => { load(d); toStep(0); go(location.hash.startsWith('#login-') ? 'account' : location.hash.slice(1), true); connect(); };
window.claude?.hot?.snapshot?.(state);
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start();
}
