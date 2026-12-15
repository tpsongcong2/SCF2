// V904: Chia màn hình 2×2 cho Admin/Kế toán trên máy tính.
// V1022: mỗi ô chọn được mọi trang tài khoản được mở (4 trang chính có liên kết ngày).
// V1023: bố cục 1×1/2×2, tắt ô, chế độ Tự vừa khung (kéo đường ranh) và Tự sắp xếp (kéo/đổi cỡ ô).
// Mỗi ô hiện một trang (Đơn hàng, Tổng hợp SX, Báo cáo hóa đơn, Báo cáo công nợ).
// Nút "Liên kết ngày": bật thì đổi ngày ở một ô, các ô khác nhảy theo; tắt thì mỗi ô độc lập.
// Ngày liên kết luôn là NGÀY GIAO. Ô Tổng hợp SX đổi sang NGÀY SX theo lịch sản xuất thật của đơn.
const SCF_SPLIT_PAGES=['delivery','prodsummary','invoicereport','marketsales'];
const SCF_SPLIT_LABELS={delivery:'Đơn hàng',prodsummary:'Tổng hợp SX',invoicereport:'Báo cáo hóa đơn',marketsales:'Báo cáo công nợ'};
const SCF_SPLIT_ICONS={delivery:'ti-truck-delivery',prodsummary:'ti-building-factory-2',invoicereport:'ti-file-invoice',marketsales:'ti-report-money'};
const ScfPaneContext=React.createContext(null);

function scfSplitIso(value){
  const text=String(value||'').trim();
  if(/^\d{4}-\d{2}-\d{2}$/.test(text))return text;
  const m=text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  return m?m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'):'';
}
function scfSplitAddDays(iso,days){
  const m=String(iso||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!m)return '';
  const d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3]+Number(days||0)));
  return d.toISOString().slice(0,10);
}
function scfSplitShort(iso){const m=String(iso||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?m[3]+'/'+m[2]+'/'+m[1]:'—';}
function scfSplitToday(now=Date.now()){
  try{return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);}
  catch{return new Date(now).toISOString().slice(0,10);}
}
// Chỉ số ngày giao ↔ ngày SX dựng từ chính các dòng đơn (cách B).
function scfSplitDateIndex(orders){
  const deliveryToProd=new Map(),prodToDelivery=new Map();
  const bump=(map,a,b)=>{if(!a||!b)return;let inner=map.get(a);if(!inner)map.set(a,inner=new Map());inner.set(b,(inner.get(b)||0)+1);};
  for(const order of orders||[]){
    if(!order||['cancelled','failed'].includes(String(order.status||'')))continue;
    const delivery=scfSplitIso(order.deliveryDate);if(!delivery)continue;
    const lines=(order.lines||[]).length?order.lines:[{}];
    for(const line of lines){const prod=scfSplitIso(line?.prodDate||order.prodDate);bump(deliveryToProd,delivery,prod);bump(prodToDelivery,prod,delivery);}
  }
  return{deliveryToProd,prodToDelivery};
}
function scfSplitPick(counts){
  if(!counts||!counts.size)return '';
  return [...counts.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0][0];
}
// Ngày giao → ngày SX: ngày SX có nhiều dòng nhất; chưa có đơn thì lấy ngày trước.
function scfSplitProdDateFor(index,deliveryIso){return scfSplitPick(index?.deliveryToProd?.get(deliveryIso))||scfSplitAddDays(deliveryIso,-1);}
// Ngày SX → ngày giao: ngày giao có nhiều dòng nhất; chưa có đơn thì lấy ngày sau.
function scfSplitDeliveryDateFor(index,prodIso){return scfSplitPick(index?.prodToDelivery?.get(prodIso))||scfSplitAddDays(prodIso,1);}
function scfSplitPaneDate(kind,deliveryIso,index){return kind==='prod'?scfSplitProdDateFor(index,deliveryIso):deliveryIso;}

