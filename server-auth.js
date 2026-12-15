/* Supabase server authentication rollout.
   Keep disabled until the Edge Function and RLS migration are deployed. */
const SCF_SERVER_AUTH_ENABLED=true;
const SCF_AUTH_REQUEST_TIMEOUT_MS=30000;
function scfRecordAuthDiagnostic(entry){
  if(typeof window==='undefined')return;
  const actorId=String(entry?.actorId??window.__SCF_ACCESS_CONTEXT?.employeeId??'');
  if(actorId&&actorId!==String(window.__SCF_ACCESS_CONTEXT?.employeeId||''))return;
  let rows=window.__SCF_AUTH_DIAGNOSTICS;
  if(!rows)try{rows=JSON.parse(sessionStorage.getItem('scf_auth_diagnostics')||'[]');}catch{}
  if(!Array.isArray(rows))rows=[];
  window.__SCF_AUTH_DIAGNOSTICS=[{...entry,actorId},...rows].slice(0,40);
  try{sessionStorage.setItem('scf_auth_diagnostics',JSON.stringify(window.__SCF_AUTH_DIAGNOSTICS));}catch{}
}
async function scfMeasureAuthStage(stage,task){
  const start=Date.now();let ok=false;
  try{const result=await task();ok=!result?.error;return result;}
  finally{scfRecordAuthDiagnostic({stage,ms:Date.now()-start,ok,at:new Date().toISOString()});}
}
if(typeof window!=='undefined')window.scfDownloadAuthDiagnostics=()=>{
  let rows=window.__SCF_AUTH_DIAGNOSTICS;
  if(!rows)try{rows=JSON.parse(sessionStorage.getItem('scf_auth_diagnostics')||'[]');}catch{}
  const url=URL.createObjectURL(new Blob([JSON.stringify({version:typeof SCF_BUILD_VERSION==='undefined'?'':SCF_BUILD_VERSION,entries:rows||[]},null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='SCFOOD-kiem-tra-dang-nhap.json';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
};

// Supabase Functions supports AbortSignal. Always abort the underlying fetch
// when a request times out so a slow request cannot continue piling up behind
// newer retries in the browser and at the Edge Function.
async function invokeScfAuth(options,timeoutMs=SCF_AUTH_REQUEST_TIMEOUT_MS){
  // Startup owns retries for employee context; never multiply its three attempts.
  const readOnly=['load_permitted_collection','load_permitted_collection_versions'].includes(options?.body?.action);
  for(let attempt=0;;attempt++){
    try{
      const result=await invokeScfAuthOnce(options,timeoutMs);
      const status=Number(result?.error?.context?.status||0);
      const transient=result?.error&&(status===408||status===429||status>=500||(!status&&/fetch|network|send a request|load failed/i.test(result.error.message||'')));
      if(!readOnly||!transient||attempt>=1)return result;
    }catch(error){
      if(!readOnly||attempt>=1||!(error?.code==='SCF_REMOTE_TIMEOUT'||/fetch|network|load failed/i.test(error?.message||'')))throw error;
    }
    await new Promise(resolve=>setTimeout(resolve,700));
  }
}
// V947: xin máy chủ nén gzip câu trả lời lớn (giảm Egress). Máy chủ cũ bỏ qua cờ và trả JSON như trước.
const SCF_GZIP_SUPPORTED=typeof DecompressionStream==='function'&&typeof Blob!=='undefined';
async function scfInflateGzipBlob(data){
  if(!SCF_GZIP_SUPPORTED||typeof Blob==='undefined'||!(data instanceof Blob))return data;
  const head=new Uint8Array(await data.slice(0,2).arrayBuffer());
  if(head[0]!==0x1f||head[1]!==0x8b)return data;
  const text=await new Response(data.stream().pipeThrough(new DecompressionStream('gzip'))).text();
  if(typeof window!=='undefined'){const s=window.__SCF_GZIP_STATS=window.__SCF_GZIP_STATS||{responses:0,packedBytes:0,rawBytes:0};s.responses++;s.packedBytes+=data.size;s.rawBytes+=text.length;}
  return JSON.parse(text);
}
// V973: nén gzip phần gửi lên khi nội dung lớn (vd danh sách chuyến ~9MB → ~1MB) để mạng chậm vẫn lưu kịp.
// Máy chủ cũ chưa hiểu lệnh 'packed' trả "Yêu cầu không hợp lệ" → tự gửi lại kiểu cũ.
const SCF_PACK_MIN_CHARS=200000;
let scfPackedUnsupported=false;
async function scfPackRequestBody(text){
  if(scfPackedUnsupported||typeof CompressionStream!=='function'||typeof Blob==='undefined'||text.length<SCF_PACK_MIN_CHARS)return '';
  const packed=new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
  let binary='';for(let i=0;i<packed.length;i+=0x8000)binary+=String.fromCharCode.apply(null,packed.subarray(i,i+0x8000));
  return btoa(binary);
}
async function scfOldServerRejectedPacked(result){
  if(Number(result?.error?.context?.status||0)!==400)return false;
  let body=null;try{body=await result.error.context.clone().json();}catch{}
  return /^Yêu cầu không hợp lệ\.?$/.test(String(body?.error||'').trim());
}
async function invokeScfAuthOnce(options,timeoutMs=SCF_AUTH_REQUEST_TIMEOUT_MS){
  if(!sb)throw new Error('Chưa kết nối được máy chủ xác thực.');
  const controller=new AbortController();
  const started=Date.now(),action=String(options?.body?.action||'request');
  const actorId=String(typeof window==='undefined'?'':window.__SCF_ACCESS_CONTEXT?.employeeId||'');
  const diagnosticId='scf-'+started.toString(36)+'-'+Math.random().toString(36).slice(2,10);
  let timer,status=0,outcome='error',server,sentBytes=0,packedBytes=0;
  const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();const error=new Error('Supabase timeout — '+action+' — mã '+diagnosticId);error.code='SCF_REMOTE_TIMEOUT';reject(error);},Math.max(1000,Number(timeoutMs)||SCF_AUTH_REQUEST_TIMEOUT_MS));});
  try{
    // V1017: gửi kèm phiên bản app (trong nội dung, không dùng header) để máy chủ chặn app cũ khi bật kho lưu đơn cũ.
    let body={...options.body,diagnosticId,scfBuild:typeof SCF_BUILD_VERSION==='string'?SCF_BUILD_VERSION:'',...(SCF_GZIP_SUPPORTED?{scfGzip:1}:{})};
    const text=JSON.stringify(body);sentBytes=text.length;
    const packed=await scfPackRequestBody(text);
    if(packed){packedBytes=packed.length;body={action:'packed',packedAction:action,key:String(options.body?.key||''),diagnosticId,scfPacked:packed,...(SCF_GZIP_SUPPORTED?{scfGzip:1}:{})};}
    const result=await Promise.race([sb.functions.invoke('scf-auth',{...options,body,signal:controller.signal}),timeout]);
    if(packed&&result?.error&&await scfOldServerRejectedPacked(result)){scfPackedUnsupported=true;clearTimeout(timer);return invokeScfAuthOnce(options,timeoutMs);}
    if(result&&!result.error&&result.data)result.data=await scfInflateGzipBlob(result.data);
    status=Number(result?.error?.context?.status||(!result?.error?200:0));
    server=result?.data?.diagnostic;
    if(!server&&result?.error?.context?.clone)try{server=(await result.error.context.clone().json())?.diagnostic;}catch{}
    if(result?.error&&controller.signal.aborted){
      const error=new Error('Supabase timeout');error.code='SCF_REMOTE_TIMEOUT';throw error;
    }
    outcome=result?.error?'error':result?.data?.conflict?'conflict':result?.data?.ok===false?'rejected':'ok';return result;
  }catch(error){
    if(controller.signal.aborted||error?.name==='AbortError'){
      outcome='timeout';const timeoutError=new Error('Supabase timeout — '+action+' — mã '+diagnosticId);timeoutError.code='SCF_REMOTE_TIMEOUT';throw timeoutError;
    }
    throw error;
  }finally{
    clearTimeout(timer);
    scfRecordAuthDiagnostic({id:diagnosticId,actorId,stage:action,ms:Date.now()-started,status,outcome,at:new Date().toISOString(),...(sentBytes>=SCF_PACK_MIN_CHARS?{sentBytes,packedBytes}:{}),server:server?{ms:server.ms,steps:(server.steps||[]).map(step=>({stage:step.stage,ms:step.ms,ok:step.ok,code:step.code}))}:undefined});
  }
}

