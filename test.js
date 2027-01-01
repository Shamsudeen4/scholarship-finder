const a=require('assert'),fs=require('fs'),m=require('./match.js');
const L=new Function(fs.readFileSync(__dirname+'/tests/data-sample.js','utf8')+';return PROGRAMMES')();
const now=new Date(2026,11,29),p={nat:'Bangladesh',age:24,level:'master',field:'computing',grade:3.2,best:4,pass:2,studied:'other',taught:true,years:2,ielts:0,toefl:0,gre:false,docs:{transcript:1,degree:1,moi:1},ects:{areas:{maths:60,computing:170,mechanics:0},topics:{algebra:9,calculus:9,discrete:9,statistics:9,programming:9,theory:9,algorithms:9,architecture:9,networks:9,software:9},years:4,total:240,local:true,sure:true},countries:[...new Set(L.map(x=>x.country))]};
const st=(id,q={})=>m.match(L.find(x=>x.id===id),{...p,...q}).status;
a.equal(m.germanGrade(3.2,4,2),2.2);a.equal(m.germanGrade(2.3,1,4),2.3);a.equal(m.germanGrade(5,5,1),1);a.equal(m.germanGrade(1,4,2),null);
a.equal(st('passau-cs'),'ready');a.equal(st('passau-cs',{docs:{transcript:1,degree:1}}),'fix');a.equal(st('passau-cs',{grade:2.5}),'ask');
a.equal(st('saarland-cs'),'fix');a.equal(st('saarland-cs',{grade:2.9}),'no');
a.equal(st('siegen-mech',{grade:2.5}),'no');
a.equal(st('great-kent'),'no');a.equal(st('great-glasgow'),'ask');
a.equal(st('sweden-si',{years:1}),'no');a.equal(st('turkiye',{age:30,docs:{transcript:1,degree:1,passport:1}}),'no');a.equal(st('turkiye',{field:'health'}),'no');
a.equal(st('em-ediss'),'fix');a.equal(st('em-ediss',{ielts:6.5}),'ready');
a.equal(m.search(L,p,new Date(2027,0,13)).some(x=>x.s.id==='em-ediss'),false);
a.deepEqual(m.readGrade('Semester GPA: 3.10 ... Cumulative GPA: 3.42 / 4.00'),{grade:3.42,best:4});
a.deepEqual(m.readGrade('CGPA 4.21 out of 5.0'),{grade:4.21,best:5});a.deepEqual(m.readGrade('Overall percentage: 71.5%'),{grade:71.5,best:100});a.equal(m.readGrade('hello'),null);
const R=(id,q={})=>m.match(L.find(x=>x.id===id),{...p,...q});
a.equal(R('passau-cs').route,'letter');a.equal(R('saarland-cs').noIelts,false);a.equal(R('passau-cs',{taught:false}).noIelts,false);a.equal(R('passau-cs',{ielts:7}).noIelts,true);
a.equal(R('great-shu',{nat:'Nigeria',taught:false,docs:{transcript:1,degree:1,waec:1}}).route,'waec');a.equal(R('sweden-si',{nat:'Kenya'}).route,'exempt');a.equal(R('em-maia').route,'letter');
for(const s of L){a.ok(s.later||s.deadline===null||/^2027-\d\d-\d\d$/.test(s.deadline),s.id);a.ok(s.url.startsWith('https://'));for(const l of s.levels)m.match(s,{...p,level:l})}
a.equal(m.search(L,{...p,level:'phd'},now).length,25);
const kd=d=>m.search(L,p,d).find(x=>x.s.id==='kaust')?.s.deadline;
a.equal(kd(now),'2027-01-03');a.equal(kd(new Date(2027,0,4)),'2027-03-21');a.equal(kd(new Date(2027,2,22)),undefined);
a.equal(st('kaust'),'fix');a.equal(st('cam-mcf'),'no');a.equal(st('cam-mcf',{nat:'Kenya'}),'ask');a.equal(R('hbku').route,'letter');a.equal(st('hbku',{grade:2.5}),'no');
// Africa
const ng={nat:'Nigeria',docs:{transcript:1,degree:1,passport:1}};
a.equal(st('mandela-rhodes',ng),'ask');a.equal(st('mandela-rhodes'),'no');a.equal(st('mandela-rhodes',{...ng,age:30}),'no');a.equal(st('mandela-rhodes',{...ng,grade:2.6}),'ask');
a.equal(st('cmu-africa',ng),'fix');a.equal(st('cmu-africa',{...ng,ielts:6.5}),'ask');a.equal(st('auc-african',{...ng,nat:'Egypt'}),'no');a.equal(st('auc-mcf',{...ng,nat:'Egypt'}),'ask');a.equal(st('auc-mcf',{...ng,grade:3.1}),'no');
a.equal(st('mauritius',{...ng,level:'bachelor',age:26}),'no');a.equal(st('mauritius',{...ng,level:'phd',age:39}),'ask');
const auc=d=>m.search(L,{...p,...ng},d).find(x=>x.s.id==='auc-african').s.deadline;a.equal(auc(now),'2027-01-03');a.equal(auc(new Date(2027,0,4)),'2027-04-22');
const C=new Function(fs.readFileSync(__dirname+'/tests/data-sample.js','utf8')+';return CONTINENTS')(),all=Object.values(C).flat();
const F=eval('('+/const FLAGS = (\{.*?\});/.exec(fs.readFileSync(__dirname+'/app.js','utf8'))[1]+')');for(const c of new Set(L.map(x=>x.country)))a.ok(c==='Worldwide'||fs.existsSync(__dirname+'/flags/'+F[c]+'.svg'),c+' flag');
for(const c of new Set(L.map(x=>x.country)))a.ok(c==='Worldwide'||all.includes(c),c);
// bookmarks and alarms
const B=(ids,d=now)=>m.bookmarks(L,ids,{...p,countries:[]},d);
a.deepEqual(B(['passau-cs','cw-shared','em-ediss','genoa','em-globe','em-maia']).map(x=>x.s.id),['em-globe','em-ediss','em-maia','passau-cs','genoa','cw-shared']);
a.deepEqual(B(['em-globe','passau-cs'],new Date(2027,0,10)).map(x=>[x.s.id,x.days<0]),[['passau-cs',false],['em-globe',true]]);
a.equal(B(['kaust'],new Date(2027,0,4))[0].s.deadline,'2027-03-21');
const D=(d)=>m.reminders(B(['em-ediss'],d)[0]).map(r=>r.n+':'+r.day);
a.deepEqual(D(now),['7:20270105','3:20270109','0:20270112']);a.deepEqual(D(new Date(2027,0,7)),['3:20270109','0:20270112']);a.deepEqual(D(new Date(2027,0,12)),['0:20270112']);a.deepEqual(D(new Date(2027,0,13)),[]);
a.deepEqual(m.reminders(B(['pavia-finance'])[0]).map(r=>r.day),['20270113','20270117','20270120']);
const ics=m.calendar(B(L.map(x=>x.id)),now),ev=ics.split('BEGIN:VEVENT').length-1;
a.equal(ev,ics.split('END:VALARM').length-1);a.ok(ics.split('\r\n').every(l=>Buffer.byteLength(l)<=75));a.ok(!/[^\r]\n/.test(ics));a.equal(new Set(ics.match(/UID:.*/g)).size,ev);
fs.writeFileSync(require('os').tmpdir()+'/sf.ics',ics);
a.equal(new Set(L.map(x=>x.id)).size,L.length);
// credits
const t=require('./transcript.js'),ec=(areas,q={})=>({areas,topics:{},years:4,total:240,local:true,sure:true,...q}),cr=(id,ects)=>R(id,{ects}).checks.filter(c=>/ECTS|degree is/.test(c.text)&&!/Upload/.test(c.text)).map(c=>c.state).join();
a.equal(cr('passau-cs',ec({computing:165})),'ok');a.equal(cr('passau-cs',ec({computing:125})),'ask');a.equal(cr('passau-cs',ec({computing:60})),'no');a.equal(cr('passau-cs',ec({computing:60},{sure:false})),'ask');a.equal(cr('passau-cs',ec({computing:112},{local:false})),'ok');
a.equal(cr('bremen-math',ec({maths:92})),'ok');a.equal(cr('bremen-math',ec({maths:40})),'no');a.equal(cr('siegen-mech',ec({maths:22,physics:8,chemistry:7})),'ok,ok');a.equal(cr('siegen-mech',ec({maths:2})),'ask,ask');a.equal(st('passau-cs',{ects:null}),'ask');
a.ok(R('ufl-ai',{ects:{areas:{},topics:{programming:6}}}).checks.some(c=>c.state==='ask'&&/did not see linear algebra and statistics/.test(c.text)));
a.equal(cr('goettingen-ds',ec({maths:30,computing:35})),'ok');a.equal(cr('goettingen-ds',ec({maths:10,computing:5})),'no');a.equal(cr('dortmund-ds',ec({maths:20,computing:90})),'ok,ask,ok');
a.equal(st('dtu',{nat:'France'}),'no');a.notEqual(st('dtu',{}),'no');a.equal(st('vliruos',{nat:'Nigeria'}),'no');a.equal(st('gcub',{nat:'Brazil'}),'no');
for(const s of L){a.ok(s.url.startsWith('https://')||s.url.startsWith('http://'),s.id);a.ok(s.later||'deadline' in s,s.id+' date');for(const x of s.rules.credits||[])a.ok(m.AREA?m.AREA[x.of]:1,s.id);for(const f of s.fields||[])a.ok(['computing','engineering','environment','business','social','humanities','health','science','education','law'].includes(f),f)}
// Application plans
const P=require('./plan.js'),day0='2026-12-29',book=(id,q={},own)=>{const x=m.bookmarks(L,[id],{...p,...q},now)[0];return{x,plan:P.makePlan(x,{...p,...q},own,day0)}};
{const {plan:s}=book('siegen-mech',{field:'engineering',docs:{}},{from:day0,done:[]}),by=k=>s.steps.find(t=>t.key===k)?.by;a.equal(by('send'),'2027-04-26');a.equal(by('transcript'),'2027-03-31');a.equal(s.steps.at(-1).key,'send');a.ok(s.steps.every((t,i)=>!i||s.steps[i-1].by<=t.by));a.equal(s.ready,0)}
{const {plan:s}=book('dtu',{docs:{transcript:1}},{from:day0,done:['confirm']});a.ok(s.steps.every(t=>t.by>=day0&&t.by<='2027-01-15'));a.equal(s.ready,2);a.ok(s.steps.find(t=>t.key==='motivation').by<s.steps.at(-1).by)}
a.ok(book('dtu',{docs:{}},{from:'2026-11-01',done:[]}).plan.steps.find(t=>t.key==='confirm').late);a.equal(book('dtu',{},{from:day0,done:['send']}).plan.sent,true);
a.equal(book('dtu',{nat:'France'}).plan,null);a.ok(book('eth').plan.steps.every(t=>!t.by));a.equal(book('helsinki').plan.steps.at(-1).by>='2027-01-05',true);
{const n=P.nextSteps([book('dtu',{docs:{}}),book('siegen-mech',{docs:{}}),book('eth',{docs:{}}),book('aarhus',{},{from:day0,done:['send']})]),tr=n.filter(t=>t.key==='transcript');a.equal(tr.length,1);a.equal(tr[0].names.length,3);a.equal(tr[0].by,book('dtu',{docs:{}}).plan.steps.find(t=>t.key==='transcript').by);a.equal(n.filter(t=>t.key==='send').length,3);a.ok(!n.some(t=>t.id==='aarhus'))}
for(const s of L){const {plan:q}=book(s.id,{level:s.levels[0],docs:{},nat:'Kenya'});if(q)a.ok(q.steps.length>1&&q.steps.every(t=>t.title&&(!t.by||(t.by>=day0&&t.by<=current0(s)))),s.id)}
function current0(s){return m.current(s,now).deadline}
{const T=require('./tracker.js'),b=Buffer.from(T.tracker([{name:'=1+1 <A> & \u0001"b"',uni:'U',met:['x'],missing:[],confirm:[],look:'ask',url:'https://a.b/?c=1&d=2'}],'2026-12-31')).toString();a.ok(b.startsWith('PK'));a.ok(b.includes('=1+1 &lt;A&gt; &amp; &quot;b&quot;'));a.ok(!b.includes('<f>=1'));a.ok(b.includes('c=1&amp;d=2'))}
const KEY=new Set(Object.keys(t.SUBJECTS));for(const s of L)for(const k of s.rules.courses||[])a.ok(KEY.has(k),k);
const rows=x=>t.readCourses(x).map(c=>[c.title,c.units,c.subject].join('|'));
a.deepEqual(rows('Matric No: FUE/2018/1234\nMTH 201 Linear Algebra 1 3 65 B 12\nCSC 201 Computer Programming I 4 55 C 12\nSTA 202 Probability and\nStatistics 2 71 A 10\nCSC 305 Operating Systems 3 30 F 0\ncsc 305 Operating Systems 3 62 B 12\nPHY 101 General Physics 3 58 Cc 9\nTotal Units: 15'),['Linear Algebra 1|3|algebra','Computer Programming I|4|programming','Probability and Statistics|2|statistics','Operating Systems|3|computing','General Physics|3|physics']);
a.deepEqual(rows('MTH101 Calculus A 5 3 15\nCSC102 Data Structures B 4 3 12\nCSC103 Database Systems A 5 2 10\nPHY101 General Physics C 3 4 12'),['Calculus|3|calculus','Data Structures|3|algorithms','Database Systems|2|databases','General Physics|4|physics']);
a.deepEqual(rows('MTH 101 Algebra 3 A MTH 102 Calculus 2 B\nCSC 101 Intro to Computing 3 B CSC 102 Python 2 A').length,4);
a.deepEqual(rows('Linear Algebra 6.0 1.7\nAnalysis I 9.0 2.3\nDatabase Systems 6.0 1.3'),['Linear Algebra|6|algebra','Analysis I|9|calculus','Database Systems|6|databases']);
a.equal(t.readTotal('Total Units Registered: 160',[{units:3}]),160);a.equal(t.readTotal('Total Units: 2',[{units:3}]),null);
const E=t.toEcts([{units:30,subject:'algebra'},{units:90,subject:'programming'}],4,160);a.equal(E.areas.maths,45);a.equal(E.areas.computing,135);a.equal(t.toEcts([{units:null,subject:'algebra'}],4,0),null);
const W=new Set(require('./tests/data-sample.js').WORLD);a.equal(W.size,198);for(const s of L)for(const n of [...(s.rules.nat||[]),...(s.rules.eng?.waec||[]),...(s.rules.eng?.exempt||[])])a.ok(W.has(n),n);
// Search with spelling mistakes
{const hits=q=>{const{test,close}=m.finder(L,q);return[L.filter(test).length,close]};const real=hits('commonwealth');a.ok(real[0]>0&&!real[1]);a.deepEqual(hits('comonwealth'),[real[0],true]);a.equal(hits('kuast')[1],true);a.ok(hits('kuast')[0]>=1);a.equal(hits('zzzzqq')[0],0);a.equal(hits('')[0],L.length)}
// The two TOEFL scales are never mixed: a 5 on the new scale is not 5 out of 120
{const e={ielts:6.5,toefl:90,moi:false},q=x=>m.checkToefl(e,x);a.equal(q({toefl:95}),'ok');a.equal(q({toefl:80}),'fix');a.notEqual(q({toefl6:3}),'ok');a.equal(q({toefl6:6}),'ok')}
a.equal(m.refsOf({docs:{referees:true}}),2);a.equal(m.refsOf({refs:3,docs:{referees:true}}),3);a.equal(m.refsOf({refs:0,docs:{}}),0);
// What if: every opened entry really changes status, the counts agree with a plain search, and the profile is not touched
{const q={...p,docs:{transcript:1,degree:1}},keep=JSON.stringify(q),by=x=>new Map(m.search(L,x,now).map(y=>[y.s.id,y.status])),was=by(q);for(const c of [{ielts:7},{grade:3.8},{refs:3},{years:5},{docs:{motivation:true}},{ielts:8,refs:3,docs:{motivation:true,cv:true,passport:true}}]){const is=by({...q,...c,docs:{...q.docs,...c.docs}}),can=s=>s==='ready'||s==='ask',want=[...is].filter(([k,s])=>can(s)&&!can(was.get(k))).map(x=>x[0]).sort(),w=m.whatIf(L,q,c,now);a.deepEqual(w.opened.map(x=>x.s.id).sort(),want);a.ok(w.opened.every(x=>x.solved.length))}
const b=m.bestMoves(L,q,now);a.ok(b.length&&b.every((x,i)=>x.n>0&&x.n===m.whatIf(L,q,x.change,now).opened.length&&(!i||x.n<=b[i-1].n)));a.equal(JSON.stringify(q),keep)}
// Several dated steps
{const s={...L.find(x=>x.id==='sweden-si'),steps:[{name:'University application',closes:'2027-01-15'},{name:'Scholarship form',opens:'2027-02-08',closes:'2027-02-24',time:'14:59 CET'}],deadline:'2027-01-15',next:undefined},q={...p,nat:'Nigeria'},on=(d,done=[])=>m.bookmarks([s],[s.id],{...q,done:{[s.id]:done}},d)[0],D=(y,mo,d)=>new Date(y,mo-1,d);
let x=on(D(2027,1,1));a.equal(x.days,14);a.equal(x.s.part.name,'University application');a.deepEqual(m.reminders(x).map(r=>r.uid+':'+r.day),['p0-7:20270108','p0-3:20270112','p0-0:20270115','p1-open:20270208','p1-7:20270217','p1-3:20270221','p1-0:20270224']);
x=on(D(2027,1,1),['s0']);a.equal(x.s.deadline,'2027-02-24');a.equal(x.s.missed,-1);a.equal(m.reminders(x).length,4);
x=on(D(2027,2,1));a.equal(x.days,23);a.ok(x.checks.some(c=>c.state==='ask'&&/closed on 15 January 2027/.test(c.text)));a.equal(on(D(2027,2,25)).days,-1);
a.equal(m.search([s],q,D(2027,2,1)).length,1);const late={...s,steps:s.steps.map((t,i)=>i?{...t,after:true}:t)};a.equal(m.search([late],q,D(2027,2,1)).length,0);a.equal(m.search([late],{...q,done:{[s.id]:['s0']}},D(2027,2,1)).length,1);
const ics=m.calendar([on(D(2027,1,1))],now).replace(/\r\n /g,'');a.ok(/SUMMARY:Opens today: Scholarship form/.test(ics)&&/14:59 CET/.test(ics));
const {makePlan}=require('./plan.js'),pl=makePlan(on(D(2027,1,1)),q,{from:'2027-01-01',done:['s0']},'2027-01-01').steps.filter(t=>t.closes);a.deepEqual(pl.map(t=>[t.key,t.done,t.by>=(t.opens||'')&&t.by<=t.closes]),[['s0',true,true],['send',false,true]]);
const {due}=require('./lib/due.js'),e=(d,plans)=>due(['sweden-si'],d,plans).map(y=>y.part+':'+y.stage);a.deepEqual(e(D(2027,1,8)),['University application:7']);a.deepEqual(e(D(2027,1,8),{'sweden-si':{done:['s0']}}),[]);a.deepEqual(e(D(2027,2,21),{'sweden-si':{done:['s0']}}),['Scholarship form:3']);a.deepEqual(e(D(2027,2,24),{'sweden-si':{done:['s0','send']}}),[]);a.deepEqual(e(D(2027,2,24)),['Scholarship form:0']);}
// Letter outline: only the student's own facts, gaps marked, and no number that nobody gave
{const W=require('./letter.js'),s=L.find(x=>x.id==='sweden-si'),d={level:'master',field:'Computing',place:'Nigeria',grade:'4.2 out of 5',years:0,courses:['Linear Algebra'],notes:{}},t=W.asText(s,W.outline(s,d));a.ok(/Linear Algebra/.test(t)&&/leadership/.test(t)&&t.split(W.GAP).length>5&&!/0 years/.test(t));a.ok(W.asText(s,W.outline(s,{...d,notes:{did:'I built an app'}})).includes('I built an app'));
for(const x of L)a.ok(W.outline(x,d).every(y=>y.points.length),x.id);const h=W.honest([{title:'a',points:['Grade 4.2','I led 40 people']}],t);a.equal(h[0].points[0],'Grade 4.2');a.ok(h[0].points[1].startsWith(W.GAP)&&!/40/.test(h[0].points[1]))}
console.log('all passed',L.length,'entries;',m.search(L,p,now).map(x=>x.s.id+':'+x.status).join(' '));
// English score needed only before enrolment (KAUST): never missing, never "met", and every other paper still counts
{ const live = new Function(require('fs').readFileSync(__dirname + '/data.js', 'utf8') + ';return PROGRAMMES')(), k = live.find(s => s.id === 'kaust'), { makePlan } = require('./plan.js'), now = new Date(2027, 0, 1);
  const q = { nat: 'Nigeria', age: 24, level: 'master', field: 'computing', grade: 4.2, best: 5, pass: 1, studied: 'other', studiedIn: 'Nigeria', taught: true, years: 2, ielts: 0, toefl: 0, toefl6: 0, refs: 3, gre: false, ects: null, countries: ['Saudi Arabia'], docs: { transcript: true, degree: true, cv: true, motivation: true, passport: true, moi: true } };
  const r = m.match(k, q), at = (r, s) => r.checks.filter(c => c.state === s).map(c => c.text);
  a.equal(r.status, 'ready'); a.deepEqual(at(r, 'later'), ['You can apply now without IELTS, but a score is recommended. If admitted, you need IELTS 7.0 (6.5 in each part) or TOEFL 5.0 (4.5 in each part) before you enrol.']); a.equal(r.noIelts, false); a.ok(r.scoreLater);
  a.equal(m.match(k, { ...q, refs: 2 }).status, 'fix'); a.match(at(m.match(k, { ...q, refs: 2 }), 'fix')[0], /3 referees/);
  a.equal(at(m.match(k, { ...q, ielts: 6 }), 'later').length, 1); const ok = m.match(k, { ...q, ielts: 7 }); a.equal(ok.scoreLater, false); a.equal(at(ok, 'later').length, 0); a.equal(m.match(k, { ...q, studied: 'native', studiedIn: 'Canada' }).scoreLater, false);
  const x = m.bookmarks([k], ['kaust'], q, now)[0], plan = makePlan(x, q, { from: '2027-01-01', done: [] }, '2027-01-01'), test = plan.steps.find(t => t.key === 'test'); a.ok(test.after && !test.by && !test.late && !plan.short); a.equal(plan.total, 7); a.equal(plan.ready, 6);
  a.equal(m.whatIf([k], q, { ielts: 7 }, now).opened.length, 0); a.equal(m.whatIf([k], { ...q, refs: 2 }, { refs: 3 }, now).opened.length, 1); a.match(m.reminders(x)[0].info, /Apply now, IELTS later/);
  const u = m.match({ ...k, englishTiming: 'unknown' }, q); a.equal(u.status, 'fix'); a.match(at(u, 'fix')[0], /Ask the school if you can send IELTS later\.$/); }