// Dùng trong từng trang. Ngoài chế độ chia màn hình hook không làm gì.
// kind: 'delivery' | 'prod' | 'invoice' | 'debt'; currentIso: ngày đang lọc (YYYY-MM-DD) hoặc '' khi không lọc một ngày.
function useScfSplitDate(kind,currentIso,apply){
  const ctx=React.useContext(ScfPaneContext);
  const applied=React.useRef(currentIso);
  const applyRef=React.useRef(apply);applyRef.current=apply;
  const currentRef=React.useRef(currentIso);currentRef.current=currentIso;
  // Ngày đang hướng tới: gồm cả lần đổi đã gửi nhưng trang chưa vẽ lại (bấm « » nhanh liên tiếp).
  const expected=React.useRef(currentIso),lastSeen=React.useRef(currentIso);
  if(currentIso!==lastSeen.current){lastSeen.current=currentIso;expected.current=currentIso;}
  const linkSeq=ctx&&ctx.linked&&ctx.link?ctx.link.seq:0;
  // Nút « » trên đầu ô: cộng dồn số ngày, bấm nhanh nhiều lần không bị mất lần nào.
  const commandTotal=ctx&&ctx.command?ctx.command.total:0;
  const consumed=React.useRef(commandTotal);
  const mounted=React.useRef(false);
  React.useEffect(()=>{
    if(!ctx||!ctx.linked||!ctx.link||ctx.link.origin===ctx.paneId)return;
    const target=ctx.toPane(kind,ctx.link.date);
    if(target&&target!==expected.current){applied.current=target;expected.current=target;applyRef.current(target);}
  },[linkSeq]);
  React.useEffect(()=>{
    const diff=commandTotal-consumed.current;consumed.current=commandTotal;
    if(!ctx||!diff)return;
    const base=expected.current||ctx.toPane(kind,ctx.link?.date||scfSplitToday());
    const target=scfSplitAddDays(base,diff);
    if(target){expected.current=target;applyRef.current(target);}
  },[commandTotal]);
  React.useEffect(()=>{
    if(!ctx)return;
    ctx.report(ctx.paneId,kind,currentIso);
    // Lần vẽ đầu chỉ báo ngày, không phát: ngày mặc định của trang không được kéo các ô khác.
    if(!mounted.current){mounted.current=true;return;}
    if(!currentIso||currentIso===applied.current)return;
    applied.current=currentIso;
    ctx.publish(ctx.paneId,kind,currentIso);
  },[currentIso,!!ctx]);
}

