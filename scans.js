'use strict';
// The same question card can contain typeset text, a PDF crop, or a full page.
const scans=(()=>{
  let manifest=null, pending=null, selected=null, page=1, whole=false, zoom=2, requested=false;
  const root=()=> './images/'+selected.id+'/';
  function select(p){
    if(selected===p)return;
    reader.release();
    selected=p;manifest=null;pending=null;requested=false;
  }
  function reset(q){
    page=q?.page||1;whole=!q||q.full||(selected?.subject==='數學'&&selected.year>=111&&q.number>=18);
  }
  function content(q){
    const context=q?.contextPage && !q.passage && whole ? (q.contextPage<page?'題組從 PDF 第 '+q.contextPage+' 頁開始，可向前翻頁。':'已顯示整頁，請一併閱讀共用題幹或圖表。') : '';
    const pdf=`<a href="${selected.url}#page=${page}" target="_blank" rel="noopener">開啟官方 PDF ・ 第 ${page} 頁 ↗</a>`;
    if(!manifest && !reader.ready){
      if(!requested)return '<p class="muted">正在載入原題圖片…</p>';
      return `<p class="muted">這一題需要原卷。若無法直接讀取，請下載官方 PDF 後選取檔案。</p>
        ${btn('load','讀取官方 PDF','soft')}<label class="pickfile">從檔案選取 PDF<input type="file" id="pdf" accept=".pdf,application/pdf" hidden></label>${pdf}`;
    }
    const cut=q&&manifest?.cuts.find(c=>c.number===q.number&&c.page===q.page);
    const fixed=manifest && !q?.band && (q?.full||!cut||cut.status==='needs_review');
    const full=whole||fixed;
    const file=manifest && (full||q?.band?manifest.pages[page-1]:cut.image);
    const band=manifest&&q?.band&&!whole?q.band:null;
    const region=band?'style="aspect-ratio:1 / '+((band[1]-band[0])*1.42)+';position:relative"':'';
    const contextLink=q?.contextPage && !q.passage && (!full || page!==q.contextPage)
      ? btn('context',q.lab?'查看圖 15、16 與題組文章':'閱讀共用題幹 · 第 '+q.contextPage+' 頁','soft'):'';
    const continuation=q?.continuation&&!full&&manifest?`<small>續頁選項 ・ 第 ${page+1} 頁</small>
      <button class="facsimile" data-action="zoomNext" aria-label="放大續頁選項"
        style="position:relative;aspect-ratio:1 / ${(q.continuation-.09)*1.42}">
        <img src="${root()+manifest.pages[page]}" style="position:absolute;left:0;top:0;transform:translateY(-9%)" alt="原卷第 ${page+1} 頁選項"></button>`:'';
    return `${contextLink}<button class="facsimile" ${region} data-action="zoom" aria-label="放大原卷">
        <img ${file?'src="'+root()+file+'"':''} ${band?'style="position:absolute;left:0;top:0;transform:translateY(-'+band[0]*100+'%)"':''} alt="原卷第 ${page} 頁"></button>${continuation}
      <div class="row"><small>點圖放大 ・ 第 ${page} 頁</small>
        ${q&&!fixed?btn('full',whole?'看單題':'看整頁','soft'):''}</div>
      ${q&&page!==q.page?btn('origin','回到第 '+q.number+' 題','soft'):''}
      ${full?`<div class="actions">${btn('backpage','上一頁','soft',page===1)}${btn('nextpage','下一頁','soft',page===selected.pageCount)}</div>`:''}
      <small id="read-status">${context||(q?.full?'請依上方題號作答，可前後翻頁查看題組。':fixed?'題目邊界待確認，已顯示整頁。':full?'可前後翻頁查看題組。':'若題目或公式跨頁，請點「看整頁」翻頁。')}</small>${pdf}`;
  }
  function attach(q){
    const box=app.querySelector('#scan');
    if(!box || !box.dataset)return;
    box.innerHTML=content(q);
    if(manifest){
      const img=box.querySelector?.('img');
      img?.addEventListener('error',()=>{
        if(!box.isConnected)return;
        if(!whole && img.src.endsWith('/'+manifest.pages[page-1])===false){
          whole=true;attach(q);return;
        }
        manifest=null;attach(q);
      },{once:true});
    }
    if(reader.ready){
      const hint=box.querySelector('#read-status');
      reader.render(page,q?.number,whole,box.querySelector('img'),hint)
        .catch(()=>{hint.textContent='此頁無法顯示，請開啟官方 PDF。'});
    }else if(!requested){
      const p=selected;
      // Local files can display sibling JPEGs even when fetch cannot read JSON.
      if(!pending && globalThis.location?.protocol==='file:'){
        pending=Promise.resolve({
          pages:Array.from({length:p.pageCount},(_,i)=>'p'+(i+1)+'.webp'),
          cuts:[]
        });
      }
      if(!pending)pending=fetch(root()+'manifest.json',{cache:'no-cache'}).then(async r=>{
        if(!r.ok)return null;
        const d=await r.json();
        return d.paper===p.id && d.source===p.url && d.pages.length===p.pageCount &&
          [...d.pages,...d.cuts.map(c=>c.image)].every(s=>/^[qp]\d+\.(jpg|webp)$/.test(s)) ? d:null;
      }).catch(()=>null);
      pending.then(data=>{
        if(selected!==p)return;
        manifest=data;requested=true;
        if(box.isConnected)attach(q);
      });
    }
  }
  async function load(file){
    const p=selected;
    popup('載入原卷','<p>正在準備 PDF，請稍候。</p>');
    try{
      if(!file){
        const r=await fetch(p.url,{credentials:'omit'});
        if(!r.ok)throw Error();
        file=await r.blob();
      }
      if(file.size>50*1024*1024 || p!==selected)throw Error();
      await reader.load(p,file);
      modal.close();attach(currentItem());
    }catch{
      if(p===selected)popup('無法載入原卷','<p>請先將官方試卷下載到「檔案」，再選取該份 PDF。請確認年份、考科與網路連線。</p>'+btn('close','返回'));
    }
  }
  function act(cmd,q){
    if(cmd==='load'){load();return true}
    if(cmd==='zoom'||cmd==='zoomNext'){
      const next=cmd==='zoomNext';
      const image=app.querySelector(next?'[data-action=zoomNext] img':'.facsimile img');
      if(!image?.src)return true;
      zoom=image.naturalWidth>image.naturalHeight?2.5:2;
      popup('原卷','');
      modal.className='zoom';
      modal.innerHTML=`<div class="row"><strong id="dialog-title">第 ${next?page+1:page} 頁</strong>${btn('minus','−','soft')}<span id="ratio">${zoom*100}%</span>${btn('size','＋','soft')}${btn('close','關閉','soft')}</div>
        <div class="zoom-view"><img style="width:${zoom*100}%" src="${image.src}" alt="放大原卷"></div>`;
      const viewport=modal.querySelector('.zoom-view');
      if(next||(q?.band&&!whole)){
        const big=viewport.querySelector('img');
        const focus=()=>{viewport.scrollTop=big.clientHeight*(next?.09:q.band[0])};
        if(big.complete)focus();else big.addEventListener('load',focus,{once:true});
      }
      viewport.scrollLeft=viewport.clientWidth*zoom*0.075;
      return true;
    }
    if(cmd==='size'||cmd==='minus'){
      const view=modal.querySelector('.zoom-view');
      const before=zoom;
      zoom=Math.max(1,Math.min(4,zoom+(cmd==='size' ? 0.5 : -0.5)));
      const x=view.scrollLeft+view.clientWidth/2,y=view.scrollTop+view.clientHeight/2;
      modal.querySelector('#ratio').textContent=zoom*100+'%';
      modal.querySelector('img').style.width=zoom*100+'%';
      view.scrollTo(x*zoom/before-view.clientWidth/2,y*zoom/before-view.clientHeight/2);
      return true;
    }
    if(cmd==='context'){page=q.contextPage;whole=true}
    else if(cmd==='origin'){page=q.page;whole=false}
    else if(cmd==='full'){whole=!whole;page=q.page}
    else if(cmd==='backpage'||cmd==='nextpage'){
      page=Math.max(1,Math.min(selected.pageCount,page+(cmd==='nextpage'?1:-1)));
    }else return false;
    attach(q);
    app.querySelector('#scan').scrollIntoView({block:'start'});
    return true;
  }
  document.addEventListener('change',e=>{
    if(e.target.id==='pdf'&&e.target.files[0]){
      const file=e.target.files[0];e.target.value='';load(file);
    }
  });
  return {select,reset,attach,act};
})();
