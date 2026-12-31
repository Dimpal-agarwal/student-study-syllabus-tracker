// Feature tests: clicks through every button, form and link in a real browser and checks the result.
// Run from the project folder:  npm test
const {chromium}=require('playwright');const path=require('path');
const root=path.resolve(__dirname,'..');const url=(f)=>'file://'+path.join(root,f.split('?')[0])+(f.includes('?')?'?'+f.split('?')[1]:'');
let passed=0,failed=0;const errors=[];
function check(name,ok,detail=''){if(ok)passed++;else failed++;console.log(`${ok?'ok  ':'FAIL'} ${name}${!ok&&detail?`  (${detail})`:''}`)}
const eq=(name,actual,expected)=>check(name,actual===expected,`got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`);

async function suite(browser,{width,height,mobile}){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
  // The sample data is laid out around today; most checks run on the mockup's own day.
  await ctx.clock.setFixedTime(new Date('2026-10-28T12:00:00'));
  await ctx.grantPermissions(['clipboard-read','clipboard-write']).catch(()=>{});
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(`${width}px: ${e.message}`));
  const go=async f=>{await p.goto(url(f));await p.waitForTimeout(50)};
  const text=async sel=>(await p.textContent(sel)??'').replace(/\s+/g,' ').trim();
  const toastText=()=>text('#toastMsg');
  const tab=async name=>{const nav=mobile?'#bottomTabs':'#topTabs';await p.click(`${nav} a:has-text("${name}")`);await p.waitForLoadState()};
  const h1=()=>text('h1');
  const P=`[${width}px] `;

  await go('index.html');await p.evaluate(()=>{localStorage.clear();sessionStorage.clear()});await go('index.html');

  // ---------- Navigation ----------
  await tab('Subjects');eq(P+'tab: Subjects opens',await h1(),'Subjects');
  await tab('Revise');eq(P+'tab: Revise opens',await h1(),'Revise');
  await tab('Preferences');eq(P+'tab: Preferences opens',await h1(),'Preferences');
  await tab('Today');eq(P+'tab: Today opens',await h1(),'Today');
  await p.click('a:has-text("See all 4 in Revise")');eq(P+'link: See all in Revise',await h1(),'Revise');
  await go('index.html');await p.click('a:has-text("All subjects")');eq(P+'link: All subjects',await h1(),'Subjects');
  await go('index.html');await p.click('.subj-btn:has-text("Physics")');eq(P+'link: syllabus subject opens it',await h1(),'Physics');
  await p.click('a:has-text("All subjects")');eq(P+'link: ← All subjects',await h1(),'Subjects');
  await p.click('.subject-row:has-text("Chemistry")');eq(P+'link: subject card opens it',await h1(),'Chemistry');
  check(P+'current tab marked on subject page',(await p.getAttribute(`${mobile?'#bottomTabs':'#topTabs'} a[aria-current=page]`,'href'))==='subjects.html');

  if(mobile){await ctx.close();return}

  // ---------- Today ----------
  await go('index.html');
  eq('today: starts at 3 of 4',await text('.goal-line strong'),'3 of 4 tasks done');
  await p.check('#cb-k6');eq('today: ticking a task updates the goal',await text('.goal-line strong'),'4 of 4 tasks done');
  eq('today: goal reached note',await text('.goal-note'),'Daily goal reached. Anything more is a bonus.');
  check('today: ticked task is crossed out',await p.$eval('#cb-k6',e=>e.closest('.task').classList.contains('done')));
  eq('today: learning a topic updates the syllabus',await text('.big-pct'),'67%');
  await p.reload();eq('today: ticked task is saved',await text('.goal-line strong'),'4 of 4 tasks done');
  await p.uncheck('#cb-k6');eq('today: unticking restores the goal',await text('.goal-line strong'),'3 of 4 tasks done');
  eq('today: unticking restores the syllabus',await text('.big-pct'),'63%');

  await p.click('button:has-text("Add task")');check('add task: form opens with Topic focused',await p.evaluate(()=>document.activeElement?.id==='f-topic'));
  await p.click('button:has-text("Add to today")');eq('add task: needs a topic',await text('.err'),'Choose a topic.');
  await p.selectOption('#f-topic','t-det');await p.fill('#f-min','3');await p.click('button:has-text("Add to today")');
  eq('add task: minutes checked',await text('.err'),'Use between 5 and 240 minutes.');
  check('add task: chosen topic kept after an error',(await p.inputValue('#f-topic'))==='t-det');
  await p.fill('#f-min','30');await p.fill('#f-time','18:15');await p.click('button:has-text("Add to today")');
  eq('add task: toast',await toastText(),'Determinants added to today');
  eq('add task: new task listed',await text('.task:has-text("Determinants")'),'6:15 PM DeterminantsLearn · Mathematics · 30 min ×');
  eq('add task: plan count',await text('.card-head .meta'),'5 tasks');
  await p.click('button:has-text("Add task")');await p.click('label[for=tt-review]');check('add task: Review selected',await p.isChecked('#tt-review'));
  check('add task: Review lists learned topics',(await p.$$eval('#f-topic option',o=>o.map(x=>x.textContent))).includes('Matrices'));
  await p.keyboard.press('Escape');check('add task: Escape closes the form',!(await p.$('form[data-form=addTask]')));

  await p.click('[aria-label="Remove Determinants from the plan"]');eq('remove task: toast',await toastText(),'Task removed');
  eq('remove task: removed',await text('.card-head .meta'),'4 tasks');
  await p.click('#toastUndo');eq('remove task: Undo brings it back',await text('.card-head .meta'),'5 tasks');
  await p.click('[aria-label="Remove Determinants from the plan"]');

  await p.click('[aria-label="Next day"]');eq('day: next day',await h1(),'Tomorrow');
  check('day: shown in the address bar',p.url().endsWith('index.html?day=2026-10-29'));
  check('day: future tasks cannot be ticked',await p.$eval('#cb-k7',e=>e.disabled));
  await p.reload();eq('day: kept after reload',await h1(),'Tomorrow');
  await p.click('[aria-label="Previous day"]');await p.click('[aria-label="Previous day"]');eq('day: previous day',await h1(),'Yesterday');
  await p.click('.day-switch button:has-text("Today")');eq('day: Today button',await h1(),'Today');
  check('day: address bar back to plain page',p.url().endsWith('index.html'));

  // ---------- Add subject ----------
  await go('subjects.html');await p.click('a:has-text("Add subject")');
  await p.waitForURL('**/add-subject.html');
  check('add subject: opens its page with Name focused',await p.waitForFunction(()=>document.activeElement?.id==='f-sname',null,{timeout:5000}).then(()=>true,()=>false));
  await p.click('button:has-text("Create subject")');eq('add subject: needs a name',await text('.err'),'Give the subject a name.');
  await p.fill('#f-sname','physics');await p.click('button:has-text("Create subject")');eq('add subject: no duplicates',await text('.err'),'You already have a subject called physics.');
  await p.click('a.btn:has-text("Cancel")');eq('add subject: Cancel goes back',await h1(),'Subjects');
  await go('add-subject.html');await p.keyboard.press('Escape');await p.waitForLoadState();eq('add subject: Escape goes back',await h1(),'Subjects');
  await go('add-subject.html');await p.fill('#f-sname','Biology');await p.click('label[for=sc-c5]');
  await p.fill('#f-slist','# Cells\nCell structure\nCell division\n# Genetics\nDNA and genes');
  await p.click('button:has-text("Create subject")');await p.waitForLoadState();
  eq('add subject: opens the new subject',await h1(),'Biology');check('add subject: uses subject.html',p.url().includes('subject.html?id='));
  eq('add subject: toast after moving page',await toastText(),'Biology added with 3 topics');
  eq('add subject: chapters from # lines',await p.$$eval('.chapter h3',h=>h.map(x=>x.textContent).join(', ')),'Cells, Genetics');
  eq('add subject: page title',await p.title(),'Biology · StudyTrack');
  const bioUrl=p.url();
  await go('subjects.html');eq('add subject: listed',await text('.sub'),'4 subjects · 19 of 33 topics done');

  // ---------- Subject detail ----------
  await go('subject-physics.html');
  eq('subject: starts at 50%',await text('.detail-stats'),'50%5 of 10 topics · 3 chapters');
  await p.check('#tp-t-mom');eq('subject: ticking a topic',await text('.detail-stats'),'60%6 of 10 topics · 3 chapters');
  await p.uncheck('#tp-t-mom');eq('subject: unticking offers Undo',await toastText(),'Momentum moved back to not started');
  eq('subject: unticked',await text('.detail-stats'),'50%5 of 10 topics · 3 chapters');
  await p.click('[aria-label="New topic in Mechanics"] ~ button');eq('add topic: needs a name',await text('.err'),'Type a topic name first.');
  await p.fill('[aria-label="New topic in Mechanics"]','sound');await p.press('[aria-label="New topic in Mechanics"]','Enter');eq('add topic: no duplicates',await text('.err'),'Physics already has sound.');
  await p.fill('[aria-label="New topic in Mechanics"]','Friction');await p.press('[aria-label="New topic in Mechanics"]','Enter');
  check('add topic: added',(await text('.chapter:has-text("Mechanics")')).includes('Friction'));
  check('add topic: box keeps focus for the next one',await p.evaluate(()=>document.activeElement?.getAttribute('aria-label')==='New topic in Mechanics'));
  await p.click('[aria-label="Delete Friction"]');eq('delete topic: toast',await toastText(),'Friction deleted');
  await p.click('#toastUndo');check('delete topic: Undo',(await text('.chapter:has-text("Mechanics")')).includes('Friction'));
  await p.click('button:has-text("Chapter")');eq('add chapter: needs a name',await text('.err'),'Type a chapter name first.');
  await p.fill('#f-chapter','Thermodynamics');await p.press('#f-chapter','Enter');
  eq('add chapter: added',await p.$$eval('.chapter h3',h=>h.length),4);
  check('add chapter: its topic box is focused',await p.evaluate(()=>document.activeElement?.getAttribute('aria-label')==='New topic in Thermodynamics'));
  await p.click('.chapter-head:has-text("Mechanics")');check('chapter: collapses',await p.$eval('.chapter-head:has-text("Mechanics")',b=>b.getAttribute('aria-expanded')==='false'&&document.getElementById(b.getAttribute('aria-controls')).hidden));
  await p.click('.chapter-head:has-text("Mechanics")');check('chapter: expands',await p.$eval('.chapter-head:has-text("Mechanics")',b=>b.getAttribute('aria-expanded')==='true'));

  await p.click('.exam-line button:has-text("Edit")');check('exam: form opens with Date focused',await p.evaluate(()=>document.activeElement?.id==='f-edate'));
  await p.fill('#f-edate','2026-10-01');await p.click('button:has-text("Save exam")');eq('exam: past date refused',await text('.err'),'Pick a date from today onwards.');
  await p.fill('#f-ename','Physics final');await p.fill('#f-edate','2026-11-20');await p.click('button:has-text("Save exam")');
  eq('exam: saved toast',await toastText(),'Exam saved');check('exam: shown',(await text('.exam-line')).startsWith('Physics final · Fri, Nov 20'));
  await go('index.html');check('exam: shown on Today',(await text('section[aria-labelledby=exH]')).includes('Physics final'));
  await go('subject-physics.html');await p.click('.exam-line button:has-text("Remove")');eq('exam: removed',await text('.exam-line strong'),'No exam date');
  await p.click('#toastUndo');check('exam: Undo',(await text('.exam-line')).startsWith('Physics final'));
  await p.keyboard.press('Escape');
  await p.click('.exam-line button:has-text("Edit")');await p.keyboard.press('Escape');check('exam: Escape closes the form',!(await p.$('form[data-form=exam]')));

  await go(bioUrl.replace('file://'+root+'/',''));
  await p.click('button:has-text("Delete subject")');check('delete subject: asks first',(await text('.danger-zone')).startsWith('Delete Biology and its 3 topics?'));
  await p.click('button:has-text("Keep it")');check('delete subject: Keep it',(await text('.danger-zone')).startsWith('Remove this subject'));
  await p.click('button:has-text("Delete subject")');await p.click('.danger-zone button.solid');await p.waitForLoadState();
  eq('delete subject: back on Subjects',await h1(),'Subjects');eq('delete subject: toast',await toastText(),'Biology deleted');
  eq('delete subject: removed',await text('.sub'),'3 subjects · 19 of 31 topics done');
  await p.click('#toastUndo');eq('delete subject: Undo restores it',await text('.sub'),'4 subjects · 19 of 34 topics done');
  await go(bioUrl.replace('file://'+root+'/',''));eq('delete subject: restored subject opens',await h1(),'Biology');
  await go('subject.html?id=nope');await p.waitForLoadState();eq('unknown subject goes to Subjects',await h1(),'Subjects');

  // ---------- Revise ----------
  await go('revise.html');
  eq('revise: badge starts at 4',await text('#topTabs .badge'),'4');
  await p.click('.rev:has-text("Matrices") button:has-text("Mark revised")');
  eq('revise: toast',await toastText(),'Matrices revised. Next review on Nov 4.');
  eq('revise: badge drops',await text('#topTabs .badge'),'3');
  check('revise: in Recently revised',(await text('section[aria-labelledby=reH]')).includes('Matrices'));
  await p.click('#toastUndo');eq('revise: Undo',await text('#topTabs .badge'),'4');
  await p.click('.rev:has-text("Trigonometric identities") button:has-text("Review early")');
  check('revise: Review early',(await toastText()).startsWith('Trigonometric identities revised.'));

  // ---------- Preferences ----------
  await go('preferences.html');
  await p.selectOption('#p-goal','6');await go('index.html');eq('preferences: goal shows on Today',await text('.goal-line strong'),'3 of 6 tasks done');
  await go('preferences.html');await p.click('[role=switch]');eq('preferences: week switch',await p.getAttribute('[role=switch]','aria-checked'),'false');
  await go('index.html');eq('preferences: week starts Sunday',await p.$eval('.bar-day',e=>e.textContent),'Sun');
  await go('preferences.html');await p.click('[role=switch]');
  await p.click('button:has-text("Show CSV")');const csv=await p.inputValue('#csvOut'); // 34 topics: 30 sample, 3 Biology, Friction
  check('export: CSV has a row per topic',csv.split('\n').length===35&&csv.startsWith('"Subject","Chapter","Topic"'),`${csv.split('\n').length} lines`);
  await p.click('button:has-text("Copy CSV")');await p.waitForTimeout(100);check('export: Copy CSV',['CSV copied','Text selected. Press Ctrl+C or ⌘C to copy.'].includes(await toastText()),await toastText());
  await p.click('button:has-text("Hide CSV")');check('export: Hide CSV',!(await p.$('#csvOut')));
  await p.click('button:has-text("Reset")');check('reset: asks first',(await text('.card:has-text("Your data") .pref:last-child')).startsWith('Replace everything with the demo data?'));
  await p.click('.pref button:has-text("Cancel")');check('reset: Cancel',(await text('.card:has-text("Your data") .pref:last-child')).startsWith('Reset demo data'));
  await p.click('button:has-text("Reset")');await p.click('button.solid:has-text("Reset")');eq('reset: toast',await toastText(),'Demo data restored');
  eq('reset: goal back to 4',await p.inputValue('#p-goal'),'4');
  await go('subjects.html');eq('reset: sample subjects back',await text('.sub'),'3 subjects · 19 of 30 topics done');

  // ---------- Pages stay in step ----------
  await go('index.html');await go('subject-physics.html');await p.check('#tp-t-mom');await p.goBack();await p.waitForTimeout(150);
  eq('Back button shows the latest data',await text('.big-pct'),'67%');
  const other=await ctx.newPage();await other.goto(url('index.html'));await go('subject-physics.html');await p.uncheck('#tp-t-mom');await other.waitForTimeout(150);
  eq('other tabs update',(await other.textContent('.big-pct')).trim(),'63%');
  await ctx.close();
}