async function serverFunctionErrorMessage(error,data,fallback){
  const finish=message=>{
    const raw=String(message||fallback);
    const text=/Failed to send a request to the Edge Function|Failed to fetch|NetworkError|Load failed/i.test(raw)
      ?'Không kết nối được máy chủ xác thực. Vui lòng kiểm tra mạng hoặc cập nhật Edge Function rồi thử lại.'
      :raw;
    if(text.includes('Phiên đăng nhập không hợp lệ')&&!window.__SCF_SESSION_REPLACEMENT_PENDING){
      window.__SCF_SESSION_REPLACEMENT_PENDING=true;
      setTimeout(()=>window.dispatchEvent(new CustomEvent('scf-session-replaced')),0);
    }
    return text;
  };
  const messageFrom=body=>{
    if(!body)return'';
    if(typeof body==='string')return body.trim();
    if(body.error)return typeof body.error==='string'?body.error:(body.error.message||JSON.stringify(body.error));
    if(body.message)return String(body.message);
    if(Array.isArray(body.errors))return body.errors.map(item=>item?.message||item).filter(Boolean).join('; ');
    return'';
  };
  const direct=messageFrom(data);
  if(direct)return finish(direct);
  try{
    const response=error?.context;
    if(response&&typeof response.clone==='function'){
      const copy=response.clone();
      try{
        const detail=messageFrom(await copy.json());
        if(detail)return finish(detail);
      }catch{
        const detail=messageFrom(await response.clone().text());
        if(detail)return finish(detail);
      }
    }
  }catch(e){console.warn('Không đọc được nội dung lỗi Edge Function:',e?.message||e);}
  return finish(error?.message||fallback);
}
async function scfServerSaveError(error,data,fallback){
  let body=data;
  if(error?.context?.clone)try{body=await error.context.clone().json();}catch{}
  const result=new Error(await serverFunctionErrorMessage(error,body,fallback));
  if(/^SCF_[A-Z_]+$/.test(String(body?.code||'')))result.code=body.code;
  if(/not having enough compute resources|WORKER_LIMIT|CPU time limit/i.test(String(body?.message||body?.error||result.message)))result.code='SCF_EDGE_RESOURCE_LIMIT';
  result.status=Number(error?.context?.status||0);
  result.diagnosticId=String(body?.diagnostic?.id||'');
  result.failedStage=String(body?.failedStage||'');
  if(result.failedStage==='verify_session'&&result.code==='SCF_SERVER_ERROR')result.message='Máy chủ lỗi khi kiểm tra phiên đăng nhập; thay đổi được giữ trong hàng chờ. '+result.message;
  return result;
}

