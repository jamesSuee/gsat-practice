'use strict';
// The tab marker restores a refresh. Closing a tab leaves all papers on the dashboard.
const draftKey='gsat-current-v2';
let clockBase=0, clockSince=null;
function resetTimer(ms=0){
  clockBase=ms;
  clockSince=document.hidden?null:Date.now();
}
function activeTime(){
  return clockBase+(clockSince===null?0:Math.max(0,Date.now()-clockSince));
}
function suspendClock(){
  clockBase=activeTime();clockSince=null;
  if(mode==='exam'&&!submitted)saveDraft();
}
function restartClock(){
  if(clockSince===null&&!document.hidden)clockSince=Date.now();
}
document.addEventListener('visibilitychange',()=>document.hidden?suspendClock():restartClock());
window.addEventListener('pagehide',suspendClock);
window.addEventListener('pageshow',restartClock);
function saveDraft(){
  const active=mode==='exam'&&!submitted;
  if(active){
    saved.drafts??={};
    saved.drafts[paper.id]={paper:paper.id,index,number:questions[index].number,answers:{...answers},
      marks:[...marks],started,ms:activeTime(),updated:Date.now()};
    persist();
  }
  try{
    if(active)sessionStorage.setItem(draftKey,JSON.stringify({resume:paper.id}));
    else sessionStorage.removeItem(draftKey);
  }catch{}
}
function restoreDraft(id){
  try{
    const marker=id?{resume:id}:JSON.parse(sessionStorage.getItem(draftKey)||'null');
    const d=marker?.resume?saved.drafts?.[marker.resume]:marker;
    if(!d||!byPaper(d.paper))return false;
    selectPaper(byPaper(d.paper));
    validateDraft(d,paper);
    const number=d.number??(paper.legacy||paper.previous||[])[d.index];
    index=number===undefined?d.index:questions.findIndex(q=>q.number===number);
    if(index<0)index=d.index;
    answers={...d.answers};marks=new Set(d.marks);
    started=d.started;attempt=null;submitted=false;
    resetTimer(d.ms??Math.max(0,Date.now()-started));
    return true;
  }catch{return false}
}
function resumeCard(d){
  const p=byPaper(d.paper);
  return choice('resume:'+p.id,'續',labelFor(p),'第 '+(d.index+1)+' / '+p.questions.length+' 題 · '+duration((d.ms||0)/1000));
}
function resumeSection(){
  const drafts=Object.values(saved.drafts||{}).filter(d=>byPaper(d.paper)).sort((a,b)=>b.updated-a.updated);
  if(!drafts.length)return '';
  return '<h2>繼續作答</h2>'+resumeCard(drafts[0])+(drafts.length>1?'<details><summary>其他未完成試卷（'+(drafts.length-1)+'）</summary>'+drafts.slice(1).map(resumeCard).join('')+'</details>':'');
}
function learningLinks(){
  return '<div class="actions">'+btn('insights','學習統計','soft')+btn('backup','備份與還原','soft')+'</div>';
}
let groupFilter='',groupOptions=[],showMastered=false,reviewStats=new Map();
function logRetry(q){
  (saved.retries??=[]).push({id:q.id,time:Date.now(),ok:q.written?null:correct(q),elapsed:Math.floor(activeTime()/1000)});
}
function summarizeMistakes(){
  const stats=new Map();
  function get(id){
    if(!stats.has(id))stats.set(id,{errors:0,retries:0,streak:0,time:0});
    return stats.get(id);
  }
  const events=Object.entries(saved.baseline||{}).map(([id,time])=>({id,time,ok:false}));
  for(const h of saved.history)if(h.missed){
    const missed=new Set(h.missed);
    for(const id of new Set([...h.missed,...Object.keys(h.answers)]))
      events.push({id,time:h.time,ok:!missed.has(id)});
  }
  for(const r of saved.retries||[])if(r.ok!==null)events.push({...r,retry:true});
  for(const e of events.sort((a,b)=>a.time-b.time)){
    const s=get(e.id);s.time=e.time;
    if(e.retry)s.retries++;
    if(e.ok)s.streak++;else{s.errors++;s.streak=0}
  }
  for(const [id,v] of Object.entries(saved.wrong)){
    const s=get(id);s.errors=Math.max(1,s.errors);s.streak=0;s.time=v.time;
  }
  return stats;
}
function skill(s){
  return !s?'尚未重練':(s.streak>=2?'已熟練':s.streak?'已答對':'待複習')+' · 錯漏 '+s.errors+' 次 · 重練 '+s.retries+' 次';
}
function wrongFilter(){
  reviewStats=summarizeMistakes();
  if(showMastered){
    rows=[];
    for(const p of papers)if(!shelfSubject||p.subject===shelfSubject)for(const q of p.questions){
      const id=p.id+'-'+q.number,s=reviewStats.get(id);
      if(s?.errors&&!saved.wrong[id])rows.push({p,id,n:q.number,time:s.time});
    }
    rows.sort((a,b)=>b.time-a.time);
  }
  return '<div class="actions">'+btn('misses','待複習',showMastered?'soft':'primary')+btn('cleared','已答對',showMastered?'primary':'soft')+'</div><small>連續答對兩次為已熟練。錯漏含交卷時未答的計分題，次數從更新後累計。</small>';
}
function studyRow(k,r,j){
  const note=saved.notes?.[r.id];
  const detail=k==='wrong'?skill(reviewStats.get(r.id)):esc(note?.group||'未分類')+' · '+dateFor(r.time);
  return '<div class="study-row">'+choice('retry:'+j,'Q'+esc(r.n),labelFor(r.p),detail)+
    (k==='wrong'&&saved.wrong[r.id]?btn('lastError:'+j,'看上次錯題解析','soft'):'')+
    (k==='stars'?'<div class="note-line"><span>'+esc(note?.text||'')+'</span>'+btn('editNote:'+j,'分類與筆記','soft')+'</div>':'')+'</div>';
}
function retryInfo(q){
  const note=saved.notes?.[q.id]?.text;
  return (note?'<details><summary>我的筆記</summary><p class="personal">'+esc(note)+'</p></details>':'')+
    (shelfName==='wrong'?'<small>'+skill(summarizeMistakes().get(q.id))+'</small>':'');
}
function editNote(j){
  const note=saved.notes?.[rows[j].id]||{};
  const groups=[...new Set(Object.values(saved.notes||{}).map(n=>n.group).filter(Boolean))];
  popup('分類與筆記','<label>分類<input id="group" list="groups" maxlength="32" placeholder="例如　考前複習"></label><datalist id="groups">'+groups.map(g=>'<option>'+esc(g)+'</option>').join('')+
    '</datalist><label>個人筆記<textarea id="personal" rows="5" maxlength="2000"></textarea></label><div class="actions">'+btn('close','取消','soft')+btn('storeNote:'+j,'儲存')+'</div>');
  document.getElementById('group').value=note.group||'';
  document.getElementById('personal').value=note.text||'';
}
document.addEventListener('change',e=>{
  if(e.target.id==='category'){
    groupFilter=groupOptions[Number(e.target.value)-1]||'';
    shelf('stars',shelfSubject);
  }
  if(e.target.id==='restoreFile'&&e.target.files?.length)readBackup(e.target.files[0]);
});
function duration(seconds){
  const m=Math.floor(seconds/60);
  return m>=60?Math.floor(m/60)+' 小時 '+m%60+' 分':m?m+' 分 '+Math.floor(seconds%60)+' 秒':Math.floor(seconds)+' 秒';
}
function trend(scores){
  if(!scores.length)return '';
  const a=scores.slice(0,12).reverse(),pts=a.map((s,i)=>[a.length===1?156:30+260*i/(a.length-1),112-s*.88]);
  const label='最近 '+a.length+' 次，從舊到新，'+a.join('、')+' 分';
  return '<section class="card graph"><h2>成績趨勢</h2><small>最近 '+a.length+' 次 · 由左至右為舊到新</small>'+
    '<svg viewBox="0 0 310 132" role="img" aria-label="'+label+'">'+[0,50,100].map(s=>'<text x="0" y="'+(116-s*.88)+'">'+s+'</text><path d="M25 '+(112-s*.88)+'h275"/>').join('')+
    '<polyline points="'+pts.join(' ')+'"/>'+pts.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="4"/><text text-anchor="middle" x="'+x+'" y="'+(y-9)+'">'+a[i]+'</text>').join('')+'</svg></section>';
}
function dayKey(d){return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()}
function insights(){
  const days=new Map();let totalCount=0,seconds=0;
  function add(t,n,s){
    const k=dayKey(new Date(t));days.set(k,(days.get(k)||0)+n);
    totalCount+=n;seconds+=s||0;
  }
  for(const h of saved.history){
    const p=byPaper(h.paper);
    if(!p)continue;
    const n=p.questions.filter(q=>{
      const v=h.answers[p.id+'-'+q.number];
      if(!v||q.void)return false;
      if(q.lab&&labValid(v)){
        const d=JSON.parse(v);
        return d.a||d.b||d.reason?.trim()||d.formula||d.pairs?.length||d.ink?.length;
      }
      return q.fill?v.replace(/_/g,''):v.trim();
    }).length;
    add(h.time,n,h.elapsed);
  }
  for(const r of saved.retries||[])add(r.time,1,r.elapsed);
  const date=new Date(),today=days.get(dayKey(date))||0;
  let streak=0;
  if(!today)date.setDate(date.getDate()-1);
  while(days.get(dayKey(date))){streak++;date.setDate(date.getDate()-1)}
  const week=Array.from({length:7},(_,i)=>{
    const d=new Date();d.setDate(d.getDate()+i-6);
    return {label:i===6?'今天':(d.getMonth()+1)+'/'+d.getDate(),n:days.get(dayKey(d))||0};
  });
  const peak=Math.max(1,...week.map(d=>d.n));
  const daily=[...days.entries()].filter(([,count])=>count).sort(([a],[b])=>b.localeCompare(a,'en',{numeric:true}))
    .map(([day,count])=>'<div class="row"><span>'+day+'</span><b>'+count+' 題</b></div>').join('');
  const summary=subjects.map((s,i)=>{
    const a=saved.history.filter(h=>h.total&&byPaper(h.paper)?.subject===s).map(h=>Math.round(100*h.count/h.total));
    return choice('subjectStats:'+i,s.slice(0,1),s+' · '+a.length+' 次',a.length?'平均 '+Math.round(a.reduce((x,y)=>x+y,0)/a.length)+' 分 · 最高 '+Math.max(...a)+' 分':'尚無計分試卷');
  }).join('');
  show('insights','學習統計','<div class="row"><h1>學習統計</h1>'+btn('home','回首頁','soft')+'</div>'+
    '<section class="card"><h2>今天練習 '+today+' 題</h2><p>連續 '+streak+' 天 · 累積 '+totalCount+' 題 · '+duration(seconds)+'</p><div class="week">'+week.map(d=>'<div>'+d.n+'<i style="height:'+Math.round(d.n/peak*88)+'px"></i>'+d.label+'</div>').join('')+'</div></section>'+
    (daily?'<details class="card"><summary>每日練習明細</summary>'+daily+'</details>':'')+
    '<small>依交卷或單題核對日期統計，重做會再次計入。未交卷試卷不列入。連續天數計至今天，今天還沒練習時計至昨天。</small><h2>各科成績</h2><small>點選科目查看趨勢和歷次試卷。寫作不計分。</small>'+summary);
}
function ensure(ok){if(!ok)throw Error('invalid record')}
const recordObject=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const natural=v=>Number.isSafeInteger(v)&&v>=0;
const stamp=v=>natural(v)&&v>0&&v<8640000000000000;
function validateAnswers(a,p,strict){
  ensure(recordObject(a));
  for(const [id,v] of Object.entries(a)){
    const q=p.questions.find(x=>p.id+'-'+x.number===id);
    ensure(q&&typeof v==='string'&&v.length<=150000);
    if(q.lab){
      ensure(labValid(v));
      const d=JSON.parse(v);
      ensure(recordObject(d)&&[d.reason,d.formula,d.a,d.b].every(t=>t===undefined||typeof t==='string'));
      ensure(d.self==null||[0,1,2].includes(d.self));
      ensure(!('pairs' in d)||Array.isArray(d.pairs)&&d.pairs.every(i=>natural(i)&&i<atoms.length));
      ensure(!('ink' in d)||Array.isArray(d.ink)&&d.ink.every(line=>Array.isArray(line)&&line.every(pt=>Array.isArray(pt)&&pt.length===2&&pt.every(Number.isFinite))));
    }else if(strict)ensure(validEntry({...q,keys:q.options},v));
  }
}
function validateDraft(d,p){
  ensure(recordObject(d)&&d.paper===p.id&&natural(d.index)&&p.questions[d.index]&&stamp(d.started)&&Array.isArray(d.marks));
  ensure(d.marks.every(id=>p.questions.some(q=>p.id+'-'+q.number===id)));
  ensure((d.ms===undefined||natural(d.ms))&&(d.updated===undefined||stamp(d.updated)));
  validateAnswers(d.answers,p,true);
}
function validateProfile(data){
  ensure(recordObject(data)&&recordObject(data.stars)&&recordObject(data.wrong)&&Array.isArray(data.history));
  const ids=new Set(papers.flatMap(p=>p.questions.map(q=>p.id+'-'+q.number)));
  for(const [id,t] of Object.entries(data.stars))ensure(ids.has(id)&&stamp(t));
  for(const [id,r] of Object.entries(data.wrong))ensure(ids.has(id)&&stamp(r.time)&&typeof r.answer==='string');
  for(const h of data.history){
    const p=byPaper(h.paper);
    ensure(p&&stamp(h.time)&&natural(h.elapsed)&&natural(h.count)&&natural(h.total)&&h.count<=h.total&&h.total<=p.questions.length);
    validateAnswers(h.answers,p,false);
    if(h.missed!==undefined)ensure(Array.isArray(h.missed)&&h.missed.every(id=>ids.has(id)&&id.startsWith(p.id+'-')));
  }
  const {drafts={},notes={},retries=[],large=false,baseline={}}=data;
  ensure(recordObject(baseline));
  for(const [id,t] of Object.entries(baseline))ensure(ids.has(id)&&stamp(t));
  ensure(recordObject(drafts)&&recordObject(notes)&&Array.isArray(retries)&&typeof large==='boolean');
  for(const [id,d] of Object.entries(drafts))validateDraft(d,byPaper(id));
  for(const [id,n] of Object.entries(notes))ensure(ids.has(id)&&typeof n.group==='string'&&n.group.length<=32&&typeof n.text==='string'&&n.text.length<=2000);
  for(const r of retries)ensure(ids.has(r.id)&&stamp(r.time)&&natural(r.elapsed)&&[true,false,null].includes(r.ok));
  return {stars:data.stars,wrong:data.wrong,history:data.history,drafts,notes,retries,large,baseline};
}
function inventory(s){
  return '收藏 '+Object.keys(s.stars).length+' 題 · 錯題 '+Object.keys(s.wrong).length+' 題 · 成績 '+s.history.length+' 筆 · 進度 '+Object.keys(s.drafts||{}).length+' 份 · 筆記 '+Object.keys(s.notes||{}).length+' 筆 · 重練 '+(s.retries||[]).length+' 次';
}
function backupPage(message=''){
  show('backup','備份與還原','<div class="row"><h1>備份與還原</h1>'+btn('home','回首頁','soft')+'</div>'+
    (message?'<p class="card green" role="status">'+message+'</p>':'')+
    '<section class="card"><h2>本機學習紀錄</h2><p>'+inventory(saved)+'</p><p class="muted">備份含作答內容、收藏、筆記、錯題、重練、成績、未交卷進度與字級設定。請妥善保管檔案。</p>'+
    '<div class="actions">'+btn('exportStudy','匯出備份')+btn('importStudy','匯入備份','soft')+'</div><input type="file" hidden id="restoreFile" accept=".json,application/json"></section>'+
    '<section class="card"><h2>在 iPhone 保留紀錄</h2><p>匯出後，從下載項目將 JSON 存到「檔案」中的 iCloud Drive。換機、換網址或清除網站資料前，請先備份。</p>'+
    '<p>要加入主畫面，請在 Safari 開啟練習網址，點分享，選「加入主畫面」。若新入口沒有舊紀錄，可從這裡匯入備份。</p><small>備份需手動匯出。使用 Mac 預覽網址時，請保持預覽程式開啟並連上同一個 Wi-Fi。</small></section>');
}
function exportStudy(){
  const blob=new Blob([JSON.stringify({format:'gsat-study',version:1,created:Date.now(),data:saved})],{type:'application/json'});
  const link=document.createElement('a');link.href=URL.createObjectURL(blob);
  link.download='學測練習-'+dayKey(new Date())+'-'+Date.now()+'.json';
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),60000);
}
let pendingStudy=null;
async function readBackup(file){
  pendingStudy=null;
  document.getElementById('restoreFile').value='';
  try{
    ensure(file.size<=16*1024*1024);
    const pack=JSON.parse(await file.text());
    ensure(pack.format==='gsat-study'&&pack.version===1&&stamp(pack.created));
    const next=validateProfile(pack.data);
    if(mode!=='backup')return;
    pendingStudy=next;
    popup('確認還原備份？','<p>備份日期　'+dateFor(pack.created)+'</p><p>'+inventory(next)+'</p><p>還原會取代此瀏覽器的全部學習紀錄。若要保留目前進度，請先取消並匯出。</p><div class="actions">'+btn('close','取消','soft')+btn('applyStudy','確認取代')+'</div>');
  }catch{
    if(mode==='backup')popup('無法匯入','<p>備份格式、版本、大小或題號不符。原有紀錄未變更。</p>'+btn('close','返回'));
  }
}
function learningAction(cmd,arg){
  switch(cmd){
    case 'resume':
      if(restoreDraft(arg))question();
      else popup('進度無法載入','<p>進度與目前試卷不符，請先備份。</p>'+btn('close','返回'));
      break;
    case 'discard':
      popup('放棄這份進度？','<p>將清除這次未交卷的答案，保留收藏、成績和其他試卷進度。</p><div class="actions">'+btn('close','取消','soft')+btn('discardNow','確認放棄')+'</div>');break;
    case 'discardNow':
      if(mode==='exam'&&modal.open){
        delete saved.drafts?.[paper.id];persist();modal.close();answers={};marks.clear();library();
      }
      break;
    case 'restart':modal.close();start();break;
    case 'insights':insights();break;
    case 'subjectStats':shelf('history',subjects[Number(arg)]);break;
    case 'backup':backupPage();break;
    case 'exportStudy':exportStudy();break;
    case 'importStudy':document.getElementById('restoreFile').click();break;
    case 'applyStudy':
      if(!pendingStudy||!modal.open||mode!=='backup')break;
      try{localStorage.setItem(studyKey,JSON.stringify(pendingStudy))}
      catch{popup('儲存空間不足','<p>原有紀錄未變更。</p>'+btn('close','返回'));break}
      saved=pendingStudy;temporary=false;pendingStudy=null;modal.close();backupPage('備份已還原。');break;
    case 'misses':case 'cleared':showMastered=cmd==='cleared';shelf('wrong',shelfSubject);break;
    case 'editNote':editNote(Number(arg));break;
    case 'storeNote':{
      const id=rows[Number(arg)].id;
      const group=document.getElementById('group').value.trim(),text=document.getElementById('personal').value.trim();
      saved.notes??={};
      if(group||text)saved.notes[id]={group,text};else delete saved.notes[id];
      persist();modal.close();groupFilter='';shelf('stars',shelfSubject);break;
    }
    default:return false;
  }
  return true;
}
