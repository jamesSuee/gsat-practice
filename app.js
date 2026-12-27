'use strict';
const app = document.querySelector('#app');
const modal = document.querySelector('#modal');
const statusLabel = document.querySelector('#status');
const checkingDisplay=Boolean(app.dataset?.audit);
const subjects=['國文','英文','數學','自然','社會'];
let subject='英文', paper, questions=[], total=0, loading=false;
const title=()=>paper.year+' 年學測'+paper.paper;
const currentItem=()=>mode==='review'?filtered()[index]:questions[index];
const letters=q=>[...q.keys];
const official=q=>solutions[paper.id].answers[q.number];
const accepted=q=>[official(q),...(solutions[paper.id].alternatives?.[q.number]||[])];
const keyLabel=q=>accepted(q).map(v=>displayAnswer(q,v)).join(' 或 ');
function selectPaper(p){
  paper=p;
  subject=p.subject;
  scans.select(p);
  questions=p.questions.map(item=>{
    const isEnglish=p.id==='115/english';
    const text=item.full?null:isEnglish?bank.questions.find(q=>q.number===item.number):cards[p.id]?.[item.number];
    const context=isEnglish && item.number===38 ? bank.questions.find(q=>q.number===37) : null;
    return {
      continuation:item.continuation,note:text?.note,full:item.full,extra:item.extra,void:item.void,band:item.band,fill:item.fill, first:item.first,layout:item.layout,lab:item.lab, written:item.written, id:p.id+'-'+item.number, number:item.number, contextPage:item.contextPage, page:item.page, keys:item.options,
      options:text?.options, question:text?.question, passage:text?.passage||context?.passage,
      groupId:text?.groupId||context?.groupId, explanation:text?.explanation,
      multi:item.written?false:item.multi?true:p.subject==='數學' ? !item.fill&&!item.written&&item.number!==18&&item.number>p.singleEnd :
        (p.subject==='自然'&&!item.lab) || (p.subject!=='英文' && item.options.length>4),
    };
  });
  total=questions.length;
}
const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const art = `<svg viewBox="0 0 180 144" aria-hidden="true">
<circle cx="92" cy="72" r="68" fill="#234a81"/>
<g transform="rotate(-12 85 75)"><rect x="34" y="21" width="86" height="112" rx="9" fill="#709be2"/></g>
<g transform="rotate(9 100 70)"><rect x="53" y="12" width="86" height="113" rx="9" fill="#fff"/>
<path d="M68 31h41m-41 8h25M86 57h36M86 78h36M86 99h36" stroke="#99b8e8" stroke-width="5" stroke-linecap="round"/>
<g fill="none" stroke="#2f68d8" stroke-width="2"><circle cx="72" cy="57" r="6"/><circle cx="72" cy="78" r="6"/><circle cx="72" cy="99" r="6"/></g>
<path d="M67 76l5 5 10-12" stroke="#2f68d8" stroke-width="4" fill="none"/></g>
<g transform="rotate(34 142 82)"><rect x="136" y="42" width="12" height="77" rx="3" fill="#ffbf54"/><path d="M136 118h12l-6 14Z" fill="#ffe1ae"/><path d="M136 53h12" stroke="white" stroke-width="4"/></g></svg>`;
const hero = (label,title,sub) => `<section class="hero"><small>${label}</small><h1>${title}</h1><p>${sub}</p>${art}</section>`;
const btn = (action,title,style='primary',disabled=false) =>
  `<button class="${style}" data-action="${action}" ${disabled?'disabled':''}>${title}</button>`;
let mode = 'bank', index = 0, answers = {}, marks = new Set(), submitted = false;
let started, elapsed, filter = '全部';
const correct = q => !q.written && submitted && accepted(q).includes(answers[q.id]??'');
const filtered = () => questions.filter(q => filter === '全部' || (filter==='非選'?q.written:filter === '收藏' ? Boolean(saved.stars[q.id]) : !q.written && !correct(q)));

