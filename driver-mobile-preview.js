/* Admin sandbox: uses the real phone component with isolated in-memory sample records. */
function scfDriverPreviewData(){
 const date=fmtDate(),user={id:'DEMO-DRIVER',name:'LÁI XE TRẢI NGHIỆM',role:'driver',permissions:['trips'],tripActualQtyLimitDays:0};
 const products=[{id:'DEMO-BUN',code:'TP01',name:'BÚN TƯƠI',unit:'kg'},{id:'DEMO-PHO',code:'TP04',name:'BÁNH PHỞ TƯƠI',unit:'kg'}];
 const orders=[['SEVT2','15:00',22,0],['SEVT1','10:00',12,1],['SEVT1','16:00',35,0]].map(([point,time,qty,index],i)=>({id:'DEMO-O'+i,tripId:'DEMO-T',pointName:point,deliveryTime:time,deliveryDate:date,status:'assigned',lines:[{id:'DEMO-L'+i,productId:products[index].id,productName:products[index].name,unit:'kg',qtyProd:qty,qtyInvoice:qty,qtyDelivered:qty}]}));
 // V907: có sẵn khách hàng/địa điểm mẫu để thử nút + Đơn PS.
 const customers=[{id:'DEMO-KH',name:'KHÁCH MẪU',points:[{id:'DEMO-P1',name:'SEVT1',area:'SS TN'},{id:'DEMO-P2',name:'SEVT2',area:'SS TN'},{id:'DEMO-P3',name:'BẾP MẪU PS',area:'SS TN'}]}];
 return {user,products,customers,orders,trips:[{id:'DEMO-T',shiftName:'SS C1 · Trải nghiệm',driverId:user.id,driverName:user.name,deliveryDate:date,status:'assigned',driverDispatchedAt:new Date().toISOString(),orderIds:orders.map(o=>o.id)}],date};
}
function DriverSamplePreview({currentUser}){
 const [sample,setSample]=useState(scfDriverPreviewData),[orders,setOrders]=useState(()=>sample.orders),[trips,setTrips]=useState(()=>sample.trips),[summary,setSummary]=useState(false),[instance,setInstance]=useState(0);
  const reset=()=>{const next=scfDriverPreviewData();setSample(next);setOrders(next.orders);setTrips(next.trips);setSummary(false);setInstance(v=>v+1);};
 const start=trip=>setTrips(prev=>prev.map(t=>t.id===trip.id?{...t,status:'active',driverConfirmedAt:fmtDT()}:t));
 const finish=trip=>{setTrips(prev=>prev.map(t=>t.id===trip.id?{...t,status:'completion_pending'}:t));setOrders(prev=>prev.map(o=>({...o,status:'done'})));};
 return h('div',{className:'driver-demo'},
  h('div',{className:'card'},h('b',null,'Trải nghiệm giao diện lái xe (dữ liệu mẫu)'),h('p',null,'Dữ liệu mẫu. Thao tác chỉ chạy tại đây; không đổi chuyến, tải ảnh hoặc gửi máy in thật. Nút chụp ảnh dùng ảnh minh họa.'),h('button',{onClick:reset},'Làm lại từ đầu')),
  h(DriverOrdersMobile,{key:instance,trips,orders,products:sample.products,prodCats:[],customers:sample.customers||[],shifts:[],company:{},user:sample.user,setTrips,setOrders,date:sample.date.split('/').reverse().join('-'),onDateChange:()=>{},tripId:'DEMO-T',onTripChange:()=>{},onStart:start,onComplete:finish,onSummary:()=>window.showToast('Trải nghiệm: đã mô phỏng in đơn tổng.','success'),onViewSummary:()=>setSummary(true),previewMode:true}),
  summary&&h(Modal,{title:'Đơn tổng chuyến mẫu',onClose:()=>setSummary(false)},h('button',{onClick:()=>setSummary(false)},'Thoát về chuyến lái xe'),orders.map(o=>h('div',{key:o.id,className:'dm-panel'},h('b',null,o.pointName+' · '+o.deliveryTime),(o.lines||[]).map(l=>h('p',{key:l.id},l.productName+' · '+tripOrderedQty(l)+' kg')))))
 );
}