// The app follows the real date: the sample data moves with it, and a page left open past midnight moves on.
async function dates(browser){
  const ctx=await browser.newContext({viewport:{width:1280,height:900}});
  await ctx.clock.setFixedTime(new Date('2027-03-10T12:00:00'));
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(`dates: ${e.message}`));
  const text=async sel=>(await p.textContent(sel)??'').replace(/\s+/g,' ').trim();
  await p.goto(url('index.html'));await p.evaluate(()=>{localStorage.clear();sessionStorage.clear()});await p.goto(url('index.html'));
  eq('real date: Today shows the current date',await text('.eyebrow'),'Wednesday, March 10');
  eq('real date: header date chip',await text('#todayChip'),'Wed, Mar 10');
  eq('real date: sample plan moves with it',await text('.goal-line .num'),'3 of 4 tasks done');
  check('real date: sample plan on today',(await text('.tasks')).includes('Heights and distances'));
  eq('real date: exam countdown kept',await text('.exam-days .num'),'18');
  await p.goto(url('revise.html'));
  check('real date: revision due kept',(await text('#topTabs')).includes('4'));
  await p.goto(url('subject-physics.html'));
  await p.click('button:has-text("Edit")');
  eq('real date: exam date picker starts today',await p.getAttribute('#f-edate','min'),'2027-03-10');
  // Past midnight
  await ctx.clock.setFixedTime(new Date('2027-03-10T23:59:00'));
  await p.goto(url('index.html'));
  eq('midnight: before',await text('.eyebrow'),'Wednesday, March 10');
  await ctx.clock.setFixedTime(new Date('2027-03-11T00:01:00'));
  await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
  eq('midnight: Today moves to the new day',await text('.eyebrow'),'Thursday, March 11');
  eq('midnight: header date chip moves',await text('#todayChip'),'Thu, Mar 11');
  await ctx.close();
}

