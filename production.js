/* ─── Tổng hợp sản xuất ─── */
function scfProductionSourceRanks(orders,trips,customers){
  const byId=new Map((orders||[]).map(order=>[String(order.id),order])),ranks=new Map(),groups=new Map();
  const tripById=new Map((trips||[]).map(trip=>[String(trip.id),trip])),members=new Map();
  const fallback=new Map();
  for(const trip of trips||[])for(const id of trip.orderIds||[])if(!fallback.has(String(id)))fallback.set(String(id),trip);
  for(const order of orders||[]){
    const trip=order.tripId?tripById.get(String(order.tripId)):order.tripAssignMode==='manual'?null:fallback.get(String(order.id));
    if(!trip||trip.status==='cancelled')continue;
    const key=String(trip.id);if(!members.has(key))members.set(key,[]);members.get(key).push(order);
  }
  const sorted=typeof scfSortTripImageTrips==='function'?scfSortTripImageTrips(trips||[]):trips||[];
  for(const trip of sorted){
    const rows=members.get(String(trip.id))||[];
    const ordered=typeof sortTripOrdersByDeliveryOrder==='function'?sortTripOrdersByDeliveryOrder(trip,rows,customers||[]):rows;
    for(const order of ordered){const id=String(order.id);ranks.set(id,ranks.size);groups.set(id,trip);}
  }
  return {groups,sort:ids=>[...new Set(ids||[])].sort((a,b)=>(ranks.get(String(a))??Infinity)-(ranks.get(String(b))??Infinity)||String(byId.get(String(a))?.deliveryDate||'').split('/').reverse().join('-').localeCompare(String(byId.get(String(b))?.deliveryDate||'').split('/').reverse().join('-'))||String(byId.get(String(a))?.deliveryTime||'').localeCompare(String(byId.get(String(b))?.deliveryTime||''),undefined,{numeric:true})||String(a).localeCompare(String(b),undefined,{numeric:true}))};
}
function ProductionSummaryPreviewModal({loadData,onClose,currentUser,...summaryProps}){
  const[status,setStatus]=useState('loading'),[error,setError]=useState(''),[attempt,setAttempt]=useState(0);
  const[prepared,setPrepared]=useState(null);
  const loadRef=useRef(loadData),closeRef=useRef(onClose);loadRef.current=loadData;closeRef.current=onClose;
  const accessKey=JSON.stringify([currentUser?.id,currentUser?.role,currentUser?.permissions,currentUser?.dept,currentUser?.departments,currentUser?.permLevels]);
  useEffect(()=>{
    let active=true;setStatus('loading');setPrepared(null);setError('');
    Promise.resolve().then(()=>loadRef.current()).then(async result=>{
      if(!active)return;
      if(result?.prepared){setPrepared(result.prepared);setStatus('cached');try{await result.liveReady;}catch(e){if(active)setError('Đang xem bản lưu. Chưa xác nhận được dữ liệu mới: '+(e.message||''));return;}}
      if(active){setPrepared(null);setStatus('ready');}
    }).catch(e=>{if(active){setError(e.message||'Chưa tải được khối lượng sản xuất.');setStatus('error');}});
    return()=>{active=false;};
  },[accessKey,attempt]);
  useEffect(()=>{
    const opener=document.activeElement;
    document.querySelector('.production-summary-preview-modal .mclose')?.focus();
    const escape=event=>{if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();closeRef.current();}};
    document.addEventListener('keydown',escape,true);
    return()=>{document.removeEventListener('keydown',escape,true);if(opener?.isConnected)opener.focus();};
  },[]);
  return h(Modal,{title:'Khối lượng sản xuất',lg:'xl',className:'production-summary-preview-modal',overlayClassName:'production-summary-preview-overlay',onClose},
    h('div',{className:'summary-orders-mobile-backbar'},h('button',{type:'button','data-scf-action':'view','aria-label':'Quay lại đơn hàng',onClick:onClose},h('i',{className:'ti ti-arrow-left','aria-hidden':true}),' Quay lại'),h('b',null,'KL SX')),
    status==='loading'&&h('p',{role:'status'},'Đang tải dữ liệu sản xuất…'),
    status==='error'&&h('div',null,h('p',{role:'alert'},error),h('button',{type:'button',onClick:()=>setAttempt(n=>n+1)},'Thử tải lại')),
    status==='cached'&&prepared&&h('div',null,
      h('p',{className:'summary-cache-updated',role:'status'},'Bản đã lưu · Cập nhật lúc '+scfSummaryUpdatedLabel(prepared.updatedAt)+' · Đang đối chiếu dữ liệu mới…'),
      error&&h('p',{role:'alert'},error),
      h(ProductionSummaryTab,{...prepared.payload.data,currentUser,preparedRows:prepared.payload.rows,preparedDate:prepared.payload.date,snapshotReadOnly:true})
    ),
    status==='ready'&&h(ProductionSummaryTab,{...summaryProps,currentUser}),
    h('div',{className:'production-preview-close-row'},h('button',{type:'button','data-scf-action':'view',onClick:onClose},'Đóng cửa sổ'))
  );
}
function canViewProductionSourceOrders(user){
  return ['admin','administrator'].includes(String(user?.role||'').trim().toLowerCase())||user?.productionSourceOrders===true;
}
function canViewProductionShiftWeight(user){
  return ['admin','administrator'].includes(String(user?.role||'').trim().toLowerCase())||user?.productionShiftWeight===true;
}
// V1013: quyền riêng xem khối lượng theo loại (BÚN / PHỞ / BÁNH CUỐN); hàng TỔNG cuối bảng chỉ Admin.
function canViewProductionFamilyWeight(user){
  return ['admin','administrator'].includes(String(user?.role||'').trim().toLowerCase())||user?.productionFamilyWeight===true;
}
function canViewProductionTotalRow(user){return ['admin','administrator'].includes(String(user?.role||'').trim().toLowerCase());}
// V951: công tắc Samsung / Điềm Thụy trong Tổng hợp sản xuất. Mặc định chỉ Admin; cấp thêm bằng productionTripGroup.
function canUseProductionTripGroup(user){
  return ['admin','administrator'].includes(String(user?.role||'').trim().toLowerCase())||user?.productionTripGroup===true;
}
function scfProductionAreaGroup(text){
  const name=String(text||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'D').toUpperCase().replace(/[^A-Z0-9]+/g,' ').trim();
  return /^(DT|DIEM THUY|CHI HAI)( |$)/.test(name)?'dt':'samsung';
}
// Nhóm của đơn = nhóm chuyến (giống Đơn tổng: theo tên ca/chuyến). Đơn chưa xếp chuyến: theo khu vực của đơn / địa điểm.
function scfProductionOrderGroupResolver(trips,customers){
  const tripById=new Map((trips||[]).map(trip=>[String(trip.id),trip])),fallback=new Map();
  for(const trip of trips||[])if(trip?.status!=='cancelled')for(const id of trip.orderIds||[])if(!fallback.has(String(id)))fallback.set(String(id),trip);
  const norm=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase().replace(/\s+/g,' ').trim();
  const pointArea=order=>{
    const cid=String(order.customerId||order.custId||''),pid=String(order.pointId||order.ptId||'');
    const customer=(customers||[]).find(item=>cid?String(item.id)===cid:norm(item.name)&&norm(item.name)===norm(order.customer||order.customerName));
    const point=(customer?.points||[]).find(item=>pid?String(item.id)===pid||(item.mergedPointIds||[]).map(String).includes(pid):norm(item.name)&&norm(item.name)===norm(order.pointName||order.address));
    return point?.area||'';
  };
  const tripGroup=trip=>typeof scfTripImageGroup==='function'?scfTripImageGroup(trip):scfProductionAreaGroup(trip.shiftName||trip.shiftCode||trip.id);
  return order=>{
    const trip=order?.tripId?tripById.get(String(order.tripId)):order?.tripAssignMode==='manual'?null:fallback.get(String(order?.id));
    if(trip&&trip.status!=='cancelled')return tripGroup(trip);
    return scfProductionAreaGroup(order?.area||pointArea(order||{}));
  };
}
// V952: công tắc xoay vòng. V955: thứ tự Tất cả KV → Điềm Thụy → Samsung; thêm công tắc Xưởng.
const SCF_PRODUCTION_TRIP_GROUPS=[['all','Tất cả KV'],['dt','Điềm Thụy'],['samsung','Samsung']];
const SCF_PRODUCTION_WORKSHOP_CYCLE=[['all','Cả xưởng'],['bun','Xưởng Bún'],['banh','Xưởng Bánh'],['bot','Xưởng Bột']];
// V956: ai vào được Tổng hợp SX đều thấy công tắc Xưởng; quyền theo từng chế độ (productionWorkshops).
// Mặc định Cả xưởng, Xưởng Bún, Xưởng Bánh; Xưởng Bột tắt. Admin đủ cả 4. (Giống scfNormalizeProductionWorkshops trong permission-settings.js.)
function scfProductionWorkshopAccess(user){
  const admin=['admin','administrator'].includes(String(user?.role||'').trim().toLowerCase());
  const raw=user?.productionWorkshops,defaults={all:true,bun:true,banh:true,bot:false};
  return Object.fromEntries(Object.keys(defaults).map(key=>[key,admin?true:raw&&typeof raw==='object'&&key in raw?raw[key]===true:defaults[key]]));
}
function scfProductionAllowedWorkshops(user){
  const access=scfProductionWorkshopAccess(user);
  return SCF_PRODUCTION_WORKSHOP_CYCLE.filter(([key])=>access[key]);
}
function ProductionCycleSwitch({options,value,onChange,name,className,knobRight}){
  const index=Math.max(0,options.findIndex(([key])=>key===value));
  const [key,label]=options[index],[nextKey,nextLabel]=options[(index+1)%options.length];
  const right=knobRight?knobRight(key):false;
  return h('button',{type:'button',className:'trip-summary-group-toggle production-cycle-toggle '+className+' '+(key==='all'?'off':key),'data-scf-action':'view','data-group':key,
    'aria-label':name+': '+label+'. Bấm để chuyển sang '+nextLabel,title:'Bấm để chuyển sang '+nextLabel,onClick:()=>onChange(nextKey)},
    right?[h('span',{key:'t'},label),h('span',{key:'k',className:'knob'})]:[h('span',{key:'k',className:'knob'}),h('span',{key:'t'},label)]);
}
function ProductionTripGroupSwitch({value,onChange}){
  return h(ProductionCycleSwitch,{options:SCF_PRODUCTION_TRIP_GROUPS,value,onChange,name:'Khu vực chuyến',className:'production-trip-group-toggle',knobRight:key=>key==='dt'});
}
function ProductionWorkshopSwitch({options=SCF_PRODUCTION_WORKSHOP_CYCLE,value,onChange}){
  return h(ProductionCycleSwitch,{options,value,onChange,name:'Xưởng sản xuất',className:'production-workshop-toggle',knobRight:key=>key!=='all'});
}
function scfClosingGroupSafe(group){const n=String(group||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();return n==='ca dem'?'night':n==='ca chieu'?'afternoon':'';}
// V997: tên sản phẩm viết gọn trên Tổng hợp SX điện thoại.
function scfProductionShortProductName(name){
  const raw=String(name||'').trim();
  // V1007: hàng kho vận (PAC) chỉ ghi loại + PAC: BÚN, PAC · B.TO, PAC · PHỞ, PAC · B.CUỐN, PAC
  if(/\bPAC\b/i.test(raw)){
    if(/SỢI TO/i.test(raw))return 'B.TO, PAC';
    if(/^(BÁNH CUỐN|B\.?\s*CUỐN)/i.test(raw))return 'B.CUỐN, PAC';
    if(/PHỞ/i.test(raw))return 'PHỞ, PAC';
    if(/BÚN LÁ/i.test(raw))return 'B.LÁ, PAC';
    if(/BÚN/i.test(raw))return 'BÚN, PAC';
  }
  // V1007: BÁNH PHỞ TƯƠI → PHỞ TƯƠI, BÁNH PHỞ CUỐN → PHỞ CUỐN, BÁNH CUỐN NHÂN TRÒN → NHÂN TRÒN
  return raw.replace(/^BÚN TƯƠI SỢI TO\b/i,'BÚN TO').replace(/^(BÁNH CUỐN|B\.?\s*CUỐN)\s+(?=NHÂN\b)/i,'').replace(/^(BÁNH CUỐN|B\.?\s*CUỐN)\s+/i,'B.C ').replace(/^(BÁNH PHỞ|B\.?\s*PHỞ)\s+/i,'PHỞ ');
}
function scfProductionShortShiftName(name){return String(name||'').replace(/^Ca\s+/i,'').replace(/^./,letter=>letter.toLocaleUpperCase('vi-VN'));}
function scfProductionShiftChoices(rules,date='',present=null){
  // V955: "Tất cả CA"; tạm ẩn Ca sáng sớm / Ca sáng muộn khỏi danh sách chọn (vẫn tính trong Tất cả CA).
  // V997: từ ngày tách ca: hiện các ca nhỏ (2H/3H/4H, 14H/14H30) thay cho Đêm sớm / Chiều sớm; ngày trước đó giữ ca cũ.
  // Ngày đã nhập sản lượng theo ca cũ (giữ ca cũ) thì vẫn hiện ca cũ.
  const split=typeof scfProdSplitActiveDate==='function'&&scfProdSplitActiveDate(date);
  const choices=[{value:'all',label:'Tất cả CA'}],seen=new Set();
  for(const rule of rules){
    const group=normalizeLookupText(rule.group||'');
    if(group==='ca sang')continue;
    const parent=typeof scfProdSplitParentKind==='function'&&!!scfProdSplitParentKind(rule);
    if(rule.splitParentId&&!split)continue;
    if(parent&&split&&!(present&&present.has(String(rule.id))))continue;
    const option=group==='ca dem'?{value:'__group_night',label:'Ca đêm (cả ca)',major:true}:group==='ca chieu'?{value:'__group_afternoon',label:'Ca chiều (cả ca)',major:true}:null;
    if(option&&!seen.has(option.value)){choices.push(option);seen.add(option.value);}
    choices.push({value:rule.id,label:scfProductionShortShiftName(rule.name),area:rule.splitArea||''});
  }
  return choices;
}
// V1027: nút Tiếp cạnh ô chọn ca. Cả ca → cả ca kế tiếp (Ca đêm → Ca chiều → Ca đêm);
// ca nhỏ → ca nhỏ kế tiếp trong CÙNG ca lớn (Đêm 2H → 3H → 4H → Đêm muộn → 2H; Chiều 14H → 14H30 → Chiều muộn → 14H).
// Tất cả CA → ca lớn đầu tiên. Đang gộp nhiều ca nhỏ → ca nhỏ sau ca cuối trong nhóm gộp. Trả về '' nếu không có ca để chuyển.
function scfProductionNextShiftValue(choices,value){
  const list=Array.isArray(choices)?choices:[];
  const majors=list.filter(choice=>choice.major);
  const groupOf=index=>{let major=-1;for(let i=index;i>=0;i--){if(list[i].major){major=i;break;}}if(major<0)return null;const subs=[];for(let i=major+1;i<list.length&&!list[i].major;i++)if(list[i].value!=='all')subs.push(list[i].value);return subs;};
  const multi=scfProductionShiftMultiIds(value);
  const current=multi?multi[multi.length-1]:String(value||'');
  if(!current||current==='all')return majors[0]?.value||'';
  const index=list.findIndex(choice=>choice.value===current);
  if(index<0)return majors[0]?.value||'';
  if(list[index].major){if(majors.length<2)return '';const k=majors.findIndex(choice=>choice.value===current);return majors[(k+1)%majors.length].value;}
  const subs=groupOf(index)||list.filter(choice=>!choice.major&&choice.value!=='all').map(choice=>choice.value);
  if(subs.length<2)return multi?subs[0]||'':'';
  return subs[(subs.indexOf(current)+1)%subs.length];
}
// V1001: chọn nhiều ca nhỏ cùng lúc → giá trị '__multi:ID1|ID2', số liệu gộp.
function scfProductionShiftMultiIds(value){return String(value||'').startsWith('__multi:')?String(value).slice(8).split('|').filter(Boolean):null;}
function scfProductionShiftMultiLabel(ids,choices){return 'Gộp: '+ids.map(id=>String((choices||[]).find(choice=>choice.value===id)?.label||id).replace(/^(Đêm|Chiều) sớm\s+/,'')).join(' + ');}
function scfProductionShiftMatches(row,value){
  if(value==='all')return true;
  const multi=scfProductionShiftMultiIds(value);if(multi)return multi.includes(String(row.shift));
  if(value==='__group_night'||value==='__group_afternoon')return normalizeLookupText(row.shiftGroup||row.rule?.group||'')===(value==='__group_night'?'ca dem':'ca chieu');
  return row.shift===value;
}
// V1027: nút Tiếp — chuyển ô chọn ca sang ca kế tiếp (xem scfProductionNextShiftValue).
function ProductionShiftNextButton({value,rules,date='',present=null,onChange,disabled=false}){
  const choices=scfProductionShiftChoices(rules,date,present);
  const next=scfProductionNextShiftValue(choices,value);
  const label=next?(choices.find(choice=>choice.value===next)?.label||''):'';
  return h('button',{type:'button',className:'production-shift-next','data-scf-action':'view',disabled:disabled||!next,
    title:next?'Chuyển sang '+label:'Không có ca khác để chuyển','aria-label':next?'Tiếp: chuyển sang '+label:'Tiếp',onClick:()=>{if(next)onChange(next);}},
    'Tiếp',h('i',{className:'ti ti-chevron-right','aria-hidden':true}));
}
function ProductionShiftFilter({value,rules,onChange,date='',present=null}){
  const[open,setOpen]=useState(false),root=React.useRef(null),trigger=React.useRef(null);
  const menuId=React.useRef('production-shift-'+Math.random().toString(36).slice(2));
  const choices=scfProductionShiftChoices(rules,date,present),multiIds=scfProductionShiftMultiIds(value);
  const selected=multiIds?{value,label:scfProductionShiftMultiLabel(multiIds,choices)}:choices.find(choice=>choice.value===value);
  const tickedIds=multiIds||(choices.some(choice=>!choice.major&&choice.value!=='all'&&choice.value===value)?[value]:[]);
  const toggleTick=id=>{
    const next=tickedIds.includes(id)?tickedIds.filter(item=>item!==id):[...tickedIds,id];
    if(!next.length)return;
    const ordered=choices.map(choice=>choice.value).filter(item=>next.includes(item));
    onChange(ordered.length===1?ordered[0]:'__multi:'+ordered.join('|'));
  };
  useEffect(()=>{
    if(!open)return;
    const outside=event=>{if(!root.current?.contains(event.target))setOpen(false);};
    const escape=event=>{if(event.key==='Escape'){setOpen(false);trigger.current?.focus();}};
    document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);
    return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);};
  },[open]);
  const keyboard=event=>{
    if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
    event.preventDefault();const options=[...(root.current?.querySelectorAll('[role="option"]')||[])];
    let index=options.indexOf(document.activeElement);
    index=event.key==='Home'?0:event.key==='End'?options.length-1:event.key==='ArrowDown'?(index+1)%options.length:(index-1+options.length)%options.length;
    options[index]?.focus();
  };
  return h('div',{className:'production-shift-picker',ref:root},
    h('button',{ref:trigger,type:'button',className:'production-shift-trigger','data-scf-action':'view','aria-label':'Ca sản xuất','aria-haspopup':'listbox','aria-expanded':open,'aria-controls':menuId.current,onClick:()=>setOpen(previous=>!previous)},h('span',null,selected?.label||'Chưa xác định'),h('i',{className:'ti ti-chevron-down','aria-hidden':true})),
    open&&h('div',{id:menuId.current,role:'listbox','aria-label':'Chọn ca sản xuất',className:'production-shift-options',onKeyDown:keyboard},choices.map(choice=>{
      const main=h('button',{key:choice.value,type:'button',role:'option','data-scf-action':'view','aria-selected':choice.value===value,className:(choice.major?'major ':'')+(choice.area?'area-'+choice.area+' ':'')+(choice.value===value?'selected':''),onClick:()=>{onChange(choice.value);setOpen(false);trigger.current?.focus();}},choice.label,choice.value===value&&h('i',{className:'ti ti-check','aria-hidden':true}));
      if(choice.major||choice.value==='all')return main;
      const ticked=tickedIds.includes(choice.value);
      return h('div',{key:choice.value,className:'production-shift-option-row'+(ticked?' ticked':'')},main,h('button',{type:'button',className:'production-shift-tick'+(ticked?' on':''),'data-scf-action':'view','aria-pressed':ticked,'aria-label':(ticked?'Bỏ chọn gộp ':'Chọn gộp ')+choice.label,title:'Tích để gộp nhiều ca',onClick:event=>{event.stopPropagation();toggleTick(choice.value);}},ticked?'✓':''));
    }))
  );
}
function scfProductionWorkshop(name){
  const value=normalizeLookupText(name);
  if(/\b(bot|gao)\b/.test(value))return 'bot';
  if(value.includes('bun'))return 'bun';
  if(value.includes('pho')||value.includes('banh cuon')||value.includes('b cuon'))return 'banh';
  return 'other';
}
function scfProductionLineWeightKg(line,product={}){
  const qty=numFmt(line.qtyProd)||0;
  if(qty===0)return 0;
  const unit=String(line.unit||product.unit||'').trim().toLowerCase();
  if(['kg','kgs','kilogram','kilograms'].includes(unit))return Number.isFinite(qty)?qty:null;
  const perUnit=numFmt(product.weightPerUnit||line.weightPerUnit)||0;
  const weight=qty*perUnit;
  return perUnit>0&&Number.isFinite(weight)?weight:null;
}
function scfProductionLineCodes(line,product={}){
  const name=line.productName||product.name||'',workshop=scfProductionWorkshop(name);
  const qty=numFmt(line.qtyProd)||0;
  const pack=normalizeLookupText(name).includes('pho')?5:workshop==='bun'||workshop==='banh'?10:0;
  const unit=String(line.unit||product.unit||'').trim().toLowerCase();
  const weight=['kg','kgs','kilogram','kilograms'].includes(unit)?qty:qty*(numFmt(product.weightPerUnit||line.weightPerUnit)||0);
  if(!pack||!(weight>0))return {pack,full:0,remainder:0,unknown:qty>0};
  if(/\bpac\b/i.test(name))return {pack:numFmt(product.weightPerUnit||line.weightPerUnit)||0,full:qty,remainder:0,unknown:false,pac:true};
  const {full,remainder}=scfLabelPackParts(weight,pack,true);
  return {pack,full,remainder,unknown:false};
}
function scfProductionOddText(row){
  return Object.entries(row.oddCodes||{}).sort((a,b)=>Number(b[0])-Number(a[0])).map(([kg,count])=>count+' mã × '+Number(kg).toLocaleString('vi-VN')+' kg').join(' · ')||'Không có mã lẻ';
}
function scfProductionProductGroupRank(row){
  if(row.goods)return 4;
  const name=normalizeLookupText(row.productName).replace(/[^a-z0-9]+/g,' ').trim();
  if(scfProductionWorkshop(name)==='bun')return 0;
  if(/\bpho\b/.test(name))return 1;
  if(/^(banh cuon|b cuon)(\s|$)/.test(name))return 2;
  return 3;
}
function scfProductionProductDisplay(product){
  const pac=/\bpac\b/i.test(product.productName||'');
  const kgUnit=['kg','kgs','kilogram','kilograms'].includes(String(product.unit||'').trim().toLowerCase());
  if(!pac||kgUnit)return {pac:false,qty:product.qtyProd,unit:product.unit,stock:product.stockMetrics?.stock??null,needed:product.stockMetrics?.needed??null};
  const unknown=(product.rows||[]).some(row=>(row.displayUnknownWeightLines??row.unknownWeightLines)>0);
  const weight=(product.rows||[]).reduce((sum,row)=>sum+(row.displayWeightKg??row.weightKg??0),0);
  const factor=unknown?null:product.qtyProd>0?weight/product.qtyProd:0;
  const convert=value=>value===null||value===undefined||factor===null?null:Number((value*factor).toFixed(6));
  return {pac:true,qty:unknown?null:weight,unit:'kg',stock:convert(product.stockMetrics?.stock),needed:convert(product.stockMetrics?.needed)};
}
function scfProductionAfternoonSnapshot(entry,date,now=Date.now()){
  const key=scfStockDateKey(date),snapshot=scfStockOnDate(entry,date),raw=snapshot?.stockAfternoon;
  const due=!!key&&now>=Date.parse(key+'T13:00:00+07:00');
  const recorded=snapshot?.stockAfternoonRecorded===true||(snapshot?.stockAfternoonRecorded===undefined&&numFmt(raw)>0);
  const updated=recorded&&raw!==null&&raw!==undefined&&String(raw).trim()!==''&&Number.isFinite(Number(String(raw).replace(',','.')))&&numFmt(raw)>=0;
  return {due,updated,warning:due&&!updated&&now<=Date.parse(key+'T14:30:00+07:00'),value:updated?numFmt(raw):null};
}
function scfProductionStockMetrics(product,entry,date,shift,rules=[],now=Date.now()){
  const rule=rules.find(r=>r.id===shift);
  const group=shift==='__group_night'?'night':shift==='__group_afternoon'?'afternoon':scfClosingGroupSafe(rule?.group);
  const afternoon=group==='afternoon'?scfProductionAfternoonSnapshot(entry,date,now):null;
  const field=group==='night'?'stockEvening':group==='afternoon'?(afternoon.due&&afternoon.updated?'stockAfternoon':'stockMorning'):null;
  if(!field)return {stock:null,needed:null,label:'Tồn',field:null};
  const snapshot=scfStockOnDate(entry,date);
  const unit=value=>String(value||'').trim().toLowerCase();
  const mismatch=entry?.unit&&product.unit&&unit(entry.unit)!==unit(product.unit);
  const stock=mismatch?null:numFmt(snapshot?.[field]||0);
  return {stock,needed:stock===null?null:Number((numFmt(product.qtyProd)-stock).toFixed(6)),label:field==='stockEvening'?'Tồn 1h':field==='stockAfternoon'?'Tồn 13h':'Tồn 9h',field,mismatch:!!mismatch};
}
function scfProductionAllocateStock(rows,stockByProductId,rules,now=Date.now()){
  const remaining=new Map(),result=new Map();
  const priority=row=>{const name=normalizeLookupText(row.shiftName||row.rule?.name||'');return name.includes('som')?0:name.includes('muon')?2:1;};
  const ordered=[...rows].sort((a,b)=>priority(a)-priority(b)||(rules.findIndex(r=>r.id===a.shift)-rules.findIndex(r=>r.id===b.shift)));
  for(const row of ordered){
    const base=scfProductionStockMetrics(row,stockByProductId.get(String(row.productId)),row.prodDate,row.shift,rules,now);
    if(base.stock===null){result.set(row,base);continue;}
    const key=JSON.stringify([row.prodDate,String(row.productId),String(row.unit||'').toLowerCase(),base.field]);
    const available=remaining.has(key)?remaining.get(key):Math.max(0,base.stock);
    const used=Math.min(Math.max(0,numFmt(row.qtyProd)),available);
    const rest=Number((available-used).toFixed(6));remaining.set(key,rest);
    result.set(row,{...base,available,stock:used,remaining:rest,needed:Math.max(0,Number((numFmt(row.qtyProd)-used).toFixed(6)))});
  }
  return result;
}
function ProductionMobileActualEntry({qty,badQty,onSave,canEdit}){
  const[draft,setDraft]=useState({qty:qty??'',badQty:badQty??''});
  const[dirty,setDirty]=useState(false),[error,setError]=useState(''),[saved,setSaved]=useState(false);
  useEffect(()=>{if(!dirty)setDraft({qty:qty??'',badQty:badQty??''});},[qty,badQty,dirty]);
  const commit=()=>{
    const number=value=>Number(String(value).trim().replace(',','.'));
    const actual=number(draft.qty),bad=draft.badQty===''?0:number(draft.badQty);
    if(String(draft.qty).trim()===''||!Number.isFinite(actual)||!Number.isFinite(bad)||actual<0||bad<0||bad>actual){setError('Nhập SL đạt hợp lệ; hàng lỗi không vượt SL đạt.');return;}
    if(!canEdit)return;
    onSave({qty:actual,badQty:bad});setDirty(false);setSaved(true);setError('');
  };
  return h('div',{className:'production-mobile-entry'},
    h('div',{className:'production-mobile-fields'},...['qty','badQty'].map(field=>h('label',{key:field},field==='qty'?'SL SX đạt':'Hàng lỗi',h('input',{type:'text',inputMode:'decimal',value:draft[field],readOnly:!canEdit,placeholder:'Chưa nhập','aria-label':field==='qty'?'Số lượng sản xuất đạt':'Số lượng hàng lỗi',onChange:event=>{setDraft(previous=>({...previous,[field]:event.target.value}));setDirty(true);setSaved(false);setError('');},onKeyDown:event=>{if(event.key==='Enter')commit();}})))),
    error&&h('div',{role:'alert',className:'production-mobile-error'},error),
    canEdit&&h('button',{type:'button',className:'bp','data-scf-action':'write',disabled:!dirty,onClick:commit},h('i',{className:'ti ti-check'}),' Lưu sản lượng'),
    h('small',{role:'status'},dirty?'Chưa lưu thay đổi':saved?'Đã cập nhật trên máy · Theo dõi trạng thái đồng bộ':qty!==''&&qty!==undefined?'Đã có sản lượng':'Chưa có sản lượng')
  );
}
function scfProductionSummaryPrintHtml(groups,date,scope,readQty,readBad){
  const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const fmt=value=>Number(value||0).toLocaleString('vi-VN',{maximumFractionDigits:3});
  const body=groups.map(({rule,rows})=>'<h3>'+escape(scfProductionShortShiftName(rule.name))+' · '+escape(rule.start||'')+'–'+escape(rule.end||'')+'</h3><table><thead><tr><th>Sản phẩm</th><th>ĐVT</th><th>SL đặt</th><th>Tồn sử dụng</th><th>SL cần SX</th><th>Mã chẵn</th><th>Mã lẻ</th><th>SL đạt</th><th>Hàng lỗi</th></tr></thead><tbody>'+rows.map(row=>'<tr><td>'+escape(row.productName)+'</td><td>'+escape(row.unit)+'</td><td>'+fmt(row.qtyProd)+'</td><td>'+(row.stockMetrics?.stock==null?'—':fmt(row.stockMetrics.stock))+'</td><td>'+(row.stockMetrics?.needed==null?'—':fmt(row.stockMetrics.needed))+'</td><td>'+(row.pack?row.fullCodes+' × '+row.pack+' kg':'Chưa có quy cách')+(row.unknownCodes?' · Có dòng chưa có quy cách':'')+'</td><td>'+escape(scfProductionOddText(row))+'</td><td>'+escape(readQty(row.prodDate,row.shift,row.productId))+'</td><td>'+escape(readBad(row.prodDate,row.shift,row.productId))+'</td></tr>').join('')+'</tbody></table><p>Tổng mã chẵn: '+rows.reduce((sum,row)=>sum+row.fullCodes,0)+' · Tổng mã lẻ: '+rows.reduce((sum,row)=>sum+Object.values(row.oddCodes||{}).reduce((a,b)=>a+b,0),0)+'</p>').join('');
  return '<!doctype html><html><head><meta charset="utf-8"><title>Đơn sản xuất tổng</title><style>body{font:13px Arial;margin:16px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #555;padding:7px;text-align:left}th{background:#edf4ed}tr{break-inside:avoid}h3{break-after:avoid}@page{size:A4 landscape;margin:10mm}</style></head><body><h2>SCFOOD — ĐƠN SẢN XUẤT TỔNG</h2><p>Ngày SX: '+escape(date)+' · '+escape(scope)+'</p>'+body+'<p>Mã lẻ tính theo từng dòng đơn. Tồn sử dụng được phân bổ cho Sớm trước, Muộn chỉ dùng phần còn lại. SL cần SX tối thiểu là 0.</p><p>Người sản xuất: ____________________　 Người kiểm tra: ____________________</p></body></html>';
}
function scfBuildProductionRows({orders=[],products=[],prodCats=[],prodShifts=[],prodShiftRules=[],stock=[],date,trips,customers,prodActuals={}}){
  // V997: thêm các ca nhỏ (Đêm sớm 2H/3H/4H, Chiều sớm 14H/14H30) và tách theo khu vực chuyến của đơn.
  const rules=scfProdShiftRulesWithSplit(prodShiftRules),areaOf=scfProdSplitResolver(trips,customers);
  const stockByProductId=new Map(stock.map(item=>[String(item.productId),item]));
  // Aggregate from delivery orders
  const dayOrders=orders.filter(o=>o.status!=='cancelled');
  const aggMap={};
  dayOrders.forEach(o=>{
    const plans=prodShiftPlansForOrder(o,prodShifts||[]);
    (o.lines||[]).forEach((l,idx)=>{
      if(!l.productId)return;
      const product=products.find(product=>String(product.id)===String(l.productId))||{};
      const goods=isGoodsProduct(product.id?product:{...l,code:l.productCode||l.code||''},prodCats);
      const plan=plans.find(p=>p.line===l||p.index===idx)||prodShiftPlan({...o,lines:[l]},prodShifts||[]);
      const prodTime=l.shiftOverride?(l.prodTime||plan?.prodTime||''):(plan?.prodTime||'');
      const prodDate=l.shiftOverride?(l.prodDate||plan?.prodDate||o.deliveryDate):(plan?.prodDate||o.deliveryDate);
      if(prodDate!==date)return;
      // V998: dòng đổi ca SX bằng tay giữ đúng ca đã chọn (kể cả ca nhỏ cùng giờ bắt đầu, vd 2H/3H/4H cùng 23:00).
      const baseRule=(l.shiftOverride&&l.prodWorkShiftId?rules.find(r=>String(r.id)===String(l.prodWorkShiftId)):null)||(!l.shiftOverride&&plan?.prodWorkShiftId?rules.find(r=>String(r.id)===String(plan.prodWorkShiftId)):null)||getProdWorkShiftRule(prodTime,rules)||{id:'unknown',name:'Chưa xác định',group:'Chưa xác định',color:'#F1EFE8',textColor:'#5F5E5A'};
      const rule=scfProdSplitRule(baseRule,o,date,{rules,areaOf,prodActuals});
      const key=l.productId+'_'+rule.id;
      if(!aggMap[key])aggMap[key]={productId:l.productId,productName:l.productName||products.find(product=>String(product.id)===String(l.productId))?.name||'Chưa xác định',unit:l.unit||products.find(product=>String(product.id)===String(l.productId))?.unit||'',shift:rule.id,shiftName:rule.name,shiftGroup:rule.group,rule,goods,shiftSplit:1,qtyProd:0,orders:[],prodDate:date,fullCodes:0,oddCodes:{},pack:0,unknownCodes:0};
      const codes=scfProductionLineCodes(l,product);
      // Hàng hóa vẫn hiện trong danh sách, nhưng không tính vào tổng kg sản xuất.
      const rawWeightKg=scfProductionLineWeightKg(l,product);
      aggMap[key].displayWeightKg=(aggMap[key].displayWeightKg||0)+(rawWeightKg??0);
      aggMap[key].displayUnknownWeightLines=(aggMap[key].displayUnknownWeightLines||0)+(rawWeightKg===null?1:0);
      const weightKg=goods?0:rawWeightKg;
      aggMap[key].weightKg=(aggMap[key].weightKg||0)+(weightKg===null?0:weightKg);
      aggMap[key].unknownWeightLines=(aggMap[key].unknownWeightLines||0)+(weightKg===null?1:0);
      aggMap[key].fullCodes+=codes.full;aggMap[key].pack=codes.pack;
      if(codes.remainder>0)aggMap[key].oddCodes[codes.remainder]=(aggMap[key].oddCodes[codes.remainder]||0)+1;
      if(codes.unknown)aggMap[key].unknownCodes++;
      aggMap[key].sourceQty=aggMap[key].sourceQty||{};
      aggMap[key].sourceQty[String(o.id)]=(aggMap[key].sourceQty[String(o.id)]||0)+numFmt(l.qtyProd);
      aggMap[key].qtyProd+=numFmt(l.qtyProd);
      aggMap[key].orders.push(o.id);
    });
  });
  // Nhóm thành phẩm cùng loại (gồm PAC), hàng hóa cuối; giữ thứ tự danh mục trong nhóm.
  const allocatedStock=scfProductionAllocateStock(Object.values(aggMap),stockByProductId,rules);
  Object.values(aggMap).forEach(row=>{row.stockMetrics=allocatedStock.get(row);row.display=scfProductionProductDisplay({...row,rows:[row]});});
  return Object.values(aggMap);
}
function scfProductionDefaultPeriod(now=new Date()){
  const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(now);
  const get=key=>Number(parts.find(p=>p.type===key).value),hour=get('hour');
  const day=new Date(Date.UTC(get('year'),get('month')-1,get('day')+(hour>=22?1:0)));
  const date=String(day.getUTCDate()).padStart(2,'0')+'/'+String(day.getUTCMonth()+1).padStart(2,'0')+'/'+day.getUTCFullYear();
  return {date,shift:hour>=22||hour<8?'__group_night':hour>=10&&hour<20?'__group_afternoon':'all'};
}
// V961: lùi / tiến 1 ngày cho ô ngày Tổng hợp SX (ngày dạng DD/MM/YYYY).
function scfProductionShiftDate(value,offset){
  const m=String(value||'').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);if(!m)return value;
  const d=new Date(Date.UTC(+m[3],+m[2]-1,+m[1]+offset));
  return String(d.getUTCDate()).padStart(2,'0')+'/'+String(d.getUTCMonth()+1).padStart(2,'0')+'/'+d.getUTCFullYear();
}
function scfProductionDefaultShift(now=new Date()){return scfProductionDefaultPeriod(now).shift;}
/* V1002: nút Xoay ngang cho Tổng hợp SX. Web chỉ khóa ngang được khi đang toàn màn hình (Android Chrome/PWA);
   iPhone Safari không cho khóa hướng → hướng dẫn người dùng tự xoay máy. */
