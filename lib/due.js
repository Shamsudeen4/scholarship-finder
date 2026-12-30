const { PROGRAMMES } = require('../data.js');
const { current, daysLeft } = require('../match.js');
// Stages are 7, 3 and 0 days. Someone who bookmarks with 5 days left, or a missed day, still gets the 7-day email.
const stageOf = d => d < 0 || d > 7 ? null : d === 0 ? 0 : d <= 3 ? 3 : 7;
const due = (saved, now) => PROGRAMMES.filter(s => saved.includes(s.id)).map(s => current(s, now)).filter(s => s.deadline)
  .map(s => ({ s, days: daysLeft(s.deadline, now) })).map(x => ({ ...x, stage: stageOf(x.days) })).filter(x => x.stage !== null).sort((a, b) => a.days - b.days);
module.exports = { due, stageOf };
