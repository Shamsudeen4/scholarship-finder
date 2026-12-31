// Checks the weekly updater with a stand-in for Claude. Costs nothing and needs no key.
const a = require('assert'), fs = require('fs'), http = require('http'), path = require('path');
const R = require('../updater/rules.js'), { update, summary, read } = require('../updater/update.js'), asker = require('../updater/ask.js'), Anthropic = require('@anthropic-ai/sdk');
const text = fs.readFileSync(path.join(__dirname, 'data-sample.js'), 'utf8').replace("];\nconst CONTINENTS", `];
{
const UPDATES = {
};
const ADDED = [
];
PROGRAMMES.push(...ADDED);
for (const s of PROGRAMMES) if (UPDATES[s.id]) { for (const k of ['deadline','next','opens','later','dateNote']) delete s[k]; Object.assign(s, UPDATES[s.id]); }
}
const CONTINENTS`);
// Reading dates
for (const [d, q] of [['2027-01-15', 'by 15 January'], ['2027-01-15', 'January 15th, 2027'], ['2027-01-15', 'bis zum 15. Januar'], ['2027-01-15', "jusqu'au 15 janvier"], ['2027-03-01', '1er mars'], ['2027-01-15', '15.01.2027'], ['2027-01-15', '01/15/2027'], ['2027-01-15', '2027-01-15'], ['2027-05-07', '2027年5月7日']]) a.ok(R.dateIn(d, q), q);
for (const [d, q] of [['2027-01-15', '5 January'], ['2027-01-05', '15 January'], ['2027-01-15', '15 June'], ['2027-04-05', '05/04/2027'], ['2027-01-15', 'in January']]) a.ok(!R.dateIn(d, q), q);
const page = [{ url: 'https://www.uni.edu/apply', text: '# Dates\nThe **deadline** is 15 January. Entry in autumn 2027. Old: 15 March 2026. For 2026/27: closed.' }], pd = (...x) => R.provenDate(...x, page, 'uni.edu');
a.equal(pd('2027-01-15', 'The deadline is 15 January', 'Entry in autumn 2027'), null); a.match(pd('2027-01-15', 'The deadline is 15 January', null), /which year/); a.match(pd('2027-01-15', 'The deadline is 15 January', 'For 2026/27: closed'), /another year/);
a.match(pd('2027-03-15', 'Old: 15 March 2026', 'Entry in autumn 2027'), /another year/); a.match(pd('2027-01-20', 'Deadline: 20 January 2027', null), /not on the official page/); a.match(R.provenDate('2027-01-15', 'The deadline is 15 January', 'Entry in autumn 2027', page, 'other.edu'), /not on the official page/);