function scfLandscapeCanLock(){
  try{const el=document.documentElement;return !!((el.requestFullscreen||el.webkitRequestFullscreen)&&window.screen&&screen.orientation&&typeof screen.orientation.lock==='function');}catch(_){return false;}
}
function scfFullscreenElement(){return document.fullscreenElement||document.webkitFullscreenElement||null;}
async function scfExitLandscape(){
  try{if(window.screen&&screen.orientation&&typeof screen.orientation.unlock==='function')screen.orientation.unlock();}catch(_){}
  try{if(scfFullscreenElement()){if(document.exitFullscreen)await document.exitFullscreen();else if(document.webkitExitFullscreen)document.webkitExitFullscreen();}}catch(_){}
}
async function scfEnterLandscape(el){
  if(!el||!scfLandscapeCanLock())return {ok:false,reason:'unsupported'};
  let entered=false;
  try{
    if(!scfFullscreenElement()){if(el.requestFullscreen)await el.requestFullscreen({navigationUI:'hide'});else await el.webkitRequestFullscreen();entered=true;}
    await screen.orientation.lock('landscape');
    return {ok:true};
  }catch(error){if(entered)await scfExitLandscape();return {ok:false,reason:'denied',error};}
}
function ProductionLandscapeButton({targetRef}){
  const[on,setOn]=useState(false);
  useEffect(()=>{
    const sync=()=>{if(!scfFullscreenElement())setOn(false);};
    document.addEventListener('fullscreenchange',sync);document.addEventListener('webkitfullscreenchange',sync);
    return()=>{document.removeEventListener('fullscreenchange',sync);document.removeEventListener('webkitfullscreenchange',sync);if(scfFullscreenElement())scfExitLandscape();};
  },[]);
  const toast=(msg)=>{if(typeof window.showToast==='function')window.showToast(msg,'warn',6000);};
  const click=async()=>{
    if(on){await scfExitLandscape();setOn(false);return;}
    const result=await scfEnterLandscape(targetRef&&targetRef.current);
    if(result.ok){setOn(true);return;}
    toast(result.reason==='unsupported'?'Điện thoại này không cho web tự xoay (iPhone). Hãy tắt khóa xoay màn hình rồi xoay ngang máy, bảng sẽ tự giãn.':'Không xoay ngang được. Hãy tắt khóa xoay màn hình rồi xoay ngang máy.');
  };
  return h('button',{type:'button',className:'production-landscape-btn'+(on?' on':''),'data-scf-action':'view','aria-pressed':on,'aria-label':on?'Thoát xoay ngang':'Xoay ngang màn hình',title:on?'Thoát xoay ngang':'Xoay ngang màn hình',onClick:click},h('i',{className:'ti ti-device-mobile-rotated'}),h('span',{className:'lbl'},on?'Thoát ngang':'Xoay ngang'));
}
function ProductionSummaryTab({orders,products,prodCats=[],prodShifts,prodShiftRules,prodActuals,setProdActuals,stock,currentUser,onOpenClosing,onClosingWorkshopChange,preparedRows=null,preparedDate='',snapshotReadOnly=false}){
  const initialPeriod=React.useMemo(()=>scfProductionDefaultPeriod(),[]);
  const[date,setDate]=useState(initialPeriod.date);
  const[shift,setShift]=useState(initialPeriod.shift);
  // V904: ô Tổng hợp SX nhảy theo ngày SX của ngày giao đang liên kết.
  if(typeof useScfSplitDate==='function')useScfSplitDate('prod',scfSplitIso(date),iso=>setDate(vnDateFromISO(iso)));
  // V1017: ngày cũ → tải đơn & chuyến từ kho lưu (lấy rộng ±1 ngày cho ca đêm qua ngày).
  const archiveDay=typeof scfSplitIso==='function'?scfSplitIso(date):'';
  const archiveShift=n=>{const d=new Date(archiveDay+'T12:00:00');if(!archiveDay||Number.isNaN(d.getTime()))return '';d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
  if(typeof useScfArchiveRange==='function')useScfArchiveRange(archiveShift(-1),archiveShift(1));
  // V956: công tắc Xưởng xoay qua các chế độ được cấp; mở lên ở chế độ đầu tiên được cấp (thường là Cả xưởng).
  const allowedWorkshops=scfProductionAllowedWorkshops(currentUser),allowedWorkshopKeys=allowedWorkshops.map(([key])=>key);
  const[workshopChoice,setWorkshop]=useState(()=>allowedWorkshopKeys[0]||'__none__');
  const workshop=allowedWorkshopKeys.includes(workshopChoice)?workshopChoice:(allowedWorkshopKeys[0]||'__none__');
  const changeWorkshop=value=>{setWorkshop(value);onClosingWorkshopChange?.(['banh','bot'].includes(value)?value:'bun');};
  // V951: công tắc nhóm chuyến. V953: mỗi lần mở luôn là Tất cả (không nhớ lựa chọn); chỉ bấm mới chuyển Samsung / Điềm Thụy.
  // Không có quyền hoặc đang xem bản lưu thì luôn là Tất cả.
  // V1007: bỏ nút khu vực (Tất cả KV) ở Tổng hợp SX — ca đã tách theo khu vực nên luôn xem cả khu vực.
  const canTripGroup=false&&!snapshotReadOnly&&canUseProductionTripGroup(currentUser);
  const[tripGroupChoice,setTripGroupChoice]=useState('all');
  useEffect(()=>{try{localStorage.removeItem('scf_prod_trip_group');}catch{}},[]);
  const tripGroup=canTripGroup?tripGroupChoice:'all';
  const changeTripGroup=value=>setTripGroupChoice(value);
  const canEditActual=!snapshotReadOnly&&canWrite(currentUser?.role,'prodsummary',currentUser?.permLevels);
  const showShiftWeight=canViewProductionShiftWeight(currentUser),showFamilyWeight=canViewProductionFamilyWeight(currentUser),showTotalRow=canViewProductionTotalRow(currentUser);
  const showSourceOrders=canViewProductionSourceOrders(currentUser);
  const canCheckSource=canEditActual&&['admin','administrator','manager'].includes(String(currentUser?.role||'').toLowerCase());
  const[openOrderRows,setOpenOrderRows]=useState(()=>new Set());
  const[nextCount,setNextCount]=useState(0);
  const landscapeRef=useRef(null);
  useEffect(()=>setNextCount(0),[shift,date]);
  const[stockClock,setStockClock]=useState(()=>Date.now());
  useEffect(()=>{
    const refresh=()=>setStockClock(Date.now()),timer=setInterval(refresh,30000);
    document.addEventListener('visibilitychange',refresh);
    return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',refresh);};
  },[]);
  const toggleOrderRow=key=>setOpenOrderRows(prev=>{const next=new Set(prev);next.has(key)?next.delete(key):next.add(key);return next;});
  const rules=scfProdShiftRulesWithSplit(prodShiftRules);
  const orderById=new Map((orders||[]).map(order=>[String(order.id),order]));
  const stockByProductId=new Map((stock||[]).map(item=>[String(item.productId),item]));
  const orderLabel=id=>{
    const order=orderById.get(String(id));
    if(!order)return 'Không còn thông tin đơn hàng';
    const fullDate=String(order.deliveryDate||'');
    const dateParts=fullDate.match(/^(\d{1,2})\/(\d{1,2})\/\d{4}$/);
    const shortDate=dateParts?dateParts[1]+'/'+dateParts[2]:(fullDate||'Chưa có ngày');
    return [shortDate,order.pointName||order.address||order.customer||'Chưa có địa điểm',normalizeTimeInput(order.deliveryTime||'')||'Chưa có giờ'].join(' · ');
  };
  const stockFieldForShift=rule=>{const id=rule.splitParentId||rule.id;return id==='N_EARLY'?'stockEvening':id==='A_EARLY'?'stockMorning':null;};
  const actualKey=(prodDate,shiftId,productId)=>[prodDate||'',shiftId||'',productId||''].join('|');
  const readActualQty=(prodDate,shiftId,productId)=>{
    const rec=(prodActuals||{})[actualKey(prodDate,shiftId,productId)];
    return rec&&rec.qty!==undefined&&rec.qty!==null?numFmt(rec.qty):'';
  };
  const readBadQty=(prodDate,shiftId,productId)=>{
    const rec=(prodActuals||{})[actualKey(prodDate,shiftId,productId)];
    return rec&&rec.badQty!==undefined&&rec.badQty!==null?numFmt(rec.badQty):'';
  };
  const saveActuals=(prodDate,shiftId,productId,productName,data)=>{
    if(!canEditActual){window.showToast('Tài khoản chỉ có quyền xem sản xuất.','warn');return;}
    const key=actualKey(prodDate,shiftId,productId);
    if(typeof scfClosingActualDeadline==='function'&&Date.now()>=scfClosingActualDeadline(key,rules)){window.showToast('Ca đã hết hạn sửa sản xuất.','warn');return;}
    const nextQty=data&&data.qty!==undefined?(data.qty===''?'':numFmt(data.qty)):undefined;
    const nextBadQty=data&&data.badQty!==undefined?(data.badQty===''?'':numFmt(data.badQty)):undefined;
    setProdActuals(prev=>{
      const base=prev||{};
      const next={...base};
      const current=next[key]||{};
      const merged={
        ...current,
        ...(nextQty!==undefined?{qty:nextQty}:{}),
        ...(nextBadQty!==undefined?{badQty:nextBadQty}:{})
      };
      const emptyQty=merged.qty===''||merged.qty===undefined||merged.qty===null;
      const emptyBadQty=merged.badQty===''||merged.badQty===undefined||merged.badQty===null;
      if(emptyQty&&emptyBadQty&&!Object.keys(merged.sourceChecks||{}).length){
        delete next[key];
      }else{
        next[key]={...merged,date:prodDate,shiftId,productId,productName,updatedAt:fmtDT(),updatedBy:currentUser?.name||''};
      }
      return next;
    });
  };
  const sourceRanks=React.useMemo(()=>scfProductionSourceRanks(orders,globalThis.window?.__SCF_TRIPS||[],globalThis.window?.__SCF_CUSTOMERS||[]),[orders,globalThis.window?.__SCF_TRIPS,globalThis.window?.__SCF_CUSTOMERS]);
  const sourceControl=(row,id)=>{
    if(!showSourceOrders)return null;
    const qty=row.sourceQty?.[String(id)]||0;
    const key=actualKey(row.prodDate,row.shift,row.productId);
    const sourceEditable=canCheckSource&&(typeof scfClosingActualDeadline!=='function'||Date.now()<scfClosingActualDeadline(key,rules));
    const check=scfEffectiveProductionSourceCheck(row,orderById.get(String(id)),prodActuals?.[key]?.sourceChecks?.[String(id)],globalThis.window?.__SCF_UI_SETTINGS);
    const done=check?.completed===true&&Number(check.orderedQty)===qty;
    const toggle=()=>{
      if(!sourceEditable)return;
      const sourceEventId='PSC'+uid(),sourceClickedAt=new Date().toISOString();
      setProdActuals(previous=>{
        const record=previous?.[key]||{},old=record.sourceChecks?.[String(id)];
        const currentCheck=scfEffectiveProductionSourceCheck(row,orderById.get(String(id)),old,globalThis.window?.__SCF_UI_SETTINGS);
        const completed=!(currentCheck?.completed===true&&Number(currentCheck.orderedQty)===qty);
        const event={eventId:sourceEventId,completed,orderedQty:qty,checkedBy:currentUser?.name||currentUser?.username||'',checkedById:currentUser?.id||'',checkedAt:sourceClickedAt};
        return{...previous,[key]:{...record,date:row.prodDate,shiftId:row.shift,productId:row.productId,productName:row.productName,sourceChecks:{...record.sourceChecks,[String(id)]:{...event,history:[...(old?.history||[]),event]}}}};
      });
    };
    return h('div',{key:id,className:'production-mobile-source'},
      h('div',{className:'production-source-main'},h('span',null,sourceRanks.groups.get(String(id))&&h('small',{style:{display:'block',color:'var(--pri)'}},sourceRanks.groups.get(String(id)).shiftName||sourceRanks.groups.get(String(id)).id),orderLabel(id)),h('b',null,qty.toLocaleString('vi-VN',{maximumFractionDigits:3})+' '+(row.unit||'')),
        h('button',{type:'button',className:'production-source-check '+(done?'done':'pending'),'data-scf-action':sourceEditable?'write':'view',disabled:!sourceEditable,'aria-label':(done?'Đã sản xuất xong: ':'Chưa sản xuất xong: ')+orderLabel(id),'aria-pressed':done,title:sourceEditable?(done?'Bấm để bỏ xác nhận':'Bấm xác nhận đã sản xuất xong'):'Chỉ quản lý có quyền ghi và ca còn hạn sửa mới được xác nhận',onClick:toggle},done?'✓':'✕')),
      check?.checkedBy&&h('small',{className:'production-source-actor'},(check.completed?'Xác nhận: ':'Bỏ xác nhận: ')+check.checkedBy+' · '+new Date(check.checkedAt).toLocaleString('vi-VN',{timeZone:'Asia/Bangkok'})),
      check?.completed&&!done&&h('small',{className:'production-mobile-error'},'Lượng đặt đã đổi · cần xác nhận lại'),
      check?.history?.length>0&&h('details',{className:'production-source-history'},h('summary',null,'Lịch sử ('+check.history.length+')'),check.history.slice().reverse().map((event,index)=>h('small',{key:index},(event.completed?'✓ Xác nhận':'✕ Bỏ xác nhận')+' · '+event.checkedBy+' · '+new Date(event.checkedAt).toLocaleString('vi-VN',{timeZone:'Asia/Bangkok'}))))
    );
  };

  const groupOrders=React.useMemo(()=>{
    if(tripGroup==='all')return orders;
    const groupOf=scfProductionOrderGroupResolver(globalThis.window?.__SCF_TRIPS||[],globalThis.window?.__SCF_CUSTOMERS||[]);
    return (orders||[]).filter(order=>groupOf(order)===tripGroup);
  },[orders,tripGroup,globalThis.window?.__SCF_TRIPS,globalThis.window?.__SCF_CUSTOMERS]);
  const builtRows=React.useMemo(()=>preparedRows&&preparedDate===date&&tripGroup==='all'&&(!scfProdSplitActiveDate(date)||preparedRows.every(row=>row.shiftSplit===1))?preparedRows:scfBuildProductionRows({orders:groupOrders,products,prodCats,prodShifts,prodShiftRules,stock,date,trips:globalThis.window?.__SCF_TRIPS||[],customers:globalThis.window?.__SCF_CUSTOMERS||[],prodActuals:prodActuals||{}}),[prodActuals,groupOrders,tripGroup,products,prodCats,prodShifts,prodShiftRules,stock,date,preparedRows,preparedDate,globalThis.window?.__SCF_TRIPS,globalThis.window?.__SCF_SHIFTS]);
  const prodOrder=Object.fromEntries(products.map((p,i)=>[p.id,i]));
  const sortByProdOrder=(a,b)=>scfProductionProductGroupRank(a)-scfProductionProductGroupRank(b)||(prodOrder[a.productId]??9999)-(prodOrder[b.productId]??9999);
  const timedRows=React.useMemo(()=>{const allocated=scfProductionAllocateStock(builtRows,stockByProductId,rules,stockClock);return builtRows.map(row=>{const item={...row,stockMetrics:allocated.get(row)};return {...item,display:scfProductionProductDisplay({...item,rows:[item]})};});},[builtRows,stock,rules,stockClock]);
  // V955: Tổng hợp SX chỉ tính thành phẩm; hàng hóa (bánh chưng, quẩy…) không hiện.
  const rows=timedRows.filter(r=>!r.goods&&scfProductionShiftMatches(r,shift)&&(workshop==='all'||scfProductionWorkshop(r.productName)===workshop));
  const unknownRule={id:'unknown',name:'Chưa xác định',group:'Chưa xác định',start:'',end:'',color:'#F1EFE8',textColor:'#5F5E5A'};
  const shiftGroups=[...rules,unknownRule].map(rule=>({rule,rows:rows.filter(r=>r.shift===rule.id).sort(sortByProdOrder)})).filter(g=>g.rows.length);
  const sumActualRows=list=>list.reduce((sum,r)=>sum+numFmt(readActualQty(r.prodDate,r.shift,r.productId)),0);
  const sumBadRows=list=>list.reduce((sum,r)=>sum+numFmt(readBadQty(r.prodDate,r.shift,r.productId)),0);
  const isInvalidActualRow=(prodDate,shiftId,productId)=>numFmt(readBadQty(prodDate,shiftId,productId))>numFmt(readActualQty(prodDate,shiftId,productId));
  const calcBadRate=(actualQty,badQty)=>numFmt(actualQty)>0?(numFmt(badQty)/numFmt(actualQty))*100:0;
  const fmtRate=rate=>((Math.round(numFmt(rate)*10)/10).toLocaleString('vi-VN'))+'%';
  const isBanhCuon=name=>/^(banh cuon|b cuon|banh pho cuon)(\s|$)/.test(normalizeLookupText(name).replace(/[^a-z0-9]+/g,' ').trim());
  const hasInvalidRows=list=>list.some(r=>isInvalidActualRow(r.prodDate,r.shift,r.productId));
  const majorGroupMap={};
  const majorGroupOrder=[];
  shiftGroups.forEach(g=>{
    const gName=g.rule.group||'Chưa xác định';
    const qtyProd=g.rows.reduce((sum,r)=>sum+numFmt(r.qtyProd),0);
    const qtyActual=sumActualRows(g.rows);
    const qtyBad=sumBadRows(g.rows);
    const badRate=calcBadRate(qtyActual,qtyBad);
    const hasInvalid=hasInvalidRows(g.rows);
    if(!majorGroupMap[gName]){
      majorGroupMap[gName]={
        name:gName,
        shifts:[],
        qtyProd:0,
        qtyActual:0,
        qtyBad:0,
        badRate:0,
        hasInvalid:false,
        rowCount:0,
        color:g.rule.color||'#EAF3DE',
        textColor:g.rule.textColor||'var(--pri3)'
      };
      majorGroupOrder.push(gName);
    }
    majorGroupMap[gName].shifts.push({...g,qtyProd,qtyActual,qtyBad,badRate,hasInvalid});
    majorGroupMap[gName].qtyProd+=qtyProd;
    majorGroupMap[gName].qtyActual+=qtyActual;
    majorGroupMap[gName].qtyBad+=qtyBad;
    majorGroupMap[gName].badRate=calcBadRate(majorGroupMap[gName].qtyActual,majorGroupMap[gName].qtyBad);
    majorGroupMap[gName].hasInvalid=majorGroupMap[gName].hasInvalid||hasInvalid;
    majorGroupMap[gName].rowCount+=g.rows.length;
  });
  const majorGroups=majorGroupOrder.map(name=>majorGroupMap[name]).filter(Boolean);

  const workshopLabel=workshop==='bun'?'Xưởng bún':workshop==='banh'?'Xưởng bánh':workshop==='bot'?'Xưởng bột gạo':workshop==='__none__'?'Chưa được cấp xưởng':'Cả xưởng';
  const selectedShiftChoices=scfProductionShiftChoices(rules,date,new Set(timedRows.map(row=>String(row.shift)))),selectedMultiIds=scfProductionShiftMultiIds(shift);
  const selectedShiftLabel=selectedMultiIds?scfProductionShiftMultiLabel(selectedMultiIds,selectedShiftChoices):selectedShiftChoices.find(choice=>choice.value===shift)?.label||'Chưa xác định';
  const tripGroupLabel=tripGroup==='dt'?'Điềm Thụy':tripGroup==='samsung'?'Samsung':'';
  const scopeLabel=workshopLabel+' · '+selectedShiftLabel+(tripGroupLabel?' · '+tripGroupLabel:'');
  const totalWeightKg=rows.reduce((sum,row)=>sum+(row.weightKg||0),0);
  const unknownWeightLines=rows.reduce((sum,row)=>sum+(row.unknownWeightLines||0),0);
  const mobileProductMap=new Map();
  shiftGroups.forEach(group=>group.rows.forEach(row=>{
    const key=JSON.stringify([String(row.productId),String(row.unit||'').trim().toLowerCase()]);
    if(!mobileProductMap.has(key))mobileProductMap.set(key,{key,productId:row.productId,productName:row.productName,unit:row.unit,goods:row.goods,qtyProd:0,rows:[]});
    const product=mobileProductMap.get(key);product.qtyProd+=row.qtyProd;product.rows.push(row);
  }));
  const mobileProducts=[...mobileProductMap.values()].sort(sortByProdOrder).map(product=>{const entry=stockByProductId.get(String(product.productId)),base=scfProductionStockMetrics(product,entry,date,shift,rules,stockClock);const valid=base.field&&product.rows.every(row=>row.stockMetrics?.stock!==null);const item={...product,stockMetrics:valid?{...base,stock:product.rows.reduce((sum,row)=>sum+row.stockMetrics.stock,0),needed:product.rows.reduce((sum,row)=>sum+row.stockMetrics.needed,0)}:base};return {...item,display:scfProductionProductDisplay(item),afternoon:base.field&&base.field!=='stockEvening'?scfProductionAfternoonSnapshot(entry,date,stockClock):null};});
  const familyWeights=[0,1,2].map(rank=>({rank,label:['BÚN','PHỞ','B.cuốn'][rank],kg:rows.filter(row=>scfProductionProductGroupRank(row)===rank).reduce((sum,row)=>sum+(row.weightKg||0),0)}));
  const stockLabels=new Set(mobileProducts.filter(p=>p.stockMetrics.field).map(p=>p.stockMetrics.label));
  const stockColumnLabel=stockLabels.size>1?'Tồn sử dụng':mobileProducts.find(p=>p.stockMetrics.field)?.stockMetrics.label||'Tồn';
  const stockQtyText=value=>value===null?'—':Number(value).toLocaleString('vi-VN',{maximumFractionDigits:3});
  // V997: giao diện điện thoại mới. Chọn 1 ca nhỏ → danh sách dọc (Đặt · Tồn · Cần SX · Mã), bấm dòng xem mã lẻ / nguồn đơn;
  // nút Ca tiếp hiện thêm ca kế tiếp bên dưới. Chọn "cả ca" / Tất cả CA → bảng ngang theo ca nhỏ, bấm đầu cột để xem riêng ca đó.
  const presentShifts=new Set(timedRows.map(row=>String(row.shift)));
  const shiftChoices=scfProductionShiftChoices(rules,date,presentShifts);
  // Ca đang chọn không còn trong danh sách của ngày này (vd đổi sang ngày trước khi tách ca) → về cả nhóm ca.
  const shiftChoiceKey=shiftChoices.map(choice=>choice.value).join('|');
  useEffect(()=>{if(shiftChoices.some(choice=>choice.value===shift))return;{const ids=scfProductionShiftMultiIds(shift);if(ids&&ids.length>1&&ids.every(id=>shiftChoices.some(choice=>choice.value===id)))return;}const rule=rules.find(item=>String(item.id)===String(shift)),group=normalizeLookupText(rule?.group||'');setShift(group==='ca dem'?'__group_night':group==='ca chieu'?'__group_afternoon':'all');},[shift,shiftChoiceKey]);
  const singleRule=rules.find(rule=>String(rule.id)===String(shift))||null;
  const shiftOrder=shiftChoices.filter(choice=>!choice.major&&choice.value!=='all').map(choice=>choice.value);
  const nextShiftIds=singleRule?shiftOrder.slice(shiftOrder.indexOf(String(singleRule.id))+1):[];
  const rowsForShift=id=>timedRows.filter(row=>!row.goods&&String(row.shift)===String(id)&&(workshop==='all'||scfProductionWorkshop(row.productName)===workshop)).sort(sortByProdOrder);
  const v997Num=value=>value===null||value===undefined?'—':Number(value)?Number(value).toLocaleString('vi-VN',{maximumFractionDigits:2}):'–';
  const v997Qty=row=>row.display?.pac?row.display.qty:row.qtyProd;
  const v997Stock=row=>row.display?.pac?row.display.stock:row.stockMetrics?.stock;
  const v997Need=row=>{const value=row.display?.pac?row.display.needed:row.stockMetrics?.needed;return value===null||value===undefined?v997Qty(row):value;};
  const v997OddCount=row=>Object.values(row.oddCodes||{}).reduce((sum,count)=>sum+count,0);
  const v997CodeText=row=>row.display?.pac?v997Num(row.qtyProd)+' PAC':!row.pack?'—':(row.fullCodes||0)+(v997OddCount(row)?' + '+v997OddCount(row)+' lẻ':'');
  const v997Area=rule=>rule?.splitArea?'area-'+rule.splitArea:'';
  /* V1004: phần mã chẵn + mã lẻ dùng chung cho bảng 1 ca và bảng cả ca */
  const v997CodeParts=row=>row.display?.pac?[h('div',{key:'pac'},h('b',null,v997Num(row.qtyProd)+' PAC'))]:[
    h('div',{key:'full'},h('b',null,(row.fullCodes||0)+' mã chẵn'),' ('+(row.pack?row.pack+' kg/mã':'chưa có quy cách')+')'),
    h('div',{key:'odd',className:'prod-v997-odd'},h('span',{className:'o'},'Mã lẻ: '),Object.keys(row.oddCodes||{}).length?Object.entries(row.oddCodes||{}).sort((a,b)=>Number(a[0])-Number(b[0])).map(([odd,count])=>h('span',{key:odd,className:'pill'},count+' mã '+Number(odd).toLocaleString('vi-VN')+' kg')):h('span',null,'Không có mã lẻ'))];
  const subShiftBlock=(rule,list,badge)=>{
    const kg=list.reduce((sum,row)=>sum+(row.weightKg||0),0),codes=list.reduce((sum,row)=>sum+(row.display?.pac?0:(row.fullCodes||0)+v997OddCount(row)),0);
    const total=key=>list.reduce((sum,row)=>sum+(numFmt(key(row))||0),0);
    return h('div',{key:'blk-'+rule.id,className:'prod-v997-block'},
      badge&&h('span',{className:'prod-v997-badge'},badge),
      h('table',{className:'prod-v997-table',style:{'--ncols':4}},
        h('thead',null,
          h('tr',{className:'prod-v997-head '+v997Area(rule)},h('th',{colSpan:3},scfProductionShortShiftName(rule.name)),h('th',{colSpan:2,className:'r'},(showShiftWeight?v997Num(kg)+' kg · ':'')+codes+' mã')),
          h('tr',{className:'prod-v997-cols'},h('th',{className:'l'},'Sản phẩm'),h('th',null,'Đặt'),h('th',null,'Tồn'),h('th',null,'Cần SX'),h('th',null,'Mã'))),
        h('tbody',null,list.flatMap(row=>{
          const key=actualKey(row.prodDate,row.shift,row.productId),open=openOrderRows.has('v997|'+key);
          const out=[h('tr',{key,className:'prod-v997-row'+(isBanhCuon(row.productName)?' yellow':'')+(open?' open':'')},
            h('td',{className:'p',role:'button',tabIndex:0,'aria-expanded':open,onClick:()=>toggleOrderRow('v997|'+key)},scfProductionShortProductName(row.productName),h('span',{className:'chev','aria-hidden':true},open?' ▲':' ▼')),
            h('td',{className:'n'},v997Num(v997Qty(row))),h('td',{className:'n st'},v997Num(v997Stock(row))),h('td',{className:'n need'},v997Num(v997Need(row))),h('td',{className:'n'},v997CodeText(row)))];
          if(open)out.push(h('tr',{key:key+'|d',className:'prod-v997-detail'},h('td',{colSpan:5},
            ...v997CodeParts(row),
            row.unknownCodes>0&&h('div',{className:'production-mobile-error'},row.unknownCodes+' dòng chưa có quy cách/khối lượng, chưa tính mã.'),
            showSourceOrders&&h('details',{className:'production-source-section'},h('summary',null,h('span',null,'Xem nguồn đơn ('+[...new Set(row.orders)].length+')'),h('i',{className:'ti ti-chevron-down','aria-hidden':true})),(row.parts||[row]).flatMap(part=>[row.parts&&h('small',{key:'part-'+part.shift,className:'prod-v997-part'},scfProductionShortShiftName(part.shiftName)),...sourceRanks.sort(part.orders).map(id=>sourceControl(part,id))])))));
          return out;
        })),
        // V999: dòng TỔNG (tổng kg) theo quyền Xem tổng khối lượng ca, giống ô Tổng phía trên.
        showTotalRow&&h('tfoot',null,h('tr',null,h('td',null,'TỔNG'),h('td',{className:'n'},v997Num(total(v997Qty))),h('td',{className:'n'},v997Num(total(v997Stock))),h('td',{className:'n'},v997Num(total(v997Need))),h('td',{className:'n'},codes+' mã')))));
  };
  const v997ColLabel=rule=>{const name=scfProductionShortShiftName(rule.name),m=name.match(/sớm\s+(\S+)\s*\(([^)]+)\)/i);if(m)return [m[1],m[2]];const parts=name.split(/\s+/);return [parts[0],parts.slice(1).join(' ')];};
  const groupTable=(groupName,list)=>{
    const groupRules=rules.filter(rule=>list.some(row=>String(row.shift)===String(rule.id)));
    const productKeys=[...new Map(list.map(row=>[String(row.productId)+'|'+String(row.unit||'').toLowerCase(),row])).entries()].sort((a,b)=>sortByProdOrder(a[1],b[1]));
    const cell=(rows,fn)=>rows.reduce((sum,row)=>sum+(numFmt(fn(row))||0),0);
    // V1054: cột Tồn hiện đúng số tồn đã nhập (vd 70 kg), không bị giới hạn bằng SL đặt. Cần SX vẫn = Đặt − Tồn (tối thiểu 0).
    const actualStock=productRows=>{
      const known=productRows.filter(row=>row.stockMetrics?.available!==undefined&&row.stockMetrics?.available!==null);
      if(!known.length)return cell(productRows,v997Stock);
      const top=known.reduce((best,row)=>numFmt(row.stockMetrics.available)>numFmt(best.stockMetrics.available)?row:best,known[0]);
      const available=numFmt(top.stockMetrics.available);
      if(!top.display?.pac)return available;
      const factor=numFmt(top.qtyProd)>0&&top.display.qty!==null&&top.display.qty!==undefined?numFmt(top.display.qty)/numFmt(top.qtyProd):null;
      return factor===null?cell(productRows,v997Stock):Number((available*factor).toFixed(6));
    };
    const productStockTotal=()=>productKeys.reduce((sum,[key])=>sum+actualStock(list.filter(row=>String(row.productId)+'|'+String(row.unit||'').toLowerCase()===key)),0);
    const narrow=groupRules.length>3;
    return h('div',{key:'grp-'+groupName,className:'prod-v997-block'},h('table',{className:'prod-v997-table prod-v997-grid'+(narrow?' narrow':''),style:{'--ncols':groupRules.length+3}},
      // V1051: cột cố định (SP + các ca + Tổng + Tồn + Cần SX) để điện thoại thấy đủ cột Cần SX và dòng TỔNG.
      h('colgroup',null,h('col',{className:'c-sp'}),groupRules.map(rule=>h('col',{key:rule.id})),h('col',null),h('col',null),h('col',null)),
      h('thead',null,
        h('tr',{className:'prod-v997-title'},h('th',{colSpan:groupRules.length+4},String(groupName).toUpperCase()+' · '+workshopLabel)),
        // V1050: dòng tổng 3 loại BÚN · PHỞ · BÁNH CUỐN của riêng ca này, đặt trước bảng chi tiết (theo quyền xem tổng theo loại).
        showFamilyWeight&&h('tr',{className:'prod-v997-family'},h('th',{colSpan:groupRules.length+4},h('span',{className:'lbl'},'Tổng '+String(groupName).toLowerCase().replace(/^ca\s+/,'')+':'),
          ...[0,1,2].map(rank=>h('span',{key:rank,className:'fam'},['BÚN','PHỞ','B.cuốn'][rank]+' ',h('b',null,stockQtyText(list.filter(row=>scfProductionProductGroupRank(row)===rank).reduce((sum,row)=>sum+(row.weightKg||0),0))),rank<2?' ·':' kg')))),
        h('tr',{className:'prod-v997-cols'},h('th',{className:'l'},'SP'),groupRules.map(rule=>{const [a,b]=v997ColLabel(rule);return h('th',{key:rule.id,className:v997Area(rule)+' pick',role:'button',tabIndex:0,title:'Xem riêng '+rule.name,onClick:()=>setShift(rule.id)},a,h('br'),b);}),h('th',{className:'sum'},'Tổng'),h('th',null,'Tồn'),h('th',{className:'need'},'Cần',h('br'),'SX'))),
      h('tbody',null,productKeys.flatMap(([key,sample])=>{
        const productRows=list.filter(row=>String(row.productId)+'|'+String(row.unit||'').toLowerCase()===key);
        // V1004: bấm dòng sản phẩm ở bảng cả ca → xem mã chẵn/mã lẻ từng ca + nguồn đơn
        const openKey='v997g|'+groupName+'|'+key,open=openOrderRows.has(openKey);
        const out=[h('tr',{key,className:'prod-v997-row'+(isBanhCuon(sample.productName)?' yellow':'')+(open?' open':'')},h('td',{className:'p',role:'button',tabIndex:0,'aria-expanded':open,onClick:()=>toggleOrderRow(openKey)},scfProductionShortProductName(sample.productName),h('span',{className:'chev','aria-hidden':true},open?' ▲':' ▼')),
          groupRules.map(rule=>{const value=cell(productRows.filter(row=>String(row.shift)===String(rule.id)),v997Qty);return h('td',{key:rule.id,className:'n'+(value?'':' z')},v997Num(value));}),
          h('td',{className:'n sum'},v997Num(cell(productRows,v997Qty))),h('td',{className:'n st'},v997Num(actualStock(productRows))),h('td',{className:'n need'},v997Num(cell(productRows,v997Need))))];
        if(open)out.push(h('tr',{key:key+'|d',className:'prod-v997-detail'},h('td',{colSpan:groupRules.length+4},
          groupRules.map(rule=>{const parts=productRows.filter(row=>String(row.shift)===String(rule.id));if(!parts.length)return null;
            return h('div',{key:rule.id,className:'prod-v997-gpart '+v997Area(rule)},h('small',{className:'prod-v997-part'},scfProductionShortShiftName(rule.name)+' · Đặt '+v997Num(cell(parts,v997Qty))+parts.map(part=>part.display?.pac?' · '+v997Num(part.qtyProd)+' PAC':part.pack?' · '+(part.fullCodes||0)+' mã chẵn'+(v997OddCount(part)?' + '+v997OddCount(part)+' lẻ':''):'').join('')),
              ...parts.flatMap(part=>[...v997CodeParts(part),part.unknownCodes>0&&h('div',{key:'unk',className:'production-mobile-error'},part.unknownCodes+' dòng chưa có quy cách/khối lượng, chưa tính mã.')]),
              showSourceOrders&&h('details',{className:'production-source-section'},h('summary',null,h('span',null,'Xem nguồn đơn ('+[...new Set(parts.flatMap(part=>part.orders||[]))].length+')'),h('i',{className:'ti ti-chevron-down','aria-hidden':true})),parts.flatMap(part=>sourceRanks.sort(part.orders).map(id=>sourceControl(part,id)))));
          }))));
        return out;
      })),
      showTotalRow&&h('tfoot',null,h('tr',null,h('td',null,'TỔNG'),groupRules.map(rule=>h('td',{key:rule.id,className:'n'},v997Num(cell(list.filter(row=>String(row.shift)===String(rule.id)),v997Qty)))),h('td',{className:'n'},v997Num(cell(list,v997Qty))),h('td',{className:'n'},v997Num(productStockTotal())),h('td',{className:'n'},v997Num(cell(list,v997Need)))))));
  };
  const v997Groups=[...new Map(rows.map(row=>[String(row.shiftGroup||row.rule?.group||'Chưa xác định'),true])).keys()];
  /* V1003: bỏ qua ca không có đơn → bấm Ca tiếp là ra ngay số liệu ca kế tiếp có đơn */
  const nextWithRows=nextShiftIds.filter(id=>rowsForShift(id).length);
  const nextVisible=nextWithRows.slice(0,nextCount);
  const nextAvailable=nextWithRows[nextCount];
  // V1001: gộp các ca đã tích: cộng SL, tồn, cần SX, mã chẵn / mã lẻ theo sản phẩm; nguồn đơn xem theo từng ca.
  const multiIds=scfProductionShiftMultiIds(shift);
  const mergedRows=multiIds?[...rows.reduce((map,row)=>{const key=String(row.productId)+'|'+String(row.unit||'').toLowerCase();if(!map.has(key))map.set(key,[]);map.get(key).push(row);return map;},new Map()).values()].map(parts=>{
    const first=parts[0],sum=fn=>parts.reduce((total,part)=>total+(numFmt(fn(part))||0),0),pac=parts.some(part=>part.display?.pac);
    const oddCodes={};parts.forEach(part=>Object.entries(part.oddCodes||{}).forEach(([kg,count])=>{oddCodes[kg]=(oddCodes[kg]||0)+count;}));
    const stockKnown=parts.every(part=>part.stockMetrics?.stock!==null&&part.stockMetrics?.stock!==undefined);
    return {...first,shift:'__multi',shiftName:'Gộp ca',parts,qtyProd:sum(part=>part.qtyProd),weightKg:sum(part=>part.weightKg),fullCodes:sum(part=>part.fullCodes),unknownCodes:sum(part=>part.unknownCodes),oddCodes,orders:[...new Set(parts.flatMap(part=>part.orders||[]))],
      stockMetrics:{...(first.stockMetrics||{}),stock:stockKnown?sum(part=>part.stockMetrics.stock):null,needed:sum(part=>part.stockMetrics?.needed??part.qtyProd)},
      display:pac?{pac:true,qty:parts.some(part=>part.display?.qty===null)?null:sum(part=>part.display?.qty),stock:sum(part=>part.display?.stock),needed:sum(part=>part.display?.needed??part.display?.qty)}:{pac:false}};
  }).sort(sortByProdOrder):[];
  const v997Content=multiIds?[subShiftBlock({id:'__multi',name:scfProductionShiftMultiLabel(multiIds,shiftChoices)},mergedRows)]
    :singleRule
    ?[subShiftBlock(singleRule,rows.slice().sort(sortByProdOrder)),
      ...nextVisible.map((id,index)=>subShiftBlock(rules.find(rule=>String(rule.id)===id),rowsForShift(id),'CA TIẾP '+(index+1))),
      nextCount>0&&h('div',{key:'more',className:'prod-v997-more'},nextAvailable&&h('button',{type:'button','data-scf-action':'view',onClick:()=>setNextCount(count=>count+1)},'+ Ca tiếp nữa: '+scfProductionShortShiftName(rules.find(rule=>String(rule.id)===nextAvailable)?.name)+' ▸'),h('button',{type:'button','data-scf-action':'view',onClick:()=>setNextCount(0)},'Ẩn ca tiếp'))]
    :v997Groups.map(group=>groupTable(group,rows.filter(row=>String(row.shiftGroup||row.rule?.group||'Chưa xác định')===group)));
  const printSummary=()=>{
    if(!rows.length)return;
    const html=scfProductionSummaryPrintHtml(shiftGroups,date,scopeLabel,readActualQty,readBadQty);
    if(window.scfShouldUsePrintAgent?.()){
      window.scfQueueA4Print(html,{title:'Đơn sản xuất tổng · '+date+' · '+workshopLabel+(tripGroupLabel?' · '+tripGroupLabel:'')}).then(()=>window.showToast('Đã gửi đơn sản xuất tổng tới máy in.','success')).catch(error=>window.showToast(error?.message||'Chưa in được đơn sản xuất.','error'));return;
    }
    const popup=window.open('','_blank','width=1100,height=800');
    if(!popup){window.showToast('Cho phép cửa sổ in để in đơn sản xuất tổng.','warn');return;}
    popup.document.write(html);popup.document.close();popup.onload=()=>popup.print();
  };
  return h('div',{className:'production-summary-screen',ref:landscapeRef},
    /* V1026: máy tính (khung rộng ≥ 1100px: toàn màn hình, ô chia 2×1) — phần lọc (kèm chữ Tổng hợp sản xuất, Chốt cuối ca) bên trái, bảng tổng hợp bên phải; điện thoại giữ thứ tự cũ (lọc trên, bảng dưới). */
    h('div',{className:'production-summary-layout'},
    h('div',{className:'production-summary-side'},
    h('div',{className:'ptitle production-summary-title'},h('span',null,h('i',{className:'ti ti-clipboard-list',style:{fontSize:20}}),'Tổng hợp sản xuất'),onOpenClosing&&h('button',{type:'button',className:'bp','data-scf-action':'view',onClick:()=>onOpenClosing({workshop:['banh','bot'].includes(workshop)?workshop:'bun'})},'Chốt cuối ca')),
    h('div',{className:'card production-summary-filters',style:{marginBottom:'1.25rem'}},
      h('div',{className:'g3'},
        h(F,{label:'Ngày – ca sản xuất'},h('div',{className:'production-date-shift','aria-label':'Lọc ngày và ca sản xuất'},
        h('div',{className:'production-date-stepper'},
          h('button',{type:'button',className:'production-date-step','data-scf-action':'view','aria-label':'Lùi 1 ngày',title:'Lùi 1 ngày',disabled:snapshotReadOnly||!date,onClick:()=>setDate(d=>scfProductionShiftDate(d,-1))},'«'),
          h('input',{type:'date','aria-label':'Ngày sản xuất',disabled:snapshotReadOnly,value:toIsoDate(date),onChange:e=>setDate(vnDateFromISO(e.target.value)||''),placeholder:'DD/MM/YYYY'}),
          h('button',{type:'button',className:'production-date-step','data-scf-action':'view','aria-label':'Tiến 1 ngày',title:'Tiến 1 ngày',disabled:snapshotReadOnly||!date,onClick:()=>setDate(d=>scfProductionShiftDate(d,1))},'»'),h(ProductionLandscapeButton,{targetRef:landscapeRef})),
        h('div',{className:'production-shift-row'},h(ProductionShiftFilter,{value:shift,rules,onChange:setShift,date,present:presentShifts}),h(ProductionShiftNextButton,{value:shift,rules,date,present:presentShifts,onChange:setShift,disabled:snapshotReadOnly}),singleRule&&nextShiftIds.some(id=>rowsForShift(id).length)&&h('button',{type:'button',className:'production-next-shift'+(nextCount?' on':''),'data-scf-action':'view','aria-pressed':nextCount>0,'aria-label':nextCount?'Ẩn ca tiếp':'Hiện ca tiếp',onClick:()=>setNextCount(count=>count?0:1)},nextCount?'Ca tiếp ✓':'Ca tiếp ▸')))),
        /* V954: bỏ chữ Xưởng sản xuất */h('div',{className:'fl production-workshop-field'},h('label',{className:'production-workshop-spacer','aria-hidden':true},'\u00a0'),h('div',{className:'production-workshop-print'},canTripGroup&&h(ProductionTripGroupSwitch,{value:tripGroup,onChange:changeTripGroup}),allowedWorkshops.length?h(ProductionWorkshopSwitch,{options:allowedWorkshops,value:workshop,onChange:changeWorkshop}):h('span',{className:'trip-summary-group-toggle production-cycle-toggle production-workshop-toggle off','aria-label':'Chưa được cấp xưởng nào'},h('span',{className:'knob'}),h('span',null,'Chưa cấp xưởng')),h('button',{type:'button',className:'bp production-mobile-print','data-scf-action':'view','aria-label':'In đơn sản xuất tổng',title:'In đơn sản xuất tổng',disabled:!rows.length,onClick:printSummary},h('i',{className:'ti ti-printer'}))))

      )
    ),
    h('button',{type:'button',className:'bp production-summary-print','data-scf-action':'view',disabled:!rows.length,onClick:printSummary},h('i',{className:'ti ti-printer'}),' In đơn sản xuất tổng')),
    h('div',{className:'production-summary-main'},
    rows.length>0&&h('div',{className:'production-mobile-only production-unified-summary prod-v997'},
      h('div',{className:'production-mobile-scope'},h('b',null,scopeLabel),(showFamilyWeight||showShiftWeight)&&h('span',{className:'production-scope-right'},
        // V1049: tổng 3 loại của tất cả ca nằm bên trái ô Tổng (thay cho dải riêng bên dưới).
        showFamilyWeight&&h('span',{className:'production-family-weights production-family-inline','aria-label':'Khối lượng theo loại sản phẩm'},...familyWeights.map(family=>h('span',{key:family.rank},family.label+' ',h('b',null,stockQtyText(family.kg)),family.rank===2&&!showShiftWeight?' kg':''))),
        showShiftWeight&&h('strong',{className:'production-scope-weight','aria-label':unknownWeightLines?'Tổng khối lượng đã quy đổi, còn dòng thiếu quy cách':'Tổng khối lượng quy đổi'},(unknownWeightLines?'Đã quy đổi: ':'Tổng: ')+totalWeightKg.toLocaleString('vi-VN',{maximumFractionDigits:3})+' kg'))),
      (showShiftWeight||showFamilyWeight)&&unknownWeightLines>0&&h('small',{className:'production-weight-warning',role:'status'},unknownWeightLines+' dòng chưa có khối lượng quy đổi. Cần khai báo kg/đơn vị trong danh mục sản phẩm để tính đủ tổng.'),
      ...v997Content,
      tripGroupLabel&&h('small',{className:'production-mobile-footnote production-trip-group-note'},'Đang xem riêng nhóm '+tripGroupLabel+': chỉ tính đơn thuộc chuyến '+tripGroupLabel+' (đơn chưa xếp chuyến tính theo khu vực địa điểm). Tồn được trừ vào nhóm đang xem.'),
      h('small',{className:'production-mobile-footnote'},'Tồn = số tồn đã nhập. SL cần SX = SL đặt − Tồn (tối thiểu 0). Đêm lấy tồn 1h. Chiều lấy tồn 9h; sau 13h, nếu đã cập nhật thì thay bằng tồn 13h cùng ngày. Không cộng tồn 9h và 13h. Phân bổ cho Sớm trước, Muộn chỉ dùng phần còn lại. Mã lẻ tính từng dòng đơn.')
    ),
    rows.length===0?h('div',{style:{textAlign:'center',padding:'3rem',color:'var(--tx2)',background:'#fff',borderRadius:'var(--rl)',border:'.5px solid var(--bd)'}},
      h('i',{className:'ti ti-clipboard-x',style:{fontSize:56,display:'block',marginBottom:'1rem',color:'var(--pri2)'}}),
      'Không có dữ liệu sản xuất cho ngày '+date+(tripGroupLabel?' · nhóm '+tripGroupLabel:'')
    ):h('div',{className:'production-desktop-only production-summary-legacy'},
      h('div',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))',gap:'1rem',marginBottom:'1.25rem'}},
        majorGroups.map(g=>h('div',{key:'sum_'+g.name,className:'card',style:{padding:'1rem',border:`1px solid ${g.hasInvalid?'#FCA5A5':g.color}`,boxShadow:'none',background:'linear-gradient(180deg,#fff,rgba(255,255,255,.96))'}},
          h('div',{style:{display:'flex',justifyContent:'space-between',gap:12,alignItems:'flex-start'}},
            h('div',null,
              h('div',{style:{fontSize:12,fontWeight:700,textTransform:'uppercase',letterSpacing:'.04em',color:g.textColor}},g.name),
              h('div',{style:{fontSize:12,color:g.hasInvalid?'#B91C1C':'var(--tx2)',marginTop:4}},g.hasInvalid?'Có dòng nhập lỗi cần kiểm tra':g.shifts.length+' ca nhỏ · '+g.rowCount+' dòng')
            ),
            h('div',{style:{padding:'4px 10px',borderRadius:999,background:g.color,color:g.textColor,fontSize:12,fontWeight:600}},g.shifts.map(s=>s.rule.name.replace((g.name||'')+' ','')).join(' • '))
          ),
          h('div',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:10,marginTop:'1rem'}},
            h('div',{style:{padding:'10px 12px',borderRadius:'var(--r)',background:'var(--bg)'}},
              h('div',{style:{fontSize:11,color:'var(--tx2)',marginBottom:4}},'Tổng SL đặt'),
              h('div',{style:{fontSize:24,fontWeight:700,color:'var(--pri3)'}},g.qtyProd.toLocaleString())
            ),
            h('div',{style:{padding:'10px 12px',borderRadius:'var(--r)',background:'#F8FBF9'}},
              h('div',{style:{fontSize:11,color:'var(--tx2)',marginBottom:4}},'Tổng SL SX ĐẠT'),
              h('div',{style:{fontSize:24,fontWeight:700,color:'var(--pri)'}},g.qtyActual.toLocaleString())
            ),
            h('div',{style:{padding:'10px 12px',borderRadius:'var(--r)',background:'#FFF7ED'}},
              h('div',{style:{fontSize:11,color:'var(--tx2)',marginBottom:4}},'Tổng hàng lỗi'),
              h('div',{style:{fontSize:24,fontWeight:700,color:'#C2410C'}},g.qtyBad.toLocaleString())
            ),
            h('div',{style:{padding:'10px 12px',borderRadius:'var(--r)',background:'#EFF6FF'}},
              h('div',{style:{fontSize:11,color:'var(--tx2)',marginBottom:4}},'Tỷ lệ lỗi'),
              h('div',{style:{fontSize:24,fontWeight:700,color:g.hasInvalid?'#B91C1C':'#1D4ED8'}},fmtRate(g.badRate))
            )
          )
        ))
      ),
      h('div',{style:{display:'grid',gap:'1.25rem'}},
        majorGroups.map(g=>h('div',{key:g.name,className:'card',style:{padding:'1rem',overflow:'hidden'}},
          h('div',{style:{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap',marginBottom:'1rem'}},
            h('div',{style:{display:'flex',alignItems:'center',gap:10}},
              h('div',{style:{width:14,height:14,borderRadius:'50%',background:g.textColor}}),
              h('div',null,
                h('div',{style:{fontSize:22,fontWeight:700,color:'var(--pri3)',lineHeight:1.1}},g.name),
                h('div',{style:{fontSize:12,color:'var(--tx2)',marginTop:4}},'Gồm '+g.shifts.length+' ca nhỏ')
              )
            ),
            h('div',{style:{display:'flex',gap:8,flexWrap:'wrap'}},
              h('div',{style:{padding:'8px 12px',borderRadius:'var(--r)',background:'var(--bg)',minWidth:120}},
                h('div',{style:{fontSize:11,color:'var(--tx2)'}},'SL đặt ca lớn'),
                h('div',{style:{fontSize:18,fontWeight:700,color:'var(--pri3)'}},g.qtyProd.toLocaleString())
              ),
              h('div',{style:{padding:'8px 12px',borderRadius:'var(--r)',background:'#F8FBF9',minWidth:120}},
                h('div',{style:{fontSize:11,color:'var(--tx2)'}},'SL SX ĐẠT ca lớn'),
                h('div',{style:{fontSize:18,fontWeight:700,color:'var(--pri)'}},g.qtyActual.toLocaleString())
              ),
              h('div',{style:{padding:'8px 12px',borderRadius:'var(--r)',background:'#FFF7ED',minWidth:120}},
                h('div',{style:{fontSize:11,color:'var(--tx2)'}},'Hàng lỗi ca lớn'),
                h('div',{style:{fontSize:18,fontWeight:700,color:'#C2410C'}},g.qtyBad.toLocaleString())
              ),
              h('div',{style:{padding:'8px 12px',borderRadius:'var(--r)',background:'#EFF6FF',minWidth:120}},
                h('div',{style:{fontSize:11,color:'var(--tx2)'}},'Tỷ lệ lỗi ca lớn'),
                h('div',{style:{fontSize:18,fontWeight:700,color:g.hasInvalid?'#B91C1C':'#1D4ED8'}},fmtRate(g.badRate))
              )
            )
          ),
          h('div',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(260px,1fr))',gap:'1rem'}},
            g.shifts.map(({rule,rows:groupRows,qtyProd,qtyActual,qtyBad,badRate,hasInvalid})=>h('div',{key:rule.id,style:{border:`1px solid ${hasInvalid?'#FCA5A5':(rule.color||'var(--bd)')}`,borderRadius:'var(--rl)',overflow:'hidden',background:'#fff'}},
              h('div',{style:{padding:'12px 14px',background:rule.color||'#F8FBF9',borderBottom:'.5px solid var(--bd)'}},
                h('div',{style:{display:'flex',justifyContent:'space-between',alignItems:'flex-start',gap:8,flexWrap:'wrap'}},
                  h('div',null,
                    h('div',{style:{fontSize:20,fontWeight:700,color:rule.textColor||'var(--pri3)',lineHeight:1.1}},rule.name),
                    h('div',{style:{fontSize:12,color:hasInvalid?'#B91C1C':'var(--tx2)',marginTop:4}},hasInvalid?'SL lỗi đang lớn hơn SL SX ở một số dòng':((rule.start&&rule.end?rule.start+' - '+rule.end+' · ':'')+groupRows.length+' sản phẩm'))
                  ),
                  h('div',{style:{display:'flex',flexWrap:'wrap',gap:8,justifyContent:'flex-end',marginLeft:'auto'}},
                    h('div',{style:{minWidth:80,padding:'6px 8px',borderRadius:'var(--r)',background:'rgba(255,255,255,.75)',textAlign:'center'}},
                      h('div',{style:{fontSize:11,color:'var(--tx2)'}},'SL đặt'),
                      h('div',{style:{fontSize:18,fontWeight:700,color:'var(--pri3)'}},qtyProd.toLocaleString())
                    ),
                    h('div',{style:{minWidth:80,padding:'6px 8px',borderRadius:'var(--r)',background:'rgba(255,255,255,.75)',textAlign:'center'}},
                      h('div',{style:{fontSize:11,color:'var(--tx2)'}},'SL SX ĐẠT'),
                      h('div',{style:{fontSize:18,fontWeight:700,color:'var(--pri)'}},qtyActual.toLocaleString())
                    ),
                    h('div',{style:{minWidth:80,padding:'6px 8px',borderRadius:'var(--r)',background:'#FFF7ED',textAlign:'center'}},
                      h('div',{style:{fontSize:11,color:'var(--tx2)'}},'Hàng lỗi'),
                      h('div',{style:{fontSize:18,fontWeight:700,color:'#C2410C'}},qtyBad.toLocaleString())
                    ),
                    h('div',{style:{minWidth:80,padding:'6px 8px',borderRadius:'var(--r)',background:'#EFF6FF',textAlign:'center'}},
                      h('div',{style:{fontSize:11,color:'var(--tx2)'}},'Tỷ lệ lỗi'),
                      h('div',{style:{fontSize:18,fontWeight:700,color:hasInvalid?'#B91C1C':'#1D4ED8'}},fmtRate(badRate))
                    )
                  )
                )
              ),
              h('div',{className:'tw production-summary-table'},
                h('table',null,
                  h('thead',null,h('tr',null,...['Sản phẩm','ĐVT','SL Đặt',...(stockFieldForShift(rule)?[stockFieldForShift(rule)==='stockEvening'?'Tồn 1h':'Tồn 9h']:[]),'SL SX ĐẠT','SL hàng lỗi','Tỷ lệ lỗi','Đơn hàng'].map(c=>h('th',{key:c,title:c.startsWith('Tồn ')?'Số tồn theo ngày sản xuất trong mục Tồn kho':undefined},c)))),
                  h('tbody',null,groupRows.map((r,i)=>{
                    const rowInvalid=isInvalidActualRow(r.prodDate,r.shift,r.productId);
                    const rowActualQty=numFmt(readActualQty(r.prodDate,r.shift,r.productId));
                    const rowBadQty=numFmt(readBadQty(r.prodDate,r.shift,r.productId));
                    const rowBadRate=calcBadRate(rowActualQty,rowBadQty);
                    const orderRowKey=[r.prodDate,r.shift,r.productId].join('|');
                    const orderIds=sourceRanks.sort(r.orders);
                    const ordersOpen=showSourceOrders&&openOrderRows.has(orderRowKey);
                    return h('tr',{key:i,className:rowInvalid?'production-summary-invalid':isBanhCuon(r.productName)?'production-summary-banh-cuon':undefined},
                    h('td',null,h('div',{style:{fontWeight:500}},r.productName)),
                    h('td',null,h('span',{className:'badge',style:{background:rule.color||'#EAF3DE',color:rule.textColor||'#3B6D11'}},r.unit)),
                    h('td',null,h('span',{style:{fontSize:16,fontWeight:600,color:'var(--pri)'}},r.qtyProd.toLocaleString())),
                    stockFieldForShift(rule)&&h('td',{className:'production-summary-stock',title:'Số tồn theo ngày sản xuất trong mục Tồn kho'},(rule.splitParentId?numFmt(r.stockMetrics?.stock||0):numFmt(scfStockOnDate(stockByProductId.get(String(r.productId)),r.prodDate||date)?.[stockFieldForShift(rule)]||0)).toLocaleString('vi-VN')),
                    h('td',null,readActualQty(r.prodDate,r.shift,r.productId)===''?'—':numFmt(readActualQty(r.prodDate,r.shift,r.productId)).toLocaleString('vi-VN')),
                    h('td',null,readBadQty(r.prodDate,r.shift,r.productId)===''?'—':numFmt(readBadQty(r.prodDate,r.shift,r.productId)).toLocaleString('vi-VN')),
                    h('td',null,h('div',{style:{fontSize:16,fontWeight:700,color:rowInvalid?'#B91C1C':'#1D4ED8'}},fmtRate(rowBadRate))),
                    h('td',null,
                      showSourceOrders&&h('button',{
                        type:'button',
                        onClick:()=>toggleOrderRow(orderRowKey),
                        'aria-expanded':ordersOpen,
                        title:ordersOpen?'Ẩn danh sách đơn hàng':'Xem danh sách đơn hàng',
                        style:{display:'inline-flex',alignItems:'center',gap:5,padding:'5px 8px',border:'1px solid var(--bd)',borderRadius:'var(--r)',background:ordersOpen?'var(--bg2)':'#fff',color:'var(--pri)',fontSize:11,fontWeight:600,whiteSpace:'nowrap',cursor:'pointer'}
                      },h('i',{className:'ti '+(ordersOpen?'ti-eye-off':'ti-eye'),style:{fontSize:13}}),(ordersOpen?'Ẩn':'Xem')+' ('+orderIds.length+')'),
                      ordersOpen&&h('div',{className:'production-summary-orders'},
                        orderIds.map(id=>sourceControl(r,id))
                      )
                    )
                  )}))
                )
              )
            ))
          )
        ))
      )
    )
    )));
}