// The approved list of when the score is needed
{ const live = new Function(require('fs').readFileSync(__dirname + '/data.js', 'utf8') + ';return PROGRAMMES')(), of = id => live.find(s => s.id === id), by = t => live.filter(s => s.englishTiming === t).map(s => s.id).sort();
  a.deepEqual(by('enrol'), ['cam-mcf', 'kaust']); a.deepEqual(by('unknown'), ['aalborg', 'ams', 'bingen-env', 'master-mind']); a.deepEqual(by('none'), ['aims-cameroon']); a.equal(by('apply').length, 14); a.equal(of('em-eph').englishTiming, 'apply');
  const q = { nat: 'Nigeria', age: 24, level: 'master', field: 'computing', grade: 4.6, best: 5, pass: 1, studied: 'other', studiedIn: 'Nigeria', taught: true, years: 2, ielts: 0, toefl: 0, toefl6: 0, refs: 3, gre: false, ects: null, docs: { transcript: true, degree: true } };
  const c = m.match(of('cam-mcf'), q); a.equal(c.status, 'ask'); a.ok(c.scoreLater); a.match(c.checks.find(x => x.state === 'later').text, /LLM law course needs it when you apply/); a.equal(m.match(of('cam-mcf'), { ...q, ielts: 7.5 }).scoreLater, false);
  const n = m.match(of('aims-cameroon'), q); a.ok(n.noIelts); a.equal(n.english, 'No English test needed'); a.match(m.englishFor(of('helsinki'), q)[1], /26 January 2027/); a.match(m.englishFor(of('ams'), q)[1], /Ask the school if you can send IELTS later/); a.match(m.englishFor(of('em-globe'), q)[1], /4 January 2027/);
  const r = m.reminders(m.bookmarks([of('cam-mcf')], ['cam-mcf'], q, new Date(2027, 0, 1))[0]).map(x => x.info); a.match(r.find(x => /Application closes/.test(x)), /Apply now, IELTS later/); a.ok(!/IELTS later/.test(r.find(x => /IELTS score sent closes/.test(x)) || ''));
  const mail = require('./lib/mail.js').reminder({ email: 'a@example.com', unsub: 'x' }, [{ s: of('cam-mcf'), part: 'Application', days: 3 }, { s: of('dtu'), days: 7 }]); a.equal(mail.text.match(/IELTS later/g).length, 1); }

