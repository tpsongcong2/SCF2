/* ─── APP ROOT ─── */
const SCF_BUILD_VERSION='V1059';
const PTITLES = {
  split:'Chia màn hình',
  driverprintlog:'Thông tin lái xe in đơn',
  kpi4p:'KPI & Lương 4P',
  attp_audit:'Nhật ký AUDIT khách hàng',
  attp_claims:'Nhật ký claim chất lượng',
  attp_process:'Tài liệu ATTP · Quy trình',
  attp_standards:'Tài liệu ATTP · Tiêu chuẩn',
  attp_daily:'Tài liệu ATTP · Nhật ký hàng ngày',
  attp_legal:'Tài liệu ATTP · Tài liệu pháp lý',
  garages:'Gara ô tô',
  welcome:'Thời tiết', company:'Giới thiệu công ty', appearance:'Cài đặt giao diện', printtemplates:'Mẫu in Excel & mapping biến', employees:'Nhân viên', personnel:'Thông tin nhân sự', permission_settings:'Cài đặt phân quyền', attendance:'Chấm công', attendance_settings:'Cài đặt chấm công', attendance_report:'Báo cáo chấm công',attendance_today:'Tình hình chấm công hôm nay',work_schedule:'Lịch ca',attendance_closing:'Chốt bảng công', advances:'Ứng lương', rewards:'Thưởng phạt', employee_errors:'Ghi lỗi nhân viên', employee_uniforms:'Cấp đồng phục nhân viên', leaves:'Xin phép nghỉ', prodshifts:'Cài đặt ca SX + ca GH tự động', deliveryrules:'Quy định giao hàng',
  backup:'Backup dữ liệu', materials:'Nguyên vật liệu', assets:'Danh mục tài sản', products:'Sản phẩm', depts:'Bộ phận',
  customers:'Khách hàng', workcats:'Danh mục công việc', tasks:'Giao việc', notifications:'Thông báo', userguide:'HDSD SCFOOD', shifts:'Ca giao hàng',
  workreport_vp:'Công kế toán', workreport_sx:'Công sản xuất', workreport_lx:'Công lái xe', workreport_total:'Tổng công', workrules:'Quy tắc chấm công',
  process_accounting:'QUY TRÌNH KẾ TOÁN', process_bun:'QT SẢN XUẤT BÚN', process_pho:'QT SX PHỞ', process_banhcuon:'QT SX BÁNH CUỐN',
  deliverymobile:'Đơn hàng kế toán · Điện thoại',
  quotes:'Báo giá', delivery:'Đơn giao hàng', intem:'Intem', orderdetail:'Chi tiết đơn hàng', trips:'Chuyến giao hàng', 'driver-preview':'Xem giao diện lái xe', 'trip-settings':'Cài đặt chuyến giao hàng', deliverysequence:'Cài đặt thứ tự giao',
  salesreport:'Báo cáo bán hàng', cashflowreport:'Báo cáo dòng tiền', fuelreport:'Báo cáo mua xăng dầu', marketsales:'Báo cáo công nợ', invoicereport:'Báo cáo hóa đơn', powdersales:'Bán bột bún',
  nccs:'Nhà CC NVL', nccgoods:'Nhà CC Hàng hóa', purchaseorders:'Đơn mua hàng NVL', purchasegoods:'Đơn mua hàng hàng hóa', fuelpurchases:'Đơn mua xăng dầu', utilityexpenses:'Chi phí điện nước', purchasereport:'Báo cáo mua hàng', maintreport:'Báo cáo sửa chữa', materialusage:'Báo cáo NVL tồn và tiêu dùng', powderdebtreport:'Báo cáo công nợ', syncreport:'Đồng bộ dữ liệu', dbusage:'Dung lượng Supabase',
  maint_vehicle:'Bảo dưỡng xe', maint_machine:'Bảo dưỡng máy',
  prodreport:'Báo cáo sản xuất',prodbom:'Cài đặt định mức sản xuất',prodsummary:'Tổng hợp sản xuất', prodorders:'Đơn sản xuất', stock:'Tồn kho',
};

const PROCESS_POST_KEYS={attp_process:'scf_attp_process',attp_standards:'scf_attp_standards',attp_daily:'scf_attp_daily',attp_legal:'scf_attp_legal',process_accounting:'scf_process_posts_accounting',process_bun:'scf_process_posts_bun',process_pho:'scf_process_posts_pho',process_banhcuon:'scf_process_posts_banhcuon'};

// Every editable page must load all of its input collections before mounting.
// Names below are kv_store keys without the scf_ prefix; employees load separately.
const SCF_PAGE_DATA={
  driverprintlog:[],
  welcome:['company_news','internal_messages'], company:['company'], appearance:[],
  printtemplates:['print_template_settings','products','customers'],
  personnel:['depts'],employees:['depts','permission_profiles'], permission_settings:['permission_profiles'],
  attendance:['attendance','attendance_requests','work_schedules','attendance_closings'],attendance_settings:['attendance','work_schedules'],attendance_report:['attendance','attendance_requests','attendance_closings'],attendance_today:['attendance','leaves','attendance_requests','work_schedules'],work_schedule:['work_schedules'],attendance_closing:['attendance','attendance_requests','attendance_closings','work_schedules'],workreport_total:['attendance','attendance_requests','attendance_closings'],
  advances:['advances'],rewards:['rewards'],employee_errors:['employee_errors'],employee_uniforms:['employee_uniforms'],leaves:['leaves'],
  materials:['materials','purchases'],assets:['assets'],garages:['garages'],
  products:['products','prodcats','customers'],depts:['depts','workcats'],workcats:['workcats','depts'],
  customers:['customers','shifts','orders','areas'],areas:['areas','customers','orders'],
  prodshifts:['prod_shifts','prod_shift_rules','orders','customers','products','shifts','trips'],deliveryrules:['delivery_rules'],deliverysequence:['customers','areas','shifts'],
  tasks:['tasks','workcats'],notifications:[],userguide:[],
  nccs:['nccs','purchases'],nccgoods:['ncc_goods','goods_purchases'],
  purchaseorders:['purchases','nccs','materials','products','prodcats'],
  purchasegoods:['goods_purchases','ncc_goods','materials','products','prodcats'],
  fuelpurchases:['fuelpurchases','assets'],utilityexpenses:['finance_entries'],fuelreport:['fuelpurchases'],
  purchasereport:['purchases','goods_purchases','nccs','ncc_goods'],maintreport:[],
  materialusage:['materials','purchases','material_month_openings'],powderdebtreport:['customers'],marketsales:['orders','customers','products','trips','quotes'],invoicereport:['orders','customers','products','trips'],
  maint_vehicle:['assets','garages'],maint_machine:['assets'],shifts:['shifts','trips'],
  quotes:['quotes','customers','products'],intem:['products'],
  deliverymobile:['orders','customers','products','prodcats','quotes','trips','prod_shifts','prod_shift_rules','shifts','print_template_settings'],
  delivery:['orders','customers','products','prodcats','quotes','trips','prod_shifts','prod_shift_rules','shifts','print_template_settings'],
  trips:['trips','orders','shifts','prod_shifts','prod_shift_rules','customers','products','prodcats','quotes','finance_debts'],
  orderdetail:['orders','products','customers','shifts','trips','prod_shifts','quotes','finance_debts'],
  workreport_lx:['trips','orders','products','customers'],
  workrules:['trips'],
  salesreport:['orders','customers','products','prod_shifts','quotes','shifts','trips'],
  cashflowreport:['finance_entries','finance_debts','finance_openings','customers','nccs','orders','products','quotes','purchases','goods_purchases'],
  powdersales:['customers','trips'],prodsummary:['orders','products','customers','prodcats','prod_shifts','prod_shift_rules','prod_actuals','stock','shifts','trips'],prodreport:[],
  prodbom:['production_recipes','products','prodcats','materials'],prodorders:['prodorders','products','orders','prod_shifts','prod_shift_rules','shifts','trips'],stock:['stock','products','prodcats'],
  syncreport:[],purchase:[],workreport_vp:[],workreport_sx:[]
};
// V904: chia màn hình tải đủ dữ liệu của cả 4 trang có thể đặt trong ô.
// V911: Cài đặt chuyến giao hàng cần danh sách ca giao để phân quyền xem đơn tổng.
SCF_PAGE_DATA['trip-settings']=['shifts'];
// V977: Xem giao diện lái xe dùng dữ liệu thật của chuyến.
SCF_PAGE_DATA['driver-preview']=['trips','orders','shifts','prod_shifts','prod_shift_rules','customers','products','prodcats'];
SCF_PAGE_DATA.split=[...new Set(['delivery','prodsummary','invoicereport','marketsales'].flatMap(key=>SCF_PAGE_DATA[key]||[]))];
// V1022: trang không đặt được vào ô chia màn hình (trang khung / điện thoại / tải toàn bộ dữ liệu).
// V1028: trang có sẵn nút hiện/ẩn menu.
const SCF_PAGES_WITH_MENU_TOGGLE=new Set(['delivery','deliverymobile','orderdetail','split']);
const SCF_SPLIT_EXCLUDED_PAGES=new Set(['split','welcome','mobile-home','deliverymobile','backup','driver-preview']);
function scfPageDataKeys(page,allKeys){
  const keys=['company','ui_settings','notifications'];
  // V948: Báo cáo dung lượng không tải toàn bộ dữ liệu nữa (máy chủ tự đo dung lượng từng nhóm).
  if(page==='backup')return [...new Set([...keys,...allKeys])];
  if(page.startsWith('attp_'))return keys;
  if(PROCESS_POST_KEYS[page])keys.push(PROCESS_POST_KEYS[page].replace(/^scf_/,''));
  else keys.push(...(SCF_PAGE_DATA[page]||[]));
  return [...new Set(keys)];
}
function scfAdvanceTripKey(dateVN,shift){
  const raw=String(shift?.id||shift?.name||'CA').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toUpperCase();
  const shiftKey=raw.replace(/[^A-Z0-9]/g,'').slice(0,24)||'CA';
  const dateKey=String(dateVN||'').split('/').reverse().join('');
  return {planKey:String(dateVN||'')+'|'+shiftKey,id:'CHA'+dateKey+'_'+shiftKey};
}
function scfCreateAdvanceTrips(currentTrips,deliveryShifts,targetDate,actorName){
  const result=(currentTrips||[]).map(trip=>({...trip,orderIds:[...(trip?.orderIds||[])]}));
  const norm=value=>normalizeLookupText(value||'');
  let changed=false;
  (deliveryShifts||[]).filter(shift=>shift&&shift.active!==false).forEach(shift=>{
    const shiftId=String(shift.id||'').trim(),shiftName=String(shift.name||'').trim();
    if(!shiftId&&!shiftName)return;
    const key=scfAdvanceTripKey(targetDate,shift);
    const exists=result.some(trip=>String(trip?.autoPlanKey||'')===key.planKey||(String(trip?.deliveryDate||'')===targetDate&&(
      (shiftId&&String(trip?.shiftId||'')===shiftId)||(!shiftId&&shiftName&&norm(trip?.shiftName)===norm(shiftName))
    )));
    if(exists)return;
    const {driverId,driverName}=scfShiftDriverAt(shift,{deliveryDate:targetDate});
    const stamp=fmtDT();
    result.push({
      id:key.id,deliveryDate:targetDate,deliveryTime:shift.timeStart||shift.startTime||'',shiftId,shiftName:shiftName||shift.area||'Chuyến tự động',area:shift.area||'',
      driverName,driverId,driverAssignMode:driverId||driverName?'auto':'',orderIds:[],totalWeight:0,status:driverId||driverName?'assigned':'planning',
      note:'Tự động tạo trước 3 ngày'+(shiftName?': '+shiftName:''),createdAt:stamp,updatedAt:stamp,updatedBy:actorName||'Hệ thống',
      autoCreated:true,autoPlanned:true,autoPlanKey:key.planKey,plannedDaysAhead:3
    });
    changed=true;
  });
  return {trips:result,changed};
}
function scfCreateAdvanceTripWindow(currentTrips,deliveryShifts,baseDate,daysAhead,actorName){
  let result={trips:currentTrips||[],changed:false};
  const horizon=Math.max(0,Number(daysAhead)||0);
  // Rà cả hôm nay để tự bù nếu tác vụ nửa đêm trước đó bị gián đoạn,
  // đồng thời luôn duy trì đủ ba ngày tiếp theo.
  for(let offset=0;offset<=horizon;offset++){
    const dayResult=scfCreateAdvanceTrips(result.trips,deliveryShifts,addDaysVN(baseDate,offset),actorName);
    result={trips:dayResult.trips,changed:result.changed||dayResult.changed};
  }
  return result;
}
function scfOrderTripWeight(order,products,productById){
  return (order?.lines||[]).reduce((sum,line)=>{
    const product=productById?productById.get(String(line?.productId||'')):(products||[]).find(item=>String(item?.id||'')===String(line?.productId||''));
    const qty=numFmt(line?.qtyInvoice)||numFmt(line?.qtyProd)||numFmt(line?.qty)||numFmt(line?.quantity)||0;
    const unit=String(line?.unit||product?.unit||'').trim().toLowerCase().replace(/[^a-z]/g,'');
    return sum+(unit==='kg'||unit==='kgs'||unit==='kilogram'||unit==='kilograms'?qty:qty*numFmt(product?.weightPerUnit||line?.weightPerUnit||0));
  },0);
}
function scfReconcileTripOrderLinks(currentTrips,currentOrders,products,{automaticWrite=false}={}){
  const originalById=new Map((currentTrips||[]).map(trip=>[String(trip.id),trip]));
  const orderById=new Map((currentOrders||[]).map(order=>[String(order?.id||''),order]));
  const productById=new Map();
  (products||[]).forEach(product=>{const id=String(product?.id||'');if(!productById.has(id))productById.set(id,product);});
  let changed=false;
  const trips=scfTripMembershipView(currentTrips,currentOrders).map(trip=>{
    const original=originalById.get(String(trip.id));
    const current=[...new Set((original?.orderIds||[]).map(String))];
    // V1053: đơn không có trên máy này (chưa tải / đơn cũ) thì không phải đã rời chuyến → giữ nguyên trong danh sách.
    const unknown=new Set(current.filter(id=>!orderById.has(id)));
    const fromOrders=[...new Set((trip.orderIds||[]).map(String))];
    const wanted=unknown.size?[...current.filter(id=>unknown.has(id)||fromOrders.includes(id)),...fromOrders.filter(id=>!current.includes(id))]:fromOrders;
    // save_auto_trips can repair membership on a manually created trip, but
    // only accepts cached weight on autoCreated trips. Keep its server-owned
    // weight here; page summaries calculate weight from the actual orders.
    const totalWeight=automaticWrite&&!original?.autoCreated?original?.totalWeight:
      wanted.reduce((sum,id)=>sum+scfOrderTripWeight(orderById.get(id),products,productById),0);
    const linksChanged=wanted.length!==current.length||wanted.some((id,index)=>id!==current[index]);
    const weightChanged=Math.abs(numFmt(original?.totalWeight)-numFmt(totalWeight))>0.001;
    if(!linksChanged&&!weightChanged)return original||trip;
    changed=true;return {...trip,orderIds:wanted,totalWeight};
  });
  return {trips,changed};
}
function scfAutoDispatchedOpen(trip){return !!trip?.autoDispatched&&!!trip?.driverDispatchedAt&&!trip?.startTime&&String(trip?.status||'')==='assigned';}
function scfCreateAutomaticTripLookup(trips){
  const byShiftId=new Map(),byShiftName=new Map();
  const key=(date,shift)=>JSON.stringify([String(date||'').trim(),shift]);
  const add=trip=>{
    // V1045: chuyến máy chủ tự giao lái xe lúc 19:00 (autoDispatched) mà lái xe chưa bắt đầu chạy vẫn nhận đơn mới.
    if((trip?.driverDispatchedAt&&!scfAutoDispatchedOpen(trip))||['active','completion_pending','completed','cancelled'].includes(String(trip?.status||'')))return;
    const idKey=key(trip.deliveryDate,String(trip.shiftId||'')),nameKey=key(trip.deliveryDate,normalizeLookupText(trip.shiftName||''));
    if(!byShiftId.has(idKey))byShiftId.set(idKey,trip);
    if(!byShiftName.has(nameKey))byShiftName.set(nameKey,trip);
  };
  (trips||[]).forEach(add);
  return {add,find:(date,shiftId,shiftName)=>shiftId?byShiftId.get(key(date,shiftId)):(shiftName?byShiftName.get(key(date,normalizeLookupText(shiftName))):undefined)};
}
function scfPlanAutomaticOrders(orders,trips,prodShifts,customers,actorName,limit=25,{pendingOnly=false}={}){
  const workingTrips=[...(trips||[])],tripById=new Map(workingTrips.map(trip=>[String(trip.id||''),trip]));
  const lookup=scfCreateAutomaticTripLookup(workingTrips);
  const occupiedKey=(date,shift)=>JSON.stringify([String(date||'').trim(),String(shift||'').trim()]);
  const occupiedIds=new Set(workingTrips.map(trip=>occupiedKey(trip.deliveryDate,trip.shiftId)));
  const occupiedNames=new Set(workingTrips.map(trip=>occupiedKey(trip.deliveryDate,normalizeLookupText(trip.shiftName))));
  let changed=0,tripsChanged=false;
  const nextOrders=(orders||[]).map(order=>{
    if(pendingOnly&&order?.automaticPlanningPending!==true)return order;
    if(changed>=limit||!order||!['','pending','assigned'].includes(String(order.status||'')))return order;
    const linked=tripById.get(String(order.tripId||''));
    if(linked&&((linked.driverDispatchedAt&&!scfAutoDispatchedOpen(linked))||['active','completion_pending','completed','cancelled'].includes(String(linked.status||''))))return order;
    const plannedShift=getProdShiftForOrder(order,prodShifts||[],customers||[]);
    if(plannedShift?.routingConflict||plannedShift?.productRoutingRuleId&&!resolveCurrentDeliveryShift(order,plannedShift))return order;
    let next=order;
    if(order.tripAssignMode!=='manual'){
      let trip=null;
      const tripDate=plannedShift?addDaysVN(order.deliveryDate,Number(plannedShift.tripDateOffset??0)):'';
      const deliveryShift=plannedShift&&(plannedShift.tripShiftId||plannedShift.tripShiftName)?resolveCurrentDeliveryShift(order,plannedShift):null;
      if(tripDate&&deliveryShift&&deliveryShift.active!==false){
        const shiftId=String(deliveryShift.id||'').trim(),shiftName=String(deliveryShift.name||'').trim();
        // Keep an existing eligible link when legacy data has multiple trips
        // for the same date/shift; array order must not move its orders.
        const linkedMatches=linked&&(!linked.driverDispatchedAt||scfAutoDispatchedOpen(linked))&&['planning','assigned',''].includes(String(linked.status||''))
          &&String(linked.deliveryDate||'')===tripDate
          &&(shiftId?String(linked.shiftId||'')===shiftId:normalizeLookupText(linked.shiftName)===normalizeLookupText(shiftName));
        trip=linkedMatches?linked:lookup.find(tripDate,shiftId,shiftName);
        // Không tạo chuyến trùng một ca đã giao lái xe/đóng, hoặc tự gắn
        // thêm đơn vào chuyến đó. Để Chờ xếp cho người có quyền xử lý.
        const existing=shiftId?occupiedIds.has(occupiedKey(tripDate,shiftId)):occupiedNames.has(occupiedKey(tripDate,normalizeLookupText(shiftName)));
        if(!trip&&!existing){
          const {driverId,driverName}=scfShiftDriverAt(deliveryShift,{deliveryDate:tripDate});
          const key=scfAdvanceTripKey(tripDate,deliveryShift),stamp=fmtDT();
          trip={id:key.id,deliveryDate:tripDate,deliveryTime:deliveryShift.timeStart||deliveryShift.startTime||order.deliveryTime||'',shiftId,shiftName,area:deliveryShift.area||order.area||'',
            driverId,driverName,driverAssignMode:driverId||driverName?'auto':'',orderIds:[],totalWeight:0,status:driverId||driverName?'assigned':'planning',
            note:'Tự động tạo khi có đơn phù hợp: '+shiftName,createdAt:stamp,updatedAt:stamp,updatedBy:actorName||'Hệ thống',autoCreated:true};
          workingTrips.push(trip);tripById.set(String(trip.id),trip);lookup.add(trip);tripsChanged=true;
          occupiedIds.add(occupiedKey(tripDate,shiftId));occupiedNames.add(occupiedKey(tripDate,normalizeLookupText(shiftName)));
        }
      }
      const tripId=trip?.id||null,status=trip?'assigned':'pending';
      if(String(next.tripId||'')!==String(tripId||'')||next.status!==status||next.tripAssignMode!=='auto')next={...next,tripId,tripAssignMode:'auto',status};
    }
    next=scfApplyAutomaticProduction(next,plannedShift,workingTrips);
    if(pendingOnly&&next.automaticPlanningPending===true)next={...next,automaticPlanningPending:false};
    if(next===order)return order;
    changed++;
    return {...next,updatedAt:fmtDT(),updatedBy:actorName||'Hệ thống'};
  });
  return {orders:nextOrders,trips:workingTrips,changed,tripsChanged};
}
// A background refresh often returns freshly parsed copies of unchanged rows.
// Reuse only byte-equivalent JSON records so page caches survive without hiding server edits.
function scfReuseUnchangedRecords(previous,incoming){
  if(previous===incoming||!Array.isArray(previous)||!Array.isArray(incoming))return incoming;
  const byId=new Map();
  previous.forEach((row,index)=>{
    const key=row?.id==null?'index:'+index:'id:'+String(row.id);
    if(!byId.has(key))byId.set(key,[]);byId.get(key).push(row);
  });
  const offsets=new Map();
  let same=previous.length===incoming.length;
  const next=incoming.map((row,index)=>{
    const key=row?.id==null?'index:'+index:'id:'+String(row.id),offset=offsets.get(key)||0;
    offsets.set(key,offset+1);
    const old=byId.get(key)?.[offset];
    const value=old===row?row:old!==undefined&&JSON.stringify(old)===JSON.stringify(row)?old:row;
    if(value!==previous[index])same=false;
    return value;
  });
  return same?previous:next;
}
function scfOfflineStampText(ms){const d=new Date(Number(ms)||Date.now());return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')+' '+String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0');}
function createScfDataLoader(read,apply){
  const loaded=new Set(),pending=new Map();let disposed=false;
  let active=0;const waiting=[];
  const drain=()=>{while(active<3&&waiting.length){active++;waiting.shift()();}};
  const limitedRead=key=>new Promise((resolve,reject)=>{
    waiting.push(()=>Promise.resolve().then(()=>disposed?undefined:read(key)).then(resolve,reject).finally(()=>{active--;drain();}));
    drain();
  });
  return {
    loaded,
    dispose(){disposed=true;},
    load(key,refresh=false){
      if(disposed)return Promise.resolve();
      if(pending.has(key))return pending.get(key);
      if(loaded.has(key)&&!refresh)return Promise.resolve();
      const task=limitedRead(key).then(value=>{
        if(disposed)return;
        apply(key,value);loaded.add(key);
      }).finally(()=>pending.delete(key));
      pending.set(key,task);return task;
    }
  };
}
const scfScriptLoads=new Map();
function scfLoadOptionalScript(name,url,failMessage='Chưa tải được công cụ Excel. Kiểm tra kết nối rồi thử tải lại.'){
  if(window[name])return Promise.resolve();
  if(scfScriptLoads.has(name))return scfScriptLoads.get(name);
  const task=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    const timer=setTimeout(()=>fail(),20000);
    function fail(){clearTimeout(timer);script.remove();reject(new Error(failMessage));}
    script.src=url;script.async=true;script.crossOrigin='anonymous';
    script.onload=()=>{clearTimeout(timer);if(window[name])resolve();else fail();};
    script.onerror=fail;document.head.appendChild(script);
  }).catch(error=>{scfScriptLoads.delete(name);throw error;});
  scfScriptLoads.set(name,task);return task;
}
// V868: các tệp chỉ dùng cho một số trang được nạp khi mở trang đó (không nạp lúc khởi động) để mở app nhanh hơn.
// Sửa một tệp dưới đây thì tăng ?v= tại đây (không còn trong index.html; sw.js vẫn lưu sẵn để dùng khi mất mạng).
// V921: đơn giải trình tải ngầm khi mở trang chấm công (trang hiện ngay, không chờ).
const SCF_ATTENDANCE_REQUESTS_SCRIPT='./attendance-requests.js?v=925';
const SCF_LAZY_SCRIPT_FILES={'attendance-closing.js':['AttendanceClosingTab','./attendance-closing.js?v=925'],'work-schedule.js':['WorkScheduleTab','./work-schedule.js?v=923'],'attendance-today.js':['AttendanceTodayTab','./attendance-today.js?v=923'],'work-rules.js':['WorkRulesTab','./work-rules.js?v=1042'],'navigation-reports.js':['SalesReportTab','./navigation-reports.js?v=1058'],'organization.js':['CustomersTab','./organization.js?v=568'],'order-detail.js':['OrderDetailListTab','./order-detail.js?v=1017'],'production-closing.js':['ProductionReportTab','./production-closing.js?v=593'],'production-recipes.js':['ProductionRecipesTab','./production-recipes.js?v=590'],'attp-audit.js':['CustomerAuditList','./attp-audit.js?v=860'],'attp-documents.js':['ATTPDocumentsTab','./attp-documents.js?v=860'],'personnel.js':['PersonnelInformationTab','./personnel.js?v=638'],'user-guide.js':['UserGuideTab','./user-guide.js?v=645'],'notifications.js':['NotificationsTab','./notifications.js?v=924'],'driver-print-history.js':['DriverPrintHistoryTab','./driver-print-history.js?v=908']};
const SCF_LAZY_PAGE_SCRIPTS={attendance_closing:['attendance-closing.js'],work_schedule:['work-schedule.js'],attendance_today:['attendance-today.js'],workrules:['work-rules.js'],driverprintlog:['driver-print-history.js'],attp_audit:['attp-audit.js','attp-documents.js'],attp_claims:['attp-audit.js','attp-documents.js'],attp_process:['attp-audit.js','attp-documents.js'],attp_standards:['attp-audit.js','attp-documents.js'],attp_daily:['attp-audit.js','attp-documents.js'],attp_legal:['attp-audit.js','attp-documents.js'],personnel:['personnel.js'],depts:['organization.js'],customers:['organization.js'],areas:['organization.js'],workcats:['organization.js'],tasks:['organization.js'],notifications:['notifications.js'],userguide:['user-guide.js'],nccs:['navigation-reports.js'],nccgoods:['navigation-reports.js'],purchaseorders:['navigation-reports.js'],purchasegoods:['navigation-reports.js'],fuelpurchases:['navigation-reports.js'],fuelreport:['navigation-reports.js'],purchasereport:['navigation-reports.js'],maintreport:['navigation-reports.js'],materialusage:['navigation-reports.js'],powderdebtreport:['navigation-reports.js'],orderdetail:['order-detail.js'],salesreport:['navigation-reports.js'],marketsales:['navigation-reports.js'],invoicereport:['navigation-reports.js'],prodreport:['production-closing.js'],prodbom:['production-recipes.js'],prodsummary:['production-closing.js'],syncreport:['navigation-reports.js'],dbusage:['navigation-reports.js'],split:['navigation-reports.js','production-closing.js']};
async function scfLoadPageScripts(page){
  // Nạp tuần tự theo thứ tự cũ trong index.html (attp-audit trước attp-documents).
  for(const file of SCF_LAZY_PAGE_SCRIPTS[page]||[]){
    const [probe,url]=SCF_LAZY_SCRIPT_FILES[file];
    if(typeof globalThis[probe]==='function')continue;
    await scfLoadOptionalScript(probe,url,'Chưa tải được giao diện '+(PTITLES[page]||'màn hình này')+'. Kiểm tra kết nối rồi bấm Thử tải lại.');
  }
}
// Tải trước (không chạy) các tệp nạp sau khi máy rảnh, để service worker lưu lại: trang vẫn mở được khi mất mạng.
function scfPrefetchLazyScripts(){
  if(typeof fetch!=='function'||typeof navigator==='undefined'||navigator.onLine===false)return;
  Object.values(SCF_LAZY_SCRIPT_FILES).forEach(([probe,url])=>{if(typeof globalThis[probe]!=='function')fetch(url,{credentials:'same-origin'}).catch(()=>{});});
}
if(typeof window!=='undefined'&&typeof window.addEventListener==='function')window.addEventListener('load',()=>setTimeout(scfPrefetchLazyScripts,20000),{once:true});
// Kiểm tra thành phần trước khi render: một tệp tải lỗi không được làm trắng trang.
const SCF_PAGE_COMPONENTS={
  workrules:'WorkRulesTab',
  driverprintlog:'DriverPrintHistoryTab',
  'trip-settings':'DeliveryTripSettings AgentRegistrySettings',
  'driver-preview':'DriverMobilePreview DriverOrdersMobile DriverLabelPrintModal',
  kpi4p:'KPI4PTab',
  attp_audit:'ATTPDocumentsTab',attp_claims:'ATTPDocumentsTab',attp_process:'ATTPDocumentsTab',attp_standards:'ATTPDocumentsTab',attp_daily:'ATTPDocumentsTab',attp_legal:'ATTPDocumentsTab',
  'mobile-home':'MobileRestrictedHome',welcome:'WelcomePage',company:'CompanySettings',appearance:'AppearanceSettingsTab',printtemplates:'PrintTemplateSettingsTab',
  personnel:'PersonnelInformationTab PersonnelProfileForm',employees:'EmployeeTab EmpForm CpwModal',permission_settings:'PermissionSettingsTab',
  attendance:'AttendanceTab',attendance_settings:'AttendanceTab',attendance_report:'AttendanceTab',attendance_today:'AttendanceTodayTab',work_schedule:'WorkScheduleTab',attendance_closing:'AttendanceClosingTab',workreport_total:'AttendanceTab',
  advances:'MoneyTab',rewards:'MoneyTab',employee_errors:'EmployeeErrorsTab',employee_uniforms:'EmployeeUniformsTab',leaves:'LeaveTab',
  backup:'BackupTab',materials:'MaterialsTab',assets:'AssetsTab',garages:'GaragesTab',depts:'DeptsTab',products:'ProductsTab',customers:'CustomersTab',areas:'AreasTab',
  prodshifts:'ProdShiftsTab',deliveryrules:'DeliveryRulesTab',deliverysequence:'DeliverySequenceSettingsTab',workcats:'WorkCatsTab',tasks:'TasksTab',
  notifications:'NotificationsTab',userguide:'UserGuideTab',nccs:'NCCTab',nccgoods:'NCCTab',purchaseorders:'PurchaseTab',purchasegoods:'PurchaseTab',
  fuelpurchases:'FuelPurchaseTab',utilityexpenses:'UtilityExpenseTab',fuelreport:'FuelPurchaseReportTab',purchasereport:'PurchaseReportTab',
  maintreport:'MaintenanceReportTab',materialusage:'MaterialUsageReportTab',powderdebtreport:'PowderDebtReportTab',maint_vehicle:'MaintenanceTab',maint_machine:'MaintenanceTab',
  shifts:'ShiftsTab',quotes:'QuotesTab',deliverymobile:'DeliveryOrdersTab AccountingOrdersCompact',delivery:'DeliveryOrdersTab ProductionSummaryPreviewModal',intem:'IntemTab',trips:'TripsTab DriverOrdersMobile DriverLabelPrintModal',workreport_lx:'DriverTripWorkReportTab',
  orderdetail:'OrderDetailListTab',salesreport:'SalesReportTab',marketsales:'SalesDebtReportTab',invoicereport:'InvoiceUploadReportTab TripInvoicePreview',cashflowreport:'FinanceReportTab',
  prodreport:'ProductionReportTab',prodbom:'ProductionRecipesTab',powdersales:'PowderSalesTab',prodsummary:'ProductionSummaryTab ProductionClosingDialog scfClosingAutoScope scfClosingCalculate',prodorders:'ProdOrdersTab WorkshopAssignmentsTab',stock:'StockTab',syncreport:'SyncDataReportTab',dbusage:'SupabaseUsageReportTab',
  split:'ScfSplitView DeliveryOrdersTab ProductionSummaryTab ProductionClosingDialog scfClosingAutoScope InvoiceUploadReportTab TripInvoicePreview SalesDebtReportTab'
};
function scfMissingPageComponents(page){
  const names=SCF_PAGE_COMPONENTS[page]||(PROCESS_POST_KEYS[page]?'ProcessPostsTab':'PlaceholderTab');
  return names.split(' ').filter(name=>typeof globalThis[name]!=='function');
}
async function scfEnsurePageTools(page){
  if(page==='kpi4p'){await scfLoadOptionalScript('KPI4PTab','./kpi-4p.js?v=596');return;}
  if(SCF_LAZY_PAGE_SCRIPTS[page])await scfLoadPageScripts(page);
  const missing=scfMissingPageComponents(page);
  if(missing.length){
    console.warn('Chưa nạp được thành phần giao diện:',page,missing.join(', '));
    throw new Error('Chưa tải được giao diện '+(PTITLES[page]||'màn hình này')+'. Bấm Thử tải lại để tải lại ứng dụng.');
  }
  // Chuyến giao hàng không dùng thư viện Excel/ZIP. Không chặn giao diện bằng
  // hai gói CDN lớn chỉ để mở trang này.
  if(['mobile-home','personnel','welcome','company','appearance','userguide','notifications','syncreport','permission_settings','trips','driver-preview','trip-settings','deliverysequence','delivery','driverprintlog','workrules'].includes(page)||PROCESS_POST_KEYS[page])return Promise.resolve();
  return Promise.all([
    scfLoadOptionalScript('JSZip','https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js'),
    scfLoadOptionalScript('XLSX','https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js')
  ]);
}

