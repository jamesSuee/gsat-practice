'use strict';
// Linked explanations never participate in grading. Run only after submission.
const guideSheet='https://docs.google.com/spreadsheets/d/e/2PACX-1vThXok4EU_q47B6Wzq_4yzNzYROx008g-JEDHI6achQvv_UurhwFO1ACwQTzrF9bHZ_7GY83IaaewGB/pubhtml#gid=378263212';
function diagnose(q){
  if(q.written||correct(q))return null;
  const value=answers[q.id]||'';
  if(!value||q.fill&&/^_+$/.test(value))return {type:'未作答',detail:'這題沒有留下答案。先遮住解答，試著從題幹找出已知條件。'};
  if(q.fill){
    const cells=[...official(q)].flatMap((digit,i)=>{
      if(value[i]===digit)return [];
      const position=q.first?'第 '+(q.first+i)+' 格':'本題第 '+(i+1)+' 格';
      return [position+'　'+(!value[i]||value[i]==='_'?'未填':esc(value[i]))+' → '+esc(digit)];
    });
    return {type:value.includes('_')?'選填未完成':'選填錯誤',detail:cells.join('<br>')};
  }
  const diff=accepted(q).filter(Boolean).map(key=>{
    const missing=[...key].filter(k=>!value.includes(k)),extra=[...value].filter(k=>!key.includes(k));
    return {key,missing,extra,count:missing.length+extra.length};
  }).sort((a,b)=>a.count-b.count)[0];
  if(!diff)return {type:'選項錯誤',detail:'請對照官方答案的給分說明。'};
  const {key,missing,extra}=diff;
  if(key.length===1&&value.length===1)return {type:'選項錯誤',detail:'你選了 '+esc(value)+'，正解是 '+esc(key)+'。請比較這兩個選項與題幹的條件。'};
  const detail=[missing.length?'漏選 '+missing.join('、'):'',extra.length?'多選 '+extra.join('、'):''].filter(Boolean).join('，');
  return {type:missing.length&&extra.length?'多選且漏選':missing.length?'漏選':'多選',detail:esc(detail)+(accepted(q).length>1?'。依最接近的正解 '+esc(key)+' 比對。':'。')};
}
function errorReport(){
  if(!submitted)return '';
  const groups=new Map();
  let count=0;
  for(const q of questions){
    const diagnosis=diagnose(q);
    if(!diagnosis)continue;
    if(!groups.has(diagnosis.type))groups.set(diagnosis.type,[]);
    groups.get(diagnosis.type).push({q,i:count++});
  }
  if(!count)return '';
  const list=[...groups].sort((a,b)=>b[1].length-a[1].length).map(([name,row])=>
    '<div class="issue"><div class="row"><b>'+name+'</b><small>'+row.length+' 題</small></div><div class="issue-numbers">'+
    row.map(({q,i})=>btn('mistake:'+i,esc(q.number),'error-number')).join('')+'</div></div>').join('');
  return '<section class="card analysis"><div class="row"><h2>錯題分析</h2><b>'+count+' 題</b></div>'+
    '<small>點題號查看作答差異與詳解。非選自評另列。</small>'+list+'</section>';
}
function guideLink(url,label,style='reference'){
  if(!/^https:\/\//.test(url))return '';
  return '<a class="'+style+'" target="_blank" rel="noopener noreferrer" href="'+esc(url).replaceAll('"','&quot;')+'">'+esc(label)+' ↗</a>';
}
function guideView(q){
  if(!submitted)return '';
  const guide=guideIndex[paper.id],issue=diagnose(q);
  const num=typeof q.number==='number'||String(q.number).length===1?'第 '+q.number+' 題':q.number;
  let body=issue?'<div class="difference"><b>'+issue.type+'</b><p>'+issue.detail+'</p></div>':'';
  if(q.explanation)body+='<p>'+esc(q.explanation)+'</p>';
  if(!guide)return '<section class="card guide"><h2>'+esc(num)+' · 檢討</h2>'+body+
    '<small>詳解表從 100 年開始收錄，這份試卷可對照原卷及官方資料。</small>'+
    guideLink(paper.url+'#page='+q.page,'原卷第 '+q.page+' 頁')+
    (typeof solutions!=='undefined'&&solutions[paper.id].url?guideLink(solutions[paper.id].url,'官方答案'):'')+'</section>';
  const count=guide.inline?.[q.number]||0;
  if(count){
    const images=Array.from({length:count},(_,i)=>
      '<img decoding="async" alt="'+esc(num)+' 詳解（'+(i+1)+' / '+count+'）" src="./inline/'+paper.id+'/'+encodeURIComponent(q.number)+'-'+i+'.webp">').join('');
    body+='<div class="solution-parts">'+images+'</div><small>翰林學測解析 · 點圖片放大，再點縮小</small>';
  }
  const page=guide.pages[q.number];
  const primary=page?guide.items[0]:guide.items.find(([a])=>a.includes(q.written?'評分原則':'詳解'))||guide.items[0];
  const [label,url]=primary;
  const target=page?url+'#page='+page:url;
  const extra=paper.id==='115/science'&&q.number===42?'，解說續至第 50 頁':'';
  const info=page?'PDF 第 '+page+' 頁'+extra+'。若開在封面，請手動跳頁。':'本題尚無逐題頁碼，請依原題號查閱整卷資料。';
  const pdf=/\.pdf$/i.test(url);
  const rest=guide.items.filter(item=>item!==primary);
  const section=(name,items)=>items.length?'<h3>'+name+'</h3><div class="refs">'+items.map(([a,b])=>guideLink(b,a)).join('')+'</div>':'';
  return '<section class="card guide"><h2>'+esc(num)+' · 詳解</h2>'+body+
    (count?'<details class="guide-other"><summary>完整原文與其他詳解</summary>':'<p>此題尚無可直接顯示的逐題詳解。</p>')+
    (count&&!page?'':'<small>'+info+'</small>')+'<div class="guide-actions">'+
    (guide.inlineSource?guideLink(guide.inlineSource,'翰林國寫原文'):'')+
    (pdf?btn('previewGuide','頁內看詳解','primary'):'')+guideLink(target,label,'open-guide')+'</div>'+
    '<div class="guide-preview" hidden></div>'+
    (count?'':'<details><summary>更多詳解與影音（'+rest.length+'）</summary>')+
    section('詳解本',rest.filter(([a])=>a.includes('詳解')))+
    section('影音講解',rest.filter(([a])=>a.includes('影音')))+
    section('評分與解析',rest.filter(([a])=>!a.includes('詳解')&&!a.includes('影音')))+
    guideLink(guideSheet,'查看學測詳解整理表')+'</details></section>';
}
document.addEventListener('click',event=>{
  if(event.target.matches?.('.solution-parts img')){
    event.target.parentElement.classList.toggle('magnify');
    event.target.scrollIntoView({block:'nearest'});
  }
});
document.addEventListener('error',event=>{
  const image=event.target;
  if(!image.matches?.('.solution-parts img'))return;
  const group=image.parentElement;
  if(!group.querySelector('p')){
    const notice=document.createElement('p');
    notice.textContent='部分詳解圖片無法載入，請重新整理或查看下方原文。';
    group.append(notice);
  }
},true);
let guidePosition=1;
function pagePreview(page){
  const box=app.querySelector('.guide-preview'), guide=guideIndex[paper.id];
  if(!box||!guide)return;
  guidePosition=page;
  const image=document.createElement('img');
  const controls='<div class="row">'+btn('guidePrev','前頁','soft',page===1)+'<b>第 '+page+' 頁</b>'+btn('guideNext','後頁','soft',page>=guide.length)+'</div>';
  box.innerHTML=controls+'<small role="status">正在讀取詳解，首次載入可能需要一些時間。</small><div class="guide-scroll"></div>';
  image.alt='翰林詳解第 '+page+' 頁';
  image.onload=()=>{
    if(!image.isConnected)return;
    box.querySelector('small').textContent='點選圖片放大或縮小，放大後可滑動閱讀。';
  };
  image.onerror=()=>{
    if(!image.isConnected)return;
    remotePreview(box,guide.items[0][1]+'#page='+page);
  };
  const toggle=document.createElement('button');
  toggle.type='button';toggle.setAttribute('aria-label','切換詳解放大');
  toggle.onclick=()=>toggle.classList.toggle('expanded');
  toggle.append(image);box.querySelector('.guide-scroll').append(toggle);
  image.src='./guide-page/'+paper.id+'/'+page;
}
function remotePreview(box,url){
  const frame=document.createElement('iframe');
  frame.title='本題詳解 PDF';frame.referrerPolicy='no-referrer';frame.src=url;
  box.innerHTML='<small>若無法顯示或翻頁，請另開原始 PDF。</small>'+guideLink(url,'開啟 PDF');
  box.append(frame);
}
function guideAction(cmd,arg){
  if(!submitted)return false;
  if(cmd==='mistake'&&mode==='result'){
    filter='答錯';index=Number(arg);
    review();return true;
  }
  if(!['review','retry'].includes(mode))return false;
  if(cmd==='guidePrev'||cmd==='guideNext'){
    pagePreview(guidePosition+(cmd==='guidePrev'?-1:1));return true;
  }
  if(cmd!=='previewGuide')return false;
  const box=app.querySelector('.guide-preview'),button=app.querySelector('[data-action="previewGuide"]');
  if(!box||!button)return true;
  if(!box.hidden){box.hidden=true;box.replaceChildren();button.textContent='頁內看詳解';return true}
  box.hidden=false;button.textContent='收起詳解';
  const page=guideIndex[paper.id]?.pages[currentItem().number];
  if(page&&location.protocol!=='file:')pagePreview(page);
  else remotePreview(box,app.querySelector('.open-guide').href);
  return true;
}