// Damaged or older saved data is repaired on load instead of breaking the app.
async function damagedData(browser){
  const ctx=await browser.newContext({viewport:{width:1280,height:900}});
  await ctx.clock.setFixedTime(new Date('2026-10-28T12:00:00'));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  const text=async sel=>(await p.textContent(sel)??'').replace(/\s+/g,' ').trim();
  const put=async v=>{await p.goto(url('index.html'));await p.evaluate(s=>localStorage.setItem('studytrack-data-v1',s),typeof v==='string'?v:JSON.stringify(v))};
  const all=['index.html','subjects.html','subject.html?id=s','revise.html','preferences.html'];
  const cases={
    'missing settings':{subjects:[],exams:[],tasks:[],log:{}},
    'subject without chapters':{settings:{goal:4},subjects:[{id:'s',name:'Biology',color:'c1'}],exams:[],tasks:[],log:{}},
    'broken topic and unknown colour':{settings:{goal:4},subjects:[{id:'s',name:'Biology',color:'c9',chapters:[{id:'c',name:'Cells',topics:[null,{id:'t',name:'Mitosis'}]}]}],exams:[],tasks:[],log:{}},
    'task and exam for deleted items':{settings:{goal:4},subjects:[],exams:[{id:'x',subjectId:'gone',name:'E',date:'2026-11-01'}],tasks:[{id:'a',date:'2026-10-28',time:'09:00',topicId:'gone',type:'learn',minutes:20,done:false,prev:null}],log:{}},
  };
  for(const [name,v] of Object.entries(cases)){
    const n=errs.length;
    for(const f of all){await put(v);await p.goto(url(f));}
    check('damaged data: '+name+' opens every page',errs.length===n,errs.slice(n).join('; '));
  }
  await put(cases['broken topic and unknown colour']);await p.goto(url('subjects.html'));
  eq('damaged data: usable parts kept',await text('.sub'),'1 subject · 0 of 1 topics done');
  await put(cases['task and exam for deleted items']);await p.goto(url('index.html'));
  eq('damaged data: leftover tasks dropped',await text('.empty'),'Nothing planned for today.');
  await put('{not json');await p.goto(url('subjects.html'));
  eq('damaged data: unreadable data falls back to the sample',await text('.sub'),'3 subjects · 19 of 30 topics done');
  await ctx.close();
}

