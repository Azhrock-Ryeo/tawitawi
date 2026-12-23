/* Everything about Tawi-Tawi that the e-services app shows: services, forms, places, sample people and records.
   app.js holds the screens and the process. To make the site for another LGU, this is the file to replace.

   Sample data: every fee, processing time and requirement below is a placeholder until the office confirms it.
   All people, reference numbers, receipts and staff emails are made up. */
window.LGU = (() => {
'use strict';

const TBC = 'Sample, to be confirmed';

/* ---------- services ---------- */
// [id, name, icon]
const CATS = [
  ['property', 'Property & Tax', 'peso'],
  ['health', 'Health', 'shield'],
  ['welfare', 'Social Welfare', 'heart'],
  ['educ', 'Education & Training', 'book'],
  ['help', 'Help Desk', 'msg'],
  ['resid', 'My account', 'id']
];

// [id, category, name, office, verified residents only, status, processing time, fee, form pattern, description, opens on]
// Patterns: A free assistance · B request with a document to download · C pay a bill · D certified record · E inquiry
const SV = [
  ['assess', 'property', 'Real Property Appraisal & Assessment', 'Provincial Assessor', 0, 'open', '5–10 working days', 'From ₱1,500', 'B', 'Appraisal and assessment of land and buildings by the Provincial Assessor.'],
  ['clearance', 'property', 'Real Property Tax Clearance', 'Provincial Treasurer', 0, 'open', '1–3 working days', '₱100', 'D', 'A clearance that the real property tax on a property is paid.'],
  ['tax', 'property', 'Local Tax Payment', 'Provincial Treasurer', 0, 'open', 'Real-time posting', 'Assessed dues', 'C', 'Look up your bill and pay your local taxes to the Provincial Treasurer’s Office.'],
  ['maip', 'health', 'Medical Assistance (MAIP)', 'Provincial Health Office', 1, 'open', 'Varies by case', 'Free', 'A', 'Medical Assistance to Indigent Patients, through the Public Assistance Help Desk.'],
  ['pwd', 'welfare', 'Unified PWD ID', 'PDAO', 1, 'open', 'Varies by case', 'Free', 'A', 'Apply for the Unified Persons with Disability ID.'],
  ['let', 'educ', 'Free LET Review', 'PESO', 0, 'open', 'Next review batch', 'Free', 'A', 'Sign up for the free 7-day face-to-face review for aspiring teachers.'],
  ['tvet', 'educ', 'TESD Scholarship and Free-TVET', 'PTESDC', 0, 'open', 'Next intake', 'Free', 'A', 'Apply for a TESD scholarship or a Free-TVET slot at the Provincial Training Center.'],
  ['ask', 'help', 'Ask the Public Assistance Help Desk', 'Public Assistance Help Desk', 0, 'open', '3 working days', 'Free', 'E', 'Ask about a provincial service: its steps, requirements and which office to go to.'],
  ['resid-app', 'resid', 'Resident Verification', 'Public Assistance Help Desk', 0, 'open', '1–3 days', 'Free', 'A', 'A one-time check that you live in Tawi-Tawi. It opens the services for residents only.']
].map(a => ({id: a[0], cat: a[1], name: a[2], dept: a[3], resid: !!a[4], status: a[5], time: a[6], fee: a[7], pat: a[8], desc: a[9], opens: a[10] || '', account: a[0] === 'resid-app'}));

// services a guest can use without an account
const GUEST_OK = ['ask'];
const REF = {assess: 'ASM', clearance: 'CLR', tax: 'TAX', maip: 'MAIP', pwd: 'PWD', let: 'LET', tvet: 'TVET', ask: 'ASK', 'resid-app': 'RES'};
// services that end with a document to download: [name on the document, number prefix]
const PERMITS = {assess: ['Notice of Assessment', 'NOA']};
// the bill in "Local Tax Payment"
const BILL = {label: 'Tax declaration or bill number', no: 'TD-2026-01187', amt: 3240.50, item: 'Real property tax · Residential lot', basic: 'Basic tax', second: 'Special Education Fund'};

/* ---------- forms ---------- */
const PROFILE_LEAD = 'Name and mobile come from your profile. Change them if this application is different.';
const DOC_LEAD = 'Choose saved files from your vault or upload new ones.';
const TERMS = 'I certify that the information I provide is true and correct. I understand that false statements may lead to denial of the application and legal action. I allow the Provincial Government of Tawi-Tawi to process my personal data for this application under the Data Privacy Act of 2012 (RA 10173).';
const TERMS_INQUIRY = 'Your details are used only to answer this inquiry and are protected under the Data Privacy Act of 2012 (RA 10173).';

const page = (id, title, lead, more) => ({id, kind: 'form', title, lead: lead || '', ...more});
const ask = (id, step, label, type, req, more) => ({id, step, label, type, req, help: '', ...more});
const fee = (id, label, amt, on) => ({id, label, amt, note: TBC, ...(on ? {on} : {})});
const ELIG = {id: 'elig', kind: 'elig', title: 'Eligibility', lead: ''};
const terms = (text, title) => ({id: 'terms', kind: 'terms', title: title || 'Terms', lead: '', text: text || TERMS});
const REVIEW = {id: 'review', kind: 'review', title: 'Review', lead: ''};
const PAY = {id: 'pay', kind: 'pay', title: 'Pay', lead: ''};
const details = lead => page('details', 'Details', lead || PROFILE_LEAD, {prof: true});
const docs = () => page('docs', 'Documents', DOC_LEAD);

const PERMIT_TYPES = ['A lot', 'A lot with a building'];
const FORMS = {
  assess: {
    steps: [
      {id: 'gen', kind: 'terms', title: 'General', lead: 'Read this before you start.', agree: 'I have read this and I agree.', text: `WHAT YOU NEED
• Valid ID of the owner.
• Title or deed of the property: land title, deed of sale or deed of donation.
• An authorization letter, if you are filing for the owner.

GOOD TO KNOW
• The assessor may visit the property before deciding.
• The evaluator may ask for more documents after checking your request.
• You pay only after your request is approved.

SAMPLE, TO BE CONFIRMED
The requirements, fees and processing time on this form are samples. The Provincial Government has not confirmed them yet.

` + TERMS},
      page('type', 'Request type'),
      details(),
      page('site', 'Property', 'Where the property is.'),
      docs(), REVIEW],
    fields: [
      ask('qt', 'type', 'What would you like to do?', 'choice', true, {opts: ['New assessment', 'Reassessment']}),
      ask('qp', 'type', 'What will be assessed?', 'choice', true, {opts: PERMIT_TYPES, help: 'The fee depends on this answer.'}),
      ask('q1', 'details', 'Tax Declaration No.', 'text', false, {ph: 'If the property has one'}),
      ask('q2', 'details', 'Kind of property', 'select', true, {opts: ['Residential', 'Agricultural', 'Commercial', 'Industrial', 'Others']}),
      ask('q3', 'details', 'Land area (sq. m.)', 'number', true, {h: 1, ph: 'e.g. 300'}),
      ask('q4', 'details', 'Date you got the property', 'date', true, {h: 1}),
      ask('q5', 'details', 'Anything else we should know?', 'textarea', false),
      ask('q6', 'site', 'Property address', 'addr', true, {local: 1}),
      ask('q8', 'site', 'Are you the owner?', 'yn', true),
      ask('q9', 'docs', 'Valid ID', 'doc', true),
      ask('q10', 'docs', 'Title or deed of the property', 'doc', true, {help: 'Land title, deed of sale or deed of donation.'}),
      ask('q11', 'docs', 'Authorization letter from the owner', 'doc', true, {if: ['q8', 'No'], help: 'A signed letter with a copy of the owner’s ID.'}),
      ask('q12', 'docs', 'Photo of the property', 'photo', false)],
    fees: [fee('p0', 'Filing fee', 500), fee('p1', 'Appraisal fee, lot', 1000, ['qp', PERMIT_TYPES[0]]), fee('p2', 'Appraisal fee, lot with a building', 5000, ['qp', PERMIT_TYPES[1]])]
  },
  clearance: {
    steps: [page('type', 'Request type'), details('Use the owner’s name exactly as it appears on the tax declaration.'), docs(), REVIEW],
    fields: [
      ask('qt', 'type', 'What is the clearance for?', 'choice', true, {opts: ['For transfer of title', 'For a bank loan', 'For my records']}),
      ask('q1', 'details', 'Name of the property owner', 'text', true),
      ask('q2', 'details', 'Date of the latest tax payment', 'date', true, {h: 1}),
      ask('q3', 'details', 'Tax Declaration No.', 'text', true, {h: 1}),
      ask('q4', 'details', 'Kind of property', 'select', true, {opts: ['Residential', 'Agricultural', 'Commercial', 'Industrial', 'Others']}),
      ask('q5', 'docs', 'Valid ID', 'doc', true),
      ask('q7', 'docs', 'Latest real property tax receipt', 'doc', true),
      ask('q6', 'docs', 'Authorization letter', 'doc', false, {help: 'If you are filing for someone else.'})],
    fees: [fee('p1', 'Tax clearance fee', 100)]
  },
  tax: {steps: [PAY], fields: [], fees: []},
  maip: {
    steps: [ELIG, terms(), page('type', 'Assistance'), details(), docs(), REVIEW],
    fields: [
      ask('qt', 'type', 'What do you need help paying for?', 'choice', true, {opts: ['Hospital bill', 'Medicines', 'Laboratory tests', 'Other medical needs']}),
      ask('q1', 'details', 'Address', 'text', true),
      ask('q2', 'details', 'Name of the patient', 'text', true, {ph: 'Full name'}),
      ask('q3', 'details', 'Tell us about the patient’s condition', 'textarea', true),
      ask('q4', 'docs', 'Valid ID', 'doc', true),
      ask('q5', 'docs', 'Barangay certificate of indigency', 'doc', true),
      ask('q6', 'docs', 'Medical abstract, prescription or hospital bill', 'doc', false)],
    fees: []
  },
  pwd: {
    steps: [ELIG, terms(), details(), docs(), REVIEW],
    fields: [
      ask('q1', 'details', 'Address', 'text', true),
      ask('q2', 'details', 'Date of birth', 'date', true, {h: 1}),
      ask('q3', 'details', 'Old PWD ID number', 'text', false, {h: 1, ph: 'If you have one'}),
      ask('q4', 'details', 'Is this your first PWD ID?', 'yn', true),
      ask('q5', 'details', 'Do you need help going to the Capitol?', 'yn', true),
      ask('q6', 'docs', 'Medical certificate or proof of disability', 'doc', true),
      ask('q7', 'docs', 'Valid ID or birth certificate', 'doc', true),
      ask('q8', 'docs', 'Recent photo', 'photo', false)],
    fees: []
  },
  let: {
    steps: [terms(), page('type', 'Exam'), details(), docs(), REVIEW],
    fields: [
      ask('qt', 'type', 'Which exam will you take?', 'choice', true, {opts: ['LET Elementary', 'LET Secondary']}),
      ask('q1', 'details', 'Address', 'addr', true, {local: 1}),
      ask('q2', 'details', 'School you graduated from', 'text', true),
      ask('q3', 'details', 'Year you graduated', 'number', true, {h: 1}),
      ask('q4', 'details', 'Major or specialization', 'text', false, {h: 1}),
      ask('q5', 'docs', 'Valid ID', 'doc', true),
      ask('q6', 'docs', 'Transcript of records or diploma', 'doc', true)],
    fees: []
  },
  tvet: {
    steps: [terms(), page('type', 'Program'), details(), docs(), REVIEW],
    fields: [
      ask('qt', 'type', 'What are you applying for?', 'choice', true, {opts: ['TESD scholarship', 'Free-TVET slot']}),
      ask('q1', 'details', 'Address', 'addr', true, {local: 1}),
      ask('q2', 'details', 'Highest schooling finished', 'select', true, {opts: ['Elementary', 'High school', 'Senior high school', 'College', 'None of these']}),
      ask('q3', 'details', 'Trade or course you want', 'text', true),
      ask('q4', 'docs', 'Valid ID', 'doc', true),
      ask('q5', 'docs', 'Birth certificate', 'doc', false),
      ask('q6', 'docs', 'Recent photo', 'photo', false)],
    fees: []
  },
  ask: {
    steps: [terms(TERMS_INQUIRY, 'Privacy'), page('cat', 'Topic'), page('details', 'Your question', 'Be as specific as you can.'), REVIEW],
    fields: [
      ask('qt', 'cat', 'What is it about?', 'choice', true, {opts: ['Requirements', 'Fees', 'Processing time', 'Which office to go to', 'Feedback on a service']}),
      ask('q1', 'details', 'Service or office', 'text', true, {ph: 'e.g. PESO'}),
      ask('q2', 'details', 'Your question', 'textarea', true),
      ask('q3', 'details', 'Photo or document', 'doc', false)],
    fees: []
  },
  'resid-app': {
    steps: [ELIG, terms(), details(), docs(), REVIEW],
    fields: [
      ask('q1', 'details', 'Address', 'text', true),
      ask('q2', 'details', 'How long have you lived in Tawi-Tawi?', 'select', true, {opts: ['Less than 6 months', '6 months to 1 year', '1 to 5 years', 'More than 5 years', 'Since birth']}),
      ask('q3', 'docs', 'Valid ID', 'doc', true),
      ask('q4', 'docs', 'Proof of address', 'doc', false, {help: 'Barangay certificate or a bill in your name.'})],
    fees: []
  }
};


/* ---------- places ---------- */
/* Barangays of the 11 municipalities.
   Source: PSA Philippine Standard Geographic Code (30 June 2026), from geoph-lite 2.0.0, CC BY 4.0. */
const BRGY = {
  "Panglima Sugala": ["Balimbing Proper", "Batu-batu", "Bauno Garing", "Belatan Halu", "Buan", "Dungon", "Karaha", "Kulape", "Liyaburan", "Luuk Buntal", "Magsaggaw", "Malacca", "Parangan", "Sumangday", "Tabunan", "Tundon", "Tungbangkaw"],
  "Bongao": ["Bongao Poblacion", "Ipil", "Kamagong", "Karungdong", "Lagasan", "Lakit Lakit", "Lamion", "Lapid Lapid", "Lato Lato", "Luuk Pandan", "Luuk Tulay", "Malassa", "Mandulan", "Masantong", "Montay Montay", "Nalil", "Pababag", "Pag-asa", "Pagasinan", "Pagatpat", "Pahut", "Pakias", "Paniongan", "Pasiagan", "Sanga-sanga", "Silubog", "Simandagit", "Sumangat", "Tarawakan", "Tongsinah", "Tubig Basag", "Tubig Tanah", "Tubig-Boh", "Tubig-Mampallam", "Ungus-ungus"],
  "Mapun": ["Boki", "Duhul Batu", "Erok-erok", "Guppah", "Kompang", "Liyubud", "Lubbak Parang", "Lupa Pula", "Mahalo", "Pawan", "Sapa", "Sikub", "Tabulian", "Tanduan", "Umus Mataha"],
  "Simunul": ["Bagid*", "Bakong", "Doh-Tong", "Luuk Datan", "Manuk Mangkaw", "Maruwa", "Mongkay", "Pagasinan", "Panglima Mastul", "Sukah-Bulan", "Tampakan", "Timundon", "Tonggosong", "Tubig Indangan", "Ubol"],
  "Sitangkai": ["Datu Baguinda Putih", "Imam Sapie", "North Larap", "Panglima Alari", "Sipangkot", "Sitangkai Poblacion", "South Larap", "Tongmageng", "Tongusong"],
  "South Ubian": ["Babagan", "Bengkol", "Bintawlan", "Bohe", "Bubuan", "Bunay Bunay Center", "Bunay Bunay Lookan", "Bunay Bunay Tong", "East Talisay", "Lahad Dampong", "Laitan", "Lambi-lambian", "Laud", "Likud Dampong", "Likud Tabawan", "Nunuk", "Nusa", "Nusa-nusa", "Pampang", "Putat", "Sollogan", "Talisay", "Tampakan Dampong", "Tangngah", "Tinda-tindahan", "Tong Tampakan", "Tubig Dayang", "Tubig Dayang Center", "Tubig Dayang Riverside", "Tukkai", "Unas-unas"],
  "Tandubas": ["Baliungan", "Ballak", "Butun", "Himbah", "Kakoong", "Kalang-kalang", "Kepeng", "Lahay-lahay", "Naungan", "Salamat", "Sallangan", "Sapa", "Sibakloon", "Silantup", "Tandubato", "Tangngah", "Tapian", "Tapian Sukah", "Taruk", "Tongbangkaw"],
  "Turtle Islands": ["Likud Bakkao", "Taganak Poblacion"],
  "Languyan": ["Adnin", "Bakaw-bakaw", "Bakong", "Bas-bas Proper", "BasLikud", "Basnunuk", "Darussalam", "Jakarta", "Kalupag", "Kiniktal", "Languyan Proper", "Marang-marang", "Maraning", "Parang Pantay", "Sikullis", "Simalak", "Tubig Dakula", "Tuhog-tuhog", "Tumahubong", "Tumbagaan"],
  "Sapa-Sapa": ["Baldatal Islam", "Butun", "Dalo-dalo", "Kohec", "Lakit-lakit", "Latuan", "Look Natuh", "Lookan Banaran", "Lookan Latuan", "Malanta", "Mantabuan Tabunan", "Nunuk Likud Sikubong", "Palate Gadjaminah", "Pamasan", "Sapa-sapa", "Sapaat", "Sukah-sukah", "Tabunan Likud Sikubong", "Tangngah", "Tapian Bohe North", "Tapian Bohe South", "Tonggusong Banaran", "Tup-tup Banaran"],
  "Sibutu": ["Ambulong Sapal", "Datu Amilhamja Jaafar", "Hadji Imam Bidin", "Hadji Mohtar Sulayman", "Hadji Taha", "Imam Hadji Mohammad", "Ligayan", "Nunukan", "Sheik Makdum", "Sibutu", "Talisay", "Tandu Banak", "Taungoh", "Tongehat", "Tongsibalo", "Ungus-ungus"]
};
const OUTSIDE = 'Outside Tawi-Tawi';
// no map pin in this build
const TOWNS = {};
const MAP = {small: [], w: 340, h: 260, lon0: 0, lat0: 0, kx: 1, ky: 1, coast: ''};

/* ---------- contacts ---------- */
const CONTACT = {
  email: 'kasalitawitawi2019@gmail.com',
  emergency: 'If someone is in danger, call <b>911</b> now, or call the Capitol at <b>+63 966 273 2237</b>.',
  office: 'Provincial Capitol, Capitol Hills, Tubig Boh, Bongao, Tawi-Tawi. Office hours: Monday to Friday, 8:00 AM to 5:00 PM.'
};

/* ---------- sample people ---------- */
const person = o => ({first: '', last: '', email: '', mobile: '', bday: '1985-05-14', sex: 'Female', house: '12', street: 'Sampaguita St.', brgy: 'Bongao Poblacion', city: 'Bongao', work: 'no', occ: '', resid: {status: 'none', no: '', since: ''}, ...o});
const PEOPLE = {
  main: person({first: 'Amina', last: 'Salih', email: 'amina.salih@example.com', mobile: '0917 555 0110', bday: '1990-04-12', house: '24', street: 'Mabini St.', work: 'yes', occ: 'Teacher', resid: {status: 'verified', no: 'TWT-0421-8873', since: '2025-08-19'}}),
  fresh: {first: 'Yusop', last: 'Karim', email: 'yusop.karim@example.com', mobile: '0918 555 0142', bday: '1998-06-15', sex: 'Male', brgy: 'Tubig Indangan', city: 'Simunul'},
  register: person({first: 'Fatima', last: 'Jalil', bday: '1994-08-21', house: '15', street: 'Rizal St.', brgy: 'Lamion', resid: {}}),
  deskId: person({first: 'Josefa', last: 'Lim', bday: '1968-03-09', house: '8', street: 'Bonifacio St.', brgy: 'Kamagong', resid: {}}),
  walkNoPhone: person({first: 'Kalima', last: 'Abdul', bday: '1952-11-02', house: '41', street: 'Luna St.', temp: 1}),
  walkPay: person({first: 'Sitti', last: 'Omar', mobile: '0917 555 0121', temp: 1}),
  walkFix: person({first: 'Benjie', last: 'Flores', mobile: '0918 555 0177', sex: 'Male', bday: '1991-01-23', brgy: 'Lamion', temp: 1}),
  walkAccount: person({first: 'Hassan', last: 'Idris', mobile: '0917 555 0188', sex: 'Male', bday: '1989-07-30', email: 'hassan.idris@example.com', brgy: 'Kamagong'})
};
const EVALUATOR = 'Nadia Ismael';

/* ---------- sample records ---------- */
const seed = D => ({
  user: {...PEOPLE.main, resid: {...PEOPLE.main.resid}},
  apps: [
    {ref: 'ASM-2026-118204', svc: 'assess', title: 'Real Property Appraisal & Assessment — New assessment', status: 'payment', orig: 'FOR PAYMENT', fee: 1500, fees: [{label: 'Filing fee', amt: 500}, {label: 'Appraisal fee, lot', amt: 1000}], created: D(6), updated: D(1, 15), stage: 3, hist: [['submitted', D(6), 'You'], ['evaluation', D(5), 'Provincial Assessor', 'Documents complete.'], ['payment', D(1, 15), EVALUATOR + ' · Provincial Assessor Evaluator', 'Approved. Fee to pay: ₱1,500.00.']]},
    {ref: 'CLR-2026-044917', svc: 'clearance', title: 'Tax clearance — For transfer of title', status: 'returned', orig: 'RETURNED TO APPLICANT', fee: 0, created: D(9), updated: D(2, 11), stage: 2, remark: 'The scan of the tax receipt is unreadable. Please upload a clearer copy.',
      files: [{label: 'Valid ID', file: 'national-id.jpg', size: '640 KB'}, {label: 'Latest real property tax receipt', file: 'tax-receipt-scan.pdf', size: '3.1 MB'}],
      ans: [['What is the clearance for?', 'For transfer of title'], ['Name of the property owner', 'Amina Salih'], ['Tax Declaration No.', 'TD-2026-00771']],
      fix: [{label: 'Latest real property tax receipt', why: 'Blurry or hard to read', note: 'The scan of the tax receipt is unreadable. Please upload a clearer copy.'}], okd: ['Application form', 'Valid ID'],
      hist: [['submitted', D(9), 'You'], ['evaluation', D(8), 'Provincial Treasurer', 'Request checked.'], ['returned', D(2, 11), EVALUATOR + ' · Provincial Treasurer Evaluator', 'The scan of the tax receipt is unreadable. Please upload a clearer copy.']]},
    {ref: 'CLR-2026-772031', svc: 'clearance', title: 'Tax clearance — For my records', status: 'evaluation', orig: 'PROCESSING', fee: 100, created: D(3), updated: D(1, 9), stage: 0, hist: [['submitted', D(3), 'You'], ['evaluation', D(1, 9), 'Provincial Treasurer', 'Request is being processed.']]},
    {ref: 'ASK-2026-310558', svc: 'ask', title: 'Help Desk inquiry — Requirements', status: 'submitted', orig: 'RECEIVED', fee: 0, created: D(0, 8), updated: D(0, 8), stage: 0, hist: [['submitted', D(0, 8), 'You', 'Sent to the Public Assistance Help Desk.']]},
    {ref: 'TAX-2026-109812', svc: 'tax', title: 'Local tax payment — TD-2026-00984', status: 'completed', orig: 'PAID', fee: 2860.75, created: D(20), updated: D(20), stage: 5, or: 'eOR-2026-5521873', hist: [['submitted', D(20), 'You'], ['payment', D(20), 'System', 'Assessed dues ₱2,860.75'], ['completed', D(20), 'Provincial Treasurer', 'Paid via GCash. eOR issued instantly.']]},
    {ref: 'MAIP-2026-102210', svc: 'maip', title: 'Medical assistance — Hospital bill', status: 'draft', orig: 'SAVED AS DRAFT', fee: 0, created: D(4), updated: D(4), stage: 0, hist: [['draft', D(4), 'You', 'Saved as draft.']]}
  ],
  // applications from other people, for the staff views
  queue: [
    {ref: 'ASM-2026-151902', svc: 'assess', title: 'Real Property Appraisal & Assessment — Reassessment', who: 'Rahim Sali · Sample Realty', status: 'evaluation', stage: 1, sub: D(2), dept: 'Provincial Assessor', fee: 0},
    {ref: 'MAIP-2026-120145', svc: 'maip', title: 'Medical assistance — Medicines', who: 'Nur Hassan', status: 'evaluation', stage: 0, sub: D(4), dept: 'Provincial Health Office', fee: 0},
    {ref: 'CLR-2026-118377', svc: 'clearance', title: 'Tax clearance — For my records', who: 'Liza Ramos', status: 'evaluation', stage: 2, sub: D(1), dept: 'Provincial Treasurer', fee: 0},
    {ref: 'PWD-2026-145102', svc: 'pwd', title: 'Unified PWD ID', who: 'Hadja Sampang', status: 'evaluation', stage: 1, sub: D(5), dept: 'PDAO', fee: 0},
    {ref: 'CLR-2026-130441', svc: 'clearance', title: 'Tax clearance — For a bank loan', who: 'Pedro Bautista', status: 'evaluation', stage: 0, sub: D(7), dept: 'Provincial Treasurer', fee: 0}
  ],
  payq: [],
  receipts: [{or: 'eOR-2026-5521873', ref: 'TAX-2026-109812', what: 'Local tax payment — TD-2026-00984', amt: 2860.75, ch: 'GCash', date: D(20)}],
  cart: [],
  vault: [
    {id: 'v1', name: 'Resident verification slip', type: 'ID', status: 'verified', date: D(400), used: 6},
    {id: 'v2', name: 'National ID', type: 'ID', status: 'verified', date: D(210), used: 3},
    {id: 'v3', name: 'Barangay Clearance — Bongao Poblacion', type: 'Clearance', status: 'expiring', date: D(170), used: 2, exp: 'Jan 15, 2027'},
    {id: 'v4', name: 'Proof of Billing — Electric bill, Nov 2026', type: 'Proof of address', status: 'pending', date: D(3), used: 0}
  ],
  notifs: [
    {id: 1, t: 'payment', ttl: 'Your property assessment is ready for payment', body: 'Assessed fee ₱1,500.00. Pay online to release your notice of assessment.', ref: 'ASM-2026-118204', at: D(1, 15), read: false, ch: ['In-app', 'Email', 'SMS']},
    {id: 2, t: 'returned', ttl: 'Tax clearance request returned', body: 'The evaluator asked for a clearer copy of the tax receipt.', ref: 'CLR-2026-044917', at: D(2, 11), read: false, ch: ['In-app', 'Email', 'SMS']},
    {id: 3, t: 'info', ttl: 'Tax clearance request is being processed', body: 'The Provincial Treasurer has started processing your request.', ref: 'CLR-2026-772031', at: D(1, 9), read: true, ch: ['In-app', 'Email']},
    {id: 4, t: 'doc', ttl: 'Barangay Clearance expires soon', body: 'Renew it before Jan 15, 2027 to keep using it in applications.', at: D(2, 8), read: true, ch: ['In-app']}
  ],
  settings: {banner: 'Sample notice: Tawi-Tawi e-Services will be unavailable on Monday, Dec 28, 2026, 8:00–10:00 PM.', bannerOn: false},
  audit: [[D(0, 9), 'super.admin', 'Published the maintenance notice for Dec 28'], [D(1, 15), 'nadia.ismael', 'Approved ASM-2026-118204 for billing'], [D(2, 11), 'nadia.ismael', 'Asked to fix CLR-2026-044917'], [D(3, 16), 'dept.assessor', 'Updated the time limit for property assessments'], [D(4, 10), 'super.admin', 'Opened PWD ID applications']],
  users: [['Amina Salih', 'amina.salih@example.com', 'Citizen', 'Active'], ['Rahim Sali', 'rahim.sali@example.com', 'Citizen', 'Active'], ['Nur Hassan', 'nur.hassan@example.com', 'Citizen', 'Locked'], [EVALUATOR, 'evaluator03@example.com', 'Evaluator', 'Active'], ['PTO Cashier 01', 'cashier01@example.com', 'Cashier', 'Active']],
  dept: {name: 'Provincial Assessor', fields: [], fees: [], sla: [['Checking', 3]], evals: []},
  role: 'public', authed: false, guest: false
});

/* payments: [reference, payor, service, amount, channel, result, days ago, hour, note] */
const PAYMENTS = [
  ['CLR-2026-170412', 'Mark Reyes', 'clearance', 100, 'PesoNet', 'pay-verified', 0, 9, 'Matched to the Provincial Treasury bank statement.'],
  ['ASM-2026-149870', 'Sample Builders Supply', 'assess', 5500, 'InstaPay', 'pay-verified', 0, 11, ''],
  ['CLR-2026-117905', 'Grace Lim', 'clearance', 100, 'PesoNet', 'pay-rejected', 0, 14, 'Amount on the proof (₱10.00) does not match the assessed fee (₱100.00).'],
  ['TAX-2026-109340', 'Carlos Mendoza', 'tax', 6210.4, 'GCash', 'pay-online', 1, 8, ''],
  ['TAX-2026-144120', 'Sample Hardware', 'tax', 14880, 'PesoNet', 'pay-verified', 1, 10, ''],
  ['ASM-2026-130102', 'Omar Tahil', 'assess', 1500, 'Over-the-counter deposit', 'pay-rejected', 1, 15, 'Deposit slip is unreadable. Please upload a clearer photo.'],
  ['CLR-2026-169981', 'Joy Santos', 'clearance', 100, 'Maya', 'pay-online', 2, 13, ''],
  ['CLR-2026-149001', 'Rosita Tan', 'clearance', 100, 'PesoNet', 'pay-verified', 3, 9, ''],
  ['TAX-2026-117511', 'Nilo Garcia', 'tax', 1980.25, 'Card', 'pay-online', 3, 16, '']
];
/* evaluator decisions: [reference, title, applicant, service, result, days ago, hour, note] */
const DECISIONS = [
  ['ASM-2026-150980', 'Real Property Appraisal & Assessment — New assessment', 'Omar Tahil', 'assess', 'ev-approve', 0, 10, 'All documents complete. Fee ₱1,500.00.'],
  ['CLR-2026-118020', 'Tax clearance — For a bank loan', 'Ella Navarro', 'clearance', 'ev-approve', 0, 11, 'Approved for billing. Fee ₱100.00.'],
  ['MAIP-2026-119877', 'Medical assistance — Hospital bill', 'Ben Ocampo', 'maip', 'ev-return', 0, 13, 'The hospital bill has no date. Please upload a complete copy.'],
  ['PWD-2026-150544', 'Unified PWD ID', 'Halima Asid', 'pwd', 'ev-approve', 1, 9, 'Requirements complete.'],
  ['ASM-2026-130288', 'Real Property Appraisal & Assessment — New assessment', 'Rey Aquino', 'assess', 'ev-deny', 1, 15, 'The property is already assessed under another declaration.'],
  ['CLR-2026-117760', 'Tax clearance — For my records', 'Jun Alih', 'clearance', 'ev-approve', 2, 10, '']
];
/* the signed-in citizen's own payments: [reference, title, service, amount, channel, result, days ago, hour, receipt, note] */
const OWN_PAYMENTS = [
  ['TAX-2026-109812', 'Local tax payment — TD-2026-00984', 'tax', 2860.75, 'GCash', 'pay-online', 20, 10, 'eOR-2026-5521873', ''],
  ['CLR-2026-165110', 'Tax clearance — For transfer of title', 'clearance', 100, 'PesoNet', 'pay-rejected', 9, 14, '', 'Bank reference not found in the Provincial Treasury bank statement.'],
  ['CLR-2026-165110', 'Tax clearance — For transfer of title', 'clearance', 100, 'Maya', 'pay-online', 9, 16, 'eOR-2026-5490217', '']
];
/* bank transfers waiting for the cashier */
const TRANSFERS = D => [
  {ref: 'CLR-2026-171880', who: 'Ana Villanueva', svc: 'clearance', title: 'Tax clearance — For my records', amt: 100, paid: 100, ch: 'PesoNet', sub: D(1, 13), proof: 'pesonet-ref-88213.pdf', bank: 'PN88213405', acct: 'BPI •••• 2291'},
  {ref: 'ASM-2026-150113', who: 'Sample Realty', svc: 'assess', title: 'Real Property Appraisal & Assessment — Reassessment', amt: 5500, paid: 5500, ch: 'PesoNet', sub: D(2, 10), proof: 'bank-transfer-0927.png', bank: 'PN88190277', acct: 'BDO •••• 7710'},
  {ref: 'CLR-2026-118455', who: 'Rosa Dimaculangan', svc: 'clearance', title: 'Tax clearance — For a bank loan', amt: 100, paid: 50, ch: 'InstaPay', sub: D(0, 8), proof: 'instapay-receipt.jpg', bank: 'IP33019872', acct: 'GoTyme •••• 0451'},
  {ref: 'TAX-2026-145230', who: 'Sample Trading Corp.', svc: 'tax', title: 'Local tax payment — TD-2026-01045', amt: 9875.6, paid: 9875.6, ch: 'Over-the-counter deposit', sub: D(0, 10), proof: 'deposit-slip-landbank.jpg', bank: 'LBP-OTC-552180', acct: 'Landbank deposit'}
];
const UNMATCHED = D => ({ref: 'CLR-2026-130377', who: 'Danilo Perez', svc: 'clearance', title: 'Tax clearance — For a bank loan', amt: 100, paid: 100, ch: 'PesoNet', sub: D(1, 15), proof: 'transfer-screenshot.png', bank: 'PN-UNKNOWN-77', acct: 'Metrobank •••• 8832', nf: true});
/* someone with a code who will pay at the Capitol */
const COUNTER = D => ({code: 'PAY-20418', who: 'Omar Tahil', at: D(0, 9), items: [{ref: 'ASM-2026-150980', svc: 'assess', title: 'Real Property Appraisal & Assessment — New assessment', amt: 1500}, {ref: 'CLR-2026-119412', svc: 'clearance', title: 'Tax clearance — For my records', amt: 100}]});

/* walk-in applications: who, reference, service, title, plus what differs from a new filing */
const WALKINS = [
  {who: 'walkNoPhone', state: 'done', ref: 'ASM-2026-204417', svc: 'assess', title: 'Real Property Appraisal & Assessment — New assessment', fees: [{label: 'Filing fee', amt: 500}, {label: 'Appraisal fee, lot', amt: 1000}], or: 'eOR-2026-5510442', permit: 'NOA-2026-40218',
    ans: [['What would you like to do?', 'New assessment'], ['What will be assessed?', PERMIT_TYPES[0]], ['Full name', ''], ['Mobile', ''], ['Kind of property', 'Residential'], ['Land area (sq. m.)', '300']], files: [{label: 'Valid ID', file: 'senior-id.jpg', size: '700 KB'}]},
  {who: 'walkPay', state: 'pay', ref: 'CLR-2026-310552', svc: 'clearance', title: 'Tax clearance — For my records', fees: [{label: 'Tax clearance fee', amt: 100}],
    ans: [['What is the clearance for?', 'For my records'], ['Full name', ''], ['Mobile', ''], ['Tax Declaration No.', 'TD-2026-00912']], files: [{label: 'Valid ID', file: 'national-id.jpg', size: '540 KB'}]},
  {who: 'walkFix', state: 'fix', ref: 'CLR-2026-310617', svc: 'clearance', title: 'Tax clearance — For my records',
    ans: [['What is the clearance for?', 'For my records'], ['Full name', ''], ['Mobile', ''], ['Name of the property owner', 'Benjie Flores'], ['Tax Declaration No.', 'TD-2026-00771']], files: [{label: 'Valid ID', file: 'drivers-license.jpg', size: '540 KB'}, {label: 'Latest real property tax receipt', file: 'tax-receipt.pdf', size: '1.4 MB'}],
    fix: {label: 'Latest real property tax receipt', why: 'Blurry or hard to read', note: 'The receipt number can’t be read.'}}
];

/* ---------- help chat: words people type, in English and Filipino ---------- */
const CHAT = {
  tax: 'amilyar|property tax|land tax|local tax|pay.*\\btax|buwis|\\brpt\\b',
  assess: 'assess|apprais|tax declaration|property value|lupa|title of land',
  clearance: 'clearance|tax clear',
  maip: 'maip|medical assistance|hospital bill|gamot|medicine|ayuda|tulong|indigent',
  pwd: 'pwd|disab|kapansanan',
  let: '\\blet\\b|review|teacher|licensure',
  tvet: 'tesd|tvet|scholar|training|trade|iskolar',
  ask: 'ask|help desk|complain|reklamo|inquiry|feedback|tanong',
  'resid-app': 'resident verif|verif|resident no|proof of residency'
};
/* buttons shown on the login page */
const POPULAR = [['tax', 'peso', 'Pay local tax'], ['maip', 'heart', 'Medical assistance'], ['pwd', 'id', 'PWD ID'], ['tvet', 'book', 'Scholarships'], ['ask', 'msg', 'Ask the Help Desk']];
const QUICK = ['tax', 'maip', 'pwd', 'tvet'];
const DESK_TOP = ['maip', 'pwd', 'clearance', 'assess', 'resid-app'];


return {TBC, CATS, SV, GUEST_OK, REF, PERMITS, BILL, TERMS, FORMS, BRGY, OUTSIDE, TOWNS, MAP, CONTACT, PEOPLE, EVALUATOR, seed, PAYMENTS, DECISIONS, OWN_PAYMENTS, TRANSFERS, UNMATCHED, COUNTER, WALKINS, CHAT, POPULAR, QUICK, DESK_TOP};
})();