async function serverUsernameLogin(username,password,forceTakeover=false){
  if(!sb)throw new Error('Chưa kết nối được máy chủ xác thực.');
  const{data,error}=await invokeScfAuth({
    body:{action:'login',username:String(username||'').trim(),password:String(password||''),deviceId:window.scfDeviceId?.()||'',deviceLabel:window.scfDeviceLabel?.()||'',deviceType:window.scfDeviceType?.()||'desktop',forceTakeover:forceTakeover===true}
  });
  if(error)throw new Error(await serverFunctionErrorMessage(error,data,'Không thể đăng nhập qua máy chủ.'));
  if(data?.code==='SESSION_ACTIVE'){
    const activeError=new Error(data.error||'Tài khoản đã có máy đăng nhập.');
    activeError.code='SESSION_ACTIVE';activeError.activeDeviceLabel=data.activeDeviceLabel||'một thiết bị khác';
    throw activeError;
  }
  if(!data?.access_token||!data?.refresh_token||!data?.employee)throw new Error(data?.error||'Máy chủ trả về phiên đăng nhập không hợp lệ.');
  const{error:sessionError}=await scfMeasureAuthStage('install_session',()=>withRemoteTimeout(sb.auth.setSession({access_token:data.access_token,refresh_token:data.refresh_token}),12000));
  if(sessionError)throw sessionError;
  window.__SCF_SESSION_REPLACEMENT_PENDING=false;
  window.__SCF_SESSION_REPLACEMENT_HANDLED=false;
  return data.employee;
}

async function getServerAuthSession(){
  if(!SCF_SERVER_AUTH_ENABLED||!sb)return null;
  const{data,error}=await scfMeasureAuthStage('read_local_session',()=>withRemoteTimeout(sb.auth.getSession(),12000));
  if(error)throw error;
  return data?.session||null;
}