// V977: Xem giao diện lái xe bằng dữ liệu thật — chọn lái xe + ngày, phía dưới là đúng màn hình của lái xe đó.
// Chỉ xem: không tích, chụp ảnh, xác nhận hay in thay lái xe. Admin luôn xem được; người khác cần quyền 'driver-preview'.
function scfDriverViewIsDriver(employee){
  return !!employee&&employee.active!==false&&employee.disabled!==true&&(String(employee.role||'').toLowerCase()==='driver'||(typeof employeeHasDepartment==='function'&&employeeHasDepartment(employee,'Lái xe')));
}
function scfDriverViewDrivers(employees,trips){
  const list=(employees||[]).filter(scfDriverViewIsDriver).map(employee=>employee);
  // Tài khoản không được xem danh sách nhân viên của vùng khác: lấy thêm lái xe từ chuyến.
  (trips||[]).forEach(trip=>{
    const id=String(trip?.driverId||'').trim(),name=String(trip?.driverName||'').trim();
    if(!id&&!name)return;
    if(list.some(row=>id?String(row.id)===id:String(row.name||'').trim().toLowerCase()===name.toLowerCase()))return;
    list.push({id:id||('NAME:'+name),name:name||id,role:'driver',permissions:['trips'],fromTrip:true});
  });
  return list.sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'vi'));
}
function scfDriverViewTripCount(trips,driver,dateKey){
  return (trips||[]).filter(trip=>scfTripBelongsToDriver(trip,driver)&&scfTripImageDispatched(trip)&&scfTripDateKey(trip.deliveryDate)===dateKey).length;
}
function scfDriverViewAllowsClick(target){
  const el=target?.closest?.('button,a,input,label,select,[role="switch"],[role="button"]');
  if(!el)return true;
  if(el.closest('[data-view-allow]'))return true;
  if(el.matches('select,input[type="date"]')||el.closest('label.dm-field'))return true;
  if(el.closest('.dm-steps')&&el.tagName==='BUTTON')return true;
  return false;
}
function DriverMobilePreview({currentUser,employees=[],trips=[],orders=[],products=[],prodCats=[],customers=[],shifts=[],company={}}){
  const isAdmin=['admin','administrator'].includes(String(currentUser?.role||'').toLowerCase());
  const allowed=isAdmin||(Array.isArray(currentUser?.permissions)&&currentUser.permissions.includes('driver-preview'));
  const [mode,setMode]=useState('live'),[date,setDate]=useState(()=>String(fmtDate()).split('/').reverse().join('-')),[driverId,setDriverId]=useState(''),[tripId,setTripId]=useState('');
  const tripsView=React.useMemo(()=>typeof scfTripMembershipView==='function'?scfTripMembershipView(trips||[],orders||[]):(trips||[]),[trips,orders]);
  const drivers=React.useMemo(()=>scfDriverViewDrivers(employees,tripsView),[employees,tripsView]);
  const dateKey=String(date||'').replace(/-/g,'');
  const counts=React.useMemo(()=>new Map(drivers.map(driver=>[String(driver.id),scfDriverViewTripCount(tripsView,driver,dateKey)])),[drivers,tripsView,dateKey]);
  const busyDrivers=drivers.filter(driver=>counts.get(String(driver.id))>0).sort((a,b)=>counts.get(String(b.id))-counts.get(String(a.id)));
  const driver=drivers.find(row=>String(row.id)===String(driverId))||busyDrivers[0]||drivers[0]||null;
  if(!allowed)return h('div',{className:'card'},'Bạn chưa được cấp quyền Xem giao diện lái xe.');
  const pick=id=>{setDriverId(String(id));setTripId('');};
  const blockClick=event=>{
    if(scfDriverViewAllowsClick(event.target))return;
    event.preventDefault();event.stopPropagation();
    window.showToast?.('Đang ở chế độ chỉ xem — không thao tác thay lái xe.','info',2500);
  };
  const noop=()=>{};
  return h('div',{className:'driver-view-page'},
    h('section',{className:'card driver-view-pick'},
      h('div',{className:'driver-view-head'},h('b',null,'Xem giao diện lái xe'),
        h('button',{type:'button',className:'bs',onClick:()=>setMode(value=>value==='sample'?'live':'sample')},mode==='sample'?'Về dữ liệu thật':'Trải nghiệm dữ liệu mẫu')),
      mode==='live'&&h(React.Fragment,null,
        h('div',{className:'driver-view-fields'},
          h('label',{className:'dm-field'},'Lái xe',h('select',{'aria-label':'Chọn lái xe',value:driver?String(driver.id):'',onChange:event=>pick(event.target.value)},
            !drivers.length&&h('option',{value:''},'Chưa có lái xe'),
            drivers.map(row=>h('option',{key:row.id,value:String(row.id)},(row.fromTrip?'':row.id+' · ')+row.name+(counts.get(String(row.id))?' · '+counts.get(String(row.id))+' chuyến':''))))),
          h('label',{className:'dm-field'},'Ngày',h('input',{type:'date','aria-label':'Ngày chuyến',value:date,onChange:event=>{setDate(event.target.value);setTripId('');}}))),
        busyDrivers.length>0&&h('div',{className:'driver-view-chips'},busyDrivers.map(row=>h('button',{type:'button',key:row.id,className:'driver-view-chip'+(driver&&String(driver.id)===String(row.id)?' on':''),'aria-pressed':!!driver&&String(driver.id)===String(row.id),onClick:()=>pick(row.id)},row.name+' · '+counts.get(String(row.id))+' chuyến'))),
        !busyDrivers.length&&h('p',{className:'driver-view-note'},'Ngày này chưa có chuyến nào đã giao cho lái xe.'),
        h('div',{className:'driver-view-readonly'},h('i',{className:'ti ti-eye','aria-hidden':true}),' Chỉ xem — thấy đúng như màn hình lái xe, không bấm thay lái xe')),
      mode==='sample'&&h('p',{className:'driver-view-note'},'Dữ liệu mẫu để tập huấn. Thao tác chỉ chạy tại đây; không đổi chuyến, không tải ảnh hoặc gửi máy in thật.')),
    mode==='sample'?h(DriverSamplePreview,{currentUser})
    :driver?h('div',{className:'driver-view-screen',onClickCapture:blockClick},
      h('div',{className:'driver-view-label'},'Màn hình của '+driver.name+' (dữ liệu thật)'),
      h(DriverOrdersMobile,{key:String(driver.id),trips:tripsView,orders,products,prodCats,customers,shifts,company,user:driver,setTrips:noop,setOrders:noop,date,onDateChange:value=>{setDate(value);setTripId('');},tripId,onTripChange:setTripId,onStart:noop,onComplete:noop,onSummary:noop,onViewSummary:noop,viewOnly:true}))
    :h('div',{className:'card'},'Chưa có lái xe để xem.'));
}
