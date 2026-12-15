// V1031: xuất phiếu giao hàng ra Excel (.xlsx) cho cả 6 mẫu in.
// Cách làm: dựng phiếu y như khi in (trong khung ẩn), đo vị trí thật của từng ô bảng / dòng chữ / logo / QR,
// rồi dựng lưới Excel theo các mép đo được → ô gộp, viền, cỡ chữ, chữ đậm, căn lề giống bản in. Không tải thư viện mới:
// dùng JSZip (app đã dùng cho báo cáo) để đóng gói file. Tệp này chỉ được tải khi Admin/Kế toán bấm "Xuất Excel" trên máy tính.
(function(){
'use strict';
const EMU_PER_PX=9525,PT_PER_PX=0.75,SNAP_PX=3;
const xmlEsc=value=>String(value??'').replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'');
const colName=index=>{let n=index+1,s='';while(n>0){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26);}return s;};
const ref=(r,c)=>colName(c)+(r+1);

// ── Số lượng trên phiếu → số thật trong Excel (chỉ ô bảng). "34.2", "100", "1.466,3" (vi-VN), "12,5". Mã có số 0 đầu giữ dạng chữ.
function scfSlipNumber(text){
  const t=String(text||'').trim();if(!t||t.length>18)return null;
  if(/^-?0\d/.test(t))return null;
  let m;
  // Mã số dài (Số PO, số điện thoại, mã khách) giữ dạng chữ: số nguyên tối đa 6 chữ số mới đổi thành số.
  if(/^-?\d+$/.test(t))return t.replace('-','').length<=6?{value:Number(t),decimals:0}:null;
  if((m=t.match(/^-?\d+\.(\d{1,2})$/)))return {value:Number(t),decimals:m[1].length};
  if((m=t.match(/^-?\d{1,3}(?:\.\d{3})+(?:,(\d+))?$/)))return {value:Number(t.replace(/\./g,'').replace(',','.')),decimals:(m[1]||'').length};
  if((m=t.match(/^-?\d+,(\d+)$/)))return {value:Number(t.replace(',','.')),decimals:m[1].length};
  return null;
}

// ── Dựng phiếu trong khung ẩn (giống khi in: đổi @media print → all để lấy đúng lề/cỡ của bản in).
function renderSlip(html,portrait){
  return new Promise((resolve,reject)=>{
    const frame=document.createElement('iframe');
    const width=portrait?794:1123;
    frame.setAttribute('sandbox','allow-same-origin');frame.setAttribute('aria-hidden','true');frame.tabIndex=-1;
    frame.style.cssText='position:fixed;left:-30000px;top:0;width:'+width+'px;height:1600px;border:0;visibility:hidden;pointer-events:none';
    const timer=setTimeout(()=>{frame.remove();reject(Error('Dựng phiếu quá thời gian chờ.'));},15000);
    frame.onload=async()=>{
      try{
        const doc=frame.contentDocument;
        await Promise.all([...doc.images].map(img=>img.complete?null:new Promise(done=>{img.onload=img.onerror=done;})));
        if(doc.fonts?.ready)await doc.fonts.ready;
        clearTimeout(timer);resolve(frame);
      }catch(error){clearTimeout(timer);frame.remove();reject(error);}
    };
    frame.srcdoc=String(html||'').replace(/@media\s+print/gi,'@media all');
    document.body.appendChild(frame);
  });
}