// V1033: mặc định 2×1 — trên: Đơn hàng, dưới: Tổng hợp sản xuất (Tự vừa khung). Đổi khóa lưu để bố cục cũ không đè mặc định mới;
// bấm "Lưu bố cục" thì lần sau mở lại đúng bố cục đã lưu.
const SCF_SPLIT_DEFAULT_LAYOUT='2x1';
function scfSplitStorageKey(user){return 'scf_split_view_v2_'+String(user?.id||'');}
// V1023: bố cục (V1025: 1×2, 2×1, 2×2). Hai chế độ:
//  - Tự vừa khung (fit): các ô đang mở lấp đầy khung; tắt ô thì ô khác giãn ra; kéo đường ranh để đổi kích thước.
//  - Tự sắp xếp (free): kéo đầu ô để di chuyển, kéo cạnh/góc để đổi kích thước, bấm vào ô để đưa lên trên.
// Kích thước lưu theo tỉ lệ khung (0..1) nên đổi cỡ cửa sổ trình duyệt vẫn giữ bố cục.
// V1025: bỏ 1×1; thêm 1×2 (2 ô cạnh nhau trái/phải) và 2×1 (2 ô trên/dưới).
const SCF_SPLIT_LAYOUTS={'1x2':{rows:1,cols:2,label:'1×2',title:'2 ô cạnh nhau (trái | phải)'},'2x1':{rows:2,cols:1,label:'2×1',title:'2 ô trên / dưới'},'2x2':{rows:2,cols:2,label:'2×2',title:'4 ô'}};
const SCF_SPLIT_MODES={fit:'Tự vừa khung',free:'Tự sắp xếp'};
const SCF_SPLIT_MAX_PANES=4;
function scfSplitLayoutOf(value){return SCF_SPLIT_LAYOUTS[value]?value:'2x2';}
function scfSplitPaneCount(layout){const l=SCF_SPLIT_LAYOUTS[scfSplitLayoutOf(layout)];return l.rows*l.cols;}
function scfSplitNums(list,length){return Array.isArray(list)&&list.length===length&&list.every(v=>Number.isFinite(v)&&v>0)?list:null;}
function scfSplitNorm(list){const sum=list.reduce((a,b)=>a+b,0)||1;return list.map(v=>v/sum);}
// Ô đang mở → hàng (mỗi hàng tối đa `cols` ô, hàng cuối thiếu thì các ô giãn rộng ra) + đường ranh kéo được.
function scfSplitGeometry(open,cols,sizes){
  const rows=[];for(let i=0;i<open.length;i+=Math.max(1,cols))rows.push(open.slice(i,i+Math.max(1,cols)));
  const sig=rows.map(r=>r.length).join('-');
  const same=!!sizes&&sizes.sig===sig;
  const rowW=scfSplitNorm((same&&scfSplitNums(sizes.rows,rows.length))||rows.map(()=>1));
  const colW=rows.map((r,k)=>scfSplitNorm((same&&Array.isArray(sizes.cols)&&scfSplitNums(sizes.cols[k],r.length))||r.map(()=>1)));
  const rects={},handles=[];let top=0;
  rows.forEach((r,k)=>{
    let left=0;
    r.forEach((i,j)=>{
      if(j>0)handles.push({type:'col',row:k,index:j-1,x:left,y:top,size:rowW[k]});
      rects[i]={x:left,y:top,w:colW[k][j],h:rowW[k]};left+=colW[k][j];
    });
    if(k>0)handles.push({type:'row',index:k-1,y:top});
    top+=rowW[k];
  });
  return{sig,rows,rowW,colW,rects,handles};
}
function scfSplitClampRect(r,minW=0.12,minH=0.12){
  const w=Math.min(1,Math.max(minW,Number(r?.w)||0.5)),h=Math.min(1,Math.max(minH,Number(r?.h)||0.5));
  return{x:Math.min(1-w,Math.max(0,Number(r?.x)||0)),y:Math.min(1-h,Math.max(0,Number(r?.y)||0)),w,h};
}
function scfSplitReadLayout(user,allowed){
  let saved=null;try{saved=JSON.parse(localStorage.getItem(scfSplitStorageKey(user))||'null');}catch{}
  const fallback=SCF_SPLIT_PAGES.filter(p=>allowed.includes(p));
  const panes=Array.from({length:SCF_SPLIT_MAX_PANES},(_,i)=>{const p=saved?.panes?.[i];return allowed.includes(p)?p:(fallback[i]||fallback[0]||'');});
  const closed={},sizes={},rects={};
  for(const key of Object.keys(SCF_SPLIT_LAYOUTS)){
    const count=scfSplitPaneCount(key);
    const list=[...new Set((saved?.closed?.[key]||[]).map(Number).filter(i=>Number.isInteger(i)&&i>=0&&i<count))];
    closed[key]=list.length>=count?[]:list;
    if(saved?.sizes?.[key]&&typeof saved.sizes[key]==='object')sizes[key]=saved.sizes[key];
    const r=saved?.rects?.[key];
    if(r&&typeof r==='object')rects[key]=Object.fromEntries(Object.entries(r).filter(([i])=>Number(i)<count).map(([i,v])=>[i,scfSplitClampRect(v)]));
  }
  return{panes,linked:saved?.linked!==false,layout:SCF_SPLIT_LAYOUTS[saved?.layout]?saved.layout:SCF_SPLIT_DEFAULT_LAYOUT,mode:saved?.mode==='free'?'free':'fit',closed,sizes,rects};
}
// Trang ngoài 4 trang chính: tải dữ liệu + giao diện của trang khi đặt vào ô (do app truyền ensurePage).
function ScfSplitPaneLoader({page,label,ensurePage,render}){
  const needs=!!page&&!SCF_SPLIT_PAGES.includes(page)&&typeof ensurePage==='function';
  const[state,setState]=React.useState(needs?'loading':'ready');
  const[error,setError]=React.useState('');
  const[attempt,setAttempt]=React.useState(0);
  React.useEffect(()=>{
    if(!needs){setState('ready');return;}
    let live=true;setState('loading');setError('');
    Promise.resolve().then(()=>ensurePage(page)).then(()=>{if(live)setState('ready');},e=>{if(live){setError(e?.message||'Không tải được trang này.');setState('error');}});
    return()=>{live=false;};
  },[page,attempt,needs]);
  if(state==='ready')return render();
  return h('div',{className:'scf-split-empty',role:state==='error'?'alert':'status'},
    h('p',null,state==='error'?error:'Đang tải '+label+'…'),
    state==='error'&&h('button',{type:'button',className:'bs',onClick:()=>setAttempt(v=>v+1)},'Thử tải lại'));
}