// Keyboard users keep their place: when a form closes or a row is deleted, focus moves somewhere sensible.
async function keyboard(browser){
  const ctx=await browser.newContext({viewport:{width:1280,height:900}});
  await ctx.clock.setFixedTime(new Date('2026-10-28T12:00:00'));
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(`keyboard: ${e.message}`));
  const active=()=>p.evaluate(()=>{const a=document.activeElement;return a?(a.dataset.act||a.id||a.tagName):'none'});
  await p.goto(url('index.html'));await p.evaluate(()=>{localStorage.clear();sessionStorage.clear()});await p.goto(url('index.html'));
  await p.focus('[data-act="addTask"]');await p.keyboard.press('Enter');eq('keyboard: Add task moves focus into the form',await active(),'f-topic');
  await p.keyboard.press('Escape');eq('keyboard: Escape returns focus to Add task',await active(),'addTask');
  await p.keyboard.press('Enter');await p.selectOption('#f-topic','t-det');await p.fill('#f-time','18:15');await p.press('#f-min','Enter');
  eq('keyboard: after adding a task, focus is back on Add task',await active(),'addTask');
  await p.focus('[data-act="delTask"][data-id="k3"]');await p.keyboard.press('Enter');
  eq('keyboard: deleting a task moves focus to the next row',await active(),'cb-k4');
  await p.goto(url('subject-physics.html'));
  await p.focus('[data-act="editExam"]');await p.keyboard.press('Enter');await p.keyboard.press('Escape');
  eq('keyboard: closing the exam form returns focus to Edit',await active(),'editExam');
  await p.focus('[data-act="askDeleteSubject"]');await p.keyboard.press('Enter');
  eq('keyboard: Delete subject moves focus to the safe choice, Keep it',await active(),'cancelConfirm');
  await p.keyboard.press('Enter');
  eq('keyboard: Keep it returns focus to Delete subject',await active(),'askDeleteSubject');
  await p.goto(url('preferences.html'));
  await p.focus('[data-act="askReset"]');await p.keyboard.press('Enter');await p.focus('[data-act="reset"]');await p.keyboard.press('Enter');
  eq('keyboard: after Reset, focus is back on the Reset button',await active(),'askReset');
  await p.goto(url('subject-physics.html'));await p.click('[data-act="askDeleteSubject"]');
  eq('mouse: Delete subject focuses Keep it, not a text box',await active(),'cancelConfirm');
  await p.click('[data-act="delTopic"][data-id="t-mot"]');
  check('mouse: deleting a topic leaves no text box focused',await p.evaluate(()=>!['INPUT','TEXTAREA'].includes(document.activeElement.tagName)||document.activeElement.type==='checkbox'));
  await ctx.close();
}