// ── Đọc các khối trên phiếu: ô bảng (td/th), dòng chữ (khối có chữ trực tiếp), ảnh (logo, QR).
function rgbHex(color){
  const m=String(color||'').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);if(!m)return null;
  if(m[4]!==undefined&&Number(m[4])<0.1)return null;
  return 'FF'+[m[1],m[2],m[3]].map(v=>Number(v).toString(16).padStart(2,'0')).join('').toUpperCase();
}
function fontOf(cs){
  const size=Math.max(6,Math.round(parseFloat(cs.fontSize||'13')*PT_PER_PX*2)/2);
  return {sz:size,b:(parseInt(cs.fontWeight,10)||400)>=600,i:cs.fontStyle==='italic',color:rgbHex(cs.color)||'FF000000'};
}
function runsOf(el,win){
  const runs=[];
  const walk=node=>{
    if(node.nodeType===3){
      const text=node.textContent.replace(/\s+/g,' ');if(!text)return;
      const f=fontOf(win.getComputedStyle(node.parentElement));
      const last=runs[runs.length-1];
      if(last&&last.f.b===f.b&&last.f.i===f.i&&last.f.sz===f.sz&&last.f.color===f.color)last.text+=text;else runs.push({text,f});
      return;
    }
    if(node.nodeType!==1)return;
    const tag=node.tagName.toLowerCase();
    if(tag==='br'){if(runs.length)runs[runs.length-1].text+='\n';return;}
    if(tag==='style'||tag==='script'||tag==='svg'||tag==='img')return;
    const cs=win.getComputedStyle(node);if(cs.display==='none'||cs.visibility==='hidden')return;
    // Khối con (div…) trên bản in là dòng mới → xuống dòng trong ô.
    const block=!/^inline/.test(cs.display);
    if(block&&runs.length&&!runs[runs.length-1].text.endsWith('\n'))runs[runs.length-1].text+='\n';
    node.childNodes.forEach(walk);
    if(block&&runs.length&&!runs[runs.length-1].text.endsWith('\n'))runs[runs.length-1].text+='\n';
  };
  el.childNodes.forEach(walk);
  if(runs.length){runs[0].text=runs[0].text.replace(/^\s+/,'');runs[runs.length-1].text=runs[runs.length-1].text.replace(/\s+$/,'');}
  runs.forEach(run=>{run.text=run.text.replace(/ *\n */g,'\n').replace(/\n{2,}/g,'\n');});
  if(runs.length)runs[runs.length-1].text=runs[runs.length-1].text.replace(/\n+$/,'');
  return runs.filter(run=>run.text);
}
function borderOf(cs,side){
  const w=parseFloat(cs['border'+side+'Width'])||0,style=cs['border'+side+'Style'];
  if(!w||style==='none'||style==='hidden')return null;
  return {style:w>=2.5?'medium':'thin',color:rgbHex(cs['border'+side+'Color'])||'FF333333'};
}
function collectBoxes(doc){
  const win=doc.defaultView,root=doc.querySelector('.print-sheet')||doc.body,boxes=[],images=[];
  const addImage=el=>{const r=el.getBoundingClientRect();if(r.width>4&&r.height>4)images.push({el,r});};
  const visit=el=>{
    const cs=win.getComputedStyle(el);if(cs.display==='none'||cs.visibility==='hidden')return;
    const tag=el.tagName.toLowerCase();
    if(tag==='img'||tag==='svg'){addImage(el);return;}
    if(tag==='style'||tag==='script'||tag==='title'||tag==='meta')return;
    if(tag==='td'||tag==='th'){
      const r=el.getBoundingClientRect();if(r.width<1||r.height<1)return;
      boxes.push({kind:'cell',r,runs:runsOf(el,win),cs,align:cs.textAlign,valign:cs.verticalAlign,
        border:{top:borderOf(cs,'Top'),bottom:borderOf(cs,'Bottom'),left:borderOf(cs,'Left'),right:borderOf(cs,'Right')}});
      el.querySelectorAll('img,svg').forEach(addImage);return;
    }
    const direct=[...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());
    if(direct){
      const r=el.getBoundingClientRect();if(r.width<1||r.height<1)return;
      const lineHeight=parseFloat(cs.lineHeight)||parseFloat(cs.fontSize)*1.25||16;
      const runs=runsOf(el,win);
      // Chữ 1 dòng trên bản in: không ép xuống dòng trong Excel (tràn sang ô trống bên cạnh như bản in).
      const wrap=runs.some(run=>run.text.includes('\n'))||r.height>=lineHeight*1.8;
      boxes.push({kind:'text',r,runs,cs,wrap,align:cs.textAlign,valign:'middle',
        border:{top:borderOf(cs,'Top'),bottom:borderOf(cs,'Bottom'),left:borderOf(cs,'Left'),right:borderOf(cs,'Right')}});
      el.querySelectorAll('img,svg').forEach(addImage);return;
    }
    [...el.children].forEach(visit);
  };
  [...root.children].forEach(visit);
  return {boxes:boxes.filter(box=>box.runs.length||box.kind==='cell'),images};
}