function ScfSplitView({currentUser,orders,renderPage,paneClassName,onPaneClickCapture,onExit,onPanesChange,pageOptions,ensurePage}){
  // pageOptions (V1022): mọi trang tài khoản được mở trên máy tính [{id,label,icon}]. Không truyền → chỉ 4 trang chính.
  const core=SCF_SPLIT_PAGES.filter(p=>canAccess(currentUser?.role,p,currentUser?.permissions,employeeDepartments(currentUser)));
  const extra=(Array.isArray(pageOptions)?pageOptions:[]).filter(o=>o&&o.id&&!SCF_SPLIT_PAGES.includes(o.id));
  const allowed=[...core,...extra.map(o=>o.id)];
  const labelOf=p=>SCF_SPLIT_LABELS[p]||extra.find(o=>o.id===p)?.label||p;
  const iconOf=p=>SCF_SPLIT_ICONS[p]||extra.find(o=>o.id===p)?.icon||'ti-layout';
  const initial=React.useMemo(()=>scfSplitReadLayout(currentUser,allowed),[currentUser?.id]);
  const[panes,setPanes]=React.useState(initial.panes);
  const[layout,setLayout]=React.useState(initial.layout);
  const[mode,setMode]=React.useState(initial.mode);
  const[closedBy,setClosedBy]=React.useState(initial.closed);
  const[sizes,setSizes]=React.useState(initial.sizes);
  const[rects,setRects]=React.useState(initial.rects);
  const[order,setOrder]=React.useState([0,1,2,3]);
  const[dragging,setDragging]=React.useState(false);
  const[linked,setLinked]=React.useState(initial.linked);
  const[link,setLink]=React.useState(()=>({date:scfSplitToday(),origin:'init',seq:1}));
  const[commands,setCommands]=React.useState({});
  const[reports,setReports]=React.useState({});
  const[maximized,setMaximized]=React.useState(-1);
  const[saved,setSaved]=React.useState('');
  const gridRef=React.useRef(null);
  const count=scfSplitPaneCount(layout),cols=SCF_SPLIT_LAYOUTS[layout].cols;
  const closed=closedBy[layout]||[];
  const open=Array.from({length:count},(_,i)=>i).filter(i=>!closed.includes(i));
  const geo=scfSplitGeometry(open,cols,sizes[layout]);
  const index=React.useMemo(()=>scfSplitDateIndex(orders),[orders]);
  const indexRef=React.useRef(index);indexRef.current=index;
  const lastActive=React.useRef({pane:'init',date:link.date});
  const linkedRef=React.useRef(linked);linkedRef.current=linked;
  const shownPages=open.map(i=>panes[i]).filter(Boolean);
  React.useEffect(()=>{onPanesChange?.(shownPages);},[shownPages.join('|')]);
  const toDelivery=(kind,iso)=>kind==='prod'?scfSplitDeliveryDateFor(indexRef.current,iso):iso;
  const publish=(paneId,kind,iso)=>{
    const date=toDelivery(kind,iso);if(!date)return;
    lastActive.current={pane:paneId,date};
    if(linkedRef.current)setLink(previous=>({date,origin:paneId,seq:previous.seq+1}));
  };
  const report=(paneId,kind,iso)=>setReports(previous=>previous[paneId]?.kind===kind&&previous[paneId]?.iso===iso?previous:{...previous,[paneId]:{kind,iso}});
  const toggleLinked=()=>{
    const next=!linked;setLinked(next);
    if(next){const{pane,date}=lastActive.current;setLink(previous=>({date:date||previous.date,origin:pane,seq:previous.seq+1}));}
  };
  const shift=(paneId,delta)=>setCommands(previous=>({...previous,[paneId]:{total:(previous[paneId]?.total||0)+delta}}));
  const choose=(i,value)=>{
    setPanes(previous=>previous.map((p,k)=>k===i?value:p));
    setReports(previous=>{const id='p'+i;if(!previous[id])return previous;const next={...previous};delete next[id];return next;});
  };
  const changeLayout=value=>{const next=scfSplitLayoutOf(value);setLayout(next);setMaximized(-1);};
  // Chế độ tự sắp xếp bắt đầu từ đúng vị trí đang thấy ở chế độ vừa khung.
  const changeMode=value=>{
    const next=value==='free'?'free':'fit';
    if(next==='free')setRects(previous=>{const mine={...(previous[layout]||{})};open.forEach(i=>{if(!mine[i])mine[i]=geo.rects[i];});return{...previous,[layout]:mine};});
    setMode(next);setMaximized(-1);
  };
  const closePane=i=>{
    if(open.length<=1)return;
    setClosedBy(previous=>({...previous,[layout]:[...new Set([...(previous[layout]||[]),i])]}));
    if(maximized===i)setMaximized(-1);
  };
  const reopenAll=()=>{
    if(mode==='free'){
      setRects(previous=>{const mine={...(previous[layout]||{})};closed.forEach((i,k)=>{if(!mine[i])mine[i]=scfSplitClampRect({x:0.06*(k+1),y:0.06*(k+1),w:0.5,h:0.5});});return{...previous,[layout]:mine};});
      setOrder(previous=>[...previous.filter(x=>!closed.includes(x)),...closed]);
    }
    setClosedBy(previous=>({...previous,[layout]:[]}));
  };
  const resetSizes=()=>{
    if(mode==='free'){const fit=scfSplitGeometry(open,cols,null).rects;setRects(previous=>({...previous,[layout]:{...(previous[layout]||{}),...fit}}));}
    else setSizes(previous=>{const next={...previous};delete next[layout];return next;});
  };
  const front=i=>setOrder(previous=>previous[previous.length-1]===i?previous:[...previous.filter(x=>x!==i),i]);
  // Kéo chuột: đổi theo tỉ lệ khung; nhả chuột là xong.
  const beginDrag=(event,onMove)=>{
    if(event.button!==undefined&&event.button!==0)return;
    const el=gridRef.current;if(!el)return;
    event.preventDefault();event.stopPropagation();
    const box=el.getBoundingClientRect(),W=Math.max(box.width,1),H=Math.max(box.height,1),sx=event.clientX,sy=event.clientY;
    const move=e=>onMove((e.clientX-sx)/W,(e.clientY-sy)/H,W,H);
    const up=()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',up);setDragging(false);};
    window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);
    setDragging(true);
  };
  const dragDivider=(event,handle)=>{
    const base={sig:geo.sig,rows:[...geo.rowW],cols:geo.colW.map(r=>[...r])};
    beginDrag(event,(dx,dy,W,H)=>{
      const next={sig:base.sig,rows:[...base.rows],cols:base.cols.map(r=>[...r])};
      const list=handle.type==='col'?next.cols[handle.row]:next.rows,start=handle.type==='col'?base.cols[handle.row]:base.rows;
      const a=handle.index,total=start[a]+start[a+1],min=handle.type==='col'?Math.min(0.45,160/W):Math.min(0.45,100/H);
      if(total<=2*min)return;
      const v=Math.max(min,Math.min(total-min,start[a]+(handle.type==='col'?dx:dy)));
      list[a]=v;list[a+1]=total-v;
      setSizes(previous=>({...previous,[layout]:next}));
    });
  };
  const freeRect=i=>scfSplitClampRect(rects[layout]?.[i]||geo.rects[i]);
  const dragPane=(event,i)=>{
    if(event.target.closest&&event.target.closest('select,button,input,a,textarea'))return;
    front(i);const r0=freeRect(i);
    beginDrag(event,(dx,dy)=>setRects(previous=>({...previous,[layout]:{...(previous[layout]||{}),[i]:scfSplitClampRect({...r0,x:r0.x+dx,y:r0.y+dy},r0.w,r0.h)}})));
  };
  const resizePane=(event,i,edge)=>{
    front(i);const r0=freeRect(i);
    beginDrag(event,(dx,dy,W,H)=>{
      const minW=Math.min(0.9,220/W),minH=Math.min(0.9,140/H);
      const w=edge.includes('e')?Math.max(minW,Math.min(1-r0.x,r0.w+dx)):r0.w,h=edge.includes('s')?Math.max(minH,Math.min(1-r0.y,r0.h+dy)):r0.h;
      setRects(previous=>({...previous,[layout]:{...(previous[layout]||{}),[i]:{...r0,w,h}}}));
    });
  };
  const save=()=>{try{localStorage.setItem(scfSplitStorageKey(currentUser),JSON.stringify({layout,mode,panes,linked,closed:closedBy,sizes,rects}));setSaved('Đã lưu bố cục');setTimeout(()=>setSaved(''),2500);}catch{window.showToast('Không lưu được bố cục trên máy này.','warn');}};
  const dateLabel=(page,paneId)=>{
    const r=reports[paneId];
    if(!r||!r.iso)return page==='prodsummary'?'Ngày SX —':'Chưa lọc 1 ngày';
    return(r.kind==='prod'?'Ngày SX ':r.kind==='debt'?'Đến ':'Ngày giao ')+scfSplitShort(r.iso);
  };
  const max=maximized>=0&&open.includes(maximized)?maximized:-1;
  const visible=max>=0?[max]:open;
  const rectOf=i=>max>=0?{x:0,y:0,w:1,h:1}:mode==='free'?freeRect(i):geo.rects[i];
  const pct=v=>(Math.round(v*100000)/1000)+'%';
  const place=r=>({left:'calc('+pct(r.x)+' + 2px)',top:'calc('+pct(r.y)+' + 2px)',width:'calc('+pct(r.w)+' - 4px)',height:'calc('+pct(r.h)+' - 4px)'});
  const customized=mode==='free'?!!rects[layout]&&Object.keys(rects[layout]).length>0:!!sizes[layout];
  const option=p=>h('option',{key:p,value:p},labelOf(p));
  return h('div',{className:'scf-split scf-split-'+layout+' scf-split-'+mode+(max>=0?' scf-split-max':'')+(dragging?' scf-split-dragging':'')},
    h('div',{className:'scf-split-bar'},
      h('i',{className:'ti ti-layout-grid','aria-hidden':true}),h('b',null,'Chia màn hình'),
      h('span',{className:'scf-split-layouts',role:'group','aria-label':'Bố cục'},
        Object.entries(SCF_SPLIT_LAYOUTS).map(([key,item])=>h('button',{key,type:'button','aria-pressed':layout===key,className:'scf-split-layout'+(layout===key?' on':''),onClick:()=>changeLayout(key),title:item.title},item.label))),
      h('span',{className:'scf-split-layouts',role:'group','aria-label':'Cách sắp xếp ô'},
        Object.entries(SCF_SPLIT_MODES).map(([key,label])=>h('button',{key,type:'button','aria-pressed':mode===key,className:'scf-split-mode'+(mode===key?' on':''),onClick:()=>changeMode(key),
          title:key==='fit'?'Các ô lấp đầy khung; kéo đường ranh giữa các ô để đổi kích thước':'Kéo đầu ô để di chuyển, kéo cạnh/góc để đổi kích thước'},
          h('i',{className:'ti '+(key==='fit'?'ti-layout-dashboard':'ti-arrows-move'),'aria-hidden':true}),label))),
      h('button',{type:'button',role:'switch','aria-checked':linked,className:'scf-split-link'+(linked?' on':''),onClick:toggleLinked,title:linked?'Đang liên kết: đổi ngày một ô, các ô khác nhảy theo':'Đang độc lập: mỗi ô giữ ngày riêng'},
        h('i',{className:'ti '+(linked?'ti-link':'ti-unlink'),'aria-hidden':true}),'Liên kết ngày: '+(linked?'bật':'tắt')),
      linked&&h('span',{className:'scf-split-hint'},'Ngày giao '+scfSplitShort(link.date)),
      h('span',{style:{flex:1}}),
      closed.length>0&&h('button',{type:'button',className:'scf-split-tool',onClick:reopenAll},h('i',{className:'ti ti-layout-grid-add','aria-hidden':true}),'Mở lại '+closed.length+' ô'),
      customized&&h('button',{type:'button',className:'scf-split-tool',onClick:resetSizes},h('i',{className:'ti ti-layout-distribute-vertical','aria-hidden':true}),mode==='free'?'Xếp lại vừa khung':'Chia đều'),
      saved&&h('span',{className:'scf-split-hint',role:'status'},saved),
      h('button',{type:'button',className:'scf-split-btn',onClick:save},h('i',{className:'ti ti-device-floppy','aria-hidden':true}),'Lưu bố cục'),
      h('button',{type:'button',className:'scf-split-btn',onClick:onExit},h('i',{className:'ti ti-x','aria-hidden':true}),'Thoát chia')
    ),
    h('div',{className:'scf-split-grid',ref:gridRef},
      Array.from({length:count},(_,i)=>i).map(i=>{
        const page=panes[i]||'',paneId='p'+i;
        if(!visible.includes(i))return null;
        const r=rectOf(i);
        const context={paneId,page,linked,link,command:commands[paneId],toPane:(kind,date)=>scfSplitPaneDate(kind,date,indexRef.current),publish,report};
        const hasDate=!!page&&(SCF_SPLIT_PAGES.includes(page)||!!reports[paneId]);
        const free=mode==='free'&&max<0;
        return h('section',{key:paneId,className:'scf-split-pane'+(free?' scf-split-floating':''),'data-pane':i,'aria-label':'Ô '+(i+1)+': '+(page?labelOf(page):'trống'),
            style:{...place(r),zIndex:free?10+order.indexOf(i):undefined},onPointerDownCapture:free?()=>front(i):undefined},
          h('div',{className:'scf-split-head',onPointerDown:free?e=>dragPane(e,i):undefined,title:free?'Kéo thanh này để di chuyển ô':undefined},
            h('i',{className:'ti '+(page?iconOf(page):'ti-square-plus'),'aria-hidden':true}),
            h('select',{'aria-label':'Chọn trang cho ô '+(i+1),value:page,onChange:e=>choose(i,e.target.value)},
              h('option',{value:''},'— Ô trống —'),
              extra.length?h('optgroup',{label:'Trang chính'},core.map(option)):core.map(option),
              extra.length?h('optgroup',{label:'Các trang khác'},extra.map(o=>option(o.id))):null),
            linked&&hasDate&&h('i',{className:'ti ti-link scf-split-chain',title:'Ô này đang liên kết ngày'}),
            hasDate?h('span',{className:'scf-split-date'},
              h('button',{type:'button','aria-label':'Ngày trước',onClick:()=>shift(paneId,-1)},'«'),
              h('span',null,dateLabel(page,paneId)),
              h('button',{type:'button','aria-label':'Ngày sau',onClick:()=>shift(paneId,1)},'»')):h('span',{style:{marginLeft:'auto'}}),
            count>1&&h('button',{type:'button',className:'scf-split-icon',title:maximized===i?'Thu nhỏ về bố cục':'Phóng to ô này','aria-label':maximized===i?'Thu nhỏ':'Phóng to',onClick:()=>setMaximized(maximized===i?-1:i)},h('i',{className:'ti '+(maximized===i?'ti-arrows-minimize':'ti-arrows-maximize')})),
            open.length>1&&h('button',{type:'button',className:'scf-split-close',title:'Tắt ô này (các ô khác giãn ra)','aria-label':'Tắt ô '+(i+1),onClick:()=>closePane(i)},h('i',{className:'ti ti-x'}))
          ),
          h('div',{className:'scf-split-body '+(page?(paneClassName?.(page)||''):''),onClickCapture:event=>{if(page)onPaneClickCapture?.(event,page);}},
            page?h(ScfPaneContext.Provider,{value:context},
              h(ScfSplitPaneLoader,{key:page,page,label:labelOf(page),ensurePage,render:()=>renderPage(page,paneId)})):
              h('div',{className:'scf-split-empty'},h('p',null,'Ô trống — chọn trang ở ô chọn phía trên để hiển thị.'))),
          free&&h('div',{className:'scf-split-resize scf-split-resize-e',onPointerDown:e=>resizePane(e,i,'e'),title:'Kéo để đổi chiều rộng'}),
          free&&h('div',{className:'scf-split-resize scf-split-resize-s',onPointerDown:e=>resizePane(e,i,'s'),title:'Kéo để đổi chiều cao'}),
          free&&h('div',{className:'scf-split-resize scf-split-resize-se',onPointerDown:e=>resizePane(e,i,'se'),title:'Kéo để đổi kích thước'})
        );
      }),
      mode==='fit'&&max<0&&geo.handles.map((handle,k)=>h('div',{key:'d'+k,role:'separator','aria-orientation':handle.type==='col'?'vertical':'horizontal',
        className:'scf-split-divider scf-split-divider-'+handle.type,title:'Kéo để đổi kích thước · bấm đúp để chia đều',
        style:handle.type==='col'?{left:pct(handle.x),top:pct(handle.y),height:pct(handle.size)}:{top:pct(handle.y)},
        onPointerDown:e=>dragDivider(e,handle),onDoubleClick:resetSizes}))
    )
  );
}
