// The example student, for the demo only. These details are never saved: not on the device, and not in an account.
const EXAMPLE = { level: 'master', field: 'computing', scale: '4,2', grade: '3.2', best: '4', pass: '2', studied: 'Bangladesh', taught: '1', span: '4', units: '', nat: 'Bangladesh', age: '24', years: '2',
  'd-transcript': true, 'd-degree': true, 'd-passport': true, 'd-cv': false, 'd-motivation': false, 'd-moi': true, 'd-waec': false, refs: '0',
  't-ielts': false, 't-toefl': false, 't-gre': false, ielts: '', tscale: '', toefl: '', greS: '' };
// True when saved details are exactly the example's. Fields that did not exist yet when they were saved do not count.
const isExample = d => !!d?.v && !d.courses?.length && !d.v['d-referees'] && ['level', 'field', 'grade', 'nat', 'studied', 'age'].every(k => k in d.v) && Object.entries(EXAMPLE).every(([k, x]) => !(k in d.v) || d.v[k] === x);
if (typeof module !== 'undefined') module.exports = { EXAMPLE, isExample };
