const { PROGRAMMES } = require('../data.js');
const { current, parts, doneOf } = require('../match.js');
// Stages are 7, 3 and 0 days. Someone who bookmarks with 5 days left, or a missed day, still gets the 7-day email.
const stageOf = d => d < 0 || d > 7 ? null : d === 0 ? 0 : d <= 3 ? 3 : 7;
// Every dated step that is not done yet gets its own emails. Nothing for applications already sent.
const due = (saved, now, plans = {}) => PROGRAMMES.filter(s => saved.includes(s.id) && !doneOf(s, plans?.[s.id]?.done).includes('send'))
  .flatMap(s => { const done = doneOf(s, plans?.[s.id]?.done), c = current(s, now, done); return parts(c, now, done).filter(t => !t.done && t.wait <= 0).map(t => ({ s: { ...c, deadline: t.closes }, part: t.name, time: t.time, days: t.days })); }).map(x => ({ ...x, stage: stageOf(x.days) })).filter(x => x.stage !== null).sort((a, b) => a.days - b.days);
module.exports = { due, stageOf };
