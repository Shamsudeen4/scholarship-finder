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
$('field').innerHTML = opts(FIELDS);
$('nat').innerHTML = NATS.map(n => `<option>${n}</option>`).join('');
const tick = (id, text, on) => `<label><input type="checkbox" id="${id}" ${on ? 'checked' : ''}>${text}</label>`;
$('docs').innerHTML = Object.entries(DOCS).map(([k, t]) => tick('d-' + k, t, ['transcript','degree','passport','moi'].includes(k))).join('');
$('countries').innerHTML = COUNTRIES.map((c, i) => tick('c-' + i, c, true)).join('');
$('continents').innerHTML = Object.keys(CONTINENTS).map(c => `<button type="button" data-go="${c}">${c}</button>`).join('');
$('nat').value = 'Bangladesh';

const inputs = [...$('form').querySelectorAll('input:not([type=file]),select')];
let saved = [], tab = 'open', touched = false;
const state = () => ({ v: Object.fromEntries(inputs.map(e => [e.id, e.type === 'checkbox' ? e.checked : e.value])), saved, touched });
const load = d => { if (!d?.v) return; for (const e of inputs) if (e.id in d.v) e.type === 'checkbox' ? e.checked = d.v[e.id] : e.value = d.v[e.id]; saved = d.saved || []; touched = d.touched; };
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(state())); } catch {} };
try { load(JSON.parse(localStorage.getItem(KEY))); } catch {}

let online = false, user = null, timer;
const num = id => $(id).value === '' ? NaN : +$(id).value;
const profile = () => ({ nat: $('nat').value, age: num('age') || 0, level: $('level').value, field: $('field').value, grade: num('grade'), best: num('best'), pass: num('pass'),
  studied: $('studied').value, taught: !!$('taught').value, years: num('years') || 0, ielts: num('ielts') || 0, toefl: num('toefl') || 0, gre: !!$('gre').value,
  docs: Object.fromEntries(Object.keys(DOCS).map(k => [k, $('d-' + k).checked])), countries: COUNTRIES.filter((c, i) => $('c-' + i).checked) });

const item = c => `<li class="${c.state}" data-k="${KEYS[c.state]}">${c.text}</li>`;
function card({ s, days, status, checks, route }) {
  const [, m, d] = (s.deadline || '').split('-'), open = checks.filter(c => c.state !== 'ok').sort((a, b) => 'no fix ask'.indexOf(a.state) - 'no fix ask'.indexOf(b.state)), ok = checks.filter(c => c.state === 'ok');
  const wait = s.opens ? daysLeft(s.opens) : 0, on = saved.includes(s.id);
  return `<article id="p-${s.id}"><div class="date">${days === null ? (s.later ? 'Next round' : 'Open now') : `<b>${+d}</b> ${MON[m - 1]} ${s.deadline.slice(0, 4)}<em class="${days <= 21 ? 'soon' : ''}">${days < 0 ? 'Closed' : days ? days + (days === 1 ? ' day left' : ' days left') : 'Closes today'}</em>`}</div>
<p class="tag ${status}">${s.later && status === 'ready' ? 'You fit the rules' : NAMES[status]}</p><h3>${s.name}</h3><p>${s.uni}, ${s.region === 'Nationwide' ? s.country : s.region + (s.region === 'Erasmus Mundus' || s.uni === s.region ? '' : ', ' + s.country)}</p><p class="money">${s.money}</p><p>${ROUTES[route]}</p>
${open.length ? `<ul>${open.map(item).join('')}</ul>` : ''}<details ${status === 'ready' ? 'open' : ''}><summary>What you already meet (${ok.length})</summary><ul>${ok.map(item).join('')}</ul></details>
<p class="small">${[wait > 0 ? `Opens ${+s.opens.slice(8)} ${MON[s.opens.slice(5, 7) - 1]}.` : '', s.later, s.dateNote, ...(s.notes || []), s.official ? 'Source: official website.' : 'Source: scholarship listings, so check the official website.'].filter(Boolean).join(' ')}</p>
<div class="act"><a href="${s.url}" target="_blank" rel="noopener">Official page</a><button type="button" data-save="${s.id}" aria-pressed="${on}">${on ? 'Bookmarked' : 'Bookmark'}</button>${tab === 'saved' && days >= 0 && days !== null ? `<a href="${googleLink({ s, days }).replace(/&/g, '&amp;')}" target="_blank" rel="noopener">Add next reminder to Google Calendar</a>` : ''}</div></article>`;
}