function show(page, title, html) {
  mode = page;
  app.className = page;
  if(app.dataset)app.dataset.large=String(Boolean(saved.large));
  statusLabel.textContent = temporary?'紀錄僅本頁有效':title;
  app.innerHTML = html;
  if(checkingDisplay)return;
  app.focus({preventScroll:true});
  window.scrollTo(0,0);
}
function choice(action,icon,name,sub){
  return `<button class="choice" data-action="${action}"><b>${icon}</b>
    <span>${name}<small>${sub}</small></span><i>›</i></button>`;
}
function library(step=0){
  const path=['題庫','學測',subject,paper?.year+' 年'];
  const crumbs=path.slice(0,step+1).map((s,i)=>i===step?s:btn('bank:'+i,s,'')).join(' › ');
  const group=papers.filter(p=>p.subject===subject);
  let card, heading='考古題練習', sub='95–115 學年度 ・ 五科歷屆試題';
  if(step===0){
    scans.select(null);
    heading='今天想練哪一科？';
    sub='95–115 學年度 · 119 份學測試卷';
    card=dashboard();
  }else if(step===1){
    heading='學科能力測驗';
    card='<h2>選擇科目</h2>'+subjects.map((name,i)=>choice('subject:'+i,
      ['文','Aa','∑','理','社'][i],name,['國文、國綜與國寫','詞彙、綜合測驗與閱讀','數學、數學 A 與數學 B','物理、化學、生物與地科','歷史、地理與公民'][i])).join('');
  }else if(step===2){
    heading='學測'+subject;
    sub='95–115 學年度 ・ '+group.length+' 份試卷';
    const section=(name,list)=>'<h2>'+name+'</h2><div class="years">'+list.map(p=>
      choice('paper:'+p.id,p.year,p.year+' 年 '+p.paper.replace(/^數學([AB])$/, '數學 $1'),p.subject==='數學'?(p.year>=111?'全卷 20 題 · 含選填與非選':'全卷 20 題 · 含字母選填'):p.questions.length?p.questions.length+' 題可練習':'寫作試卷 ・ 閱讀原題')).join('')+'</div>';
    card=subject==='數學'?section('115 學測數學',group.filter(p=>p.year===115))+
      section('歷年試卷',group.filter(p=>p.year!==115)):section('選擇年度與試卷',group);
  }else{
    heading=title();
    sub=total?total+' 題 ・ 保留原卷題號':paper.pageCount+' 頁 ・ 寫作練習';
    card=total?`<section class="card rules"><h2>作答規則</h2>${subject==='數學'?'<p>選填題依原卷格號逐格輸入，負號也占一格。整題完全相符才算答對。'+(paper.year>=111?'第 19、20 題保留過程供自行檢閱，不計入練習分數。':'字母題可放大原卷，對照編號填答。')+'</p>':paper.id==='115/science'?'<p>第 41、42 題另外評分，交卷後請到檢討頁完成自評。這兩題不列入選擇題百分制。</p>':''}
      <p>可以修改答案、收藏或跳題。交卷後才會顯示答案與成績。</p>
      <p class="muted">依試卷指示作答，複選需完全相符。自動計分題依答對比例換算百分制。非選題可輸入答案或作答紀錄，交卷後自行檢閱，官方無答案題不計分。</p>
      <p class="muted">圖表可點擊放大。題組和跨頁內容可在題目卡內查看原卷。</p></section>${btn('start','開始作答')}`:
      '<section class="card"><h2>國寫練習</h2><p>請閱讀原卷並自行練習寫作，本卷不自動評分。</p></section>'+btn('start','閱讀試卷');
  }
  if(step===3&&saved.drafts?.[paper.id])card=resumeCard(saved.drafts[paper.id])+card.replace('開始作答','重新開始');
  show('bank','學測題庫',hero('學測  /  歷屆試題',heading,sub)+
    `<div class="crumbs">${step?crumbs:'我的學習'}</div>${card}<footer>試題來源 ・ 大學入學考試中心</footer>`);
}
function renderCard(q){
  scans.reset(q);
  if(!q?.question)scans.attach(q);
  else app.querySelector('.source-card')?.addEventListener?.('toggle',e=>{
    if(e.target.open)scans.attach(q);
  });
}