const PICONS = {
  deliverymobile:'ti-device-mobile',
  driverprintlog:'ti-printer',
  kpi4p:'ti-chart-bar',
  attp_audit:'ti-clipboard-check',attp_claims:'ti-message-report',attp_process:'ti-list-check',
  attp_standards:'ti-certificate',
  attp_daily:'ti-notebook',
  attp_legal:'ti-file-certificate',
  garages:'ti-building-store',
  purchase:'ti-shopping-cart', tasks:'ti-clipboard-check', notifications:'ti-bell', userguide:'ti-book-2', prodsummary:'ti-clipboard-list',
  prodreport:'ti-report-analytics',prodbom:'ti-adjustments',prodorders:'ti-building-factory', stock:'ti-package', attendance:'ti-face-id', attendance_settings:'ti-settings', attendance_report:'ti-report-analytics', attendance_today:'ti-calendar-stats', work_schedule:'ti-calendar-time', attendance_closing:'ti-lock-check', advances:'ti-cash-banknote', rewards:'ti-scale', employee_errors:'ti-alert-triangle', employee_uniforms:'ti-shirt', personnel:'ti-id-badge',permission_settings:'ti-shield-lock', leaves:'ti-calendar-minus', assets:'ti-building-warehouse', appearance:'ti-typography', printtemplates:'ti-file-spreadsheet',
  workreport_vp:'ti-building', workreport_sx:'ti-building-factory', workreport_lx:'ti-steering-wheel', workreport_total:'ti-report-analytics', workrules:'ti-gavel',
  process_accounting:'ti-file-invoice', process_bun:'ti-tools-kitchen-2', process_pho:'ti-bowl', process_banhcuon:'ti-cookie',
  marketsales:'ti-report-money', invoicereport:'ti-file-alert', powdersales:'ti-bowl', intem:'ti-printer', deliverysequence:'ti-list-numbers',
  cashflowreport:'ti-cash-banknote', powderdebtreport:'ti-report-money', syncreport:'ti-cloud-data-connection', dbusage:'ti-database', purchasegoods:'ti-packages', fuelpurchases:'ti-gas-station', utilityexpenses:'ti-bolt', fuelreport:'ti-gas-station', maintreport:'ti-tool', materialusage:'ti-chart-histogram',
  maint_vehicle:'ti-car', maint_machine:'ti-settings'
};

// V1012: kiểm tra máy chủ mỗi 60 giây (chỉ tài khoản Admin, khi app đang mở và máy có mạng).
// 3 lần liên tiếp không trả lời / lỗi 5xx → báo máy chủ có thể đang treo, kèm nút mở trang Restart project.
const SCF_SERVER_DOWN_AFTER=3;
function scfServerDownNext(state,result,nowMs){
  if(result==='ok')return {fails:0,since:0};
  if(result==='skip')return state;
  return {fails:state.fails+1,since:state.since||nowMs};
}
function ScfServerDownBanner(){
  const[state,setState]=useState({fails:0,since:0});
  const[hidden,setHidden]=useState(0);
  useEffect(()=>{
    let stopped=false,busy=false;
    const probe=async()=>{
      if(stopped||busy||document.hidden)return;
      if(typeof navigator!=='undefined'&&navigator.onLine===false){setState(prev=>scfServerDownNext(prev,'skip',Date.now()));return;}
      busy=true;let result='fail';
      try{const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
        const res=await fetch(SUPA_URL+'/auth/v1/health',{headers:{apikey:SUPA_KEY},cache:'no-store',signal:controller.signal});clearTimeout(timer);
        result=res.ok?'ok':res.status>=500?'fail':'ok';}
      catch{result=typeof navigator!=='undefined'&&navigator.onLine===false?'skip':'fail';}
      finally{busy=false;}
      if(!stopped)setState(prev=>scfServerDownNext(prev,result,Date.now()));
    };
    const timer=setInterval(probe,60000);document.addEventListener('visibilitychange',probe);
    return()=>{stopped=true;clearInterval(timer);document.removeEventListener('visibilitychange',probe);};
  },[]);
  if(state.fails<SCF_SERVER_DOWN_AFTER||hidden===state.since)return null;
  const minutes=Math.max(1,Math.round((Date.now()-state.since)/60000));
  const at=new Date(state.since).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'});
  return h('div',{className:'scf-server-down-banner',role:'alert'},
    h('i',{className:'ti ti-server-off','aria-hidden':true}),
    h('span',null,'Máy chủ Supabase không phản hồi từ '+at+' (khoảng '+minutes+' phút). Nếu mạng của máy này vẫn tốt và tình trạng kéo dài quá 5 phút: Supabase → Settings → General → Restart project (không mất dữ liệu).'),
    h('a',{className:'bp',href:typeof scfSupabaseRestartUrl==='function'?scfSupabaseRestartUrl():'https://supabase.com/dashboard',target:'_blank',rel:'noopener'},'Mở trang Restart'),
    h('button',{type:'button',onClick:()=>setHidden(state.since)},'Ẩn'));
}