// ── Lưới Excel từ các mép đo được.
function snapEdges(values){
  const sorted=[...values].sort((a,b)=>a-b),out=[];
  for(const v of sorted)if(!out.length||v-out[out.length-1]>SNAP_PX)out.push(v);
  return out;
}
const nearest=(edges,v)=>{let best=0;for(let i=1;i<edges.length;i++)if(Math.abs(edges[i]-v)<Math.abs(edges[best]-v))best=i;return best;};
function locate(edges,v){let i=0;while(i<edges.length-2&&edges[i+1]<=v)i++;return {index:i,offset:Math.max(0,v-edges[i])};}

// ── Đọc ảnh (logo, QR) thành PNG.
function imagePng(el,r){
  return new Promise(resolve=>{
    try{
      const scale=2,canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(r.width*scale));canvas.height=Math.max(1,Math.round(r.height*scale));
      const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
      const img=new Image();
      img.onload=()=>{try{ctx.drawImage(img,0,0,canvas.width,canvas.height);resolve(canvas.toDataURL('image/png').split(',')[1]);}catch{resolve(null);}};
      img.onerror=()=>resolve(null);
      if(el.tagName.toLowerCase()==='svg'){
        const clone=el.cloneNode(true);if(!clone.getAttribute('xmlns'))clone.setAttribute('xmlns','http://www.w3.org/2000/svg');
        img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(clone));
      }else img.src=el.currentSrc||el.src;
    }catch{resolve(null);}
  });
}

// ── Kiểu ô dùng chung cho cả file.
function createStyles(){
  const fonts=['<font><sz val="10"/><color rgb="FF000000"/><name val="Arial"/><family val="2"/></font>'],fontKey=new Map([['base',0]]);
  const fills=['<fill><patternFill patternType="none"/></fill>','<fill><patternFill patternType="gray125"/></fill>'],fillKey=new Map();
  const borders=['<border><left/><right/><top/><bottom/><diagonal/></border>'],borderKey=new Map([['{}',0]]);
  const numFmts=[],numKey=new Map(),xfs=['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'],xfKey=new Map();
  const font=f=>{const k=JSON.stringify(f);if(!fontKey.has(k)){fontKey.set(k,fonts.length);fonts.push('<font>'+(f.b?'<b/>':'')+(f.i?'<i/>':'')+'<sz val="'+f.sz+'"/><color rgb="'+f.color+'"/><name val="Arial"/><family val="2"/></font>');}return fontKey.get(k);};
  const fill=color=>{if(!color||color==='FFFFFFFF')return 0;if(!fillKey.has(color)){fillKey.set(color,fills.length);fills.push('<fill><patternFill patternType="solid"><fgColor rgb="'+color+'"/><bgColor indexed="64"/></patternFill></fill>');}return fillKey.get(color);};
  const side=(name,b)=>b?'<'+name+' style="'+b.style+'"><color rgb="'+b.color+'"/></'+name+'>':'<'+name+'/>';
  const border=b=>{const k=JSON.stringify(b||{});if(!borderKey.has(k)){borderKey.set(k,borders.length);borders.push('<border>'+side('left',b.left)+side('right',b.right)+side('top',b.top)+side('bottom',b.bottom)+'<diagonal/></border>');}return borderKey.get(k);};
  const numFmt=decimals=>{if(decimals==null)return 0;const code=decimals>0?'#,##0.'+'0'.repeat(Math.min(decimals,4)):'#,##0';if(!numKey.has(code)){numKey.set(code,164+numFmts.length);numFmts.push('<numFmt numFmtId="'+(164+numFmts.length)+'" formatCode="'+xmlEsc(code)+'"/>');}return numKey.get(code);};
  const xf=({f,fillColor,b,h,v,decimals,wrap=true})=>{
    const ids=[font(f),fill(fillColor),border(b||{}),numFmt(decimals)];
    const k=ids.join('|')+'|'+h+'|'+v+'|'+(wrap?1:0);
    if(!xfKey.has(k)){xfKey.set(k,xfs.length);xfs.push('<xf numFmtId="'+ids[3]+'" fontId="'+ids[0]+'" fillId="'+ids[1]+'" borderId="'+ids[2]+'" xfId="0"'+(ids[3]?' applyNumberFormat="1"':'')+' applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="'+h+'" vertical="'+v+'"'+(wrap?' wrapText="1"':'')+'/></xf>');}
    return xfKey.get(k);
  };
  const xml=()=>'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'+
    (numFmts.length?'<numFmts count="'+numFmts.length+'">'+numFmts.join('')+'</numFmts>':'')+
    '<fonts count="'+fonts.length+'">'+fonts.join('')+'</fonts><fills count="'+fills.length+'">'+fills.join('')+'</fills><borders count="'+borders.length+'">'+borders.join('')+'</borders>'+
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="'+xfs.length+'">'+xfs.join('')+'</cellXfs>'+
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  return {xf,xml};
}
const hAlign=a=>a==='center'||a==='-webkit-center'?'center':a==='right'||a==='end'||a==='-webkit-right'?'right':a==='justify'?'justify':'left';
const vAlign=a=>a==='top'?'top':a==='bottom'?'bottom':'center';