async function serverLogout(){
  if(typeof scfDetachProductionPush==='function')await scfDetachProductionPush();
  if(!SCF_SERVER_AUTH_ENABLED||!sb)return;
  try{await invokeScfAuth({body:{action:'release_session'}},10000);}catch{console.warn('Không xác nhận được việc thoát phiên trên máy chủ.');}
  // A failed release must not prevent signing out the local auth session.
  try{await withRemoteTimeout(sb.auth.signOut({scope:'local'}),12000);}catch{console.warn('Chưa hoàn tất việc thoát phiên xác thực.');}
}
// V907: Admin xem các máy đang đăng nhập và đăng xuất từ xa các máy khác.
async function serverListOwnSessions(){
  if(!SCF_SERVER_AUTH_ENABLED||!sb)throw new Error('Chưa kết nối được máy chủ xác thực.');
  const{data,error}=await invokeScfAuth({body:{action:'list_own_sessions'}},15000);
  if(error||!data?.ok)throw new Error(await serverFunctionErrorMessage(error,data,'Chưa tải được danh sách máy đang đăng nhập. Cần dán bản scf-auth V907.'));
  return Array.isArray(data.sessions)?data.sessions:[];
}
// V909: Admin xem máy của mọi nhân viên đang online và thời gian không hoạt động.
// V910: Admin đăng xuất từ xa một nhân viên trên tất cả các máy.
async function serverLogoutEmployeeSessions(employeeId){
  if(!SCF_SERVER_AUTH_ENABLED||!sb)throw new Error('Chưa kết nối được máy chủ xác thực.');
  const{data,error}=await invokeScfAuth({body:{action:'logout_employee_sessions',employeeId:String(employeeId||'')}},20000);
  if(error||!data?.ok)throw new Error(await serverFunctionErrorMessage(error,data,'Chưa đăng xuất được nhân viên. Cần dán bản scf-auth V910.'));
  return{removed:Number(data.removed)||0};
}
async function serverListAllSessions(){
  if(!SCF_SERVER_AUTH_ENABLED||!sb)throw new Error('Chưa kết nối được máy chủ xác thực.');
  const{data,error}=await invokeScfAuth({body:{action:'list_all_sessions'}},25000);
  if(error||!data?.ok)throw new Error(await serverFunctionErrorMessage(error,data,'Chưa tải được danh sách nhân viên đăng nhập. Cần dán bản scf-auth V909.'));
  return{now:data.now,onlineMinutes:Number(data.onlineMinutes)||15,people:Array.isArray(data.people)?data.people:[]};
}
async function serverLogoutOtherSessions(){
  if(!SCF_SERVER_AUTH_ENABLED||!sb)throw new Error('Chưa kết nối được máy chủ xác thực.');
  const{data,error}=await invokeScfAuth({body:{action:'logout_other_sessions'}},20000);
  if(error||!data?.ok)throw new Error(await serverFunctionErrorMessage(error,data,'Chưa đăng xuất được các máy khác. Cần dán bản scf-auth V907.'));
  return{removed:Number(data.removed)||0,authRevoked:data.authRevoked===true};
}
async function serverTouchSession(){
  if(!SCF_SERVER_AUTH_ENABLED||!sb)return false;
  const{data,error}=await invokeScfAuth({body:{action:'touch_session'}},10000);
  if(error||!data?.ok)throw new Error(await serverFunctionErrorMessage(error,data,'Không duy trì được phiên đăng nhập.'));
  return true;
}

async function serverLoadEmployeeContext(requestTimeoutMs=15000){
  if(!sb)throw new Error('Chưa kết nối được máy chủ nhân viên.');
  const{data,error}=await invokeScfAuth({body:{action:'load_employees',appVariant:window.SCF_APP_VARIANT||'scfood'}},requestTimeoutMs);
  if(error||!Array.isArray(data?.employees))throw new Error(await serverFunctionErrorMessage(error,data,'Không tải được danh sách nhân viên.'));
  return data;
}
async function serverLoadEmployees(){
  const data=await serverLoadEmployeeContext();
  window.__SCF_CURRENT_EMPLOYEE=data.currentEmployee||null;
  return data.employees;
}
// V918: Admin xóa ảnh khuôn mặt đăng ký (cần scf-auth V918).
async function serverClearEmployeeFace(employeeId){
  if(!SCF_SERVER_AUTH_ENABLED||!sb)throw new Error('Chưa kết nối được máy chủ xác thực.');
  const{data,error}=await invokeScfAuth({body:{action:'clear_employee_face',employeeId:String(employeeId||'')}},20000);
  if(error||!data?.ok){const message=await serverFunctionErrorMessage(error,data,'Chưa xóa được ảnh khuôn mặt. Cần dán bản scf-auth V918.');throw new Error(/^Yêu cầu không hợp lệ\.?$/.test(String(message||'').trim())?'Máy chủ chưa có chức năng xóa ảnh khuôn mặt. Cần dán bản scf-auth V918.':message);}
  return data.employee||null;
}
// V920: Admin lưu mẫu khuôn mặt (thay mẫu chính / thêm mẫu phụ / xóa mẫu phụ) — cần scf-auth V920.
async function serverSaveEmployeeFace(employeeId,mode,payload={}){
  if(!SCF_SERVER_AUTH_ENABLED||!sb)throw new Error('Chưa kết nối được máy chủ xác thực.');
  const{data,error}=await invokeScfAuth({body:{action:'save_employee_face',employeeId:String(employeeId||''),mode,...payload}},30000);
  if(error||!data?.ok){const message=await serverFunctionErrorMessage(error,data,'Chưa lưu được mẫu khuôn mặt. Cần dán bản scf-auth V920.');throw new Error(/^Yêu cầu không hợp lệ\.?$/.test(String(message||'').trim())?'Máy chủ chưa có chức năng lưu mẫu khuôn mặt mới. Cần dán bản scf-auth V920.':message);}
  return data.employee||null;
}
async function serverRegisterOwnFace(faceTemplate){
  if(!sb)throw new Error('Chưa kết nối được máy chủ nhân viên.');
  const{data,error}=await invokeScfAuth({body:{action:'register_own_face',faceTemplate}},20000);
  if(error||!data?.ok||!data?.employee)throw new Error(await serverFunctionErrorMessage(error,data,'Không đăng ký được khuôn mặt.'));
  return data.employee;
}
async function serverLoadPermittedCollection(key,options){
  if(!sb)throw new Error('Chưa kết nối được máy chủ dữ liệu.');
  // V1032: đơn/chuyến gửi mốc "since" → máy chủ (V1032) chỉ trả các mục đã đổi + danh sách mã.
  const since=options&&Number.isSafeInteger(options.since)&&options.since>=0?options.since:undefined;
  const{data,error}=await invokeScfAuth({body:{action:'load_permitted_collection',key:String(key||''),...(since===undefined?{}:{since})}});
  if(error||!data?.ok)throw new Error(await serverFunctionErrorMessage(error,data,'Không tải được dữ liệu.'));
  const changeSeq=Number.isSafeInteger(Number(data.changeSeq))&&data.changeSeq!==null&&data.changeSeq!==undefined?Number(data.changeSeq):undefined;
  if(data.delta&&typeof data.delta==='object')return{delta:data.delta,updatedAt:data.updatedAt||'',changeSeq};
  return{value:data.value,updatedAt:data.updatedAt||'',changeSeq};
}