function SyncStatus(){
  const[state,setState]=useState(()=>window.scfGetSyncState?window.scfGetSyncState():{status:navigator.onLine?'idle':'offline',pending:0});
  const[reportOpen,setReportOpen]=useState(false);
  useEffect(()=>{
    const update=e=>setState(e.detail||window.scfGetSyncState());
    window.addEventListener('scf-sync-state',update);
    return()=>window.removeEventListener('scf-sync-state',update);
  },[]);
  const map={
    idle:['Đã kết nối','ti-cloud-check'],synced:['Đã đồng bộ','ti-cloud-check'],syncing:['Đang đồng bộ','ti-refresh'],
    offline:['Ngoại tuyến','ti-cloud-off'],error:['Chờ đồng bộ','ti-alert-triangle']
  };
  const item=map[state?.status]||map.idle;
  const label=state?.pending?item[0]+' ('+state.pending+')':item[0];
  const report=reportOpen&&window.scfGetSyncReport?window.scfGetSyncReport():null;
  const reportRows=(report?.items||[]).map(row=>h('div',{key:row.key,style:{padding:'10px 12px',border:'1px solid var(--bd)',borderRadius:'var(--r)',background:'var(--bg2)'}},h('div',{style:{fontWeight:700}},row.label),h('div',{style:{fontSize:12,color:'var(--tx2)',marginTop:4}},row.recordCount+' bản ghi · Sửa lúc '+(row.updatedAt?new Date(row.updatedAt).toLocaleString('vi-VN'):'—')+' · Đã thử '+row.attempts+' lần'),row.errorMessage&&h('div',{role:'alert',style:{fontSize:12,color:'#A32D2D',marginTop:6}},row.errorMessage)));
  const canOpen=!!state?.pending||state?.status==='error'||state?.status==='offline';
  const retry=()=>{if(state?.pending&&state?.status!=='syncing')window.scfFlushPendingWrites?.();};
  const title=state?.detail?(state.detail+(state?.pending?' — Bấm để đồng bộ lại':'')):(state?.pending?'Bấm để đồng bộ lại':label);
  const downloadButton=h('button',{type:'button',onClick:()=>window.scfDownloadSyncDiagnostics?.()},h('i',{className:'ti ti-download'}),'Tải thông tin kiểm tra đồng bộ');
  return h(React.Fragment,null,
    h('span',{className:'sync-status sync-'+(state?.status||'idle'),title,'aria-live':'polite',role:canOpen?'button':undefined,tabIndex:canOpen?0:undefined,onClick:()=>canOpen&&setReportOpen(true),onKeyDown:event=>{if(canOpen&&(event.key==='Enter'||event.key===' ')){event.preventDefault();setReportOpen(true);}},style:canOpen?{cursor:'pointer'}:null},h('i',{className:'ti '+item[1]+(state?.status==='syncing'?' spin':'')}),label),
    reportOpen&&h(Modal,{title:'Chi tiết dữ liệu chờ đồng bộ',lg:'xl',onClose:()=>setReportOpen(false)},h('div',{style:{display:'grid',gap:9,overflowWrap:'anywhere',wordBreak:'break-word',minWidth:0}},state?.detail&&h('div',{style:{padding:'9px 11px',border:'1px solid #f0cf7a',borderRadius:'var(--r)',background:'#fff8e1',color:'#6d4b00'}},h('b',null,'Trạng thái: '),state.detail),reportRows.length?reportRows:h('div',{style:{color:'var(--tx2)'}},'Không có bản ghi trong hàng đợi. Đây là trạng thái lỗi của lần đồng bộ trước; hãy kiểm tra nội dung trạng thái ở trên.'),h('div',{style:{display:'flex',justifyContent:'flex-end',flexWrap:'wrap',gap:8,marginTop:6}},downloadButton,h('button',{onClick:()=>setReportOpen(false)},'Đóng'),h('button',{className:'bp',disabled:state?.status==='syncing'||!(report?.items||[]).length,onClick:()=>{retry();setReportOpen(false);}},h('i',{className:'ti ti-refresh'}),'Đồng bộ ngay'))))
  );
}