// ── Một phiếu → một trang tính.
async function buildSheet(item,styles,imageStart){
  const frame=await renderSlip(item.html,item.portrait);
  try{
    const doc=frame.contentDocument,{boxes,images}=collectBoxes(doc);
    if(!boxes.length)throw Error('Phiếu không có nội dung để xuất.');
    const all=[...boxes.map(b=>b.r),...images.map(i=>i.r)];
    const left=Math.min(...all.map(r=>r.left)),top=Math.min(...all.map(r=>r.top));
    const right=Math.max(...all.map(r=>r.right)),bottom=Math.max(...all.map(r=>r.bottom));
    const xs=snapEdges([left,right,...boxes.flatMap(b=>[b.r.left,b.r.right])].map(v=>v-left));
    const ys=snapEdges([0,bottom-top,...boxes.flatMap(b=>[b.r.top,b.r.bottom])].map(v=>v-top));
    const nCols=Math.max(1,xs.length-1),nRows=Math.max(1,ys.length-1);
    const cells=new Map(),merges=[],taken=new Set();
    const setCell=(r,c,data)=>{const key=r+':'+c;cells.set(key,{...(cells.get(key)||{}),...data});};
    const boxOrder=[...boxes].sort((a,b)=>(a.kind==='cell'?0:1)-(b.kind==='cell'?0:1));
    for(const box of boxOrder){
      let c1=nearest(xs,box.r.left-left),c2=nearest(xs,box.r.right-left)-1,r1=nearest(ys,box.r.top-top),r2=nearest(ys,box.r.bottom-top)-1;
      c1=Math.min(c1,nCols-1);r1=Math.min(r1,nRows-1);c2=Math.max(c1,Math.min(c2,nCols-1));r2=Math.max(r1,Math.min(r2,nRows-1));
      // Không chồng lên vùng đã có: thu về ô trống đầu tiên, không gộp.
      let clash=false;for(let r=r1;r<=r2&&!clash;r++)for(let c=c1;c<=c2;c++)if(taken.has(r+':'+c)){clash=true;break;}
      if(clash){let found=false;for(let r=r1;r<=r2&&!found;r++)for(let c=c1;c<=c2;c++)if(!taken.has(r+':'+c)){r1=r2=r;c1=c2=c;found=true;break;}if(!found)continue;}
      for(let r=r1;r<=r2;r++)for(let c=c1;c<=c2;c++)taken.add(r+':'+c);
      if(r2>r1||c2>c1)merges.push(ref(r1,c1)+':'+ref(r2,c2));
      const plain=box.runs.map(run=>run.text).join('');
      const number=box.kind==='cell'&&box.runs.length<=1?scfSlipNumber(plain):null;
      const f=box.runs[0]?.f||fontOf(box.cs);
      const fillColor=rgbHex(box.cs.backgroundColor);
      const base={f,fillColor,h:hAlign(box.align),v:vAlign(box.valign),decimals:number?number.decimals:null,wrap:box.kind==='cell'||box.wrap};
      for(let r=r1;r<=r2;r++)for(let c=c1;c<=c2;c++){
        const b={top:r===r1?box.border.top:null,bottom:r===r2?box.border.bottom:null,left:c===c1?box.border.left:null,right:c===c2?box.border.right:null};
        setCell(r,c,{style:styles.xf({...base,b})});
      }
      setCell(r1,c1,number?{number:number.value}:{runs:box.runs});
    }
    // Ảnh: neo theo ô + độ lệch (EMU).
    const media=[];
    for(const image of images){
      const png=await imagePng(image.el,image.r);if(!png)continue;
      const x=locate(xs,image.r.left-left),y=locate(ys,image.r.top-top);
      media.push({png,col:x.index,colOff:Math.round(x.offset*EMU_PER_PX),row:y.index,rowOff:Math.round(y.offset*EMU_PER_PX),cx:Math.round(image.r.width*EMU_PER_PX),cy:Math.round(image.r.height*EMU_PER_PX),id:imageStart+media.length});
    }
    // XML trang tính.
    const rowsXml=[];
    for(let r=0;r<nRows;r++){
      const heightPt=Math.max(3,Math.round((ys[r+1]-ys[r])*PT_PER_PX*100)/100);
      const cellXml=[];
      for(let c=0;c<nCols;c++){
        const cell=cells.get(r+':'+c);if(!cell)continue;
        const s=cell.style?' s="'+cell.style+'"':'';
        if(cell.number!==undefined)cellXml.push('<c r="'+ref(r,c)+'"'+s+'><v>'+cell.number+'</v></c>');
        else if(cell.runs&&cell.runs.length){
          const multi=cell.runs.length>1;
          const body=multi?cell.runs.map(run=>'<r><rPr>'+(run.f.b?'<b/>':'')+(run.f.i?'<i/>':'')+'<sz val="'+run.f.sz+'"/><color rgb="'+run.f.color+'"/><rFont val="Arial"/><family val="2"/></rPr><t xml:space="preserve">'+xmlEsc(run.text)+'</t></r>').join(''):'<t xml:space="preserve">'+xmlEsc(cell.runs[0].text)+'</t>';
          cellXml.push('<c r="'+ref(r,c)+'"'+s+' t="inlineStr"><is>'+body+'</is></c>');
        }else cellXml.push('<c r="'+ref(r,c)+'"'+s+'/>');
      }
      rowsXml.push('<row r="'+(r+1)+'" ht="'+heightPt+'" customHeight="1">'+cellXml.join('')+'</row>');
    }
    const cols=[];for(let c=0;c<nCols;c++){const px=xs[c+1]-xs[c];cols.push('<col min="'+(c+1)+'" max="'+(c+1)+'" width="'+Math.max(0.5,Math.round((px/7)*100)/100)+'" customWidth="1"/>');}
    const margin=0.59;
    const sheet='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'+
      '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:'+ref(nRows-1,nCols-1)+'"/><sheetViews><sheetView workbookViewId="0" showGridLines="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/>'+
      '<cols>'+cols.join('')+'</cols><sheetData>'+rowsXml.join('')+'</sheetData>'+
      (merges.length?'<mergeCells count="'+merges.length+'">'+merges.map(m=>'<mergeCell ref="'+m+'"/>').join('')+'</mergeCells>':'')+
      '<printOptions horizontalCentered="1"/><pageMargins left="'+margin+'" right="'+margin+'" top="'+margin+'" bottom="'+margin+'" header="0.3" footer="0.3"/>'+
      '<pageSetup paperSize="9" orientation="'+(item.portrait?'portrait':'landscape')+'" fitToWidth="1" fitToHeight="0"/>'+
      (media.length?'<drawing r:id="rId1"/>':'')+'</worksheet>';
    return {sheet,media};
  }finally{frame.remove();}
}
function drawingXml(media){
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'+
    media.map((m,i)=>'<xdr:oneCellAnchor><xdr:from><xdr:col>'+m.col+'</xdr:col><xdr:colOff>'+m.colOff+'</xdr:colOff><xdr:row>'+m.row+'</xdr:row><xdr:rowOff>'+m.rowOff+'</xdr:rowOff></xdr:from><xdr:ext cx="'+m.cx+'" cy="'+m.cy+'"/>'+
      '<xdr:pic><xdr:nvPicPr><xdr:cNvPr id="'+(i+2)+'" name="Ảnh '+(i+1)+'"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId'+(i+1)+'"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>'+
      '<xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+m.cx+'" cy="'+m.cy+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>').join('')+'</xdr:wsDr>';
}
function sheetNames(items){
  const used=new Set();
  return items.map((item,i)=>{
    let base=String(item.name||('Phiếu '+(i+1))).replace(/[\[\]:*?\/\\]/g,' ').replace(/\s+/g,' ').trim().slice(0,31)||('Phiếu '+(i+1)),name=base,n=2;
    while(used.has(name.toLowerCase())){const suffix=' ('+n++ +')';name=base.slice(0,31-suffix.length)+suffix;}
    used.add(name.toLowerCase());return name;
  });
}
// items: [{html, portrait, name}] — trả về Blob .xlsx (mỗi phiếu một trang tính).
async function scfBuildSlipsXlsx(items){
  if(typeof JSZip!=='function')throw Error('Chưa tải được công cụ tạo file Excel.');
  const list=(items||[]).filter(item=>item&&item.html);if(!list.length)throw Error('Chọn ít nhất một phiếu để xuất.');
  const zip=new JSZip(),styles=createStyles(),names=sheetNames(list);
  const sheetRels=[],ctypes=[],workbookSheets=[],workbookRels=[];
  let imageCount=0,drawingCount=0;
  for(let i=0;i<list.length;i++){
    const {sheet,media}=await buildSheet(list[i],styles,imageCount+1);
    zip.file('xl/worksheets/sheet'+(i+1)+'.xml',sheet);
    ctypes.push('<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>');
    workbookSheets.push('<sheet name="'+xmlEsc(names[i])+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>');
    workbookRels.push('<Relationship Id="rId'+(i+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>');
    if(media.length){
      drawingCount++;
      zip.file('xl/worksheets/_rels/sheet'+(i+1)+'.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing'+drawingCount+'.xml"/></Relationships>');
      zip.file('xl/drawings/drawing'+drawingCount+'.xml',drawingXml(media));
      zip.file('xl/drawings/_rels/drawing'+drawingCount+'.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+media.map((m,k)=>'<Relationship Id="rId'+(k+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image'+m.id+'.png"/>').join('')+'</Relationships>');
      media.forEach(m=>zip.file('xl/media/image'+m.id+'.png',m.png,{base64:true}));
      ctypes.push('<Override PartName="/xl/drawings/drawing'+drawingCount+'.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>');
      imageCount+=media.length;
    }
  }
  const n=list.length;
  workbookRels.push('<Relationship Id="rId'+(n+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>');
  zip.file('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>'+
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+ctypes.join('')+'</Types>');
  zip.file('_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
  zip.file('xl/workbook.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>'+workbookSheets.join('')+'</sheets></workbook>');
  zip.file('xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+workbookRels.join('')+'</Relationships>');
  zip.file('xl/styles.xml',styles.xml());
  return zip.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',compression:'DEFLATE'});
}
window.scfSlipNumber=scfSlipNumber;
window.scfBuildSlipsXlsx=scfBuildSlipsXlsx;
})();