async function serverLoadPermittedCollectionVersions(keys){
  if(!sb)throw new Error('Chưa kết nối được máy chủ dữ liệu.');
  const requested=[...new Set((keys||[]).map(String).filter(Boolean))];
  if(!requested.length)return[];
  const{data,error}=await invokeScfAuth({body:{action:'load_permitted_collection_versions',keys:requested}});
  if(error||!data?.ok||!Array.isArray(data?.versions))throw new Error(await serverFunctionErrorMessage(error,data,'Không kiểm tra được phiên bản dữ liệu.'));
  return data.versions;
}

async function serverLoadOrderSyncRecords(ids,requestTimeoutMs=15000){
  if(!sb)throw new Error('Chưa kết nối được máy chủ dữ liệu.');
  const requested=[...new Set((ids||[]).map(String).filter(Boolean))];
  if(!requested.length)return{items:[],updatedAt:''};
  const{data,error}=await invokeScfAuth({body:{action:'load_order_sync_records',ids:requested}},requestTimeoutMs);
  if(error||!data?.ok||!Array.isArray(data?.items))throw new Error(await serverFunctionErrorMessage(error,data,'Không kiểm tra được trạng thái lưu đơn hàng.'));
  return{items:data.items,updatedAt:data.updatedAt||''};
}

function serverEmployeeIsPrivileged(employee){
  const normalize=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').trim().toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const role=normalize(employee?.role).replace(/\s+/g,'');
  return role==='admin'||role==='administrator'||normalize(employee?.permissionProfileId)==='director'||normalize(employee?.dept)==='ban giam doc';
}
function sanitizeEmployeesForServer(employees){
  const source=Array.isArray(employees)?employees:[];
  const faceMask=window.SCF_APP_VARIANT==='face-mask';
  const scoped=source.filter(employee=>serverEmployeeIsPrivileged(employee)===faceMask);
  // Nếu đây là hàng đợi cũ chỉ chứa dữ liệu của app còn lại, giữ nguyên để Edge Function
  // nhận biết và bảo toàn vùng dữ liệu hiện tại thay vì hiểu nhầm là yêu cầu xóa sạch.
  if(source.length&&!scoped.length)return source;
  const ids=new Set(),usernames=new Set(),clean=[];
  for(const employee of scoped){
    const id=String(employee?.id||'').trim();
    const username=String(employee?.username||'').trim().toLowerCase();
    if(!id||!username||ids.has(id)||usernames.has(username))continue;
    ids.add(id);usernames.add(username);clean.push(employee);
  }
  return clean;
}
async function serverLoadInvoiceOrientations(items){
  const{data,error}=await invokeScfAuth({body:{action:'load_invoice_orientations',items}},12000);
  if(error||!data?.ok)throw await scfServerSaveError(error,data,'Chưa đọc được chiều ảnh trên máy chủ.');
  return data.items||[];
}
async function serverSaveInvoiceOrientation(item){
  const{data,error}=await invokeScfAuth({body:{action:'save_invoice_orientation',...item}},12000);
  if(error||(!data?.ok&&!data?.conflict))throw await scfServerSaveError(error,data,'Chưa lưu được chiều ảnh lên máy chủ.');
  return data;
}
async function serverInvoiceOrientationBackground(body){
  const{data,error}=await invokeScfAuth({body},12000);
  if(error||!data?.ok)throw await scfServerSaveError(error,data,'Chưa xử lý được chiều ảnh nền.');
  return data;
}
async function serverMergeWarehouseOrders(tripId,mode,expectedIds=[]){
  const{data,error}=await invokeScfAuth({body:{action:'merge_warehouse_pac_orders',tripId,mode,expectedIds}},30000);
  if(error||!data?.ok)throw await scfServerSaveError(error,data,'Chưa gộp được đơn PAC kho vận.');
  return data;
}
async function serverSaveEmployees(employees,requestTimeoutMs=SCF_AUTH_REQUEST_TIMEOUT_MS){
  if(!sb)throw new Error('Chưa kết nối được máy chủ nhân viên.');
  const payload=sanitizeEmployeesForServer(employees);
  const{data,error}=await invokeScfAuth({body:{action:'save_employees',employees:payload,appVariant:window.SCF_APP_VARIANT||'scfood'}},requestTimeoutMs);
  if(error||!data?.ok)throw new Error(await serverFunctionErrorMessage(error,data,'Không lưu được danh sách nhân viên.'));
  return data.employees||employees;
}

