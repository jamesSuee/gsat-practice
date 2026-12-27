// One local profile per browser origin, including persistent drafts.
const studyKey='gsat.study.v1';
let saved={stars:{},wrong:{},history:[]}, temporary=false;
function readStudy(){
  try{
    const data=JSON.parse(localStorage.getItem(studyKey));
    if(data && data.stars && data.wrong && Array.isArray(data.history))saved=data;
  }catch{temporary=true}
}
// Preserve the last known miss for existing users, even after a successful retry.
function seedMistakes(){
  if(!saved.baseline)saved.baseline=Object.fromEntries(Object.entries(saved.wrong).map(([id,r])=>[id,r.time]));
}
readStudy();seedMistakes();
window.addEventListener('storage',event=>{
  if(event.key!==studyKey)return;
  readStudy();seedMistakes();
  if(mode==='exam')refresh();
  if(mode==='shelf')shelf(shelfName,shelfSubject);
});
function persist(){
  try{localStorage.setItem(studyKey,JSON.stringify(saved));temporary=false}
  catch{temporary=true}
  if(temporary)statusLabel.textContent='未能儲存，僅本頁有效';
}
function remember(q){
  if(saved.stars[q.id])delete saved.stars[q.id];
  else saved.stars[q.id]=Date.now();
  persist();
}
let attempt=null;
function recordAttempt(){
  delete saved.drafts?.[paper.id];
  let count=0;
  for(const q of questions){
    if(q.written)continue;
    if(correct(q)){delete saved.wrong[q.id];count++}
    else saved.wrong[q.id]={time:Date.now(),answer:answers[q.id]||''};
  }
  saved.history.unshift({version:3,paper:paper.id,time:Date.now(),count,total:questions.filter(q=>!q.written).length,elapsed,missed:questions.filter(q=>!q.written&&!correct(q)).map(q=>q.id),answers:{...answers}});
  attempt=saved.history[0];
  persist();
}
const byPaper=id=>papers.find(p=>p.id===id);
const labelFor=p=>p.year+' 年 '+p.paper;
const dateFor=t=>new Date(t).toLocaleString('zh-TW',{year:'numeric',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
const studyNames={wrong:'錯題本',stars:'我的收藏',history:'成績紀錄'};
const scoreText=r=>r.total?Math.round(r.count*100/r.total)+' 分':'寫作';
function dashboard(){
  const latest=saved.history[0], last=latest&&byPaper(latest.paper);
  const tiles=Object.entries(studyNames).map(([k,name])=>
    btn('shelf:'+k,'<small>'+name+'</small><strong>'+Object.keys(saved[k]).length+'</strong>'+(k==='history'?' 次':' 題'),'metric '+k)).join('');
  return resumeSection()+'<div class="metrics">'+tiles+'</div>'+
    learningLinks()+(last?'<h2>最近練習</h2>'+choice('past:0',scoreText(latest),labelFor(last),dateFor(latest.time)+' · 查看檢討'):'')+
    '<h2>選擇科目</h2><div class="subjects">'+subjects.map((s,i)=>choice('subject:'+i,['文','Aa','∑','理','社'][i],s,papers.filter(p=>p.subject===s).length+' 份試卷')).join('')+
    choice('bank:1','⋯','學測','全部科目')+'</div>'+
    '<footer>'+(temporary?'瀏覽器無法儲存，紀錄僅在此頁有效。':'紀錄保存在此瀏覽器與網址，清除網站資料會一併刪除。')+'</footer>';
}
let shelfName='wrong', shelfSubject='',rows=[],retryItem=null, grading=false;
function shelf(k,subjectFilter=''){
  shelfName=k;shelfSubject=subjectFilter;
  const history=k==='history';
  rows=[];
  if(history){
    saved.history.forEach((record,i)=>{
      const p=byPaper(record.paper);
      if(p)rows.push({p,i,record});
    });
  }else{
    for(const p of papers)for(const q of p.questions){
      const id=p.id+'-'+q.number,v=saved[k][id];
      if(v)rows.push({p,id,n:q.number,time:v.time||v});
    }
    rows.sort((a,b)=>b.time-a.time);
  }
  if(subjectFilter)rows=rows.filter(r=>r.p.subject===subjectFilter);
  const tabs=['',...subjects].map((s,i)=>btn('scope:'+i,s||'全部','tab'+(subjectFilter===s?' active':''))).join('');
  let body='';
  if(k==='stars'){
    const groups=[...new Set(rows.map(r=>saved.notes?.[r.id]?.group||''))].sort();
    if(groupFilter&&!groups.includes(groupFilter))groupFilter='';
    if(groups.some(Boolean)){
      body='<label>收藏分類<select id="category"><option value="">所有分類</option>'+groups.filter(Boolean).map((v,i)=>'<option value="'+(i+1)+'" '+(v===groupFilter?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>';
      groupOptions=groups.filter(Boolean);
    }
    if(groupFilter)rows=rows.filter(r=>saved.notes?.[r.id]?.group===groupFilter);
  }
  if(k==='wrong')body=wrongFilter();
  if(history&&rows.length){
    const scores=rows.filter(r=>r.record.total).map(r=>Math.round(100*r.record.count/r.record.total));
    body=trend(scores)+'<div class="stats card">練習次數<strong>'+rows.length+'</strong>最高分<strong>'+(scores.length?Math.max(...scores)+' 分':'—')+'</strong>平均分<strong>'+(scores.length?Math.round(scores.reduce((a,b)=>a+b,0)/scores.length):'—')+'</strong></div>';
  }
  body+=rows.map(({p,i,n,time,record},j)=>history?
    choice('past:'+i,scoreText(record),labelFor(p),dateFor(record.time)+(record.total?' · 答對 '+record.count+' / '+record.total:' · 查看作答')):
    studyRow(k,rows[j],j)).join('') ||
    '<p class="card">'+({wrong:showMastered?'還沒有重新答對的題目。':'沒有待複習的錯題。交卷後，答錯和漏答的題目會出現在這裡。',stars:'作答時點星號，就能把題目存到這裡。',history:'完成試卷後，就能查看每次的成績。'})[k]+'</p>';
  show('shelf',studyNames[k],'<div class="row"><h1>'+studyNames[k]+'</h1>'+btn('home','回首頁','soft')+'</div><div class="scopes">'+tabs+'</div>'+
   (k==='wrong'?'<small>答錯和漏答的題目會保留到下次答對。</small>':'')+body);
}
function withKeys(done){
  if(typeof solutions!=='undefined')return done();
  grading=true;
  const script=document.createElement('script');
  script.src='./solutions.js';
  script.onload=()=>{grading=false;done()};
  script.onerror=()=>{grading=false;popup('無法讀取答案',btn('close','請稍後再試','soft'))};
  document.head.append(script);
}
function explainLast(row){
  const miss=saved.wrong[row.id];
  if(!miss)return shelf('wrong',shelfSubject);
  withKeys(()=>{
    attempt=null;retryItem=row;selectPaper(row.p);
    index=questions.findIndex(q=>q.id===row.id);
    answers=miss.answer?{[row.id]:miss.answer}:{};
    submitted=true;drawRetry();
    const guide=app.querySelector('.guide');
    if(!guide?.querySelector?.('.solution-parts')&&guide?.querySelector?.('[data-action="previewGuide"]'))guideAction('previewGuide');
    guide?.scrollIntoView?.({block:'start'});
  });
}
function retry(j){
  resetTimer();attempt=null;retryItem=rows[j];selectPaper(retryItem.p);
  index=questions.findIndex(q=>q.number===retryItem.n);
  submitted=false;answers={};drawRetry();
}
function drawRetry(){
  const q=questions[index];
  const feedback=q.lab?'':submitted&&q.written?'<p>請對照原卷自行檢閱。</p>':submitted?'<div class="card"><strong class="'+(correct(q)?'green':'red')+'">'+
    (correct(q)?'答對了':'再試一次')+'</strong>　你的答案 '+displayAnswer(q,answers[q.id])+'　正確答案 '+keyLabel(q)+'</div>':'';
  show('retry','單題練習','<div class="row"><h2>'+title()+'</h2>'+btn('backShelf',studyNames[shelfName],'soft')+'</div>'+
    '<div class="row"><small>'+(q.written?'非選擇題':q.fill?'選填題':q.multi?'依原卷單選或複選':'單選題')+' · 不列入整卷成績</small><button class="star" data-action="pin" aria-label="收藏本題">★</button></div>'+
    (!submitted&&shelfName==='wrong'&&saved.wrong[q.id]?btn('lastError','看上次錯題解析','soft'):'')+
    stem(q)+retryInfo(q)+feedback+options(q,submitted)+(submitted?guideView(q):'')+'<footer id="count"></footer>'+
    (submitted?'<div class="actions">'+btn('again','再做一次','soft')+btn('backShelf','返回清單')+'</div>':btn('checkOne',q.written?'檢視作答':'核對答案')));
  renderCard(q);refresh();
  app.querySelector('#count').textContent='';
}
function studyAction(cmd,arg){
  if(cmd==='shelf'){groupFilter='';showMastered=false;return shelf(arg)}
  if(cmd==='scope')return shelf(shelfName,subjects[Number(arg)-1]||'');
  if(cmd==='past'){
    const h=saved.history[Number(arg)];
    return withKeys(()=>{
      selectPaper(byPaper(h.paper));
      attempt=h;
      if(paper.legacy&&h.total===paper.legacy.length&&h.total!==questions.length&&!h.version){
        questions=questions.filter(q=>paper.legacy.includes(q.number));total=questions.length;
      }
      if(paper.previous&&h.version!==3&&h.total!==questions.filter(q=>!q.written).length){
        const prev=questions.filter(q=>paper.previous.includes(q.number));
        if(prev.filter(q=>!q.written).length===h.total){questions=prev;total=prev.length}
      }
      answers={...h.answers};elapsed=h.elapsed;
      submitted=true;marks=new Set(questions.filter(q=>saved.stars[q.id]).map(q=>q.id));
      result();
    });
  }
  if(cmd==='lastError'&&mode==='shelf')return explainLast(rows[Number(arg)]);
  if(cmd==='lastError'&&mode==='retry')return explainLast(retryItem);
  if(cmd==='retry')return retry(Number(arg));
  if(cmd==='backShelf')return shelf(shelfName,shelfSubject);
  if(mode!=='retry')return;
  const q=questions[index];
  if(cmd==='again'){resetTimer();submitted=false;answers={};return drawRetry()}
  if(cmd==='pin'){remember(q);refresh();app.querySelector('#count').textContent=''}
  if(submitted)return;
  if(cmd==='choose'){pick(q,arg);refresh();app.querySelector('#count').textContent=''}
  if(cmd==='checkOne'){
    if(!complete(q)&&q.id!=='99/social-52')return popup('請先完成作答',btn('close','繼續作答'));
    if(q.written){logRetry(q);persist();submitted=true;return drawRetry()}
    withKeys(()=>{
      submitted=true;
      if(correct(q))delete saved.wrong[q.id];
      else saved.wrong[q.id]={time:Date.now(),answer:answers[q.id]};
      logRetry(q);persist();drawRetry();
    });
  }
}
