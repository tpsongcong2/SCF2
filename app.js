(function(){
  'use strict';
  var APP_BUILD='2026.12.23-58';
  var REQUIRED_SYNC_VERSION='20260819.4';
  var REQUIRED_VISION_VERSION='2026.08.30-03';
  var app=document.getElementById('app');
  var cfg=window.QLKH_CONFIG||{};
  var db=null;
  var state={session:null,page:'dashboard',loading:false,areas:[],customers:[],products:[],shifts:[],quotes:[],quoteLines:[],orders:[],orderLines:[],orderTextDrafts:[],summary:[],staff:[],staffLoaded:false,staffLoading:false,search:'',customerArea:'all',productGroup:'all',productStatus:'active',searchComposing:false,syncNotice:'',orderGroup:'banh_cuon',orderDateMode:'day',orderDateFrom:'',orderDateTo:'',marketMode:'day',marketFrom:'',marketTo:'',marketAppliedFrom:'',marketAppliedTo:'',debtDateMode:'lunar',debtFrom:'',debtTo:'',debtArea:'',debtCustomer:'',debtStatus:'debt'};
  var nav=[
    ['dashboard','ti-layout-dashboard','Tổng quan'],
    ['areas','ti-map-pin','Khu vực'],
    ['customers','ti-users','Khách hàng'],
    ['staff','ti-user-cog','Nhân viên kế toán'],
    ['products','ti-package','Sản phẩm'],
    ['shifts','ti-clock','Ca sản xuất'],
    ['quotes','ti-file-invoice','Báo giá'],
    ['orders','ti-shopping-cart','Đơn hàng'],
    ['market-report','ti-report-analytics','Báo cáo bán hàng'],
    ['debt-report','ti-receipt-2','Công nợ khách'],
    ['summary','ti-chart-bar','Tổng hợp sản xuất']
  ];

  function checkFrontendVersion(){
    if(!window.fetch)return;
    window.fetch('./version.json?_='+Date.now(),{cache:'no-store'}).then(function(response){return response.ok?response.json():null;}).then(function(info){
      var latest=info&&String(info.version||'');
      if(!latest||latest===APP_BUILD)return;
      var key='qlkh_reload_'+latest;
      if(window.sessionStorage&&sessionStorage.getItem(key))return;
      if(window.sessionStorage)sessionStorage.setItem(key,'1');
      var url=new URL(window.location.href);url.searchParams.set('appVersion',latest);url.searchParams.set('_',Date.now());
      window.location.replace(url.toString());
    }).catch(function(){});
  }
  checkFrontendVersion();

  function esc(value){return String(value==null?'':value).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function plain(value){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();}
  function money(value){return Number(value||0).toLocaleString('vi-VN')+'đ';}
  function dateText(value){if(!value)return '—';var p=String(value).slice(0,10).split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:value;}
  function uid(prefix){return prefix+Date.now().toString(36).toUpperCase()+Math.random().toString(36).slice(2,5).toUpperCase();}
  function role(){return String(state.session&&state.session.user&&state.session.user.app_metadata&&state.session.user.app_metadata.role||'').toLowerCase();}
  function canAccess(){return ['admin','manager','accountant'].indexOf(role())>=0;}
  function canSync(){return ['admin','manager'].indexOf(role())>=0;}
  function canManageStaff(){return ['admin','manager'].indexOf(role())>=0;}
  function visibleNav(){return nav.filter(function(item){return item[0]!=='staff'||canManageStaff();});}
  function roleLabel(){return {admin:'Administrator',manager:'Quản lý',accountant:'Kế toán'}[role()]||role();}
  function toast(message,type){var old=document.querySelector('.toast');if(old)old.remove();var box=document.createElement('div');box.className='toast '+(type||'');box.textContent=message;document.body.appendChild(box);setTimeout(function(){box.remove();},3600);}
  function icon(name){return '<i class="ti '+name+'"></i>';}
  function statusBadge(value){var map={active:['Đang dùng','ok'],inactive:['Ngừng dùng',''],draft:['Nháp',''],sent:['Đã gửi','warn'],accepted:['Chấp nhận','ok'],rejected:['Từ chối','danger'],expired:['Hết hạn','danger'],converted:['Đã tạo đơn','ok'],confirmed:['Đã xác nhận','ok'],sent_to_scf:['Đã gửi SCFOOD','ok'],producing:['Đang sản xuất','warn'],completed:['Hoàn thành','ok'],cancelled:['Đã hủy','danger'],pending:['Chờ đồng bộ','warn'],synced:['Đã đồng bộ','ok'],error:['Lỗi đồng bộ','danger'],unpaid:['Chưa thanh toán','warn'],partial:['Thanh toán một phần','warn'],paid:['Đã thanh toán','ok']};var item=map[value]||[value||'—',''];return '<span class="badge '+item[1]+'">'+esc(item[0])+'</span>';}

  function renderSetup(){app.innerHTML='<div class="login-shell"><div class="login-card"><div class="brand-icon">'+icon('ti-user-cog')+'</div><h1>QUẢN LÝ KHÁCH</h1><p>Chưa có cấu hình kết nối Supabase</p><div class="setup-note">Mở tệp <b>config.js</b> và dán Publishable key đã sao chép vào trường <b>publishableKey</b>. Không dùng Secret key hoặc service_role.</div></div></div>';}
  function renderLogin(){app.innerHTML='<div class="login-shell"><form class="login-card" id="loginForm"><div class="brand-icon">'+icon('ti-users')+'</div><h1>QUẢN LÝ KHÁCH</h1><p>Khách hàng · Báo giá · Đơn hàng theo ca</p><div class="field"><label>Email</label><input id="loginEmail" type="email" autocomplete="username" required placeholder="email đăng nhập"></div><div class="field"><label>Mật khẩu</label><input id="loginPassword" type="password" autocomplete="current-password" required placeholder="••••••••"></div><button class="btn btn-primary btn-full" type="submit">'+icon('ti-login')+' Đăng nhập</button></form></div>';document.getElementById('loginForm').onsubmit=login;}
  async function login(event){event.preventDefault();var button=event.currentTarget.querySelector('button');button.disabled=true;button.textContent='Đang đăng nhập...';var result=await db.auth.signInWithPassword({email:document.getElementById('loginEmail').value.trim(),password:document.getElementById('loginPassword').value});if(result.error){toast('Đăng nhập không thành công: '+result.error.message,'error');button.disabled=false;button.innerHTML=icon('ti-login')+' Đăng nhập';return;}state.session=result.data.session;if(!canAccess()){await db.auth.signOut();state.session=null;toast('Tài khoản chưa có quyền truy cập ứng dụng.','error');renderLogin();return;}await loadAll();renderShell();}
  async function logout(){await db.auth.signOut();state.session=null;renderLogin();}

  async function selectAll(table,order){var rows=[],pageSize=1000,from=0;while(true){var query=db.from(table).select('*').range(from,from+pageSize-1);if(order)query=query.order(order,{ascending:false});var result=await query;if(result.error)throw result.error;var batch=result.data||[];rows=rows.concat(batch);if(batch.length<pageSize)break;from+=pageSize;}return rows;}
  async function loadAll(){
    state.loading=true;
    try{
      var all=await Promise.all([selectAll('qlkh_areas','created_at'),selectAll('qlkh_customers','created_at'),selectAll('qlkh_products','name'),selectAll('qlkh_production_shifts','name'),selectAll('qlkh_quotes','quote_date'),selectAll('qlkh_quote_lines','created_at'),selectAll('qlkh_orders','order_date'),selectAll('qlkh_order_lines','created_at'),selectAll('qlkh_production_summary','production_date')]);
      state.areas=all[0];state.customers=all[1];state.products=all[2];state.shifts=all[3];state.quotes=all[4];state.quoteLines=all[5];state.orders=all[6];state.orderLines=all[7];state.summary=all[8];
      if(window.QLKHSongCong&&window.QLKHSongCong.setProducts)window.QLKHSongCong.setProducts(state.products);
      var drafts=await db.from('qlkh_order_text_drafts').select('*').order('order_date',{ascending:false});
      state.orderTextDrafts=drafts.error?[]:(drafts.data||[]);
    }catch(error){console.error(error);toast('Chưa tải được dữ liệu: '+error.message,'error');}
    finally{state.loading=false;}
  }
  function renderShell(){var user=state.session.user;app.innerHTML='<header class="app-header"><div class="header-top"><div class="brand"><div class="brand-badge">'+icon('ti-users')+'</div><div><div class="brand-title">QUẢN LÝ KHÁCH</div><div class="brand-sub">Đơn hàng theo ca sản xuất</div></div></div><div class="userbox"><div><b>'+esc(user.email)+'</b><small>'+esc(roleLabel())+'</small></div><button class="btn" id="logoutBtn">'+icon('ti-logout')+' Đăng xuất</button></div></div><nav class="nav">'+visibleNav().map(function(n){return '<button data-page="'+n[0]+'" class="'+(state.page===n[0]?'on':'')+'">'+icon(n[1])+' '+n[2]+'</button>';}).join('')+'<span class="nav-version" title="Phiên bản giao diện đang sử dụng">'+icon('ti-tag')+' Phiên bản '+APP_BUILD+'</span></nav></header><main class="main" id="page"></main><div id="modalRoot"></div>';document.getElementById('logoutBtn').onclick=logout;document.querySelectorAll('[data-page]').forEach(function(button){button.onclick=function(){if(button.dataset.page==='market-report'){state.marketAppliedFrom='';state.marketAppliedTo='';}state.page=button.dataset.page;state.search='';renderShell();};});renderPage();}
  function pageHead(title,iconName,actions){return '<div class="page-head"><div class="page-title">'+icon(iconName)+' '+title+'</div><div class="actions">'+(actions||'')+'</div></div>';}
  function toolbar(placeholder,extra){return '<div class="card toolbar"><div class="filter"><input id="searchInput" placeholder="'+esc(placeholder)+'" value="'+esc(state.search)+'">'+(extra||'')+'</div></div>';}
  function table(headers,rows,empty){return '<div class="card table-wrap"><table class="table"><thead><tr>'+headers.map(function(h){return '<th>'+h+'</th>';}).join('')+'</tr></thead><tbody>'+(rows||'<tr><td class="empty" colspan="'+headers.length+'">'+esc(empty||'Chưa có dữ liệu')+'</td></tr>')+'</tbody></table></div>';}
  function bindSearch(){var input=document.getElementById('searchInput');if(!input)return;function refresh(){var value=input.value,position=input.selectionStart;state.search=value;renderPage();var next=document.getElementById('searchInput');if(next){next.focus();if(typeof next.setSelectionRange==='function'&&position!==null)next.setSelectionRange(position,position);}}input.oncompositionstart=function(){state.searchComposing=true;};input.oncompositionend=function(){state.searchComposing=false;refresh();};input.oninput=function(){state.search=input.value;if(!state.searchComposing)refresh();};}
  function renderPage(){var root=document.getElementById('page');if(!root)return;var renderers={dashboard:renderDashboard,areas:renderAreas,customers:renderCustomers,staff:renderStaff,products:renderProducts,shifts:renderShifts,quotes:renderQuotes,orders:renderOrders,'market-report':renderMarketReport,'debt-report':renderDebtReport,summary:renderSummary};(renderers[state.page]||renderDashboard)(root);}
  async function invokeStaff(payload){
    var result=await db.functions.invoke('qlkh-staff-admin',{body:payload});
    if(result.error){
      var message=result.error.message||'Không thực hiện được yêu cầu.';
      try{var details=await result.error.context.json();message=details.error||message;}catch(ignore){}
      throw new Error(message);
    }
    if(result.data&&result.data.error)throw new Error(result.data.error);
    return result.data||{};
  }

  function renderStaff(root){
    if(!canManageStaff()){state.page='dashboard';renderShell();return;}
    if(!state.staffLoaded){
      root.innerHTML=pageHead('Danh sách nhân viên kế toán','ti-user-cog','')+'<div class="card empty">Đang tải danh sách nhân viên...</div>';
      if(!state.staffLoading)loadStaff(root);
      return;
    }
    renderStaffTable(root);
  }

  async function loadStaff(root){
    state.staffLoading=true;
    try{
      var data=await invokeStaff({action:'list'});
      state.staff=data.staff||[];
      state.staffLoaded=true;
      if(state.page==='staff')renderStaff(root);
    }catch(error){
      root.innerHTML=pageHead('Danh sách nhân viên kế toán','ti-user-cog','<button class="btn" id="retryStaff">'+icon('ti-refresh')+' Thử lại</button>')+'<div class="card empty">'+esc(error.message)+'</div>';
      var retry=document.getElementById('retryStaff');if(retry)retry.onclick=function(){loadStaff(root);};
    }finally{state.staffLoading=false;}
  }

  function renderStaffTable(root){
    var q=plain(state.search);
    var list=state.staff.filter(function(x){return !q||plain([x.full_name,x.email,x.phone].join(' ')).indexOf(q)>=0;});
    var rows=list.map(function(x){return '<tr><td><b>'+esc(x.full_name)+'</b><div class="muted">Kế toán</div></td><td>'+esc(x.email)+'</td><td>'+esc(x.phone||'—')+'</td><td>'+statusBadge(x.active?'active':'inactive')+'</td><td>'+esc(x.last_sign_in_at?new Date(x.last_sign_in_at).toLocaleString('vi-VN'):'Chưa đăng nhập')+'</td><td>'+esc(x.created_at?new Date(x.created_at).toLocaleDateString('vi-VN'):'—')+'</td><td class="nowrap"><button class="icon-btn" title="Sửa thông tin" data-edit-staff="'+x.user_id+'">'+icon('ti-edit')+'</button><button class="icon-btn" title="Đặt lại mật khẩu" data-reset-staff="'+x.user_id+'">'+icon('ti-key')+'</button><button class="icon-btn '+(x.active?'danger':'')+'" title="'+(x.active?'Khóa tài khoản':'Mở tài khoản')+'" data-toggle-staff="'+x.user_id+'">'+icon(x.active?'ti-lock':'ti-lock-open')+'</button></td></tr>';}).join('');
    root.innerHTML=pageHead('Danh sách nhân viên kế toán','ti-user-cog','<button class="btn" id="reloadStaff">'+icon('ti-refresh')+' Làm mới</button><button class="btn btn-primary" id="addStaff">'+icon('ti-user-plus')+' Thêm nhân viên</button>')+toolbar('Tìm họ tên, email hoặc số điện thoại...')+table(['Nhân viên','Email đăng nhập','Điện thoại','Trạng thái','Đăng nhập gần nhất','Ngày tạo',''],rows,'Chưa có tài khoản kế toán');
    bindSearch();
    document.getElementById('addStaff').onclick=function(){openStaff();};
    document.getElementById('reloadStaff').onclick=refreshStaff;
    document.querySelectorAll('[data-edit-staff]').forEach(function(button){button.onclick=function(){openStaff(state.staff.find(function(x){return x.user_id===button.dataset.editStaff;}));};});
    document.querySelectorAll('[data-reset-staff]').forEach(function(button){button.onclick=function(){openResetStaff(state.staff.find(function(x){return x.user_id===button.dataset.resetStaff;}));};});
    document.querySelectorAll('[data-toggle-staff]').forEach(function(button){button.onclick=function(){toggleStaff(state.staff.find(function(x){return x.user_id===button.dataset.toggleStaff;}));};});
  }

  function refreshStaff(){state.staffLoaded=false;renderPage();}

  function openStaff(item){
    var editing=!!item;
    var body='<form id="staffForm"><div class="form-grid"><div class="field span2"><label>Họ và tên *</label><input name="full_name" required value="'+esc(item&&item.full_name)+'"></div><div class="field"><label>Email đăng nhập *</label><input name="email" type="email" required '+(editing?'disabled':'')+' value="'+esc(item&&item.email)+'"></div><div class="field"><label>Số điện thoại</label><input name="phone" value="'+esc(item&&item.phone)+'"></div>'+(editing?'':'<div class="field span2"><label>Mật khẩu ban đầu *</label><input name="password" type="password" minlength="8" required autocomplete="new-password"><div class="muted">Ít nhất 8 ký tự; chỉ thông báo trực tiếp cho nhân viên.</div></div>')+'</div></form>';
    openModal(editing?'Sửa nhân viên kế toán':'Thêm nhân viên kế toán',body,async function(){
      var form=new FormData(document.getElementById('staffForm'));
      var payload=editing?{action:'update_profile',user_id:item.user_id,full_name:String(form.get('full_name')||'').trim(),phone:String(form.get('phone')||'').trim()}:{action:'create',full_name:String(form.get('full_name')||'').trim(),email:String(form.get('email')||'').trim(),phone:String(form.get('phone')||'').trim(),password:String(form.get('password')||'')};
      try{await invokeStaff(payload);}catch(error){toast(error.message,'error');return;}
      closeModal();refreshStaff();toast(editing?'Đã cập nhật nhân viên':'Đã tạo tài khoản kế toán','success');
    });
  }

  function openResetStaff(item){
    if(!item)return;
    openModal('Đặt lại mật khẩu','<form id="passwordForm"><p>Nhân viên: <b>'+esc(item.full_name)+'</b></p><div class="field"><label>Mật khẩu mới *</label><input name="password" type="password" minlength="8" required autocomplete="new-password"></div><div class="field"><label>Nhập lại mật khẩu *</label><input name="confirm_password" type="password" minlength="8" required autocomplete="new-password"></div><div class="setup-note">Mật khẩu không được lưu trong danh sách. Hãy thông báo trực tiếp cho nhân viên.</div></form>',async function(){
      var form=new FormData(document.getElementById('passwordForm'));
      var password=String(form.get('password')||'');
      if(password!==String(form.get('confirm_password')||'')){toast('Hai lần nhập mật khẩu chưa khớp.','error');return;}
      try{await invokeStaff({action:'reset_password',user_id:item.user_id,password:password});}catch(error){toast(error.message,'error');return;}
      closeModal();toast('Đã đặt lại mật khẩu cho '+item.full_name,'success');
    });
  }

  async function toggleStaff(item){
    if(!item)return;
    var next=!item.active;
    if(!confirm((next?'Mở lại':'Khóa')+' tài khoản '+item.full_name+'?'))return;
    try{await invokeStaff({action:'set_active',user_id:item.user_id,active:next});}catch(error){toast(error.message,'error');return;}
    refreshStaff();toast(next?'Đã mở lại tài khoản':'Đã khóa tài khoản','success');
  }

  function renderDashboard(root){var confirmed=state.orders.filter(function(o){return ['confirmed','sent_to_scf','producing'].indexOf(o.status)>=0;});var revenue=state.orders.filter(function(o){return o.status!=='cancelled';}).reduce(function(s,o){return s+Number(o.total||0);},0);root.innerHTML=pageHead('Tổng quan','ti-layout-dashboard','<button class="btn" id="reloadBtn">'+icon('ti-refresh')+' Làm mới</button>')+'<div class="stats"><div class="card stat"><div class="stat-icon">'+icon('ti-users')+'</div><div class="stat-value">'+state.customers.length+'</div><div class="stat-label">Khách hàng</div></div><div class="card stat"><div class="stat-icon">'+icon('ti-file-invoice')+'</div><div class="stat-value">'+state.quotes.length+'</div><div class="stat-label">Báo giá</div></div><div class="card stat"><div class="stat-icon">'+icon('ti-shopping-cart')+'</div><div class="stat-value">'+confirmed.length+'</div><div class="stat-label">Đơn đang thực hiện</div></div><div class="card stat"><div class="stat-icon">'+icon('ti-cash')+'</div><div class="stat-value" style="font-size:22px">'+money(revenue)+'</div><div class="stat-label">Tổng giá trị đơn</div></div></div><div class="grid2"><section class="card section"><h3>Đơn hàng gần đây</h3>'+miniOrders()+'</section><section class="card section"><h3>Sản lượng cần sản xuất</h3>'+miniSummary()+'</section></div>';document.getElementById('reloadBtn').onclick=async function(){await loadAll();renderShell();toast('Đã cập nhật dữ liệu','success');};}
  function miniOrders(){var list=state.orders.slice(0,6);if(!list.length)return '<div class="muted">Chưa có đơn hàng.</div>';return list.map(function(o){return '<div style="display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid var(--bd)"><div><b>'+esc(o.order_no)+'</b><div class="muted">'+esc(customerName(o.customer_id))+' · '+dateText(o.delivery_date)+'</div></div><div>'+statusBadge(o.status)+'<div class="money" style="margin-top:5px">'+money(o.total)+'</div></div></div>';}).join('');}
  function miniSummary(){var list=state.summary.slice(0,6);if(!list.length)return '<div class="muted">Chưa có đơn xác nhận theo ca.</div>';return list.map(function(x){return '<div style="display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid var(--bd)"><div><b>'+esc(x.product_name)+'</b><div class="muted">'+dateText(x.production_date)+' · '+esc(x.shift_name||'Chưa chọn ca')+'</div></div><b>'+Number(x.total_quantity||0).toLocaleString('vi-VN')+' '+esc(x.unit||'')+'</b></div>';}).join('');}
  function customerName(id){var item=state.customers.find(function(x){return x.id===id;});return item?item.name:'—';}
  function areaName(id){var item=state.areas.find(function(x){return x.id===id;});return item?item.name:'—';}
  function productName(id){var item=state.products.find(function(x){return x.id===id;});return item?item.name:'—';}
  function shiftName(id){var item=state.shifts.find(function(x){return x.id===id;});return item?item.name:'—';}

  function renderAreas(root){var q=plain(state.search);var list=state.areas.filter(function(x){return !q||plain([x.code,x.name,x.note].join(' ')).indexOf(q)>=0;});var rows=list.map(function(x){return '<tr><td><b>'+esc(x.code)+'</b></td><td>'+esc(x.name)+'</td><td>'+esc(x.note||'—')+'</td><td>'+statusBadge(x.active===false?'inactive':'active')+'</td><td class="nowrap"><button class="icon-btn" data-edit-area="'+x.id+'">'+icon('ti-edit')+'</button><button class="icon-btn danger" data-delete-area="'+x.id+'">'+icon('ti-trash')+'</button></td></tr>';}).join('');root.innerHTML=pageHead('Danh mục khu vực','ti-map-pin','<button class="btn btn-primary" id="addArea">'+icon('ti-plus')+' Thêm khu vực</button>')+toolbar('Tìm mã hoặc tên khu vực...')+table(['Mã','Tên khu vực','Ghi chú','Trạng thái',''],rows,'Chưa có khu vực');bindSearch();document.getElementById('addArea').onclick=function(){openArea();};document.querySelectorAll('[data-edit-area]').forEach(function(b){b.onclick=function(){openArea(state.areas.find(function(x){return x.id===b.dataset.editArea;}));};});document.querySelectorAll('[data-delete-area]').forEach(function(b){b.onclick=function(){removeRow('qlkh_areas',b.dataset.deleteArea,'khu vực');};});}
  function openArea(item){openModal(item?'Sửa khu vực':'Thêm khu vực','<form id="areaForm"><div class="form-grid"><div class="field"><label>Mã khu vực *</label><input name="code" required value="'+esc(item&&item.code)+'"></div><div class="field"><label>Tên khu vực *</label><input name="name" required value="'+esc(item&&item.name)+'"></div><div class="field span2"><label>Ghi chú</label><textarea name="note" rows="3">'+esc(item&&item.note)+'</textarea></div><div class="field"><label>Trạng thái</label><select name="active"><option value="true">Đang sử dụng</option><option value="false" '+(item&&item.active===false?'selected':'')+'>Ngừng sử dụng</option></select></div></div></form>',async function(){var f=new FormData(document.getElementById('areaForm'));var row={code:String(f.get('code')).trim(),name:String(f.get('name')).trim(),note:String(f.get('note')||'').trim(),active:f.get('active')==='true',updated_at:new Date().toISOString()};var result=item?await db.from('qlkh_areas').update(row).eq('id',item.id):await db.from('qlkh_areas').insert(row);if(result.error)return toast(result.error.message,'error');closeModal();await loadAll();renderShell();toast('Đã lưu khu vực','success');});}

  function renderCustomers(root){var q=plain(state.search),areaOptions='<option value="all">Tất cả khu vực</option>'+state.areas.slice().sort(function(a,b){return String(a.name).localeCompare(String(b.name),'vi');}).map(function(area){return '<option value="'+esc(area.id)+'" '+(state.customerArea===area.id?'selected':'')+'>'+esc(area.name)+'</option>';}).join('')+'<option value="__none__" '+(state.customerArea==='__none__'?'selected':'')+'>Chưa phân khu vực</option>';var list=state.customers.filter(function(x){var matchesArea=state.customerArea==='all'||(state.customerArea==='__none__'?!x.area_id:x.area_id===state.customerArea),matchesSearch=!q||plain([x.code,x.name,x.contact_name,x.phone,x.address,areaName(x.area_id)].join(' ')).indexOf(q)>=0;return matchesArea&&matchesSearch;}).sort(function(a,b){return String(a.code||'').localeCompare(String(b.code||''),'vi',{numeric:true,sensitivity:'base'});});var rows=list.map(function(x){return '<tr><td><b>'+esc(x.code)+'</b></td><td><b>'+esc(x.name)+'</b><div class="muted">'+esc(x.contact_name||'')+'</div></td><td>'+esc(areaName(x.area_id))+'</td><td>'+esc(x.phone||'—')+'</td><td>'+esc(x.address||'—')+'</td><td>'+statusBadge(x.active===false?'inactive':'active')+'</td><td class="nowrap"><button class="icon-btn" data-edit-customer="'+x.id+'">'+icon('ti-edit')+'</button><button class="icon-btn danger" data-delete-customer="'+x.id+'">'+icon('ti-trash')+'</button></td></tr>';}).join('');root.innerHTML=pageHead('Danh mục khách hàng','ti-users','<button class="btn" id="exportCustomers">'+icon('ti-file-export')+' Xuất Excel</button><label class="btn">'+icon('ti-file-import')+' Nhập Excel<input id="importCustomers" type="file" accept=".xlsx,.xls" hidden></label><button class="btn btn-primary" id="addCustomer">'+icon('ti-plus')+' Thêm khách</button>')+toolbar('Gõ tên khách hàng, mã, điện thoại hoặc địa chỉ...', '<select id="customerAreaFilter" aria-label="Lọc khách hàng theo khu vực">'+areaOptions+'</select>')+table(['Mã khách','Khách hàng','Khu vực','Điện thoại','Địa chỉ','Trạng thái',''],rows,'Không có khách hàng phù hợp với bộ lọc');bindSearch();var areaFilter=document.getElementById('customerAreaFilter');if(areaFilter)areaFilter.onchange=function(){state.customerArea=this.value;renderPage();};document.getElementById('addCustomer').onclick=function(){openCustomer();};document.getElementById('exportCustomers').onclick=exportCustomers;document.getElementById('importCustomers').onchange=importCustomers;document.querySelectorAll('[data-edit-customer]').forEach(function(b){b.onclick=function(){openCustomer(state.customers.find(function(x){return x.id===b.dataset.editCustomer;}));};});document.querySelectorAll('[data-delete-customer]').forEach(function(b){b.onclick=function(){removeRow('qlkh_customers',b.dataset.deleteCustomer,'khách hàng');};});}
  function openCustomer(item){var areaOptions='<option value="">— Chọn khu vực —</option>'+state.areas.filter(function(x){return x.active!==false||item&&item.area_id===x.id;}).map(function(x){return '<option value="'+x.id+'" '+(item&&item.area_id===x.id?'selected':'')+'>'+esc(x.code+' - '+x.name)+'</option>';}).join('');openModal(item?'Sửa khách hàng':'Thêm khách hàng','<form id="customerForm"><div class="form-grid"><div class="field"><label>Mã khách *</label><input name="code" required value="'+esc(item&&item.code)+'" placeholder="KH001"></div><div class="field"><label>Tên khách hàng *</label><input name="name" required value="'+esc(item&&item.name)+'"></div><div class="field"><label>Khu vực</label><select name="area_id">'+areaOptions+'</select></div><div class="field"><label>Số điện thoại</label><input name="phone" value="'+esc(item&&item.phone)+'"></div><div class="field"><label>Người liên hệ</label><input name="contact_name" value="'+esc(item&&item.contact_name)+'"></div><div class="field"><label>Mã số thuế</label><input name="tax_code" value="'+esc(item&&item.tax_code)+'"></div><div class="field span2"><label>Địa chỉ</label><input name="address" value="'+esc(item&&item.address)+'"></div><div class="field"><label>Hạn mức công nợ</label><input name="credit_limit" type="number" min="0" value="'+Number(item&&item.credit_limit||0)+'"></div><div class="field"><label>Trạng thái</label><select name="active"><option value="true">Đang sử dụng</option><option value="false" '+(item&&item.active===false?'selected':'')+'>Ngừng sử dụng</option></select></div><div class="field span2"><label>Ghi chú</label><textarea name="note" rows="3">'+esc(item&&item.note)+'</textarea></div></div></form>',async function(){var f=new FormData(document.getElementById('customerForm'));var row={code:String(f.get('code')).trim(),name:String(f.get('name')).trim(),area_id:f.get('area_id')||null,phone:String(f.get('phone')||'').trim(),contact_name:String(f.get('contact_name')||'').trim(),tax_code:String(f.get('tax_code')||'').trim(),address:String(f.get('address')||'').trim(),credit_limit:Number(f.get('credit_limit')||0),note:String(f.get('note')||'').trim(),active:f.get('active')==='true',updated_at:new Date().toISOString()};var result=item?await db.from('qlkh_customers').update(row).eq('id',item.id):await db.from('qlkh_customers').insert(row);if(result.error)return toast(result.error.message,'error');closeModal();await loadAll();renderShell();toast('Đã lưu khách hàng','success');});}
  function exportCustomers(){var rows=state.customers.map(function(x){return {'MÃ KHÁCH':x.code,'TÊN KHÁCH HÀNG':x.name,'KHU VỰC':areaName(x.area_id),'ĐIỆN THOẠI':x.phone,'NGƯỜI LIÊN HỆ':x.contact_name,'ĐỊA CHỈ':x.address,'MÃ SỐ THUẾ':x.tax_code,'HẠN MỨC CÔNG NỢ':x.credit_limit,'GHI CHÚ':x.note};});writeExcel(rows,'Khach_hang');}
  async function importCustomers(event){var file=event.target.files[0];if(!file)return;var data=await file.arrayBuffer();var wb=XLSX.read(data,{type:'array'});var rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:''});var existing=new Set(state.customers.map(function(x){return plain(x.code);}));var added=rows.map(function(r,i){var code=String(r['MÃ KHÁCH']||r['Mã khách']||r['Mã KH']||'').trim()||uid('KH');var areaText=plain(r['KHU VỰC']||r['Khu vực']);var area=state.areas.find(function(a){return plain(a.name)===areaText||plain(a.code)===areaText;});return {code:code,name:String(r['TÊN KHÁCH HÀNG']||r['Tên khách hàng']||r['Tên khách']||'').trim(),area_id:area&&area.id||null,phone:String(r['ĐIỆN THOẠI']||r['Số điện thoại']||''),contact_name:String(r['NGƯỜI LIÊN HỆ']||''),address:String(r['ĐỊA CHỈ']||r['Địa chỉ']||''),tax_code:String(r['MÃ SỐ THUẾ']||''),credit_limit:Number(r['HẠN MỨC CÔNG NỢ']||0),note:String(r['GHI CHÚ']||''),active:true,_skip:existing.has(plain(code))||!String(r['TÊN KHÁCH HÀNG']||r['Tên khách hàng']||r['Tên khách']||'').trim()};}).filter(function(x){return !x._skip;}).map(function(x){delete x._skip;return x;});if(!added.length)return toast('Không có khách hàng mới để nhập.','error');var result=await db.from('qlkh_customers').insert(added);if(result.error)return toast(result.error.message,'error');await loadAll();renderShell();toast('Đã nhập '+added.length+' khách hàng','success');}

  function syncButton(){return canSync()?'<button class="btn btn-primary" id="syncCatalogs">'+icon('ti-refresh')+' Đồng bộ SCFOOD</button>':'';}
  function bindSync(){var button=document.getElementById('syncCatalogs');if(button)button.onclick=syncCatalogs;}
  function renderProducts(root){
    var q=plain(state.search);
    var groups=Array.from(new Set(state.products.filter(function(x){return state.productStatus==='all'||(state.productStatus==='active'?x.active!==false:x.active===false);}).map(function(x){return String(x.category_name||'').trim();}).filter(Boolean))).sort(function(a,b){return a.localeCompare(b,'vi');});
    var groupOptions='<option value="all">Tất cả nhóm</option>'+groups.map(function(group){return '<option value="'+esc(group)+'" '+(state.productGroup===group?'selected':'')+'>'+esc(group)+'</option>';}).join('');
    var statusOptions='<option value="all">Tất cả trạng thái</option><option value="active" '+(state.productStatus==='active'?'selected':'')+'>Đang dùng</option><option value="inactive" '+(state.productStatus==='inactive'?'selected':'')+'>Ngừng dùng</option>';
    var list=state.products.filter(function(x){var matchesSearch=!q||plain([x.code,x.name,x.category_name].join(' ')).indexOf(q)>=0;var matchesGroup=state.productGroup==='all'||String(x.category_name||'')===state.productGroup;var matchesStatus=state.productStatus==='all'||(state.productStatus==='active'?x.active!==false:x.active===false);return matchesSearch&&matchesGroup&&matchesStatus;});
    var manage=canSync();
    var rows=list.map(function(x){var override=x.manual_active_override!==null&&x.manual_active_override!==undefined?'<div class="muted">Đã chỉnh trong QLKH</div>':'';return '<tr><td><b>'+esc(x.code)+'</b></td><td><b>'+esc(x.name)+'</b></td><td>'+esc(x.category_name||'—')+'</td><td>'+esc(x.unit||'—')+'</td><td>'+statusBadge(x.active===false?'inactive':'active')+override+'</td><td>'+esc(x.synced_at?new Date(x.synced_at).toLocaleString('vi-VN'):'Chưa đồng bộ')+'</td>'+(manage?'<td><button class="icon-btn" title="Sửa trạng thái sử dụng" data-edit-product="'+x.id+'">'+icon('ti-edit')+'</button></td>':'')+'</tr>';}).join('');
    var filters='<select id="productGroupFilter" aria-label="Lọc theo nhóm">'+groupOptions+'</select><select id="productStatusFilter" aria-label="Lọc theo trạng thái">'+statusOptions+'</select>';
    var syncNotice=state.syncNotice?'<div class="setup-note">'+esc(state.syncNotice)+'</div>':'';
    var headers=['Mã','Sản phẩm','Nhóm','ĐVT','Trạng thái','Đồng bộ lúc'];if(manage)headers.push('');
    root.innerHTML=pageHead('Sản phẩm sử dụng từ SCFOOD','ti-package',syncButton())+syncNotice+toolbar('Tìm mã hoặc tên sản phẩm...',filters)+table(headers,rows,'Không có sản phẩm phù hợp với bộ lọc');
    bindSearch();
    var groupFilter=document.getElementById('productGroupFilter');if(groupFilter)groupFilter.onchange=function(){state.productGroup=groupFilter.value;renderPage();};
    var statusFilter=document.getElementById('productStatusFilter');if(statusFilter)statusFilter.onchange=function(){state.productStatus=statusFilter.value;renderPage();};
    document.querySelectorAll('[data-edit-product]').forEach(function(button){button.onclick=function(){openProductStatus(state.products.find(function(x){return x.id===button.dataset.editProduct;}));};});
    bindSync();
  }
  function openProductStatus(item){
    if(!item||!canSync())return;
    var body='<form id="productStatusForm"><div class="setup-note"><b>'+esc(item.code)+' · '+esc(item.name)+'</b><br>Trạng thái này được giữ lại trong QUẢN LÝ KHÁCH sau các lần đồng bộ SCFOOD.</div><div class="field"><label>Trạng thái sử dụng</label><select name="active"><option value="true" '+(item.active!==false?'selected':'')+'>Đang dùng</option><option value="false" '+(item.active===false?'selected':'')+'>Ngừng dùng</option></select></div></form>';
    openModal('Sửa trạng thái sản phẩm',body,async function(){
      var active=String(new FormData(document.getElementById('productStatusForm')).get('active'))==='true';
      var result=await db.from('qlkh_products').update({active:active,manual_active_override:active}).eq('id',item.id);
      if(result.error){toast('Chưa cập nhật được: '+result.error.message,'error');return;}
      closeModal();await loadAll();renderShell();toast(active?'Đã chuyển sản phẩm về Đang dùng':'Đã chuyển sản phẩm sang Ngừng dùng','success');
    });
  }
  function renderShifts(root){var q=plain(state.search);var list=state.shifts.filter(function(x){return !q||plain([x.code,x.name].join(' ')).indexOf(q)>=0;});var rows=list.map(function(x){return '<tr><td><b>'+esc(x.code)+'</b></td><td><b>'+esc(x.name)+'</b></td><td>'+esc(String(x.start_time||'').slice(0,5)||'—')+'</td><td>'+esc(String(x.end_time||'').slice(0,5)||'—')+'</td><td>'+statusBadge(x.active===false?'inactive':'active')+'</td><td>'+esc(x.synced_at?new Date(x.synced_at).toLocaleString('vi-VN'):'Chưa đồng bộ')+'</td></tr>';}).join('');root.innerHTML=pageHead('Ca sản xuất từ SCFOOD','ti-clock',syncButton())+toolbar('Tìm mã hoặc tên ca...')+table(['Mã ca','Tên ca','Bắt đầu','Kết thúc','Trạng thái','Đồng bộ lúc'],rows,'Chưa đồng bộ ca sản xuất từ SCFOOD');bindSearch();bindSync();}
  async function syncCatalogs(){var button=document.getElementById('syncCatalogs');button.disabled=true;button.textContent='Đang kiểm tra phiên bản...';var versionResult=await db.functions.invoke('qlkh-sync',{body:{action:'version'}});var versionData=versionResult.data||{};if(versionResult.error||versionData.sync_version!==REQUIRED_SYNC_VERSION){state.syncNotice='Chưa đồng bộ: Edge Function qlkh-sync trên Supabase vẫn là bản cũ. Hãy phát hành bản '+REQUIRED_SYNC_VERSION+' rồi thử lại.';renderPage();toast(state.syncNotice,'error');return;}button=document.getElementById('syncCatalogs');if(button){button.disabled=true;button.textContent='Đang đồng bộ...';}var result=await db.functions.invoke('qlkh-sync',{body:{action:'sync_catalogs'}});if(result.error){state.syncNotice='Chưa đồng bộ được. Hãy kiểm tra Edge Function và cấu hình secrets trên Supabase.';renderPage();toast(state.syncNotice,'error');return;}var data=result.data||{};state.syncNotice='';await loadAll();renderShell();toast('Đã đồng bộ '+Number(data.products||0)+' thành phẩm; đã loại '+Number(data.ignored_goods||0)+' hàng hóa HH.','success');}

  function renderQuotes(root){var q=plain(state.search);var list=state.quotes.filter(function(x){return !q||plain([x.quote_no,customerName(x.customer_id),x.status,x.note].join(' ')).indexOf(q)>=0;});var rows=list.map(function(x){return '<tr><td><b>'+esc(x.quote_no)+'</b></td><td>'+dateText(x.quote_date)+'</td><td><b>'+esc(customerName(x.customer_id))+'</b></td><td>'+statusBadge(x.status)+'</td><td class="money">'+money(x.total)+'</td><td>'+dateText(x.valid_until)+'</td><td class="nowrap"><button class="icon-btn" data-edit-quote="'+x.id+'" title="Sửa báo giá" aria-label="Sửa báo giá">'+icon('ti-edit')+'</button><button class="icon-btn" data-copy-quote="'+x.id+'" title="Tạo bản sao báo giá" aria-label="Tạo bản sao báo giá">'+icon('ti-copy')+'</button>'+(x.status!=='converted'?'<button class="icon-btn" data-convert-quote="'+x.id+'" title="Tạo đơn hàng" aria-label="Tạo đơn hàng">'+icon('ti-arrow-right')+'</button>':'')+'<button class="icon-btn danger" data-delete-quote="'+x.id+'" title="Xóa báo giá" aria-label="Xóa báo giá">'+icon('ti-trash')+'</button></td></tr>';}).join('');root.innerHTML=pageHead('Báo giá','ti-file-invoice','<button class="btn btn-primary" id="addQuote">'+icon('ti-plus')+' Tạo báo giá</button>')+toolbar('Tìm mã báo giá hoặc khách hàng...')+table(['Số báo giá','Hiệu lực từ ngày','Khách hàng','Trạng thái','Tổng tiền','Hiệu lực đến',''],rows,'Chưa có báo giá');bindSearch();document.getElementById('addQuote').onclick=function(){openDocument('quote');};document.querySelectorAll('[data-edit-quote]').forEach(function(b){b.onclick=function(){openDocument('quote',state.quotes.find(function(x){return x.id===b.dataset.editQuote;}));};});document.querySelectorAll('[data-copy-quote]').forEach(function(b){b.onclick=function(){openDocument('quote',null,null,state.quotes.find(function(x){return x.id===b.dataset.copyQuote;}));};});document.querySelectorAll('[data-delete-quote]').forEach(function(b){b.onclick=function(){removeRow('qlkh_quotes',b.dataset.deleteQuote,'báo giá');};});document.querySelectorAll('[data-convert-quote]').forEach(function(b){b.onclick=function(){convertQuote(b.dataset.convertQuote);};});}

  var ORDER_GROUPS={banh_cuon:'Đơn Bánh cuốn',bun_song_cong:'Đơn bún Sông Công',bun_thai_nguyen:'Đơn bún Thái Nguyên'};
  function renderOrders(root){
    if(window.QLKHSongCong&&window.QLKHSongCong.setCustomers)window.QLKHSongCong.setCustomers(state.customers,state.areas);
    if(window.QLKHThaiNguyen&&window.QLKHThaiNguyen.setCustomers)window.QLKHThaiNguyen.setCustomers(state.customers,state.areas);
    if(window.QLKHBanhCuon&&window.QLKHBanhCuon.setCustomers)window.QLKHBanhCuon.setCustomers(state.customers,state.areas);
    var q=plain(state.search),dateUnit=state.orderDateMode==='month'?'tháng':'ngày',dateInputType=state.orderDateMode==='month'?'month':'date';
    function inOrderDateRange(value){var date=String(value||'').slice(0,10),period=state.orderDateMode==='month'?date.slice(0,7):date;return (!state.orderDateFrom||period>=state.orderDateFrom)&&(!state.orderDateTo||period<=state.orderDateTo);}
    var list=state.orders.filter(function(x){return (x.order_group||'banh_cuon')===state.orderGroup&&inOrderDateRange(x.order_date)&&(!q||plain([x.order_no,customerName(x.customer_id),x.status,x.note,shiftName(x.production_shift_id)].join(' ')).indexOf(q)>=0);});
    var drafts=state.orderTextDrafts.filter(function(x){return x.order_group===state.orderGroup&&inOrderDateRange(x.order_date);});
    var tabs='<div class="order-groups">'+Object.keys(ORDER_GROUPS).map(function(key){return '<div class="order-group-item '+(state.orderGroup===key?'on':'')+'"><button class="btn order-group-name '+(state.orderGroup===key?'btn-primary':'')+'" data-order-group="'+key+'">'+esc(ORDER_GROUPS[key])+'</button><button class="btn order-group-scan" data-scan-order-group="'+key+'">'+icon('ti-scan')+' Quét ảnh</button><button class="btn order-group-input" data-input-order-group="'+key+'">'+icon('ti-keyboard')+' '+(key==='banh_cuon'?'Nhập bảng':'Nhập text')+'</button></div>';}).join('')+'</div>';
    var dateFilter='<div class="card order-date-filter"><div class="field"><label>Lọc danh sách theo</label><select id="orderDateMode"><option value="day" '+(state.orderDateMode==='day'?'selected':'')+'>Theo ngày</option><option value="month" '+(state.orderDateMode==='month'?'selected':'')+'>Theo tháng</option></select></div><div class="field"><label>Từ '+dateUnit+'</label><input id="orderDateFrom" type="'+dateInputType+'" value="'+esc(state.orderDateFrom)+'"></div><div class="field"><label>Đến '+dateUnit+'</label><input id="orderDateTo" type="'+dateInputType+'" value="'+esc(state.orderDateTo)+'"></div><button class="btn" id="clearOrderDateFilter">'+icon('ti-filter-off')+' Xóa lọc</button></div>';
    var draftRows=drafts.map(function(x){var day=state.orderGroup==='bun_song_cong'?dateText(x.order_date)+'<div class="muted">Âm: '+esc(x.lunar_date||'—')+'</div>':dateText(x.order_date);return '<tr><td><b>'+day+'</b></td><td><div class="draft-text-preview">'+esc(x.content)+'</div></td><td><span class="badge '+(x.source==='scan'?'ok':'')+'">'+(x.source==='scan'?'Quét ảnh':'Tự nhập')+'</span></td><td>'+esc(x.updated_at?new Date(x.updated_at).toLocaleString('vi-VN'):'—')+'</td><td class="nowrap"><button class="icon-btn" data-edit-text-draft="'+x.id+'">'+icon('ti-edit')+'</button><button class="icon-btn danger" data-delete-text-draft="'+x.id+'">'+icon('ti-trash')+'</button></td></tr>';}).join('');
    var draftTable='<section class="draft-section"><div class="draft-section-title"><h3>Bản text đơn hàng theo ngày</h3><span class="muted">Mỗi ngày một bản · Chưa tạo đơn chính thức</span></div>'+table([state.orderGroup==='bun_song_cong'?'Ngày dương / âm':'Ngày','Nội dung để duyệt','Nguồn','Cập nhật lúc',''],draftRows,'Chưa có bản text trong nhóm này')+'</section>';
    var songCongTables=state.orderGroup==='bun_song_cong'?'<section class="song-cong-daily"><div class="draft-section-title"><h3>Bảng đơn Sông Công theo ngày</h3><span class="muted">Bảng nháp đã được duyệt và lưu</span></div>'+(drafts.length?drafts.map(function(x){var rows=Array.isArray(x.table_rows)?x.table_rows:[];return '<div class="song-cong-day-card"><div class="song-cong-day-head"><h4>Ngày dương '+dateText(x.order_date)+' · Ngày âm '+esc(x.lunar_date||'—')+'</h4><button class="btn" data-edit-text-draft="'+x.id+'">'+icon('ti-edit')+' Sửa</button></div>'+window.QLKHSongCong.tableMarkup(rows,x.order_date,x.lunar_date,false)+'</div>';}).join(''):'<div class="card empty">Chưa có bảng đơn Sông Công</div>')+'</section>':'';
    var thaiNguyenTables=state.orderGroup==='bun_thai_nguyen'?'<section class="song-cong-daily"><div class="draft-section-title"><h3>Bảng đơn Thái Nguyên theo ngày</h3><span class="muted">Bảng đã được duyệt và lưu</span></div>'+(drafts.length?drafts.map(function(x){var rows=Array.isArray(x.table_rows)?x.table_rows:[];return '<div class="song-cong-day-card"><div class="song-cong-day-head"><h4>Ngày '+dateText(x.order_date)+(x.lunar_date?' · Âm lịch '+esc(x.lunar_date):'')+'</h4><button class="btn" data-edit-text-draft="'+x.id+'">'+icon('ti-edit')+' Sửa</button></div>'+window.QLKHThaiNguyen.tableMarkup(rows,false,x.order_date,x.lunar_date)+'</div>';}).join(''):'<div class="card empty">Chưa có bảng đơn Thái Nguyên</div>')+'</section>':'';
    var banhCuonTables=state.orderGroup==='banh_cuon'?'<section class="song-cong-daily"><div class="draft-section-title"><h3>Bảng đơn Bánh cuốn theo ngày</h3><span class="muted">Bảng đã được duyệt và lưu · Báo cáo tổng dùng ngày dương</span></div>'+(drafts.length?drafts.map(function(x){var rows=Array.isArray(x.table_rows)?x.table_rows:[];return '<div class="song-cong-day-card"><div class="song-cong-day-head"><h4>Ngày dương '+dateText(x.order_date)+' · Ngày âm '+esc(x.lunar_date||'—')+'</h4><button class="btn" data-edit-text-draft="'+x.id+'">'+icon('ti-edit')+' Sửa</button></div>'+window.QLKHBanhCuon.tableMarkup(rows,x.order_date,x.lunar_date,false)+'</div>';}).join(''):'<div class="card empty">Chưa có bảng đơn Bánh cuốn</div>')+'</section>':'';
    var rows=list.map(function(x){return '<tr><td><b>'+esc(x.order_no)+'</b></td><td>'+dateText(x.order_date)+'</td><td><b>'+esc(customerName(x.customer_id))+'</b></td><td>'+dateText(x.delivery_date)+'</td><td>'+dateText(x.production_date)+'<div class="muted">'+esc(shiftName(x.production_shift_id))+'</div></td><td>'+statusBadge(x.status)+'<div style="margin-top:5px">'+statusBadge(x.sync_status)+'</div></td><td class="money">'+money(x.total)+'</td><td class="nowrap"><button class="icon-btn" data-edit-order="'+x.id+'">'+icon('ti-edit')+'</button><button class="icon-btn danger" data-delete-order="'+x.id+'">'+icon('ti-trash')+'</button></td></tr>';}).join('');
    root.innerHTML=pageHead(ORDER_GROUPS[state.orderGroup],'ti-shopping-cart','<button class="btn" id="exportOrders">'+icon('ti-file-export')+' Xuất Excel</button><button class="btn btn-primary" id="addOrder">'+icon('ti-plus')+' Tạo đơn hàng</button>')+tabs+dateFilter+draftTable+banhCuonTables+songCongTables+thaiNguyenTables+toolbar('Tìm mã đơn, khách hàng hoặc ca...')+table(['Mã đơn','Ngày đặt','Khách hàng','Ngày giao','Ngày SX / Ca','Trạng thái','Tổng tiền',''],rows,'Chưa có đơn trong nhóm hoặc khoảng thời gian này');
    bindSearch();
    document.getElementById('orderDateMode').onchange=function(){state.orderDateMode=this.value;state.orderDateFrom='';state.orderDateTo='';renderPage();};
    document.getElementById('orderDateFrom').onchange=function(){var value=this.value;if(state.orderDateTo&&value>state.orderDateTo){this.value=state.orderDateFrom;toast('Mốc bắt đầu phải nhỏ hơn hoặc bằng mốc kết thúc.','error');return;}state.orderDateFrom=value;renderPage();};
    document.getElementById('orderDateTo').onchange=function(){var value=this.value;if(state.orderDateFrom&&value<state.orderDateFrom){this.value=state.orderDateTo;toast('Mốc kết thúc phải lớn hơn hoặc bằng mốc bắt đầu.','error');return;}state.orderDateTo=value;renderPage();};
    document.getElementById('clearOrderDateFilter').onclick=function(){state.orderDateFrom='';state.orderDateTo='';renderPage();};
    document.querySelectorAll('[data-order-group]').forEach(function(b){b.onclick=function(){state.orderGroup=b.dataset.orderGroup;state.search='';renderPage();};});
    document.querySelectorAll('[data-scan-order-group]').forEach(function(b){b.onclick=function(){state.orderGroup=b.dataset.scanOrderGroup;openOrderText('scan');};});
    document.querySelectorAll('[data-input-order-group]').forEach(function(b){b.onclick=function(){state.orderGroup=b.dataset.inputOrderGroup;openOrderText('manual');};});
    document.querySelectorAll('[data-edit-text-draft]').forEach(function(b){b.onclick=function(){var item=state.orderTextDrafts.find(function(x){return x.id===b.dataset.editTextDraft;});if(item)openOrderText('manual',item);};});
    document.querySelectorAll('[data-delete-text-draft]').forEach(function(b){b.onclick=function(){removeOrderTextDraft(b.dataset.deleteTextDraft);};});
    document.getElementById('addOrder').onclick=function(){openDocument('order',null,state.orderGroup);};
    document.getElementById('exportOrders').onclick=exportOrders;
    document.querySelectorAll('[data-edit-order]').forEach(function(b){b.onclick=function(){openDocument('order',state.orders.find(function(x){return x.id===b.dataset.editOrder;}),state.orderGroup);};});
    document.querySelectorAll('[data-delete-order]').forEach(function(b){b.onclick=function(){removeRow('qlkh_orders',b.dataset.deleteOrder,'đơn hàng');};});
  }
  function stripEmptyCustomerLines(text){return String(text||'').split(/\r?\n/).filter(function(line){var m=line.replace(/^[\s*#•-]+/,'').match(/^([^:]{1,50}):\s*$/);return !(m&&plain(m[1])!=='ngay');}).join('\n');}
  function rememberedCustomers(group,date){return window.QLKHHints?window.QLKHHints.customerOrder(group,date):[];}
  function songCongPrefillText(date){
    var order=rememberedCustomers('bun_song_cong',date);if(!order.length)return '';
    return 'Ngày: \n'+order.map(function(r){var c=state.customers.find(function(x){return x.id===r.customer_id;});return (c&&c.name||r.customer)+': ';}).join('\n');
  }
  function rememberedTableRows(group,date,quantity){
    return rememberedCustomers(group,date).map(function(r){var c=state.customers.find(function(x){return x.id===r.customer_id;});return {stt:r.stt||'',area_id:r.area_id||'',customer_id:r.customer_id,customer:c&&c.name||r.customer,banh_cuon_nhan:quantity||''};});
  }
  function bindSongCongEnterJump(area){
    area.addEventListener('beforeinput',function(event){
      if(event.inputType!=='insertLineBreak'&&event.inputType!=='insertParagraph')return;
      var value=area.value,pos=area.selectionStart;if(pos!==area.selectionEnd)return;
      var lineEnd=value.indexOf('\n',pos);if(lineEnd<0||(pos!==lineEnd))return;
      var next=value.indexOf('\n',lineEnd+1),nextLine=value.slice(lineEnd+1,next<0?value.length:next);
      if(!/^[^:\n]{1,50}:/.test(nextLine))return;
      event.preventDefault();var target=next<0?value.length:next;area.setSelectionRange(target,target);
    });
  }
  var THAI_NGUYEN_TEMPLATE=['VIỆT','HÀ CHUỐI','CÁT','ĐÀO','PHƯỢNG','MINH','HN','LỆ','ĐÀI','LIÊN','QUẢ','HẰNG',/* trang 2 */'TUYẾT','SANG','HOA','HƯƠNG','TT','NT','TUỆ','HUỆ'];
  function thaiNguyenTemplateRows(){
    var tnArea=state.areas.find(function(a){return plain(String(a.name||'')+String(a.code||'')).replace(/\s+/g,'').indexOf('thainguyen')>=0;});
    return THAI_NGUYEN_TEMPLATE.map(function(name,i){
      var key=plain(name),alias=window.QLKHHints&&window.QLKHHints.aliasFor(name);
      var found=state.customers.find(function(c){return c.active!==false&&alias&&c.id===alias;})||state.customers.find(function(c){return c.active!==false&&(!tnArea||c.area_id===tnArea.id)&&plain(c.name)===key;});
      var row=window.QLKHThaiNguyen.emptyRow();row.stt=String(i+1);
      if(found){row.customer_id=found.id;row.customer=found.name;row.area_id=found.area_id||'__unassigned__';}
      else{row.customer=name;row.area_id=tnArea?tnArea.id:'';}
      return row;
    });
  }
  function draftForDay(date){return state.orderTextDrafts.find(function(x){return x.order_group===state.orderGroup&&String(x.order_date).slice(0,10)===date;});}
  function convertSongCongDraft(showMessage){
    try{
      var editor=document.getElementById('songCongTableEditor');
      var textArea=document.getElementById('orderVisionText');
      var dateInput=document.getElementById('orderVisionDate');
      var lunarInput=document.getElementById('orderVisionLunar');
      var status=document.getElementById('songCongConvertStatus');
      if(status)status.textContent='Đang chuyển text thành bảng...';
      if(!editor||!textArea||!dateInput||!lunarInput)throw new Error('Giao diện bảng chưa sẵn sàng.');
      var text=stripEmptyCustomerLines(textArea.value).trim();
      if(textArea.value.trim()!==text)textArea.value=text;
      if(!text){if(status)status.textContent='Chưa có nội dung text để chuyển.';toast('Chưa có nội dung text để chuyển sang bảng.','error');return [];}
      var parsedDate=window.QLKHSongCong.dateInfo(text,dateInput.value);
      if(parsedDate){dateInput.value=parsedDate.solar;lunarInput.value=parsedDate.lunar;}
      else if(!lunarInput.value.trim()){toast('Chưa nhận ra ngày âm trong text. Bạn hãy nhập ngày âm.','error');return [];}
      var days=window.QLKHSongCong.parseDays(text,dateInput.value);var rows=days.length?days.reduce(function(all,day){return all.concat(day.rows);},[]):window.QLKHSongCong.parse(text);editor.dataset.convertedText=text;
      if(!rows.length){if(status)status.textContent='Không nhận ra dòng khách hàng hợp lệ.';toast('Chưa nhận ra dòng khách hàng. Mỗi dòng cần có dạng “Tên khách: số lượng”.','error');return [];}
      var matched=window.QLKHSongCong.matchCustomers(rows,state.customers);rows=matched.rows;
      window.QLKHSongCong.renderEditor(editor,rows,dateInput.value,lunarInput.value);
      var table=editor.querySelector('.song-cong-table-wrap');if(table)table.scrollIntoView({behavior:'smooth',block:'nearest'});
      if(matched.missing.length){var missingText='Không tìm được khách hàng: '+matched.missing.join(', ')+'. Hãy chọn khách hàng trong danh sách.';if(status)status.textContent=missingText;toast(missingText,'error');}
      else{if(status)status.textContent='Đã tạo '+rows.length+' dòng bảng · Đã đối chiếu khách hàng · Phiên bản '+APP_BUILD;if(showMessage!==false)toast('Đã chuyển text thành '+rows.length+' dòng và đối chiếu khách hàng.','success');}
      return rows;
    }catch(error){console.error('convertSongCongDraft:',error);var status=document.getElementById('songCongConvertStatus');if(status)status.textContent='Lỗi chuyển bảng: '+(error&&error.message||'Lỗi không xác định');toast('Chưa chuyển được sang bảng: '+(error&&error.message||'Lỗi không xác định'),'error');return [];}
  }
  function convertBanhCuonText(showMessage){
    try{
      var editor=document.getElementById('banhCuonTableEditor');
      var textArea=document.getElementById('orderVisionText');
      var dateInput=document.getElementById('orderVisionDate');
      var lunarInput=document.getElementById('orderVisionLunar');
      var status=document.getElementById('banhCuonStatus');
      if(status)status.textContent='Đang chuyển text thành bảng...';
      if(!editor||!textArea||!dateInput||!lunarInput)throw new Error('Giao diện bảng chưa sẵn sàng.');
      var text=String(textArea.value||'').trim();
      if(!text){if(status)status.textContent='Chưa có nội dung text để chuyển.';toast('Chưa có nội dung text để chuyển sang bảng.','error');return [];}
      var dateInfo=window.QLKHSongCong.dateInfo(text,dateInput.value||new Date().toISOString().slice(0,10));
      if(dateInfo){dateInput.value=dateInfo.solar;lunarInput.value=dateInfo.lunar;}
      if(!lunarInput.value.trim()){if(status)status.textContent='Chưa nhận ra ngày âm ở dòng đầu tiên.';toast('Chưa nhận ra ngày âm trong text. Hãy sửa dòng ngày âm rồi bấm Chuyển text sang bảng.','error');return [];}
      var rows=window.QLKHBanhCuon.parseText(text);
      if(!rows.length){if(status)status.textContent='Không nhận ra dòng khách hàng hợp lệ.';toast('Chưa nhận ra dòng khách hàng. Mỗi dòng cần có dạng “Tên khách: số lượng”.','error');return [];}
      var matched=window.QLKHBanhCuon.matchCustomers(rows,state.customers);rows=matched.rows;
      window.QLKHBanhCuon.renderEditor(editor,rows,dateInput.value,lunarInput.value);
      var table=editor.querySelector('.song-cong-table-wrap');if(table)table.scrollIntoView({behavior:'smooth',block:'nearest'});
      if(matched.missing.length){var missing='Đã tạo '+rows.length+' dòng. Chưa khớp khách: '+matched.missing.join(', ')+'. Hãy chọn lại trong bảng.';if(status)status.textContent=missing;if(showMessage!==false)toast(missing,'error');}
      else{if(status)status.textContent='Đã tạo '+rows.length+' dòng · Ngày âm '+lunarInput.value+' · Ngày dương '+dateText(dateInput.value)+' · Phiên bản '+APP_BUILD;if(showMessage!==false)toast('Đã chuyển text thành '+rows.length+' dòng.','success');}
      return rows;
    }catch(error){console.error('convertBanhCuonText:',error);var status=document.getElementById('banhCuonStatus');if(status)status.textContent='Lỗi chuyển bảng: '+(error&&error.message||'Lỗi không xác định');toast('Chưa chuyển được sang bảng: '+(error&&error.message||'Lỗi không xác định'),'error');return [];}
  }
  function defaultBanhCuonRows(){
    var defaultNames=['THỦY','HÀ','VÂN','AN','HÙNG','LÝ','LÝ B','BÔNG','THƯ'];
    var songCongArea=state.areas.find(function(area){return plain(String(area.name||'')+' '+String(area.code||'')).replace(/\s+/g,'').indexOf('songcong')>=0;});
    return defaultNames.map(function(name){var customer=state.customers.find(function(item){return (!songCongArea||item.area_id===songCongArea.id)&&plain(item.name)===plain(name);});return {area_id:customer&&customer.area_id||songCongArea&&songCongArea.id||'',customer_id:customer&&customer.id||'',customer:customer&&customer.name||name,banh_cuon_nhan:'0'};});
  }
  function openOrderText(mode,item){
    if(window.QLKHHints)window.QLKHHints.setDrafts(state.orderTextDrafts);
    var today=new Date().toISOString().slice(0,10);
    var current=item||draftForDay(today);
    var date=current?String(current.order_date).slice(0,10):today;
    var source=item?(item.source||'manual'):(mode==='scan'?'scan':'manual');
    var shouldScan=mode==='scan'&&!item;
    var isSongCong=state.orderGroup==='bun_song_cong';
    var isThaiNguyen=state.orderGroup==='bun_thai_nguyen';
    var isBanhCuon=state.orderGroup==='banh_cuon';
    var directBanhCuon=isBanhCuon&&!shouldScan&&!item;
    var hasEditableTable=isSongCong||isThaiNguyen||isBanhCuon;
    var hasLunarDate=isSongCong||isThaiNguyen||isBanhCuon;
    var imageField;
    if(shouldScan&&state.orderGroup==='bun_thai_nguyen'){
      imageField='<div class="field"><label>Mặt trước đơn *</label><div class="image-drop-zone" data-image-drop="orderVisionFileFront" tabindex="0"><div class="image-source-actions"><button class="btn image-source-button" type="button" data-pick-input="orderVisionFileFront">'+icon('ti-photo')+' Chọn ảnh</button><button class="btn image-source-button" type="button" data-pick-input="orderVisionCameraFront">'+icon('ti-camera')+' Chụp ảnh</button><input id="orderVisionFileFront" data-image-peer="orderVisionCameraFront" type="file" accept="image/*" hidden><input id="orderVisionCameraFront" data-image-peer="orderVisionFileFront" type="file" accept="image/*" capture="environment" hidden><span class="muted" id="orderVisionChoiceFront">Chưa chọn ảnh</span></div><div class="image-drop-hint">'+icon('ti-clipboard')+' Dán Ctrl+V hoặc thả ảnh mặt trước vào đây</div></div></div>'+
        '<div class="field"><label>Mặt sau đơn *</label><div class="image-drop-zone" data-image-drop="orderVisionFileBack" tabindex="0"><div class="image-source-actions"><button class="btn image-source-button" type="button" data-pick-input="orderVisionFileBack">'+icon('ti-photo')+' Chọn ảnh</button><button class="btn image-source-button" type="button" data-pick-input="orderVisionCameraBack">'+icon('ti-camera')+' Chụp ảnh</button><input id="orderVisionFileBack" data-image-peer="orderVisionCameraBack" type="file" accept="image/*" hidden><input id="orderVisionCameraBack" data-image-peer="orderVisionFileBack" type="file" accept="image/*" capture="environment" hidden><span class="muted" id="orderVisionChoiceBack">Chưa chọn ảnh</span></div><div class="image-drop-hint">'+icon('ti-clipboard')+' Dán Ctrl+V hoặc thả ảnh mặt sau vào đây</div></div></div>'+
        '<div class="field order-image-read-side"><button class="btn btn-primary" type="button" id="readOrderImageNow">'+icon('ti-scan')+' Đọc 2 ảnh và tạo bảng</button><div class="muted" id="orderImageStatus">Hai ảnh được tự động thu nhỏ trước khi gửi.</div></div>';
    }else if(shouldScan){
      imageField='<div class="field span2"><label>Ảnh đơn hàng *</label><div class="image-drop-zone" data-image-drop="orderVisionFile" tabindex="0"><div class="order-image-action"><div class="image-source-actions"><button class="btn image-source-button" type="button" data-pick-input="orderVisionFile">'+icon('ti-photo')+' Chọn ảnh</button><button class="btn image-source-button" type="button" data-pick-input="orderVisionCamera">'+icon('ti-camera')+' Chụp ảnh</button><input id="orderVisionFile" data-image-peer="orderVisionCamera" type="file" accept="image/*" hidden><input id="orderVisionCamera" data-image-peer="orderVisionFile" type="file" accept="image/*" capture="environment" hidden><span class="muted" id="orderVisionChoice">Chưa chọn ảnh</span></div><button class="btn btn-primary order-image-read-button" type="button" id="readOrderImageNow">'+icon('ti-scan')+' Đọc ảnh AI</button></div><div class="image-drop-hint">'+icon('ti-clipboard')+' Dán ảnh bằng Ctrl+V hoặc kéo thả ảnh vào đây</div></div><div class="muted" id="orderImageStatus">Chọn ảnh có sẵn, chụp ảnh mới, dán hoặc thả ảnh rồi bấm Đọc ảnh AI.</div></div>';
    }else{
      imageField='<div class="field"><label>Cách nhập</label><input value="'+(source==='scan'?'Quét ảnh – đang sửa text':directBanhCuon?'Nhập trực tiếp vào bảng':'Tự nhập text')+'" disabled></div>';
    }
    var savedText=current&&current.content||'';var prefilled=false;if(isSongCong&&!item&&!shouldScan&&!savedText){savedText=songCongPrefillText(date);prefilled=!!savedText;}var info=(isSongCong||isBanhCuon)?window.QLKHSongCong.dateInfo(savedText,date):null;
    var lunar=hasLunarDate?(current&&current.lunar_date||info&&info.lunar||''):'';
    if((isSongCong||isBanhCuon)&&info&&!current)date=info.solar;
    var dateFields=hasEditableTable?'<input id="orderVisionDate" type="hidden" value="'+esc(date)+'"><input id="orderVisionLunar" type="hidden" value="'+esc(lunar)+'">':'<div class="field"><label>'+(hasLunarDate?'Ngày dương lịch *':'Ngày đơn *')+'</label><input id="orderVisionDate" type="date" value="'+esc(date)+'" '+(item?'disabled':'')+' required></div>'+(hasLunarDate?'<div class="field"><label>Ngày âm lịch trên ảnh *</label><input id="orderVisionLunar" value="'+esc(lunar)+'" placeholder="Ví dụ: 29/6/2026"></div>':'');
    var sourceFields=hasEditableTable?'<div class="song-cong-source-row">'+dateFields+imageField+'</div>':dateFields+imageField;
    var songCongPanel=isSongCong?'<div class="field span2"><div class="song-cong-convert"><div><b>Bảng đơn hàng Sông Công</b><div class="muted" id="songCongConvertStatus">Chưa chuyển text thành bảng · Phiên bản '+APP_BUILD+'</div></div><div class="actions"><button class="btn" type="button" id="addSongCongRow">'+icon('ti-plus')+' Thêm khách</button><button class="btn btn-primary" type="button" id="convertSongCong">'+icon('ti-table')+' Chuyển sang bảng</button></div></div><div id="songCongTableEditor"></div></div>':'';
    var thaiNguyenPanel=isThaiNguyen?'<div class="field span2"><label>Ngày âm lịch (ngày/tháng) *</label><input id="tnLunarInput" inputmode="numeric" autocomplete="off" placeholder="Ví dụ: 11/11" value="'+esc(lunar)+'"><div class="muted" id="tnSolarNote"></div></div><div class="field span2"><div class="song-cong-convert"><div><b>Bảng đơn hàng Thái Nguyên</b><div class="muted" id="thaiNguyenStatus">Tải đủ hai ảnh, tạo bảng, kiểm tra và sửa trước khi lưu.</div></div><button class="btn" type="button" id="addThaiNguyenRow">'+icon('ti-plus')+' Thêm khách</button></div><div class="setup-note thai-nguyen-help">B. rối = Bún tươi · B. lá = Bún lá · P.T = Bánh phở tươi · P. lá = Bánh phở cuốn · B.T = Bánh cuốn thịt · B = Bánh cuốn nhân. Phần ghi “Chay” chính là sản phẩm Bánh cuốn; ví dụ 5+1 Chay thành Bánh cuốn nhân = 5 và Bánh cuốn = 1.</div><div id="thaiNguyenTableEditor"></div></div>':'';
    var banhCuonPanel=isBanhCuon?'<div class="field span2"><div class="song-cong-convert"><div><b>Bảng đơn hàng Bánh cuốn</b><div class="muted" id="banhCuonStatus">'+(directBanhCuon?'Điền ngày âm ở dòng đầu, chọn khách hàng và nhập số lượng rồi lưu.':'AI tự tạo bảng. Sau khi sửa text, bấm Chuyển text sang bảng.')+'</div></div><div class="actions"><button class="btn" type="button" id="addBanhCuonRow">'+icon('ti-plus')+' Thêm khách</button>'+(directBanhCuon?'':'<button class="btn btn-primary" type="button" id="convertBanhCuon">'+icon('ti-table')+' Chuyển text sang bảng</button>')+'</div></div><div id="banhCuonTableEditor"></div></div>':'';
    var note=isSongCong?'Ngày trên ảnh là ngày âm lịch. Ký hiệu không phân biệt chữ hoa/chữ thường: P = Bánh phở tươi; C = Bún lá; ST = Bún tươi sợi to; Q = Quẩy đôi (hàng hóa, 1Q = 50 cái, không cộng vào Tổng bún/phở). Số âm không hậu tố như -5 = Ế 5 bún; số âm có BC như -3BC = Ế 3 Bánh cuốn nhân. Hai loại ế được lưu ở hai cột riêng.':isThaiNguyen?'AI tạo bảng từ hai ảnh; bản text này được giữ để đối chiếu khi cần.':isBanhCuon?'Mỗi dòng ảnh gồm tên khách và số lượng Bánh cuốn nhân.':'Quy ước Sông Công: P = Bánh phở tươi; C = Bún lá; ST = Bún tươi sợi to; -5 = Ế 5 bún; -3BC = Ế 3 Bánh cuốn nhân.';
    var textField=directBanhCuon?'<textarea id="orderVisionText" hidden></textarea>':'<div class="field span2 order-vision-text-field"><label>Bản text để đối chiếu *</label><textarea id="orderVisionText" spellcheck="false" autocorrect="off" autocapitalize="off" inputmode="text" rows="'+(hasEditableTable?(prefilled?'14':'8'):'14')+'" placeholder="Nội dung AI đọc từ ảnh">'+esc(savedText)+'</textarea><div class="muted">'+note+'</div></div>';
    var body='<form id="orderVisionForm"><div class="setup-note">'+(directBanhCuon?'Nhập trực tiếp vào bảng và lưu; không cần nhập bản text.':hasEditableTable?'AI đọc ảnh để bạn duyệt trong bảng; chưa tạo đơn chính thức.':'Mỗi ngày chỉ lưu một bản text cho nhóm này. Bạn có thể sửa nội dung trước khi lưu.')+'</div><div class="form-grid">'+sourceFields+'<input id="orderVisionSource" type="hidden" value="'+source+'">'+textField+banhCuonPanel+songCongPanel+thaiNguyenPanel+'</div></form>';
    openModal((item?'Sửa bản text':(shouldScan?'Quét ảnh':directBanhCuon?'Nhập bảng':'Tự nhập text'))+' · '+ORDER_GROUPS[state.orderGroup],body,saveOrderTextDraft,true);
    var orderModal=document.querySelector('#modalRoot .modal');
    if(window.visualViewport&&orderModal){
      var orderViewport=window.visualViewport;
      var fitOrderViewport=function(){orderModal.style.height=orderViewport.height+'px';orderModal.style.maxHeight=orderViewport.height+'px';orderModal.parentElement.style.top=orderViewport.offsetTop+'px';orderModal.parentElement.style.bottom='auto';orderModal.parentElement.style.height=orderViewport.height+'px';};
      orderViewport.addEventListener('resize',fitOrderViewport);orderViewport.addEventListener('scroll',fitOrderViewport);
      orderModal._cleanupViewport=function(){orderViewport.removeEventListener('resize',fitOrderViewport);orderViewport.removeEventListener('scroll',fitOrderViewport);};
      fitOrderViewport();
    }
    var readImageButton=document.getElementById('readOrderImageNow');if(readImageButton)readImageButton.onclick=async function(){
      var b=this,status=document.getElementById('orderImageStatus'),oldHtml=b.innerHTML,oldText=document.getElementById('orderVisionText').value;
      b.disabled=true;b.innerHTML=icon('ti-loader-2')+' Đang đọc ảnh...';if(status){status.textContent='Đang tối ưu và gửi ảnh sang AI...';status.dataset.err='';}
      try{
        await scanOrderImage();
        var newText=document.getElementById('orderVisionText').value;
        if(status&&!(status.dataset.err==='1'&&!(newText&&newText!==oldText)))status.textContent=newText&&newText!==oldText?'Đã đọc xong. Hãy kiểm tra bản text bên dưới.':'AI chưa trả về nội dung mới. Xem thông báo lỗi ở góc màn hình.';
      }catch(error){if(status)status.textContent='Lỗi: '+(error&&error.message||'Không đọc được ảnh');toast(error&&error.message||'Không đọc được ảnh.','error');}
      finally{if(document.body.contains(b)){b.disabled=false;b.innerHTML=oldHtml;}}
    };
    document.querySelectorAll('#orderVisionForm input[type="file"][data-image-peer]').forEach(function(input){input.onchange=function(){if(!input.files[0])return;var peer=document.getElementById(input.dataset.imagePeer);if(peer)peer.value='';var suffix=/Front$/.test(input.id)?'Front':/Back$/.test(input.id)?'Back':'';var label=document.getElementById('orderVisionChoice'+suffix);if(label)label.textContent=input.files[0].name||'Đã chụp ảnh';};});
    document.querySelectorAll('#orderVisionForm [data-pick-input]').forEach(function(button){button.onclick=function(){var input=document.getElementById(button.dataset.pickInput);if(input)input.click();};});
    var imageDropZones=Array.from(document.querySelectorAll('#orderVisionForm [data-image-drop]')),lastImageDropZone=null;
    function putImageInZone(zone,file){if(!zone||!file)return false;if(!String(file.type||'').toLowerCase().startsWith('image/')){toast('Tệp được dán hoặc thả không phải là ảnh.','error');return false;}var input=document.getElementById(zone.dataset.imageDrop);if(!input)return false;try{var transfer=new DataTransfer();transfer.items.add(file);input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}));zone.classList.add('has-image');lastImageDropZone=zone;return true;}catch(error){toast('Trình duyệt chưa cho phép nhận ảnh dán/thả. Hãy dùng nút Chọn ảnh.','error');return false;}}
    function autoReadPastedImages(){var ready;if(state.orderGroup==='bun_thai_nguyen')ready=!!((document.getElementById('orderVisionFileFront').files[0]||document.getElementById('orderVisionCameraFront').files[0])&&(document.getElementById('orderVisionFileBack').files[0]||document.getElementById('orderVisionCameraBack').files[0]));else ready=!!(document.getElementById('orderVisionFile').files[0]||document.getElementById('orderVisionCamera').files[0]);var button=document.getElementById('readOrderImageNow');if(ready&&button&&!button.disabled){var status=document.getElementById('orderImageStatus');if(status)status.textContent='Đã nhận ảnh dán. Đang tự động gửi AI đọc...';setTimeout(function(){if(document.body.contains(button)&&!button.disabled)button.click();},50);}else if(state.orderGroup==='bun_thai_nguyen'){var status=document.getElementById('orderImageStatus');if(status)status.textContent='Đã nhận một ảnh. Hãy dán thêm mặt còn lại để AI tự đọc.';}}
    imageDropZones.forEach(function(zone){zone.onfocus=function(){lastImageDropZone=zone;};zone.onclick=function(){lastImageDropZone=zone;};zone.ondragenter=zone.ondragover=function(event){event.preventDefault();zone.classList.add('dragging');};zone.ondragleave=function(){zone.classList.remove('dragging');};zone.ondrop=function(event){event.preventDefault();zone.classList.remove('dragging');var file=Array.from(event.dataTransfer&&event.dataTransfer.files||[]).find(function(item){return String(item.type||'').startsWith('image/');});if(file)putImageInZone(zone,file);else toast('Không tìm thấy ảnh trong nội dung vừa thả.','error');};});
    var visionForm=document.getElementById('orderVisionForm');if(visionForm)visionForm.onpaste=function(event){var file=Array.from(event.clipboardData&&event.clipboardData.items||[]).map(function(item){return item.kind==='file'?item.getAsFile():null;}).find(function(item){return item&&String(item.type||'').startsWith('image/');});if(!file)return;event.preventDefault();var zone=event.target.closest&&event.target.closest('[data-image-drop]')||lastImageDropZone||imageDropZones.find(function(item){var input=document.getElementById(item.dataset.imageDrop);return input&&!input.files[0];})||imageDropZones[0];if(putImageInZone(zone,file)){toast('Đã dán ảnh. AI sẽ tự động đọc.','success');autoReadPastedImages();}};
    document.getElementById('saveModal').innerHTML=icon('ti-device-floppy')+(directBanhCuon?' Lưu bảng':hasEditableTable?' Lưu bản text và bảng':' Lưu bản text nháp');
    if(hasEditableTable){
      document.querySelector('#modalRoot .modal').classList.add('fullscreen');document.querySelector('#modalRoot .modal-backdrop').classList.add('fullscreen');
      var modalHead=document.querySelector('#modalRoot .modal-head');
      var backButton=document.createElement('button');
      backButton.type='button';backButton.className='btn';backButton.innerHTML=icon('ti-arrow-left')+' Trở về';backButton.onclick=closeModal;
      modalHead.insertBefore(backButton,modalHead.firstChild);
      var initialRows=current&&Array.isArray(current.table_rows)?current.table_rows:[];
      if(isSongCong){
        var editor=document.getElementById('songCongTableEditor');
        initialRows=window.QLKHSongCong.matchCustomers(initialRows,state.customers).rows;
        window.QLKHSongCong.renderEditor(editor,initialRows,date,lunar);
        document.getElementById('convertSongCong').onclick=function(){convertSongCongDraft(true);};
        var scText=document.getElementById('orderVisionText');if(scText){bindSongCongEnterJump(scText);if(prefilled){setTimeout(function(){try{scText.focus();scText.setSelectionRange(6,6);}catch(ignore){}},200);}}
        document.getElementById('addSongCongRow').onclick=function(){var rows=window.QLKHSongCong.collect(editor);rows.push(window.QLKHSongCong.emptyRow());window.QLKHSongCong.renderEditor(editor,rows,document.getElementById('orderVisionDate').value,document.getElementById('orderVisionLunar').value);};
      }else{
        if(isThaiNguyen){var thaiEditor=document.getElementById('thaiNguyenTableEditor');var tnTemplate=!item&&!shouldScan&&!initialRows.length;if(tnTemplate)initialRows=thaiNguyenTemplateRows();else initialRows=window.QLKHThaiNguyen.matchCustomers(initialRows,state.customers).rows;window.QLKHThaiNguyen.renderEditor(thaiEditor,initialRows,date,lunar);if(tnTemplate){var tnStatus=document.getElementById('thaiNguyenStatus');if(tnStatus)tnStatus.textContent='Bảng mẫu '+initialRows.length+' khách theo phiếu Thái Nguyên. Nhập ngày âm và số lượng rồi lưu; dòng bỏ trống sẽ không được lưu.';}var tnLunarEl=document.getElementById('tnLunarInput');if(tnLunarEl){var tnNote=function(){var v=tnLunarEl.value.trim(),n=document.getElementById('tnSolarNote');if(!n)return;var inf=v&&window.QLKHSongCong.dateInfo('Ngày: '+v,document.getElementById('orderVisionDate').value);n.textContent=inf?'Ngày dương: '+dateText(inf.solar):(v?'Ngày âm chưa hợp lệ.':'');};tnLunarEl.oninput=tnNote;tnNote();}document.getElementById('addThaiNguyenRow').onclick=function(){var rows=window.QLKHThaiNguyen.collect(thaiEditor);rows.push(window.QLKHThaiNguyen.emptyRow());window.QLKHThaiNguyen.renderEditor(thaiEditor,rows,document.getElementById('orderVisionDate').value,document.getElementById('orderVisionLunar').value);};}
        else{var banhCuonEditor=document.getElementById('banhCuonTableEditor');if(!initialRows.length&&savedText)initialRows=window.QLKHBanhCuon.parseText(savedText);if(directBanhCuon&&!initialRows.length){initialRows=rememberedTableRows('banh_cuon',date,'0');if(!initialRows.length)initialRows=defaultBanhCuonRows();}initialRows=window.QLKHBanhCuon.matchCustomers(initialRows,state.customers).rows;window.QLKHBanhCuon.renderEditor(banhCuonEditor,initialRows,date,lunar);document.getElementById('addBanhCuonRow').onclick=function(){var rows=window.QLKHBanhCuon.collect(banhCuonEditor);rows.push(window.QLKHBanhCuon.emptyRow());window.QLKHBanhCuon.renderEditor(banhCuonEditor,rows,document.getElementById('orderVisionDate').value,document.getElementById('orderVisionLunar').value);};var convertBanhCuonButton=document.getElementById('convertBanhCuon');if(convertBanhCuonButton)convertBanhCuonButton.onclick=function(){convertBanhCuonText(true);};}
      }
    }
    if(!item&&!hasEditableTable)document.getElementById('orderVisionDate').onchange=function(){var found=draftForDay(this.value);if(found)document.getElementById('orderVisionText').value=found.content||'';};
  }
  async function saveOrderTextDraft(){
    var tnLunarSave=document.getElementById('tnLunarInput');
    if(state.orderGroup==='bun_thai_nguyen'&&tnLunarSave&&tnLunarSave.value.trim()){var tnInfoSave=window.QLKHSongCong.dateInfo('Ngày: '+tnLunarSave.value.trim(),document.getElementById('orderVisionDate').value);if(!tnInfoSave){toast('Ngày âm không hợp lệ. Hãy nhập dạng ngày/tháng, ví dụ 11/11.','error');return;}document.getElementById('orderVisionDate').value=tnInfoSave.solar;document.getElementById('orderVisionLunar').value=tnInfoSave.lunar;}
    var date=document.getElementById('orderVisionDate').value;
    var text=String(document.getElementById('orderVisionText').value||'').trim();
    var source=document.getElementById('orderVisionSource').value||'manual';
    if(state.orderGroup==='bun_song_cong'){text=stripEmptyCustomerLines(text).trim();document.getElementById('orderVisionText').value=text;}
    if(state.orderGroup==='banh_cuon'&&!text){var manualRows=window.QLKHBanhCuon.collect(document.getElementById('banhCuonTableEditor'));if(manualRows.length){text=manualRows.map(function(item){return item.customer+' | '+item.banh_cuon_nhan;}).join('\n');document.getElementById('orderVisionText').value=text;}}
    if(state.orderGroup==='bun_thai_nguyen'&&!text){var tnGen=window.QLKHThaiNguyen.collect(document.getElementById('thaiNguyenTableEditor')).filter(function(r){return ['bun_tuoi','bun_la','pho_tuoi','pho_cuon','banh_cuon_thit','banh_cuon_nhan','banh_cuon_chay'].some(function(k){return String(r[k]||'').trim();});});if(tnGen.length){text='Ngày âm: '+document.getElementById('orderVisionLunar').value+'\n'+tnGen.map(function(r){return [r.stt,r.customer,r.bun_tuoi,r.bun_la,r.pho_tuoi,r.pho_cuon,r.banh_cuon_thit,r.banh_cuon_nhan,r.banh_cuon_chay].map(function(v){return String(v||'');}).join(' | ');}).join('\n');document.getElementById('orderVisionText').value=text;}}
    if(!date||!text){toast('Vui lòng nhập ngày và nội dung bản text.','error');return;}
    var row={order_group:state.orderGroup,order_date:date,content:text,source:source,created_by:state.session.user.id,updated_at:new Date().toISOString()};
    if(state.orderGroup==='bun_song_cong'||state.orderGroup==='bun_thai_nguyen'||state.orderGroup==='banh_cuon'){
      if(state.orderGroup==='banh_cuon'){var bcLunar=String(document.getElementById('orderVisionLunar').value||'').trim();var bcRows=window.QLKHBanhCuon.collect(document.getElementById('banhCuonTableEditor'));if(!bcLunar||!bcRows.length){bcRows=convertBanhCuonText(false);bcLunar=String(document.getElementById('orderVisionLunar').value||'').trim();date=document.getElementById('orderVisionDate').value;row.order_date=date;}if(!bcLunar){toast('Chưa nhận ra ngày âm trong text. Hãy sửa dòng ngày rồi chuyển sang bảng.','error');return;}row.lunar_date=bcLunar;row.table_rows=bcRows;}
      else{
      var lunar=String(document.getElementById('orderVisionLunar').value||'').trim();
      if(!lunar){toast('Vui lòng nhập hoặc chuyển ngày âm lịch trên ảnh.','error');return;}
      row.lunar_date=lunar;
      if(state.orderGroup==='bun_song_cong'){
        var scEditor=document.getElementById('songCongTableEditor');if(scEditor.dataset.convertedText!==text){var scDays;try{scDays=window.QLKHSongCong.parseDays(text,date);}catch(error){toast(error.message,'error');return;}if(scDays.length>1||scEditor.dataset.convertedText) {if(!convertSongCongDraft(false).length)return;}}row.table_rows=window.QLKHSongCong.collect(scEditor);
        if(!row.table_rows.length)row.table_rows=convertSongCongDraft(false);
      }else{row.table_rows=window.QLKHThaiNguyen.collect(document.getElementById('thaiNguyenTableEditor'));if(source!=='scan')row.table_rows=row.table_rows.filter(function(r){return ['bun_tuoi','bun_la','pho_tuoi','pho_cuon','banh_cuon_thit','banh_cuon_nhan','banh_cuon_chay'].some(function(k){return String(r[k]||'').trim();});});}
      }
      if(!row.table_rows.length){toast('Bảng chưa có dòng hợp lệ nên chưa thể lưu.','error');return;}
      var unmatched=row.table_rows.filter(function(item){return !item.customer_id;}).map(function(item){return item.customer||'Dòng chưa chọn tên';});
      if(unmatched.length){toast('Không tìm được khách hàng: '+unmatched.join(', ')+'. Hãy chọn khách hàng trong danh sách trước khi lưu.','error');return;}
    }
    var payload=row;
    if(state.orderGroup==='bun_song_cong'){
      var daySections;
      try{daySections=window.QLKHSongCong.parseDays(text,date);}catch(error){toast(error.message,'error');return;}
      var byDay={};row.table_rows.forEach(function(item){var key=item.order_date||row.order_date;if(!byDay[key])byDay[key]=Object.assign({},row,{order_date:key,lunar_date:item.lunar_date||row.lunar_date,content:daySections.filter(function(section){return section.solar===key;}).map(function(section){return section.content;}).join('\n')||text,table_rows:[]});byDay[key].table_rows.push(item);});
      payload=Object.keys(byDay).map(function(key){return byDay[key];});
    }
    var saved=await db.from('qlkh_order_text_drafts').upsert(payload,{onConflict:'order_group,order_date'});
    if(saved.error){
      var migrationHint=/lunar_date|table_rows|schema cache|column/i.test(saved.error.message||'')?' Hãy chạy tệp 20260819_song_cong_daily_table.sql trong SQL Editor của Supabase.':' Hãy kiểm tra quyền ghi và migration mới nhất.';
      toast('Chưa lưu được bản text: '+saved.error.message+'.'+migrationHint,'error');return;
    }
    closeModal();
    await loadAll();
    renderPage();
    toast((Array.isArray(payload)&&payload.length>1?'Đã lưu '+payload.length+' ngày. ':'')+'Đã lưu bản text'+((state.orderGroup==='bun_song_cong'||state.orderGroup==='bun_thai_nguyen'||state.orderGroup==='banh_cuon')?' và bảng nháp':'')+' ngày '+dateText(date)+'. Chưa tạo đơn hàng chính thức.','success');
  }
  function optimizeOrderImage(file){
    return new Promise(function(resolve,reject){
      var reader=new FileReader();
      reader.onerror=function(){reject(new Error('Không đọc được tệp ảnh.'));};
      reader.onload=function(){
        var img=new Image();
        img.onerror=function(){reject(new Error('Tệp đã chọn không phải ảnh hợp lệ.'));};
        img.onload=function(){
          var maxSide=2000;
          var scale=Math.min(1,maxSide/Math.max(img.width,img.height));
          var canvas=document.createElement('canvas');
          canvas.width=Math.max(1,Math.round(img.width*scale));
          canvas.height=Math.max(1,Math.round(img.height*scale));
          canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
          var data=canvas.toDataURL('image/jpeg',0.84);
          if(data.length>5*1024*1024){
            scale=Math.min(scale,1600/Math.max(img.width,img.height));
            canvas.width=Math.max(1,Math.round(img.width*scale));
            canvas.height=Math.max(1,Math.round(img.height*scale));
            canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
            data=canvas.toDataURL('image/jpeg',0.72);
          }
          resolve(data);
        };
        img.src=reader.result;
      };
      reader.readAsDataURL(file);
    });
  }
  function friendlyVisionError(message){
    var text=String(message||'AI chưa đọc được ảnh.');
    if(/AiError|internal error|capacity|overload|temporar/i.test(text))return 'Dịch vụ AI của Cloudflare đang lỗi tạm thời (app đã tự thử lại 1 lần). Hãy đợi 1–2 phút rồi bấm Đọc ảnh AI lại, hoặc chụp lại ảnh rõ chữ. Chi tiết: '+text.replace(/AiError:\s*/g,'').slice(0,120);
    return text;
  }
  async function callOrderVision(body){
    var last='',status=document.getElementById('orderImageStatus');
    for(var attempt=1;attempt<=2;attempt++){
      var result=await Promise.race([db.functions.invoke('qlkh-order-vision',{body:body}),new Promise(function(resolve,reject){setTimeout(function(){reject(new Error('AI phản hồi quá lâu. Hãy kiểm tra Edge Function và thử lại.'));},60000);})]);
      var message='';
      if(result.error){message=result.error.message||'AI chưa đọc được ảnh.';try{var details=await result.error.context.json();message=details.error||message;}catch(ignore){}}
      else if(!result.data||!result.data.ok)message=result.data&&result.data.error||'AI chưa đọc được ảnh.';
      if(!message)return {data:result.data};
      last=message;
      if(attempt<2&&/AiError|internal error|capacity|overload|temporar/i.test(message)){if(status)status.textContent='AI đang bận, tự thử lại sau vài giây...';await new Promise(function(resolve){setTimeout(resolve,2500);});continue;}
      break;
    }
    return {error:friendlyVisionError(last)};
  }
  async function scanOrderImage(){
    var specs;
    if(state.orderGroup==='bun_thai_nguyen'){
      specs=[
        {label:'Mặt trước đơn',inputs:[document.getElementById('orderVisionFileFront'),document.getElementById('orderVisionCameraFront')]},
        {label:'Mặt sau đơn',inputs:[document.getElementById('orderVisionFileBack'),document.getElementById('orderVisionCameraBack')]}
      ];
    }else{
      specs=[{label:'Ảnh đơn hàng',inputs:[document.getElementById('orderVisionFile'),document.getElementById('orderVisionCamera')]}];
    }
    var selected=specs.map(function(x){return {label:x.label,input:(x.inputs||[]).find(function(input){return input&&input.files&&input.files[0];})};});
    if(selected.some(function(x){return !x.input;})){toast(state.orderGroup==='bun_thai_nguyen'?'Vui lòng chọn hoặc chụp đủ ảnh mặt trước và mặt sau đơn hàng.':'Vui lòng chọn hoặc chụp ảnh đơn hàng.','error');return;}
    if(selected.some(function(x){return x.input.files[0].size>12*1024*1024;})){
      toast('Mỗi ảnh gốc phải nhỏ hơn 12 MB.','error');return;
    }
    try{
      var images=await Promise.all(selected.map(async function(x){
        return {label:x.label,dataUrl:await optimizeOrderImage(x.input.files[0])};
      }));
      var customerHints=state.orderGroup==='bun_thai_nguyen'?state.customers.filter(function(item){return item.active!==false&&item.name;}).map(function(item){return String(item.name).trim();}):[];
      var called=await callOrderVision({images:images,orderGroup:state.orderGroup,customerHints:customerHints});
      if(called.error){var visionStatus=document.getElementById('orderImageStatus');if(visionStatus){visionStatus.textContent=called.error;visionStatus.dataset.err='1';}toast(called.error,'error');return;}
      var result={data:called.data};
      if(!result.data||!result.data.ok){toast(result.data&&result.data.error||'AI chưa đọc được ảnh.','error');return;}
      if(state.orderGroup==='bun_thai_nguyen'&&result.data.vision_version!==REQUIRED_VISION_VERSION){toast('Edge Function đọc ảnh vẫn là bản cũ. Hãy phát hành qlkh-order-vision phiên bản '+REQUIRED_VISION_VERSION+' rồi đọc lại.','error');return;}
      document.getElementById('orderVisionText').value=result.data.raw_text||'';
      if(state.orderGroup==='bun_song_cong'){
        var dateInfo=window.QLKHSongCong.dateInfo(result.data.raw_text||'',document.getElementById('orderVisionDate').value);
        if(dateInfo){document.getElementById('orderVisionDate').value=dateInfo.solar;document.getElementById('orderVisionLunar').value=dateInfo.lunar;}
      }
      if(state.orderGroup==='bun_thai_nguyen'){
        if(result.data.lunar_date){var thaiDateInfo=window.QLKHSongCong.dateInfo('Ngày: '+result.data.lunar_date,document.getElementById('orderVisionDate').value);if(thaiDateInfo){document.getElementById('orderVisionDate').value=thaiDateInfo.solar;document.getElementById('orderVisionLunar').value=thaiDateInfo.lunar;}else document.getElementById('orderVisionLunar').value=result.data.lunar_date;}
        var tnLunarSync=document.getElementById('tnLunarInput');if(tnLunarSync)tnLunarSync.value=document.getElementById('orderVisionLunar').value;var thaiRows=Array.isArray(result.data.table_rows)?result.data.table_rows:[];
        var matched=window.QLKHThaiNguyen.matchCustomers(thaiRows,state.customers);
        var thaiSolar=document.getElementById('orderVisionDate').value,thaiLunar=document.getElementById('orderVisionLunar').value,thaiText=document.getElementById('orderVisionText');if(thaiLunar&&!/(?:ngày|date).*\d{1,2}\s*[\/.]\s*\d{1,2}/i.test(thaiText.value))thaiText.value='Ngày âm: '+thaiLunar+'\nNgày dương: '+dateText(thaiSolar)+'\n'+thaiText.value;
        window.QLKHThaiNguyen.renderEditor(document.getElementById('thaiNguyenTableEditor'),matched.rows,thaiSolar,thaiLunar);
        var thaiStatus=document.getElementById('thaiNguyenStatus');
        if(thaiStatus)thaiStatus.textContent=matched.missing.length?'Chưa khớp khách: '+matched.missing.join(', ')+'. Hãy chọn lại trong bảng.':'Đã tạo '+matched.rows.length+' dòng và đối chiếu khách hàng. Hãy kiểm tra từng ô.';
      }
      if(state.orderGroup==='banh_cuon'){
        var bcWrittenDate=result.data.written_date||'';if(!bcWrittenDate){var bcRawDate=String(result.data.raw_text||'').match(/(?:^|\n)[\s*#-]*(\d{1,2}\s*[\/.]\s*\d{1,2}(?:\s*[\/.]\s*\d{2,4})?)[\s*]*?(?:\n|$)/);if(bcRawDate)bcWrittenDate=bcRawDate[1];}if(bcWrittenDate){var bcDateInfo=window.QLKHSongCong.dateInfo('Ngày: '+bcWrittenDate,document.getElementById('orderVisionDate').value);if(bcDateInfo){document.getElementById('orderVisionDate').value=bcDateInfo.solar;document.getElementById('orderVisionLunar').value=bcDateInfo.lunar;}}
        var banhCuonRows=Array.isArray(result.data.table_rows)?result.data.table_rows:[];
        if(!banhCuonRows.length)banhCuonRows=window.QLKHBanhCuon.parseText(result.data.raw_text||'');
        var banhCuonMatched=window.QLKHBanhCuon.matchCustomers(banhCuonRows,state.customers);
        window.QLKHBanhCuon.renderEditor(document.getElementById('banhCuonTableEditor'),banhCuonMatched.rows,document.getElementById('orderVisionDate').value,document.getElementById('orderVisionLunar').value);
        var banhCuonStatus=document.getElementById('banhCuonStatus');
        if(banhCuonStatus)banhCuonStatus.textContent=!banhCuonMatched.rows.length?'Không tách được dòng từ văn bản AI. Hãy bấm Thêm khách để nhập thủ công.':banhCuonMatched.missing.length?'Đã tạo '+banhCuonMatched.rows.length+' dòng. Chưa khớp khách: '+banhCuonMatched.missing.join(', ')+'. Hãy gõ hoặc chọn lại trong bảng.':'Đã tạo '+banhCuonMatched.rows.length+' dòng và đối chiếu khách hàng. Hãy kiểm tra từng ô.';
        convertBanhCuonText(false);
      }
      selected.forEach(function(x){x.input.value='';});
      document.getElementById('orderVisionSource').value='scan';
      if(state.orderGroup==='bun_song_cong')convertSongCongDraft(false);
      document.getElementById('saveModal').innerHTML=icon('ti-device-floppy')+((state.orderGroup==='bun_song_cong'||state.orderGroup==='bun_thai_nguyen'||state.orderGroup==='banh_cuon')?' Lưu bản text và bảng':' Lưu bản text nháp');
      document.getElementById('saveModal').onclick=async function(){var b=this;b.disabled=true;try{await saveOrderTextDraft();}finally{if(document.body.contains(b))b.disabled=false;}};
      toast(state.orderGroup==='bun_thai_nguyen'?'AI đã đọc hai ảnh và tạo bảng. Hãy kiểm tra, sửa rồi lưu.':state.orderGroup==='banh_cuon'?'AI đã đọc ảnh và tạo bảng Bánh cuốn nhân. Hãy kiểm tra, sửa rồi lưu.':'AI đã chép '+images.length+' ảnh. Hãy sửa lại text rồi lưu bản nháp.','success');
    }catch(error){
      toast(error&&error.message||'Không xử lý được ảnh.','error');
    }
  }
  async function removeOrderTextDraft(id){
    var item=state.orderTextDrafts.find(function(x){return x.id===id;});
    if(!item||!confirm('Xóa bản text ngày '+dateText(item.order_date)+'?'))return;
    var removed=await db.from('qlkh_order_text_drafts').delete().eq('id',id);
    if(removed.error){toast('Không xóa được: '+removed.error.message,'error');return;}
    await loadAll();renderPage();toast('Đã xóa bản text','success');
  }
  function productOptions(selected){return '<option value="">— Chọn sản phẩm —</option>'+state.products.filter(function(x){return x.active!==false||x.id===selected;}).map(function(x){return '<option value="'+x.id+'" '+(x.id===selected?'selected':'')+'>'+esc(x.code+' - '+x.name+' ('+(x.unit||'')+')')+'</option>';}).join('');}
  function customerOptions(selected){return '<option value="">— Chọn khách hàng —</option>'+state.customers.filter(function(x){return x.active!==false||x.id===selected;}).map(function(x){return '<option value="'+x.id+'" '+(x.id===selected?'selected':'')+'>'+esc(x.code+' - '+x.name)+'</option>';}).join('');}
  function quoteAreaOptions(selected){return '<option value="">— Chọn khu vực trước —</option>'+state.areas.filter(function(x){return x.active!==false||x.id===selected;}).sort(function(a,b){return String(a.name).localeCompare(String(b.name),'vi');}).map(function(x){return '<option value="'+esc(x.id)+'" '+(x.id===selected?'selected':'')+'>'+esc(x.name)+'</option>';}).join('')+'<option value="__none__" '+(selected==='__none__'?'selected':'')+'>Chưa phân khu vực</option>';}
  function quoteCustomerOptions(areaId,selected){if(!areaId)return '<option value="">— Hãy chọn khu vực —</option>';return '<option value="">— Chọn khách hàng —</option>'+state.customers.filter(function(x){var inArea=areaId==='__none__'?!x.area_id:x.area_id===areaId;return inArea&&(x.active!==false||x.id===selected);}).sort(function(a,b){return String(a.name).localeCompare(String(b.name),'vi');}).map(function(x){return '<option value="'+esc(x.id)+'" '+(x.id===selected?'selected':'')+'>'+esc(x.name)+'</option>';}).join('');}
  function automaticQuoteNumber(customerId,date,editingId){var customer=state.customers.find(function(x){return x.id===customerId;}),name=plain(customer&&customer.name||'KHACH').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').toUpperCase()||'KHACH',parts=String(date||'').split('-'),day=parts.length===3?parts[2]+parts[1]+parts[0]:new Date().toISOString().slice(0,10).split('-').reverse().join(''),base='BG-'+name+'-'+day,used=state.quotes.filter(function(quote){return quote.id!==editingId&&String(quote.quote_no||'').toUpperCase().indexOf(base)===0;}).map(function(quote){return String(quote.quote_no||'').toUpperCase();});if(used.indexOf(base)<0)return base;var sequence=2;while(used.indexOf(base+'-'+String(sequence).padStart(2,'0'))>=0)sequence++;return base+'-'+String(sequence).padStart(2,'0');}
  function shiftOptions(selected){return '<option value="">— Chọn ca sản xuất —</option>'+state.shifts.filter(function(x){return x.active!==false||x.id===selected;}).map(function(x){return '<option value="'+x.id+'" '+(x.id===selected?'selected':'')+'>'+esc(x.code+' - '+x.name)+'</option>';}).join('');}
  function lineRows(lines){return lines.map(function(line,index){return '<tr><td><select data-line-product="'+index+'">'+productOptions(line.product_id)+'</select></td><td><input data-line-qty="'+index+'" type="number" min="0.001" step="0.001" value="'+Number(line.quantity||1)+'"></td><td><input data-line-price="'+index+'" type="number" min="0" step="100" value="'+Number(line.unit_price||0)+'"></td><td><input data-line-discount="'+index+'" type="number" min="0" step="100" value="'+Number(line.discount||0)+'"></td><td class="money">'+money(Math.max(Number(line.quantity||0)*Number(line.unit_price||0)-Number(line.discount||0),0))+'</td><td><button type="button" class="icon-btn danger" data-remove-line="'+index+'">'+icon('ti-trash')+'</button></td></tr>';}).join('');}
  function openDocument(kind,item,initialGroup,copySource){
    var isOrder=kind==='order';
    if(!state.products.length){toast('Cần đồng bộ sản phẩm SCFOOD trước khi tạo chứng từ.','error');return;}
    var template=item||copySource;
    var parentId=template&&template.id;
    var source=(isOrder?state.orderLines:state.quoteLines).filter(function(x){return x[isOrder?'order_id':'quote_id']===parentId;});
    var lines=source.length?source.map(function(x){return {product_id:x.product_id,quantity:Number(x.quantity),unit_price:Number(x.unit_price),discount:Number(x.discount||0),note:x.note||''};}):[{product_id:'',quantity:1,unit_price:0,discount:0,note:''}];
    var number=item?(isOrder?item.order_no:item.quote_no):(isOrder?uid('DH'):'');
    var today=new Date().toISOString().slice(0,10);
    var selectedCustomer=state.customers.find(function(customer){return template&&customer.id===template.customer_id;}),quoteArea=selectedCustomer?(selectedCustomer.area_id||'__none__'):'';
    var customerFields=isOrder?'<div class="field"><label>Khách hàng *</label><select name="customer_id" required>'+customerOptions(template&&template.customer_id||'')+'</select></div>':'<div class="field"><label>Khu vực *</label><select name="quote_area" required>'+quoteAreaOptions(quoteArea)+'</select></div><div class="field"><label>Khách hàng *</label><select name="customer_id" required '+(quoteArea?'':'disabled')+'>'+quoteCustomerOptions(quoteArea,template&&template.customer_id||'')+'</select></div>';
    var documentDate=isOrder?(item&&item.order_date||today):(template&&template.quote_date||today);
    var common='<form id="docForm"><div class="form-grid"><div class="field"><label>'+(isOrder?'Mã đơn':'Số báo giá')+' *</label><input name="number" required value="'+esc(number)+'" '+(!isOrder&&!item?'readonly placeholder="Tự tạo sau khi chọn khách"':'')+'></div>'+customerFields+'<div class="field"><label>'+(isOrder?'Ngày đặt':'Hiệu lực từ ngày')+' *</label><input name="doc_date" type="date" required value="'+esc(documentDate)+'"></div>';
    var specific=isOrder
      ?'<div class="field"><label>Nhóm đơn hàng</label><select name="order_group"><option value="banh_cuon" '+((item&&item.order_group||initialGroup)==='banh_cuon'?'selected':'')+'>Đơn Bánh cuốn</option><option value="bun_song_cong" '+((item&&item.order_group||initialGroup)==='bun_song_cong'?'selected':'')+'>Đơn bún Sông Công</option><option value="bun_thai_nguyen" '+((item&&item.order_group||initialGroup)==='bun_thai_nguyen'?'selected':'')+'>Đơn bún Thái Nguyên</option></select></div><div class="field"><label>Ngày giao</label><input name="delivery_date" type="date" value="'+esc(item&&item.delivery_date)+'"></div><div class="field"><label>Ngày sản xuất</label><input name="production_date" type="date" value="'+esc(item&&item.production_date)+'"></div><div class="field"><label>Ca sản xuất</label><select name="production_shift_id">'+shiftOptions(item&&item.production_shift_id)+'</select></div><div class="field"><label>Trạng thái</label><select name="status"><option value="draft">Nháp</option><option value="confirmed" '+(item&&item.status==='confirmed'?'selected':'')+'>Đã xác nhận</option><option value="sent_to_scf" '+(item&&item.status==='sent_to_scf'?'selected':'')+'>Đã gửi SCFOOD</option><option value="producing" '+(item&&item.status==='producing'?'selected':'')+'>Đang sản xuất</option><option value="completed" '+(item&&item.status==='completed'?'selected':'')+'>Hoàn thành</option><option value="cancelled" '+(item&&item.status==='cancelled'?'selected':'')+'>Đã hủy</option></select></div><div class="field"><label>Thanh toán</label><select name="payment_status"><option value="unpaid">Chưa thanh toán</option><option value="partial" '+(item&&item.payment_status==='partial'?'selected':'')+'>Một phần</option><option value="paid" '+(item&&item.payment_status==='paid'?'selected':'')+'>Đã thanh toán</option></select></div>'
      :'<div class="field"><label>Hiệu lực đến</label><input name="valid_until" type="date" value="'+esc(template&&template.valid_until)+'"></div><div class="field"><label>Trạng thái</label><select name="status"><option value="draft">Nháp</option><option value="sent" '+(item&&item.status==='sent'?'selected':'')+'>Đã gửi</option><option value="accepted" '+(item&&item.status==='accepted'?'selected':'')+'>Chấp nhận</option><option value="rejected" '+(item&&item.status==='rejected'?'selected':'')+'>Từ chối</option><option value="expired" '+(item&&item.status==='expired'?'selected':'')+'>Hết hạn</option><option value="converted" '+(item&&item.status==='converted'?'selected':'')+'>Đã tạo đơn</option></select></div>';
    var end='<div class="field"><label>Chiết khấu chứng từ</label><input name="discount" type="number" min="0" value="'+Number(template&&template.discount||0)+'"></div><div class="field span2"><label>Ghi chú</label><textarea name="note" rows="2">'+esc(template&&template.note)+'</textarea></div></div></form><div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px"><b>Chi tiết sản phẩm</b><button class="btn" type="button" id="addDocLine">'+icon('ti-plus')+' Thêm dòng</button></div><div class="line-editor"><table class="table"><thead><tr><th>Sản phẩm</th><th>Số lượng</th><th>Đơn giá</th><th>Chiết khấu</th><th>Thành tiền</th><th></th></tr></thead><tbody id="docLines"></tbody></table><div class="total-box"><span>Tạm tính: <b id="docSubtotal"></b></span><span>Tổng tiền: <b id="docTotal"></b></span></div></div>';
    openModal(copySource?'Tạo bản sao báo giá':(item?'Sửa ':'Tạo ')+(isOrder?'đơn hàng':'báo giá'),common+specific+end,saveDocument,true);
    if(!isOrder){var quoteAreaSelect=document.querySelector('[name="quote_area"]'),quoteCustomerSelect=document.querySelector('[name="customer_id"]'),quoteDateInput=document.querySelector('[name="doc_date"]'),quoteNumberInput=document.querySelector('[name="number"]');function refreshQuoteNumber(){if(!item)quoteNumberInput.value=quoteCustomerSelect.value?automaticQuoteNumber(quoteCustomerSelect.value,quoteDateInput.value,''):'';}quoteAreaSelect.onchange=function(){quoteCustomerSelect.innerHTML=quoteCustomerOptions(this.value,'');quoteCustomerSelect.disabled=!this.value;refreshQuoteNumber();};quoteCustomerSelect.onchange=refreshQuoteNumber;quoteDateInput.onchange=refreshQuoteNumber;refreshQuoteNumber();}

    function refreshLines(){
      var tbody=document.getElementById('docLines');if(!tbody)return;
      tbody.innerHTML=lineRows(lines);
      var subtotal=lines.reduce(function(s,x){return s+Math.max(Number(x.quantity||0)*Number(x.unit_price||0)-Number(x.discount||0),0);},0);
      var discount=Number(new FormData(document.getElementById('docForm')).get('discount')||0);
      document.getElementById('docSubtotal').textContent=money(subtotal);
      document.getElementById('docTotal').textContent=money(Math.max(subtotal-discount,0));
      document.querySelectorAll('[data-line-product]').forEach(function(el){el.onchange=function(){lines[Number(el.dataset.lineProduct)].product_id=el.value;};});
      document.querySelectorAll('[data-line-qty]').forEach(function(el){el.onchange=function(){lines[Number(el.dataset.lineQty)].quantity=Number(el.value);refreshLines();};});
      document.querySelectorAll('[data-line-price]').forEach(function(el){el.onchange=function(){lines[Number(el.dataset.linePrice)].unit_price=Number(el.value);refreshLines();};});
      document.querySelectorAll('[data-line-discount]').forEach(function(el){el.onchange=function(){lines[Number(el.dataset.lineDiscount)].discount=Number(el.value);refreshLines();};});
      document.querySelectorAll('[data-remove-line]').forEach(function(el){el.onclick=function(){if(lines.length===1){toast('Chứng từ phải có ít nhất một sản phẩm.','error');return;}lines.splice(Number(el.dataset.removeLine),1);refreshLines();};});
    }

    async function saveDocument(){
      var form=new FormData(document.getElementById('docForm'));
      if(!form.get('customer_id')){toast('Vui lòng chọn khách hàng.','error');return;}
      if(!lines.length||lines.some(function(x){return !x.product_id||Number(x.quantity)<=0;})){toast('Vui lòng chọn sản phẩm và số lượng hợp lệ.','error');return;}
      var subtotal=lines.reduce(function(s,x){return s+Math.max(Number(x.quantity)*Number(x.unit_price)-Number(x.discount||0),0);},0);
      var discount=Number(form.get('discount')||0);
      var shared={customer_id:form.get('customer_id'),status:form.get('status'),subtotal:subtotal,discount:discount,total:Math.max(subtotal-discount,0),note:String(form.get('note')||''),updated_at:new Date().toISOString()};
      var tableName=isOrder?'qlkh_orders':'qlkh_quotes';
      var row=isOrder?Object.assign(shared,{order_no:String(form.get('number')).trim(),order_date:form.get('doc_date'),delivery_date:form.get('delivery_date')||null,production_date:form.get('production_date')||null,production_shift_id:form.get('production_shift_id')||null,payment_status:form.get('payment_status'),order_group:form.get('order_group')||initialGroup||'banh_cuon',sync_status:item&&item.sync_status||'pending'}):Object.assign(shared,{quote_no:String(form.get('number')).trim(),quote_date:form.get('doc_date'),valid_until:form.get('valid_until')||null});
      var saved=item?await db.from(tableName).update(row).eq('id',item.id).select().single():await db.from(tableName).insert(row).select().single();
      if(saved.error){toast(saved.error.message,'error');return;}
      var savedId=saved.data.id;
      var lineTable=isOrder?'qlkh_order_lines':'qlkh_quote_lines';
      var parentKey=isOrder?'order_id':'quote_id';
      if(item){var cleared=await db.from(lineTable).delete().eq(parentKey,savedId);if(cleared.error){toast(cleared.error.message,'error');return;}}
      var payload=lines.map(function(x){var out={product_id:x.product_id,quantity:Number(x.quantity),unit_price:Number(x.unit_price),discount:Number(x.discount||0),note:x.note||''};out[parentKey]=savedId;return out;});
      var inserted=await db.from(lineTable).insert(payload);
      if(inserted.error){toast(inserted.error.message,'error');return;}
      closeModal();await loadAll();renderShell();toast('Đã lưu '+(isOrder?'đơn hàng':'báo giá'),'success');
    }

    document.getElementById('addDocLine').onclick=function(){lines.push({product_id:'',quantity:1,unit_price:0,discount:0,note:''});refreshLines();};
    document.querySelector('[name="discount"]').onchange=refreshLines;
    refreshLines();
  }

  async function convertQuote(id){
    var quote=state.quotes.find(function(x){return x.id===id;});if(!quote)return;
    var lines=state.quoteLines.filter(function(x){return x.quote_id===id;});
    if(!lines.length){toast('Báo giá chưa có sản phẩm.','error');return;}
    if(!confirm('Chuyển báo giá '+quote.quote_no+' thành đơn hàng?'))return;
    var header=await db.from('qlkh_orders').insert({order_no:uid('DH'),quote_id:quote.id,customer_id:quote.customer_id,order_date:new Date().toISOString().slice(0,10),status:'draft',payment_status:'unpaid',subtotal:quote.subtotal,discount:quote.discount,total:quote.total,note:'Tạo từ báo giá '+quote.quote_no,sync_status:'pending'}).select().single();
    if(header.error){toast(header.error.message,'error');return;}
    var payload=lines.map(function(x){return {order_id:header.data.id,product_id:x.product_id,quantity:x.quantity,unit_price:x.unit_price,discount:x.discount||0,note:x.note||''};});
    var detail=await db.from('qlkh_order_lines').insert(payload);if(detail.error){toast(detail.error.message,'error');return;}
    await db.from('qlkh_quotes').update({status:'converted',updated_at:new Date().toISOString()}).eq('id',id);
    await loadAll();state.page='orders';renderShell();toast('Đã tạo đơn hàng từ báo giá','success');
  }

  function exportOrders(){
    var rows=[];
    state.orders.forEach(function(o){state.orderLines.filter(function(l){return l.order_id===o.id;}).forEach(function(l){var p=state.products.find(function(x){return x.id===l.product_id;})||{};rows.push({'MÃ ĐƠN':o.order_no,'NGÀY ĐẶT':o.order_date,'KHÁCH HÀNG':customerName(o.customer_id),'NGÀY GIAO':o.delivery_date,'NGÀY SẢN XUẤT':o.production_date,'CA SẢN XUẤT':shiftName(o.production_shift_id),'TRẠNG THÁI':o.status,'MÃ SẢN PHẨM':p.code||'','SẢN PHẨM':p.name||'','ĐVT':p.unit||'','SỐ LƯỢNG':l.quantity,'ĐƠN GIÁ':l.unit_price,'THÀNH TIỀN':l.line_total});});});
    writeExcel(rows,'Don_hang');
  }

  var MARKET_REPORT_PRODUCTS=[
    ['bun_tuoi','Bún tươi'],['bun_soi_to','Bún tươi sợi to'],['bun_la','Bún lá'],['pho_tuoi','Bánh phở tươi'],
    ['pho_cuon','Bánh phở cuốn'],['banh_cuon_thit','Bánh cuốn thịt'],['banh_cuon_nhan','Bánh cuốn nhân'],
    ['banh_cuon','Bánh cuốn'],['quay_doi','Quẩy đôi (cái)'],['e','Ế bún'],['e_banh_cuon','Ế Bánh cuốn nhân']
  ];
  function quantityValue(value){
    if(typeof value==='number')return Number.isFinite(value)?value:0;
    var text=String(value==null?'':value).trim().replace(/,/g,'.');if(!text)return 0;
    var numbers=text.replace(/\s+/g,'').match(/[+-]?\d+(?:\.\d+)?/g);
    return (numbers||[]).reduce(function(sum,item){return sum+Number(item||0);},0);
  }
  function emptyMarketTotals(){var totals={};MARKET_REPORT_PRODUCTS.forEach(function(item){totals[item[0]]=0;});return totals;}
  function addMarketValue(totals,key,value){if(Object.prototype.hasOwnProperty.call(totals,key))totals[key]+=(key==='e'||key==='e_banh_cuon'?-Math.abs(quantityValue(value)):quantityValue(value));}
  function marketDraftTotals(draft){
    var totals=emptyMarketTotals(),rows=Array.isArray(draft.table_rows)?draft.table_rows:[];
    rows.forEach(function(row){
      if(draft.order_group==='banh_cuon')addMarketValue(totals,'banh_cuon_nhan',row.banh_cuon_nhan);
      else if(draft.order_group==='bun_song_cong'){
        ['bun_tuoi','bun_soi_to','bun_la','pho_tuoi','quay_doi','e','e_banh_cuon'].forEach(function(key){addMarketValue(totals,key,row[key]);});
      }else if(draft.order_group==='bun_thai_nguyen'){
        ['bun_tuoi','bun_la','pho_tuoi','pho_cuon','banh_cuon_thit','banh_cuon_nhan'].forEach(function(key){addMarketValue(totals,key,row[key]);});
        addMarketValue(totals,'banh_cuon',row.banh_cuon_chay);
      }
    });
    return totals;
  }
  function mergeMarketTotals(target,source){MARKET_REPORT_PRODUCTS.forEach(function(item){target[item[0]]+=Number(source[item[0]]||0);});return target;}
  function formatQuantity(value){var number=Math.round(Number(value||0)*1000)/1000;return number?number.toLocaleString('vi-VN',{maximumFractionDigits:3}):'<span class="market-report-zero">—</span>';}
  function marketDraftSales(draft,priceCache){
    var revenue=0,unpriced={},date=String(draft.order_date||'').slice(0,10),keys=debtDraftProductKeys(draft.order_group),rows=Array.isArray(draft.table_rows)?draft.table_rows:[];
    rows.forEach(function(row){keys.forEach(function(productKey){var quantity=debtDraftQuantity(row,productKey,draft.order_group);if(!quantity)return;var info=debtDraftProductInfo(productKey),product=info.product,cacheKey=String(row.customer_id||'')+'|'+String(product&&product.id||productKey)+'|'+date,price=priceCache&&Object.prototype.hasOwnProperty.call(priceCache,cacheKey)?priceCache[cacheKey]:debtPriceFor(row.customer_id,product&&product.id,date);if(priceCache)priceCache[cacheKey]=price;revenue+=quantity*price;if(!price)unpriced[info.label]=true;});});
    return {revenue:revenue,unpriced:unpriced};
  }
  function mergeMarketNames(target,source){Object.keys(source||{}).forEach(function(name){target[name]=true;});return target;}
  function marketReportRows(mode){
    var buckets={};
    state.orderTextDrafts.forEach(function(draft){
      if(['banh_cuon','bun_song_cong','bun_thai_nguyen'].indexOf(draft.order_group)<0||!Array.isArray(draft.table_rows)||!draft.table_rows.length)return;
      var date=String(draft.order_date||'').slice(0,10),period=mode==='month'?date.slice(0,7):date,key=period+'|'+draft.order_group;
      if(!buckets[key])buckets[key]={period:period,group:draft.order_group,totals:emptyMarketTotals(),revenue:0,unpriced:{}};
      mergeMarketTotals(buckets[key].totals,marketDraftTotals(draft));
      var sales=marketDraftSales(draft);buckets[key].revenue+=sales.revenue;mergeMarketNames(buckets[key].unpriced,sales.unpriced);
    });
    var byPeriod={};Object.keys(buckets).forEach(function(key){var item=buckets[key];(byPeriod[item.period]||(byPeriod[item.period]=[])).push(item);});
    var groupOrder=['banh_cuon','bun_song_cong','bun_thai_nguyen'],output=[];
    Object.keys(byPeriod).sort().reverse().forEach(function(period){
      var items=byPeriod[period].sort(function(a,b){return groupOrder.indexOf(a.group)-groupOrder.indexOf(b.group);}),total=emptyMarketTotals(),totalRevenue=0,totalUnpriced={};
      items.forEach(function(item){mergeMarketTotals(total,item.totals);totalRevenue+=item.revenue;mergeMarketNames(totalUnpriced,item.unpriced);output.push({period:period,group:item.group,totals:item.totals,revenue:item.revenue,unpriced:item.unpriced,total:false});});
      output.push({period:period,group:'all',totals:total,revenue:totalRevenue,unpriced:totalUnpriced,total:true});
    });
    return output;
  }
  function marketPeriodLabel(value,mode){if(mode==='day')return dateText(value);var parts=String(value).split('-');return parts.length===2?parts[1]+'/'+parts[0]:value;}
  function marketReportTable(mode){
    var groupLabels={banh_cuon:'Bánh cuốn',bun_song_cong:'Sông Công',bun_thai_nguyen:'Thái Nguyên',all:'TỔNG 3 KHU VỰC'};
    var rows=marketReportRows(mode).map(function(item){return '<tr class="'+(item.total?'market-report-total':'')+'"><td><b>'+esc(marketPeriodLabel(item.period,mode))+'</b></td><td>'+esc(groupLabels[item.group])+'</td>'+MARKET_REPORT_PRODUCTS.map(function(product){return '<td>'+formatQuantity(item.totals[product[0]])+'</td>';}).join('')+'<td class="money">'+money(Math.round(item.revenue))+'</td></tr>';}).join('');
    return '<section class="market-report"><div class="draft-section-title"><h3>'+(mode==='day'?'Sản lượng và doanh thu theo ngày':'Sản lượng và doanh thu theo tháng')+'</h3><span class="muted">Từ các bảng đơn đã duyệt và lưu</span></div>'+table([mode==='day'?'Ngày':'Tháng','Khu vực'].concat(MARKET_REPORT_PRODUCTS.map(function(item){return item[1];})).concat(['Doanh thu']),rows,'Chưa có bảng đơn đã lưu để tổng hợp')+'</section>';
  }
  function marketPriceWarning(){var unpriced={};state.orderTextDrafts.forEach(function(draft){if(['banh_cuon','bun_song_cong','bun_thai_nguyen'].indexOf(draft.order_group)>=0)mergeMarketNames(unpriced,marketDraftSales(draft).unpriced);});var names=Object.keys(unpriced).sort(function(a,b){return a.localeCompare(b,'vi');});return names.length?'<div class="setup-note debt-report-note">Chưa có giá trong báo giá/đơn hàng gần nhất cho: <b>'+esc(names.join(', '))+'</b>. Sản lượng vẫn hiển thị, doanh thu của các dòng này tạm tính 0đ.</div>':'';}
  function marketDetailBuckets(drafts,byCustomer,priceCache){
    var buckets=Object.create(null);
    drafts.forEach(function(draft){draft.table_rows.forEach(function(row){
      var customer=state.customers.find(function(item){return item.id===row.customer_id;}),label=byCustomer?(customer&&customer.name||row.customer||'Chưa chọn khách'):String(draft.order_date||'').slice(0,10),key=byCustomer?(row.customer_id||'name:'+label):label;
      if(!buckets[key])buckets[key]={label:label,totals:emptyMarketTotals(),revenue:0};
      var one=Object.assign({},draft,{table_rows:[row]}),sales=marketDraftSales(one,priceCache);
      mergeMarketTotals(buckets[key].totals,marketDraftTotals(one));buckets[key].revenue+=sales.revenue;
    });});
    return Object.keys(buckets).map(function(key){return buckets[key];}).sort(function(a,b){return a.label.localeCompare(b.label,'vi');});
  }
  function marketProductionTotal(totals){
    return MARKET_REPORT_PRODUCTS.reduce(function(sum,product){var key=product[0],value=Number(totals[key]||0);if(key==='quay_doi')return sum;return sum+(key==='e'||key==='e_banh_cuon'?-Math.abs(value):value);},0);
  }
  function marketDetailTable(drafts,byCustomer,priceCache){
    var columns=[['Bún',['bun_tuoi','bun_soi_to','bun_la']],['Bánh phở',['pho_tuoi','pho_cuon']],['Bánh cuốn thịt',['banh_cuon_thit']],['Bánh cuốn nhân',['banh_cuon_nhan']],['Bánh cuốn',['banh_cuon']],['Quẩy đôi (cái)',['quay_doi']],['Ế bún',['e']],['Ế Bánh cuốn nhân',['e_banh_cuon']]];
    var items=marketDetailBuckets(drafts,byCustomer,priceCache),total=emptyMarketTotals(),revenue=0;
    function cells(totals,amount){return columns.map(function(column){return '<td>'+formatQuantity(column[1].reduce(function(sum,key){return sum+Number(totals[key]||0);},0))+'</td>';}).join('')+'<td class="market-production-total"><b>'+formatQuantity(marketProductionTotal(totals))+'</b></td><td class="money">'+money(Math.round(amount))+'</td>';}
    var rows=items.map(function(item){mergeMarketTotals(total,item.totals);revenue+=item.revenue;return '<tr><td>'+esc(byCustomer?item.label:dateText(item.label))+'</td>'+(byCustomer?'':'<td>'+esc(lunarDatesForSolar(item.label))+'</td>')+cells(item.totals,item.revenue)+'</tr>';}).join('');
    if(items.length)rows+='<tr class="market-report-total"><td colspan="'+(byCustomer?1:2)+'">TỔNG CỘNG</td>'+cells(total,revenue)+'</tr>';
    return '<section class="market-report"><div class="draft-section-title"><h3>Tổng hợp theo '+(byCustomer?'khách hàng':'ngày')+'</h3></div>'+table((byCustomer?['Khách hàng']:['Ngày dương','Ngày âm']).concat(columns.map(function(column){return column[0];})).concat(['Tổng sản lượng','Doanh thu']),rows,'Không có bảng đơn trong khoảng đã chọn')+'</section>';
  }
  function renderMarketReport(root){
    var inputType=state.marketMode==='month'?'month':'date',unit=state.marketMode==='month'?'tháng':state.marketMode==='lunar'?'ngày âm':'ngày dương',filter='<div class="card market-filter"><div class="field"><label>Lọc báo cáo theo</label><select id="marketMode"><option value="day" '+(state.marketMode==='day'?'selected':'')+'>Ngày dương</option><option value="lunar" '+(state.marketMode==='lunar'?'selected':'')+'>Ngày âm</option><option value="month" '+(state.marketMode==='month'?'selected':'')+'>Theo tháng</option></select></div><div class="field"><label>Từ '+unit+'</label><input id="marketFrom" type="'+inputType+'" value="'+esc(state.marketFrom)+'"></div><div class="field"><label>Đến '+unit+'</label><input id="marketTo" type="'+inputType+'" value="'+esc(state.marketTo)+'"></div><button class="btn btn-primary" id="applyMarketReport">'+icon('ti-filter')+' Xem báo cáo</button></div>';
    if(state.marketMode==='lunar'){
      var choices=debtLunarChoices();
      ['From','To'].forEach(function(suffix){var value=state['market'+suffix],input='<input id="market'+suffix+'" type="'+inputType+'" value="'+esc(value)+'">';filter=filter.replace(input,'<select id="market'+suffix+'">'+debtLunarOptions(choices,value)+'</select>');});
    }
    var report='<div class="empty market-waiting">Hãy chọn từ '+unit+' đến '+unit+' rồi bấm “Xem báo cáo”. App chỉ tính dữ liệu trong khoảng đã chọn.</div>';
    if(state.marketAppliedFrom&&state.marketAppliedTo){
      var drafts=state.orderTextDrafts.filter(function(draft){var date=String(draft.order_date||'').slice(0,10),period=state.marketMode==='month'?date.slice(0,7):date;return ['banh_cuon','bun_song_cong','bun_thai_nguyen'].indexOf(draft.order_group)>=0&&Array.isArray(draft.table_rows)&&draft.table_rows.length&&period>=state.marketAppliedFrom&&period<=state.marketAppliedTo;}),priceCache={},groups={},unpriced={};
      drafts.forEach(function(draft){var group=draft.order_group;if(!groups[group])groups[group]={totals:emptyMarketTotals(),revenue:0};mergeMarketTotals(groups[group].totals,marketDraftTotals(draft));var sales=marketDraftSales(draft,priceCache);groups[group].revenue+=sales.revenue;mergeMarketNames(unpriced,sales.unpriced);});
      var groupLabels={banh_cuon:'Bánh cuốn',bun_song_cong:'Sông Công',bun_thai_nguyen:'Thái Nguyên'},groupOrder=['banh_cuon','bun_song_cong','bun_thai_nguyen'],total=emptyMarketTotals(),totalRevenue=0,rows='';
      groupOrder.forEach(function(group){if(!groups[group])return;mergeMarketTotals(total,groups[group].totals);totalRevenue+=groups[group].revenue;rows+='<tr><td>'+esc(groupLabels[group])+'</td>'+MARKET_REPORT_PRODUCTS.map(function(product){return '<td>'+formatQuantity(groups[group].totals[product[0]])+'</td>';}).join('')+'<td class="money">'+money(Math.round(groups[group].revenue))+'</td></tr>';});
      if(rows)rows+='<tr class="market-report-total"><td>TỔNG 3 KHU VỰC</td>'+MARKET_REPORT_PRODUCTS.map(function(product){return '<td>'+formatQuantity(total[product[0]])+'</td>';}).join('')+'<td class="money">'+money(Math.round(totalRevenue))+'</td></tr>';
      var warningNames=Object.keys(unpriced).sort(function(a,b){return a.localeCompare(b,'vi');}),warning=warningNames.length?'<div class="setup-note debt-report-note">Chưa có giá cho: <b>'+esc(warningNames.join(', '))+'</b>. Doanh thu các dòng này tạm tính 0đ.</div>':'';
      var fromLabel=state.marketMode==='lunar'?'Âm '+lunarDatesForSolar(state.marketAppliedFrom):state.marketMode==='day'?dateText(state.marketAppliedFrom):marketPeriodLabel(state.marketAppliedFrom,'month'),toLabel=state.marketMode==='lunar'?'Âm '+lunarDatesForSolar(state.marketAppliedTo):state.marketMode==='day'?dateText(state.marketAppliedTo):marketPeriodLabel(state.marketAppliedTo,'month');
      report=warning+'<section class="market-report"><div class="draft-section-title"><h3>Báo cáo từ '+esc(fromLabel)+' đến '+esc(toLabel)+'</h3><span class="muted">'+drafts.length+' bảng đơn phù hợp</span></div>'+table(['Khu vực'].concat(MARKET_REPORT_PRODUCTS.map(function(item){return item[1];})).concat(['Doanh thu']),rows,'Không có bảng đơn trong khoảng đã chọn')+'</section>';
    }
    if(state.marketAppliedFrom&&state.marketAppliedTo)report+=marketDetailTable(drafts,false,priceCache)+marketDetailTable(drafts,true,priceCache);
    root.innerHTML=pageHead('Báo cáo bán hàng','ti-report-analytics','<button class="btn" id="reloadMarketReport">'+icon('ti-refresh')+' Làm mới dữ liệu</button>')+filter+'<div class="setup-note" style="margin-bottom:18px">Chọn ngày hoặc tháng trước khi tính báo cáo. Hàng ế/trả về được trừ khỏi doanh thu.</div>'+report;
    document.getElementById('marketMode').onchange=function(){state.marketMode=this.value;state.marketFrom='';state.marketTo='';state.marketAppliedFrom='';state.marketAppliedTo='';renderPage();};
    document.getElementById('marketFrom').onchange=function(){state.marketFrom=this.value;};document.getElementById('marketTo').onchange=function(){state.marketTo=this.value;};
    document.getElementById('applyMarketReport').onclick=function(){var from=document.getElementById('marketFrom').value,to=document.getElementById('marketTo').value;if(!from||!to)return toast('Hãy chọn đủ từ '+unit+' và đến '+unit+'.','error');if(from>to)return toast('Mốc bắt đầu phải nhỏ hơn hoặc bằng mốc kết thúc.','error');state.marketFrom=from;state.marketTo=to;state.marketAppliedFrom=from;state.marketAppliedTo=to;renderPage();};
    document.getElementById('reloadMarketReport').onclick=async function(){await loadAll();state.marketAppliedFrom=state.marketFrom;state.marketAppliedTo=state.marketTo;renderPage();toast('Đã cập nhật dữ liệu báo cáo.','success');};
  }
  function debtAreaOptions(){return '<option value="">— Chọn khu vực trước —</option>'+state.areas.filter(function(item){return item.active!==false||item.id===state.debtArea;}).sort(function(a,b){return String(a.name).localeCompare(String(b.name),'vi');}).map(function(item){return '<option value="'+esc(item.id)+'" '+(item.id===state.debtArea?'selected':'')+'>'+esc(item.name)+'</option>';}).join('');}
  function debtCustomerOptions(){if(!state.debtArea)return '<option value="">— Hãy chọn khu vực —</option>';return '<option value="">— Chọn khách hàng —</option>'+state.customers.filter(function(item){return item.area_id===state.debtArea&&(item.active!==false||item.id===state.debtCustomer);}).sort(function(a,b){return String(a.name).localeCompare(String(b.name),'vi');}).map(function(item){return '<option value="'+esc(item.id)+'" '+(item.id===state.debtCustomer?'selected':'')+'>'+esc(item.name)+'</option>';}).join('');}
  function lunarDatesForSolar(date){var values=[];state.orderTextDrafts.forEach(function(draft){if(String(draft.order_date||'').slice(0,10)===date&&draft.lunar_date&&values.indexOf(String(draft.lunar_date))<0)values.push(String(draft.lunar_date));});return values.length?values.join(', '):'Chưa có bảng đơn lưu ngày này';}
  function debtLunarChoices(){var found={};state.orderTextDrafts.forEach(function(draft){var solar=String(draft.order_date||'').slice(0,10),lunar=String(draft.lunar_date||'').trim();if(solar&&lunar&&!found[solar])found[solar]={solar:solar,lunar:lunar};});return Object.keys(found).sort().map(function(key){return found[key];});}
  function debtLunarOptions(choices,selected){var html='<option value="">— Chọn ngày âm —</option>';if(!choices.length)return html+'<option value="" disabled>Chưa có bảng đơn lưu ngày âm</option>';return html+choices.map(function(item){return '<option value="'+esc(item.solar)+'" '+(item.solar===selected?'selected':'')+'>'+esc(item.lunar)+' · Dương '+dateText(item.solar)+'</option>';}).join('');}
  var DEBT_DRAFT_PRODUCTS={
    bun_tuoi:{label:'Bún tươi',aliases:['bun tuoi','bun roi']},bun_soi_to:{label:'Bún tươi sợi to',aliases:['bun tuoi soi to','bun soi to']},bun_la:{label:'Bún lá',aliases:['bun la']},
    pho_tuoi:{label:'Bánh phở tươi',aliases:['banh pho tuoi','pho tuoi']},pho_cuon:{label:'Bánh phở cuốn',aliases:['banh pho cuon','pho cuon']},
    banh_cuon_thit:{label:'Bánh cuốn thịt',aliases:['banh cuon thit']},banh_cuon_nhan:{label:'Bánh cuốn nhân',aliases:['banh cuon nhan']},
    banh_cuon:{label:'Bánh cuốn',aliases:['banh cuon']},quay_doi:{label:'Quẩy đôi',aliases:['quay doi','quay']},
    e:{label:'Ế bún',aliases:['e bun']},e_banh_cuon:{label:'Ế Bánh cuốn nhân',aliases:['e banh cuon nhan']}
  };
  function debtProductForKey(key){
    var spec=DEBT_DRAFT_PRODUCTS[key];if(!spec)return null;
    var exact=state.products.find(function(product){var value=plain(product.name||product.code);return spec.aliases.indexOf(value)>=0;});
    if(exact)return exact;
    return state.products.find(function(product){var value=plain((product.name||'')+' '+(product.code||''));return spec.aliases.some(function(alias){return value.indexOf(alias)>=0;});})||null;
  }
  function debtPriceFor(customerId,productId,date){
    if(!productId)return 0;
    var quoteIds=state.quotes.filter(function(quote){return quote.customer_id===customerId&&quote.status!=='rejected'&&quote.status!=='expired'&&String(quote.quote_date||'').slice(0,10)<=date;}).sort(function(a,b){return String(b.quote_date||'').localeCompare(String(a.quote_date||''))||String(b.updated_at||'').localeCompare(String(a.updated_at||''));}).map(function(quote){return quote.id;});
    for(var i=0;i<quoteIds.length;i++){var quoteLine=state.quoteLines.find(function(line){return line.quote_id===quoteIds[i]&&line.product_id===productId;});if(quoteLine)return Number(quoteLine.unit_price||0);}
    var orderIds=state.orders.filter(function(order){return order.customer_id===customerId&&order.status!=='cancelled'&&String(order.order_date||'').slice(0,10)<=date;}).sort(function(a,b){return String(b.order_date||'').localeCompare(String(a.order_date||''))||String(b.updated_at||'').localeCompare(String(a.updated_at||''));}).map(function(order){return order.id;});
    for(var j=0;j<orderIds.length;j++){var orderLine=state.orderLines.find(function(line){return line.order_id===orderIds[j]&&line.product_id===productId;});if(orderLine)return Number(orderLine.unit_price||0);}
    return 0;
  }
  function debtDraftProductKeys(group){
    if(group==='banh_cuon')return ['banh_cuon_nhan'];
    if(group==='bun_song_cong')return ['bun_tuoi','bun_soi_to','bun_la','pho_tuoi','quay_doi','e','e_banh_cuon'];
    if(group==='bun_thai_nguyen')return ['bun_tuoi','bun_la','pho_tuoi','pho_cuon','banh_cuon_thit','banh_cuon_nhan','banh_cuon'];
    return [];
  }
  function debtDraftQuantity(row,key,group){var value=quantityValue(group==='bun_thai_nguyen'&&key==='banh_cuon'?row.banh_cuon_chay:row[key]);return key==='e'||key==='e_banh_cuon'?-Math.abs(value):value;}
  function debtDraftProductInfo(productKey){var priceKey=productKey==='e'?'bun_tuoi':productKey==='e_banh_cuon'?'banh_cuon_nhan':productKey,product=debtProductForKey(priceKey),returned=productKey==='e'||productKey==='e_banh_cuon',fallback=DEBT_DRAFT_PRODUCTS[productKey];return {product:product,label:returned?'Ế '+(product?product.name:(productKey==='e'?'Bún tươi':'Bánh cuốn nhân')):(product?product.name:fallback.label),returned:returned};}
  function debtReportData(){
    if(!state.debtCustomer)return {orders:[],rows:[],quantity:0,amount:0};
    var drafts=state.orderTextDrafts.filter(function(draft){var date=String(draft.order_date||'').slice(0,10),status=draft.payment_status||'unpaid';if(['banh_cuon','bun_song_cong','bun_thai_nguyen'].indexOf(draft.order_group)<0||date<state.debtFrom||date>state.debtTo||!Array.isArray(draft.table_rows))return false;if(state.debtStatus==='debt'&&status!=='unpaid'&&status!=='partial')return false;if(state.debtStatus!=='debt'&&state.debtStatus!=='all'&&status!==state.debtStatus)return false;return draft.table_rows.some(function(row){return row.customer_id===state.debtCustomer;});}),groups={},unpriced={};
    drafts.forEach(function(draft){var date=String(draft.order_date||'').slice(0,10),keys=debtDraftProductKeys(draft.order_group);draft.table_rows.filter(function(row){return row.customer_id===state.debtCustomer;}).forEach(function(row){keys.forEach(function(productKey){var quantity=debtDraftQuantity(row,productKey,draft.order_group);if(!quantity)return;var info=debtDraftProductInfo(productKey),product=info.product,price=debtPriceFor(state.debtCustomer,product&&product.id,date),key=(info.returned?'return-'+productKey:'sale')+'|'+String(product&&product.id||productKey)+'|'+price;if(!groups[key])groups[key]={product_id:product&&product.id||'',product:info.label,quantity:0,price:price,amount:0};groups[key].quantity+=quantity;groups[key].amount+=quantity*price;if(!price)unpriced[groups[key].product]=true;});});});
    var rows=Object.keys(groups).map(function(key){return groups[key];}).sort(function(a,b){return String(a.product).localeCompare(String(b.product),'vi')||a.price-b.price;});
    return {orders:drafts,rows:rows,quantity:rows.reduce(function(sum,row){return sum+row.quantity;},0),amount:rows.reduce(function(sum,row){return sum+row.amount;},0),unpriced:Object.keys(unpriced)};
  }
  function debtSongCongTextDetails(drafts){
    if(!state.debtCustomer)return [];
    var customer=state.customers.find(function(item){return item.id===state.debtCustomer;}),customerName=String(customer&&customer.name||'').trim();
    return drafts.filter(function(draft){return draft.order_group==='bun_song_cong';}).map(function(draft){
      var matchedRows=(draft.table_rows||[]).filter(function(row){return row.customer_id===state.debtCustomer;}),names=[customerName];
      matchedRows.forEach(function(row){var name=String(row.customer||row.customer_name||row.name||'').trim();if(name)names.push(name);});
      var normalizedNames=names.map(plain).filter(Boolean),sourceLines=String(draft.content||'').split(/\r?\n/),matchedLine='';
      for(var i=0;i<sourceLines.length;i++){
        var cleaned=sourceLines[i].replace(/^\s*(?:[-*•]+|\d+[.)])\s*/,'').replace(/\*\*/g,'').trim(),parts=cleaned.match(/^([^:：]{1,60})\s*[:：]\s*(.+)$/);
        if(parts&&normalizedNames.indexOf(plain(parts[1]))>=0){matchedLine=parts[1].trim()+': '+parts[2].trim();break;}
      }
      return {order_date:String(draft.order_date||'').slice(0,10),lunar_date:String(draft.lunar_date||'').trim(),text:matchedLine||customerName+': (không tìm thấy dòng text gốc)'};
    }).sort(function(a,b){return a.order_date.localeCompare(b.order_date);});
  }
  function renderDebtReport(root){
    var today=new Date().toISOString().slice(0,10),lunarChoices=debtLunarChoices();
    if(!state.debtFrom||!state.debtTo){if(state.debtDateMode==='lunar'&&lunarChoices.length){state.debtFrom=lunarChoices[0].solar;state.debtTo=lunarChoices[lunarChoices.length-1].solar;}else{state.debtFrom=today.slice(0,8)+'01';state.debtTo=today;}}
    var invalid=!state.debtFrom||!state.debtTo||state.debtFrom>state.debtTo,data=invalid?{orders:[],rows:[],quantity:0,amount:0}:debtReportData();
    var rows=data.rows.map(function(row,index){return '<tr><td><b>'+esc(row.product)+'</b></td><td>'+Number(row.quantity||0).toLocaleString('vi-VN',{maximumFractionDigits:3})+'</td><td>'+money(row.price)+'</td><td class="money">'+money(Math.round(row.amount))+'</td></tr>';}).join('');
    var tableBody=rows||'<tr><td colspan="4" class="empty">'+(invalid?'Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc.':state.debtCustomer?'Không có bảng đơn của khách này trong khoảng đã chọn.':'Hãy chọn khách hàng để lập bảng công nợ.')+'</td></tr>';
    var totalRow=data.rows.length?'<tfoot><tr class="debt-report-total"><td>TỔNG CÔNG NỢ</td><td>'+Number(data.quantity||0).toLocaleString('vi-VN',{maximumFractionDigits:3})+'</td><td></td><td class="money">'+money(Math.round(data.amount))+'</td></tr></tfoot>':'';
    var statusOptions=[['debt','Chưa thanh toán + Một phần'],['unpaid','Chưa thanh toán'],['partial','Thanh toán một phần'],['paid','Đã thanh toán'],['all','Tất cả trừ đơn hủy']].map(function(item){return '<option value="'+item[0]+'" '+(state.debtStatus===item[0]?'selected':'')+'>'+item[1]+'</option>';}).join('');
    var dateFields=state.debtDateMode==='lunar'?'<div class="field"><label>Từ ngày âm</label><select id="debtFrom">'+debtLunarOptions(lunarChoices,state.debtFrom)+'</select><div class="muted">Ngày dương tương ứng: '+dateText(state.debtFrom)+'</div></div><div class="field"><label>Đến ngày âm</label><select id="debtTo">'+debtLunarOptions(lunarChoices,state.debtTo)+'</select><div class="muted">Ngày dương tương ứng: '+dateText(state.debtTo)+'</div></div>':'<div class="field"><label>Từ ngày dương</label><input id="debtFrom" type="date" value="'+esc(state.debtFrom)+'"><div class="muted">Âm lịch: '+esc(lunarDatesForSolar(state.debtFrom))+'</div></div><div class="field"><label>Đến ngày dương</label><input id="debtTo" type="date" value="'+esc(state.debtTo)+'"><div class="muted">Âm lịch: '+esc(lunarDatesForSolar(state.debtTo))+'</div></div>';
    var filter='<div class="card debt-filter debt-filter-seven"><div class="field"><label>Chọn khoảng ngày theo</label><select id="debtDateMode"><option value="solar" '+(state.debtDateMode==='solar'?'selected':'')+'>Ngày dương</option><option value="lunar" '+(state.debtDateMode==='lunar'?'selected':'')+'>Ngày âm</option></select></div>'+dateFields+'<div class="field"><label>Khu vực</label><select id="debtArea">'+debtAreaOptions()+'</select></div><div class="field"><label>Khách hàng</label><select id="debtCustomer" '+(state.debtArea?'':'disabled')+'>'+debtCustomerOptions()+'</select></div><div class="field"><label>Trạng thái</label><select id="debtStatus">'+statusOptions+'</select></div><div class="field"><label>Số đơn phù hợp</label><input value="'+data.orders.length+' đơn" disabled></div></div>';
    var priceWarning=data.unpriced&&data.unpriced.length?'<div class="setup-note debt-report-note">Chưa có giá trong báo giá/đơn hàng gần nhất cho: <b>'+esc(data.unpriced.join(', '))+'</b>. Số lượng vẫn được hiển thị, giá tạm tính là 0đ.</div>':'';
    var textDetails=debtSongCongTextDetails(data.orders),textDetailRows=textDetails.map(function(item){return '<tr><td>'+dateText(item.order_date)+'</td><td>'+esc(item.lunar_date||'—')+'</td><td class="debt-source-text">'+esc(item.text)+'</td></tr>';}).join('');
    var selectedCustomer=state.customers.find(function(item){return item.id===state.debtCustomer;}),selectedArea=selectedCustomer&&state.areas.find(function(item){return item.id===selectedCustomer.area_id;}),areaIdentity=plain(String(selectedArea&&selectedArea.name||'')+' '+String(selectedArea&&selectedArea.code||'')).replace(/\s+/g,''),isSongCong=areaIdentity.indexOf('songcong')>=0;
    var textDetailSection=isSongCong?'<section class="debt-text-details"><h3>Chi tiết text đơn Sông Công theo ngày</h3><div class="muted debt-text-caption">Các dòng dưới đây được tách trực tiếp từ bản text đã lưu của khách <b>'+esc(selectedCustomer&&selectedCustomer.name||'')+'</b>.</div><div class="table-wrap"><table class="table debt-text-table"><thead><tr><th>Ngày dương</th><th>Ngày âm</th><th>Text của khách hàng</th></tr></thead><tbody>'+(textDetailRows||'<tr><td colspan="3" class="empty">Không tìm thấy dòng text của khách trong khoảng ngày đã chọn.</td></tr>')+'</tbody></table></div></section>':'';
    root.innerHTML=pageHead('Báo cáo công nợ khách','ti-receipt-2','<button class="btn" id="reloadDebtReport">'+icon('ti-refresh')+' Làm mới</button>')+filter+'<div class="setup-note debt-report-note">Báo cáo lấy trực tiếp từ bảng đơn đã lưu của Bánh cuốn, Sông Công và Thái Nguyên. Có thể chọn khoảng theo ngày dương hoặc ngày âm; giá lấy theo báo giá gần nhất của khách. Ế bún dùng giá Bún tươi; Ế BC dùng giá Bánh cuốn nhân và được trừ khỏi tổng công nợ.</div>'+textDetailSection+priceWarning+'<div class="table-wrap"><table class="table debt-report-table"><thead><tr><th>Sản phẩm</th><th>Số lượng</th><th>Giá</th><th>Thành tiền</th></tr></thead><tbody>'+tableBody+'</tbody>'+totalRow+'</table></div>';
    document.getElementById('debtDateMode').onchange=function(){state.debtDateMode=this.value;if(this.value==='lunar'&&lunarChoices.length){state.debtFrom=lunarChoices[0].solar;state.debtTo=lunarChoices[lunarChoices.length-1].solar;}renderPage();};
    document.getElementById('debtArea').onchange=function(){state.debtArea=this.value;state.debtCustomer='';renderPage();};
    [['debtFrom','debtFrom'],['debtTo','debtTo'],['debtCustomer','debtCustomer'],['debtStatus','debtStatus']].forEach(function(pair){document.getElementById(pair[0]).onchange=function(){state[pair[1]]=this.value;renderPage();};});
    document.getElementById('reloadDebtReport').onclick=async function(){await loadAll();renderPage();toast('Đã cập nhật báo cáo công nợ.','success');};
  }
  function renderSummary(root){
    var q=plain(state.search);var list=state.summary.filter(function(x){return !q||plain([x.product_code,x.product_name,x.shift_code,x.shift_name,x.production_date].join(' ')).indexOf(q)>=0;});
    var rows=list.map(function(x){return '<tr><td>'+dateText(x.production_date)+'</td><td><b>'+esc(x.shift_code||'—')+'</b><div class="muted">'+esc(x.shift_name||'Chưa chọn ca')+'</div></td><td><b>'+esc(x.product_code)+'</b></td><td>'+esc(x.product_name)+'</td><td>'+esc(x.unit||'—')+'</td><td><b>'+Number(x.total_quantity||0).toLocaleString('vi-VN')+'</b></td><td>'+Number(x.order_count||0)+'</td><td class="money">'+money(x.total_amount)+'</td></tr>';}).join('');
    root.innerHTML=pageHead('Tổng hợp sản xuất theo ca','ti-chart-bar','<button class="btn" id="exportSummary">'+icon('ti-file-export')+' Xuất Excel</button>')+toolbar('Tìm ngày, ca hoặc sản phẩm...')+table(['Ngày sản xuất','Ca','Mã SP','Sản phẩm','ĐVT','Tổng số lượng','Số đơn','Tổng giá trị'],rows,'Chưa có đơn hàng đã xác nhận theo ca');
    bindSearch();
    document.getElementById('exportSummary').onclick=function(){writeExcel(list.map(function(x){return {'NGÀY SẢN XUẤT':x.production_date,'MÃ CA':x.shift_code,'CA SẢN XUẤT':x.shift_name,'MÃ SẢN PHẨM':x.product_code,'SẢN PHẨM':x.product_name,'ĐVT':x.unit,'TỔNG SỐ LƯỢNG':x.total_quantity,'SỐ ĐƠN':x.order_count,'TỔNG GIÁ TRỊ':x.total_amount};}),'Tong_hop_san_xuat_theo_ca');};
  }
  async function removeRow(tableName,id,label){if(!confirm('Bạn có chắc muốn xóa '+label+' này?'))return;var result=await db.from(tableName).delete().eq('id',id);if(result.error)return toast('Không thể xóa: '+result.error.message,'error');await loadAll();renderShell();toast('Đã xóa '+label,'success');}
  function openModal(title,body,onSave,large){var root=document.getElementById('modalRoot');root.innerHTML='<div class="modal-backdrop"><div class="modal '+(large?'large':'')+'"><div class="modal-head"><h2>'+esc(title)+'</h2><button class="icon-btn" id="closeModal">'+icon('ti-x')+'</button></div><div class="modal-body">'+body+'</div><div class="modal-foot"><button class="btn" id="cancelModal">Hủy</button><button class="btn btn-primary" id="saveModal">'+icon('ti-device-floppy')+' Lưu</button></div></div></div>';document.getElementById('closeModal').onclick=closeModal;document.getElementById('cancelModal').onclick=closeModal;document.getElementById('saveModal').onclick=async function(){var b=document.getElementById('saveModal');b.disabled=true;try{await onSave();}finally{if(document.body.contains(b))b.disabled=false;}};}
  function closeModal(){var modal=document.querySelector('#modalRoot .modal');if(modal&&modal._cleanupViewport)modal._cleanupViewport();document.getElementById('modalRoot').innerHTML='';}
  function writeExcel(rows,name){var ws=XLSX.utils.json_to_sheet(rows);var wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Data');XLSX.writeFile(wb,name+'_'+new Date().toISOString().slice(0,10)+'.xlsx');}

  async function init(){if(!cfg.supabaseUrl||!cfg.publishableKey){renderSetup();return;}db=window.supabase.createClient(cfg.supabaseUrl,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true}});var current=await db.auth.getSession();state.session=current.data.session;if(!state.session){renderLogin();return;}if(!canAccess()){await db.auth.signOut();state.session=null;renderLogin();toast('Tài khoản chưa có quyền truy cập.','error');return;}await loadAll();renderShell();db.auth.onAuthStateChange(function(event,session){if(event==='SIGNED_OUT'){state.session=null;renderLogin();}else if(session){state.session=session;}});}
  init();
})();

