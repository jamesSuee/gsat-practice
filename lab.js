'use strict';
const rubric='https://www.ceec.edu.tw/xcepaper/cont?qunit=0J066609506087505232&sid=0Q111485144833715309&xsmsid=0J066588036013658199';
function labValid(v){
  try{const d=JSON.parse(v);return !!d&&typeof d==='object'&&v.length<150000}catch{return false}
}
function labData(q){
  const a=answers[q.id];
  return {reason:'',formula:'',pairs:[],ink:[],...(labValid(a)?JSON.parse(a):{})};
}
function labComplete(q){
  const d=labData(q);
  return !!(q.lab===41?d.a&&d.b&&d.reason.trim():d.formula&&(d.pen?d.ink:d.pairs).length);
}
function labSave(q,d){
  answers[q.id]=JSON.stringify(d);
  if(submitted&&attempt){
    const h=saved.history.find(r=>r.time===attempt.time&&r.paper===attempt.paper);
    if(h){h.answers[q.id]=answers[q.id];persist()}
  }else if(mode==='exam'){refresh();saveDraft()}
}
const subscript=v=>v.replace(/[0-9]/g,c=>'₀₁₂₃₄₅₆₇₈₉'[c]);
function labInput(q,el){
  const d=labData(q);
  if(el.id==='reason')d.reason=el.value;
  else if(el.id==='formula'){
    d.formula=el.value.normalize('NFKC').replace(/[^a-zA-Z0-9]/g,'').slice(0,30);
    el.value=d.formula;
    app.querySelector('#preview').textContent=subscript(d.formula)||'分子式預覽';
  }else if(el.name==='a'||el.name==='b')d[el.name]=el.value;
  else return;
  labSave(q,d);
}
// Pyridine ring attached at C3 to the N-methylpyrrolidine ring.
const atoms=[[99,151],[54,177],[54,229],[99,255],[144,229],[144,177],[99,99],[54,76],[65,27],[117,27],[134,76],[195,76]];
function molecule(d,read){
  const dots=(x,y)=>`<circle cx="${x-4}" cy="${y}" r="3.3"/><circle cx="${x+4}" cy="${y}" r="3.3"/>`;
  const marks=d.pen?d.ink.map(line=>`<polyline fill="none" stroke="#087976" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" points="${esc(line.flat().map(Number).join(' '))}"/>`).join(''):
    d.pairs.map(i=>{const [x,y]=atoms[i];return dots(x+(i===4?19:0),y+(i===4?8:17))}).join('');
  return `<svg viewBox="0 0 250 286" id="molecule" aria-label="尼古丁結構式" class="${read?'locked':''}">
  <path d="M99 151L54 177V229L99 255L144 229V177Z M99 160L62 181 M63 225L99 246 M136 225V181 M99 151V99L54 76L65 27H117L134 76L99 99 M134 76H195" fill="none" stroke="#20383c" stroke-width="2"/>
  ${atoms.map(([x,y],i)=>`<g data-atom="${i}" transform="translate(${x} ${y})"><circle r="21" fill="transparent"/><rect x="-11" y="-11" width="${i===11?49:22}" height="22" fill="white"/><text y="6" text-anchor="${i===11?'start':'middle'}" x="${i===11?-8:0}" font-size="18">${i===4||i===10?'N':i===11?'CH₃':'C'}</text></g>`).join('')}
  <g id="marks" fill="#087976" pointer-events="none">${marks}</g></svg>`;
}
function scoreParts(q,d){
  if(q.lab===41)return [Number(d.a==='吸引')+Number(d.b==='抑制'),d.reason.trim()?d.self??null:0];
  const formula=d.formula==='C10H12O'?2:0;
  const pairs=d.pen?(d.ink.length?d.self??null:0):d.pairs.every(i=>i===4||i===10)?d.pairs.length:0;
  return [formula,pairs];
}
function labScore(q){
  const parts=scoreParts(q,labData(q));
  return parts.includes(null)?'待自評':parts[0]+parts[1]+' / 4 分';
}
function labSummary(){
  return '<div class="card"><h2>非選題 · 另列成績</h2>'+questions.filter(q=>q.lab).map(q=>'<p>第 '+q.number+' 題　'+labScore(q)+'</p>').join('')+'<br>'+btn('labReview','檢討第 41、42 題')+'</div>';
}
function labView(q,read){
  const d=labData(q),bio=q.lab===41;
  const row=(name,key)=>`<fieldset><legend>${name} · 1 分</legend>${['抑制','吸引'].map(v=>`<label><input type="radio" name="${key}" value="${v}" ${d[key]===v?'checked':''} ${read?'disabled':''}>${v}蜂鳥吸食花蜜</label>`).join('')}</fieldset>`;
  const keypad='CHON0123456789'.split('').map(c=>btn('lab:'+c,c,'soft')).join('')+btn('lab:del','⌫','soft');
  let body=bio?row('苄丙酮','a')+'<small>範例：只有苄丙酮者，花蜜剩餘較少。</small>'+row('尼古丁','b')+
    '<label>說明尼古丁的影響 · 2 分<textarea id="reason" rows="4" maxlength="2000" placeholder="請根據圖 16 說明理由" '+(read?'readonly':'')+'>'+esc(d.reason)+'</textarea></label>':
    '<h2>（a）苄丙酮的分子式 · 2 分</h2><strong id="preview">'+esc(subscript(d.formula)||(read?'未作答':'分子式預覽'))+'</strong>'+
    (read?'':'<input id="formula" maxlength="30" aria-label="分子式" autocomplete="off" autocapitalize="characters" value="'+esc(d.formula)+'"><div class="chemkeys">'+keypad+'</div>')+
    '<h2>（b）尼古丁的孤對電子 · 2 分</h2>'+
    (read?'':'<div class="actions">'+btn('lab:pair','點選原子',d.pen?'soft':'primary')+btn('lab:pen','手寫',d.pen?'primary':'soft')+'</div><small>省略碳上部分氫原子。'+(d.pen?'在圖上手寫，交卷後自評。':'點原子放置電子對，再點一次移除。')+'只提交當前模式。</small>')+
    molecule(d,read)+(read?'':'<div class="actions">'+btn('lab:undo','復原','soft')+btn('lab:clear','清除','soft')+'</div>');
  if(read){
    const [auto,other]=scoreParts(q,d);
    const self=bio?d.reason.trim():d.pen&&d.ink.length;
    body+='<section class="key"><h2>第 '+q.number+' 題 · '+labScore(q)+'</h2>'+
      (bio?'<p>勾選 '+auto+' / 2 分。苄丙酮吸引蜂鳥，尼古丁抑制吸食。</p><p>參考理由：比較同樣缺乏苄丙酮的兩組，只有尼古丁時花蜜剩得較多，表示蜂鳥吸食較少。</p><p>正確比較組別並用剩餘花蜜量支持推論得 2 分，推論合理但組別比較不完整得 1 分，錯誤或空白得 0 分。</p>':
      '<p>分子式 '+auto+' / 2 分。參考答案為 C₁₀H₁₂O。</p><p>兩個氮原子各有一對孤對電子，每個正確位置 1 分。點選模式若另外標在碳上，該小題計 0 分。</p>'+molecule({pairs:[4,10]},true))+
      '<strong>'+(bio?'理由':'電子對')+' '+(other??'待自評')+' / 2 分</strong>'+
      (self?'<div class="actions">'+[0,1,2].map(n=>btn('lab:score'+n,n+' 分',d.self===n?'primary':'soft')).join('')+'</div>':'')+
      '<a target="_blank" rel="noopener" href="'+rubric+'">大考中心評分原則 ↗</a></section>';
  }
  return '<section class="card lab">'+body+'</section>';
}
function labAction(q,arg){
  if(!q?.lab)return;
  const d=labData(q);
  if(submitted){
    if(!/^score[012]$/.test(arg))return;
    d.self=Number(arg.slice(-1));
  }else if(/^[CHON0-9]$/.test(arg)||arg==='del'){
    const el=app.querySelector('#formula');
    el.value=arg==='del'?el.value.slice(0,-1):el.value+arg;
    return labInput(q,el);
  }else if(arg==='pen'||arg==='pair')d.pen=arg==='pen';
  else if(arg==='undo'||arg==='clear'){
    const list=d.pen?d.ink:d.pairs;
    if(arg==='undo')list.pop();else list.length=0;
  }else return;
  labSave(q,d);
  app.querySelector('.lab').outerHTML=labView(q,submitted);
}
let drawing=null;
document.addEventListener('pointerdown',e=>{
  const svg=e.target.closest?.('#molecule');
  if(!svg||submitted)return;
  const q=currentItem(),d=labData(q);
  if(!d.pen){
    const atom=e.target.closest('[data-atom]');
    if(!atom)return;
    const i=Number(atom.dataset.atom);
    if(d.pairs.includes(i))d.pairs.splice(d.pairs.indexOf(i),1);else d.pairs.push(i);
    labSave(q,d);svg.outerHTML=molecule(d,false);return;
  }
  if(d.ink.length>=100)return;
  e.preventDefault();svg.setPointerCapture(e.pointerId);
  const path=document.createElementNS('http://www.w3.org/2000/svg','polyline');
  for(const [k,v] of Object.entries({fill:'none',stroke:'#087976','stroke-width':4,'stroke-linecap':'round'}))path.setAttribute(k,v);
  svg.querySelector('#marks').append(path);
  drawing={svg,path,q,d,line:[],id:e.pointerId};traceInk(e);
});
function traceInk(e){
  if(!drawing||drawing.id!==e.pointerId)return;
  const {svg,line,path}=drawing;
  if(line.length>=120)return;
  const r=svg.getBoundingClientRect(),x=Math.round(250*(e.clientX-r.left)/r.width),y=Math.round(286*(e.clientY-r.top)/r.height);
  if(!line.length)line.push([x,y]);
  line.push([x,y]);path.setAttribute('points',line.flat().join(' '));
}
document.addEventListener('pointermove',traceInk);
for(const type of ['pointerup','pointercancel'])document.addEventListener(type,e=>{
  if(drawing?.id!==e.pointerId)return;
  const {q,d,line}=drawing;drawing=null;
  if(q!==currentItem()||submitted)return;
  d.ink.push(line);labSave(q,d);
});