// Dark mode follows the device setting; text on the red badge and buttons stays readable.
async function darkMode(browser){
  const ctx=await browser.newContext({viewport:{width:1280,height:900},colorScheme:'dark'});
  await ctx.clock.setFixedTime(new Date('2026-10-28T12:00:00'));
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(`dark: ${e.message}`));
  const contrast=sel=>p.evaluate(sel=>{const lum=c=>{const m=c.match(/\d+(\.\d+)?/g).map(Number);const f=v=>{v/=255;return v<=0.03928?v/12.92:((v+0.055)/1.055)**2.4};return 0.2126*f(m[0])+0.7152*f(m[1])+0.0722*f(m[2])};
    const cs=getComputedStyle(document.querySelector(sel));const a=lum(cs.color),b=lum(cs.backgroundColor);return (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05)},sel);
  await p.goto(url('index.html'));await p.evaluate(()=>{localStorage.clear();sessionStorage.clear()});await p.goto(url('index.html'));
  eq('dark mode: page uses the dark theme',await p.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(17, 20, 25)');
  check('dark mode: Revise badge readable',await contrast('#topTabs .badge')>=4.5);
  await p.goto(url('subject-physics.html'));await p.click('[data-act="askDeleteSubject"]');
  check('dark mode: Delete subject button readable',await contrast('.btn.danger.solid')>=4.5);
  await ctx.close();
}