// The example student: only an exact copy counts, and the neutral rules never speak about the visitor
{ const { EXAMPLE, isExample } = require('./example.js'), ex = { v: { ...EXAMPLE }, touched: false, courses: [] };
  a.ok(isExample(ex)); a.ok(isExample({ ...ex, touched: true, picked: ['Germany'] })); for (const d of [null, {}, { v: {} }, { v: { ...EXAMPLE, grade: '3.3' } }, { v: { ...EXAMPLE, 'd-cv': true } }, { ...ex, courses: [{ title: 'Maths' }] }]) a.ok(!isExample(d));
  const { cleanDetails } = require('./lib/http.js'); a.ok(isExample(cleanDetails(ex))); a.equal(cleanDetails({ ...ex, sure: true }).sure, true); a.ok(!('sure' in cleanDetails({ ...ex, sure: 'x' })));
  for (const s of L) { const r = m.rulesOf(s); a.ok(r.length && r.every(x => x && !/undefined|NaN|\[object|null/.test(x)), s.id); a.ok(!/you have (it|enough|about|a )|Your grade is|Your English score|Your degree/i.test(r.filter(x => !(s.ask || []).includes(x)).join(' ')), s.id); a.ok(m.englishShort(s)); }
  a.equal(m.match(L.find(s => s.rules.work && !s.rules.nat), { ...p, years: null }).checks.find(c => /hours of work/.test(c.text)).state, 'ask'); }
// Two-step scholarships: an old “I applied” counts as step 1 only, until the student confirms
{ const a = require('assert'), m = require('./match.js'), { due } = require('./lib/due.js'), { PROGRAMMES, WORLD } = require('./data.js');
  for (const s of PROGRAMMES.filter(s => s.steps)) { const last = s.steps.at(-1), n = s.steps.length, all = [...Array(n - 1).keys()].map(i => 's' + i);
    a.equal(m.halfSent(s, ['send']), !last.optional, s.id); a.equal(m.halfSent(s, [...all, 'send']), false); a.equal(m.halfSent(s, ['s0']), false);
    const on = new Date(`${last.closes}T00:00`), ids = d => due([s.id], on, { [s.id]: { done: d } }).map(x => x.part);
    a.deepEqual(ids(['send']), last.optional ? [] : [last.name], s.id + ' keeps its reminder'); a.deepEqual(ids([...all, 'send']), [], s.id + ' no reminder once both are sent'); }
  const one = PROGRAMMES.find(s => s.id === 'hbku'); a.equal(m.halfSent(one, ['send']), false); a.deepEqual(due(['hbku'], new Date('2027-02-01T00:00'), { hbku: { done: ['send'] } }), []);
  a.ok(WORLD.includes('Yemen')); }