function draw() {
  const p = profile(), g = germanGrade(p.grade, p.best, p.pass);
  $('sample').hidden = touched;
  $('conv').textContent = g === null ? 'Enter a grade between the lowest pass and the best possible.' : '';
  $('conv').hidden = g !== null;
  const marks = bookmarks(PROGRAMMES, saved, p), soon = marks.filter(x => x.days !== null && x.days >= 0 && x.days <= 7), dated = marks.filter(x => x.days !== null && x.days >= 0);
  $('soon').hidden = !soon.length;
  $('soon').innerHTML = `<strong>Apply now. ${soon.length} of your bookmarks ${soon.length === 1 ? 'closes' : 'close'} within a week.</strong><ul>${soon.map(x => `<li><a href="${x.s.url}" target="_blank" rel="noopener">${x.s.name}</a>, ${x.s.uni}: ${x.days ? x.days + (x.days === 1 ? ' day left' : ' days left') : 'closes today'}</li>`).join('')}</ul>`;
  $('account').hidden = tab !== 'saved' || !online;
  $('join').hidden = !!user; $('member').hidden = !user;
  if (user) { $('who').textContent = user.email; $('mailOn').checked = user.remind; }
  $('remind').hidden = tab !== 'saved' || !dated.length;
  $('remindText').textContent = `Get an alarm 1 week before, 3 days before and on the last day for ${dated.length === 1 ? 'your bookmark' : `all ${dated.length} bookmarks`} with a date.` + (marks.length > dated.length ? ' Bookmarks that are closed or have no date yet are left out.' : '');
  let all = search(PROGRAMMES, p);
  const regions = [...new Set(all.map(x => x.s.region))].filter(r => r !== 'Nationwide').sort(), r0 = $('region').value;
  $('region').innerHTML = '<option value="">All states and regions</option>' + regions.map(r => `<option>${r}</option>`).join('');
  $('region').value = regions.includes(r0) ? r0 : '';
  const q = $('q').value.trim().toLowerCase();
  all = all.filter(x => (!$('region').value || x.s.region === $('region').value) && (!$('fund').value || x.s.funded) && (!$('noielts').value || x.noIelts) && (x.s.name + x.s.uni + x.s.country + x.s.region).toLowerCase().includes(q));
  const later = all.filter(x => x.later); all = all.filter(x => !x.later);
  const n = k => all.filter(x => x.status === k).length, good = n('ready') + n('ask');
  $('head').textContent = good ? `${n('ready')} ready, ${n('ask')} likely` : 'No matches yet';
  $('sub').textContent = `You meet every rule we found for ${n('ready')}. ${n('ask')} more look possible, with details to confirm. ${n('fix')} ${n('fix') === 1 ? 'needs' : 'need'} something you can still get.`;
  document.querySelector('.filt').hidden = tab === 'saved';
  if (tab === 'saved') {
    $('head').textContent = marks.length ? `${marks.length} ${marks.length === 1 ? 'bookmark' : 'bookmarks'}` : 'My bookmarks';
    $('sub').textContent = dated.length ? `Next deadline: ${dated[0].s.name}, ${dated[0].days === 0 ? 'today' : dated[0].days === 1 ? 'tomorrow' : `in ${dated[0].days} days`}.` : 'Keep the scholarships you like here, with the days left for each one.';
  }
  $('jump').textContent = `See ${good} ${good === 1 ? 'match' : 'matches'}`;
  const T = { open: ['Can apply or likely', good], fix: [NAMES.fix, n('fix')], no: [NAMES.no, n('no')], later: ['Opens later', later.length], saved: ['My bookmarks', marks.length] };
  $('tabs').innerHTML = Object.entries(T).map(([k, [t, c]]) => `<button type="button" id="tab-${k}" data-tab="${k}" aria-pressed="${k === tab}">${t} (${c})</button>`).join('');
  const show = tab === 'later' ? later : tab === 'saved' ? marks : all.filter(x => tab === 'open' ? ['ready', 'ask'].includes(x.status) : x.status === tab);
  $('list').innerHTML = show.map(card).join('') || `<p style="padding:24px 0">${tab === 'saved' ? 'No bookmarks yet. Tap “Bookmark” on any scholarship and it will show here, nearest deadline first.' : !p.countries.length ? 'Pick at least one country.' : p.level !== 'master' ? 'Nothing here. Look under “Opens later”. This first version mostly covers master’s programmes.' : 'Nothing here. Try more countries, or look under “Something missing”.'}</p>`;
  $('d-waec').parentNode.hidden = !WA.includes(p.nat);
  const now = new Date(), end = Math.max(60, ...show.map(x => x.days)) + 8, used = {};
  let months = '';
  for (let i = 1; i < 13; i++) { const f = new Date(now.getFullYear(), now.getMonth() + i, 1), x = Math.round((f - now) / 864e5) + 1; if (x < end) months += `<span style="left:${x / end * 100}%">${MON[f.getMonth()]}</span>`; }
  $('time').innerHTML = months + show.filter(x => x.days !== null && x.days >= 0).map(x => { const b = Math.round(x.days / end * 40), k = used[b] = (used[b] ?? -1) + 1; return `<a class="${x.status}" href="#p-${x.s.id}" style="left:${x.days / end * 100}%;bottom:${6 + k * 18}px" title="${x.s.name}, ${x.s.uni}" aria-label="${x.s.name}, ${x.s.uni}, ${x.days} days left"></a>`; }).join('');
  $('time').style.height = 24 + 18 * Math.max(1, ...Object.values(used).map(v => v + 1)) + 'px';
  $('foot').textContent = `${PROGRAMMES.length} programmes in the database, last checked ${CHECKED}. Rules and dates change, so confirm on the official page before you apply or pay any fee.`;
}
const change = () => { touched = true; store(); draw(); };
$('form').addEventListener('input', e => { if (e.target.id === 'file') return;
  if (e.target.id === 'scale' && $('scale').value) [$('best').value, $('pass').value] = $('scale').value.split(',');
  if (['best', 'pass'].includes(e.target.id)) $('scale').value = '';
  change(); });