// V907: Admin xem các máy đang đăng nhập tài khoản này và đăng xuất từ xa các máy khác.
// V909: thêm danh sách nhân viên: ai đang online (máy nào), ai đã bao lâu không hoạt động/đăng nhập.
function scfAgoText(iso,nowMs=Date.now()){
  const t=Date.parse(String(iso||''));if(!t)return '';
  const m=Math.max(0,Math.floor((nowMs-t)/60000));
  if(m<1)return 'vừa xong';if(m<60)return m+' phút';
  const hrs=Math.floor(m/60);if(hrs<24)return hrs+' giờ'+(m%60?' '+(m%60)+' phút':'');
  const d=Math.floor(hrs/24);return d+' ngày'+(hrs%24&&d<7?' '+(hrs%24)+' giờ':'');
}
// V1034: máy chạy bản app cũ hơn bản đang dùng → nhãn đỏ "Bản cũ" (máy chủ gửi appBuild của từng máy).
function scfBuildNumber(build){const m=String(build||'').match(/^V(\d+)$/);return m?Number(m[1]):0;}
function ScfBuildBadge({build}){
  const mine=scfBuildNumber(typeof SCF_BUILD_VERSION==='string'?SCF_BUILD_VERSION:''),theirs=scfBuildNumber(build);
  if(!theirs)return h('span',{className:'scf-build-badge unknown',title:'Máy này chưa gửi phiên bản app (chưa dùng lại app từ khi máy chủ bắt đầu ghi, hoặc là app FACE MASK)'},'chưa rõ bản');
  return theirs<mine?h('span',{className:'scf-build-badge old',title:'Máy đang chạy '+build+', bản mới nhất '+SCF_BUILD_VERSION+' — cần cập nhật'},'Bản cũ '+build):h('span',{className:'scf-build-badge ok',title:'Đang chạy bản mới nhất'},build);
}
const scfStripBuildLabel=label=>String(label||'').replace(/ · App V\d+$/,'');
function scfSessionWhen(value){const d=new Date(value);return Number.isFinite(d.getTime())?d.toLocaleString('vi-VN',{timeZone:'Asia/Bangkok',hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit'}):'—';}
function scfStaffSessionStatus(person,nowMs=Date.now()){
  if(person.online)return{kind:'online',text:'Đang online'};
  if(!person.lastActiveAt)return{kind:'never',text:'Chưa đăng nhập lần nào'};
  const days=(nowMs-Date.parse(person.lastActiveAt))/86400000;
  return{kind:days>=7?'long':'idle',text:'Không hoạt động '+scfAgoText(person.lastActiveAt,nowMs)+' (lần cuối '+scfSessionWhen(person.lastActiveAt)+')',days};
}
function scfFilterStaffSessions(people,{query='',filter='all',nowMs=Date.now()}={}){
  const q=String(query||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase().trim();
  const rank={online:0,idle:1,long:2,never:3};
  return (people||[]).map(person=>({...person,status:scfStaffSessionStatus(person,nowMs)}))
    .filter(person=>!q||(person.name+' '+person.dept).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase().includes(q))
    .filter(person=>filter==='all'?!person.inactive||person.online:filter==='online'?person.online:filter==='long'?person.status.kind==='long':filter==='never'?person.status.kind==='never':filter==='inactive'?person.inactive:true)
    .sort((a,b)=>rank[a.status.kind]-rank[b.status.kind]||(a.status.kind==='online'?String(b.devices[0]?.lastSeenAt||'').localeCompare(String(a.devices[0]?.lastSeenAt||'')):String(b.lastActiveAt||'').localeCompare(String(a.lastActiveAt||'')))||a.name.localeCompare(b.name,'vi'));
}
// V910: nói rõ kết quả đăng xuất từ xa (máy đang tắt/ẩn app sẽ bị thoát ngay khi mở lại app).
function scfRemoteLogoutMessage(who,removed,adminSelf){
  const base=removed>0?'Đã đăng xuất '+who+' trên '+removed+' máy'+(adminSelf?' khác':'')+'.':'Đã khóa phiên cũ của '+who+(adminSelf?' ở các máy khác':'')+'. Hiện không có máy nào đang mở app.';
  return base+' Máy đang mở app sẽ tự thoát trong khoảng 15 giây; máy đang tắt hoặc để ẩn sẽ thoát ngay khi mở lại app. Đăng nhập lại bằng mật khẩu vẫn được.';
}
function ScfAdminSessionsModal({onClose}){
  const[sessions,setSessions]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[done,setDone]=useState('');
  const[staff,setStaff]=useState(null),[staffError,setStaffError]=useState(''),[query,setQuery]=useState(''),[filter,setFilter]=useState('all');
  const load=()=>{setError('');serverListOwnSessions().then(setSessions).catch(e=>{setSessions([]);setError(e.message||String(e));});};
  const loadStaff=()=>{setStaffError('');serverListAllSessions().then(value=>setStaff({...value,loadedAt:Date.now()})).catch(e=>{setStaff({people:[],loadedAt:Date.now()});setStaffError(e.message||String(e));});};
  useEffect(()=>{load();loadStaff();},[]);
  const others=(sessions||[]).filter(item=>!item.current);
  const logoutOthers=async()=>{
    if(busy)return;
    if(!await window.scfConfirm('Đăng xuất tài khoản Admin này ở tất cả các máy khác? Máy đang dùng vẫn giữ đăng nhập.','Đăng xuất các máy khác',true,'Đăng xuất'))return;
    setBusy(true);setError('');
    try{const result=await serverLogoutOtherSessions();setDone(scfRemoteLogoutMessage('tài khoản Admin',result.removed,true));window.showToast('Đã đăng xuất các máy khác.','success');load();loadStaff();}
    catch(e){setError(e.message||String(e));}finally{setBusy(false);}
  };
  const [kicking,setKicking]=useState('');
  const logoutStaff=async person=>{
    if(kicking)return;
    if(!await window.scfConfirm('Đăng xuất '+person.name+' trên tất cả các máy đang đăng nhập? Nhân viên phải đăng nhập lại bằng mật khẩu.','Đăng xuất nhân viên',true,'Đăng xuất'))return;
    setKicking(person.employeeId);setStaffError('');
    try{const result=await serverLogoutEmployeeSessions(person.employeeId);setDone(scfRemoteLogoutMessage(person.name,result.removed,false));window.showToast('Đã đăng xuất '+person.name+'.','success');loadStaff();}
    catch(e){setStaffError(e.message||String(e));}finally{setKicking('');}
  };
  const nowMs=staff?.now?Date.parse(staff.now)+(Date.now()-(staff.loadedAt||Date.now())):Date.now();
  const rows=staff?scfFilterStaffSessions(staff.people,{query,filter,nowMs}):[];
  const counts=staff?{online:(staff.people||[]).filter(p=>p.online).length,total:(staff.people||[]).filter(p=>!p.inactive).length}:null;
  return h(Modal,{title:'Máy đăng nhập & hoạt động nhân viên',lg:true,onClose},
    h('h4',{className:'scf-session-heading'},'Tài khoản Admin này'),
    sessions===null?h('p',{role:'status'},'Đang tải danh sách máy…'):
    h('div',{className:'scf-session-list'},sessions.map((item,index)=>h('div',{key:index,className:'scf-session-item'+(item.current?' current':'')},
      h('i',{className:'ti '+(item.deviceType==='mobile'?'ti-device-mobile':'ti-device-desktop'),'aria-hidden':true}),
      h('div',null,h('b',null,(scfStripBuildLabel(item.deviceLabel)||'Thiết bị')+(item.current?' · Máy đang dùng':''),' ',h(ScfBuildBadge,{build:item.appBuild})),h('small',null,'Đăng nhập '+scfSessionWhen(item.acquiredAt)+' · Hoạt động '+scfSessionWhen(item.lastSeenAt)+(item.ipAddress?' · IP '+item.ipAddress:'')+' · Mã …'+item.deviceHint)))),
      !sessions.length&&h('p',null,'Không có máy nào khác.')),
    done&&h('p',{role:'status',style:{color:'#0F6E56',fontWeight:700}},done),
    error&&h('p',{role:'alert',style:{color:'#A32D2D'}},error),
    h('p',{className:'scf-session-hint'},'Nút này chỉ đăng xuất các máy khác đang dùng tài khoản Admin này. Muốn đăng xuất một nhân viên, bấm Đăng xuất ở dòng của nhân viên đó bên dưới.'),
    h('div',{className:'scf-session-actions'},
      h('button',{type:'button',className:'bp',style:{background:'#A32D2D',borderColor:'#A32D2D'},disabled:busy||sessions===null,onClick:logoutOthers},h('i',{className:'ti ti-logout'}),busy?' Đang đăng xuất…':' Đăng xuất các máy khác'+(others.length?' ('+others.length+')':''))),
    h('h4',{className:'scf-session-heading'},'Nhân viên',counts&&h('small',null,' · '+counts.online+' đang online / '+counts.total+' nhân viên'),
      h('button',{type:'button',className:'bi',style:{marginLeft:'auto'},title:'Tải lại',onClick:loadStaff},h('i',{className:'ti ti-refresh'}),' Tải lại')),
    h('div',{className:'scf-staff-filters'},
      h('input',{type:'search',placeholder:'Tìm tên hoặc bộ phận…','aria-label':'Tìm nhân viên',value:query,onChange:e=>setQuery(e.target.value)}),
      h('select',{'aria-label':'Lọc trạng thái nhân viên',value:filter,onChange:e=>setFilter(e.target.value)},
        [['all','Tất cả đang làm'],['online','Đang online'],['long','Không hoạt động từ 7 ngày'],['never','Chưa đăng nhập lần nào'],['inactive','Đã nghỉ / tắt tài khoản']].map(([v,l])=>h('option',{key:v,value:v},l)))),
    staffError&&h('p',{role:'alert',style:{color:'#A32D2D'}},staffError),
    staff===null?h('p',{role:'status'},'Đang tải hoạt động nhân viên…'):
    h('div',{className:'tw scf-staff-table'},h('table',null,
      h('thead',null,h('tr',null,['Nhân viên','Bộ phận','Trạng thái','Máy đang đăng nhập',''].map((t,i)=>h('th',{key:i},t)))),
      h('tbody',null,rows.map(person=>h('tr',{key:person.employeeId,className:'scf-staff-'+person.status.kind},
        h('td',null,h('b',null,person.name),person.inactive&&h('small',null,' · đã tắt')),
        h('td',null,person.dept||'—'),
        h('td',null,h('span',{className:'scf-staff-status '+person.status.kind},person.status.text)),
        h('td',null,person.devices.length?person.devices.map((d,index)=>h('div',{key:index,className:'scf-staff-device'+(d.online?' online':'')},
          h('i',{className:'ti '+(d.deviceType==='mobile'?'ti-device-mobile':'ti-device-desktop'),'aria-hidden':true}),
          ' '+(scfStripBuildLabel(d.deviceLabel)||'Thiết bị')+(d.current?' (máy này)':''),' ',h(ScfBuildBadge,{build:d.appBuild}),' · '+(d.online?'đang dùng, ':'')+'hoạt động '+(scfAgoText(d.lastSeenAt,nowMs)||'—')+(scfAgoText(d.lastSeenAt,nowMs)&&scfAgoText(d.lastSeenAt,nowMs)!=='vừa xong'?' trước':'')+(d.ipAddress?' · IP '+d.ipAddress:''))):h('small',null,'—')),
        h('td',null,person.devices.length>0&&!person.devices.some(d=>d.current)&&h('button',{type:'button',className:'bi scf-staff-logout','data-scf-action':'write',disabled:!!kicking,'aria-label':'Đăng xuất '+person.name+' trên tất cả các máy',title:'Đăng xuất nhân viên này trên tất cả các máy',onClick:()=>logoutStaff(person)},h('i',{className:'ti ti-logout'}),kicking===person.employeeId?' Đang đăng xuất…':' Đăng xuất')))),
        !rows.length&&h('tr',null,h('td',{colSpan:5},'Không có nhân viên phù hợp.'))))),
    h(Row,null,h('button',{type:'button',onClick:onClose},'Đóng')));
}

function App(){
  const isFaceMask=window.SCF_APP_VARIANT==='face-mask';
  const employeeStorageKey=isFaceMask?'scf_privileged_employees':'scf_employees';
  const homePage=isFaceMask?'workreport_total':'welcome';
  const [isPhone,setIsPhone]=useState(()=>!!window.matchMedia?.('(max-width:768px)')?.matches);
  useEffect(()=>{const media=window.matchMedia?.('(max-width:768px)');if(!media)return;const update=()=>setIsPhone(media.matches);media.addEventListener?.('change',update);return()=>media.removeEventListener?.('change',update);},[]);
  const[session,setSession]=useLS('scf_session',null);
  const[automaticPlanRevision,setAutomaticPlanRevision]=useState(0);
  const[warehouseMerging,setWarehouseMerging]=useState(false);
  const[splitPanes,setSplitPanes]=useState([]);
  const[adminSessionsOpen,setAdminSessionsOpen]=useState(false);
  const warehouseMergeBusy=React.useRef(false),warehouseMergeAttempts=React.useRef(new Map()),warehouseImportMerging=React.useRef(false),warehouseLiveRef=React.useRef({});
  useEffect(()=>{
    let timer=null;
    const resume=()=>{
      if(window.scfOrderAutomationPending?.())return;
      if(timer)clearTimeout(timer);
      timer=setTimeout(()=>setAutomaticPlanRevision(value=>value+1),250);
    };
    window.addEventListener('scf-sync-state',resume);
    window.addEventListener('online',resume);
    return()=>{if(timer)clearTimeout(timer);window.removeEventListener('scf-sync-state',resume);window.removeEventListener('online',resume);};
  },[]);
  useEffect(()=>{const replaced=async()=>{if(window.__SCF_SESSION_REPLACEMENT_HANDLED)return;window.__SCF_SESSION_REPLACEMENT_HANDLED=true;try{await sb?.auth?.signOut({scope:'local'});}catch{}window.scfClearSensitiveLocalData?.();setSession(null);window.showToast?.('Phiên đăng nhập trên máy này không còn hiệu lực. Hãy đăng nhập lại; chỉ chọn đăng xuất máy cũ nếu đúng là tài khoản đang dùng ở máy khác.','warn',8000);};window.addEventListener('scf-session-replaced',replaced);return()=>window.removeEventListener('scf-session-replaced',replaced);},[]);
  useEffect(()=>{
    if(!SCF_SERVER_AUTH_ENABLED||!session)return;
    let stopped=false,inFlight=null,lastTouch=Date.now();
    const intervalMs=5*60*1000;
    const touch=()=>{
      if(stopped||inFlight||Date.now()-lastTouch<intervalMs)return inFlight;
      lastTouch=Date.now();
      inFlight=serverTouchSession().catch(error=>{
        if(!stopped&&!String(error?.message||'').includes('Phiên đăng nhập không hợp lệ'))console.warn('Session heartbeat:',error?.message||error);
      }).finally(()=>{inFlight=null;});
      return inFlight;
    };
    const timer=setInterval(touch,intervalMs);
    const visible=()=>{if(document.visibilityState==='visible')touch();};
    document.addEventListener('visibilitychange',visible);
    return()=>{stopped=true;clearInterval(timer);document.removeEventListener('visibilitychange',visible);};
  },[session?.id]);
  const[menuHidden,setMenuHidden]=useLS('scf_topnav_hidden',false);
  const[quickTripSummaryOpen,setQuickTripSummaryOpen]=useState(false);
  const[daySummaryOpen,setDaySummaryOpen]=useState(false);
  const[productionPreviewOpen,setProductionPreviewOpen]=useState(false);
  const[productionClosingScope,setProductionClosingScope]=useState(null);
  const[productionClosingWorkshop,setProductionClosingWorkshop]=useState('bun');
  const[preparedProductionPage,setPreparedProductionPage]=useState(null);
  useEffect(()=>{
    const changed=event=>setDaySummaryOpen(!!event.detail?.open);
    window.addEventListener('scf-day-summary-open',changed);
    return()=>window.removeEventListener('scf-day-summary-open',changed);
  },[]);
  const quickSummaryUserRef=React.useRef(null);
  const[employees,_se]=useState(SCF_SERVER_AUTH_ENABLED?[]:DEF_EMPS);
  const[company,_sc]=useState(DEF_COMPANY);
  const[materials,_sm]=useState(DEF_MATERIALS);
  const[assets,_sas]=useState([]);
  const[garages,_sg]=useState([]);
  const[prodCats,_spc]=useState(DEF_PRODCATS);
  const[products,_sp]=useState(DEF_PRODUCTS);
  // V950: phiếu in dùng danh mục sản phẩm để lấy tên & mã in theo khách hàng.
  useEffect(()=>{if(Array.isArray(products)&&products.length)window.__SCF_PRODUCT_CATALOG=products;},[products]);
  const[prodShifts,_sps]=useState(DEF_PROD_SHIFTS);
  const[prodShiftRules,_spr]=useState(DEF_PROD_SHIFT_RULES);
  const[areas,_sar]=useState(DEF_AREAS);
  const[customers,_scu]=useState(DEF_CUSTOMERS);
  const[workcats,_swc]=useState(DEF_WORKCATS);
  const[depts,_sdp]=useState(DEF_DEPTS);
  const[permissionProfiles,_spermissionProfiles]=useState(DEFAULT_PERMISSION_PROFILES);
  const[tasks,_stasks]=useState([]);
  const[nccs,_sncc]=useState([]);
  const[nccGoods,_snccg]=useState([]);
  const[purchases,_spu]=useState([]);
  const[goodsPurchases,_spg]=useState([]);
  const[fuelPurchases,_sfp]=useState([]);
  const[materialMonthOpenings,_smo]=useState([]);
  const[shifts,_ssh]=useState(D_SHIFTS);
  const[quotes,_sq]=useState([]);
  const[allOrders,_soRaw]=useState([]);
  const[allTrips,_stRaw]=useState([]);
  // V1015: dữ liệu tải từ máy chủ → ghép thêm đơn/chuyến cũ đã tải từ kho lưu (nếu có). Sửa trong app dùng setter gốc.
  const _so=React.useCallback(v=>_soRaw(prev=>{const next=typeof v==='function'?v(prev):v;return typeof scfArchiveMergeServer==='function'?scfArchiveMergeServer('scf_orders',next):next;}),[]);
  const _st=React.useCallback(v=>_stRaw(prev=>{const next=typeof v==='function'?v(prev):v;return typeof scfArchiveMergeServer==='function'?scfArchiveMergeServer('scf_trips',next):next;}),[]);
  useEffect(()=>{
    const apply=()=>{_soRaw(prev=>scfArchiveMergeServer('scf_orders',prev));_stRaw(prev=>scfArchiveMergeServer('scf_trips',prev));};
    window.addEventListener('scf-archive-loaded',apply);return()=>window.removeEventListener('scf-archive-loaded',apply);
  },[]);
  const[prodOrders,_spo]=useState([]);
  const[prodActuals,_spa]=useState({});
  const[productionRecipes,_srecipes]=useState([]);
  const[stock,_sstk]=useState([]);
  const[attendance,_sa]=useState([]);
  const[advances,_sadv]=useState([]);
  const[rewards,_srw]=useState([]);
  const[employeeErrors,_see]=useState([]);
  const[employeeUniforms,_seu]=useState([]);
  const[leaves,_slv]=useState([]);
  const[attendanceRequests,_sareq]=useState([]);
  const[workSchedules,_swsch]=useState([]);
  const[attendanceClosings,_sacl]=useState([]);
  const[uiSettings,_sui]=useState(DEF_UI_SETTINGS);
  const[printTemplateSettings,_spt]=useState(DEF_PRINT_TEMPLATE_SETTINGS);
  const[financeEntries,_sfe]=useState([]);
  const[financeDebts,_sfd]=useState([]);
  const[financeOpenings,_sfo]=useState([]);
  const[companyNews,_snews]=useState([]);
  const[internalMessages,_sim]=useState([]);
  const[notifications,_snotifications]=useState([]);
  const[deliveryRules,_sdr]=useState([]);
  const[processPosts,_spp]=useState({});
  window.__SCF_UI_SETTINGS=uiSettings;
  window.__SCF_CUSTOMERS=customers||[];
  window.__SCF_PROD_SHIFTS=prodShifts||[];
  window.__SCF_PROD_SHIFT_RULES=typeof scfProdShiftRulesWithSplit==='function'?scfProdShiftRulesWithSplit(prodShiftRules||[]):(prodShiftRules||[]);
  window.__SCF_SHIFTS=shifts||[];
  window.__SCF_TRIPS=allTrips||[];
  const setEmployees=mkSet(employeeStorageKey,_se);
  const setCompany=mkSet('scf_company',_sc);
  const setMaterials=mkSet('scf_materials',_sm);
  const setAssets=mkSet('scf_assets',_sas);
  const setGarages=mkSet('scf_garages',_sg);
  const setProdCats=mkSet('scf_prodcats',_spc);
  const setProducts=mkSet('scf_products',_sp);
  const setProdShifts=mkSet('scf_prod_shifts',_sps);
  const setProdShiftRules=mkSet('scf_prod_shift_rules',_spr);
  const setAreas=mkSet('scf_areas',_sar);
  const setCustomers=mkSet('scf_customers',_scu);
  const setWorkcats=mkSet('scf_workcats',_swc);
  const setDepts=mkSet('scf_depts',_sdp);
  const setPermissionProfiles=mkSet('scf_permission_profiles',_spermissionProfiles);
  const setTasks=mkSet('scf_tasks',_stasks);
  const setNCCs=mkSet('scf_nccs',_sncc);
  const setNccGoods=mkSet('scf_ncc_goods',_snccg);
  const setPurchases=mkSet('scf_purchases',_spu);
  const setGoodsPurchases=mkSet('scf_goods_purchases',_spg);
  const setFuelPurchases=mkSet('scf_fuelpurchases',_sfp);
  const setMaterialMonthOpenings=mkSet('scf_material_month_openings',_smo);
  const setShifts=mkSet('scf_shifts',_ssh);
  const setQuotes=mkSet('scf_quotes',_sq);
  const saveAllOrders=mkSet('scf_orders',_soRaw);
  const setOrders=(value,planningTrips)=>saveAllOrders(previous=>{
    const visible=previous.filter(item=>scfOrderInViewPeriod(item,cu));
    const updated=typeof value==='function'?value(visible):value;
    const before=new Map(previous.map(o=>[String(o.id),o]));
    const planned=updated.map(incomingOrder=>{
      const previousOrder=before.get(String(incomingOrder.id));
      // Untouched records need no schedule preservation or trip/quantity scan.
      if(previousOrder===incomingOrder)return incomingOrder;
      let order;
      if(previousOrder)order=scfPreserveExistingProductionOrder(previousOrder,incomingOrder);
      else{
        const {kpiAudit,...fresh}=incomingOrder;
        order={...(fresh.productionScheduleCopiedFromTripId?fresh:scfMarkNewProductionOrder(fresh)),automaticPlanningPending:!fresh.productionScheduleCopiedFromTripId,warehouseMergePending:!fresh.warehouseMerged&&fresh.warehouseMergePending===true,createdAtIso:new Date().toISOString(),createdById:String(cu?.id||''),createdBy:cu?.name||incomingOrder.createdBy||''};
      }
      order=scfSyncPendingDeliveryQty(order,planningTrips||allTrips,previousOrder);
      const old=before.get(String(order.id));
      if(old===order)return order;
      const changed=old&&String(old.tripId||'')!==String(order.tripId||'');
      const requested=old&&order.productionScheduleResetAt&&order.productionScheduleResetAt!==old.productionScheduleResetAt;
      // Existing orders keep their stored schedule on unrelated edits.
      if(old&&!changed&&!requested)return order;
      if(!changed&&!['pending','assigned',''].includes(String(order.status||'')))return order;
      const rule=getProdShiftForOrder(order,prodShifts||[],customers||[]);
      return scfApplyAutomaticProduction(order,rule,planningTrips);
    });
    return scfMergePeriodView(previous,planned,cu);
  });
  // V1059: màn hình nhân viên không thấy đơn riêng (xem permissions.js). Lưu từ các màn hình đó giữ nguyên đơn bị ẩn, đúng vị trí cũ.
  const setOrdersView=(value,planningTrips)=>setOrders(visible=>{
    if(!visible.some(o=>scfOrderRestrictedForUser(o,cu)))return typeof value==='function'?value(visible):value;
    const shown=visible.filter(o=>!scfOrderRestrictedForUser(o,cu));
    const next=typeof value==='function'?value(shown):value;
    const byId=new Map((next||[]).map(o=>[String(o.id),o])),used=new Set(),out=[];
    for(const o of visible){const id=String(o.id);if(scfOrderRestrictedForUser(o,cu)){if(!byId.has(id))out.push(o);continue;}if(byId.has(id)&&!used.has(id)){out.push(byId.get(id));used.add(id);}}
    for(const o of next||[]){const id=String(o.id);if(!used.has(id)&&!out.includes(o))out.push(o);}
    return out;
  },planningTrips);
  const saveAllTrips=mkSet('scf_trips',_stRaw);
  const setTrips=value=>saveAllTrips(previous=>scfMergePeriodView(previous,typeof value==='function'?value(previous.filter(item=>scfOrderInViewPeriod(item,cu))):value,cu));
  const setAutoTrips=valOrFn=>_stRaw(prev=>{
    const pending=readSyncQueue().scf_trips;
    if(pending&&pending.mode!=='auto-trips')return prev;
    const next=typeof valOrFn==='function'?valOrFn(prev):valOrFn;
    dbSetAutoTrips(next);
    return next;
  });
  const setProdOrders=mkSet('scf_prodorders',_spo);
  const setProdActuals=mkSet('scf_prod_actuals',_spa);
  const setProductionRecipes=mkSet('scf_production_recipes',_srecipes);
  const setStock=mkSet('scf_stock',_sstk);
  const setAttendance=mkSet('scf_attendance',_sa);
  const setAdvances=mkSet('scf_advances',_sadv);
  const setRewards=mkSet('scf_rewards',_srw);
  const setEmployeeErrors=mkSet('scf_employee_errors',_see);
  const setEmployeeUniforms=mkSet('scf_employee_uniforms',_seu);
  const setLeaves=mkSet('scf_leaves',_slv);
  const setAttendanceRequests=mkSet('scf_attendance_requests',_sareq);
  const setWorkSchedules=mkSet('scf_work_schedules',_swsch);
  const setAttendanceClosings=mkSet('scf_attendance_closings',_sacl);
  const setUiSettings=mkSet('scf_ui_settings',_sui);
  const setPrintTemplateSettings=mkSet('scf_print_template_settings',_spt);
  const setFinanceEntries=mkSet('scf_finance_entries',_sfe);
  const setFinanceDebts=mkSet('scf_finance_debts',_sfd);
  const setFinanceOpenings=mkSet('scf_finance_openings',_sfo);
  const mkCommunitySet=(key,setter)=>valOrFn=>setter(prev=>{
    const next=typeof valOrFn==='function'?valOrFn(prev):valOrFn;
    if(next===prev)return prev;
    dbSet(key,next);
    return next;
  });
  const setCompanyNews=mkCommunitySet('scf_company_news',_snews);
  const setInternalMessages=mkCommunitySet('scf_internal_messages',_sim);
  const setNotifications=mkCommunitySet('scf_notifications',_snotifications);
  const setDeliveryRules=mkCommunitySet('scf_delivery_rules',_sdr);
  const setProcessPosts=processPage=>valOrFn=>_spp(prev=>{
    const current=prev?.[processPage]||[];
    const next=typeof valOrFn==='function'?valOrFn(current):valOrFn;
    dbSet(PROCESS_POST_KEYS[processPage],next);
    return {...(prev||{}),[processPage]:next};
  });
  const refreshCommunityData=React.useCallback(async()=>{
    try{await Promise.all(['company_news','internal_messages','notifications'].map(key=>dataLoaderRef.current.load(key,true)));}
    catch(error){window.showToast?.(error.message||'Chưa làm mới được dữ liệu.','error');}
  },[]);
  const[loading,setLoading]=useState(true);
  const[col,setCol]=useState(false);
  const[page,setPage]=useLS(isFaceMask?'facemask_last_page':'scf_last_page',homePage);
  useEffect(()=>{if(page==='deliverymobile')setPage('delivery');},[page]);
  const[authEmployee,setAuthEmployee]=useState(null);
  const[bootError,setBootError]=useState('');
  const[bootStatus,setBootStatus]=useState('');
  const[bootAttempt,setBootAttempt]=useState(0);
  const[pageError,setPageError]=useState('');
  const[pageAttempt,setPageAttempt]=useState(0);
  const[offlineInfo,setOfflineInfo]=useState(null);
  const[readyPage,setReadyPage]=useState(null);
  const[autoSyncReady,setAutoSyncReady]=useState(true);
  const dataLoaderRef=React.useRef(null);
  useEffect(()=>{
    const receive=event=>{
      const {key,value,writeToken}=event.detail||{};
      if(readSyncQueue()[key]?.updatedAt!==writeToken)return;
      if(key==='scf_prod_actuals'&&value&&typeof value==='object'&&!Array.isArray(value)){_spa(value);return;}
      if(!Array.isArray(value))return;
      // Apply the server's merged record through raw setters, without queuing
      // another write or overwriting a newer local edit.
      if(key==='scf_trips')_st(value);
      if(key==='scf_orders')_so(normalizeOrdersForStorage(value));
      if(key==='scf_production_recipes')_srecipes(value);
      if(key==='scf_shifts')_ssh(value);
      if(key==='scf_prod_shifts')_sps(value);
      if(key==='scf_prod_shift_rules')_spr(value);
      if(key==='scf_customers')_scu(value);
    };
    window.addEventListener('scf-collection-reconciled',receive);
    return()=>window.removeEventListener('scf-collection-reconciled',receive);
  },[]);
  const cu=SCF_SERVER_AUTH_ENABLED
    ?(authEmployee&&(employees.find(e=>String(e.id)===String(authEmployee.id))||authEmployee))
    :(session?employees.find(e=>String(e.id)===String(session.id)):null);
  // V995: phụ thuộc theo NỘI DUNG quyền, không theo tham chiếu mảng. Mỗi lần đồng bộ danh sách nhân viên tạo mảng quyền mới
  // dù không đổi → trước đây tải lại cả màn hình, làm đóng khung đang sửa (vd Sửa nhân viên khi đang gõ).
  const cuPermissionKey=JSON.stringify(cu?.permissions||[]),cuMobilePermissionKey=JSON.stringify(cu?.mobilePermissions||{});
  const viewDays=orderHistoryDays(cu),viewToday=isoDate();
  const orders=React.useMemo(()=>allOrders.filter(item=>scfOrderInViewPeriod(item,cu)),[allOrders,cu?.id,viewDays,viewToday]);
  const ordersView=React.useMemo(()=>scfOrdersVisibleTo(orders,cu),[orders,cu?.id,cu?.role]);
  const trips=React.useMemo(()=>allTrips.filter(item=>scfOrderInViewPeriod(item,cu)),[allTrips,cu?.id,viewDays,viewToday]);
  const cuAccessDepartments=employeeDepartments(cu);
  quickSummaryUserRef.current=cu;
  const mobileStartTarget=user=>!isFaceMask&&isPhone?scfMobileStartTarget(user):'';
  const canOpenCurrentPage=user=>scfCanOpenUserPage(user,page,{mobile:isPhone,faceMask:isFaceMask});
  const safeHomePage=user=>!isFaceMask&&isPhone?scfMobileFallbackPage(user):homePage;
  const applyMobileStart=user=>{const target=mobileStartTarget(user);if(target)setPage(target==='quick-summary'?scfMobileSummaryHost(user):target);};
  useEffect(()=>setQuickTripSummaryOpen(mobileStartTarget(cu)==='quick-summary'),[cu?.id]);
  const loadQuickSummaryData=async()=>{
    const owner=quickSummaryUserRef.current;
    const ownerId=String(owner?.id||''),ownerAccess=scfQuickSummaryAccessKey(owner);
    const data=await scfLoadQuickTripSummaryData(owner);
    const current=quickSummaryUserRef.current;
    if(!current||String(current.id)!==ownerId||scfQuickSummaryAccessKey(current)!==ownerAccess||!canViewTripQuickSummary(current)||!canMobileFeature(current,'quick-summary'))throw Error('Phiên đăng nhập hoặc quyền xem đã thay đổi. Hãy mở lại đơn tổng.');
    _st(data.trips);_so(data.orders);_sp(data.products);_scu(data.customers);_spc(data.prodCats);
    return data;
  };
  const loadProductionPreviewData=async()=>{
    const owner=quickSummaryUserRef.current,loader=dataLoaderRef.current;
    const allowed=user=>!!user&&canAccess(user.role,'prodsummary',user.permissions,employeeDepartments(user));
    if(!loader||!allowed(owner))throw Error('Tài khoản chưa được cấp quyền xem tổng hợp sản xuất.');
    const ownerKey=scfQuickSummaryAccessKey(owner);
    const finishLive=async(refresh=false)=>{
    await Promise.all([...SCF_PAGE_DATA.prodsummary.map(key=>loader.load(key,refresh||key==='prod_actuals')),scfEnsurePageTools('prodsummary')]);
    if(loader!==dataLoaderRef.current||!allowed(quickSummaryUserRef.current)||scfQuickSummaryAccessKey(quickSummaryUserRef.current)!==ownerKey)throw Error('Phiên đăng nhập hoặc quyền xem đã thay đổi. Hãy mở lại cửa sổ.');
    };
    const prepared=typeof scfReadPreparedSummary==='function'?await scfReadPreparedSummary('production',isoDate()):null;
    if(loader!==dataLoaderRef.current||!allowed(quickSummaryUserRef.current)||scfQuickSummaryAccessKey(quickSummaryUserRef.current)!==ownerKey)throw Error('Quyền xem đã thay đổi.');
    if(prepared?.ready&&prepared.payload?.rows){const liveReady=finishLive(true);liveReady.catch(()=>{});return {prepared,liveReady};}
    await finishLive();
  };
  useEffect(()=>setProductionPreviewOpen(false),[cu?.id,page]);
  useEffect(()=>{if(!cu||!canAccess(cu.role,'prodsummary',cu.permissions,employeeDepartments(cu)))setProductionPreviewOpen(false);},[cu?.role,cuPermissionKey,employeeDepartmentLabel(cu)]);
  const resources={
    company:[DEF_COMPANY,_sc,v=>({...DEF_COMPANY,...v})],ui_settings:[DEF_UI_SETTINGS,_sui,normalizeUiSettings],
    materials:[[],_sm],assets:[[],_sas],garages:[[],_sg],prodcats:[[],_spc],
    products:[[],_sp,v=>v.map(normalizeProductWeight)],customers:[[],_scu],areas:[[],_sar],
    workcats:[[],_swc],depts:[[],_sdp],permission_profiles:[DEFAULT_PERMISSION_PROFILES,_spermissionProfiles,normalizePermissionProfiles],
    tasks:[[],_stasks],nccs:[[],_sncc],ncc_goods:[[],_snccg],purchases:[[],_spu],goods_purchases:[[],_spg],
    fuelpurchases:[[],_sfp],material_month_openings:[[],_smo],quotes:[[],_sq],
    orders:[[],_so,normalizeOrdersForStorage],trips:[[],_st],prodorders:[[],_spo],stock:[[],_sstk],
    attendance:[[],_sa],advances:[[],_sadv],rewards:[[],_srw],employee_errors:[[],_see],employee_uniforms:[[],_seu],leaves:[[],_slv],attendance_requests:[[],_sareq],work_schedules:[[],_swsch],attendance_closings:[[],_sacl],
    production_recipes:[[],_srecipes],print_template_settings:[DEF_PRINT_TEMPLATE_SETTINGS,_spt,normalizePrintTemplateSettings],prod_actuals:[{},_spa],
    shifts:[[],_ssh],prod_shifts:[[],_sps],prod_shift_rules:[[],_spr],
    finance_entries:[[],_sfe],finance_debts:[[],_sfd],finance_openings:[[],_sfo],
    company_news:[[],_snews],internal_messages:[[],_sim],notifications:[[],_snotifications],delivery_rules:[[],_sdr],
    ...Object.fromEntries(Object.entries(PROCESS_POST_KEYS).map(([name,key])=>[key.replace(/^scf_/,''),[[],value=>_spp(prev=>({...prev,[name]:value}))]]))
  };
  const requiredKeys=scfPageDataKeys(page,Object.keys(resources));
  const pageReady=readyPage===page&&!pageError&&!!cu&&canOpenCurrentPage(cu);
  const browserNavReadyRef=React.useRef(false);
  const browserPopRef=React.useRef(false);
  const[serverAuthReady,setServerAuthReady]=useState(false);
  useEffect(()=>{
    if(!SCF_SERVER_AUTH_ENABLED||!serverAuthReady||!cu)return;
    const ownerId=String(cu.id);let stopped=false,busy=false,lastAttempt=0;
    const refresh=async()=>{
      if(stopped||busy||document.hidden||!navigator.onLine||Date.now()-lastAttempt<15000)return;
      busy=true;lastAttempt=Date.now();
      try{const context=await serverLoadEmployeeContext(12000),next=context.currentEmployee;
        if(stopped||!next||String(next.id)!==ownerId||String(quickSummaryUserRef.current?.id||'')!==ownerId)return;
        window.__SCF_CURRENT_EMPLOYEE=next;
        _se(previous=>{const old=previous.find(employee=>String(employee.id)===ownerId);if(old&&JSON.stringify(old)===JSON.stringify(next))return previous;return old?previous.map(employee=>String(employee.id)===ownerId?next:employee):[...previous,next];});
        setAuthEmployee(previous=>previous&&String(previous.id)===ownerId&&JSON.stringify(previous)!==JSON.stringify(next)?next:previous);
      }catch(error){console.warn('Employee permission refresh:',error?.message||error);}
      finally{busy=false;}
    };
    const timer=setInterval(refresh,60000);window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh);
    return()=>{stopped=true;clearInterval(timer);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);};
  },[serverAuthReady,cu?.id]);

  useEffect(()=>{
    const onPopState=e=>{
      browserPopRef.current=true;
      setPage(e.state?.scfPage||homePage);
    };
    window.addEventListener('popstate',onPopState);
    return()=>window.removeEventListener('popstate',onPopState);
  },[]);
  useEffect(()=>{
    if(!browserNavReadyRef.current){
      history.replaceState({...history.state,scfPage:homePage},'');
      if(page!==homePage)history.pushState({...history.state,scfPage:page},'');
      browserNavReadyRef.current=true;
      return;
    }
    if(browserPopRef.current){
      browserPopRef.current=false;
      return;
    }
    history.pushState({...history.state,scfPage:page},'');
  },[page]);
  // V904: rời chế độ chia màn hình về trang trước (hoặc Đơn hàng).
  // V1028: Thoát chia → luôn về Đơn hàng (không quay lại trang cũ như trang thời tiết) và hiện lại menu.
  const exitSplitView=()=>{setMenuHidden(false);setPage(scfCanOpenUserPage(cu,'delivery',{mobile:isPhone,faceMask:isFaceMask})?'delivery':homePage);};
  const goBackPage=()=>{
    if(page===homePage)return;
    if(history.state?.scfPage===page)history.back();
    else setPage(safeHomePage(cu));
  };
  useEffect(()=>{
    let cancelled=false;
    setLoading(true);setBootError('');setBootStatus('Đang kiểm tra phiên đăng nhập...');setServerAuthReady(false);setAuthEmployee(null);setReadyPage(null);
    window.__SCF_CURRENT_EMPLOYEE=null;
    dataLoaderRef.current?.dispose();
    const loader=createScfDataLoader(
      // V996: mất mạng thì đọc bản chép trên máy (chỉ xem); có mạng thì tải máy chủ và chép lại để xem ngoại tuyến.
      key=>window.__SCF_OFFLINE_MODE?Promise.resolve().then(()=>window.scfOfflineCollection('scf_'+key)):dbGetRequired('scf_'+key,resources[key][0]).then(value=>{window.scfOfflineRemember?.('scf_'+key,value);return value;}),
      (key,value)=>{
        const[,setter,normalize]=resources[key],next=normalize?normalize(value):value;
        if(key==='orders'||key==='trips')setter(previous=>scfReuseUnchangedRecords(previous,next));
        else setter(next);
      }
    );
    dataLoaderRef.current=loader;
    // V996: vào bằng bản chép trên máy (chỉ xem) khi không tới được máy chủ.
    const tryOffline=async()=>{
      const snap=typeof window.scfOfflineLoad==='function'?await window.scfOfflineLoad().catch(()=>null):null;
      if(!snap||cancelled)return false;
      window.__SCF_OFFLINE_MODE=snap;window.__SCF_CURRENT_EMPLOYEE=snap.current;
      setOfflineInfo({savedAt:snap.savedAt});
      applyMobileStart(snap.current);_se(snap.employees||[snap.current]);setAuthEmployee(snap.current);setSession({id:snap.current.id});
      return true;
    };
    (async()=>{
      try{
        if(SCF_SERVER_AUTH_ENABLED){
          if(typeof navigator!=='undefined'&&navigator.onLine===false&&await tryOffline())return;
          const retryableRemoteError=error=>{
            const message=String(error?.message||'');
            return error?.code==='SCF_REMOTE_TIMEOUT'||/Supabase timeout|Failed to fetch|Failed to send a request|NetworkError|Load failed|không kết nối được máy chủ|Máy chủ xác thực đang gặp lỗi|Không tải được danh sách nhân viên/i.test(message);
          };
          const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
          const retryRemote=async(task,label)=>{
            const maxAttempts=3;
            let lastError;
            for(let attempt=1;attempt<=maxAttempts;attempt++){
              if(cancelled)return null;
              setBootStatus(attempt===1?label:(label+' — đang thử lại '+attempt+'/'+maxAttempts+'...'));
              try{return await task();}
              catch(error){
                lastError=error;
                if(!retryableRemoteError(error)||attempt===maxAttempts)throw error;
                await wait(attempt*1200);
              }
            }
            throw lastError;
          };
          const authSession=await retryRemote(()=>withRemoteTimeout(getServerAuthSession(),12000),'Đang kiểm tra phiên đăng nhập...');
          if(cancelled)return;
          if(!authSession){setSession(null);_se([]);return;}
          const employeeId=String(authSession.user?.app_metadata?.employee_id||'');
          if(!employeeId)throw new Error('Phiên đăng nhập thiếu mã nhân viên. Vui lòng đăng nhập lại.');
          const context=await retryRemote(()=>serverLoadEmployeeContext(12000),'Đang tải hồ sơ từ máy chủ...');
          if(cancelled)return;
          const current=context.currentEmployee;
          if(!current||String(current.id)!==employeeId)throw new Error('Chưa tải được hồ sơ của tài khoản đang đăng nhập.');
          window.__SCF_CURRENT_EMPLOYEE=current;
          window.scfOfflineSetIdentity?.({employeeId:current.id,authUserId:authSession.user?.id,current,employees:context.employees}).catch?.(()=>{});
          applyMobileStart(current);_se(context.employees);setAuthEmployee(current);setSession({id:current.id});
        }else{
          const rows=await dbGet(employeeStorageKey,DEF_EMPS);
          if(cancelled)return;
          const current=rows.find(employee=>String(employee.id)===String(session?.id));
          if(current)applyMobileStart(current);
          _se(rows);
        }
      }catch(err){
        const offlineMessage=/Supabase timeout|Failed to fetch|Failed to send a request|NetworkError|Load failed|không kết nối được máy chủ|Máy chủ xác thực đang gặp lỗi|Không tải được danh sách nhân viên|SCF_REMOTE_TIMEOUT/i.test(String(err?.message||'')+' '+String(err?.code||''));
        if(!cancelled&&SCF_SERVER_AUTH_ENABLED&&offlineMessage&&await tryOffline()){setBootError('');return;}
        if(!cancelled&&String(err?.message||'').includes('Phiên đăng nhập không hợp lệ')){
          window.scfOfflineClear?.();
          _se([]);setBootError('');
          window.dispatchEvent(new CustomEvent('scf-session-replaced'));
        }else if(!cancelled){
          const message=String(err?.message||'');
          setBootError(/Supabase timeout|Failed to fetch|Failed to send a request|NetworkError|Load failed|không kết nối được máy chủ|Máy chủ xác thực đang gặp lỗi|Không tải được danh sách nhân viên/i.test(message)
            ?'Máy chủ phản hồi chậm sau 3 lần thử. Phiên đăng nhập vẫn được giữ và app sẽ tự thử lại.'
            :(message||'Không tải được hồ sơ đăng nhập.'));
        }
      }
      finally{if(!cancelled){setBootStatus('');setServerAuthReady(true);setLoading(false);}}
    })();
    return()=>{cancelled=true;loader.dispose();};
  },[bootAttempt]);
  useEffect(()=>{
    if(!bootError)return;
    const retry=()=>setBootAttempt(value=>value+1);
    const timer=navigator.onLine?setTimeout(retry,30000):null;
    window.addEventListener('online',retry,{once:true});
    return()=>{if(timer)clearTimeout(timer);window.removeEventListener('online',retry);};
  },[bootError]);
  useEffect(()=>{
    if(!serverAuthReady||bootError||!cu)return;
    if(isFaceMask&&!['admin','administrator'].includes(String(cu.role||'').toLowerCase()))return;
    if(!canOpenCurrentPage(cu))return;
    let cancelled=false;
    setReadyPage(null);setPageError('');
    const loader=dataLoaderRef.current;
    setPreparedProductionPage(null);
    if(page==='prodsummary'&&typeof scfReadPreparedSummary==='function'){
      const ownerKey=scfQuickSummaryAccessKey(cu);
      scfReadPreparedSummary('production',isoDate()).then(prepared=>{
        if(!cancelled&&prepared?.ready&&prepared.payload?.rows&&ownerKey===scfQuickSummaryAccessKey(quickSummaryUserRef.current))setPreparedProductionPage({...prepared,ownerKey});
      }).catch(()=>{});
    }
    Promise.all([...requiredKeys.map(key=>loader.load(key)),scfEnsurePageTools(page)])
      .then(()=>{if(!cancelled){setAutoSyncReady(true);setReadyPage(page);}})
      .catch(error=>{if(!cancelled)setPageError(error.message||'Không tải được dữ liệu màn hình.');});
    return()=>{cancelled=true;};
  },[serverAuthReady,bootError,cu?.id,cuPermissionKey,cuMobilePermissionKey,employeeDepartmentLabel(cu),page,pageAttempt,isPhone]);
  useEffect(()=>{
    const vars=uiSettingsToCssVars(uiSettings);
    Object.entries(vars).forEach(([key,val])=>document.documentElement.style.setProperty(key,val));
  },[uiSettings]);
  useEffect(()=>{
    const onShortcut=e=>{
      if(!(e.ctrlKey&&e.shiftKey)) return;
      if(String(e.key||'').toLowerCase()!=='a') return;
      e.preventDefault();
      setMenuHidden(v=>!v);
    };
    document.addEventListener('keydown',onShortcut,true);
    return()=>document.removeEventListener('keydown',onShortcut,true);
  },[]);
  // V996: đang xem ngoại tuyến → thử máy chủ khi có mạng lại / mỗi 20 giây; tới được thì tải lại app (bỏ chế độ chỉ xem).
  useEffect(()=>{
    if(!offlineInfo)return;
    let stopped=false,busy=false;
    const probe=async()=>{
      if(stopped||busy||(typeof navigator!=='undefined'&&navigator.onLine===false))return;busy=true;
      try{const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6000);const res=await fetch(SUPA_URL+'/auth/v1/health',{headers:{apikey:SUPA_KEY},cache:'no-store',signal:controller.signal});clearTimeout(timer);if(res.ok&&!stopped)location.reload();}
      catch{}finally{busy=false;}
    };
    window.addEventListener('online',probe);const timer=setInterval(probe,20000);
    return()=>{stopped=true;window.removeEventListener('online',probe);clearInterval(timer);};
  },[offlineInfo]);

  useEffect(()=>{
    if(loading||bootError||!cu||!pageReady||!sb)return;
    const keys=requiredKeys.filter(key=>['orders','trips','notifications','assets'].includes(key));
    let stopped=false,busy=false;
    const refresh=async()=>{
      if(stopped||busy||warehouseMergeBusy.current||document.hidden||!navigator.onLine)return;
      busy=true;window.__SCF_TRIP_REFRESH_BUSY=true;
      try{
        const watchedKeys=[...keys];
        if((productionPreviewOpen||page==='prodsummary'||page==='split')&&canAccess(cu.role,'prodsummary',cu.permissions,cuAccessDepartments))for(const key of SCF_PAGE_DATA.prodsummary)if(dataLoaderRef.current?.loaded.has(key)&&!watchedKeys.includes(key))watchedKeys.push(key);
        if(!isFaceMask&&canAccess(cu.role,'assets',cu.permissions,cuAccessDepartments)&&dataLoaderRef.current?.loaded.has('assets')&&!watchedKeys.includes('assets'))watchedKeys.push('assets');
        const changed=await dbGetChangedKeys(watchedKeys.map(key=>'scf_'+key));
        const changedKeys=changed.map(key=>key.replace(/^scf_/,''));
        if(!changedKeys.length)return;
        const tripRefresh=changedKeys.some(key=>key==='orders'||key==='trips');
        // Read both sides of the link before running any automatic repair.
        // One version poll may observe the order write before its trip write.
        if(tripRefresh)for(const key of ['orders','trips'])if(keys.includes(key)&&!changedKeys.includes(key))changedKeys.push(key);
        if(tripRefresh)setAutoSyncReady(false);
        const results=await Promise.allSettled(changedKeys.map(key=>dataLoaderRef.current.load(key,true)));
        if(tripRefresh&&!stopped&&results.every(result=>result.status==='fulfilled'))setAutoSyncReady(true);
      }catch(e){console.warn('Auto sync:',e.message||e);}
      finally{busy=false;window.__SCF_TRIP_REFRESH_BUSY=false;}
    };
    // Phát hiện thay đổi từ máy khác nhanh hơn để giảm thời gian chờ giữa
    // hai kế toán cùng nhập đơn; chỉ truy vấn phiên bản, chỉ tải lại khi có đổi.
    const tm=setInterval(refresh,15000);
    document.addEventListener('visibilitychange',refresh);
    window.scfSyncNow=refresh;
    return()=>{stopped=true;clearInterval(tm);document.removeEventListener('visibilitychange',refresh);if(window.scfSyncNow===refresh)delete window.scfSyncNow;};
  },[loading,bootError,cu?.id,page,pageReady,productionPreviewOpen]);

  /* ── V1057: đơn bán có hàng hóa vừa lưu/sửa/hủy trên máy này → nhờ máy chủ tạo/sửa đơn mua nháp theo phần thiếu ── */
  const goodsAutoSigRef=React.useRef(null),goodsAutoTimerRef=React.useRef(0);
  useEffect(()=>{
    if(loading||!cu||isFaceMask||typeof invokeScfAuth!=='function'||typeof isGoodsProduct!=='function')return;
    const goodsIds=new Set((products||[]).filter(p=>isGoodsProduct(p,prodCats||[])).map(p=>String(p.id)));
    if(!goodsIds.size)return;
    const cut=(()=>{const d=new Date(Date.now()-86400000);return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();})();
    const dayKey=v=>{const m=String(v||'').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);return m?Number(m[3])*10000+Number(m[2])*100+Number(m[1]):0;};
    const sig=new Map();
    for(const o of allOrders||[]){
      if(dayKey(o?.deliveryDate)<cut)continue;
      const lines=(o.lines||[]).filter(l=>goodsIds.has(String(l.productId)));if(!lines.length)continue;
      sig.set(String(o.id),{by:String(o.updatedBy||o.createdBy||''),s:JSON.stringify([o.status||'',o.tripId||'',o.deliveryDate||'',lines.map(l=>[l.productId,l.qtyProd,l.purchasePrice||0])])});
    }
    const prev=goodsAutoSigRef.current;goodsAutoSigRef.current=sig;
    if(!prev)return;
    const mine=name=>!!name&&name===String(cu.name||'');
    let trigger=false;
    for(const [id,item] of sig){const old=prev.get(id);if((!old||old.s!==item.s)&&mine(item.by)){trigger=true;break;}}
    if(!trigger)for(const [id,old] of prev)if(!sig.has(id)&&mine(old.by)){trigger=true;break;}
    if(!trigger)return;
    clearTimeout(goodsAutoTimerRef.current);
    goodsAutoTimerRef.current=setTimeout(async()=>{
      try{const {data}=await invokeScfAuth({body:{action:'goods_auto_purchase',operation:'sync'}},45000);
        const r=data?.sync;if(r?.enabled&&(r.created||r.updated||r.cancelled)){window.scfSyncNow?.();if(r.created)window.showToast?.('Đã tự tạo '+r.created+' đơn mua hàng hóa nháp cho phần thiếu kho.','info',6000);}
      }catch(error){console.warn('Tự động mua hàng hóa chưa chạy được:',error?.message||error);}
    },12000);
  },[loading,cu?.id,isFaceMask,allOrders,products,prodCats]);
  useEffect(()=>()=>clearTimeout(goodsAutoTimerRef.current),[]);

  /* ── TẠO CHUYẾN TRƯỚC 3 NGÀY VÀ TỰ XẾP ĐƠN PHÙ HỢP ── */
  useEffect(()=>{
    const automationUser=cu;
    const tripInputsReady=['orders','trips','shifts','prod_shifts','customers'].every(key=>dataLoaderRef.current?.loaded.has(key));
    if(loading||!pageReady||!autoSyncReady||!tripInputsReady||!['delivery','deliverymobile','trips','orderdetail','prodshifts','split'].includes(page)||isFaceMask||!automationUser||!canAccess(automationUser.role,page==='deliverymobile'?'deliverymobile':'delivery',automationUser.permissions,automationUser.dept)||!canWrite(automationUser.role,page==='deliverymobile'?'deliverymobile':'delivery',automationUser.permLevels)||!shifts?.length)return;
    // Chờ lần lưu đơn/chuyến trước được xác nhận rồi mới sửa tối đa 25 đơn.
    // Như vậy các đợt không bị gộp thành một lần ghi toàn bộ danh sách lớn.
    if(!navigator.onLine||warehouseMergeBusy.current||window.scfOrderAutomationPending?.())return;
    const usableTrip=t=>!t?.driverDispatchedAt&&!['active','completion_pending','completed','cancelled'].includes(String(t?.status||''));
    // V1021: chuyến/đơn cũ tải từ kho lưu chỉ để xem — tự động xếp đơn, tính lại khối lượng không được đụng vào (không sửa lịch sử).
    const archived=(key,list)=>typeof window.scfArchiveIsArchived==='function'?new Set((list||[]).filter(item=>window.scfArchiveIsArchived(key,item?.id)).map(item=>String(item.id))):new Set();
    const oldTripIds=archived('scf_trips',trips),oldOrderIds=archived('scf_orders',orders);
    const allTrips0=trips||[],allOrders0=orders||[];
    const hotTrips=oldTripIds.size?allTrips0.filter(t=>!oldTripIds.has(String(t?.id||''))):allTrips0;
    const hotOrders=oldOrderIds.size?allOrders0.filter(o=>!oldOrderIds.has(String(o?.id||''))):allOrders0;
    const withOld=(all,next,oldIds)=>{
      if(!oldIds.size)return next;
      const byId=new Map(next.map(item=>[String(item?.id||''),item])),used=new Set(),out=[];
      for(const item of all){const id=String(item?.id||'');if(oldIds.has(id)){out.push(item);continue;}if(byId.has(id)&&!used.has(id)){out.push(byId.get(id));used.add(id);}}
      for(const item of next){const id=String(item?.id||'');if(!used.has(id))out.push(item);}
      return out;
    };
    const linkedTripIds=new Set((allOrders0||[]).filter(o=>!['cancelled','done','failed'].includes(String(o?.status||''))).map(o=>String(o?.tripId||'')).filter(Boolean));
    // Chuyến được lập trước theo lịch phải được giữ lại dù chưa có đơn.
    const keptTrips=(hotTrips||[]).filter(t=>!(t?.autoCreated&&!t?.autoPlanned&&usableTrip(t)&&!(t.orderIds||[]).length&&!linkedTripIds.has(String(t.id||''))));
    const advance=scfCreateAdvanceTripWindow(keptTrips,shifts||[],fmtDate(),3,automationUser.name||'Hệ thống');
    const planned=scfPlanAutomaticOrders(hotOrders,advance.trips,prodShifts,customers,automationUser.name,25,{pendingOnly:true});
    const workingTrips=planned.trips,nextOrders=planned.orders;
    let tripsChanged=keptTrips.length!==(hotTrips||[]).length||advance.changed||planned.tripsChanged;
    // Repair only fields accepted by the automatic endpoint, so applying its
    // merged response reaches a stable state instead of queuing another save.
    // V1053: đối chiếu thành viên chuyến với TẤT CẢ đơn đang có trên máy (kể cả đơn tải từ kho lưu để xem),
    // nếu không chuyến cũ vừa về khối hằng ngày sẽ bị ghi danh sách đơn trống (mất chuyến trong Báo công lái xe).
    const reconciled=scfReconcileTripOrderLinks(workingTrips,withOld(allOrders0,nextOrders,oldOrderIds),products||[],{automaticWrite:true});
    if(reconciled.changed)tripsChanged=true;
    if(tripsChanged)setAutoTrips(withOld(allTrips0,reconciled.trips,oldTripIds));
    if(planned.changed)setOrders(withOld(allOrders0,nextOrders,oldOrderIds),workingTrips);
    // V1045: báo lái xe khi có đơn mới tự vào chuyến đã được tự giao lúc 19:00.
    if(planned.changed&&typeof addNotification==='function'){
      const before=new Map((hotOrders||[]).map(o=>[String(o?.id||''),String(o?.tripId||'')]));
      const tripMap=new Map(workingTrips.map(t=>[String(t.id),t]));
      for(const order of nextOrders){
        const tid=String(order?.tripId||'');if(!tid||before.get(String(order?.id||''))===tid)continue;
        const trip=tripMap.get(tid);if(!scfAutoDispatchedOpen(trip)||!trip.driverId)continue;
        addNotification({recipientId:trip.driverId,title:'Có đơn mới vào chuyến',message:(order.pointName||order.customer||order.id)+' · '+(trip.shiftName||trip.id)+' - '+trip.deliveryDate,icon:'ti-package',sourceType:'order',sourceId:order.id,targetPage:'trips'});
      }
    }
  },[loading,pageReady,autoSyncReady,page,isFaceMask,session,employees,orders,trips,shifts,prodShifts,customers,products,automaticPlanRevision]);

  const mergeWarehouseTrip=async(tripId,mode='manual',expectedIds=[],options={})=>{
    const actorId=String(cu?.id||'');
    if(String(window.__SCF_ACCESS_CONTEXT?.employeeId||'')!==actorId)throw new Error('Tài khoản đã thay đổi. Hãy mở lại màn hình đơn/chuyến.');
    if(warehouseMergeBusy.current||window.scfGetSyncState?.().pending||window.scfGetSyncState?.().status==='syncing')throw new Error('Chờ đồng bộ đơn/chuyến xong rồi gộp PAC.');
    warehouseMergeBusy.current=true;setWarehouseMerging(true);document.activeElement?.blur?.();
    try{
      const deadline=Date.now()+10000;
      while(window.__SCF_TRIP_REFRESH_BUSY&&Date.now()<deadline)await new Promise(resolve=>setTimeout(resolve,50));
      if(window.__SCF_TRIP_REFRESH_BUSY)throw new Error('App đang nhận dữ liệu đơn/chuyến. Hãy đợi xong rồi gộp.');
      const receipt=await serverMergeWarehouseOrders(String(tripId),mode,expectedIds);
      if(String(window.__SCF_ACCESS_CONTEXT?.employeeId||'')!==actorId)throw new Error('Tài khoản đã thay đổi; không cập nhật dữ liệu của phiên cũ vào màn hình này.');
      window.scfAcceptWarehouseMergeReceipt(receipt);
      const deleted=new Set(receipt.removedIds.map(String));
      _so(previous=>{const replaced=new Map(receipt.orders.map(o=>[String(o.id),o]));return previous.filter(o=>!deleted.has(String(o.id))).map(o=>{const id=String(o.id),next=replaced.get(id);replaced.delete(id);return next||o;}).concat([...replaced.values()]);});
      _st(previous=>previous.map(t=>String(t.id)===String(receipt.trip.id)?receipt.trip:t));
      if(!options.quiet)window.showToast('Đã gộp '+receipt.summary.orders+' đơn PAC thành đơn KHO VẬN. Đơn phát sinh giữ riêng.','success');
      return receipt;
    }finally{warehouseMergeBusy.current=false;setWarehouseMerging(false);}
  };
  useEffect(()=>{
    if(loading||!pageReady||!autoSyncReady||isFaceMask||!cu||warehouseMerging||warehouseImportMerging.current||!['delivery','trips','orderdetail','split'].includes(page)||!navigator.onLine||window.scfOrderAutomationPending?.())return;
    if(!['admin','administrator'].includes(cu.role)&&!employeeHasDepartment(cu,'Kế toán'))return;
    if(!canWrite(cu.role,'delivery',cu.permLevels)||!canWrite(cu.role,'trips',cu.permLevels)||!canTripAction(cu,'editOrders'))return;
    const editing=document.activeElement;if(editing&&(['INPUT','TEXTAREA','SELECT'].includes(editing.tagName)||editing.isContentEditable))return;
    const pendingTripIds=new Set((orders||[]).filter(o=>o.warehouseMergePending&&!o.automaticPlanningPending&&!o.warehouseMerged).map(o=>String(o.tripId||'')));
    for(const trip of (trips||[]).filter(t=>pendingTripIds.has(String(t.id)))){
      if(!scfWarehouseOrders.warehouse(trip,shifts))continue;
      const pending=(orders||[]).filter(o=>String(o.tripId||'')===String(trip.id)&&o.warehouseMergePending&&!o.automaticPlanningPending);
      if(!pending.length)continue;
      const signature=JSON.stringify(pending.map(o=>[o.id,o.updatedAt,o.lines]));
      const previous=warehouseMergeAttempts.current.get(String(trip.id));if(previous?.signature===signature&&Date.now()-previous.at<300000)continue;
      const preview=scfWarehouseOrders.merge({orders,trips,tripId:trip.id,products,shifts,mode:'auto'});if(!preview.ok)continue;
      const timer=setTimeout(()=>{
        warehouseMergeAttempts.current.set(String(trip.id),{signature,at:Date.now()});
        mergeWarehouseTrip(trip.id,'auto').catch(error=>window.showToast(error.message||'Chưa gộp được PAC; các đơn gốc vẫn còn.','warn'));
      },1500);
      return()=>clearTimeout(timer);
    }
  },[loading,pageReady,autoSyncReady,isFaceMask,cu?.id,page,orders,trips,products,shifts,automaticPlanRevision,warehouseMerging]);
  // V903: gộp PAC ngay sau khi upload đơn KV và báo rõ chuyến nào đã gộp,
  // chuyến nào không gộp kèm lý do. Hiệu ứng tự gộp ở trên vẫn là lớp dự phòng.
  warehouseLiveRef.current={orders,trips,products,shifts};
  window.scfMergeImportedWarehouseOrders=async(importedIds=[])=>{
    const ids=new Set((importedIds||[]).map(String).filter(Boolean));
    if(!ids.size||!cu||(!['admin','administrator'].includes(cu.role)&&!employeeHasDepartment(cu,'Kế toán')))return null;
    if(!canWrite(cu.role,'delivery',cu.permLevels)||!canWrite(cu.role,'trips',cu.permLevels)||!canTripAction(cu,'editOrders'))return null;
    if(warehouseImportMerging.current)return null;
    const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
    const idle=()=>{const sync=window.scfGetSyncState?.()||{};return !warehouseMergeBusy.current&&!sync.pending&&sync.status!=='syncing'&&!window.scfOrderAutomationPending?.();};
    const pacOrder=(order,catalog)=>(order.lines||[]).some(line=>!line.isAdditionalProduct&&scfWarehouseOrders.pac(line,catalog||[]));
    warehouseImportMerging.current=true;
    try{
      // Chờ app xếp chuyến cho các đơn vừa nhập và máy chủ xác nhận xong.
      const deadline=Date.now()+120000;
      while(Date.now()<deadline){
        const mine=(warehouseLiveRef.current.orders||[]).filter(o=>ids.has(String(o.id)));
        if(mine.length&&mine.every(o=>o.automaticPlanningPending!==true)&&idle())break;
        await wait(700);
      }
      const live=warehouseLiveRef.current,catalog=live.products||[];
      const imported=(live.orders||[]).filter(o=>ids.has(String(o.id))&&o.warehouseMergePending===true&&!o.warehouseMerged&&pacOrder(o,catalog));
      if(!imported.length)return null;
      const tripMap=new Map((live.trips||[]).map(t=>[String(t.id),t]));
      const planning=imported.filter(o=>o.automaticPlanningPending===true);
      const planned=imported.filter(o=>o.automaticPlanningPending!==true);
      const kvTripIds=[...new Set(planned.map(o=>String(o.tripId||'')).filter(id=>tripMap.has(id)&&scfWarehouseOrders.warehouse(tripMap.get(id),live.shifts||[])))];
      const noKvTrip=planned.filter(o=>!kvTripIds.includes(String(o.tripId||'')));
      const label=trip=>[trip.shiftName||trip.id,trip.deliveryDate?String(trip.deliveryDate).slice(0,5):'',trip.driverName?'('+trip.driverName+')':''].filter(Boolean).join(' ');
      const merged=[],skipped=[];
      for(const tripId of kvTripIds){
        const until=Date.now()+30000;while(!idle()&&Date.now()<until)await wait(500);
        const trip=(warehouseLiveRef.current.trips||[]).find(t=>String(t.id)===tripId)||tripMap.get(tripId);
        try{const receipt=await mergeWarehouseTrip(tripId,'auto',[],{quiet:true});merged.push('✓ '+label(trip)+': đã gộp '+receipt.summary.orders+' đơn PAC thành 1 đơn KHO VẬN');}
        catch(error){skipped.push('✗ '+label(trip)+': không gộp — '+(error?.message||'lỗi không rõ'));}
      }
      const lines=[...merged,...skipped];
      if(planning.length)lines.push('• '+planning.length+' đơn PAC chưa xếp xong chuyến; app sẽ tự gộp khi xếp xong.');
      if(noKvTrip.length)lines.push('• '+noKvTrip.length+' đơn PAC không nằm trong chuyến KV nên không gộp.');
      if(lines.length)window.showToast('Gộp PAC sau khi upload:\n'+lines.join('\n'),skipped.length||planning.length||noKvTrip.length?'warn':'success',skipped.length?30000:15000);
      return{merged,skipped,planning:planning.length,noKvTrip:noKvTrip.length};
    }finally{warehouseImportMerging.current=false;}
  };

  const addNotification=React.useCallback(data=>{
    const recipientIds=[...new Set((data?.recipientIds||[data?.recipientId]).filter(Boolean).map(String))];
    if(!recipientIds.length)return;
    const nowIso=new Date().toISOString(),stamp=fmtDT();
    const rows=recipientIds.map(recipientId=>({
      id:'TB'+uid(),recipientId,title:data.title||'Thông báo',message:data.message||'',
      type:data.type||'info',icon:data.icon||'ti-bell',sourceType:data.sourceType||'',sourceId:data.sourceId||'',
      targetPage:data.targetPage||'notifications',createdAt:stamp,createdAtIso:nowIso,createdBy:cu?.name||'Hệ thống',readAt:''
    }));
    // Creating a notice must not delete old notices from the shared collection.
    setNotifications(prev=>data?.dedupeKey&&(prev||[]).some(item=>item.sourceType==='sync-error'&&item.sourceId===data.dedupeKey&&!item.readAt)?prev:[...rows,...(prev||[])]);
    // V1024: thông báo "Lỗi đồng bộ" không được ép gửi lại ngay cả hàng chờ (đặt lại bộ đếm thử) —
    // lỗi máy chủ từ chối (vd. dữ liệu không hợp lệ) sẽ lặp vô hạn mỗi ~1 giây. Thông báo vẫn tự gửi theo hàng chờ thường.
    if(data?.sourceType!=='sync-error')setTimeout(()=>window.scfFlushPendingWrites&&window.scfFlushPendingWrites(),900);
    return rows.length;
  },[cu?.id,cu?.name]);
  const [assetReminderDay,setAssetReminderDay]=useState(scfAssetToday);
  useEffect(()=>{
    if(loading||!pageReady||!cu||isFaceMask||!canAccess(cu.role,'assets',cu.permissions,cuAccessDepartments))return;
    // Tải danh mục ở nền sau khi màn hình đã sẵn sàng, không chặn đăng nhập.
    dataLoaderRef.current?.load('assets').catch(error=>console.warn('Asset reminders:',error?.message||error));
    const updateDay=()=>setAssetReminderDay(scfAssetToday());
    updateDay();const timer=setInterval(updateDay,60000);
    document.addEventListener('visibilitychange',updateDay);
    return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',updateDay);};
  },[loading,pageReady,cu?.id,cu?.role,cuPermissionKey,isFaceMask]);
  useEffect(()=>{
    if(loading||!cu||isFaceMask||!dataLoaderRef.current?.loaded.has('assets')||!canAccess(cu.role,'assets',cu.permissions,cuAccessDepartments))return;
    const desired=scfAssetExpiryNotifications(assets,cu,assetReminderDay);
    setNotifications(prev=>scfMergeAssetExpiryNotifications(prev,desired,cu.id));
  },[assets,assetReminderDay,cu?.id,cu?.role,cuPermissionKey,loading,isFaceMask,notifications]);
  useEffect(()=>{
    if(loading||!pageReady||!cu||isFaceMask)return;
    const saveSyncError=event=>{
      const detail=event?.detail||window.__SCF_LAST_SYNC_ERROR;
      if(!detail?.message||!detail?.fingerprint||detail.key==='scf_notifications'||String(detail.actorId||'')!==String(cu.id))return;
      addNotification({recipientId:cu.id,title:'Lỗi đồng bộ cần kiểm tra',message:detail.message,type:'error',icon:'ti-alert-triangle',sourceType:'sync-error',sourceId:detail.fingerprint,dedupeKey:detail.fingerprint,targetPage:detail.key==='scf_orders'?'delivery':'notifications'});
    };
    window.addEventListener('scf-sync-error-notification',saveSyncError);
    if(window.__SCF_LAST_SYNC_ERROR)saveSyncError({detail:window.__SCF_LAST_SYNC_ERROR});
    return()=>window.removeEventListener('scf-sync-error-notification',saveSyncError);
  },[loading,pageReady,cu?.id,isFaceMask,addNotification]);
  const notificationReadyRef=React.useRef(false);
  useEffect(()=>{
    if(loading||!cu)return;
    const mine=(notifications||[]).filter(n=>String(n.recipientId||'')===String(cu.id)&&!n.readAt);
    if(!notificationReadyRef.current){notificationReadyRef.current=true;return;}
    if(!('Notification' in window)||Notification.permission!=='granted')return;
    mine.slice(0,5).forEach(n=>{
      const key='scf_notification_shown_'+n.id;
      if(sessionStorage.getItem(key))return;
      sessionStorage.setItem(key,'1');
      try{new Notification(n.title||'SCF - Thông báo',{body:n.message||'',icon:'./icon-192.png',tag:n.id,silent:true});}catch{}
    });
  },[notifications,cu?.id,loading]);
  // V924: nhắc chấm công từ máy chủ, gộp vào mục Thông báo.
  const attendanceReminders=typeof useAttendanceReminders==='function'?useAttendanceReminders(loading?null:cu):{items:[],unread:0,markRead(){},refresh(){}};
  const unreadNotificationCount=cu?(notifications||[]).filter(n=>String(n.recipientId||'')===String(cu.id)&&!n.readAt).length+attendanceReminders.unread:0;
  useEffect(()=>{
    if(cu&&cu.mustChangePw&&!sessionStorage.getItem('scf_pw_warned_'+cu.id)){
      sessionStorage.setItem('scf_pw_warned_'+cu.id,'1');
      setTimeout(()=>window.showToast&&window.showToast('Vui lòng đổi mật khẩu mặc định ngay để bảo mật tài khoản!','warn',7000),1500);
    }
  },[cu?.id,cu?.mustChangePw]);
  useEffect(()=>{
    if(cu&&!canOpenCurrentPage(cu))setPage(safeHomePage(cu));
  },[cu?.id,cu?.role,cuPermissionKey,cuMobilePermissionKey,employeeDepartmentLabel(cu),page,isPhone]);
  if(bootError)return h('div',{className:'login-bg'},h('div',{className:'login-card',role:'alert'},
    h('h2',null,'Chưa tải được hồ sơ đăng nhập'),
    h('p',null,'App chưa xác định được hồ sơ của bạn. Không cần thay đổi quyền hay nhập lại đơn hàng.'),
    h('p',null,bootError),
    window.scfDownloadAuthDiagnostics&&h('button',{type:'button',className:'btn',onClick:()=>window.scfDownloadAuthDiagnostics()},'Tải thông tin kiểm tra đăng nhập'),
    h('p',{style:{fontSize:12,color:'var(--tx2)'}},'App sẽ tự thử lại sau 30 giây hoặc ngay khi mạng được kết nối lại.'),
    h('button',{className:'bp',onClick:()=>setBootAttempt(v=>v+1)},'Thử tải lại'),
    h('button',{className:'bb',onClick:async()=>{await serverLogout();setSession(null);setBootAttempt(v=>v+1);}},'Đăng nhập lại')
  ));
  if(loading)return h('div',{className:'load-screen'},
    isFaceMask?h('div',{className:'face-mask-load-icon'},h('i',{className:'ti ti-mask'})):h('div',{className:'load-logo-shell'},
      h('img',{src:'icon-192.png',className:'load-logo',alt:'Logo Thực Phẩm Sông Công'})
    ),
    h('div',{style:{fontSize:17,fontWeight:600,color:'var(--pri3)',marginBottom:4}},isFaceMask?'FACE MASK':'Thực Phẩm Sông Công'),
    h('div',{style:{fontSize:13,color:'var(--pri2)',display:'flex',alignItems:'center',gap:6}},h('i',{className:'ti ti-loader-2 spin',style:{fontSize:16}}),bootStatus||'Đang tải dữ liệu...')
  );
  const hasConfiguredAdmin=employees.some(employee=>employee.role==='admin'&&String(employee.username||'').trim()&&String(employee.password||'').length>0);
  if(!SCF_SERVER_AUTH_ENABLED&&!hasConfiguredAdmin)return h(InitialAdminSetup,{onSetup:async({username,password})=>{
    if(employees.some(employee=>employee.role!=='admin'&&String(employee.username||'').toLowerCase()===username.toLowerCase())){
      throw new Error('Tên đăng nhập này đang được nhân viên khác sử dụng.');
    }
    const passwordHash=await hashPassword(password);
    let found=false;
    const next=employees.map(employee=>{
      if(employee.role!=='admin'||found)return employee;
      found=true;
      return {...employee,username,password:passwordHash,mustChangePw:false,updatedBy:'Thiết lập ban đầu',updatedAt:fmtDT()};
    });
    if(!found)next.push({...DEF_EMPS[0],username,password:passwordHash,updatedBy:'Thiết lập ban đầu',updatedAt:fmtDT()});
    _se(next);
    await dbSet('scf_employees',next);
    window.showToast&&window.showToast('Đã tạo tài khoản Admin. Hãy đăng nhập để tiếp tục.','success');
  }});
  if(!cu)return h(LoginPage,{employees,onLogin:u=>{if(!SCF_SERVER_AUTH_ENABLED)applyMobileStart(u);setSession({id:u.id});if(SCF_SERVER_AUTH_ENABLED)setBootAttempt(v=>v+1);}});
  if(isFaceMask&&!['admin','administrator'].includes(String(cu.role||'').toLowerCase()))return h('div',{className:'login-bg'},
    h('div',{className:'login-card',style:{textAlign:'center'}},
      h('div',{className:'face-mask-login-icon',style:{margin:'0 auto 12px'}},h('i',{className:'ti ti-shield-lock'})),
      h('h1',{style:{fontSize:21,color:'var(--pri3)',marginBottom:8}},'Không có quyền truy cập'),
      h('p',{style:{fontSize:13,color:'var(--tx2)',lineHeight:1.6,marginBottom:18}},'FACE MASK chỉ dành cho tài khoản Admin.'),
      h('button',{className:'bp',style:{width:'100%',justifyContent:'center'},onClick:async()=>{await window.scfOfflineClear?.();await serverLogout();window.scfClearSensitiveLocalData&&window.scfClearSensitiveLocalData();setSession(null);}},h('i',{className:'ti ti-logout'}),'Đăng xuất')
    )
  );
  const isAccounting=employeeDepartmentIncludes(cu,'Kế toán');
  // V904: ở chế độ chia màn hình, quyền chung lấy mức cao nhất của các trang trong ô;
  // từng ô vẫn tự chặn nút theo quyền trang của ô đó.
  const splitLevelRank={r:1,rw:2,rwd:3};
  const activeLevel=page==='split'?((splitPanes.length?splitPanes:['delivery']).map(p=>getLvl(cu.role,p,cu.permLevels)).sort((a,b)=>(splitLevelRank[b]||0)-(splitLevelRank[a]||0))[0]||'r'):getLvl(cu.role,page,cu.permLevels);
  const readOnly=activeLevel==='r'||!!offlineInfo;
  window.__SCF_ACCESS_CONTEXT={employeeId:String(cu.id||''),role:cu.role,page,level:activeLevel,readOnly,invoiceBackgroundProcessing:cu.role==='admin'||isAccounting,slipExcel:!isPhone&&!isFaceMask&&(['admin','administrator'].includes(String(cu.role||'').toLowerCase())||isAccounting),reportInvoiceUpload:(page==='invoicereport'||(page==='split'&&splitPanes.includes('invoicereport')))&&isAccounting&&canAccess(cu.role,'invoicereport',cu.permissions),splitPages:page==='split'?[...splitPanes]:[]};
  const wips=['purchase','workreport_vp','workreport_sx'];
  const logout=async()=>{await window.scfOfflineClear?.();await serverLogout();window.scfClearSensitiveLocalData&&window.scfClearSensitiveLocalData();setSession(null);if(SCF_SERVER_AUTH_ENABLED)location.reload();};
  const saveAttendanceZones=async zones=>{
    if(cu?.role!=='admin'||window.__SCF_ACCESS_CONTEXT?.role!=='admin')throw new Error('Chỉ Admin được lưu vị trí chấm công.');
    const next={...company,attendanceZones:{zones:scfNormalizeAttendanceZones(zones),updatedAt:fmtDT(),updatedBy:cu.name}};
    _sc(next);
    const saved=await dbSet('scf_company',next);
    if(saved!==true)throw new Error('Chưa xác nhận được vị trí trên máy chủ. Thay đổi vẫn được giữ trên máy này; kiểm tra đồng bộ rồi bấm lưu lại.');
  };
  const loadAttendanceZones=async()=>{
    const latest=await dbGetRequired('scf_company',DEF_COMPANY);
    _sc({...DEF_COMPANY,...latest});
    return latest?.attendanceZones;
  };
  // V904: thân trang tách thành hàm để chế độ chia màn hình vẽ nhiều trang cùng lúc.
  const renderScfPageBody=page=>h(React.Fragment,null,
        page==='mobile-home'&&h(MobileRestrictedHome),
        canOpenCurrentPage(cu)&&page==='welcome'&&h(WelcomePage,{emp:cu,employees,company,uiSettings,news:companyNews,setNews:setCompanyNews,messages:internalMessages,setMessages:setInternalMessages,notifications,onRefresh:refreshCommunityData}),
        canAccess(cu.role,'company',cu.permissions,cuAccessDepartments)&&page==='company'&&h(CompanySettings,{company,setCompany,canEdit:canWrite(cu.role,'company',cu.permLevels)}),
        canAccess(cu.role,'appearance',cu.permissions)&&page==='appearance'&&h(AppearanceSettingsTab,{uiSettings,setUiSettings,currentUser:cu}),
        canAccess(cu.role,'printtemplates',cu.permissions)&&page==='printtemplates'&&h(PrintTemplateSettingsTab,{templateSettings:printTemplateSettings,setTemplateSettings:setPrintTemplateSettings,products,customers}),
        canAccess(cu.role,'personnel',cu.permissions)&&page==='personnel'&&h(PersonnelInformationTab,{key:cu.id,employees,currentUser:cu,depts}),
        canAccess(cu.role,'employees',cu.permissions)&&page==='employees'&&h(EmployeeTab,{employees,setEmployees,cu,depts,permissionProfiles}),
        canAccess(cu.role,'permission_settings',cu.permissions)&&page==='permission_settings'&&h(PermissionSettingsTab,{profiles:permissionProfiles,setProfiles:setPermissionProfiles,employees,setEmployees,currentUser:cu}),
        canAccess(cu.role,'attendance',cu.permissions)&&page==='attendance'&&h(AttendanceTab,{section:'punch',workSchedules,setWorkSchedules,attendanceClosings,setAttendanceClosings,attendance,setAttendance,attendanceRequests,setAttendanceRequests,notify:addNotification,employees,setEmployees,replaceEmployees:_se,currentUser:cu,company,saveAttendanceZones,loadAttendanceZones}),
        canAccess(cu.role,'attendance_settings',cu.permissions)&&page==='attendance_settings'&&h(AttendanceTab,{section:'settings',workSchedules,setWorkSchedules,attendance,setAttendance,employees,setEmployees,replaceEmployees:_se,currentUser:cu,company,saveAttendanceZones,loadAttendanceZones,onKioskExit:logout}),
        canAccess(cu.role,'attendance_report',cu.permissions)&&page==='attendance_report'&&h(AttendanceTab,{attendanceRequests,setAttendanceRequests,attendanceClosings,setAttendanceClosings,notify:addNotification,onKPI4P:canAccess(cu.role,'kpi4p',cu.permissions,cuAccessDepartments)?()=>setPage('kpi4p'):undefined,section:'report',attendance,setAttendance,employees,setEmployees,replaceEmployees:_se,currentUser:cu,company,saveAttendanceZones,loadAttendanceZones}),
        canAccess(cu.role,'attendance_today',cu.permissions)&&page==='attendance_today'&&typeof AttendanceTodayTab==='function'&&h(AttendanceTodayTab,{employees,attendance,leaves,attendanceRequests,workSchedules,currentUser:cu}),
        canAccess(cu.role,'work_schedule',cu.permissions)&&page==='work_schedule'&&typeof WorkScheduleTab==='function'&&h(WorkScheduleTab,{employees,workSchedules,setWorkSchedules,currentUser:cu,canEdit:canWrite(cu.role,'work_schedule',cu.permLevels)}),
        canAccess(cu.role,'attendance_closing',cu.permissions)&&page==='attendance_closing'&&typeof AttendanceClosingTab==='function'&&h(AttendanceClosingTab,{employees,attendance,attendanceRequests,attendanceClosings,setAttendanceClosings,workSchedules,currentUser:cu,canEdit:canWrite(cu.role,'attendance_closing',cu.permLevels),notify:addNotification}),
        canAccess(cu.role,'workreport_total',cu.permissions,cuAccessDepartments)&&page==='workreport_total'&&h(AttendanceTab,{attendanceRequests,setAttendanceRequests,attendanceClosings,setAttendanceClosings,notify:addNotification,onKPI4P:canAccess(cu.role,'kpi4p',cu.permissions,cuAccessDepartments)?()=>setPage('kpi4p'):undefined,section:'report',attendance,setAttendance,employees,setEmployees,replaceEmployees:_se,currentUser:cu,company,saveAttendanceZones,loadAttendanceZones,reportTitle:'Tổng công'}),
        canAccess(cu.role,'advances',cu.permissions)&&page==='advances'&&h(MoneyTab,{mode:'advance',records:advances,setRecords:setAdvances,employees,currentUser:cu}),
        canAccess(cu.role,'rewards',cu.permissions)&&page==='rewards'&&h(MoneyTab,{mode:'reward',records:rewards,setRecords:setRewards,employees,currentUser:cu}),
        canAccess(cu.role,'employee_errors',cu.permissions)&&page==='employee_errors'&&h(EmployeeErrorsTab,{records:employeeErrors,setRecords:setEmployeeErrors,employees,currentUser:cu}),
        canAccess(cu.role,'employee_uniforms',cu.permissions)&&page==='employee_uniforms'&&h(EmployeeUniformsTab,{records:employeeUniforms,setRecords:setEmployeeUniforms,employees,currentUser:cu,canEdit:canWrite(cu.role,'employee_uniforms',cu.permLevels),canDelete:canDel(cu.role,'employee_uniforms',cu.permLevels)}),
        canAccess(cu.role,'leaves',cu.permissions)&&page==='leaves'&&h(LeaveTab,{leaves,setLeaves,employees,currentUser:cu}),
        canAccess(cu.role,'backup',cu.permissions)&&page==='backup'&&h(BackupTab,{employees,materials,assets,garages,prodCats,products,customers,workcats,tasks,advances,rewards,employeeErrors,employeeUniforms,leaves,nccs,nccGoods,purchases,goodsPurchases,depts,prodShiftRules,uiSettings,printTemplateSettings,financeEntries,financeDebts,financeOpenings}),
        canAccess(cu.role,'materials',cu.permissions)&&page==='materials'&&h(MaterialsTab,{materials,setMaterials,purchases}),
        canAccess(cu.role,'assets',cu.permissions)&&page==='assets'&&h(AssetsTab,{assets,setAssets,currentUser:cu}),
        canAccess(cu.role,'garages',cu.permissions)&&page==='garages'&&h(GaragesTab,{garages,setGarages}),
        canAccess(cu.role,'depts',cu.permissions)&&page==='depts'&&h(DeptsTab,{depts,setDepts,employees,workcats}),
        canAccess(cu.role,'products',cu.permissions)&&page==='products'&&h(ProductsTab,{products,setProducts,prodCats,setProdCats,customers,currentUser:cu}),
        canAccess(cu.role,'customers',cu.permissions)&&page==='customers'&&h(CustomersTab,{customers,setCustomers,shifts,orders,areas,cu}),
        canAccess(cu.role,'areas',cu.permissions)&&page==='areas'&&h(AreasTab,{areas,setAreas,customers,setCustomers,orders}),
        canAccess(cu.role,'prodshifts',cu.permissions)&&page==='prodshifts'&&h(ProdShiftsTab,{prodShifts,setProdShifts,prodShiftRules,setProdShiftRules,orders,customers,products,shifts,setShifts,currentUser:cu}),
        canAccess(cu.role,'deliveryrules',cu.permissions)&&page==='deliveryrules'&&h(DeliveryRulesTab,{items:deliveryRules,setItems:setDeliveryRules,currentUser:cu}),
        canAccess(cu.role,'deliverysequence',cu.permissions,cuAccessDepartments)&&page==='deliverysequence'&&h(DeliverySequenceSettingsTab,{customers,setCustomers,currentUser:cu,shifts}),
        canAccess(cu.role,'workcats',cu.permissions)&&page==='workcats'&&h(WorkCatsTab,{workcats,setWorkcats,depts}),
        canAccess(cu.role,'tasks',cu.permissions)&&page==='tasks'&&h(TasksTab,{tasks,setTasks,workcats,employees,currentUser:cu,notify:addNotification}),
        canAccess(cu.role,'notifications',cu.permissions)&&page==='notifications'&&h(NotificationsTab,{notifications,setNotifications,currentUser:cu,setPage,reminders:attendanceReminders}),
        canAccess(cu.role,'userguide',cu.permissions)&&page==='userguide'&&h(UserGuideTab,{currentUser:cu}),
        canAccess(cu.role,'nccs',cu.permissions)&&page==='nccs'&&h(NCCTab,{nccs,setNCCs,purchases,setPurchases,title:'Nhà CC NVL',fileName:'Nha_CC_NVL'}),
        canAccess(cu.role,'nccgoods',cu.permissions,cuAccessDepartments)&&page==='nccgoods'&&h(NCCTab,{nccs:nccGoods,setNCCs:setNccGoods,purchases:goodsPurchases,setPurchases:setGoodsPurchases,title:'Nhà CC Hàng hóa',fileName:'Nha_CC_Hang_hoa',readOnly:!canWrite(cu.role,'nccgoods',cu.permLevels)}),
        canAccess(cu.role,'purchaseorders',cu.permissions)&&page==='purchaseorders'&&h(PurchaseTab,{purchases,setPurchases,nccs,setNCCs,materials,products,prodCats,cu,setPage,mode:'material'}),
        canAccess(cu.role,'purchasegoods',cu.permissions,cuAccessDepartments)&&page==='purchasegoods'&&h(PurchaseTab,{purchases:goodsPurchases,setPurchases:setGoodsPurchases,nccs:nccGoods,setNCCs:setNccGoods,materials,products,prodCats,cu,setPage,mode:'goods'}),
        canAccess(cu.role,'fuelpurchases',cu.permissions)&&page==='fuelpurchases'&&h(FuelPurchaseTab,{rows:fuelPurchases,setRows:setFuelPurchases,employees,assets,currentUser:cu}),
        canAccess(cu.role,'utilityexpenses',cu.permissions)&&page==='utilityexpenses'&&h(UtilityExpenseTab,{entries:financeEntries,setEntries:setFinanceEntries,currentUser:cu}),
        canAccess(cu.role,'fuelreport',cu.permissions)&&page==='fuelreport'&&h(FuelPurchaseReportTab,{rows:fuelPurchases}),
        canAccess(cu.role,'purchasereport',cu.permissions)&&page==='purchasereport'&&h(PurchaseReportTab,{purchases,goodsPurchases,nccs:[...(nccs||[]),...(nccGoods||[])]}),
        canAccess(cu.role,'maintreport',cu.permissions)&&page==='maintreport'&&h(MaintenanceReportTab),
        canAccess(cu.role,'materialusage',cu.permissions)&&page==='materialusage'&&h(MaterialUsageReportTab,{materials,purchases,monthOpenings:materialMonthOpenings,setMonthOpenings:setMaterialMonthOpenings}),
        canAccess(cu.role,'powderdebtreport',cu.permissions)&&page==='powderdebtreport'&&h(PowderDebtReportTab,{customers}),
        canAccess(cu.role,'maint_vehicle',cu.permissions)&&page==='maint_vehicle'&&h(MaintenanceTab,{title:'Bảo dưỡng xe',icon:'ti-car',assets,employees,garages,setPage}),
        canAccess(cu.role,'maint_machine',cu.permissions)&&page==='maint_machine'&&h(MaintenanceTab,{title:'Bảo dưỡng máy',icon:'ti-settings',assets,employees}),
        canAccess(cu.role,'shifts',cu.permissions)&&page==='shifts'&&h(ShiftsTab,{shifts,setShifts,employees,trips,setTrips,currentUser:cu,assets}),
        canAccess(cu.role,'quotes',cu.permissions)&&page==='quotes'&&h(QuotesTab,{quotes,setQuotes,customers,products,currentUser:cu}),
        canAccess(cu.role,page,cu.permissions)&&['delivery','deliverymobile'].includes(page)&&h(DeliveryOrdersTab,{key:page,assets,highlightOrderOnHover:uiSettings.deliveryOrderHover!==false,orders:ordersView,setOrders:setOrdersView,financeDebts,setFinanceDebts,customers,setCustomers,products,prodCats,quotes,employees,currentUser:cu,trips,setTrips,company,prodShifts,prodShiftRules,shifts,menuHidden,setMenuHidden,printTemplateSettings,notify:addNotification,onViewOrderSummary:!isFaceMask&&canViewTripQuickSummary(cu)&&canMobileFeature(cu,'quick-summary')?()=>{window.dispatchEvent(new CustomEvent('scf-close-day-summary'));setQuickTripSummaryOpen(true);}:undefined,onViewProduction:canAccess(cu.role,'prodsummary',cu.permissions,cuAccessDepartments)&&(!window.matchMedia?.('(max-width:768px)')?.matches||canMobileFeature(cu,'prodsummary'))?()=>setProductionPreviewOpen(true):undefined}),
        canAccess(cu.role,'intem',cu.permissions)&&page==='intem'&&h(IntemTab,{products,company}),
        page==='trip-settings'&&canAccess(cu.role,'trip-settings',cu.permissions,cuAccessDepartments)&&h(DeliveryTripSettings,{uiSettings,setUiSettings,currentUser:cu,employees,setEmployees,shifts}),
        page==='driver-preview'&&canAccess(cu.role,'driver-preview',cu.permissions,cuAccessDepartments)&&h(DriverMobilePreview,{currentUser:cu,employees,trips,orders:ordersView,products,prodCats,customers,shifts,company}),
        canAccess(cu.role,'trips',cu.permissions,cuAccessDepartments)&&page==='trips'&&h(TripsTab,{trips,setTrips,orders:ordersView,setOrders:setOrdersView,employees,shifts,prodShifts,customers,products,prodCats,quotes,financeDebts,setFinanceDebts,company,currentUser:cu,notify:addNotification,onWarehouseMerge:mergeWarehouseTrip,onBackToDriverReport:()=>setPage('workreport_lx')}),
        canAccess(cu.role,'workrules',cu.permissions,cuAccessDepartments)&&page==='workrules'&&h(WorkRulesTab,{employees,trips,currentUser:cu}),
        canAccess(cu.role,'workreport_lx',cu.permissions,cuAccessDepartments)&&page==='workreport_lx'&&h(DriverTripWorkReportTab,{trips,setTrips,orders,products,customers,employees,currentUser:cu,onOpenTrips:()=>setPage('trips')}),
        canAccess(cu.role,'orderdetail',cu.permissions)&&page==='orderdetail'&&h(OrderDetailListTab,{orders:ordersView,setOrders:setOrdersView,products,customers,shifts,trips,currentUser:cu,prodShifts,quotes,financeDebts,setFinanceDebts,menuHidden,setMenuHidden}),
        canAccess(cu.role,'salesreport',cu.permissions)&&page==='salesreport'&&h(SalesReportTab,{orders:ordersView,customers,products,shifts:prodShifts,quotes}),
        canAccess(cu.role,'marketsales',cu.permissions)&&page==='marketsales'&&h(SalesDebtReportTab,{orders:ordersView,setOrders:setOrdersView,customers,products,quotes,trips,currentUser:cu}),
        page==='driverprintlog'&&canAccess(cu.role,'driverprintlog',cu.permissions,cuAccessDepartments)&&h(DriverPrintHistoryTab,{currentUser:cu}),
        (canAccess(cu.role,'invoicereport',cu.permissions)||scfDriverInvoiceReportAccess(cu))&&page==='invoicereport'&&h(InvoiceUploadReportTab,{orders:ordersView,setOrders:setOrdersView,currentUser:cu,customers,products,trips,setPage}),
canAccess(cu.role,'cashflowreport',cu.permissions)&&page==='cashflowreport'&&h(FinanceReportTab,{entries:financeEntries,setEntries:setFinanceEntries,debts:financeDebts,setDebts:setFinanceDebts,openings:financeOpenings,setOpenings:setFinanceOpenings,customers,nccs,currentUser:cu,orders:ordersView,products,quotes,purchases,goodsPurchases}),
        canAccess(cu.role,'powdersales',cu.permissions)&&page==='powdersales'&&h(PowderSalesTab,{customers,trips,employees,setPage}),
        canAccess(cu.role,'prodsummary',cu.permissions)&&page==='prodsummary'&&h(ProductionSummaryTab,{orders,products,prodCats,prodShifts,prodShiftRules,prodActuals,setProdActuals,stock,currentUser:cu,onClosingWorkshopChange:setProductionClosingWorkshop,onOpenClosing:scope=>setProductionClosingScope({...scfClosingAutoScope(),...scope})}),
        canAccess(cu.role,'prodreport',cu.permissions)&&page==='prodreport'&&h(ProductionReportTab,{currentUser:cu}),
        page==='prodsummary'&&productionClosingScope&&h(ProductionClosingDialog,{initialScope:productionClosingScope,currentUser:cu,onClose:()=>setProductionClosingScope(null),onReport:canAccess(cu.role,'prodreport',cu.permissions)?()=>{setProductionClosingScope(null);setPage('prodreport');}:undefined}),
        canAccess(cu.role,'prodbom',cu.permissions)&&page==='prodbom'&&h(ProductionRecipesTab,{recipes:productionRecipes,setRecipes:setProductionRecipes,products,prodCats,materials,currentUser:cu}),
        canAccess(cu.role,'prodorders',cu.permissions)&&page==='prodorders'&&h(ProdOrdersTab,{prodOrders,setProdOrders,orders,products,employees,prodShifts,prodShiftRules,currentUser:cu}),
        canAccess(cu.role,'stock',cu.permissions)&&page==='stock'&&h(StockTab,{stock,setStock,products,prodCats,currentUser:cu}),
        canAccess(cu.role,'syncreport',cu.permissions)&&page==='syncreport'&&h(SyncDataReportTab),
        canAccess(cu.role,'dbusage',cu.permissions)&&page==='dbusage'&&h(SupabaseUsageReportTab,{employees,materials,assets,prodCats,products,customers,areas,workcats,tasks,nccs,purchases,goodsPurchases,quotes,orders,trips,attendance,advances,rewards,employeeErrors,employeeUniforms,leaves,depts,shifts,prodShifts,prodShiftRules,prodOrders,stock,company}),
        page==='kpi4p'&&canAccess(cu.role,page,cu.permissions,cuAccessDepartments)&&h(KPI4PTab,{currentUser:cu,setPage}),
        page.startsWith('attp_')&&canAccess(cu.role,page,cu.permissions,cuAccessDepartments)&&h(ATTPDocumentsTab,{key:page,page,title:PTITLES[page],icon:PICONS[page],currentUser:cu}),
        !page.startsWith('attp_')&&PROCESS_POST_KEYS[page]&&canAccess(cu.role,page,cu.permissions,cuAccessDepartments)&&h(ProcessPostsTab,{key:page,page,title:PTITLES[page],icon:PICONS[page],items:processPosts[page]||[],setItems:setProcessPosts(page),currentUser:cu}),
        wips.includes(page)&&h(PlaceholderTab,{title:PTITLES[page],icon:PICONS[page]||'ti-clock'})
  );
  return h('div',{className:'layout'},
    h(InvoiceInboxWorker,{trips,orders,setTrips,setOrders,currentUser:cu}),
    warehouseMerging&&h('div',{role:'alert',style:{position:'fixed',inset:0,zIndex:100000,background:'rgba(0,0,0,.25)',display:'grid',placeItems:'center'}},h('div',{style:{background:'#fff',padding:24,borderRadius:12}},'Đang gộp PAC và xác nhận trên máy chủ…')),
    h(ProductionPushIdentity,{currentUser:cu,onOpen:()=>{setProductionPreviewOpen(false);setPage('notifications');window.scfSyncNow?.();},onOpenPage:target=>{setProductionPreviewOpen(false);setPage(canAccess(cu.role,target,cu.permissions)?target:'notifications');}}),
    h('div',{className:'main'},
      // V1028: menu đang ẩn mà trang không có nút hiện menu riêng (chỉ Đơn hàng, Chi tiết đơn, Chia màn hình có) → nút nổi để không bị kẹt.
      menuHidden&&!SCF_PAGES_WITH_MENU_TOGGLE.has(page)&&h('button',{type:'button',className:'scf-show-menu-fab','data-scf-action':'view',title:'Hiện menu (Ctrl+Shift+A)',onClick:()=>setMenuHidden(false)},h('i',{className:'ti ti-menu-2','aria-hidden':true}),'Hiện menu'),
      !menuHidden&&h('div',{className:'topbar'+(page!=='welcome'?' mobile-subpage-topbar':'')},
        h('div',{className:'topbar-main'},
          h('div',{className:'topbar-brand'},
            isFaceMask?h('span',{className:'face-mask-brand-icon'},h('i',{className:'ti ti-mask'})):h('img',{src:LOGO_SRC,className:'topbar-logo'}),
            h('div',{className:'topbar-title'},
              h('div',{className:'topbar-company'},isFaceMask?'FACE MASK':(company?.name||'SCF')),
              h('div',{className:'topbar-meta'},
                h('span',null,'Menu'),
                h('span',{title:'Phiên bản ứng dụng đang chạy',style:{display:'inline-flex',alignItems:'center',padding:'1px 6px',borderRadius:999,background:'rgba(255,255,255,.16)',color:'#fff',fontSize:10,fontWeight:700,letterSpacing:'.3px'}},SCF_BUILD_VERSION),
                sb&&h(SyncStatus)
              )
            )
          ),
          h('div',{className:'topbar-actions'},
            !isPhone&&!isFaceMask&&typeof scfCanUseSplitView==='function'&&scfCanUseSplitView(cu)&&h('button',{type:'button',className:'topbar-notification topbar-split'+(page==='split'?' active':''),onClick:()=>page==='split'?exitSplitView():setPage('split'),title:page==='split'?'Thoát chia màn hình':'Chia màn hình 2×2','aria-label':page==='split'?'Thoát chia màn hình':'Chia màn hình','aria-pressed':page==='split'},h('i',{className:'ti ti-layout-grid'})),
            !isFaceMask&&h('button',{className:'topbar-notification',onClick:()=>setPage('notifications'),title:'Thông báo','aria-label':'Thông báo'},
              h('i',{className:'ti ti-bell'}),unreadNotificationCount>0&&h('span',{className:'notification-count'},unreadNotificationCount>99?'99+':unreadNotificationCount)
            ),
            h('div',{className:'topbar-user'},
              h('div',{className:'topbar-user-name'},cu.name)
            ),
            ['admin','administrator'].includes(String(cu.role||'').toLowerCase())&&SCF_SERVER_AUTH_ENABLED&&h('button',{type:'button',className:'topbar-logout topbar-remote-logout',onClick:()=>setAdminSessionsOpen(true),title:'Xem và đăng xuất từ xa các máy khác đang đăng nhập tài khoản Admin này','aria-label':'Máy đang đăng nhập'},h('i',{className:'ti ti-devices'}),h('span',{className:'topbar-logout-label'},'Máy đăng nhập')),
            h('button',{className:'topbar-logout',onClick:logout,style:{fontSize:12,padding:'5px 10px',color:'#A32D2D',borderColor:'#F7C1C1'},title:'Đăng xuất','aria-label':'Đăng xuất'},h('i',{className:'ti ti-logout',style:{fontSize:14}}),h('span',{className:'topbar-logout-label'},'Đăng xuất'))
          )
        ),
        h(TopNav,{page,setPage,role:cu.role,perms:cu.permissions,dept:cuAccessDepartments,currentUser:cu,mobile:isPhone&&!isFaceMask})
      ),
      page!=='welcome'&&page!=='mobile-home'&&h('div',{className:'mobile-page-backbar'},
        h('button',{className:'mobile-page-back',onClick:goBackPage,'aria-label':'Quay lại trang trước'},
          h('i',{className:'ti ti-arrow-left'}),h('span',null,'Quay lại')
        ),
        h('div',{className:'mobile-page-title'},page==='trips'&&(cu.role==='driver'||employeeHasDepartment(cu,'Lái xe'))?'Đơn hàng lái xe':PTITLES[page]||(isFaceMask?'FACE MASK':'SCF')),
        page==='prodsummary'&&h('button',{type:'button',className:'mobile-production-closing',onClick:()=>setProductionClosingScope({...scfClosingAutoScope(),workshop:productionClosingWorkshop})},'Chốt cuối ca')
      ),
      h('div',{
        className:'content'+(menuHidden?' compact-top':'')+(page!=='welcome'?' mobile-subpage-content':'')+(page==='split'?' content-split':(readOnly?' scf-readonly':'')+(activeLevel!=='rwd'?' scf-no-delete':'')),
        onClickCapture:e=>{if(page!=='split')guardPermissionAction(e,cu.role,page,cu.permLevels);}
      },
        // V948: dải cảnh báo hạn mức Supabase cho Admin (tăng đột biến, dự báo vượt hạn mức tháng).
        cu.role==='admin'&&!isFaceMask&&typeof ScfUsageAlertBanner==='function'&&h(ScfUsageAlertBanner,{key:'usage-'+cu.id,onOpen:()=>setPage('dbusage')}),
        // V969: cảnh báo máy lệch giờ so với máy chủ (mọi tài khoản).
        typeof ScfClockSkewBanner==='function'&&h(ScfClockSkewBanner,{key:'clock-'+cu.id}),
        // V1012: Admin — máy chủ Supabase không phản hồi vài phút → hiện hướng dẫn Restart project.
        !offlineInfo&&['admin','administrator'].includes(String(cu.role||'').toLowerCase())&&h(ScfServerDownBanner,{key:'down-'+cu.id}),
        offlineInfo&&h('div',{className:'scf-offline-banner',role:'status'},h('i',{className:'ti ti-cloud-off','aria-hidden':true}),h('span',null,h('b',null,'Mất mạng — chỉ xem.'),' Dữ liệu lưu lúc '+scfOfflineStampText(offlineInfo.savedAt)+' (đơn hôm qua → ngày mai), không sửa được. Có mạng lại app tự tải dữ liệu mới.')),
        !pageReady&&page==='prodsummary'&&canOpenCurrentPage(cu)&&preparedProductionPage?.ownerKey===scfQuickSummaryAccessKey(cu)?h('div',null,h('p',{className:'summary-cache-updated',role:'status'},'Bản đã lưu · Cập nhật lúc '+scfSummaryUpdatedLabel(preparedProductionPage.updatedAt)+' · Đang đối chiếu dữ liệu mới…'),pageError&&h('p',{role:'alert'},pageError),h(ProductionSummaryTab,{...preparedProductionPage.payload.data,currentUser:cu,preparedRows:preparedProductionPage.payload.rows,preparedDate:preparedProductionPage.payload.date,snapshotReadOnly:true})):!pageReady?h('div',{className:'card',role:pageError?'alert':'status',style:{padding:24}},
          h('p',null,pageError||'Đang tải dữ liệu '+(PTITLES[page]||'màn hình')+'…'),
          pageError&&h('button',{className:'bp',onClick:()=>{if(scfMissingPageComponents(page).length&&!SCF_LAZY_PAGE_SCRIPTS[page])location.reload();else setPageAttempt(v=>v+1);}},'Thử tải lại')
        ):page==='split'?h(ScfSplitView,{key:'split-'+cu.id,currentUser:cu,orders,onExit:exitSplitView,onPanesChange:setSplitPanes,
          // V1022: mỗi ô chọn được mọi trang tài khoản mở được trên máy tính; trang ngoài 4 trang chính tự tải dữ liệu khi đặt vào ô.
          pageOptions:Object.keys(PTITLES).filter(p=>!SCF_SPLIT_EXCLUDED_PAGES.has(p)&&scfCanOpenUserPage(cu,p,{mobile:false,faceMask:false})).map(p=>({id:p,label:String(PTITLES[p]||p),icon:PICONS[p]})).sort((a,b)=>a.label.localeCompare(b.label,'vi')),
          ensurePage:panePage=>Promise.all([...scfPageDataKeys(panePage,Object.keys(resources)).map(key=>dataLoaderRef.current.load(key)),scfEnsurePageTools(panePage)]),
          renderPage:(panePage,paneId)=>h('div',{key:panePage+'-'+paneId,className:'scf-split-page'},renderScfPageBody(panePage)),
          paneClassName:panePage=>{const level=getLvl(cu.role,panePage,cu.permLevels);return (level==='r'?' scf-readonly':'')+(level!=='rwd'?' scf-no-delete':'');},
          onPaneClickCapture:(event,panePage)=>guardPermissionAction(event,cu.role,panePage,cu.permLevels)})
        :renderScfPageBody(page)
      ),
      productionPreviewOpen&&page==='delivery'&&!isFaceMask&&canAccess(cu.role,'prodsummary',cu.permissions,cuAccessDepartments)&&h(ProductionSummaryPreviewModal,{key:cu.id,currentUser:cu,loadData:loadProductionPreviewData,onClose:()=>setProductionPreviewOpen(false),orders,products,prodCats,prodShifts,prodShiftRules,prodActuals,setProdActuals,stock}),
      quickTripSummaryOpen&&!isFaceMask&&canViewTripQuickSummary(cu)&&canMobileFeature(cu,'quick-summary')&&h(TripQuickSummaryModal,{key:cu.id,mobileFullscreen:page==='delivery',currentUser:cu,employees,loadData:loadQuickSummaryData,onClose:()=>setQuickTripSummaryOpen(false),onExit:()=>{setQuickTripSummaryOpen(false);if((cu.role==='driver'||employeeHasDepartment(cu,'Lái xe'))&&scfCanOpenUserPage(cu,'trips',{mobile:isPhone,faceMask:isFaceMask}))setPage('trips');}}),
      (page==='welcome'||page==='mobile-home'||isPhone||isFaceMask||(quickTripSummaryOpen&&page!=='delivery')||daySummaryOpen)&&h(MobileNav,{page,setPage:next=>{window.dispatchEvent(new CustomEvent('scf-close-day-summary'));setQuickTripSummaryOpen(false);setPage(next);},role:cu.role,perms:cu.permissions,dept:cuAccessDepartments,currentUser:cu,onLogout:logout,onQuickTripSummary:!isFaceMask&&canViewTripQuickSummary(cu)&&canMobileFeature(cu,'quick-summary')?()=>{window.dispatchEvent(new CustomEvent('scf-close-day-summary'));setQuickTripSummaryOpen(true);}:undefined})
    ),
    adminSessionsOpen&&h(ScfAdminSessionsModal,{key:cu.id,onClose:()=>setAdminSessionsOpen(false)}),
    cu.mustChangePw&&h(CpwModal,{
      emp:cu,cu,forced:true,onClose:logout,onExit:logout,
      onSave:(password)=>{
        const update=list=>list.map(employee=>employee.id===cu.id
          ?{...employee,password,mustChangePw:false,updatedBy:cu.name,updatedAt:fmtDT()}
          :employee);
        return SCF_SERVER_AUTH_ENABLED?_se(update):setEmployees(update);
      }
    })
  );
}

