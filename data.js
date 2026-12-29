// The scholarship database. Add a school by copying one entry.
// Leave a rule out when you do not know it, and say so in `ask`: the site shows it as "confirm".
// rules.german  worst German grade accepted (1.0 best, 4.0 pass). rules.soft: what happens below it
// rules.pct     minimum percentage (a number, or one per level)   rules.age  oldest age, per level
// rules.nat     nationalities accepted    rules.work  hours of work experience
// rules.eng     {ielts, toefl, moi: true|false|null, native, europe, waec:[nationalities], exempt:[nationalities]}
//               moi: an English proficiency letter from your university replaces the test. none: no test asked
// deadline      null when open but the closing date is unknown. Use `later` text instead when the round is closed
// rules.gre     'outside-europe' when needed for degrees earned outside Europe
const CHECKED = '29 December 2026';
const SI = ['Armenia','Azerbaijan','Bangladesh','Belarus','Bolivia','Brazil','Colombia','Ecuador','Egypt','Ethiopia','Georgia','Guatemala','Indonesia','Iraq','Jordan','Kenya','Liberia','Malaysia','Mexico','Moldova','Morocco','Nigeria','Peru','Philippines','Rwanda','Senegal','South Africa','Tanzania','Thailand','Uganda','Ukraine','Uzbekistan','Vietnam','Zambia'];
const EM = 'https://erasmus-plus.ec.europa.eu/opportunities/individuals/students/erasmus-mundus-joint-masters';
const GREAT = 'https://study-uk.britishcouncil.org/scholarships-funding/great-scholarships/';
const WA = ['Nigeria','Ghana','Sierra Leone','Gambia','Liberia'];
const em = (id, name, deadline, fields, x = {}) => ({ id, name, uni: 'Erasmus Mundus', country: 'Europe (several countries)', region: 'Erasmus Mundus', levels: ['master'], fields, deadline, dateNote: x.dateNote,
  funded: true, money: 'Erasmus Mundus scholarship', rules: x.eng ? { eng: x.eng } : {}, docs: ['transcript','degree'], ask: x.ask || ['Check the grade rule' + (x.eng ? '.' : ' and which English proof is accepted.')], notes: x.notes, url: x.url || EM, official: x.official });
const great = (id, uni, region, slug, deadline, nat, eng, note) => ({
  id, name: 'GREAT Scholarship', uni, country: 'United Kingdom', region, levels: ['master'], deadline, funded: true,
  money: '£10,000 or more towards tuition', rules: { nat, eng }, docs: ['transcript','degree'],
  ask: ['You need a course offer from the university. Check its grade requirement for your course.', ...(note ? [note] : [])],
  url: GREAT + slug, official: true });