async function serverSaveAutoTrips(trips,requestTimeoutMs=SCF_AUTH_REQUEST_TIMEOUT_MS){
  if(!sb)throw new Error('Chưa kết nối được máy chủ chuyến tự động.');
  const{data,error}=await invokeScfAuth({
    body:{action:'save_auto_trips',trips:Array.isArray(trips)?trips:[]}
  },requestTimeoutMs);
  if(error||!data?.ok)throw new Error(await serverFunctionErrorMessage(error,data,'Không lưu được chuyến tự động.'));
  return data.trips||trips;
}

// V876: chỉ gửi các chuyến tự động thay đổi. Máy chủ cũ không có lệnh này -> {unsupported:true}
// để app quay về cách gửi toàn bộ (không bao giờ gửi danh sách thiếu cho lệnh cũ).
async function serverSaveAutoTripsPartial(trips,removedIds,requestTimeoutMs=SCF_AUTH_REQUEST_TIMEOUT_MS){
  if(!sb)throw new Error('Chưa kết nối được máy chủ chuyến tự động.');
  const{data,error}=await invokeScfAuth({
    body:{action:'save_auto_trips_partial',trips:Array.isArray(trips)?trips:[],removedIds:Array.isArray(removedIds)?removedIds.map(String):[]}
  },requestTimeoutMs);
  if(!error&&data?.ok&&data.partial===true)return{trips:Array.isArray(data.trips)?data.trips:[],removedIds:Array.isArray(data.removedIds)?data.removedIds.map(String):[],updatedAt:String(data.updatedAt||''),previousUpdatedAt:String(data.previousUpdatedAt||'')};
  const failure=await scfServerSaveError(error,data,'Không lưu được chuyến tự động.');
  if(!error&&data?.ok)return{unsupported:true};
  if(failure.status===400&&/^Yêu cầu không hợp lệ\.?$/.test(String(failure.message||'').trim()))return{unsupported:true};
  throw failure;
}

