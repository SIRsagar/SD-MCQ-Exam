const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const st={get(k,d){try{const v=localStorage.getItem('sdmcq_'+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem('sdmcq_'+k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem('sdmcq_'+k)}catch(e){}}};

/* Sample bank: [question, [4 options], correct index] */
const SAMPLE=[
["If 15% of a number is 90, what is the number?",["450","600","540","750"],1],
["Find the odd one out: 16, 25, 36, 48, 64",["16","36","48","64"],2],
["Choose the correctly spelt word.",["Occurence","Occurrence","Ocurrence","Occurrance"],1],
["A train 120 m long passes a pole in 6 seconds. Its speed is:",["60 km/h","72 km/h","80 km/h","90 km/h"],1],
["Which article of the Constitution of India provides for equality before law?",["Article 12","Article 14","Article 19","Article 21"],1],
["Synonym of 'Diligent':",["Lazy","Careless","Hardworking","Hasty"],2],
["The next term in the series 2, 6, 12, 20, 30, ? is:",["38","40","42","44"],2],
["Which body prepares the Union Budget of India?",["NITI Aayog","Ministry of Finance","Election Commission","Supreme Court"],1],
["Fill in the blank: She has been working here ___ 2019.",["for","since","from","during"],1],
["A shopkeeper sells an item at ₹480 after a 20% discount. The marked price is:",["₹576","₹600","₹560","₹620"],1],
["All roses are flowers. Some flowers fade quickly. Which conclusion follows?",["All roses fade quickly","Some roses fade quickly","No conclusion about roses can be drawn with certainty","No rose fades"],2],
["The Right to Information Act was enacted in:",["2002","2005","2008","2010"],1],
["Antonym of 'Transparent':",["Clear","Opaque","Thin","Bright"],1],
["Average of 5 numbers is 24. If one number (30) is removed, the average of the rest is:",["22.5","23","24","25.5"],0],
["Which of these is a primary function of an employment service?",["Monetary policy","Employment services and career guidance","Defence procurement","Railway planning"],1],
["Identify the error: 'Each of the candidates have submitted the form.'",["Each of","candidates","have","form"],2],
["If A is the brother of B, B is the sister of C, then C is A's:",["Brother or sister","Cousin","Uncle","Cannot be determined"],0],
["What is 3/4 + 5/6?",["19/12","8/10","15/24","11/12"],0],
["'To burn the midnight oil' means:",["Waste fuel","Work late into the night","Start a fire","Be angry"],1],
["Digital India programme was launched in:",["2010","2013","2015","2018"],2]
];

let bank=st.get('bank',SAMPLE),cfg=st.get('cfg',{n:10,mins:15}),results=st.get('res',[]),logs=st.get('log',[]);
let S=null,tick=null,view='login',tab='results',admin=false,msg='';
let studs=st.get('studs',[]);
const EMAIL=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
let studs=st.get('studs',[]);
const EMAIL=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const log=m=>{logs.unshift({t:new Date().toLocaleString(),m});logs=logs.slice(0,200);st.set('log',logs)};
const hash=s=>{let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
const rng=seed=>{let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const shuffle=(a,r)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const total=()=>Math.min(cfg.n,bank.length);

function login(){
  const id=$('#cid').value.trim().toUpperCase(),em=$('#cem').value.trim().toLowerCase();
  let nm=$('#cnm')?$('#cnm').value.trim():'',ph='',ce='';
  if(!/^[A-Z0-9\-]{4,20}$/.test(id)){msg='Enter a valid Candidate ID (4–20 letters or digits).';return R()}
  if(!EMAIL.test(em)){msg='Enter a valid email address.';return R()}
  if(studs.length){
    const s0=studs.find(x=>x.id===id&&x.email.toLowerCase()===em);
    if(!s0){msg='Candidate ID and email do not match a registered student.';return R()}
    nm=s0.name;ph=s0.phone||'';ce=s0.centre||'';
  }else if(nm.length<2){msg='Enter your full name.';return R()}
  if(results.some(r=>r.id===id)){msg='This Candidate ID has already submitted the assessment.';return R()}
  let s=st.get('sess_'+id,null);
  if(!s){
    const r=rng(hash(id+Date.now()));
    const qs=shuffle(bank.map((_,i)=>i),r).slice(0,total());
    s={id,name:nm,email:em,phone:ph,centre:ce,start:Date.now(),tabs:0,i:0,items:qs.map(qi=>({qi,opts:shuffle([0,1,2,3],r),a:null,mk:false}))};
    st.set('sess_'+id,s);log('Candidate '+id+' started the exam');
  }else log('Candidate '+id+' resumed the exam');
  S=s;msg='';view='exam';startTick();R();
}

/* ---- Student registration ---- */
function parseCSV(txt){
  const d=txt.split('\n')[0].includes('\t')?'\t':',';const rows=[];let row=[],c='',q=false;
  for(let i=0;i<txt.length;i++){const ch=txt[i];
    if(q){if(ch==='"'&&txt[i+1]==='"'){c+='"';i++}else if(ch==='"')q=false;else c+=ch}
    else if(ch==='"')q=true;
    else if(ch===d){row.push(c);c=''}
    else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&txt[i+1]==='\n')i++;row.push(c);c='';if(row.some(x=>x.trim()))rows.push(row);row=[]}
    else c+=ch}
  row.push(c);if(row.some(x=>x.trim()))rows.push(row);return rows;
}
function loadStudents(replace){
  const raw=($('#sl').value||'').trim();
  if(!raw){msg='Paste student details or choose a CSV file first.';return R()}
  const rows=parseCSV(raw);let ix={id:0,name:1,email:2,phone:3,centre:4};
  if(/email/i.test(rows[0].join(' '))){
    const h=rows.shift().map(x=>x.trim().toLowerCase());
    const f=re=>h.findIndex(x=>re.test(x));
    ix={id:f(/id|roll|reg/),name:f(/name/),email:f(/mail/),phone:f(/phone|mobile|contact/),centre:f(/cent|venue|city/)};
    if(ix.id<0||ix.name<0||ix.email<0){msg='The header row needs columns for ID, name and email.';return R()}
  }
  const map=new Map(replace?[]:studs.map(s=>[s.id,s]));let add=0,upd=0,bad=0;
  rows.forEach(r=>{
    const g=k=>ix[k]>=0&&r[ix[k]]!==undefined?r[ix[k]].trim():'';
    const s={id:g('id').toUpperCase(),name:g('name'),email:g('email'),phone:g('phone'),centre:g('centre')};
    if(!/^[A-Z0-9\-]{4,20}$/.test(s.id)||s.name.length<2||!EMAIL.test(s.email)){bad++;return}
    map.has(s.id)?upd++:add++;map.set(s.id,s);
  });
  studs=[...map.values()];st.set('studs',studs);
  log('Students '+(replace?'replaced':'added')+': '+add+' new, '+upd+' updated, '+bad+' skipped');
  msg=add+' added, '+upd+' updated, '+bad+' skipped (each row needs a valid ID, name and email).';R();
}
function readFile(inp){
  const f=inp.files[0];if(!f)return;const fr=new FileReader();
  fr.onload=()=>{$('#sl').value=String(fr.result).replace(/^\uFEFF/,'')};fr.readAsText(f);
}
function sampleStuds(){$('#sl').value='id,name,email,phone,centre\nYP-1001,Aarav Sharma,aarav@example.com,9876500001,Kanpur\nYP-1002,Priya Verma,priya@example.com,9876500002,Lucknow\nYP-1003,Rohan Gupta,rohan@example.com,9876500003,Delhi\nYP-1004,Ananya Singh,ananya@example.com,9876500004,Kanpur'}
function delStud(id){studs=studs.filter(s=>s.id!==id);st.set('studs',studs);log('Student removed: '+id);R()}
function clearStuds(){
  if(!window._sc){window._sc=1;msg='Press "Remove all students" again to confirm.';return R()}
  window._sc=0;studs=[];st.set('studs',studs);log('All students removed');msg='Student list cleared. Login is open to any ID and email.';R();
}
const stat=id=>results.some(r=>r.id===id)?'Submitted':st.get('sess_'+id,null)?'In progress':'Not started';

/* ---- Student registration ---- */
function parseCSV(txt){
  const d=txt.split('\n')[0].includes('\t')?'\t':',';const rows=[];let row=[],c='',q=false;
  for(let i=0;i<txt.length;i++){const ch=txt[i];
    if(q){if(ch==='"'&&txt[i+1]==='"'){c+='"';i++}else if(ch==='"')q=false;else c+=ch}
    else if(ch==='"')q=true;
    else if(ch===d){row.push(c);c=''}
    else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&txt[i+1]==='\n')i++;row.push(c);c='';if(row.some(x=>x.trim()))rows.push(row);row=[]}
    else c+=ch}
  row.push(c);if(row.some(x=>x.trim()))rows.push(row);return rows;
}
function loadStudents(replace){
  const raw=($('#sl').value||'').trim();
  if(!raw){msg='Paste student details or choose a CSV file first.';return R()}
  const rows=parseCSV(raw);let ix={id:0,name:1,email:2,phone:3,centre:4};
  if(/email/i.test(rows[0].join(' '))){
    const h=rows.shift().map(x=>x.trim().toLowerCase());
    const f=re=>h.findIndex(x=>re.test(x));
    ix={id:f(/id|roll|reg/),name:f(/name/),email:f(/mail/),phone:f(/phone|mobile|contact/),centre:f(/cent|venue|city/)};
    if(ix.id<0||ix.name<0||ix.email<0){msg='The header row needs columns for ID, name and email.';return R()}
  }
  const map=new Map(replace?[]:studs.map(s=>[s.id,s]));let add=0,upd=0,bad=0;
  rows.forEach(r=>{
    const g=k=>ix[k]>=0&&r[ix[k]]!==undefined?r[ix[k]].trim():'';
    const s={id:g('id').toUpperCase(),name:g('name'),email:g('email'),phone:g('phone'),centre:g('centre')};
    if(!/^[A-Z0-9\-]{4,20}$/.test(s.id)||s.name.length<2||!EMAIL.test(s.email)){bad++;return}
    map.has(s.id)?upd++:add++;map.set(s.id,s);
  });
  studs=[...map.values()];st.set('studs',studs);
  log('Students '+(replace?'replaced':'added')+': '+add+' new, '+upd+' updated, '+bad+' skipped');
  msg=add+' added, '+upd+' updated, '+bad+' skipped (each row needs a valid ID, name and email).';R();
}
function readFile(inp){
  const f=inp.files[0];if(!f)return;const fr=new FileReader();
  fr.onload=()=>{$('#sl').value=String(fr.result).replace(/^\uFEFF/,'')};fr.readAsText(f);
}
function sampleStuds(){$('#sl').value='id,name,email,phone,centre\nYP-1001,Aarav Sharma,aarav@example.com,9876500001,Kanpur\nYP-1002,Priya Verma,priya@example.com,9876500002,Lucknow\nYP-1003,Rohan Gupta,rohan@example.com,9876500003,Delhi\nYP-1004,Ananya Singh,ananya@example.com,9876500004,Kanpur'}
function delStud(id){studs=studs.filter(s=>s.id!==id);st.set('studs',studs);log('Student removed: '+id);R()}
function clearStuds(){
  if(!window._sc){window._sc=1;msg='Press "Remove all students" again to confirm.';return R()}
  window._sc=0;studs=[];st.set('studs',studs);log('All students removed');msg='Student list cleared. Login is open to any ID and email.';R();
}
const stat=id=>results.some(r=>r.id===id)?'Submitted':st.get('sess_'+id,null)?'In progress':'Not started';
const save=()=>st.set('sess_'+S.id,S);
function startTick(){clearInterval(tick);tick=setInterval(upd,1000);upd()}
function left(){return S.start+cfg.mins*60000-Date.now()}
function upd(){
  const t=$('#tm');if(!S||view!=='exam'){t.hidden=true;return}
  const l=left();if(l<=0){submit(true);return}
  const m=Math.floor(l/60000),s=Math.floor(l%60000/1000);
  t.hidden=false;t.textContent=String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');t.className=l<120000?'low':'';
}
const pick=k=>{S.items[S.i].a=k;save();R()};
const go=i=>{S.i=Math.max(0,Math.min(S.items.length-1,i));save();R()};
const mark=()=>{const it=S.items[S.i];it.mk=!it.mk;save();R()};
const clr=()=>{S.items[S.i].a=null;save();R()};
function ask(){
  const un=S.items.filter(x=>x.a===null).length;
  if(confirm0(un))submit(false);
}
let pend=false;
function confirm0(un){pend=!pend;if(pend){msg=(un?un+' question(s) unanswered. ':'')+'Press "Submit now" again to confirm. You cannot change answers afterwards.';R();return false}msg='';return true}
function submit(auto){
  clearInterval(tick);
  let sc=0,att=0;S.items.forEach(x=>{if(x.a!==null){att++;if(x.opts[x.a]===bank[x.qi][2])sc++}});
  results.push({id:S.id,name:S.name,email:S.email||'',phone:S.phone||'',centre:S.centre||'',score:sc,
  st.set('res',results);st.del('sess_'+S.id);log('Candidate '+S.id+' submitted'+(auto?' (auto-submit, time up)':''));
  S=null;pend=false;msg='';view='done';R();
}
document.addEventListener('visibilitychange',()=>{if(S&&view==='exam'&&document.hidden){S.tabs++;save();log('Candidate '+S.id+' left the exam tab (count '+S.tabs+')')}});

function adminIn(){
  if($('#apw').value==='admin123'){admin=true;view='admin';msg='';log('Admin signed in');R()}else{msg='Incorrect password.';R()}
}
function adminOut(){admin=false;view='login';R()}
function setCfg(){
  const n=parseInt($('#cn').value),m=parseInt($('#cm').value);
  if(!(n>=1&&m>=1)){msg='Enter valid numbers.';return R()}
  cfg={n,mins:m};st.set('cfg',cfg);log('Config changed: '+n+' questions, '+m+' min');msg='Saved. Exam uses '+total()+' of '+bank.length+' questions.';R();
}
function loadBank(){
  const raw=$('#bk').value.trim();let nb=[];
  try{
    if(raw[0]==='['){nb=JSON.parse(raw)}
    else nb=raw.split('\n').filter(l=>l.trim()).map(l=>{const p=l.split('|').map(x=>x.trim());return[p[0],p.slice(1,5),'ABCD'.indexOf((p[5]||'').toUpperCase())]});
    if(!nb.length||nb.some(q=>!q[0]||q[1].length!==4||!(q[2]>=0&&q[2]<4)))throw 0;
  }catch(e){msg='Could not read the bank. Each question needs text, 4 options and a correct answer (A–D).';return R()}
  bank=nb;st.set('bank',bank);log('Question bank replaced: '+nb.length+' questions');msg=nb.length+' questions loaded.';R();
}
function resetAll(){
  if(!window._rc){window._rc=1;msg='Press "Erase all data" again to confirm.';return R()}
  window._rc=0;results=[];logs=[];st.set('res',[]);st.set('log',[]);bank=SAMPLE;st.set('bank',bank);msg='All demo data erased.';R();
}
function csv(){
  const h='Candidate ID,Name,Email,Phone,Centre,Score,Total,Attempted,Tab switches,Submitted at,Minutes taken';
  return [h].concat(results.map(r=>[r.id,'"'+r.name.replace(/"/g,'""')+'"',r.email||'',r.phone||'',r.centre||'',r.score,r.total,r.att,r.tabs,'"'+r.at+'"',r.mins].join(','))).join('\n');
}
function copyCsv(){
  const t=$('#csv');t.select();let ok=false;
  try{navigator.clipboard.writeText(t.value);ok=true}catch(e){try{ok=document.execCommand('copy')}catch(_){}}
  msg=ok?'CSV copied. Paste it into Excel or a .csv file.':'Select the text and copy it manually.';R();
}
function seedDemo(){
  const nm=['Aarav Sharma','Priya Verma','Rohan Gupta','Ananya Singh','Vikram Yadav','Neha Mishra','Karan Patel','Isha Tiwari'];
  nm.forEach((n,i)=>{const sc=Math.floor(Math.random()*total()*0.6+total()*0.35);results.push({id:'YP-'+(2001+results.length),name:n,email:n.split(' ')[0].toLowerCase()+'@example.com',phone:'',centre:['Kanpur','Lucknow','Delhi'][i%3],score:sc,total:total(),att:total(),tabs:i%4===0?1:0,at:new Date().toLocaleString(),mins:Math.round((cfg.mins*0.5+Math.random()*cfg.mins*0.45)*10)/10})});
  st.set('res',results);log('Sample results added');R();
}

function R(){
  const a=$('#app');$('#out').hidden=!admin;$('#tm').hidden=view!=='exam';
  if(view==='login'){
    const reg=studs.length>0;
    a.innerHTML=`<div class="card narrow"><h2>Candidate sign in</h2>
    <p class="mut">This assessment has ${total()} multiple-choice questions and runs for ${cfg.mins} minutes. The timer starts when you sign in.${reg?' Use the Candidate ID and email you registered with.':''}</p>
    <label for="cid">Candidate ID</label><input id="cid" placeholder="e.g. YP-1001" autocomplete="off">
    <label for="cem">Email address</label><input id="cem" type="email" placeholder="name@example.com" autocomplete="off">
    ${reg?'':'<label for="cnm">Full name</label><input id="cnm" autocomplete="off">'}
    <div class="err">${esc(msg)}</div>
    <div class="row"><button class="pri" onclick="login()">Start assessment</button><button onclick="view='alogin';msg='';R()">Admin</button></div></div>`;
  }else if(view==='alogin'){
    a.innerHTML=`<div class="card narrow"><h2>Admin sign in</h2>
    <p class="mut">Demo password: <b>admin123</b>. Change this before any real use.</p>
    <label for="apw">Password</label><input id="apw" type="password" onkeydown="if(event.key==='Enter')adminIn()">
    <div class="err">${esc(msg)}</div>
    <div class="row"><button class="pri" onclick="adminIn()">Sign in</button><button onclick="view='login';msg='';R()">Back</button></div></div>`;
  }else if(view==='exam'){
    const it=S.items[S.i],q=bank[it.qi],un=S.items.filter(x=>x.a===null).length;
    a.innerHTML=`<div class="exam"><div class="card">
    <div class="mut">Question ${S.i+1} of ${S.items.length} · ${esc(S.name)} (${esc(S.id)})</div>
    <div class="q">${esc(q[0])}</div>
    ${it.opts.map((oi,k)=>`<button class="opt ${it.a===k?'sel':''}" onclick="pick(${k})"><b>${'ABCD'[k]}</b><span>${esc(q[1][oi])}</span></button>`).join('')}
    <div class="row" style="margin-top:12px">
      <button onclick="go(${S.i-1})" ${S.i===0?'disabled':''}>Previous</button>
      <button onclick="go(${S.i+1})" ${S.i===S.items.length-1?'disabled':''}>Save and next</button>
      <button onclick="mark()">${it.mk?'Remove review mark':'Mark for review'}</button>
      <button onclick="clr()">Clear answer</button></div></div>
    <div><div class="card"><h3>Question palette</h3><div class="pal">
    ${S.items.map((x,i)=>`<button class="${x.mk?'mk':x.a!==null?'ans':''} ${i===S.i?'cur':''}" onclick="go(${i})">${i+1}</button>`).join('')}</div>
    <div class="leg">Green: answered · Amber: marked for review · Plain: not answered</div></div>
    <div class="card"><p class="mut">${S.items.length-un} answered, ${un} remaining. Answers are saved as you go, so you can resume after a network drop.</p>
    <div class="err" style="color:var(--warn)">${esc(msg)}</div>
    <button class="pri" onclick="ask()">${pend?'Submit now':'Submit assessment'}</button></div></div></div>`;
  }else if(view==='done'){
    a.innerHTML=`<div class="card narrow"><h2>Assessment submitted</h2><p>Your responses have been recorded. Results are not shown to candidates and will be shared by the examiner.</p><button class="pri" onclick="view='login';R()">Back to start</button></div>`;
  }else if(view==='admin'){
    const avg=results.length?(results.reduce((s,r)=>s+r.score/r.total,0)/results.length*100).toFixed(1)+'%':'–';
    const T=[['results','Results'],['students','Students'],['config','Exam settings'],['bank','Question bank'],['log','Audit log']];
    let body='';
    if(tab==='results')body=`<div class="stats"><div class="stat"><b>${results.length}</b><span>Submitted</span></div><div class="stat"><b>${avg}</b><span>Average score</span></div><div class="stat"><b>${results.filter(r=>r.tabs>0).length}</b><span>Flagged (tab switches)</span></div></div>
    <div class="card"><div class="tw"><table><tr><th>Candidate ID</th><th>Name</th><th>Email</th><th>Centre</th><th>Score</th><th>Attempted</th><th>Tab switches</th><th>Submitted</th></tr>
    ${results.length?results.slice().sort((x,y)=>y.score-x.score).map(r=>`<tr><td>${esc(r.id)}</td><td>${esc(r.name)}</td><td>${esc(r.email||'')}</td><td>${esc(r.centre||'')}</td><td><b>${r.score}/${r.total}</b></td><td>${r.att}</td><td>${r.tabs?'<span style="color:var(--warn)">'+r.tabs+'</span>':'0'}</td><td>${esc(r.at)}</td></tr>`).join(''):'<tr><td colspan="8" class="mut">No submissions yet. Take the exam as a candidate, or add sample results.</td></tr>'}</table></div>
    <div class="row" style="margin-top:12px"><button onclick="seedDemo()">Add sample results</button></div></div>
    <div class="card"><h3>Export</h3><textarea id="csv" readonly>${esc(csv())}</textarea><div class="row" style="margin-top:8px"><button class="pri" onclick="copyCsv()">Copy CSV</button></div></div>`;
    if(tab==='students')body=`<div class="stats"><div class="stat"><b>${studs.length}</b><span>Registered</span></div><div class="stat"><b>${studs.filter(s=>stat(s.id)==='Submitted').length}</b><span>Submitted</span></div><div class="stat"><b>${studs.filter(s=>stat(s.id)==='Not started').length}</b><span>Not started</span></div></div>
    <div class="card"><h3>Upload student registrations</h3>
    <p class="mut">Columns: <code>id, name, email, phone, centre</code>. A header row is optional; phone and centre can be blank. In Excel, save as CSV first, or copy the cells and paste them below.</p>
    <label for="sf">CSV file</label><input id="sf" type="file" accept=".csv,.txt,text/csv,text/plain" onchange="readFile(this)">
    <label for="sl">Or paste here</label><textarea id="sl" placeholder="id,name,email,phone,centre"></textarea>
    <div class="row" style="margin-top:10px"><button class="pri" onclick="loadStudents(false)">Add to list</button><button onclick="loadStudents(true)">Replace list</button><button onclick="sampleStuds()">Fill sample</button></div>
    <p class="mut" style="margin-top:10px">${studs.length?'Login now accepts only registered students, matched on Candidate ID and email.':'No students registered. Login is open to any ID and email.'}</p></div>
    <div class="card"><h3>Registered students</h3><div class="tw"><table><tr><th>Candidate ID</th><th>Name</th><th>Email</th><th>Phone</th><th>Centre</th><th>Status</th><th></th></tr>
    ${studs.length?studs.map(s=>`<tr><td>${esc(s.id)}</td><td>${esc(s.name)}</td><td>${esc(s.email)}</td><td>${esc(s.phone||'')}</td><td>${esc(s.centre||'')}</td><td>${stat(s.id)}</td><td><button onclick="delStud('${esc(s.id)}')">Remove</button></td></tr>`).join(''):'<tr><td colspan="7" class="mut">No students yet. Upload a file above.</td></tr>'}</table></div>
    ${studs.length?'<div class="row" style="margin-top:12px"><button class="bad" onclick="clearStuds()">Remove all students</button></div>':''}</div>`;
    if(tab==='config')body=`<div class="card"><h3>Exam settings</h3><label for="cn">Questions per candidate (bank has ${bank.length}; use 100 with a full bank)</label><input id="cn" type="number" min="1" value="${cfg.n}"><label for="cm">Duration (minutes)</label><input id="cm" type="number" min="1" value="${cfg.mins}"><div class="row" style="margin-top:12px"><button class="pri" onclick="setCfg()">Save settings</button></div>
    <p class="mut" style="margin-top:14px">Each candidate gets a different question order and option order, generated when they sign in.</p></div>`;
    if(tab==='bank')body=`<div class="card"><h3>Replace question bank</h3><p class="mut">Paste JSON, or one question per line as:<br><code>Question | Option A | Option B | Option C | Option D | Correct letter</code></p><textarea id="bk" placeholder="What is 2+2? | 3 | 4 | 5 | 6 | B"></textarea><div class="row" style="margin-top:10px"><button class="pri" onclick="loadBank()">Load questions</button></div><p class="mut" style="margin-top:12px">Current bank: ${bank.length} questions.</p></div>`;
    if(tab==='log')body=`<div class="card"><h3>Audit log</h3><div class="log">${logs.length?logs.map(l=>esc(l.t)+' — '+esc(l.m)).join('<br>'):'No events yet.'}</div><div class="row" style="margin-top:12px"><button class="bad" onclick="resetAll()">Erase all data</button></div></div>`;
    a.innerHTML=`<div class="tabs">${T.map(t=>`<button class="${tab===t[0]?'on':''}" onclick="tab='${t[0]}';msg='';R()">${t[1]}</button>`).join('')}</div>${msg?`<p class="ok">${esc(msg)}</p>`:''}${body}`;
  }
}
/* Resume an interrupted session after reload */
R();