/* ─── Đơn sản xuất ─── */
function ProdOrderForm({po,products,currentUser,onSave,onClose}){
  const[f,sf]=useState(po?{...po}:{shift:'day',date:fmtDate(),status:'planning',note:'',lines:[]});
  const s=(k,v)=>sf(p=>({...p,[k]:v}));
  const addLine=()=>sf(p=>({...p,lines:[...p.lines,{id:uid(),productId:'',productName:'',unit:'',qtyRequired:0,qtyProduced:0,note:''}]}));
  const updLine=(id,data)=>sf(p=>({...p,lines:p.lines.map(l=>l.id===id?data:l)}));
  const delLine=id=>sf(p=>({...p,lines:p.lines.filter(l=>l.id!==id)}));
  const submit=()=>{
    if(f.lines.length===0){window.showToast('Thêm ít nhất 1 sản phẩm cần sản xuất!','warn');return;}
    onSave({...f,updatedBy:currentUser.name,updatedAt:fmtDT()});
  };
  return h(Modal,{title:po?'Sửa đơn sản xuất':'Tạo đơn sản xuất',onClose},
    h('div',{className:'g3'},
      h(F,{label:'Ngày sản xuất'},h('input',{value:f.date,onChange:e=>s('date',e.target.value),placeholder:'DD/MM/YYYY'})),
      h(F,{label:'Ca sản xuất'},h('select',{value:f.shift,onChange:e=>s('shift',e.target.value)},
        h('option',{value:'day'},'☀️ Ca sáng'),
        h('option',{value:'night'},'🌙 Ca đêm')
      )),
      h(F,{label:'Trạng thái'},h('select',{value:f.status,onChange:e=>s('status',e.target.value)},
        [['planning','Lên kế hoạch'],['in_progress','Đang sản xuất'],['done','Hoàn thành'],['cancelled','Hủy']].map(([v,l])=>h('option',{key:v,value:v},l))
      )),
    ),
    h(F,{label:'Ghi chú'},h('textarea',{value:f.note,onChange:e=>s('note',e.target.value),rows:2})),
    h('div',{className:'divider'}),
    h('div',{style:{fontWeight:500,fontSize:13,color:'var(--pri3)',marginBottom:8}},'Danh sách sản phẩm cần sản xuất'),
    h('div',{style:{display:'grid',gridTemplateColumns:'2fr 1fr 1fr 1fr auto',gap:6,marginBottom:4}},
      ['Sản phẩm','ĐVT','SL cần SX','SL đã SX',''].map(c=>h('span',{key:c,style:{fontSize:11,color:'var(--tx2)',fontWeight:500}},c))
    ),
    f.lines.map(l=>h('div',{key:l.id,style:{display:'grid',gridTemplateColumns:'2fr 1fr 1fr 1fr auto',gap:6,marginBottom:6,alignItems:'center'}},
      h('select',{value:l.productId,onChange:e=>{const p=products.find(x=>x.id===e.target.value)||{};updLine(l.id,{...l,productId:e.target.value,productName:p.name||'',unit:p.unit||''});},style:{fontSize:13}},
        h('option',{value:''},'— Chọn SP —'),products.map(p=>h('option',{key:p.id,value:p.id},p.name))
      ),
      h('input',{value:l.unit,readOnly:true,style:{fontSize:13,background:'var(--bg2)',cursor:'default'}}),
      h('input',{type:'number',min:0,value:l.qtyRequired,onChange:e=>updLine(l.id,{...l,qtyRequired:numFmt(e.target.value)}),style:{fontSize:13}}),
      h('input',{type:'number',min:0,value:l.qtyProduced,onChange:e=>updLine(l.id,{...l,qtyProduced:numFmt(e.target.value)}),style:{fontSize:13,borderColor:numFmt(l.qtyProduced)>=numFmt(l.qtyRequired)&&numFmt(l.qtyRequired)>0?'#52b788':''}}),
      h('button',{className:'bi',onClick:()=>delLine(l.id),style:{color:'#A32D2D'}},h('i',{className:'ti ti-trash',style:{fontSize:14}}))
    )),
    h('button',{onClick:addLine,style:{fontSize:12,padding:'5px 12px',marginBottom:8}},h('i',{className:'ti ti-plus',style:{fontSize:13,marginRight:4}}),'Thêm sản phẩm'),
    h(Row,null,h('button',{onClick:onClose},'Hủy'),h('button',{className:'bp',onClick:submit,style:{padding:'8px 20px'}},h('i',{className:'ti ti-device-floppy',style:{fontSize:14}}),'Lưu đơn SX'))
  );
}
function ProdOrdersTab({prodOrders,setProdOrders,orders,products,employees,prodShifts,prodShiftRules,currentUser}){
  const[modal,sm]=useState(null);const[edit,se]=useState(null);const[filter,sf]=useState('all');const[q,sq]=useState('');
  const[showLegacy,setShowLegacy]=useState(false);
  const legacyOrders=prodOrders.filter(item=>item.kind!=='workshop_assignment');
  let pSeq=legacyOrders.length+1;
  const save=d=>{if(edit)setProdOrders(p=>p.map(x=>x.id===edit.id?d:x));else{const id='SX'+String(pSeq++).toString().padStart(4,'0');setProdOrders(p=>[...p,{...d,id,createdBy:currentUser.name,createdAt:fmtDT()}]);}sm(null);se(null);};
  const del=id=>window.scfConfirm('Bạn có chắc muốn xóa đơn sản xuất này?','Xóa đơn sản xuất',true).then(ok=>ok&&setProdOrders(p=>p.filter(x=>x.id!==id)));
  const sts=[['all','Tất cả'],['planning','Kế hoạch'],['in_progress','Đang SX'],['done','Hoàn thành']];
  const list=legacyOrders.filter(x=>(filter==='all'||x.status===filter)&&(!q||x.id.toLowerCase().includes(q.toLowerCase())||x.date.includes(q)));
  const statusMap={planning:['#E6F1FB','#185FA5','Kế hoạch'],in_progress:['#FAEEDA','#854F0B','Đang SX'],done:['#EAF3DE','#3B6D11','Hoàn thành'],cancelled:['#FCEBEB','#A32D2D','Hủy']};
  return h('div',null,
    h(WorkshopAssignmentsTab,{prodOrders,setProdOrders,orders,products,employees,prodShifts,prodShiftRules,currentUser}),
    h('button',{type:'button',onClick:()=>setShowLegacy(value=>!value),style:{margin:'16px 0'}},showLegacy?'Ẩn đơn sản xuất cũ':'Xem đơn sản xuất cũ ('+legacyOrders.length+')'),
    showLegacy&&h(React.Fragment,null,
    h('div',{className:'ptitle'},h('i',{className:'ti ti-building-factory',style:{fontSize:20}}),'Đơn sản xuất'),
    h('div',{style:{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'1rem',flexWrap:'wrap',gap:8}},
      h('div',{style:{display:'flex',gap:5,flexWrap:'wrap'}},sts.map(([v,l])=>h('button',{key:v,className:'pill'+(filter===v?' on':''),onClick:()=>sf(v)},l+' ('+(v==='all'?legacyOrders.length:legacyOrders.filter(x=>x.status===v).length)+')'))),
      h('div',{style:{display:'flex',gap:6}},
        h(SearchBar,{value:q,onChange:sq,placeholder:'Tìm đơn SX...'}),
        h(AddBtn,{onClick:()=>{se(null);sm('f')},label:'Tạo đơn SX'})
      )
    ),
    list.length?h('div',{style:{display:'flex',flexDirection:'column',gap:'1rem'}},
      list.map(po=>{
        const [bg,tx,label]=statusMap[po.status]||['#F1EFE8','#5F5E5A',po.status];
        const done=po.lines?po.lines.filter(l=>numFmt(l.qtyProduced)>=numFmt(l.qtyRequired)&&numFmt(l.qtyRequired)>0).length:0;
        const total=po.lines?po.lines.length:0;
        return h('div',{key:po.id,className:'card'},
          h('div',{style:{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:'1rem'}},
            h('div',null,
              h('div',{style:{display:'flex',alignItems:'center',gap:8,marginBottom:4}},
                h('span',{style:{fontWeight:600,fontSize:15,color:'var(--pri3)'}},po.id),
                h('span',{className:'badge',style:{background:po.shift==='day'?'#FFF9C4':'#EDE9FE',color:po.shift==='day'?'#854F0B':'#5B21B6'}},(po.shift==='day'?'☀️ Ca sáng':'🌙 Ca đêm')),
                h('span',{className:'badge',style:{background:bg,color:tx}},label)
              ),
              h('div',{style:{fontSize:12,color:'var(--tx2)',display:'flex',gap:12}},
                h('span',null,h('i',{className:'ti ti-calendar',style:{fontSize:12,marginRight:3}}),po.date),
                h('span',null,h('i',{className:'ti ti-list-check',style:{fontSize:12,marginRight:3}}),done+'/'+total+' SP hoàn thành'),
                po.updatedBy&&h('span',null,h('i',{className:'ti ti-user',style:{fontSize:12,marginRight:3}}),po.updatedBy)
              )
            ),
            h('div',{style:{display:'flex',gap:4}},
              h('button',{className:'bi',onClick:()=>{se(po);sm('f')}},h('i',{className:'ti ti-edit',style:{fontSize:15}})),
              h('button',{className:'bi',onClick:()=>del(po.id),style:{color:'#A32D2D'}},h('i',{className:'ti ti-trash',style:{fontSize:15}}))
            )
          ),
          po.lines&&po.lines.length>0&&h('div',{className:'tw'},
            h('table',null,
              h('thead',null,h('tr',null,...['Sản phẩm','Đơn vị','SL cần SX','SL đã SX','Tiến độ'].map(c=>h('th',{key:c},c)))),
              h('tbody',null,po.lines.map(l=>{
                const pct=numFmt(l.qtyRequired)>0?Math.min(100,Math.round(numFmt(l.qtyProduced)/numFmt(l.qtyRequired)*100)):0;
                const done2=numFmt(l.qtyProduced)>=numFmt(l.qtyRequired)&&numFmt(l.qtyRequired)>0;
                return h('tr',{key:l.id,style:{background:done2?'rgba(82,183,136,.05)':''}},
                  h('td',null,h('div',{style:{fontWeight:500}},l.productName||'—')),
                  h('td',null,h('span',{className:'badge',style:{background:'var(--bg2)',color:'var(--tx)'}},l.unit||'—')),
                  h('td',null,h('span',{style:{fontWeight:500}},numFmt(l.qtyRequired).toLocaleString())),
                  h('td',null,h('span',{style:{fontWeight:600,color:done2?'var(--pri)':'var(--tx)'}},numFmt(l.qtyProduced).toLocaleString())),
                  h('td',null,
                    h('div',{style:{display:'flex',alignItems:'center',gap:8}},
                      h('div',{style:{flex:1,height:6,background:'var(--bg2)',borderRadius:3,overflow:'hidden'}},
                        h('div',{style:{height:'100%',width:pct+'%',background:done2?'var(--pri)':'#f8c30f',borderRadius:3,transition:'width .3s'}})
                      ),
                      h('span',{style:{fontSize:12,fontWeight:500,color:done2?'var(--pri)':'var(--tx2)',minWidth:35}},pct+'%')
                    )
                  )
                );
              }))
            )
          ),
          po.note&&h('div',{style:{fontSize:12,color:'var(--tx2)',marginTop:'1rem',padding:'6px 10px',background:'var(--bg2)',borderRadius:4}},'📝 '+po.note)
        );
      })
    ):h('div',{style:{textAlign:'center',padding:'3rem',color:'var(--tx2)',background:'#fff',borderRadius:'var(--rl)',border:'.5px solid var(--bd)'}},
      h('i',{className:'ti ti-building-factory',style:{fontSize:56,display:'block',marginBottom:'1rem',color:'var(--pri2)'}}),
      'Chưa có đơn sản xuất nào.'
    ),
    modal==='f'&&h(ProdOrderForm,{po:edit,products,currentUser,onSave:save,onClose:()=>{sm(null);se(null);}})
    )
  );
}