$('form').addEventListener('submit', e => e.preventDefault());
const pick = f => () => { COUNTRIES.forEach((c, i) => $('c-' + i).checked = f(c)); change(); };
$('all').onclick = pick(() => true); $('none').onclick = pick(() => false); 
$('continents').onclick = e => { const c = e.target.dataset.go; if (c) pick(x => CONTINENTS[c].includes(x) || x === 'Worldwide')(); };
for (const id of ['q', 'region', 'fund', 'noielts']) $(id).addEventListener('input', draw);
$('results').addEventListener('click', e => { const t = e.target.closest('[data-tab]'), s = e.target.closest('[data-save]');
  if (t) { tab = t.dataset.tab; draw(); $('tab-' + tab).focus(); }
  if (s) { const id = s.dataset.save; saved = saved.includes(id) ? saved.filter(x => x !== id) : [...saved, id]; store(); push(); draw(); document.querySelector(`[data-save="${id}"]`)?.focus(); } });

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
  if (link) { history.replaceState(null, '', location.pathname); tab = 'saved'; }
  try {
    if (link) try { const d = await api('POST', 'verify', { token: link[1], saved }); flag(false); welcome(d.user); note(d.user.remind ? 'You are signed in and email reminders are on.' : 'You are signed in. Email reminders are off.'); } catch (e) { note(e.message); }
    if (!user) { const d = await api('GET', 'account'); if (d.user) welcome(d.user); }
    online = true;
  } catch { online = false; }
  draw();
  if (link) $('account').scrollIntoView({ block: 'center' });
}
// The emailed link can open in a tab that is already on this page
addEventListener('hashchange', () => { if (location.hash.startsWith('#login-')) connect(); });
$('join').addEventListener('submit', async e => { e.preventDefault(); $('joinGo').disabled = true; note('Sending…');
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
new IntersectionObserver(([e]) => $('jump').hidden = e.isIntersecting).observe($('results'));
const start = d => { load(d); draw(); connect(); };
window.claude?.hot?.snapshot?.(state);
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start();
}