function validEntry(q,v){
  if(q.lab)return labValid(v);
  if(q.written)return v.length<=4000;
  if(q.fill)return v.length===q.fill&&/^[0-9_-]+$/.test(v);
  return [...v].every(k=>q.keys.includes(k));
}
function complete(q){
  const v=answers[q.id];
  if(q.void)return true;
  if(q.lab)return labComplete(q);
  return !!v?.trim()&&(!q.fill||!v.includes('_'));
}
function displayAnswer(q,v){
  if(!v)return '未作答';
  if(!q.fill)return esc(v);
  const digits=esc(v).replaceAll('_','□');
  let i=0;
  return q.layout?esc(q.layout).replaceAll('#',()=>digits[i++]).replaceAll('/',' / '):
    [...digits].map((d,j)=>(q.first+j)+'格 '+d).join(' · ');
}
let activeSlot=0;
function fillFields(q){
  activeSlot=0;
  let i=0;
  const cell=()=>{
    const j=i++,label=q.first?q.first+j:q.number+'-'+(j+1),v=answers[q.id]?.[j];
    return `<label>${label}<input inputmode="numeric" autocomplete="off" maxlength="1" aria-label="${label}" data-cell="${j}" value="${!v||v==='_'?'':v}"></label>`;
  };
  const line=t=>esc(t).replaceAll('#',cell);
  const content=q.first?line('#'.repeat(q.fill)):q.layout.split(/([，<])/).map(part=>{
    if(part.includes('/')){
      const [a,b]=part.split('/');
      return '<div class="fraction"><div>'+line(a)+'</div><div>'+line(b)+'</div></div>';
    }
    return line(part);
  }).join('');
  return '<section class="card"><div class="row"><strong>選填題 · 對照格號</strong>'+btn('minusCell','− 負號','soft')+'</div><div class="slots fraction-wrap">'+content+'</div><small>每格限一位數或負號。先點格子，再輸入。</small></section>';
}
document.addEventListener('focusin',e=>{if(e.target.dataset?.cell!==undefined){activeSlot=Number(e.target.dataset.cell);e.target.select()}});
document.addEventListener('input',e=>{
  if(submitted||!['exam','retry'].includes(mode))return;
  const field=e.target,q=currentItem();
  if(q.lab)return labInput(q,field);
  if(q.written&&field.id==='work')answers[q.id]=field.value;
  else if(q.fill&&field.dataset.cell!==undefined){
    const i=Number(field.dataset.cell);
    field.value=field.value.normalize('NFKC').replace(/−/g,'-').replace(/[^0-9-]/g,'').slice(-1);
    const cells=[...(answers[q.id]||'_'.repeat(q.fill))];
    cells[i]=field.value||'_';
    answers[q.id]=cells.join('');
    if(field.value)app.querySelectorAll('[data-cell]')[i+1]?.focus();
  }else return;
  if(!answers[q.id].trim())delete answers[q.id];
  if(mode==='exam'){refresh();saveDraft()}
});
function options(q,reviewing=false){
  if(q.void)return '<p class="card">大考中心公告本題無答案，供閱讀，不納入練習分數。</p>';
  if(q.lab)return labView(q,reviewing);
  if(q.written)return reviewing?'<div class="card stem">你的作答\n'+esc(answers[q.id]||'未作答')+'</div>':
    '<label>非選擇題 · 交卷後自行檢閱<textarea id="work" rows="5" maxlength="4000" placeholder="輸入答案、寫作內容或紙筆作答紀錄">'+esc(answers[q.id]||'')+'</textarea></label>';
  if(q.fill)return reviewing?'':fillFields(q);
  const answer=reviewing?(correct(q)&&answers[q.id]?answers[q.id]:official(q)):'';
  const list=letters(q).map(k=>{
    const text=q.options?.[k];
    const label=`<b>${k}</b>${text?'<span>'+esc(text)+'</span>':''}`;
    if(!reviewing)return btn('choose:'+k,label,'option');
    const css=answer.includes(k)?'good':answers[q.id]?.includes(k)?'bad':'';
    return `<div class="option ${css}">${label}</div>`;
  });
  return (q.id==='99/social-52'&&!reviewing?'<small>再點一次可取消選擇。</small>':'')+`<div class="options${q.options?'':' tiles'}">${list.join('')}</div>`;
}
function start() {
  if(total!==paper.questions.length)selectPaper(paper);
  attempt=null;if(!checkingDisplay)resetTimer();
  index=0; answers={}; marks=new Set(); submitted=false; started=Date.now();
  if(!total){
    show('written','國寫練習',`<h2>${title()}</h2><article class="card"><div id="scan"></div></article>${btn('home','回到題庫','soft')}`);
    renderCard(null);
    return;
  }
  question();
}
function question(sameGroup=false) {
  if (submitted) return;
  const q=questions[index];
  show('exam','作答中',`<div class="row"><div><h2>${title()}</h2><small>第 ${index+1} / ${total} 題</small></div>
    <div class="actions"><button class="star" data-action="mark" aria-label="收藏本題">★</button>${btn('list','題目列表','soft')}</div></div>
    <progress max="${total}" value="${index+1}" aria-label="題目進度"></progress>
    ${stem(q,sameGroup)}
    ${q.multi?'<small>依原題指示單選或複選，再按一次可取消。</small>':''}
    ${options(q)}
    <footer id="count" aria-live="polite"></footer>
    <div class="actions pager">${btn('prev','上一題','soft',!index)}${q.passage?btn('reading','看文章','soft'):''}${index===total-1?btn('submit','交卷'):btn('next','下一題')}</div>`);
  renderCard(q);
  refresh();
}
function stem(q,sameGroup=false) {
  const blank = '【'+q.number+'】';
  const passage = q.passage ? esc(q.passage).replace(blank, '<mark>'+blank+'</mark>') : '';
  const reading = passage ? `<details ${sameGroup && !passage.includes('<mark>')?'':'open'}>
    <summary>題組文章</summary><p class="passage" lang="en">${passage}</p></details>` : '';
  return `<article class="card"><div class="row"><span class="num">${q.extra?'':'Q'}${q.number}</span>${btn('font',q.question?'Aa 字級':'放大題圖','type-size')}</div>${reading}
    ${q.question?`<p class="stem">${esc(q.question)}</p>
      <details class="source-card"><summary>查看原卷</summary><div id="scan"></div></details>`:'<div id="scan"></div>'}${q.note?'<p class="stem">註解　'+esc(q.note)+'</p>':''}</article>`;
}
function refresh() {
  const id=questions[index].id;
  const star=app.querySelector('.star');
  star.classList.toggle('gold',Boolean(saved.stars[id]));
  star.setAttribute('aria-pressed',String(Boolean(saved.stars[id])));
  app.querySelectorAll('.option').forEach((el,i)=>{
    const selected=Boolean(answers[id]?.includes(questions[index].keys[i]));
    el.classList.toggle('selected',selected);
    el.setAttribute('aria-pressed',String(selected));
  });
  app.querySelector('#count').textContent='已作答 '+questions.filter(complete).length+' / '+total+' 題 ・ 交卷後可核對答案';
}
function popup(title,body) {
  modal.className='';
  modal.innerHTML=`<h2 id="dialog-title">${title}</h2>${body}`;
  if (!modal.open) modal.showModal();
  modal.scrollTop=0;
}
function result() {
  if (!submitted) return;
  const count=questions.filter(correct).length;
  const graded=questions.filter(q=>!q.written).length;
  const score=graded?Math.round(100*count/graded):0;
  const time=Math.floor(elapsed/60)+' 分 '+elapsed%60+' 秒';
  show('result','考試結果',hero(title(),graded?score+' 分':'已完成寫作',graded?'答對 '+count+' / '+graded+' 題':'可在檢討中查看本次作答')+
    (questions.some(q=>q.lab)?labSummary():graded<total?'<p class="card">非選題與無答案題不計入百分制，可在檢討中查看。</p>':'')+
    `<div class="stats card">${graded?`<div>答對<strong class="green">${count}</strong></div><div>答錯<strong class="red">${graded-count}</strong></div>`:''}<div>作答時間<strong>${time}</strong></div></div>
    ${btn('review','查看考卷檢討')}${errorReport()}${graded<total&&graded?btn('writtenReview','查看非選與不計分題','soft'):''}${btn('shelf:history','成績紀錄','soft')}<div class="actions">${btn('start','再做一次','soft')}${btn('home','回到題庫','soft')}</div>
    <footer><a href="${paper.url}" target="_blank" rel="noopener">官方試題</a>${solutions[paper.id].url?` ・ <a href="${solutions[paper.id].url}" target="_blank" rel="noopener">官方答案</a>`:''}</footer>`);
}
function review(sameGroup=false) {
  if (!submitted) return;
  const list=filtered(), q=list[index];
  const tabs=['全部','答錯','收藏',...(questions.some(q=>q.written)?['非選']:[])].map(f=>btn('filter:'+f,f,'tab'+(filter===f?' active':''))).join('');
  const content=q ? `<div class="row"><strong>第 ${index+1} / ${list.length} 題</strong>
    <strong class="${q.written?'muted':correct(q)?'green':'red'}">${q.void?'不計分':q.lab?'分項評分':q.written?'自行檢閱':correct(q)?'答對':'答錯'}</strong></div>
    ${stem(q,sameGroup)}${q.written?'':`<div class="card row"><span>你的答案　${displayAnswer(q,answers[q.id])}</span><strong class="green">正確答案　${keyLabel(q)}</strong></div>`}
    ${options(q,true)}
    ${guideView(q)}
    ${btn('reviewStar',saved.stars[q.id]?'★ 已收藏 · 取消收藏':'☆ 收藏本題','soft')}
    <div class="actions pager">${btn('prev','上一題','soft',!index)}${btn('next','下一題','primary',index===list.length-1)}</div>` :
    '<p class="card">這個分類目前沒有題目。</p>';
  show('review','考卷檢討',`<div class="actions">${tabs}</div>${content}${btn('result','返回成績','soft')}`);
  if(q)renderCard(q);
}
function finish(){
  loading=true;
  function fail(){
    loading=false;
    popup('無法讀取答案','<p>作答已保留，請再試一次。</p>'+btn('close','返回'));
  }
  function grade(){
    if(typeof solutions==='undefined'||!solutions[paper.id]||questions.some(q=>{
      if(q.written)return false;
      const key=official(q);
      if(q.fill)return !key||key.length!==q.fill||!/^[0-9-]+$/.test(key);
      return !key||[...key].some(k=>!q.keys.includes(k));
    }))return fail();
    loading=false;modal.close();submitted=true;
    elapsed=Math.floor(activeTime()/1000);
    recordAttempt();result();saveDraft();
  }
  if(typeof solutions!=='undefined')return grade();
  const script=document.createElement('script');
  script.src='./solutions.js';
  script.onload=grade;
  script.onerror=fail;
  document.head.append(script);
}
function pick(q,arg){
  if(!letters(q).includes(arg))return;
  const id=q.id;
      if(q.multi){
        const set=new Set(answers[id]);
        if(set.has(arg))set.delete(arg);else set.add(arg);
        if(set.size)answers[id]=[...set].sort().join('');else delete answers[id];
      }else if(q.id==='99/social-52'&&answers[id]===arg)delete answers[id];else answers[id]=arg;
}
function act(action) {
  if(loading||grading)return;
  const [cmd,arg]=action.split(':');
  if(cmd==='minusCell'&&!submitted){
    const field=app.querySelectorAll('[data-cell]')[activeSlot];
    if(field){field.value='-';field.dispatchEvent(new Event('input',{bubbles:true}))}
    return;
  }
  if(cmd==='lab')return labAction(currentItem(),arg);
  if(cmd==='font'){
    if(!currentItem()?.question){
      const img=app.querySelector('.facsimile img');
      if(img?.src)scans.act('zoom',currentItem());
      else popup('請先載入原卷圖片',btn('close','返回'));
      return;
    }
    saved.large=!saved.large;persist();
    app.dataset.large=String(saved.large);
    return;
  }
  if(!checkingDisplay&&guideAction(cmd,arg))return;
  if(!checkingDisplay&&learningAction(cmd,arg))return;
  if (cmd==='close') return modal.close();
  if (cmd==='reading' && mode==='exam') {
    const details=app.querySelector('details');
    details.open=true;
    const blank=details.querySelector('mark');
    (blank || details).scrollIntoView({block:blank?'center':'start'});
    return;
  }
  if(['exam','review','written','retry'].includes(mode)&&scans.act(cmd,currentItem()))return;
  if (cmd==='home') {
    if (mode==='exam') return popup('離開作答？','<p>'+(temporary?'無法寫入本機儲存空間，離開後請先備份再關閉網頁。':'離開後可從首頁繼續作答。')+'</p><div class="actions">'+btn('close','繼續作答','soft')+btn('leave','儲存並離開')+'</div>'+btn('discard','放棄本次作答','discard'));
    return library();
  }
  if(mode==='retry'||mode==='shelf'||(['bank','result'].includes(mode)&&['shelf','past'].includes(cmd)))return studyAction(cmd,arg);
  if (cmd==='leave') { saveDraft();modal.close(); answers={}; marks.clear(); return library(); }
  if(mode==='bank'&&cmd==='subject'){subject=subjects[Number(arg)];return library(2)}
  if(mode==='bank'&&cmd==='paper'){selectPaper(papers.find(p=>p.id===arg));return library(3)}
  if (mode==='bank' && cmd==='bank') return library(Number(arg));
  if (cmd==='start' && ['bank','result'].includes(mode)) {
    if(saved.drafts?.[paper.id])return popup('重新開始？','<p>將取代這份試卷未交卷的進度，其他試卷不受影響。</p><div class="actions">'+btn('close','取消','soft')+btn('restart','重新開始')+'</div>');
    return start();
  }
  if (['exam','review'].includes(mode) && ['prev','next'].includes(cmd)) {
    const next=index+(cmd==='next'?1:-1);
    if (next<0 || next>=(submitted?filtered().length:total)) return;
    const list = submitted ? filtered() : questions;
    const sameGroup = Boolean(list[index].groupId && list[index].groupId === list[next].groupId);
    index=next;
    return submitted?review(sameGroup):question(sameGroup);
  }
  if (mode==='exam' && !submitted) {
    const id=questions[index].id;
    const q=questions[index];
    if(cmd==='choose' && letters(q).includes(arg)){
      pick(q,arg);
      return refresh();
    }
    if (cmd==='mark') { remember(q);saved.stars[id]?marks.add(id):marks.delete(id);return refresh(); }
    if (cmd==='list') return popup('題目列表','<small>藍底表示已作答，★ 表示收藏</small><div class="grid">'+
      questions.map((q,i)=>btn('jump:'+i,(q.extra?q.number.replace('第一大題','一').replace('第二大題','二').replace('第三大題','三'):q.number)+(Boolean(saved.stars[q.id])?' ★':''),(complete(q)?'answered ':'')+(index===i?'current':''))).join('')+'</div>'+btn('close','關閉','soft'));
    if (cmd==='jump' && questions[Number(arg)]) { modal.close(); index=Number(arg); return question(); }
    if (cmd==='submit' && index===total-1) {
      const first=questions.findIndex(q=>!complete(q));
      if (first!==-1) return popup('還有 '+(total-questions.filter(complete).length)+' 題尚未作答','<p>未作答的計分題依官方答案表處理，除特別註明外均算答錯。</p><div class="actions">'+btn('jump:'+first,'繼續作答','soft')+btn('confirm','仍要交卷')+'</div>');
      return act('confirm');
    }
    if (cmd==='confirm') return popup('確定要交卷嗎？','<p>交卷後將無法修改答案。</p><div class="actions">'+btn('close','取消','soft')+btn('finish','確認交卷')+'</div>');
    if (cmd==='finish' && modal.open) {
      return finish();
    }
  }
  if (!submitted) return;
  if(mode==='review'&&cmd==='reviewStar'){
    remember(currentItem());
    index=Math.min(index,Math.max(0,filtered().length-1));
    return review();
  }
  if(cmd==='labReview'){filter='全部';index=questions.findIndex(q=>q.lab);return review()}
  if (cmd==='result') return result();
  if(cmd==='writtenReview'){filter='非選';index=0;return review()}
  if (cmd==='review' || (mode==='review' && cmd==='filter')) {
    filter=arg||'全部'; index=0; review();
  }
}
if(!checkingDisplay){
document.addEventListener('click',event=>{
  const button=event.target.closest('button[data-action]');
  if (button && !button.disabled) {
    act(button.dataset.action);
    saveDraft();
  }
});
window.addEventListener('beforeunload',event=>{
  if (mode==='exam' && !submitted)saveDraft();
});
if (restoreDraft()){question();saveDraft()}
else library();
}