/* ─── Tồn kho ─── */
function StockForm({entry,currentUser,onSave,onClose}){
    const[f,sf]=useState(entry?{...entry}:{stockMorning:0,stockEvening:0,stockAfternoon:0,note:''});
    const submit=()=>{onSave({...entry,...f,stockMorning:numFmt(f.stockMorning||0),stockEvening:numFmt(f.stockEvening||0),stockAfternoon:numFmt(f.stockAfternoon||0),updatedBy:currentUser?.name||'',updatedAt:fmtDT()});};
    return h(Modal,{title:'Cập nhật tồn kho — '+entry.productName,onClose},
      h('div',{style:{background:'var(--bg2)',padding:'10px 14px',borderRadius:'var(--r)',marginBottom:'1rem',fontSize:13}},
        h('div',{style:{fontWeight:500}},entry.productName),
        h('div',{style:{color:'var(--tx2)',fontSize:12}},entry.unit)
      ),
      h('div',{className:'g2'},
        h(F,{label:'Tồn kho 9h sáng'},h('input',{type:'number',min:0,value:f.stockMorning,onChange:e=>sf(p=>({...p,stockMorning:numFmt(e.target.value)}))})),
        h(F,{label:'Tồn kho 13h chiều'},h('input',{type:'number',min:0,value:f.stockAfternoon||0,onChange:e=>sf(p=>({...p,stockAfternoon:numFmt(e.target.value),stockAfternoonRecorded:e.target.value!=='',stockAfternoonUpdatedAt:fmtDT()}))})),
        h(F,{label:'Tồn kho 1h đêm'},h('input',{type:'number',min:0,value:f.stockEvening,onChange:e=>sf(p=>({...p,stockEvening:numFmt(e.target.value)}))})),
      ),
      h(F,{label:'Ghi chú'},h('input',{value:f.note||'',onChange:e=>sf(p=>({...p,note:e.target.value}))})),
      h(Row,null,h('button',{onClick:onClose},'Hủy'),h('button',{className:'bp',onClick:submit,style:{padding:'8px 20px'}},'Cập nhật tồn kho'))
    );
  }
