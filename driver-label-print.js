/* Driver labels: whole orders or one finished product, never modifies order quantities. */
function scfDriverLabelWeight(line,products=[]){
  const product=products.find(p=>String(p.id)===String(line.productId)),qty=tripOrderedQty(line),unit=String(line.unit||product?.unit||'').trim().toLowerCase();
  const pac=/pac|gói|goi|pack/.test(unit)||/kg\s*\/\s*pac/i.test(line.productName||product?.name||'');
  const name=line.productName||product?.name||'',packMatch=String(name).match(/(\d+(?:[.,]\d+)?)\s*kg\s*\/\s*pac/i);
  const perUnit=numFmt(product?.weightPerUnit||line.weightPerUnit||packMatch?.[1]);
  return {product,qty,unit,pac,perUnit,kg:/^(kg|kgs|kilogram|kilograms)$/.test(unit)?qty:qty*perUnit};
}
function scfDriverOrderLabels(trip,orders,products=[],prodShifts=window.__SCF_PROD_SHIFTS||[],prodShiftRules=window.__SCF_PROD_SHIFT_RULES||[]){
 const labels=scfDriverWorkflowMembers(trip,orders).flatMap(order=>scfOrderLabelItems(order,products,prodShifts,prodShiftRules).map(it=>({...it,qty:it.kg,unit:'kg'})));
 if(labels.length>1000)throw Error('Tối đa 1.000 tem mỗi lần. Hãy chọn ít đơn hơn.');return labels;
}
// Ngày SX trên tem khác đơn: 'yyyy-mm-dd' từ ô chọn ngày; để trống thì dùng ngày tự tính theo kế hoạch sản xuất.
function scfDriverManualLabelDate(value){
  if(!value)return '';
  const m=String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/),d=m&&new Date(Date.UTC(+m[1],+m[2]-1,+m[3]));
  if(!m||d.getUTCFullYear()!==+m[1]||d.getUTCMonth()!==+m[2]-1||d.getUTCDate()!==+m[3])throw Error('Ngày SX trên tem không hợp lệ.');
  return m[3]+'/'+m[2]+'/'+m[1];
}
function scfDriverManualLabels(trip,product,raw,deliveryTime='',labelDate=''){
  if(deliveryTime&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(deliveryTime))throw Error('Giờ giao không hợp lệ.');
  const labelDateVN=scfDriverManualLabelDate(labelDate);
  if(!product||product.active===false||isGoodsProduct(product,[])||!resolveProductLabelPackRule(product,product.name).enabled)throw Error('Chọn một mã thành phẩm được in tem.');
  const text=String(raw??'').trim().replace(',','.');
  if(!/^\d+(?:\.\d+)?$/.test(text)||!Number.isFinite(Number(text))||Number(text)<=0)throw Error('Nhập số lượng kg lớn hơn 0.');
  const rule=resolveProductLabelPackRule(product,product.name),weights=scfLabelPackWeights(Number(text),rule.pack,rule.mergeSmallRemainder);
  if(weights.length>1000)throw Error('Tối đa 1.000 tem mỗi lần. Hãy giảm số lượng.');
  const order={deliveryDate:trip.deliveryDate,deliveryTime,tripId:trip.id,shiftId:trip.shiftId};const line={productId:product.id,productName:product.name,productCode:product.code,unit:'kg',qtyProd:Number(text)};const autoPlan=prodShiftPlan({...order,lines:[line]},window.__SCF_PROD_SHIFTS||[],window.__SCF_PROD_SHIFT_RULES||[]),plan=labelDateVN?{...autoPlan,labelDate:labelDateVN}:autoPlan;return weights.map(qty=>({order,line,plan,qty,unit:'kg',manual:true}));
}
function scfDriverLabelSvg(trip,label){
 const order=label.order||{deliveryDate:trip.deliveryDate},it={...label,kg:label.qty,plan:label.plan||prodShiftPlan({...order,lines:[label.line]},window.__SCF_PROD_SHIFTS||[],window.__SCF_PROD_SHIFT_RULES||[])};
 if(label.manual&&order.deliveryTime)it.plan={...it.plan,labelTime:order.deliveryTime};
 return label.isPac?scfBuildPacOrderLabelSvg(it,order,window.__SCF_CUSTOMERS||[]):scfBuildClassicOrderLabelSvg(it,order);
}
function scfDriverAutoLabelDateIso(trip,product){
  try{const raw=product?scfDriverManualLabels(trip,product,'1')[0]?.plan?.labelDate:'';const m=String(raw||trip?.deliveryDate||'').match(/^(\d{2})\/(\d{2})\/(\d{4})$/);return m?m[3]+'-'+m[2]+'-'+m[1]:'';}catch{const m=String(trip?.deliveryDate||'').match(/^(\d{2})\/(\d{2})\/(\d{4})$/);return m?m[3]+'-'+m[2]+'-'+m[1]:'';}
}
// V908: In khác đơn — ghi đủ sản phẩm, số tem, số kg, ngày tem, giờ tem vào lịch sử in để Admin xem.
function scfDriverManualLabelSummary(details){
  const list=Array.isArray(details)?details:[],first=list[0]||{};
  const kg=list.reduce((sum,d)=>sum+(Number(d.weightKg)||0),0);
  return{productName:String(first.productName||''),labelCount:list.length,totalKg:Math.round(kg*1000)/1000,labelDate:String(first.productionDate||''),labelTime:String(first.productionTime||''),shelfLifeHours:Number(first.shelfLifeHours)===36?36:24};
}
function DriverLabelPreview({trip,label}){
  const [url,setUrl]=useState('');
  const svg=label?scfDriverLabelSvg(trip,label):'';
  useEffect(()=>{if(!svg){setUrl('');return;}const value=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));setUrl(value);return()=>URL.revokeObjectURL(value);},[svg]);
  return url?h('img',{className:'dm-label-preview',src:url,alt:'Tem giao hàng xem thử'}):null;
}
// V982: viewer = Admin/kế toán in tem cho chuyến của lái xe (trang Xem giao diện lái xe), in bằng quyền của chính họ.
// In tem từ màn lái xe: chỉ qua Wi-Fi trực tiếp XP420.
function DriverLabelPrintModal({trip,orders,products,prodCats=[],user,onClose,getLatest,previewMode=false,viewer=null}){
  const [mode,setMode]=useState('manual'),[selectedIds,setSelectedIds]=useState([]),[deliveryTime,setDeliveryTime]=useState(''),[labelDate,setLabelDate]=useState(''),[shelfLifeHours,setShelfLifeHours]=useState(()=>scfPrintAgentSettings({trip:true}).androidShelfLifeHours===36?36:24),[productId,setProductId]=useState(''),[qty,setQty]=useState('10'),[preview,setPreview]=useState(false),[confirm,setConfirm]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
  // V982: in tem từ màn lái xe (cả lái xe và Admin/kế toán đang xem) chỉ dùng Wi-Fi trực tiếp XP420.
  const driverX420Only=!previewMode;
  const [mobilePrintRoute,setMobilePrintRoute]=useState(()=>driverX420Only?'android':scfDefaultLabelRoute());
  const x420Ready=(()=>{const settings=scfPrintAgentSettings({trip:true});return scfSupportsX420App()&&settings.sharedManaged&&settings.androidEnabled===true;})();
  const saved=scfPrintAgentSettings({trip:true}),agent=saved.agentId||'SCF-PC-01',printer=saved.printerRole||'x350';
  const ctx=useRef(null),working=useRef(false);ctx.current={trip,orders,products,user,getLatest};
  const eligible=products.filter(p=>p.active!==false&&!isGoodsProduct(p,prodCats)&&resolveProductLabelPackRule(p,p.name).enabled);
  const effectiveId=productId,product=eligible.find(p=>String(p.id)===effectiveId);
  const members=scfDriverWorkflowMembers(trip,orders),chosen=members.filter(o=>selectedIds.includes(String(o.id)));
  let labels=[],issue='';try{labels=(mode==='orders'?scfDriverOrderLabels(trip,chosen,products):scfDriverManualLabels(trip,product,qty,deliveryTime,labelDate)).map(label=>({...label,shelfLifeHours}));}catch(e){issue=e.message;}
  const fmt=n=>Number(n||0).toLocaleString('vi-VN',{maximumFractionDigits:3}),kg=labels.filter(l=>l.unit==='kg').reduce((s,l)=>s+l.qty,0);
  const change=fn=>{fn();setConfirm(null);setError('');};
  const check=()=>{
    const current=ctx.current,live=current.getLatest(),access=window.__SCF_ACCESS_CONTEXT;
    if(viewer){if(String(live.viewer?.id)!==String(viewer.id)||access?.employeeId&&String(access.employeeId)!==String(viewer.id)||access?.readOnly||String(live.user?.id)!==String(user.id)||!live.trip||!scfTripBelongsToDriver(live.trip,live.user)||!scfTripImageDispatched(live.trip)||typeof scfCanAccountingPrintLabels!=='function'||!scfCanAccountingPrintLabels(live.viewer))throw Error('Chuyến hoặc quyền in đã thay đổi. Hãy mở lại chuyến.');return live;}
    if(String(live.user?.id)!==String(user.id)||!previewMode&&access?.employeeId&&String(access.employeeId)!==String(user.id)||access?.readOnly||!live.trip||!scfTripBelongsToDriver(live.trip,live.user)||!scfTripImageDispatched(live.trip)||!canMobileFeature(live.user,'tripPrint')||!canAccess(live.user.role,'trips',live.user.permissions,employeeDepartments(live.user)))throw Error('Chuyến hoặc quyền in đã thay đổi. Hãy mở lại chuyến.');
    return live;
  };
  const prepare=()=>{try{check();if(driverX420Only&&!x420Ready)throw Error('Tem ở màn lái xe chỉ in qua Wi-Fi trực tiếp XP420. Hãy mở trên điện thoại có app XP420, hoặc nhờ Admin bật XP420.');if(issue)throw Error(issue);if(!labels.length)throw Error('Chọn ít nhất một đơn có tem để in.');if(!(saved.sharedManaged?saved.agentId:agent).trim())throw Error('Nhập mã SCF trong Chọn máy in.');setConfirm({mobilePrintRoute,mode,ids:chosen.map(o=>String(o.id)),productId:effectiveId,qty,deliveryTime,labelDate,shelfLifeHours,labelDetails:labels.map(label=>scfLabelDetails(label,shelfLifeHours)),svgs:labels.map(label=>scfDriverLabelSvg(trip,label)),pac:labels.map(label=>!!label.isPac),sentGroups:[],agent:(saved.sharedManaged?saved.agentId:agent).trim().toUpperCase(),printer:saved.sharedManaged?saved.printerRole:printer});}catch(e){setError(e.message);}};
  const send=async()=>{
    if(working.current||!confirm)return;working.current=true;setBusy(true);setError('');
    try{
      const request=confirm;
      const validate=()=>{const currentPrinter=scfPrintAgentSettings({trip:true});if(currentPrinter.sharedManaged&&(currentPrinter.agentId!==request.agent||currentPrinter.printerRole!==request.printer))throw Error('Máy in chung đã thay đổi. Hãy mở lại phần in tem.');const live=check(),members=scfDriverWorkflowMembers(live.trip,live.orders);let actual;
        if(request.mode==='orders'){if(request.ids.some(id=>!members.some(o=>String(o.id)===id)))throw Error('Đơn đã chuyển khỏi chuyến. Hãy chọn lại.');actual=scfDriverOrderLabels(live.trip,members.filter(o=>request.ids.includes(String(o.id))),live.products||products);}
        else actual=scfDriverManualLabels(live.trip,(live.products||products).find(p=>String(p.id)===request.productId),request.qty,request.deliveryTime,request.labelDate);
        const svgs=actual.map(label=>scfDriverLabelSvg(live.trip,{...label,shelfLifeHours:request.shelfLifeHours}));if(JSON.stringify(svgs)!==JSON.stringify(request.svgs))throw Error('Thông tin đơn, số lượng hoặc quy cách vừa thay đổi. Hãy xem lại trước khi in.');
      };
      validate();if(!previewMode&&!request.mobilePrintRoute)request.mobilePrintRoute=await scfChooseMobileLabelRoute(scfPrintAgentSettings({trip:true}));
      validate();for(const pac of [false,true]){const svgs=request.svgs.filter((svg,index)=>request.pac[index]===pac);if(!svgs.length||request.sentGroups.includes(pac))continue;const queued=await scfQueueLabelPrint({agentId:request.agent,printerRole:request.printer,mobilePrintRoute:request.mobilePrintRoute,deferNativeOpen:true,title:'Tem giao hàng '+(trip.shiftName||trip.id),paperWidthMm:pac?100:58,paperHeightMm:pac?100:40,svgs,labelDetails:request.labelDetails.filter((detail,index)=>request.pac[index]===pac),rotate180:!pac,beforeEnqueue:validate,simulate:previewMode,tripContext:{tripId:trip.id,orderIds:request.mode==='orders'?request.ids:[],mode:request.mode,...(viewer&&!['admin','administrator'].includes(String(viewer.role||'').toLowerCase())?{accountingLabels:true}:{}),manualDeliveryTime:request.mode==='manual'?request.deliveryTime:'',...(request.mode==='manual'?{manualLabel:scfDriverManualLabelSummary(request.labelDetails.filter((detail,index)=>request.pac[index]===pac))}:{})}});if(queued?.transport==='android'){request.native=true;request.nativeAccess=request.nativeAccess||[];request.nativeAccess.push(queued.androidAccess);}request.sentGroups.push(pac);}
      if(!previewMode&&request.nativeAccess?.length)scfOpenX420PrintJob(request.nativeAccess[0]);
      if(!previewMode)scfSavePrintAgentSettings({agentId:request.agent,printerRole:request.printer});window.showToast(previewMode?'Trải nghiệm: đã mô phỏng gửi '+request.svgs.length+' tem; không gửi máy in thật.':request.native?'Đã tạo lệnh tem. Mở app XPRINTER 420 để xác nhận in.':'Đã gửi '+request.svgs.length+' tem đến Agent máy in.','success');onClose();
    }catch(e){setError((confirm.sentGroups.length?'Đã gửi một phần tem. Bấm xác nhận để gửi phần còn lại. ':'')+(e.message||'Chưa gửi được tem.'));if(!confirm.sentGroups.length)setConfirm(null);}finally{working.current=false;setBusy(false);}
  };
  return h(Modal,{title:'In tem giao hàng',className:'driver-label-modal',onClose:()=>{if(!working.current)onClose();}},
    h('div',{className:'dm-label-trip'},h('div',null,h('b',null,(trip.shiftName||trip.id)+' · '+trip.deliveryDate),h('small',null,members.length+' đơn trong chuyến')),!driverX420Only&&h('small',null,saved.sharedManaged?'Máy in chung':'Máy in tem')),
    !driverX420Only&&h('p',{className:'dm-hint'},(saved.sharedManaged?'Máy in chung: ':'Máy in đang dùng: ')+agent+' · '+(printer==='x420'?'X420B':'X350B')),
    driverX420Only?h('div',{className:'dm-label-route'+(x420Ready?'':' blocked'),role:'status'},h('b',null,'Cách in: Wi-Fi trực tiếp XP420'),!x420Ready&&h('small',null,'Chưa in được: cần mở trên điện thoại Android/iPhone có app XP420 và Admin bật XP420 trong Cài đặt chuyến giao hàng.'))
      :h(ScfLabelRouteChoices,{value:mobilePrintRoute,onChange:value=>change(()=>setMobilePrintRoute(value)),disabled:busy}),
    h('div',{className:'dm-label-tabs',role:'tablist','aria-label':'Cách in tem'},[['orders','In theo đơn'],['manual','In khác đơn']].map(([id,name])=>h('button',{key:id,type:'button',role:'tab','aria-selected':mode===id,disabled:busy,onClick:()=>change(()=>setMode(id))},name))),
    mode==='orders'?h('section',null,h('label',{className:'dm-label-check'},h('input',{type:'checkbox','aria-label':'Chọn tất cả đơn in tem',disabled:busy,checked:members.length>0&&chosen.length===members.length,onChange:e=>change(()=>setSelectedIds(e.target.checked?members.map(o=>String(o.id)):[]))}),'Chọn tất cả đơn · '+chosen.length+'/'+members.length),members.map(o=>h('label',{key:o.id,className:'dm-label-order'+(selectedIds.includes(String(o.id))?' selected':'')},h('span',{className:'dm-label-check'},h('input',{type:'checkbox','aria-label':'In cả đơn '+(o.pointName||o.id),checked:selectedIds.includes(String(o.id)),disabled:busy,onChange:e=>change(()=>setSelectedIds(previous=>e.target.checked?[...previous,String(o.id)]:previous.filter(id=>id!==String(o.id))))}),h('b',null,o.pointName||o.id),h('small',null,o.deliveryTime||'')),h('span',{className:'dm-label-lines'},(o.lines||[]).map((l,i)=>h('span',{key:l.id||i},(l.productName||'Sản phẩm')+' · '+fmt(tripOrderedQty(l))+' '+(l.unit||''))))))):h('section',{className:'dm-label-manual'},h('label',{className:'dm-field'},'Mã thành phẩm',h('select',{'aria-label':'Mã thành phẩm',value:effectiveId,disabled:busy,onChange:e=>change(()=>setProductId(e.target.value))},h('option',{value:''},eligible.length?'Chọn thành phẩm':'Chưa có thành phẩm in tem'),eligible.map(p=>h('option',{key:p.id,value:String(p.id)},[p.code,p.name].filter(Boolean).join(' · '))))),h('label',{className:'dm-field'},'Số lượng cần in (kg)',h('input',{'aria-label':'Số lượng cần in (kg)',type:'text',inputMode:'decimal',value:qty,disabled:busy,onChange:e=>change(()=>setQty(e.target.value))})),h('label',{className:'dm-field'},'Ngày SX trên tem',h('input',{'aria-label':'Ngày SX tem khác đơn',type:'date',value:labelDate||scfDriverAutoLabelDateIso(trip,product),disabled:busy,onChange:e=>change(()=>setLabelDate(e.target.value))})),h('label',{className:'dm-field'},'Giờ SX trên tem',h('input',{'aria-label':'Giờ SX tem khác đơn',type:'time',value:deliveryTime,disabled:busy,onChange:e=>change(()=>setDeliveryTime(e.target.value))})),h('label',{className:'dm-field'},'Hạn sử dụng trên tem',h('select',{'aria-label':'Hạn sử dụng tem khác đơn',value:shelfLifeHours,disabled:busy,onChange:e=>change(()=>setShelfLifeHours(Number(e.target.value)))},h('option',{value:24},'24H'),h('option',{value:36},'36H'))),h('p',{className:'dm-hint'},'In riêng theo số lượng nhập, không thay đổi đơn trong chuyến.')),
    h('button',{type:'button',disabled:!labels.length||busy,'aria-expanded':preview,onClick:()=>setPreview(v=>!v)},preview?'Ẩn xem thử':'Xem thử tem'),
    preview&&labels.length>0&&h('div',{className:'dm-label-preview-box'},h(DriverLabelPreview,{trip,label:labels[labels.length-1]}),h('small',null,'Tem cuối · '+fmt(labels[labels.length-1].qty)+' '+labels[labels.length-1].unit)),
    h('div',{className:'dm-label-total',role:'status'},h('b',null,(mode==='orders'?chosen.length+' đơn':'1 thành phẩm')+' · '+labels.length+' tem'),kg>0&&h('span',null,fmt(kg)+' kg')),
    issue&&h('p',{className:'dm-hint'},issue),error&&h('p',{role:'alert',className:'dm-error'},error),
    confirm?h('section',{className:'dm-label-confirm'},h('b',null,'Xác nhận gửi '+confirm.svgs.length+' tem'),h('p',null,confirm.agent+' · '+(confirm.printer==='x420'?'X420B':'X350B')),h(Row,null,h('button',{disabled:busy,onClick:()=>setConfirm(null)},'Quay lại'),h('button',{className:'bp',disabled:busy,onClick:send},busy?'Đang gửi tem…':'Xác nhận gửi in'))):h('button',{className:'bp dm-label-send',disabled:busy||!!issue||!labels.length,onClick:prepare},'Gửi in '+labels.length+' tem')
  );
}