// Offline: served from a website, the app keeps a copy of itself and opens without a connection.
async function offline(browser){
  const http=require('http'),fs=require('fs');
  const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png'};
  const server=http.createServer((req,res)=>{
    const rel=decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/,'')||'index.html';const file=path.join(root,rel);
    if(!file.startsWith(root)||!fs.existsSync(file)||fs.statSync(file).isDirectory()){res.writeHead(404);res.end();return}
    res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/`;
  const ctx=await browser.newContext({viewport:{width:1280,height:900}});
  await ctx.clock.setFixedTime(new Date('2026-10-28T12:00:00'));
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(`offline: ${e.message}`));
  const text=async sel=>(await p.textContent(sel)??'').replace(/\s+/g,' ').trim();
  await p.goto(base+'index.html');
  check('offline: app installs its offline copy',await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true)).catch(()=>false));
  await p.reload();await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await p.check('#cb-k6');
  await ctx.setOffline(true);
  for(const [f,h] of [['index.html','Today'],['subjects.html','Subjects'],['subject.html?id=phys','Physics'],['revise.html','Revise'],['preferences.html','Preferences']]){
    const ok=await p.goto(base+f).then(()=>true,()=>false);
    eq(`offline: ${f} opens without a connection`,ok?await text('h1'):'(did not load)',h);
  }
  await p.goto(base+'index.html');
  eq('offline: saved progress still there',await text('.goal-line .num'),'4 of 4 tasks done');
  check('offline: fonts load offline',await p.evaluate(async()=>{await document.fonts.ready;const loaded=fam=>[...document.fonts].some(f=>f.family.replace(/"/g,'')===fam&&f.status==='loaded');return loaded('Figtree')&&loaded('Bricolage Grotesque')}));
  await ctx.setOffline(false);
  const icons=await p.evaluate(async()=>{const m=await (await fetch('manifest.webmanifest')).json();return Promise.all([...m.icons.map(i=>i.src),'icons/apple-touch-icon.png'].map(async s=>(await fetch(s)).ok))});
  check('install: manifest icons all exist',icons.length===4&&icons.every(Boolean));
  await ctx.setOffline(false);await ctx.close();server.close();
}

(async()=>{
  const browser=await chromium.launch();
  await offline(browser);
  await keyboard(browser);
  await darkMode(browser);
  await damagedData(browser);
  await dates(browser);
  await suite(browser,{width:1280,height:900,mobile:false});
  await suite(browser,{width:390,height:844,mobile:true});
  await browser.close();
  for(const e of errors)console.log('FAIL script error: '+e);
  failed+=errors.length;
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed?1:0);
})();