try {
  try {
    
    const appEl = document.getElementById('app');
    
    ReactDOM.createRoot(appEl).render(
      h(ErrorBoundary, null, h(App))
    );
    
  } catch(e) {
    console.error('React mount error:', e);
    const el = document.getElementById('app');
    const target=el||document.body;target.replaceChildren();
    const wrap=document.createElement('div');wrap.style.cssText='padding:2rem;font-family:sans-serif;background:#fff;min-height:100vh;color:#A32D2D';
    const heading=document.createElement('h2');heading.textContent='Không thể hiển thị ứng dụng';
    const detail=document.createElement('p');detail.textContent=String(e?.message||'Đã xảy ra lỗi không xác định.');
    wrap.append(heading,detail);target.appendChild(wrap);
  }
} catch(e) {
  const target=document.getElementById('app')||document.body;target.replaceChildren();
  const wrap=document.createElement('div');wrap.style.cssText='padding:2rem;color:#A32D2D;font-family:sans-serif;background:#fff;min-height:100vh';
  const heading=document.createElement('h2');heading.textContent='Lỗi hiển thị SCF App';
  const detail=document.createElement('p');detail.style.marginTop='1rem';detail.textContent=String(e?.message||'Đã xảy ra lỗi không xác định.');
  wrap.append(heading,detail);target.appendChild(wrap);
}