// V896: danh sách chuyến (~2000 chuyến, ~3MB) không gửi cả danh sách + bản gốc (~6MB) nữa:
// chỉ gửi các chuyến thay đổi kèm bản gốc của chúng. Máy chủ cũ chưa hiểu thì tự gửi kiểu cũ.
// V974: so sánh không phụ thuộc thứ tự trường → chuyến chỉ bị đổi thứ tự trường (không đổi nội dung) không bị coi là thay đổi.
function scfStableJson(value){
  if(Array.isArray(value))return '['+value.map(item=>item===undefined?'null':scfStableJson(item)).join(',')+']';
  if(value&&typeof value==='object'){const keys=Object.keys(value).filter(k=>value[k]!==undefined).sort();return '{'+keys.map(k=>JSON.stringify(k)+':'+scfStableJson(value[k])).join(',')+'}';}
  return JSON.stringify(value)??'null';
}
function scfSameSyncItem(a,b){return a===b||JSON.stringify(a)===JSON.stringify(b)||scfStableJson(a)===scfStableJson(b);}
// V974: ghi lại mỗi lần lưu danh sách chuyến/thông báo gửi bao nhiêu mục thay đổi, hoặc vì sao phải gửi cả danh sách.
function scfLogCollectionDelta(key,info){
  if(typeof window==='undefined')return;
  const rows=Array.isArray(window.__SCF_DELTA_LOG)?window.__SCF_DELTA_LOG:[];
  window.__SCF_DELTA_LOG=[{key,at:new Date().toISOString(),...info},...rows].slice(0,20);
}
function scfCollectionDelta(value,baseValue,key=''){
  const fail=reason=>{scfLogCollectionDelta(key,{mode:'full',reason});return null;};
  if(!Array.isArray(value))return fail('Dữ liệu không phải danh sách');
  if(!Array.isArray(baseValue))return fail('Không có bản gốc để so sánh');
  const idOf=item=>String(item?.id||'').trim(),baseById=new Map(),seen=new Set(),changes=[];
  for(const item of baseValue){const id=idOf(item);if(!id)return fail('Bản gốc có mục không có mã');if(baseById.has(id))return fail('Bản gốc trùng mã '+id);baseById.set(id,item);}
  for(const item of value){
    const id=idOf(item);if(!id)return fail('Có mục không có mã');if(seen.has(id))return fail('Trùng mã '+id);seen.add(id);
    const base=baseById.get(id);if(!base||!scfSameSyncItem(base,item))changes.push({id,base:base||null,value:item});
  }
  for(const [id,base] of baseById)if(!seen.has(id))changes.push({id,base,value:null});
  // V973: không có thay đổi → [] (khỏi gửi cả danh sách); tới 3000 mục thay đổi vẫn gửi phần thay đổi (máy chủ nhận ≤3000).
  if(changes.length>3000)return fail('Quá 3000 mục thay đổi ('+changes.length+')');
  scfLogCollectionDelta(key,{mode:'delta',changes:changes.length,total:value.length});
  return changes;
}
let scfCollectionDeltaUnsupported=false;
async function serverSavePermittedCollection(key,value,expectedUpdatedAt='',baseValue,requestTimeoutMs=SCF_AUTH_REQUEST_TIMEOUT_MS){
  if(!sb)throw new Error('Chưa kết nối được máy chủ dữ liệu.');
  // V946: Thông báo cũng gửi phần thay đổi (cần máy chủ V946; máy chủ cũ tự quay về cách gửi toàn bộ).
  const changes=['scf_trips','scf_notifications'].includes(key)&&!scfCollectionDeltaUnsupported?scfCollectionDelta(value,baseValue,key):null;
  // V974: không chuyến nào thay đổi → không gửi gì lên máy chủ.
  if(changes&&!changes.length)return{value,updatedAt:String(expectedUpdatedAt||'')};
  if(changes&&changes.length){
    const{data,error}=await invokeScfAuth({body:{action:'save_permitted_collection',key,collectionDelta:{changes},enforceVersion:true,expectedUpdatedAt:String(expectedUpdatedAt||'')}},requestTimeoutMs);
    if(!error&&data?.ok&&data.delta===true){
      const saved=new Map((Array.isArray(data.items)?data.items:[]).map(item=>[String(item?.id||'').trim(),item]));
      const removed=new Set(changes.filter(change=>!change.value).map(change=>change.id));
      return{value:value.filter(item=>!removed.has(String(item?.id||'').trim())).map(item=>saved.get(String(item?.id||'').trim())||item),updatedAt:data.updatedAt||''};
    }
    if(!error&&data?.ok)return{value:data.value||value,updatedAt:data.updatedAt||''};
    if(!data?.conflict&&!data?.duplicateCode&&!data?.duplicateOrder){
      const failure=await scfServerSaveError(error,data,'Không đồng bộ được dữ liệu.');
      // Máy chủ chưa cập nhật V896: báo "Dữ liệu đồng bộ không hợp lệ" → gửi lại kiểu cũ.
      if(failure.status===400&&/Dữ liệu đồng bộ không hợp lệ/.test(String(failure.message||''))){scfCollectionDeltaUnsupported=true;return serverSavePermittedCollection(key,value,expectedUpdatedAt,baseValue,requestTimeoutMs);}
      throw failure;
    }
    return scfHandleCollectionSaveReply(data,error,value);
  }
  const{data,error}=await invokeScfAuth({
    body:{action:'save_permitted_collection',key:String(key||''),value:value===undefined?null:value,baseValue:baseValue===undefined?undefined:baseValue,enforceVersion:true,expectedUpdatedAt:String(expectedUpdatedAt||'')}
  },requestTimeoutMs);
  return scfHandleCollectionSaveReply(data,error,value);
}
async function scfHandleCollectionSaveReply(data,error,value){
  if(data?.conflict){
    const ids=Array.isArray(data.conflictIds)&&data.conflictIds.length?' Các mã đang bị sửa đồng thời: '+data.conflictIds.join(', ')+'.':'';
    const conflict=new Error('Dữ liệu trên máy chủ vừa thay đổi'+(data.actorName?' bởi '+data.actorName:'')+'. Thay đổi trên máy này vẫn được giữ để kiểm tra.'+ids);
    conflict.code='SCF_WRITE_CONFLICT';conflict.conflictIds=Array.isArray(data.conflictIds)?data.conflictIds:[];throw conflict;
  }
  if(data?.duplicateCode){
    const duplicate=new Error(data.error||'Mã đơn hàng bị trùng. Vui lòng nhập lại mã khác.');
    duplicate.code='SCF_DUPLICATE_ORDER_CODE';throw duplicate;
  }
  if(data?.duplicateOrder){
    const duplicate=new Error(data.error||'Đơn hàng này đã tồn tại trên máy chủ.');
    duplicate.code='SCF_DUPLICATE_DELIVERY_ORDER';throw duplicate;
  }
  if(error||!data?.ok)throw await scfServerSaveError(error,data,'Không đồng bộ được dữ liệu.');
  return{value:data.value||value,updatedAt:data.updatedAt||''};
}

