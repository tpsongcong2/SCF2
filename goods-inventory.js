/* Kho hàng hóa: nguồn và chốt kiểm kê được tính lại trên máy chủ, không ghi offline. */
async function scfGoodsInventoryRequest(operation,data){
 const {data:result,error}=await invokeScfAuth({body:{action:'goods_inventory',operation,...data}},30000);
 if(error||!result?.ok)throw Error(result?.error||await serverFunctionErrorMessage(error,result,'Chưa kết nối được kho hàng hóa. Cần cập nhật scf-auth.'));
 return result;
}
function GoodsInventoryTracking({currentUser,onBack}){
 const[loaded,setLoaded]=useState(null),[selected,setSelected]=useState([]),[query,setQuery]=useState(''),[quantities,setQuantities]=useState({}),[busy,setBusy]=useState(true),[error,setError]=useState(''),[reload,setReload]=useState(0);
 const date=new Date(Date.now()+7*3600000).toISOString().slice(0,10);
 useEffect(()=>{let active=true;setBusy(true);setError('');scfGoodsInventoryRequest('load',{date}).then(r=>{if(active){setLoaded(r);setSelected(r.trackedProductIds||[]);setQuantities({});}}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setBusy(false);});return()=>{active=false;};},[reload]);
 const writable=loaded?.canWrite&&!busy,original=loaded?.trackedProductIds||[];
 const allItems=[...(loaded?.catalog||[]),...(loaded?.trackedProductIds||[]).filter(id=>!(loaded?.catalog||[]).some(p=>p.id===id)).map(id=>({id,name:'Mã không còn trong danh mục: '+id,code:id,unit:'',group:''}))];
 const rows=allItems.filter(p=>!query||[p.name,p.code,p.group].join(' ').toLowerCase().includes(query.toLowerCase()));
 const save=async()=>{
  if(!writable)return;setBusy(true);setError('');
  try{await scfGoodsInventoryRequest('tracking',{date,version:loaded.version,requestId:crypto.randomUUID(),productIds:selected,quantities});window.showToast('Đã lưu danh sách hàng hóa theo dõi.','success');setReload(n=>n+1);}
  catch(e){setError(e.message);setBusy(false);}
 };
 return h('div',{className:'goods-tracking'},h('div',{className:'ptitle'},'DS HH theo dõi Nhập – Xuất – Tồn'),
  h('p',{className:'goods-inventory-help'},'Tích hàng hóa cần theo dõi, sau đó bấm Lưu danh sách. Bảng nhập – xuất – tồn chỉ hiển thị hàng trong danh sách này. Bỏ theo dõi không xóa lịch sử kiểm kê.'),
  h('div',{className:'goods-inventory-toolbar'},h('input',{'aria-label':'Tìm hàng hóa theo dõi',placeholder:'Tìm mã, tên, nhóm hàng…',value:query,onChange:e=>setQuery(e.target.value)}),h('b',null,'Đã chọn '+selected.length+' hàng hóa'),h('button',{disabled:busy,onClick:()=>setReload(n=>n+1)},'Tải lại danh sách'),h('button',{className:'bp',disabled:!writable,onClick:save},'Lưu danh sách'),onBack&&h('button',{disabled:busy,onClick:onBack},'Về Nhập – xuất – tồn')),
  error&&h('p',{role:'alert',className:'goods-inventory-error'},error),busy&&h('p',{role:'status'},'Đang tải / lưu danh sách…'),
  loaded?.report.initialized&&h('p',{className:'goods-inventory-help'},'Hàng thêm mới cần số tồn tại 9h hôm trước kỳ '+loaded.nextTrackingDate+'. Kỳ đã chốt giữ nguyên số liệu; hàng mới áp dụng từ kỳ chưa chốt tiếp theo.'),
  h('div',{style:{maxHeight:'65vh',overflow:'auto'}},rows.map(p=>{const added=selected.includes(p.id)&&!original.includes(p.id);return h('div',{key:p.id,className:'goods-tracking-row',style:{display:'flex',gap:12,alignItems:'center',flexWrap:'wrap',padding:12,borderBottom:'1px solid var(--bd)'}},
   h('label',{style:{display:'flex',gap:10,alignItems:'center',flex:'1 1 250px'}},h('input',{type:'checkbox','aria-label':'Theo dõi '+p.name,checked:selected.includes(p.id),disabled:!writable,style:{width:'auto'},onChange:e=>setSelected(ids=>e.target.checked?[...ids,p.id]:ids.filter(id=>id!==p.id))}),h('span',null,p.name+' · '+p.unit,h('small',{style:{display:'block',color:'var(--tx2)'}},[p.code,p.group].filter(Boolean).join(' · ')))),
   added&&loaded.report.initialized&&h(F,{label:'Tồn đầu '+p.name},h('input',{'aria-label':'Tồn đầu '+p.name,inputMode:'decimal',value:quantities[p.id]??'',disabled:!writable,onChange:e=>{const value=e.target.value;setQuantities(q=>({...q,[p.id]:value}));}}))
  );})),loaded&&!rows.length&&h('p',null,'Không có hàng hóa phù hợp.')
 );
}
const GOODS_RECENT_DAYS=10;
function GoodsInventoryTab({currentUser,onTracking}){
 const today=()=>new Date(Date.now()+7*3600000).toISOString().slice(0,10);
 const[date,setDate]=useState(today),[loaded,setLoaded]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[reload,setReload]=useState(0);
 const[counts,setCounts]=useState({}),[query,setQuery]=useState(''),[onlyDiff,setOnlyDiff]=useState(false),[modal,setModal]=useState(''),[form,setForm]=useState({}),[details,setDetails]=useState(null);
 const[showQuality,setShowQuality]=useState(()=>{try{return localStorage.getItem('scf_stock_quality_visible')!=='0';}catch{return true;}});
 const toggleQuality=()=>setShowQuality(value=>{const next=!value;try{localStorage.setItem('scf_stock_quality_visible',next?'1':'0');}catch{}return next;});
 const[selectedProduct,setSelectedProduct]=useState(''),[tracking,setTracking]=useState(false);
 // V883: xem cả tháng (mỗi ngày một dòng) và mở rộng Xuất theo đơn để biết đơn nào đã/chưa xuất kho.
 // V929: mặc định xem 10 ngày gần nhất (qua cả tháng trước); Theo ngày / Cả tháng giữ như cũ.
 const[pendingReopen,setPendingReopen]=useState('');
 // V933: nhập số kiểm kê và chốt ngay trên từng dòng ngày (10 ngày gần nhất / Cả tháng).
 const[monthCounts,setMonthCounts]=useState({}),[closingDay,setClosingDay]=useState('');
 // V935: Mở chốt ngay trên màn 10 ngày / Cả tháng (nhập lý do → mở khóa nhập tại chỗ).
 const[reopenDay,setReopenDay]=useState(null),[reopenReason,setReopenReason]=useState(''),[reopening,setReopening]=useState(false);
 const[view,setView]=useState('recent'),[month,setMonth]=useState(()=>today().slice(0,7)),[monthData,setMonthData]=useState(null),[expanded,setExpanded]=useState({});
 useEffect(()=>{
  if(view!=='month'&&view!=='recent')return;let active=true;setBusy(true);setError('');setMonthData(null);setExpanded({});
  const thisMonth=today().slice(0,7),prev=(()=>{const d=new Date(thisMonth+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()-1);return d.toISOString().slice(0,7);})();
  const request=view==='month'?scfGoodsInventoryRequest('month',{month})
   // V991: một lần gọi "recent" (máy chủ chỉ tính 10 ngày). Máy chủ cũ chưa có thì quay về 2 lần gọi cả tháng, gọi lần lượt.
   :scfGoodsInventoryRequest('recent',{date:today(),days:GOODS_RECENT_DAYS}).catch(error=>{
     if(!/Mã yêu cầu không hợp lệ|quyền xem kho/i.test(String(error?.message||'')))throw error;
     return scfGoodsInventoryRequest('month',{month:prev}).then(a=>scfGoodsInventoryRequest('month',{month:thisMonth}).then(b=>{
      const byDate=new Map();[...(a.days||[]),...(b.days||[])].forEach(d=>byDate.set(d.date,d));
      return {...b,days:[...byDate.values()].sort((x,y)=>String(x.date).localeCompare(String(y.date))).slice(-GOODS_RECENT_DAYS)};
     }));
   });
  request.then(r=>{if(active)setMonthData(r);}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setBusy(false);});
  return()=>{active=false;};
 },[view,month,reload]);
 useEffect(()=>{
  if(view!=='day')return;let active=true;setBusy(true);setLoaded(null);setError('');setCounts({});setModal('');setDetails(null);
  scfGoodsInventoryRequest('load',{date}).then(r=>{if(active){setLoaded(r);
   // V930: kỳ đang mở lại → điền sẵn số kiểm kê / lý do / chất lượng của lần chốt trước; Tồn tính toán và Lệch tính lại theo dữ liệu mới.
   const previous=!r.report.closed&&r.reopened?.record?Object.fromEntries((r.reopened.record.rows||[]).map(x=>[x.productId,{actual:x.actual===null||x.actual===undefined?'':String(x.actual),reason:x.reason||'',quality:x.quality||''}])):{};
   setCounts({...previous,...Object.fromEntries(r.report.rows.filter(x=>x.actual!==null).map(x=>[x.productId,{actual:String(x.actual),reason:x.reason,quality:x.quality}]))});}}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setBusy(false);});
  return()=>{active=false;};
 },[date,reload,view]);
 useEffect(()=>{if(view==='day'&&pendingReopen&&pendingReopen===date&&loaded?.report?.closed){setPendingReopen('');if(loaded.canWrite)start('reopen');}},[loaded,pendingReopen,date,view]);
 useEffect(()=>{if(loaded&&selectedProduct&&!loaded.report.rows.some(p=>p.id===selectedProduct))setSelectedProduct('');},[loaded,selectedProduct]);
 const report=loaded?.report,editable=loaded?.canWrite&&!busy,closed=!!report?.closed;
 const localNow=()=>new Date(Date.now()+7*3600000).toISOString().slice(0,16);
 const dmy=d=>String(d||'').split('-').reverse().join('/');
 // V931: nói rõ vì sao chưa chốt được thay vì nút im lặng.
 const closeBlockedReason=()=>{
  if(!report)return 'Chưa tải xong dữ liệu kỳ này.';
  if(report.warnings.length)return 'Chưa chốt được, cần sửa: '+report.warnings.slice(0,5).join('; ')+(report.warnings.length>5?'…':'');
  if(!report.rows.length)return 'Chưa có hàng hóa theo dõi trong kỳ này.';
  if(localNow()<date+'T09:00')return 'Chỉ chốt được sau 9h ngày '+dmy(date)+'.';
  if(!report.canClose)return 'Chưa chốt được kỳ này (kỳ trước ngày bắt đầu theo dõi hoặc chưa khởi tạo).';
  return '';
 };
 const change=(key,value)=>setForm(f=>({...f,[key]:value}));
 const mutate=async(operation,data={})=>{
  if(!editable)return;
  if(operation==='opening'){
   const ids=data.productIds||[],missing=ids.filter(id=>!/^\d+(?:[.,]\d+)?$/.test(String(data.quantities?.[id]??'').trim()));
   if(!ids.length){setError('Chọn ít nhất một hàng hóa cần theo dõi.');return;}
   if(missing.length){setError('Nhập số tồn (cả số 0) cho: '+missing.map(id=>report.rows.find(r=>r.id===id)?.name||id).join(', ')+'.');return;}
  }
  setBusy(true);setError('');
  try{await scfGoodsInventoryRequest(operation,{date,version:loaded.version,requestId:crypto.randomUUID(),...data});setReload(n=>n+1);}
  catch(e){setError(e.message);setBusy(false);}
 };
 const start=kind=>{setForm({at:date===today()?localNow():date+'T08:00',quantities:{},productIds:kind==='opening'?(report?.rows||[]).map(p=>p.id):[],reason:'',productId:report?.rows[0]?.productId||'',qty:'',purchaseId:''});setModal(kind);};
 const number=n=>Number(n).toLocaleString('vi-VN',{maximumFractionDigits:6});
 const actual=r=>counts[r.productId]?.actual??'';
 const difference=r=>String(actual(r)).trim()===''?null:Number(String(actual(r)).replace(',','.'))-r.expected;
 const rows=(report?.rows||[]).filter(r=>(!selectedProduct||r.id===selectedProduct)&&(!query||[r.name,r.code,r.group].join(' ').toLowerCase().includes(query.toLowerCase()))&&(!onlyDiff||(difference(r)!==null&&Math.abs(difference(r))>1e-6)));
 const field=(label,value,onChange,props={})=>h(F,{label},h('input',{'aria-label':label,value,onChange:e=>onChange(e.target.value),...props}));
 const tableDetails=r=>setDetails(r);
 const editCount=(r,key,value)=>setCounts(c=>({...c,[r.productId]:{...c[r.productId],[key]:value}}));
 // V870: chưa khởi tạo tồn đầu thì ô kiểm kê là nút mở hộp khởi tạo (trước đây là ô bị khóa, bấm không nhập được).
 const countInput=r=>!report.initialized?h('button',{type:'button','aria-label':'Khởi tạo tồn đầu để kiểm kê '+r.name,disabled:!editable||!report.rows.length,title:'Cần khởi tạo tồn đầu trước khi nhập số kiểm kê',onClick:()=>start('opening'),style:{width:'100%',whiteSpace:'nowrap'}},'Khởi tạo tồn đầu trước'):h('input',{'aria-label':'Kiểm kê '+r.name,type:'text',inputMode:'decimal',value:actual(r),disabled:!editable||closed||!report.initialized,onChange:e=>editCount(r,'actual',e.target.value),style:{minWidth:82,width:'100%'}});
 const qualityInput=r=>h('input',{'aria-label':'Chất lượng '+r.name,value:counts[r.productId]?.quality||'',disabled:!editable||closed||!report.initialized,placeholder:'Ghi nhận chất lượng…',maxLength:500,onChange:e=>editCount(r,'quality',e.target.value),style:{minWidth:150}});
 const reasonInput=r=>h('input',{'aria-label':'Lý do lệch '+r.name,value:counts[r.productId]?.reason||'',disabled:!editable||closed||!report.initialized,placeholder:'Lý do thừa / thiếu',onChange:e=>editCount(r,'reason',e.target.value),style:{minWidth:150}});
 const diffLabel=r=>{const n=difference(r);return h('b',{style:{color:n<0?'#b45309':n>0?'#166534':'var(--tx2)'}},n===null?'Chưa kiểm':number(n));};
 const eventRows=(loaded?.events||[]).filter(e=>e.at>report?.start&&(e.at<=report?.end||(date===today()&&e.at<=localNow())));
 const selectedPurchase=loaded?.purchases.find(p=>String(p.id)===form.purchaseId);
 const tabsSummary=h('p',{className:'goods-inventory-help'},'Kỳ kiểm kê: sau 9h hôm trước → hết 9h ngày chọn (giờ Việt Nam). Từ kỳ sau 9h 20/11/2026: trừ theo SL giao khi chuyến đã xuất phát hoặc đơn đã qua giờ giao (không cần lái xe xác nhận); trước đó trừ theo SL đặt và giờ giao. Bỏ đơn hủy, giao lỗi. Tồn thực tế sau chốt chuyển sang kỳ sau.');
 const shipColors={delivered:['#E1F5EE','#0F6E56'],shipped:['#E6F0FB','#1F5FA8'],pending:['#FFF3CD','#8A5A00'],missing:['#EEE','#666']};
 const toggleOrders=(r,day)=>setExpanded(x=>({...x,[r.productId+'|'+day]:!x[r.productId+'|'+day]}));
 const orderedCell=(r,day)=>{const open=!!expanded[r.productId+'|'+day],count=(r.details||[]).filter(m=>m.kind==='order'||m.kind==='waiting').length;return h('span',{style:{display:'inline-flex',alignItems:'center',gap:6}},number(r.ordered),count>0&&h('button',{type:'button',className:'bi','aria-expanded':open,'aria-label':(open?'Thu gọn':'Xem')+' đơn xuất '+r.name+' '+day,title:(open?'Thu gọn':'Xem đơn đã/chưa xuất kho')+' ('+count+' đơn)',onClick:()=>toggleOrders(r,day)},open?'«':'»'),(r.pendingOrderQty>0)&&h('small',{style:{color:'#8A5A00'}},'chưa xuất '+number(r.pendingOrderQty)),(r.waitingOrderQty>0)&&h('small',{style:{color:'#1F5FA8'},title:'Đơn chưa tới giờ giao và chuyến chưa xuất phát: chưa trừ kho'},'chờ xuất phát '+number(r.waitingOrderQty)));};
 const orderPanel=(r,period,diff)=>{
  const orders=(r.details||[]).filter(m=>m.kind==='order'||m.kind==='waiting').sort((a,b)=>a.at.localeCompare(b.at));
  const sumBy=state=>orders.filter(m=>m.kind==='order'&&m.shipState===state).reduce((n,m)=>n+m.qty,0);
  const adjusted=diff===null||diff===undefined?null:diff-r.pendingOrderQty;
  return h('div',{className:'goods-order-panel',style:{padding:'6px 4px'}},
   h('p',{className:'goods-inventory-help'},'Kỳ '+period.start.replace('T',' ')+' → '+period.end.replace('T',' ')+' · Đã giao: '+number(sumBy('delivered'))+' · Đã xuất kho (đang giao): '+number(sumBy('shipped'))+(sumBy('pending')>0?' · Đã trừ kho nhưng chưa xuất: '+number(sumBy('pending')):'')+' · Chưa tới giờ giao, chuyến chưa xuất phát (chưa trừ kho): '+number(r.waitingOrderQty||0)+' '+r.unit),
   adjusted!==null&&r.pendingOrderQty>0&&h('p',{className:'goods-inventory-help'},h('b',null,'Nếu đơn chưa xuất vẫn còn trong kho: lệch = '+number(adjusted)+' '+r.unit),Math.abs(adjusted)<1e-6?' → lệch do đơn chưa giao, không mất hàng.':adjusted<0?' → vẫn thiếu sau khi tính đơn chưa xuất, cần kiểm tra mất hàng.':' → thừa sau khi tính đơn chưa xuất.'),
   h('div',{className:'tw'},h('table',null,h('thead',null,h('tr',null,['Giờ (trừ kho / giao)','Mã đơn','Địa điểm','SL đặt','SL giao','Trạng thái xuất','Trừ kho'].map(t=>h('th',{key:t},t)))),
    h('tbody',null,orders.map((m,i)=>h('tr',{key:m.ref+'-'+i},h('td',null,m.at.replace('T',' ')),h('td',null,m.ref),h('td',null,m.note||'—'),h('td',null,number(m.qty)),h('td',null,m.deliveredQty===null||m.deliveredQty===undefined?'—':number(m.deliveredQty)),
     h('td',null,h('span',{className:'badge',style:{background:(shipColors[m.shipState]||shipColors.missing)[0],color:(shipColors[m.shipState]||shipColors.missing)[1]}},m.shipLabel||'—')),h('td',null,m.kind==='waiting'?'Chưa trừ':'Đã trừ')))))),
   !orders.length&&h('p',null,'Không có đơn xuất trong kỳ.'));
 };
 const monthProducts=(()=>{const map=new Map();(monthData?.days||[]).forEach(d=>d.rows.forEach(r=>{if(!map.has(r.productId))map.set(r.productId,{id:r.productId,name:r.name,unit:r.unit,code:r.code,group:r.group});}));return [...map.values()];})();
 const productOptions=view!=='day'?monthProducts:(report?.rows||[]);
 const mKey=(d,p)=>d+'|'+p;
 const mDraft=(d,r)=>monthCounts[mKey(d,r.productId)]||{actual:'',reason:''};
 const mSet=(d,r,field,value)=>setMonthCounts(prev=>{const k=mKey(d,r.productId);return {...prev,[k]:{actual:'',reason:'',...prev[k],[field]:value}};});
 const mNumber=v=>{const t=String(v??'').trim().replace(',','.');return /^\d+(?:\.\d+)?$/.test(t)?Number(t):null;};
 const mDiff=(d,r)=>{const n=mNumber(mDraft(d,r).actual);return n===null?null:Math.round((n-r.expected)*1e6)/1e6;};
 const closeMonthDay=async day=>{
  if(closingDay)return;setError('');
  const missing=day.rows.filter(r=>mNumber(mDraft(day.date,r).actual)===null);
  if(missing.length){setError('Chốt '+dmy(day.date)+': nhập số kiểm kê cho '+missing.map(r=>r.name).join(', ')+'.');return;}
  setClosingDay(day.date);
  try{
   const fresh=await scfGoodsInventoryRequest('load',{date:day.date});
   if(fresh.report.closed)throw Error('Ngày '+dmy(day.date)+' vừa được chốt ở máy khác. Bấm Tải lại.');
   const counts={};
   for(const r of fresh.report.rows){
    const draft=mDraft(day.date,r),actual=mNumber(draft.actual),reason=String(draft.reason||'').trim();
    if(actual===null)throw Error('Chốt '+dmy(day.date)+': nhập số kiểm kê cho '+r.name+'.');
    if(Math.abs(actual-r.expected)>1e-6&&!reason)throw Error('Chốt '+dmy(day.date)+': ghi lý do lệch cho '+r.name+' (Tồn tính toán '+number(r.expected)+', kiểm kê '+number(actual)+').');
    counts[r.productId]={actual:String(actual),reason};
   }
   await scfGoodsInventoryRequest('close',{date:day.date,version:fresh.version,requestId:crypto.randomUUID(),counts,basis:fresh.report.basis});
   setMonthCounts(prev=>Object.fromEntries(Object.entries(prev).filter(([k])=>!k.startsWith(day.date+'|'))));
   window.showToast?.('Đã chốt kiểm kê ngày '+dmy(day.date)+'.','success');
   setReload(n=>n+1);
  }catch(e){setError(e.message);}finally{setClosingDay('');}
 };
 const reopenMonthDay=async()=>{
  const day=reopenDay;if(!day||reopening)return;
  const reason=reopenReason.trim();if(!reason){setError('Nhập lý do mở chốt ngày '+dmy(day.date)+'.');return;}
  setReopening(true);setError('');
  try{
   const fresh=await scfGoodsInventoryRequest('load',{date:day.date});
   if(!fresh.report.closed)throw Error('Ngày '+dmy(day.date)+' đã được mở chốt ở máy khác. Bấm Tải lại.');
   await scfGoodsInventoryRequest('reopen',{date:day.date,version:fresh.version,requestId:crypto.randomUUID(),reason});
   // Điền sẵn số kiểm kê + lý do cũ vào ô nhập của ngày đó để sửa ngay tại chỗ.
   const prefill=Object.fromEntries((fresh.report.closed.rows||day.rows||[]).map(r=>[mKey(day.date,r.productId),{actual:r.actual===null||r.actual===undefined?'':String(r.actual),reason:r.reason||''}]));
   setMonthCounts(prev=>({...prev,...prefill}));
   setReopenDay(null);setReopenReason('');
   window.showToast?.('Đã mở chốt ngày '+dmy(day.date)+'. Sửa số rồi bấm Chốt trên dòng.','success');
   setReload(n=>n+1);
  }catch(e){setError(e.message);}finally{setReopening(false);}
 };
 const monthView=()=>{
  if(!monthData)return null;
  const products=monthProducts.filter(p=>(!selectedProduct||p.id===selectedProduct)&&(!query||[p.name,p.code,p.group].join(' ').toLowerCase().includes(query.toLowerCase())));
  const days=[...monthData.days].reverse();
  if(!days.length)return h('p',{className:'goods-inventory-help'},view==='recent'?'Chưa có ngày nào để xem.':'Tháng này chưa có ngày nào để xem.');
  const editableMonth=monthData?.canWrite!==false;
  if(!products.length)return h('p',{className:'goods-inventory-help'},'Chưa có hàng hóa theo dõi trong tháng này.');
  return h(React.Fragment,null,
   reopenDay&&h(Modal,{title:'Mở chốt ngày '+dmy(reopenDay.date),onClose:()=>{if(!reopening)setReopenDay(null);}},
    h('div',{className:'goods-reopen-modal'},
     h('p',null,'Mở chốt để sửa số kiểm kê thực tế ngày '+dmy(reopenDay.date)+'. Số cũ được điền sẵn ngay trên dòng; sửa xong bấm "Chốt" trên dòng đó.'),
     h('textarea',{'aria-label':'Lý do mở chốt','placeholder':'Lý do mở chốt (vd. đếm sai 1 thùng)',value:reopenReason,disabled:reopening,onChange:e=>setReopenReason(e.target.value)}),
     h(Row,null,h('button',{type:'button',disabled:reopening,onClick:()=>setReopenDay(null)},'Hủy'),h('button',{type:'button',className:'bp',disabled:reopening||!editableMonth,onClick:reopenMonthDay},reopening?'Đang mở chốt…':'Mở chốt')))),
   h('p',{className:'goods-inventory-help'},'Kỳ đã chốt = số kiểm đếm thực tế, tồn đầu kỳ sau lấy theo số này. Đơn / phát sinh đổi sau khi chốt chỉ tính lại Lệch của kỳ đó, không cần mở lại. Ngày chưa chốt: nhập số đếm (và lý do nếu lệch) rồi bấm "Chốt" ngay trên dòng; đã chốt thì khóa nhập. Đếm sai thì bấm "Mở chốt" ở cột Chốt, nhập lý do — dòng đó mở khóa ngay tại đây với số cũ điền sẵn, sửa rồi bấm "Chốt"; kỳ sau giữ số kiểm kê, chỉ tính lại tồn đầu và Lệch.'),
   h('p',{className:'goods-inventory-help'},'Mỗi dòng là một kỳ kiểm kê 9h (ngày mới nhất ở trên). Từ kỳ sau 9h 20/11/2026: trừ theo SL giao khi chuyến đã xuất phát hoặc đơn đã qua giờ giao (không cần lái xe xác nhận); đơn chưa tới giờ giao và chuyến chưa xuất phát thì chưa trừ. Bấm » ở cột Xuất theo đơn để xem từng đơn.'),
   products.map(p=>{
    const rows=days.map(d=>({day:d,row:d.rows.find(r=>r.productId===p.id)})).filter(x=>x.row&&(!onlyDiff||(x.row.difference!==null&&Math.abs(x.row.difference)>1e-6)));
    return h('section',{key:p.id,className:'card goods-month-product'},h('h3',null,p.name+' · '+p.unit),
     h('div',{className:'tw'},h('table',null,
      h('thead',null,h('tr',null,['Ngày','Tồn đầu','Nhập về','Xuất theo đơn','Xuất ngoài','Tồn tính toán','Kiểm kê 9h','Lệch','Lý do lệch','Chốt'].map(t=>h('th',{key:t},t)))),
      h('tbody',null,rows.flatMap(({day,row})=>[
       h('tr',{key:day.date},h('td',null,h('button',{type:'button',className:'goods-inventory-link',title:'Mở ngày '+day.date,onClick:()=>{setDate(day.date);setView('day');}},day.date.split('-').reverse().join('/'))),
        ...['opening','incoming'].map(key=>h('td',{key},number(row[key]))),h('td',null,orderedCell(row,day.date)),...['extra','expected'].map(key=>h('td',{key},number(row[key]))),
        ...(day.closed||!editableMonth?[h('td',{key:'a'},row.actual===null?'—':h('span',{className:day.closed?'goods-locked-count':''},number(row.actual))),h('td',{key:'d'},row.difference===null?'—':h('b',{style:{color:row.difference<0?'#b45309':row.difference>0?'#166534':'var(--tx2)'}},number(row.difference))),h('td',{key:'r'},row.reason||'—')]
         :[h('td',{key:'a'},h('input',{className:'goods-month-count','aria-label':'Kiểm kê '+p.name+' '+day.date,type:'text',inputMode:'decimal',placeholder:'Số đếm',value:mDraft(day.date,row).actual,disabled:closingDay===day.date,onChange:e=>mSet(day.date,row,'actual',e.target.value)})),
           h('td',{key:'d'},(()=>{const v=mDiff(day.date,row);return v===null?'—':h('b',{style:{color:v<0?'#b45309':v>0?'#166534':'var(--tx2)'}},number(v));})()),
           h('td',{key:'r'},h('input',{className:'goods-month-reason','aria-label':'Lý do lệch '+p.name+' '+day.date,type:'text',placeholder:'Lý do thừa / thiếu',value:mDraft(day.date,row).reason,disabled:closingDay===day.date,onChange:e=>mSet(day.date,row,'reason',e.target.value)}))]),h('td',null,day.closed&&day.changedSinceClose?h('div',null,h('small',{className:'goods-recalc-note'},'Lệch tính lại (đơn đổi sau chốt)')):null,day.closed?(editableMonth?h('span',{className:'goods-closed-cell'},'Đã chốt ',h('button',{type:'button',className:'goods-reopen-btn',title:'Mở lại kiểm kê ngày '+day.date,onClick:()=>{setReopenDay(day);setReopenReason('');setError('');}},h('i',{className:'ti ti-lock-open'}),' Mở chốt')):'Đã chốt'):(editableMonth?(localNow()>=day.date+'T09:00'?h('button',{type:'button',className:'goods-close-btn',title:'Chốt kiểm kê ngày '+day.date,disabled:!!closingDay,onClick:()=>closeMonthDay(day)},h('i',{className:'ti ti-lock'}),closingDay===day.date?' Đang chốt…':' Chốt'):h('small',null,'Chốt sau 9h')):'Chưa chốt'))),
       expanded[row.productId+'|'+day.date]&&h('tr',{key:day.date+'-orders'},h('td',{colSpan:10},orderPanel(row,day,row.difference)))
      ])))));
   }));
 };
 if(tracking)return h(GoodsInventoryTracking,{currentUser,onBack:()=>{setTracking(false);setReload(n=>n+1);}});
 return h('div',{className:'goods-inventory'},
  h('div',{className:'ptitle'},'Nhập – xuất – tồn hàng hóa · Kiểm kê 9h'),
  h('div',{className:'goods-inventory-toolbar'},h(F,{label:'Xem'},h('select',{'aria-label':'Xem theo ngày hoặc cả tháng',value:view,disabled:busy,onChange:e=>setView(e.target.value)},h('option',{value:'recent'},'10 ngày gần nhất'),h('option',{value:'day'},'Theo ngày'),h('option',{value:'month'},'Cả tháng'))),
   view==='recent'?null:view==='day'?field('Ngày kiểm kê',date,v=>setDate(v),{type:'date',disabled:busy,max:today()}):field('Tháng kiểm kê',month,v=>{if(v)setMonth(v);},{type:'month',disabled:busy,max:today().slice(0,7)}),
   h('button',{disabled:busy,onClick:()=>setReload(n=>n+1)},'Tải lại'),
   h('button',{type:'button','aria-pressed':showQuality,onClick:toggleQuality},showQuality?'Ẩn chất lượng':'Hiện chất lượng'),
   !onTracking&&h('button',{onClick:()=>setTracking(true)},'DS HH theo dõi Nhập – Xuất – Tồn'),
   h(F,{label:'Hàng hóa theo dõi'},h('select',{'aria-label':'Lọc hàng hóa theo dõi',value:selectedProduct,onChange:e=>{setSelectedProduct(e.target.value);setQuery('');setOnlyDiff(false);}},h('option',{value:''},'Tất cả hàng hóa đang theo dõi'),productOptions.map(p=>h('option',{key:p.id,value:p.id},p.name+' ('+p.unit+')')))),
   h('input',{'aria-label':'Tìm hàng hóa',placeholder:'Tìm mã, tên, nhóm hàng…',value:query,onChange:e=>setQuery(e.target.value)}),
   h('label',null,h('input',{type:'checkbox',checked:onlyDiff,onChange:e=>setOnlyDiff(e.target.checked)}),' Chỉ hiện hàng lệch'),
   view==='day'&&loaded&&h(ExportBtn,{onClick:()=>xlsxExport(rows.map(r=>({...r,actual:actual(r),quality:counts[r.productId]?.quality||'',difference:difference(r)})),[['name','Hàng hóa'],['unit','Đơn vị'],['opening','Tồn đầu 9h hôm trước'],['incoming','Nhập'],['ordered','Xuất theo đơn'],['extra','Xuất ngoài'],['expected','Tồn tính toán'],['actual','Kiểm kê 9h'],['quality','Chất lượng'],['difference','Lệch'],['reason','Lý do']],'Nhap_xuat_ton_'+date)})
  ),tabsSummary,
  error&&h('p',{role:'alert',className:'goods-inventory-error'},error),busy&&h('p',{role:'status'},'Đang xác nhận dữ liệu kho…'),
  view!=='day'?monthView():report&&h(React.Fragment,null,
   !report.rows.length&&h('p',{className:'goods-inventory-help'},'Chưa có hàng hóa theo dõi trong kỳ này. Vào DS HH theo dõi Nhập – Xuất – Tồn để chọn hàng hóa cần quản lý.'),
   !report.initialized&&h('p',{className:'goods-inventory-error'},'Chưa khởi tạo tồn đầu. Chọn ngày kiểm kê đầu tiên, nhập số tồn tại 9h hôm trước. Số tồn hàng hóa cũ chưa tự chuyển sang bảng này.'),
   !closed&&loaded.reopened&&h('p',{role:'status',className:'goods-inventory-help goods-inventory-reopened'},'Đang mở lại kiểm kê (lý do: '+(loaded.reopened.reason||'—')+' · '+(loaded.reopened.actor||'')+'). Số kiểm kê cũ đã điền sẵn; Tồn tính toán và Lệch tính lại theo dữ liệu mới. Sửa xong bấm "Chốt kiểm kê 9h" — app ghi lịch sử chốt lại và cập nhật tồn đầu các ngày sau.'),
   closed&&loaded.staleDetail&&h('div',{role:'status',className:'goods-inventory-help goods-stale'},
    h('b',null,'Sau khi chốt, đơn / phiếu của kỳ này đã thay đổi. Số kiểm kê thực tế giữ nguyên; Tồn tính toán và Lệch đã tính lại theo dữ liệu mới. Tồn đầu kỳ sau vẫn lấy theo số kiểm kê thực tế.'),
    loaded.staleDetail.changes?.length?h('ul',null,loaded.staleDetail.changes.slice(0,20).map((c,i)=>h('li',{key:i},
     ({order:'Đơn ',in:'Nhập ',extra:'Xuất ngoài '}[c.kind]||'')+c.ref+(c.note?' ('+c.note+')':'')+' · '+c.name+': '+(c.before?number(c.before.qty):'không có')+' → '+(c.after?number(c.after.qty):'không còn')+(c.unit?' '+c.unit:'')+(c.before&&c.after&&c.before.at!==c.after.at?' · giờ '+c.before.at.replace('T',' ')+' → '+c.after.at.replace('T',' '):'')))):null,
    loaded.staleDetail.changes?.length>20&&h('small',null,'… và '+(loaded.staleDetail.changes.length-20)+' thay đổi khác.')),
   report.warnings.map((w,i)=>h('p',{key:i,role:'alert',className:'goods-inventory-error'},w)),
   h('div',{className:'goods-inventory-toolbar'},
    h('button',{disabled:!editable||!report.initialized,onClick:()=>start('extra')},'+ Xuất ngoài'),
    h('button',{disabled:!editable||!report.initialized,onClick:()=>start('receive')},'+ Nhận hàng mua'),
    !report.initialized&&h('button',{className:'bp',disabled:!editable||!report.rows.length,onClick:()=>start('opening')},'Khởi tạo tồn đầu'),
    !closed&&report.initialized&&h('button',{className:'bp',disabled:!editable,onClick:()=>{const why=closeBlockedReason();if(why){setError(why);return;}setForm({});setModal('close');}},'Chốt kiểm kê 9h'),
    closed&&h('b',null,'Đã chốt · '+report.closed.actor+' · '+new Date(report.closed.at).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})),
    closed&&h('button',{className:'goods-reopen-btn',disabled:!editable,title:'Mở chốt để sửa số kiểm kê thực tế',onClick:()=>start('reopen')},h('i',{className:'ti ti-lock-open'}),' Mở chốt (sửa số thực tế)')
   ),
   h('p',{className:'goods-inventory-help'},'Đang xem '+rows.length+' mặt hàng · Thiếu: '+rows.filter(r=>difference(r)<-1e-6).length+' mặt hàng · Thừa: '+rows.filter(r=>difference(r)>1e-6).length+' mặt hàng. Bấm mặt hàng để đối chiếu chi tiết. Không cộng tổng các đơn vị khác nhau.'),
   h('div',{className:'tw goods-inventory-desktop'},h('table',null,
    h('thead',null,h('tr',null,['Hàng hóa','ĐVT','Tồn đầu','Nhập về','Xuất theo đơn','Xuất ngoài','Tồn tính toán','Kiểm kê 9h',...(showQuality?['Chất lượng']:[]),'Lệch','Lý do lệch'].map(t=>h('th',{key:t},t)))),
    h('tbody',null,rows.flatMap(r=>[h('tr',{key:r.id},h('td',null,h('button',{className:'goods-inventory-link',onClick:()=>tableDetails(r)},r.name)),h('td',null,r.unit),...['opening','incoming','ordered','extra','expected'].map(key=>h('td',{key},key==='ordered'?orderedCell(r,date):number(r[key]))),h('td',null,countInput(r)),showQuality&&h('td',null,qualityInput(r)),h('td',null,diffLabel(r)),h('td',null,reasonInput(r))),expanded[r.productId+'|'+date]&&h('tr',{key:r.id+'-orders'},h('td',{colSpan:showQuality?11:10},orderPanel(r,report,difference(r))))])))),
   h('div',{className:'goods-inventory-mobile'},rows.map(r=>h('article',{key:r.id,className:'card'},h('button',{className:'goods-inventory-link',onClick:()=>tableDetails(r)},r.name+' · '+r.unit),h('div',{className:'goods-inventory-metrics'},...['Tồn đầu','Nhập về','Xuất theo đơn','Xuất ngoài','Tồn tính toán'].map((label,i)=>h('div',{key:label},h('small',null,label),h('b',null,number(r[['opening','incoming','ordered','extra','expected'][i]]))))),h(F,{label:'Kiểm kê 9h'},countInput(r)),showQuality&&h(F,{label:'Chất lượng'},qualityInput(r)),h('p',null,'Lệch: ',diffLabel(r)),reasonInput(r)))),
   h('details',null,h('summary',null,'Nhật ký nhận hàng / xuất ngoài (gồm phát sinh sau 9h hôm nay · '+eventRows.length+')'),h('div',{className:'tw'},h('table',null,h('thead',null,h('tr',null,['Thời gian','Loại / Hàng hóa','Số lượng','Lý do / Nội dung xuất','Người ghi',''].map(t=>h('th',{key:t},t)))),h('tbody',null,eventRows.map(e=>h('tr',{key:e.id},h('td',null,e.at.replace('T',' '),e.at>report.end&&h('small',{style:{display:'block',color:'var(--pri)'}},'Tính vào kỳ 9h tiếp theo')),h('td',null,e.kind==='in'?'Nhận '+e.purchaseId:report.rows.find(r=>r.id===e.productId)?.name||e.productId),h('td',null,e.kind==='in'?e.lines.map(l=>l.qty+' '+l.unit).join('; '):e.qty),h('td',null,e.reason||e.note||'—'),h('td',null,e.actor),h('td',null,e.voided?'Đã hủy':h('button',{disabled:!editable,onClick:()=>{setForm({eventId:e.id,reason:''});setModal('void');}},'Hủy phát sinh')))))))),
   h('details',null,h('summary',null,'Lịch sử mở lại / chốt lại kiểm kê ('+(loaded.history||[]).length+')'),(loaded.history||[]).slice().reverse().slice(0,60).map((r,i)=>h('div',{key:i,className:'goods-history-item'},
    h('b',null,(r.type==='reclose'?'Chốt lại':'Mở lại')+' kỳ '+String(r.date||'').split('-').reverse().join('/')),' · '+(r.actor||'')+(r.recordedAt?' · '+new Date(r.recordedAt).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}):''),
    r.type==='reclose'?h('div',null,r.reopenReason&&h('small',null,'Lý do mở lại: '+r.reopenReason),
      (r.changes||[]).length?(r.changes||[]).map(c=>h('div',{key:c.productId,className:'goods-history-change'},h('span',null,c.name+(c.unit?' ('+c.unit+')':'')+': '),c.fields.map(f=>f.label+' '+(f.key==='reason'?('"'+(f.before||'—')+'" → "'+(f.after||'—')+'"'):((f.before===null?'—':number(f.before))+' → '+(f.after===null?'—':number(f.after))))).join(' · '))):h('small',null,'Số liệu không đổi so với lần chốt trước.'))
     :h('small',null,' · Lý do: '+(r.reason||'—'))
   )))
  ),
  details&&h(Modal,{title:'Đối chiếu '+details.name,onClose:()=>setDetails(null)},h('p',null,report.start+' → '+report.end),h('p',null,'Tồn đầu '+number(details.opening)+' '+details.unit),details.details.map((m,i)=>h('p',{key:i},m.at.replace('T',' ')+' · '+({in:'Nhập',order:'Xuất đơn',extra:'Xuất ngoài'}[m.kind])+' · '+m.ref+' · '+number(m.qty)+' '+details.unit+' · '+m.note)),!details.details.length&&h('p',null,'Không có phát sinh trong kỳ.')),
  modal&&h(Modal,{title:({opening:'Khởi tạo tồn tại 9h hôm trước',extra:'Xuất ngoài',receive:'Nhận hàng mua',reopen:'Mở lại kiểm kê',void:'Hủy phát sinh',close:'Xác nhận chốt kiểm kê 9h'})[modal],lg:modal==='opening',onClose:()=>{if(!busy)setModal('');}},
   error&&h('p',{role:'alert',className:'goods-inventory-error'},error),
   modal==='opening'&&h('div',null,h('p',null,'Mốc bắt đầu: 9h ngày trước '+date+'. Nhập cả số 0. Chỉ tính phát sinh sau mốc này.'),h('p',null,'Chọn những hàng hóa cần quản lý (ví dụ quẩy); chỉ những mặt hàng này cần kiểm kê mỗi ngày.'),field('Tìm hàng hóa khởi tạo',form.search||'',v=>change('search',v)),h('div',{style:{maxHeight:'45vh',overflowY:'auto'}},report.rows.filter(r=>!form.search||r.name.toLowerCase().includes(form.search.toLowerCase())).map(r=>h('div',{key:r.id,style:{display:'flex',alignItems:'center',gap:10,marginBottom:10}},h('input',{type:'checkbox','aria-label':'Theo dõi '+r.name,checked:form.productIds?.includes(r.id)||false,style:{width:'auto'},onChange:e=>change('productIds',e.target.checked?[...(form.productIds||[]),r.id]:(form.productIds||[]).filter(id=>id!==r.id))}),field(r.name+' ('+r.unit+')',form.quantities?.[r.id]??'',v=>change('quantities',{...form.quantities,[r.id]:v}),{inputMode:'decimal',disabled:!form.productIds?.includes(r.id)}))))),
   ['extra','receive'].includes(modal)&&field('Ngày giờ phát sinh',form.at||'',v=>change('at',v),{type:'datetime-local',max:localNow()}),
   modal==='extra'&&h(React.Fragment,null,h(F,{label:'Hàng hóa'},h('select',{'aria-label':'Hàng hóa',value:form.productId,onChange:e=>change('productId',e.target.value)},report.rows.map(r=>h('option',{key:r.id,value:r.id},r.name+' ('+r.unit+')')))),field('Số lượng xuất',form.qty||'',v=>change('qty',v),{inputMode:'decimal'})),
   modal==='receive'&&h(React.Fragment,null,h(F,{label:'Đơn mua'},h('select',{'aria-label':'Đơn mua',value:form.purchaseId,onChange:e=>{change('purchaseId',e.target.value);change('quantities',{});}},h('option',{value:''},'Chọn đơn đã đặt'),loaded.purchases.filter(p=>p.lines.some(l=>l.productId&&!l.legacy&&Number(l.qty)>l.received)).map(p=>h('option',{key:p.id,value:String(p.id)},p.id+' · '+p.nccName)))),selectedPurchase?.lines.filter(l=>l.productId).map(l=>field(l.name+' · Còn nhận '+number(Number(l.qty)-l.received)+' '+l.unit,form.quantities?.[l.index]??'',v=>change('quantities',{...form.quantities,[l.index]:v}),{inputMode:'decimal'})),h('p',{className:'goods-inventory-help'},'Có thể nhận nhiều lần. Phát sinh sau 9h tính vào kỳ kiểm kê tiếp theo. Đơn đã đánh dấu Đã nhận được tự tính một lần theo ngày/giờ nhận trong Đơn mua, không nhận lại ở đây.')),
   ['extra','receive','reopen','void'].includes(modal)&&field(modal==='extra'?'Lý do / Nội dung xuất':'Lý do / Ghi chú',form.reason||'',v=>change('reason',v)),
   modal==='close'&&h('p',null,'Chốt '+report.rows.length+' mặt hàng tại 9h ngày '+date+'. Phải nhập số kiểm kê thực tế cho tất cả mặt hàng và lý do nếu thừa/thiếu. Sau chốt, số thực tế chuyển sang kỳ tiếp theo.'),
   h(Row,null,h('button',{disabled:busy,onClick:()=>setModal('')},'Đóng'),h('button',{className:'bp',disabled:!editable,onClick:()=>mutate(modal,modal==='close'?{counts,basis:report.basis}:form)},modal==='close'?'Xác nhận chốt':'Lưu'))
  )
 );
}
