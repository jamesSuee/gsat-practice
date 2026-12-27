// Optional browser fallback for static hosting. Only loads PDF.js on request.
const reader=(()=>{
  const base='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/';
  let doc, imageURL, task, generation=0;
  function release(){
    generation++;
    if(imageURL)URL.revokeObjectURL(imageURL);
    imageURL=null;
    if(task)task.destroy().catch(()=>{});
    task=null;doc=null;
  }
  async function load(paper,source){
    release();
    const api=await import(base+'pdf.min.mjs');
    api.GlobalWorkerOptions.workerSrc=base+'pdf.worker.min.mjs';
    const bytes=await source.arrayBuffer();
    task=api.getDocument({data:new Uint8Array(bytes),isEvalSupported:false});
    try{
      const pdf=await task.promise;
      if(pdf.numPages!==paper.pageCount)throw Error('試卷頁數不符');
      const cover=await (await pdf.getPage(1)).getTextContent();
      const text=cover.items.map(x=>x.str||'').join('').normalize('NFKC').replace(/\s/g,'');
      const label={'國綜':'國語文綜合','國寫':'國語文寫作','國文（選擇題）':'國文'}[paper.paper]||paper.paper;
      const year=paper.year<100?'九十'+'零一二三四五六七八九'[paper.year-90]:String(paper.year);
      if(!text.includes(label)||(!text.includes(year+'學年')&&!text.includes(paper.year+'學年')))throw Error('封面年份或考科不符');
      doc=pdf;
    }catch(error){release();throw error}
  }
  function bounds(items,width,height,number){
    const rows=[];
    for(const item of items){
      if(!item.str?.trim())continue;
      const x=item.transform[4], y=item.transform[5];
      if(x>width*.28)continue;
      let row=rows.find(r=>Math.abs(r.y-y)<2);
      if(!row){row={y,parts:[]};rows.push(row)}
      row.parts.push(item);
    }
    const anchors=[];
    for(const row of rows){
      const sorted=row.parts.sort((a,b)=>a.transform[4]-b.transform[4]);
      const head=sorted[0];
      if(head.transform[4]>.21*width)continue;
      const m=sorted.map(p=>p.str).join(' ').trim().match(/^(\d{1,2})\s*[.．](?!\d)/);
      if(m)anchors.push({number:Number(m[1]),top:height-row.y-Math.abs(head.height||12)});
    }
    const starts=anchors.filter(a=>a.number===number);
    const ends=anchors.filter(a=>a.number===number+1);
    if(starts.length!==1||ends.length>1)return null;
    const top=Math.max(0,starts[0].top-6);
    const bottom=ends.length?ends[0].top-2:height;
    if(bottom-top<24||bottom>height)return null;
    return {top,bottom,check:!ends.length};
  }
  async function render(n,number,whole,img,hint){
    const token=++generation;
    const p=await doc.getPage(n);
    const view=p.getViewport({scale:1});
    const scale=Math.min(1500/view.width,2600/view.height);
    const crop=whole||p.rotate||p.view[0]||p.view[1]?null:bounds((await p.getTextContent()).items,view.width,view.height,number);
    if(token!==generation)return;
    const canvas=document.createElement('canvas');
    canvas.width=Math.ceil(view.width*scale);
    canvas.height=Math.ceil((crop?crop.bottom-crop.top:view.height)*scale);
    const viewport=p.getViewport({scale,offsetY:crop?-crop.top*scale:0});
    await p.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',0.94));
    canvas.width=canvas.height=0;
    if(token!==generation)return;
    if(!blob)throw Error('圖片輸出失敗');
    if(imageURL)URL.revokeObjectURL(imageURL);
    imageURL=URL.createObjectURL(blob);
    img.src=imageURL;
    hint.textContent=whole?'整頁預覽':!crop?'題目邊界待檢查，已顯示整頁。':crop.check?'本題可能跨頁，請對照下一頁。':'題組文章或圖表請點「看整頁」。';
  }
  return {load,render,release,bounds,get ready(){return Boolean(doc)}};
})();