function scfStockDateKey(value){
  let text=String(value||'').trim();
  if(typeof value==='number'&&Number.isFinite(value))text=new Date(Date.UTC(1899,11,30)+Math.floor(value)*86400000).toISOString().slice(0,10);
  const slash=text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if(slash)text=slash[3]+'-'+slash[2].padStart(2,'0')+'-'+slash[1].padStart(2,'0');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(text))return '';
  const date=new Date(text+'T00:00:00Z');
  return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===text?text:'';
}
function scfStockOnDate(entry,date){
  if(!entry)return {};
  const key=scfStockDateKey(date);
  if(!key)return entry.undatedStock||(!entry.stockDate?entry:{});
  return entry.dailyStock?.[key]||(scfStockDateKey(entry.stockDate)===key?entry:{});
}
function applyStockQuickEdits(stock,rows,drafts,actor,stamp,date=''){
  const dateKey=scfStockDateKey(date);
  if(date&&!dateKey)throw new Error('Ngày tồn kho không hợp lệ.');
  const map=new Map((stock||[]).map(item=>[String(item.productId),item]));
  rows.forEach(row=>{
    const draft=drafts[row.productId];if(!draft)return;
    const current=map.get(String(row.productId))||{};
    const saved=dateKey?scfStockOnDate(current,dateKey):current;
    const next={...saved,productId:row.productId,productName:row.productName,unit:row.unit,updatedBy:actor,updatedAt:stamp};
    for(const field of ['stockMorning','stockEvening','stockAfternoon']){
      if(Object.prototype.hasOwnProperty.call(draft,field)){
        const raw=String(draft[field]).trim().replace(',','.');
        if(raw!==''&&!/^\d+(?:\.\d*)?$/.test(raw))throw new Error('Số tồn phải là số không âm.');
        const value=raw===''?0:Number(raw);
        if(!Number.isFinite(value))throw new Error('Số tồn không hợp lệ.');
        next[field]=value;
        if(field==='stockAfternoon'){next.stockAfternoonRecorded=raw!=='';next.stockAfternoonUpdatedAt=raw!==''?stamp:null;}
      }else if(field!=='stockAfternoon'||Object.prototype.hasOwnProperty.call(saved,field))next[field]=saved[field]??0;
    }
    for(const field of ['qualityEvening','qualityMorning','qualityAfternoon'])if(Object.prototype.hasOwnProperty.call(draft,field))next[field]=String(draft[field]||'').trim().slice(0,500);
    if(dateKey){
      const dailyStock={...(current.dailyStock||{}),[dateKey]:next};
      const undatedStock=current.undatedStock||(!current.stockDate&&(current.stockMorning!==undefined||current.stockEvening!==undefined)?{stockMorning:current.stockMorning,stockEvening:current.stockEvening,stockAfternoon:current.stockAfternoon,qualityAfternoon:current.qualityAfternoon,updatedAt:current.updatedAt,updatedBy:current.updatedBy,note:current.note}:undefined);
      const latest=Object.keys(dailyStock).sort().pop();
      map.set(String(row.productId),{...current,...dailyStock[latest],stockDate:latest,dailyStock,...(undatedStock?{undatedStock}:{})});
    }else map.set(String(row.productId),next);
  });
  return [...map.values()];
}
function StockTab({stock,setStock,products,prodCats,currentUser}){
  const[q,sq]=useState('');
  const[stockType,setStockType]=useState('finished');
  const[goodsGroup,setGoodsGroup]=useState('all');
  const[draftsByDate,setDraftsByDate]=useState({});
  const[stockDate,setStockDate]=useState(()=>scfStockDateKey(fmtDate()));
  const[showUndated,setShowUndated]=useState(false);
  const[showQuality,setShowQuality]=useState(()=>{try{return localStorage.getItem('scf_stock_quality_visible')!=='0';}catch{return true;}});
  const toggleQuality=()=>setShowQuality(value=>{const next=!value;try{localStorage.setItem('scf_stock_quality_visible',next?'1':'0');}catch{}return next;});
  const quickEdits=showUndated?{}:draftsByDate[stockDate]||{};
  const setQuickEdits=update=>setDraftsByDate(prev=>({...prev,[stockDate]:typeof update==='function'?update(prev[stockDate]||{}):update}));
  const canEdit=!showUndated&&canWrite(currentUser?.role,'stock',currentUser?.permLevels);

  // Ensure all products have a stock entry
  const stockMap={};(stock||[]).forEach(s=>{stockMap[s.productId]=scfStockOnDate(s,showUndated?'':stockDate);});
  const hasUndated=(stock||[]).some(s=>s.undatedStock||(!s.stockDate&&(s.stockMorning!==undefined||s.stockEvening!==undefined)));



  const exportCols=[['stockDate','Ngày tồn kho'],['stockTypeName','Loại'],['goodsGroup','Nhóm hàng hóa'],['productId','Mã SP'],['productName','Tên SP'],['unit','ĐVT'],['stockEvening','Tồn 1h đêm'],['qualityEvening','Chất lượng 1h đêm'],['stockMorning','Tồn 9h sáng'],['qualityMorning','Chất lượng 9h sáng'],['stockAfternoon','Tồn 13h chiều'],['qualityAfternoon','Chất lượng 13h chiều'],['updatedBy','Người cập nhật'],['updatedAt','Thời gian']];
  const allStockRows=(products||[]).map(p=>{
    const saved=stockMap[p.id]||{};
    const goods=isGoodsProduct(p,prodCats||[]);
    return {...saved,stockDate:showUndated?'':stockDate,productId:p.id,productCode:p.code||'',productName:p.name,unit:p.unit||'',qualityEvening:saved.qualityEvening||'',qualityMorning:saved.qualityMorning||'',qualityAfternoon:saved.qualityAfternoon||'',stockAfternoon:numFmt(saved.stockAfternoon||0),goodsGroup:goods?String(p.goodsGroup||'').trim():'',stockType:goods?'goods':'finished',stockTypeName:goods?'Hàng hóa':'Thành phẩm',stockMorning:numFmt(saved.stockMorning||0),stockEvening:numFmt(saved.stockEvening||0),updatedBy:saved.updatedBy||'',updatedAt:saved.updatedAt||''};
  });
  const goodsGroups=[...new Set(allStockRows.filter(x=>x.stockType==='goods').map(x=>x.goodsGroup).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'vi',{numeric:true}));
  const typeRows=allStockRows.filter(x=>x.stockType===stockType);
  const filtered=typeRows.filter(x=>(stockType!=='goods'||goodsGroup==='all'||(goodsGroup==='__ungrouped__'?!x.goodsGroup:x.goodsGroup===goodsGroup))&&(!q||String(x.productName||'').toLowerCase().includes(q.toLowerCase())||String(x.productCode||'').toLowerCase().includes(q.toLowerCase())));
  const finishedCount=allStockRows.filter(x=>x.stockType==='finished').length;
  const goodsCount=allStockRows.length-finishedCount;
  const quickValue=(row,field)=>Object.prototype.hasOwnProperty.call(quickEdits[row.productId]||{},field)?quickEdits[row.productId][field]:field==='stockAfternoon'&&!scfProductionAfternoonSnapshot({stockDate, dailyStock:{[stockDate]:row}},stockDate).updated?'':row[field]||0;
  const changeQuick=(row,field,value)=>{
    if(!canEdit||!/^\d*(?:[.,]\d*)?$/.test(value))return;
    setQuickEdits(prev=>({...prev,[row.productId]:{...(prev[row.productId]||{}),[field]:value}}));
  };
  const pendingCount=allStockRows.filter(row=>quickEdits[row.productId]).length;
  const stockInput=(row,field,label)=>h('input',{type:'text',inputMode:'decimal','aria-label':label+' — '+row.productName,placeholder:field==='stockAfternoon'?'Chưa cập nhật':undefined,readOnly:!canEdit,value:quickValue(row,field),onChange:e=>changeQuick(row,field,e.target.value),onFocus:e=>e.target.select(),className:'stock-quick-input'});
  const qualityInput=(row,field,label)=>h('input',{type:'text','aria-label':label+' — '+row.productName,readOnly:!canEdit,value:Object.prototype.hasOwnProperty.call(quickEdits[row.productId]||{},field)?quickEdits[row.productId][field]:row[field]||'',placeholder:'Ghi nhận chất lượng…',maxLength:500,onChange:e=>{const value=e.target.value;setQuickEdits(prev=>({...prev,[row.productId]:{...(prev[row.productId]||{}),[field]:value}}));},style:{minWidth:140}});
  const saveQuick=()=>{
    if(!canEdit)return;
    const changed=allStockRows.filter(row=>quickEdits[row.productId]);
    if(!changed.length){window.showToast('Chưa có số tồn kho nào được thay đổi','warning');return;}
    const now=fmtDT();
    try{applyStockQuickEdits(stock,changed,quickEdits,currentUser?.name||'',now,stockDate);}catch(error){window.showToast(error.message,'warn');return;}
    setStock(prev=>applyStockQuickEdits(prev,changed,quickEdits,currentUser?.name||'',now,stockDate));
    setQuickEdits(prev=>{const next={...prev};changed.forEach(row=>delete next[row.productId]);return next;});
    window.showToast('Đã cập nhật '+changed.length+' sản phẩm. Xem trạng thái đồng bộ ở đầu màn hình.','success');
  };

  if(stockType==='goods')return h('div',null,h('div',{className:'goods-inventory-toolbar'},h('button',{onClick:()=>setStockType('finished')},'Thành phẩm ('+finishedCount+')'),h('button',{className:'bp'},'Hàng hóa ('+goodsCount+')')),h(GoodsInventoryTab,{currentUser}));
  return h('div',{className:'stock-page'},
    h('div',{className:'ptitle'},h('i',{className:'ti ti-package',style:{fontSize:20}}),'Quản lý tồn kho'),
    h('div',{className:'stock-date-toolbar',style:{display:'flex',gap:10,alignItems:'center',flexWrap:'wrap',marginBottom:'1rem'}},
      h('label',null,'Ngày tồn kho ',h('input',{type:'date','aria-label':'Ngày tồn kho',value:stockDate,onChange:e=>{if(scfStockDateKey(e.target.value)){setStockDate(e.target.value);setShowUndated(false);}},style:{width:170,marginLeft:8}})),
      h('button',{type:'button',onClick:()=>{setStockDate(scfStockDateKey(fmtDate()));setShowUndated(false);}},'Hôm nay'),
      hasUndated&&h('button',{type:'button',onClick:()=>setShowUndated(v=>!v)},showUndated?'Trở lại ngày đã chọn':'Xem số tồn cũ chưa có ngày'),
      showUndated&&h('span',{role:'status'},'Dữ liệu cũ chưa xác định ngày · Chỉ xem'),
      !showUndated&&h('small',null,'Số tồn được lưu riêng cho từng ngày. Nháp được giữ khi đổi ngày.')
    ),
    h('div',{style:{display:'flex',gap:8,marginBottom:'1rem',flexWrap:'wrap'}},
      h('button',{className:'pill'+(stockType==='finished'?' on':''),onClick:()=>{setStockType('finished');setGoodsGroup('all');}},'Thành phẩm ('+finishedCount+')'),
      h('button',{className:'pill'+(stockType==='goods'?' on':''),onClick:()=>setStockType('goods')},'Hàng hóa ('+goodsCount+')')
    ),
    h('div',{style:{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'1rem',flexWrap:'wrap',gap:8}},
      h(SearchBar,{value:q,onChange:sq,placeholder:stockType==='goods'?'Tìm hàng hóa...':'Tìm thành phẩm...'}),
      h('div',{style:{display:'flex',gap:6,flexWrap:'wrap'}},
        h('button',{type:'button','aria-pressed':showQuality,onClick:toggleQuality},showQuality?'Ẩn chất lượng':'Hiện chất lượng'),
        h(ExportBtn,{onClick:()=>xlsxExport(allStockRows.filter(row=>row.stockType==='finished'),exportCols,'Ton_kho')}),
        canEdit&&h(ImportBtn,{onFile:rows=>{
          try{
            const groups=new Map();
            rows.forEach(r=>{const id=String(r['Mã SP']||'').trim();if(!id)return;if(allStockRows.find(row=>String(row.productId)===id)?.stockType==='goods')throw Error('Hàng hóa dùng bảng Nhập – xuất – tồn / Kiểm kê 9h. Không nhập vào tồn thành phẩm.');const rawDate=r['Ngày tồn kho'];const day=rawDate===undefined||rawDate===null||String(rawDate).trim()===''?stockDate:scfStockDateKey(rawDate);if(!day)throw new Error('Ngày tồn kho không hợp lệ trong file Excel.');const group=groups.get(day)||{rows:[],drafts:{}};group.rows.push({productId:id,productName:r['Tên SP']||'',unit:r['ĐVT']||''});group.drafts[id]={stockEvening:r['Tồn 1h đêm']??'',stockMorning:r['Tồn 9h sáng']??'',...(r['Chất lượng 1h đêm']!==undefined?{qualityEvening:r['Chất lượng 1h đêm']}:{}),...(r['Chất lượng 9h sáng']!==undefined?{qualityMorning:r['Chất lượng 9h sáng']}:{}),...(r['Tồn 13h chiều']!==undefined?{stockAfternoon:r['Tồn 13h chiều']}:{}),...(r['Chất lượng 13h chiều']!==undefined?{qualityAfternoon:r['Chất lượng 13h chiều']}:{} )};groups.set(day,group);});
            const now=fmtDT(),apply=prev=>{let next=prev;groups.forEach((g,day)=>{next=applyStockQuickEdits(next,g.rows,g.drafts,currentUser?.name||'',now,day);});return next;};
            apply(stock);setStock(apply);
            window.showToast('Đã nhập tồn kho theo ngày trong file; dòng thiếu ngày dùng ngày đang chọn.','success');
          }catch(error){window.showToast(error.message,'warn');}
        }})
      )
    ),
    h('div',{style:{background:'#E6F1FB',border:'.5px solid #93c5fd',borderRadius:'var(--r)',padding:'10px 14px',marginBottom:'1rem',fontSize:12,color:'#185FA5'}},
      h('i',{className:'ti ti-info-circle',style:{fontSize:13,marginRight:6}}),
      'Tồn kho được cập nhật 3 lần/ngày: lúc ',h('b',null,'1:00 đêm'),', ',h('b',null,'9:00 sáng'),' và ',h('b',null,'13:00 chiều'),'. Số tồn chưa nhập mặc định là ',h('b',null,'0'),'.'
    ),
    stockType==='goods'&&h('div',{style:{display:'flex',alignItems:'end',justifyContent:'space-between',gap:10,flexWrap:'wrap',padding:'12px 14px',marginBottom:'1rem',background:'var(--bg2)',border:'.5px solid var(--bd)',borderRadius:'var(--r)'}},
      h(F,{label:'Nhóm hàng hóa'},h('select',{value:goodsGroup,onChange:e=>setGoodsGroup(e.target.value),style:{minWidth:240}},
        h('option',{value:'all'},'Tất cả nhóm hàng hóa'),
        ...goodsGroups.map(group=>h('option',{key:group,value:group},group)),
        allStockRows.some(x=>x.stockType==='goods'&&!x.goodsGroup)&&h('option',{value:'__ungrouped__'},'Chưa có nhóm')
      )),
      h('span',{style:{fontSize:12,color:'var(--tx2)'}},filtered.length+' sản phẩm')
    ),
    h('div',{className:'stock-entry-help'},canEdit?'Nhập trực tiếp số tồn, sau đó bấm Lưu thay đổi. Ô để trống được lưu là 0.':'Bạn đang xem tồn kho.'),
    h('div',{className:'stock-mobile-list'},filtered.length?filtered.map(row=>h('article',{key:row.productId,className:'stock-mobile-card'+(quickEdits[row.productId]?' is-dirty':'')},
      h('div',{className:'stock-card-heading'},h('div',null,h('strong',null,row.productName),h('small',null,[row.productCode,row.goodsGroup].filter(Boolean).join(' · '))),h('span',{className:'badge'},row.unit||'—')),
      h('div',{className:'stock-card-fields'},h('label',null,h('span',null,'Tồn 1h đêm'),stockInput(row,'stockEvening','Tồn 1h đêm')),showQuality&&h('label',null,h('span',null,'Chất lượng 1h'),qualityInput(row,'qualityEvening','Chất lượng 1h đêm')),h('label',null,h('span',null,'Tồn 9h sáng'),stockInput(row,'stockMorning','Tồn 9h sáng')),showQuality&&h('label',null,h('span',null,'Chất lượng 9h'),qualityInput(row,'qualityMorning','Chất lượng 9h sáng')),h('label',null,h('span',null,'Tồn 13h chiều'),stockInput(row,'stockAfternoon','Tồn 13h chiều')),showQuality&&h('label',null,h('span',null,'Chất lượng 13h'),qualityInput(row,'qualityAfternoon','Chất lượng 13h chiều'))),
      h('div',{className:'stock-card-footer'},quickEdits[row.productId]?h('b',null,'Chưa lưu'):h('span',null,row.updatedAt||'Chưa cập nhật'),h('span',null,row.updatedBy||'—'))
    )):h('p',{className:'empty-st'},'Không có sản phẩm phù hợp.')),
    h('div',{className:'tw stock-desktop-table'},
      h('table',null,
        h('thead',null,h('tr',null,...[...(stockType==='goods'?['Nhóm hàng hóa']:[]),stockType==='goods'?'Hàng hóa':'Thành phẩm','Đơn vị','Tồn 1h đêm',...(showQuality?['Chất lượng 1h đêm']:[]),'Tồn 9h sáng',...(showQuality?['Chất lượng 9h sáng']:[]),'Tồn 13h chiều',...(showQuality?['Chất lượng 13h chiều']:[]),'Cập nhật lúc','Người cập nhật'].map(c=>h('th',{key:c},c)))),
        h('tbody',null,filtered.length?filtered.map(row=>{
          const s=stockMap[row.productId];
          const morning=s?s.stockMorning:0;
          const evening=s?s.stockEvening:0;
          const low=morning<50||evening<50;
          return h('tr',{key:row.productId,style:{background:low&&(morning>0||evening>0)?'rgba(252,235,235,.3)':''}},
            stockType==='goods'&&h('td',null,h('span',{className:'badge',style:{background:'var(--bg2)',color:'var(--tx)'}},row.goodsGroup||'Chưa có nhóm')),
            h('td',null,h('div',{style:{fontWeight:500}},row.productName),(low&&(morning>0||evening>0))&&h('span',{className:'badge',style:{background:'#FCEBEB',color:'#A32D2D',marginLeft:6,fontSize:10}},'Sắp hết')),
            h('td',null,h('span',{className:'badge',style:{background:'var(--bg2)',color:'var(--tx)'}},row.unit)),
            h('td',null,stockInput(row,'stockEvening','Tồn 1h đêm')),
            showQuality&&h('td',null,qualityInput(row,'qualityEvening','Chất lượng 1h đêm')),
            h('td',null,stockInput(row,'stockMorning','Tồn 9h sáng')),
            showQuality&&h('td',null,qualityInput(row,'qualityMorning','Chất lượng 9h sáng')),
            h('td',null,stockInput(row,'stockAfternoon','Tồn 13h chiều')),
            showQuality&&h('td',null,qualityInput(row,'qualityAfternoon','Chất lượng 13h chiều')),
            h('td',null,h('span',{style:{fontSize:11,color:'var(--tx2)'}},s?.updatedAt||'Chưa cập nhật')),
            h('td',null,h('span',{style:{fontSize:12}},s?.updatedBy||'—')),
          );
        }):h('tr',null,h('td',{colSpan:(stockType==='goods'?8:7)+(showQuality?3:0),className:'empty-st'},stockType==='goods'?'Chưa có hàng hóa trong nhóm này.':'Chưa có thành phẩm nào.')))
      )
    ),
    canEdit&&h('div',{className:'stock-save-bar'},h('span',{role:'status'},pendingCount?pendingCount+' sản phẩm chưa lưu (tất cả nhóm)':'Chưa có thay đổi'),h('button',{className:'bp',disabled:!pendingCount,onClick:saveQuick},'Lưu thay đổi'+(pendingCount?' ('+pendingCount+')':''))),
  );
}


/* === ERROR BOUNDARY === */
class ErrorBoundary extends React.Component {
  constructor(props){super(props);this.state={error:null};}
  static getDerivedStateFromError(e){return{error:e};}
  componentDidCatch(e,i){console.error(e,i);}
  render(){
    if(this.state.error){
      const e=this.state.error;
      return h('div',{style:{padding:'2rem',fontFamily:'monospace',background:'#fff',minHeight:'100vh'}},
        h('h2',{style:{color:'#A32D2D',marginBottom:'1rem'}},'LỖI RENDER: '+e.message),
        h('pre',{style:{fontSize:11,background:'#f5f5f5',padding:'1rem',borderRadius:4,overflow:'auto',whiteSpace:'pre-wrap'}},e.stack),
        h('p',{style:{marginTop:'1rem',fontSize:13,color:'#666'}},'Chup man hinh nay gui lai de fix!')
      );
    }
    return this.props.children;
  }
}