async function serverPatchPermittedCollection(key,patches,expectedUpdatedAt='',requestTimeoutMs=SCF_AUTH_REQUEST_TIMEOUT_MS){
  if(!sb)throw new Error('Chưa kết nối được máy chủ dữ liệu.');
  const{data,error}=await invokeScfAuth({
    body:{action:'patch_permitted_collection',key:String(key||''),patches:Array.isArray(patches)?patches:[],enforceVersion:true,expectedUpdatedAt:String(expectedUpdatedAt||'')}
  },requestTimeoutMs);
  if(data?.conflict){
    const conflict=new Error('Dữ liệu trên máy chủ vừa thay đổi. App sẽ tự đồng bộ lại thay đổi này.');
    conflict.code='SCF_WRITE_CONFLICT';throw conflict;
  }
  if(data?.duplicateOrder){
    const duplicate=new Error(data.error||'Đơn hàng này đã tồn tại trên máy chủ.');
    duplicate.code='SCF_DUPLICATE_DELIVERY_ORDER';throw duplicate;
  }
  if(error||!data?.ok)throw await scfServerSaveError(error,data,'Không đồng bộ được thay đổi của đơn hàng.');
  return{items:Array.isArray(data.items)?data.items:[],updatedAt:data.updatedAt||'',patched:true};
}
async function serverSaveOrderMutationBatch(mutations,returnValue,requestTimeoutMs=SCF_AUTH_REQUEST_TIMEOUT_MS){
  if(!sb)throw new Error('Chưa kết nối được máy chủ dữ liệu.');
  for(let attempt=0;attempt<3;attempt++){
    const{data,error}=await invokeScfAuth({body:{action:'save_permitted_collection',key:'scf_orders',orderMutations:mutations,returnValue:!!returnValue,enforceVersion:true}},requestTimeoutMs);
    if(data?.conflict&&attempt<2)continue;
    if(data?.conflict){const failure=new Error('Máy chủ đang có thay đổi. Các đơn vẫn được giữ để đồng bộ lại.');failure.code='SCF_WRITE_CONFLICT';throw failure;}
    // Keep the queue on every rejection: earlier batches may already be saved.
    if(error||!data?.ok)throw await scfServerSaveError(error,data,'Chưa lưu được đợt đơn hàng. Dữ liệu vẫn đang chờ đồng bộ.');
    return{value:data.value,updatedAt:data.updatedAt||''};
  }
}

// V948: options.lite = chỉ số đếm + chỉ số nhanh (dải cảnh báo); options.since = từ thời điểm (ISO).
async function serverLoadSupabaseUsage(options={}){
  if(!sb)throw new Error('Chưa kết nối được máy chủ báo cáo dung lượng.');
  const{data,error}=await invokeScfAuth({body:{action:'load_supabase_usage',...(options.lite?{lite:true}:{}),...(options.since?{since:String(options.since)}:{})}});
  if(error||!data?.ok||!data?.usage)throw new Error(await serverFunctionErrorMessage(error,data,'Không tải được dung lượng Supabase.'));
  return data.usage;
}

async function serverSaveSupabaseUsageSettings(settings){
  if(!sb)throw new Error('Chưa kết nối được máy chủ báo cáo dung lượng.');
  const{data,error}=await invokeScfAuth({body:{action:'load_supabase_usage',operation:'save_settings',settings}});
  if(error||!data?.ok)throw new Error(await serverFunctionErrorMessage(error,data,'Chưa lưu được cài đặt hạn mức Supabase.'));
  return data.settings;
}

async function serverChangePassword(employeeId,currentPassword,newPassword,adminReset=false){
  if(!sb)throw new Error('Chưa kết nối được máy chủ đổi mật khẩu.');
  const{data,error}=await invokeScfAuth({
    body:{action:'change_password',employeeId:String(employeeId||''),currentPassword:String(currentPassword||''),newPassword:String(newPassword||''),adminReset:!!adminReset}
  });
  if(error||!data?.ok)throw new Error(await serverFunctionErrorMessage(error,data,'Không đổi được mật khẩu.'));
  return data;
}

async function requestAdminPasswordReset(username){
  if(!sb)throw new Error('Chưa kết nối được máy chủ khôi phục mật khẩu.');
  const{data,error}=await invokeScfAuth({
    body:{action:'request_admin_reset',username:String(username||'').trim()}
  });
  if(error)throw new Error(await serverFunctionErrorMessage(error,data,'Không thể gửi mã khôi phục.'));
  if(!data?.ok)throw new Error(data?.error||'Không thể gửi mã khôi phục.');
  return data;
}

async function confirmAdminPasswordReset(username,code,newPassword){
  if(!sb)throw new Error('Chưa kết nối được máy chủ khôi phục mật khẩu.');
  const{data,error}=await invokeScfAuth({
    body:{action:'confirm_admin_reset',username:String(username||'').trim(),code:String(code||'').trim(),newPassword:String(newPassword||'')}
  });
  if(error)throw new Error(await serverFunctionErrorMessage(error,data,'Không thể đặt lại mật khẩu.'));
  if(!data?.ok)throw new Error(data?.error||'Không thể đặt lại mật khẩu.');
  return data;
}