const PROGRAMMES = [
 { id:'passau-cs', name:'MSc Computer Science', uni:'University of Passau', country:'Germany', region:'Bavaria', levels:['master'], fields:['computing'],
   deadline:'2027-05-31', opens:'2027-04-15', money:'No tuition fee. You pay a semester fee', rules:{german:2.7, soft:'Below 2.7 you can still apply if you were in the best 70% of your graduating class.', eng:{ielts:5.5,toefl:72,level:'B2',moi:true}}, docs:['transcript','degree'],
   notes:['Your degree needs a computer science share of about 110 ECTS.','German A1 is required, and you can finish it in your first year.'], url:'https://www.uni-passau.de/en/msc-computer-science', official:true },
 { id:'saarland-cs', name:'MSc Computer Science, or Data Science and AI', uni:'Saarland University', country:'Germany', region:'Saarland', levels:['master'], fields:['computing'],
   deadline:'2027-05-15', money:'No scholarship confirmed', rules:{pct:75, eng:{ielts:7,toefl:95,moi:false,native:true}, gre:'outside-europe'}, docs:['transcript','degree','cv','motivation'],
   ask:['The guide also asks for a top 10% class ranking.'], url:'https://saarland-informatics-campus.de/en/studium-studies/master-english/application-guide/', official:true },
 { id:'siegen-mech', name:'MSc Mechatronics', uni:'University of Siegen', country:'Germany', region:'North Rhine-Westphalia', levels:['master'], fields:['engineering'],
   deadline:'2027-04-30', opens:'2027-01-01', money:'No scholarship confirmed', rules:{german:2.7, eng:{ielts:5.5,toefl:72,level:'B2',moi:null}}, docs:['transcript','degree'],
   url:'https://www.uni-siegen.de/en/study/master/mechatronics', official:true },
 { id:'kassel-ages', name:'MSc Agriculture, Ecology and Societies', uni:'University of Kassel', country:'Germany', region:'Hesse', levels:['master'], fields:['environment','business','social','humanities'],
   deadline:'2027-03-01', opens:'2026-12-01', money:'No scholarship confirmed', rules:{german:2.4, soft:'Below 2.4 you go through a selection interview.', eng:{ielts:5.5,toefl:72,level:'B2',moi:true}}, docs:['transcript','degree','motivation'],
   notes:['Still studying? You can apply once you have 80% of your credits.'], url:'https://www2.daad.de/deutschland/studienangebote/international-programmes/en/detail/8543/', official:true },
 { id:'kiel-env', name:'MSc Environmental Management', uni:'Kiel University', country:'Germany', region:'Schleswig-Holstein', levels:['master'], fields:['environment'],
   deadline:'2027-07-15', money:'No scholarship confirmed', rules:{}, docs:['transcript','degree'], ask:['Minimum grade and English proof were not confirmed.'],
   url:'https://www.daad.de/en/studying-in-germany/universities/all-degree-programmes/detail/kiel-university-environmental-management-w7795/?hec-id=w7795', official:true },
 { id:'bingen-env', name:'MSc Environmental Sustainability', uni:'TH Bingen', country:'Germany', region:'Rhineland-Palatinate', levels:['master'], fields:['environment'],
   deadline:'2027-02-01', dateNote:'Closes in February. The exact day was not confirmed, so 1 February is used here.', money:'No scholarship confirmed', rules:{}, docs:['transcript','degree'], ask:['Minimum grade and English proof were not confirmed.'],
   url:'https://www.daad.de/en/studying-in-germany/universities/all-degree-programmes/detail/technische-hochschule-bingen-environmental-sustainability-w65656/?hec-id=w65656', official:true },

 { id:'hungary', name:'Stipendium Hungaricum', uni:'Universities across Hungary', country:'Hungary', region:'Nationwide', levels:['bachelor','master'],
   deadline:'2027-01-15', dateNote:'News pages say this was extended to 1 February. The official call still says 15 January, so plan for that.', funded:true, money:'Government scholarship', rules:{}, docs:['transcript','degree','motivation','passport'],
   ask:['Your country must be a sending partner and nominate you.','You upload English proof at the level your chosen university sets.'], notes:['No recommendation letter is needed.'], url:'https://stipendiumhungaricum.hu/apply/', official:true },
 { id:'sweden-si', name:'SI Scholarship for Global Professionals', uni:'Swedish Institute', country:'Sweden', region:'Nationwide', levels:['master'], fields:['social','health','business','computing','engineering','science','environment'],
   deadline:'2027-01-15', dateNote:'This is the deadline for the master’s application. The scholarship form follows in February.', funded:true, money:'Full scholarship plus travel grant', rules:{nat:SI, work:3000, eng:{moi:null, exempt:['Nigeria','Ghana','Kenya','Ethiopia','Botswana','Gambia','Eritrea'], exemptText:'Sweden accepts a bachelor’s degree from your country as English proof.'}}, docs:['transcript','degree'],
   ask:['You must show leadership experience.','Your programme must be on the official eligible list.'], url:'https://si.se/en/apply/scholarships/swedish-institute-scholarships-for-global-professionals/', official:true },
 { id:'turkiye', name:'Türkiye Scholarships', uni:'Universities across Türkiye', country:'Türkiye', region:'Nationwide', levels:['bachelor','master','phd'],
   deadline:'2027-02-20', opens:'2027-01-10', dateNote:'The official site says 10 January to 20 February every year. The 2027 call was not yet published.', funded:true, money:'Government scholarship', rules:{pct:{bachelor:70,master:75,phd:75}, pctHealth:90, age:{bachelor:20,master:29,phd:34}}, docs:['transcript','degree','passport'],
   ask:['Check that your nationality and programme are open this year.'], url:'https://www.turkiyeburslari.gov.tr/', official:true },

 { id:'em-globe', name:'GLOBE: Global Change Ecology and Biodiversity', uni:'Erasmus Mundus', country:'Europe (several countries)', region:'Erasmus Mundus', levels:['master'], fields:['environment','science'],
   deadline:'2027-01-04', funded:true, money:'Erasmus Mundus scholarship', rules:{}, docs:[], ask:['An English-taught degree does not automatically replace a test. Check the language page.'], notes:['Stage 1 needs no document uploads.'], url:EM },
 { id:'em-ediss', name:'EDISS: Data-intensive Intelligent Software Systems', uni:'Erasmus Mundus', country:'Europe (several countries)', region:'Erasmus Mundus', levels:['master'], fields:['computing'],
   deadline:'2027-01-12', dateNote:'Closes at 15:00 Helsinki time. Attachments can be updated until 19 January.', funded:true, money:'Erasmus Mundus scholarship', rules:{eng:{ielts:6.5,toefl:93,moi:false,native:true,europe:true}}, docs:['transcript','degree'], url:'https://www.master-ediss.eu/application-process/', official:true },
 { id:'em-euroculture', name:'Euroculture', uni:'Erasmus Mundus', country:'Europe (several countries)', region:'Erasmus Mundus', levels:['master'], fields:['humanities','social'],
   deadline:'2027-01-15', funded:true, money:'Erasmus Mundus scholarship', rules:{eng:{moi:true}}, docs:['transcript','degree'], ask:['Minimum grade was not confirmed.'], url:'https://www.euroculturemaster.eu/application-procedure', official:true },
 { id:'em-resco', name:'RESCO: Renewable Energy and Sustainable Construction', uni:'Erasmus Mundus', country:'Europe (several countries)', region:'Erasmus Mundus', levels:['master'], fields:['engineering'],
   deadline:'2027-02-01', dateNote:'One listing says 28 February. Plan for the earlier date.', funded:true, money:'€1,400 a month and tuition covered', rules:{eng:{moi:true}}, docs:['transcript','degree'], ask:['Check which bachelor’s degrees are accepted.'], url:'https://resco-master.eu/' },
 { id:'em-globed', name:'GLOBED: Education Policies for Global Development', uni:'Erasmus Mundus', country:'Europe (several countries)', region:'Erasmus Mundus', levels:['master'], fields:['education','social'],
   deadline:'2027-02-12', opens:'2027-01-12', funded:true, money:'€1,400 a month', rules:{eng:{ielts:7,moi:null}}, docs:['transcript','degree','passport','cv','motivation','referees'], ask:['Check the grade rule.'], notes:['Some people can use a declaration in place of an English certificate.','Use a Europass CV and a one-page letter.'], url:'https://globed.eu/how-to-apply/' },

 great('great-kent','University of Kent','Kent, England','university-kent','2027-04-23',['Ghana','Kenya','Nigeria','Pakistan','Thailand','Türkiye'],{moi:null,native:true,waec:['Nigeria']}),
 great('great-soton','University of Southampton','Hampshire, England','university-southampton','2027-04-30',['Indonesia','Nigeria','United States'],{moi:null,waec:WA}),
 great('great-shu','Sheffield Hallam University','Yorkshire, England','sheffield-hallam-university','2027-05-31',['Pakistan','Nigeria'],{ielts:6,moi:null,waec:WA}),
 great('great-aru','Anglia Ruskin University','Cambridgeshire, England','anglia-ruskin-university','2027-04-30',['Egypt','Mexico','Nigeria'],undefined,'Nigerian applicants are limited to certain MSc courses.'),
 great('great-nott','University of Nottingham','Nottinghamshire, England','university-nottingham','2027-05-05',['Bangladesh','Ghana','Greece','Mexico'],{moi:null,waec:WA}),
 great('great-glasgow','University of Glasgow','Scotland','university-glasgow','2027-04-30',['Bangladesh','Pakistan','Vietnam']),
 great('great-cranfield','Cranfield University','Bedfordshire, England','cranfield-university','2027-05-17',['Bangladesh','Kenya','Türkiye']),
 great('great-brunel','Brunel University of London','London, England','brunel-university-london','2027-04-30',['India','Indonesia']),
 great('great-bristol','University of Bristol','Bristol, England','university-bristol','2027-03-19',['India','Malaysia','United States']),
 { id:'sheffield-pg', name:'International Postgraduate Scholarship', uni:'University of Sheffield', country:'United Kingdom', region:'Yorkshire, England', levels:['master'],
   deadline:'2027-07-06', dateNote:'You must accept your offer by this date.', funded:true, money:'£7,000 off tuition, given automatically', rules:{nat:['India','Indonesia','Japan','Kenya','Nigeria','South Korea','Taiwan','Thailand','Türkiye','Vietnam','United States'], eng:{ielts:6.5,moi:false,native:true,waec:['Nigeria']}}, docs:['transcript','degree'],
   ask:['You need a course offer. Check the grade for your course.'], url:'https://sheffield.ac.uk/international/fees-and-funding/scholarships/postgraduate/2027', official:true },
 { id:'bristol-tb', name:'Think Big Scholarship', uni:'University of Bristol', country:'United Kingdom', region:'Bristol, England', levels:['master'],
   deadline:'2027-03-19', funded:true, money:'£3,000 to £26,000 off first-year tuition', rules:{}, docs:['transcript','degree'],
   ask:['Apply for a course first. You need an offer by 8 April 2027.','Check the grade and English level for your course.'], url:'https://www.bristol.ac.uk/students/support/finances/scholarships/think-big-scholarships/', official:true },

 { id:'uci-mcs', name:'Master of Computer Science', uni:'University of California, Irvine', country:'United States', region:'California', levels:['master'], fields:['computing'],
   deadline:'2027-01-15', money:'No scholarship confirmed', rules:{gre:false}, docs:['transcript','degree'], ask:['Minimum grade and English waiver rules were not confirmed.'], url:'https://mcs.ics.uci.edu/how-to-apply/', official:true },
 { id:'ufl-ai', name:'MS in AI Systems', uni:'University of Florida', country:'United States', region:'Florida', levels:['master'], fields:['computing','engineering'],
   deadline:'2027-01-31', money:'No scholarship confirmed', rules:{pct:75, pctText:'3.0 out of 4.0', gre:false, eng:{ielts:6,toefl:80,moi:null,exempt:['Nigeria','Philippines','Singapore','United Kingdom']}}, docs:['transcript','degree'], url:'https://msais.eng.ufl.edu/admission-requirements-deadlines/', official:true },
 { id:'pace-cs', name:'MS Computer Science', uni:'Pace University', country:'United States', region:'New York', levels:['master'], fields:['computing'],
   deadline:'2027-06-01', money:'No scholarship confirmed', rules:{gre:false}, docs:['transcript','degree'], ask:['GRE is needed if your bachelor’s took three years.','Minimum grade and English proof were not confirmed.'], url:'https://www.pace.edu/' },
 { id:'guelph-cs', name:'MSc Computer Science', uni:'University of Guelph', country:'Canada', region:'Ontario', levels:['master'], fields:['computing'],
   deadline:'2027-03-01', dateNote:'The university page also shows 1 August. Plan for the earlier date.', money:'No scholarship confirmed', rules:{gre:false}, docs:['transcript','degree'], ask:['Minimum grade and English proof were not confirmed.'], url:'https://www.uoguelph.ca/programs/msc-computer-science', official:true },

 // Added: Germany and Italy, where an English proficiency letter can replace IELTS
 { id:'bremen-space', name:'MSc Space Engineering', uni:'University of Bremen', country:'Germany', region:'Bremen', levels:['master'], fields:['engineering'],
   deadline:'2027-04-30', opens:'2027-03-01', dateNote:'Dates come from the last cycle. Confirm the 2027 dates.', money:'No scholarship confirmed', rules:{eng:{ielts:7,toefl:95,level:'C1',moi:true}}, docs:['transcript','degree'], ask:['Minimum grade was not confirmed.'], url:'https://www.uni-bremen.de/en/master/master-programs', official:true },
 { id:'bremen-math', name:'MSc Mathematics', uni:'University of Bremen', country:'Germany', region:'Bremen', levels:['master'], fields:['science'],
   deadline:'2027-04-30', opens:'2027-03-01', dateNote:'Dates come from the last cycle. Confirm the 2027 dates.', money:'No scholarship confirmed', rules:{eng:{ielts:5.5,toefl:72,level:'B2',moi:true}}, docs:['transcript','degree'], ask:['Minimum grade was not confirmed.'], url:'https://www.uni-bremen.de/en/master/master-programs', official:true },
 { id:'bayreuth-food', name:'MSc Global Food, Nutrition and Health', uni:'University of Bayreuth', country:'Germany', region:'Bavaria', levels:['master'], fields:['health','environment'],
   deadline:'2027-06-15', opens:'2027-03-01', dateNote:'You also need a uni-assist document (VPD). Ask for it 6 to 8 weeks earlier.', money:'No scholarship confirmed', rules:{german:2.5, eng:{ielts:7,toefl:95,level:'C1',moi:true}}, docs:['transcript','degree'], ask:['Bayreuth generally accepts the English letter. Confirm it for this course.'], url:'https://www.globalfood.uni-bayreuth.de/en/application/index.html', official:true },
 { id:'pavia-finance', name:'Master’s in Finance', uni:'University of Pavia', country:'Italy', region:'Lombardy', levels:['master'], fields:['business'],
   deadline:'2027-01-20', dateNote:'A later call closes on 22 March, but applicants abroad are only considered if seats remain.', money:'No scholarship confirmed', rules:{eng:{ielts:5.5,toefl:72,level:'B2',moi:true}}, docs:['transcript','degree'], ask:['Minimum grade was not confirmed.'], url:'https://apply.unipv.eu/en_GB/courses/course/163-masters-degree-finance', official:true },
 { id:'pavia-auto', name:'Master’s in Industrial Automation Engineering', uni:'University of Pavia', country:'Italy', region:'Lombardy', levels:['master'], fields:['engineering','computing'],
   deadline:'2027-01-20', dateNote:'A later call closes on 22 March, but applicants abroad are only considered if seats remain.', money:'No scholarship confirmed', rules:{eng:{ielts:5.5,toefl:72,level:'B2',moi:null}}, docs:['transcript','degree'], ask:['Minimum grade was not confirmed.'], url:'https://apply.unipv.eu/en_GB/courses/course/38-masters-degree-industrial-automation-engineering', official:true },
 { id:'genoa', name:'English-taught master’s degrees', uni:'University of Genoa', country:'Italy', region:'Liguria', levels:['master'],
   deadline:null, dateNote:'Applications opened on 14 December 2026. We could not confirm the closing date, so apply early.', money:'No scholarship confirmed. The application costs €30', rules:{eng:{ielts:5.5,toefl:72,level:'B2',moi:true}}, docs:['transcript','degree'], ask:['Check that your course is offered in English, and its grade rule.'], url:'https://unige.it/en/internazionale/iscrizioni-internazionali/unigeapply', official:true },

 // Added: more Erasmus Mundus
 em('em-eph','Europubhealth+: European Public Health','2027-01-08',['health']),
 em('em-steps','STEPS: Transport and Electric Power Engineering','2027-01-15',['engineering']),
 em('em-fipdes','FIPDes: Food Innovation and Product Design','2027-01-25',['environment','science','engineering'],{url:'https://fipdes.eu/', ask:['A recognised test such as IELTS or TOEFL is asked for. No waiver was found.']}),
 em('em-glodep','GLODEP: Development Policy','2027-01-31',['social','business'],{url:'https://glodep.eu/', eng:{ielts:6.5,moi:true}, dateNote:'The English rule comes from an older application guide.'}),
 em('em-biopham','BIOPHAM: Biopharmaceuticals','2027-02-01',['health','science']),
 em('em-cne','CNE: Chemical Nano-Engineering','2027-02-15',['science','engineering']),
 em('em-maia','MAIA: Medical Imaging and Applications','2027-02-19',['computing','engineering','health'],{url:'https://maiamaster.udg.edu/admission/faqs/', eng:{ielts:5.5,toefl:72,level:'B2',moi:true}, official:true}),
 em('em-egei','EGEI: Economics of Globalisation and European Integration','2027-02-28',['business']),
 em('em-cyberus','CYBERUS: Cybersecurity','2027-03-31',['computing'],{url:'https://master-cyberus.eu/faq', eng:{ielts:5.5,moi:null}, notes:['Citizens of some countries can use their passport instead of a test.']}),
 em('em-tropimundo','TROPIMUNDO: Tropical Biodiversity','2027-04-30',['environment','science']),

 // Added: DAAD and Commonwealth. later = this round is closed or not open yet
 { id:'daad-hsp', name:'DAAD Helmut Schmidt Programme', uni:'Public policy master’s across Germany', country:'Germany', region:'Nationwide', levels:['master'], fields:['social','business','law'],
   deadline:'2027-07-31', opens:'2027-06-01', dateNote:'It opens on 1 June and closes on 31 July each year. This round would be for study starting in 2028.', funded:true, money:'DAAD scholarship', rules:{}, docs:['transcript','degree','cv','motivation'],
   ask:['You need grades in the top third.','Your last degree must be less than six years old.','English rules differ by course, and some ask for C1.'], url:'https://static.daad.de/media/daad_de/pdfs_nicht_barrierefrei/in-deutschland-studieren-forschen-lehren/daad_helmut_schmidt_programme_current_announcement.pdf', official:true },
 { id:'daad-epos-bochum', name:'DAAD EPOS: MA Development Management', uni:'Ruhr University Bochum', country:'Germany', region:'North Rhine-Westphalia', levels:['master'], fields:['social','business'],
   deadline:'2027-09-30', dateNote:'For study starting in 2028. Without the scholarship you can apply until 31 December.', funded:true, money:'DAAD scholarship, €992 a month', rules:{work:3600}, docs:['transcript','degree','cv','motivation'],
   ask:['You must come from an eligible developing country.','English rule not confirmed.'], url:'https://www2.daad.de/deutschland/studienangebote/international-programmes/en/detail/3848/', official:true },
 { id:'daad-epos', name:'DAAD EPOS: Development-Related Courses', uni:'Many universities in Germany', country:'Germany', region:'Nationwide', levels:['master'], fields:['engineering','environment','health','social','business','education','science'],
   later:'Most courses close between August and December. Each course sets its own date.', funded:true, money:'€992 a month', rules:{work:3600}, docs:['transcript','degree','cv','motivation'],
   ask:['You must come from an eligible developing country.','Your last degree should be less than six years old.','Each course sets its own English rule.'], url:'https://static.daad.de/media/daad_de/pdfs_nicht_barrierefrei/in-deutschland-studieren-forschen-lehren/deadlines_2027_28.pdf', official:true },
 { id:'daad-study', name:'DAAD Study Scholarships, all subjects', uni:'Any university in Germany', country:'Germany', region:'Nationwide', levels:['master'],
   later:'Applications normally open on 1 June. The closing date depends on your country, often August to November.', funded:true, money:'DAAD scholarship', rules:{}, docs:['transcript','degree','cv','motivation'],
   ask:['Your last degree should be less than six years old.','You must not have lived in Germany for more than 15 months.'], url:'https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database/', official:true },
 { id:'daad-phd', name:'DAAD Doctoral Research Grants', uni:'Any university in Germany', country:'Germany', region:'Nationwide', levels:['phd'],
   later:'The next round is expected to open on 1 June 2027. The closing date depends on your country.', funded:true, money:'€1,400 a month', rules:{}, docs:['transcript','degree','cv'],
   ask:['You normally need a master’s degree less than six years old.','You must not have lived in Germany for more than 15 months.'], url:'https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database/' },
 { id:'cw-shared', name:'Commonwealth Shared Scholarships', uni:'Universities across the UK', country:'United Kingdom', region:'Nationwide', levels:['master'],
   later:'The 2027 round closed in December 2026. Dates for the next round were not announced.', funded:true, money:'Commonwealth scholarship', rules:{eng:{none:true}}, docs:['transcript','degree'],
   ask:['You must be a citizen of an eligible Commonwealth country and live in one.','You need a 2:1 degree, or a 2:2 plus a relevant postgraduate qualification.'], url:'https://cscuk.fcdo.gov.uk/scholarships/commonwealth-shared-scholarships-applications/', official:true },
 { id:'cw-masters', name:'Commonwealth Master’s Scholarships', uni:'Universities across the UK', country:'United Kingdom', region:'Nationwide', levels:['master'],
   later:'The 2027 round ran from 8 September to 20 October 2026. Expect similar months next time.', funded:true, money:'Commonwealth scholarship', rules:{eng:{none:true}}, docs:['transcript','degree'],
   ask:['You must come from an eligible Commonwealth country.','Check the degree class needed.'], url:'https://cscuk.fcdo.gov.uk/scholarships/commonwealth-masters-scholarships/', official:true },
 { id:'cw-phd', name:'Commonwealth PhD Scholarships', uni:'Universities across the UK', country:'United Kingdom', region:'Nationwide', levels:['phd'],
   later:'The 2027 round is closed. Dates for the next round were not found.', funded:true, money:'Commonwealth scholarship', rules:{}, docs:['transcript','degree'],
   ask:['It is for least developed and vulnerable Commonwealth countries.'], url:'https://cscuk.fcdo.gov.uk/scholarships/commonwealth-phd-scholarships-for-least-developed-countries-and-vulnerable-states/', official:true },
 { id:'chevening', name:'Chevening Scholarship', uni:'Universities across the UK', country:'United Kingdom', region:'Nationwide', levels:['master'],
   later:'The 2027 round is closed and interviews start in March. Dates for the next round were not found.', funded:true, money:'UK government scholarship', rules:{work:2800}, docs:['transcript','degree'],
   ask:['Check that your country is eligible.','The work must come after your first degree.'], url:'https://www.chevening.org/scholarships/who-can-apply/', official:true },
];