const today = '2027-01-10', ok = (deadline, words, more = {}) => ({ status: 'dates', rounds: [{ deadline, quote: words, year_quote: null }], opens: null, other: null, ...more }), none = { status: 'unclear', rounds: [], opens: null, other: null };
const fresh = { own_site: true, for_internationals: true, asks_money: false, name: 'Bright <b>Futures</b> Award', uni: 'Test University', country: 'Kenya', region: 'Nairobi', levels: ['master'], fields: [], funded: true, money: 'Full tuition', money_quote: 'covers full tuition', english: { ielts: 6.5, toefl: null, quote: 'IELTS 6.5' }, docs: ['transcript'], only_some_countries: false, ask: ['You need a good grade.'] };
(async () => {
  const L0 = read(text).PROGRAMMES, by = id => L0.find(s => s.id === id), africa = 'South Africa', calls = {};
  const answers = { // what the stand-in says for each entry
    dtu: n => [ok('2027-02-01', 'Deadline 1 February 2027'), 'Deadline 1 February 2027'],            // agrees twice: published
    'siegen-mech': n => [ok('2027-06-30', 'Deadline 30 June 2027'), 'Nothing here'],                  // invented quote
    eth: n => n === 1 ? [ok('2027-03-01', '1 March 2027'), 'until 1 March 2027'] : [ok('2027-04-01', '1 April 2027'), 'until 1 April 2027'], // changes its mind
    kaust: n => { throw new Error('page broke'); } };
  const ask = async q => {
    if (q.schema.properties.found) return { pages: [], answer: { found: q.prompt.includes(africa) ? [{ name: 'Bright Futures Award', uni: 'Test University', country: africa, official_url: 'https://www.testuni.ac.za/bright' }, { name: 'Pay Us', uni: 'Fake', country: africa, official_url: 'https://www.fakeuni.ac.za/pay' }, { name: 'Listing', uni: 'X', country: africa, official_url: 'https://www.scholars4dev.com/1' }, { name: 'Unknown', uni: 'X', country: africa, official_url: 'https://free-money.xyz/1' }] : [] } };
    if (q.schema.properties.own_site) { const bad = q.domains[0] === 'fakeuni.ac.za'; return { pages: [{ url: `https://${q.domains[0]}/bright`, text: 'Apply by 30 April 2027. It covers full tuition. IELTS 6.5' }], answer: { ...ok('2027-04-30', 'Apply by 30 April 2027'), ...fresh, country: africa, asks_money: bad } }; }
    const s = L0.find(x => q.prompt.includes(`Name: ${x.name}\nSchool or funder: ${x.uni},`)), n = calls[s.id] = (calls[s.id] || 0) + 1, r = answers[s.id]?.(n); a.deepEqual(q.domains, [R.site(s.url)]);
    return r ? { answer: r[0], pages: [{ url: s.url, text: r[1] }] } : { answer: none, pages: [] };
  };
  const { text: out, checked, report } = await update({ text, ask, today, checked: {} }), { PROGRAMMES: L, updates } = read(out), get = id => L.find(s => s.id === id);
  a.equal(get('dtu').deadline, '2027-02-01'); a.equal(get('dtu').next, undefined); a.equal(calls.dtu, 2);
  a.equal(get('siegen-mech').deadline, by('siegen-mech').deadline); a.deepEqual(get('eth'), by('eth')); a.equal(calls.eth, 2); a.ok(report.unsure.some(x => x.id === 'eth' && /did not agree/.test(x.why)));
  a.match(get('em-globe').later, /closed on/); a.equal(get('em-globe').deadline, undefined); a.ok(report.failed.some(x => x.startsWith('kaust')) && !checked.kaust); a.ok(!updates.kaust);
  a.equal(report.added.length, 1); const nu = L.at(-1); a.equal(nu.name, 'Bright b Futures /b Award'); a.equal(nu.deadline, '2027-04-30'); a.deepEqual(nu.rules, { eng: { ielts: 6.5, moi: null } }); a.equal(nu.funded, true); a.equal(L.length, L0.length + 1);
  for (const w of ['asks students for money', 'scholars4dev.com could not', 'free-money.xyz could not']) a.ok(report.unsure.some(x => x.why.includes(w)), w);
  a.match(out, /const CHECKED = '10 January 2027'/); a.deepEqual(L0.map(s => s.id), L.slice(0, -1).map(s => s.id)); a.match(summary(report, 'x'), /1 new/);
  // A second run keeps the first one's changes, and skips what was checked in the last 3 days
  const again = await update({ text: out, ask: async q => q.schema.properties.found ? { answer: { found: [] }, pages: [] } : a.fail('asked again'), today, checked: Object.fromEntries(L.map(s => [s.id, today])) }); a.equal(read(again.text).PROGRAMMES.at(-1).id, nu.id); a.equal(again.text, out);

  // The real library against a local server: paused answers, the request we send, the price and the limit
  const sent = [], server = http.createServer(async (req, res) => { let b = ''; for await (const c of req) b += c; b = JSON.parse(b); sent.push(b); const paused = b.messages.length === 1;
    const blocks = paused ? [{ type: 'server_tool_use', id: 's1', name: 'web_fetch', input: { url: 'https://uni.edu/a' } }, { type: 'web_fetch_tool_result', tool_use_id: 's1', content: { type: 'web_fetch_result', url: 'https://uni.edu/a', retrieved_at: null, content: { type: 'document', title: '', source: { type: 'text', media_type: 'text/plain', data: 'hello page' } } } }] : [{ type: 'text', text: '' }];
    res.setHeader('content-type', 'text/event-stream'); const ev = o => res.write(`event: ${o.type}\ndata: ${JSON.stringify(o)}\n\n`);
    ev({ type: 'message_start', message: { id: 'm', type: 'message', role: 'assistant', model: b.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1e5, output_tokens: 0 } } });
    blocks.forEach((c, index) => { ev({ type: 'content_block_start', index, content_block: c }); if (c.type === 'text') ev({ type: 'content_block_delta', index, delta: { type: 'text_delta', text: '{"x":1}' } }); ev({ type: 'content_block_stop', index }); });
    ev({ type: 'message_delta', delta: { stop_reason: paused ? 'pause_turn' : 'end_turn', stop_sequence: null }, usage: { output_tokens: 1000, server_tool_use: { web_search_requests: 1, web_fetch_requests: 0 } } }); ev({ type: 'message_stop' }); res.end(); }).listen(0, '127.0.0.1');
  await new Promise(r => server.on('listening', r)); const client = new Anthropic({ apiKey: 'test', baseURL: `http://127.0.0.1:${server.address().port}`, maxRetries: 0 });
  const k = asker({ client, model: 'claude-opus-5-6', maxUsd: 0.5 }), r = await k.ask({ prompt: 'hi', schema: {}, domains: ['uni.edu'] });
  a.deepEqual(r.answer, { x: 1 }); a.deepEqual(r.pages, [{ url: 'https://uni.edu/a', text: 'hello page' }]); a.equal(sent.length, 2); a.equal(sent[1].messages[1].role, 'assistant'); a.deepEqual(sent[0].tools.map(t => t.allowed_domains), [['uni.edu'], ['uni.edu']]);
  a.ok(Math.abs(k.state.spent - 0.86) < 1e-9, 'price ' + k.state.spent); await a.rejects(k.ask({ prompt: 'hi', schema: {} }), e => e.budget); server.close();
  // Reaching the limit stops the run without an error
  const lim = await update({ text, today, ask: async () => { throw Object.assign(new Error('limit'), { budget: true }); } }); a.ok(lim.report.stopped); a.equal(lim.report.failed.length, 0);
  await a.rejects(update({ text, today, ask: async () => { throw new Error('bad key'); }, fatal: () => true }), /bad key/);
  console.log('updater tests passed');
})().catch(e => { console.error(e); process.exit(1); });
