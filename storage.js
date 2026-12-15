const SUPA_URL='https://ufhujngdhafcjyncslja.supabase.co';
const SUPA_KEY='sb_publishable_np2Cvhg6LaBFjx3MKeaCLw_E7UigTyP';
const SUPA_PHOTO_BUCKET='delivery-photos';
const SUPA_PHOTO_SIGNED_URL_TTL=60*60*24*7;
function storagePhotoPathFromUrl(value){
  try{
    const url=new URL(String(value||''));
    const markers=['/storage/v1/object/public/'+SUPA_PHOTO_BUCKET+'/','/storage/v1/object/sign/'+SUPA_PHOTO_BUCKET+'/'];
    const marker=markers.find(item=>url.pathname.includes(item));
    if(!marker)return '';
    return decodeURIComponent(url.pathname.slice(url.pathname.indexOf(marker)+marker.length));
  }catch{return '';}
}
async function createPrivatePhotoUrl(path){
  if(!sb||!path)return '';
  const{data,error}=await sb.storage.from(SUPA_PHOTO_BUCKET).createSignedUrl(path,SUPA_PHOTO_SIGNED_URL_TTL);
  if(error)throw error;
  return data?.signedUrl||'';
}
// Tự phục hồi URL public cũ và URL có chữ ký đã hết hạn khi bucket chuyển sang private.
document.addEventListener('error',async event=>{
  const image=event.target;
  if(!(image instanceof HTMLImageElement)||image.dataset.scfPhotoRefreshing==='1')return;
  const path=storagePhotoPathFromUrl(image.currentSrc||image.src);
  if(!path)return;
  image.dataset.scfPhotoRefreshing='1';
  try{const signedUrl=await createPrivatePhotoUrl(path);if(signedUrl)image.src=signedUrl;}
  catch(error){console.warn('Không làm mới được đường dẫn ảnh bảo mật:',error?.message||error);}
  finally{delete image.dataset.scfPhotoRefreshing;}
},true);
const W_LAT=21.5303,W_LON=105.8739,W_CITY='Sông Công, Thái Nguyên';

/* ─── Supabase ─── */
function scfDeviceId(){
  const key='scf_device_id_v1';
  try{let value=localStorage.getItem(key);if(!value){value=crypto.randomUUID?.()||('dev-'+Date.now().toString(36)+Math.random().toString(36).slice(2));localStorage.setItem(key,value);}return value;}catch{return 'device-unavailable';}
}
function scfDeviceLabel(){
  const ua=String(navigator.userAgent||'');
  const browser=ua.includes('Edg/')?'Edge':ua.includes('Chrome/')?'Chrome':ua.includes('Firefox/')?'Firefox':ua.includes('Safari/')?'Safari':'Trình duyệt';
  const system=ua.includes('Windows')?'Windows':ua.includes('Android')?'Android':/iPhone|iPad/.test(ua)?'iPhone/iPad':ua.includes('Mac OS')?'macOS':'Thiết bị';
  return system+' · '+browser;
}
function scfDeviceType(){
  const ua=String(navigator.userAgent||'');
  const mobileHint=navigator.userAgentData&&typeof navigator.userAgentData.mobile==='boolean'?navigator.userAgentData.mobile:null;
  const ipadDesktopMode=/Macintosh|Mac OS/i.test(ua)&&Number(navigator.maxTouchPoints||0)>1;
  return mobileHint===true||ipadDesktopMode||/Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(ua)?'mobile':'desktop';
}
window.scfDeviceId=scfDeviceId;window.scfDeviceLabel=scfDeviceLabel;window.scfDeviceType=scfDeviceType;
let sb=null;
// Chỉ dùng header thiết bị đã được Edge Function cũ cho phép. Loại thiết bị
// được gửi trong body lúc đăng nhập; như vậy web mới vẫn đăng nhập được trong
// khoảng thời gian máy chủ chưa kịp triển khai bản Edge Function mới.
try{sb=window.supabase.createClient(SUPA_URL,SUPA_KEY,{global:{headers:{'x-scf-device-id':scfDeviceId()}}});}catch(e){}
const DB_REMOTE_TIMEOUT_MS=10000;
const DB_REMOTE_MAX_TIMEOUT_MS=30000;
// Gom các thay đổi rất ngắn để tránh gửi cả danh sách nhiều lần khi người dùng
// vừa lưu đơn; vẫn đủ thời gian gom các trường được cập nhật liên tiếp.
const SCF_SYNC_DEBOUNCE_MS=120;
const SCF_SYNC_QUEUE_KEY='scf_sync_queue_v1';
const SCF_SYNC_METRICS_KEY='scf_sync_metrics_v1';
const SCF_SYNC_LABELS={
  scf_production_recipes:'Định mức sản xuất',
  scf_employees:'Nhân viên SCFOOD',scf_privileged_employees:'Admin & Ban Giám Đốc',scf_orders:'Đơn giao hàng',scf_trips:'Chuyến giao hàng',scf_attendance:'Chấm công',
  scf_advances:'Ứng lương',scf_rewards:'Thưởng phạt',scf_employee_errors:'Lỗi nhân viên',scf_employee_uniforms:'Cấp đồng phục',scf_leaves:'Nghỉ phép',scf_finance_entries:'Dòng tiền',
  scf_finance_debts:'Công nợ',scf_finance_openings:'Số dư đầu kỳ',scf_internal_messages:'Tin nhắn nội bộ',scf_tasks:'Giao việc',scf_notifications:'Thông báo',
  scf_customers:'Khách hàng',scf_products:'Sản phẩm',scf_materials:'Nguyên vật liệu',scf_quotes:'Báo giá',scf_ncc_goods:'Nhà cung cấp hàng hóa',scf_goods_purchases:'Đơn mua hàng hóa',scf_fuelpurchases:'Đơn mua xăng dầu',scf_work_rules:'Quy tắc chấm công',scf_attendance_requests:'Đơn giải trình chấm công',scf_work_schedules:'Lịch ca',scf_attendance_closings:'Chốt bảng công'
};
let scfMemorySyncQueue={};
let scfMemorySyncQueueReady=false;
let scfQueuePersistHandle=null;
let scfLastSyncErrorNotice={message:'',at:0};
const SCF_SENSITIVE_KEYS=new Set([
  'scf_employees','scf_privileged_employees','scf_orders','scf_trips','scf_attendance','scf_advances','scf_rewards','scf_employee_errors','scf_leaves',
  'scf_finance_entries','scf_finance_debts','scf_finance_openings','scf_internal_messages','scf_tasks','scf_notifications','scf_work_rules','scf_attendance_requests','scf_work_schedules','scf_attendance_closings'
]);
// Khi bật xác thực máy chủ, không cho trình duyệt ghi trực tiếp các collection
// nghiệp vụ. Edge Function sẽ đối chiếu quyền trang và mức r/rw/rwd của nhân viên.
const SCF_EDGE_WRITE_KEYS=new Set([
  'scf_attp_process',
  'scf_attp_standards',
  'scf_attp_daily',
  'scf_attp_legal',
  'scf_company','scf_materials','scf_assets','scf_garages','scf_prodcats','scf_products',
  'scf_prod_shifts','scf_prod_shift_rules','scf_areas','scf_customers','scf_workcats','scf_depts',
  'scf_permission_profiles','scf_tasks','scf_nccs','scf_ncc_goods','scf_purchases','scf_goods_purchases',
  'scf_fuelpurchases','scf_material_month_openings','scf_shifts','scf_quotes','scf_orders','scf_trips',
  'scf_production_recipes','scf_prodorders','scf_prod_actuals','scf_stock','scf_attendance','scf_advances','scf_rewards',
  'scf_employee_errors','scf_employee_uniforms','scf_leaves','scf_ui_settings','scf_print_template_settings',
  'scf_finance_entries','scf_finance_debts','scf_finance_openings','scf_company_news',
  'scf_internal_messages','scf_notifications','scf_delivery_rules','scf_process_posts_accounting',
  'scf_process_posts_bun','scf_process_posts_pho','scf_process_posts_banhcuon','scf_print_jobs',
  'scf_maint_vehicle','scf_maint_machine','scf_powdersales','scf_work_rules','scf_attendance_requests','scf_work_schedules','scf_attendance_closings'
]);
function serverAuthEnabled(){return typeof SCF_SERVER_AUTH_ENABLED!=='undefined'&&SCF_SERVER_AUTH_ENABLED;}
function localCacheKey(key){return 'scf_'+String(key||'').replace('scf_','');}
function allowPersistentLocalCache(key){return !serverAuthEnabled()||!SCF_SENSITIVE_KEYS.has(key);}
function readSyncQueue(){
  if(scfMemorySyncQueueReady)return {...scfMemorySyncQueue};
  try{scfMemorySyncQueue=JSON.parse(sessionStorage.getItem(SCF_SYNC_QUEUE_KEY)||'{}')||{};}catch{scfMemorySyncQueue={};}
  scfMemorySyncQueueReady=true;return {...scfMemorySyncQueue};
}
function persistSyncQueueNow(){
  scfQueuePersistHandle=null;
  try{sessionStorage.setItem(SCF_SYNC_QUEUE_KEY,JSON.stringify(scfMemorySyncQueue));}catch(e){console.warn('Sync queue only kept in memory:',e.message);}
}
function scheduleSyncQueuePersistence(){
  if(scfQueuePersistHandle!==null)return;
  if(typeof requestIdleCallback==='function')scfQueuePersistHandle=requestIdleCallback(persistSyncQueueNow,{timeout:500});
  else scfQueuePersistHandle=setTimeout(persistSyncQueueNow,50);
}
function writeSyncQueue(queue){
  scfMemorySyncQueue={...queue};scfMemorySyncQueueReady=true;
  scheduleSyncQueuePersistence();
  return Object.keys(queue).length;
}
window.addEventListener('pagehide',persistSyncQueueNow);
let scfSyncedIdleTimer=null;
function setSyncState(status,detail=''){
  if(scfSyncedIdleTimer){clearTimeout(scfSyncedIdleTimer);scfSyncedIdleTimer=null;}
  const pending=Object.keys(readSyncQueue()).length;
  if(pending&&(status==='idle'||status==='synced')){
    status='error';
    detail=detail||('Còn '+pending+' nhóm dữ liệu chờ đồng bộ');
  }
  window.__SCF_SYNC_STATE={status,detail,pending,updatedAt:new Date().toISOString()};
  window.dispatchEvent(new CustomEvent('scf-sync-state',{detail:window.__SCF_SYNC_STATE}));
  if(status==='synced'&&!pending)scfSyncedIdleTimer=setTimeout(()=>{
    scfSyncedIdleTimer=null;
    if(window.__SCF_SYNC_STATE?.status==='synced'&&!Object.keys(readSyncQueue()).length)setSyncState(navigator.onLine?'idle':'offline');
  },5000);
}
function syncCollectionLabel(key){return SCF_SYNC_LABELS[key]||String(key||'').replace(/^scf_/,'').replaceAll('_',' ');}
function duplicateItemGroups(value){
  if(!Array.isArray(value))return [];
  const groups=new Map();
  value.forEach(item=>{const id=String(item?.id||'').trim();if(id)groups.set(id,[...(groups.get(id)||[]),item]);});
  return [...groups.entries()].filter(([,items])=>items.length>1).map(([id,items])=>({id,items}));
}
function syncOrderActor(order){
  const history=Array.isArray(order?.orderHistory)?order.orderHistory:[];
  return order?.updatedBy||order?.createdBy||history[history.length-1]?.by||'không rõ người tạo/cập nhật';
}
function duplicateOrderMessage(groups){
  const details=groups.slice(0,3).map(group=>{
    const records=group.items.slice(0,3).map((order,index)=>(index+1)+') ngày '+(order?.deliveryDate||'chưa có')+', địa điểm '+(order?.pointName||order?.address||order?.customer||'chưa có')+', người tạo/cập nhật '+syncOrderActor(order));
    return 'mã đơn hàng '+group.id+' bị trùng: '+records.join('; ');
  });
  return details.join(' | ')+(groups.length>3?' | …':'' );
}
function syncErrorMessage(key,error,value){
  const reason=String(error?.message||error||'Không đồng bộ được dữ liệu');
  const groups=/mã bị trùng/i.test(reason)?duplicateItemGroups(value):[];
  if(key==='scf_orders'&&groups.length)return syncCollectionLabel(key)+': '+duplicateOrderMessage(groups);
  const ids=groups.map(group=>group.id);
  return syncCollectionLabel(key)+': '+(ids.length?'trùng mã '+ids.slice(0,5).join(', ')+(ids.length>5?'…':''):reason);
}
// V874: Công nợ là dữ liệu tính lại được (kế toán duyệt chuyến sẽ tạo lại). Máy chủ từ chối
// vì tài khoản không có quyền thì bỏ khỏi hàng chờ, không giữ lại làm kẹt các thay đổi khác.
function scfDropForbiddenRebuildableWrite(key,error,queuedAt){
  if(key!=='scf_finance_debts'||Number(error?.status)!==403)return false;
  removeQueuedWrite(key,queuedAt||'');window.__SCF_COLLECTION_SYNC_RESULTS=window.__SCF_COLLECTION_SYNC_RESULTS||{};
  window.__SCF_COLLECTION_SYNC_RESULTS[key]={status:'rejected',updatedAt:queuedAt||'',message:error?.message||''};
  console.warn('Bỏ thay đổi công nợ không có quyền ghi:',error?.message||error);return true;
}
function reportSyncError(key,error,value){
  const message=syncErrorMessage(key,error,value);setSyncState('error',message);
  const noticeKey=message.replace(/(?:Mã kiểm tra:|— mã)\s*[a-zA-Z0-9_-]+/gi,'Mã kiểm tra');
  const now=Date.now();
  if(window.showToast&&(scfLastSyncErrorNotice.message!==noticeKey||now-scfLastSyncErrorNotice.at>60000)){
    scfLastSyncErrorNotice={message:noticeKey,at:now};window.showToast(message,'error',12000);
  }
  if(key!=='scf_notifications'){
    let hash=0;for(let i=0;i<noticeKey.length;i++)hash=((hash<<5)-hash+noticeKey.charCodeAt(i))|0;
    const detail={key,message,actorId:String(window.__SCF_ACCESS_CONTEXT?.employeeId||''),fingerprint:'sync-'+key+'-'+Math.abs(hash)};
    window.__SCF_LAST_SYNC_ERROR=detail;
    window.dispatchEvent(new CustomEvent('scf-sync-error-notification',{detail}));
  }
}
function syncPayloadBytes(value){try{return new Blob([JSON.stringify(value??null)]).size;}catch{return 0;}}
function remoteTimeoutFor(value){
  // A small order patch still verifies a session and writes a database row.
  // Its deadline must not shrink to ~11s just because its JSON is small.
  const minimum=value?.key==='scf_orders'&&Array.isArray(value?.patches)?DB_REMOTE_MAX_TIMEOUT_MS:DB_REMOTE_TIMEOUT_MS;
  return Math.min(DB_REMOTE_MAX_TIMEOUT_MS,minimum+Math.ceil(syncPayloadBytes(value)/65536)*750);
}
function readSyncMetrics(){try{const value=JSON.parse(localStorage.getItem(SCF_SYNC_METRICS_KEY)||'[]');return Array.isArray(value)?value:[];}catch{return[];}}
function recordSyncMetric(key,mode,payload,startedAt,ok,error){
  const rows=readSyncMetrics();rows.unshift({key,mode,bytes:syncPayloadBytes(payload),durationMs:Math.max(0,Math.round(performance.now()-startedAt)),ok:!!ok,at:new Date().toISOString(),...(error?{code:String(error.code||'SCF_SYNC_ERROR'),conflictIds:Array.isArray(error.conflictIds)?error.conflictIds.slice(0,10):[]}:{} )});
  try{localStorage.setItem(SCF_SYNC_METRICS_KEY,JSON.stringify(rows.slice(0,30)));}catch{}
}
async function measuredCollectionSave(key,mode,payload,task){
  const startedAt=performance.now();
  try{const result=await task();recordSyncMetric(key,mode,payload,startedAt,true);return result;}
  catch(error){recordSyncMetric(key,mode,payload,startedAt,false,error);throw error;}
}
function mergeRecordPatches(previous,next){
  const merged=new Map();
  for(const patch of previous||[])merged.set(String(patch.id),patch);
  for(const patch of next||[]){
    const id=String(patch.id),old=merged.get(id),base=old?.base||patch.base,value=patch.value;
    if(JSON.stringify(base)===JSON.stringify(value))merged.delete(id);else merged.set(id,{id,base,value});
  }
  return[...merged.values()];
}
function collectionRecordPatches(previous,next){
  if(!Array.isArray(previous)||!Array.isArray(next)||previous.length!==next.length)return null;
  const previousMap=new Map();
  for(const item of previous){const id=String(item?.id||'').trim();if(!id||previousMap.has(id))return null;previousMap.set(id,item);}
  const patches=[];
  for(const item of next){const id=String(item?.id||'').trim(),base=previousMap.get(id);if(!id||!base)return null;if(base===item)continue;if(JSON.stringify(base)!==JSON.stringify(item))patches.push({id,base:syncSnapshot(base),value:syncSnapshot(item)});}
  if(patches.length>25)return null;
  // Patch tối đa 25 bản ghi luôn phù hợp hơn việc JSON hóa và gửi lại toàn bộ
  // danh sách đơn; tránh stringify mảng lớn ngay trong thao tác nhập liệu.
  return patches;
}
let scfLastQueueStamp=0;
function queueRemoteWrite(key,value,options={}){
  const queue=readSyncQueue();
  scfLastQueueStamp=Math.max(Date.now(),scfLastQueueStamp+1);
  const updatedAt=options.updatedAt||new Date(scfLastQueueStamp).toISOString();
  const previous=queue[key];
  const expectedUpdatedAt=previous?.expectedUpdatedAt??String(scfRemoteVersions.get(key)||'');
  // Không được đổi một lần lưu toàn bộ đang chờ thành patch, vì lần lưu toàn
  // bộ có thể chứa đơn vừa thêm/xóa mà patch kế tiếp không mang theo.
  const patches=Array.isArray(options.patches)&&(!previous||Array.isArray(previous.patches))?mergeRecordPatches(previous?.patches,options.patches):null;
  const usePatches=key==='scf_orders'&&patches?.length&&patches.length<=25;
  const baseValue=usePatches?undefined:(Object.prototype.hasOwnProperty.call(previous||{},'baseValue')?previous.baseValue:syncSnapshot(scfRemoteSnapshots.get(key)));
  queue[key]={value,updatedAt,expectedUpdatedAt,...(baseValue===undefined?{}:{baseValue}),...(usePatches?{patches}:{}),bytes:syncPayloadBytes(usePatches?patches:value),attempts:Number(options.attempts)||0,mode:options.mode||''};
  writeSyncQueue(queue);
  window.__SCF_COLLECTION_SYNC_RESULTS=window.__SCF_COLLECTION_SYNC_RESULTS||{};
  window.__SCF_COLLECTION_SYNC_RESULTS[key]={status:'pending',updatedAt};
  setSyncState(options.syncing?'syncing':(navigator.onLine?'error':'offline'),options.detail||(options.syncing?'Đang gộp thay đổi để đồng bộ':'Thay đổi đang chờ đồng bộ'));
  return updatedAt;
}
// V1021: xung đột chỉ gồm chuyến/đơn cũ (quá 7 ngày, không có trong bản gốc của hàng chờ) = bản app tự tính lại
// trên dữ liệu kho lưu (bản V1017–V1020), người dùng không sửa. Giữ bản máy chủ: bỏ các mã đó khỏi hàng chờ rồi gửi lại.
function scfHealArchiveConflict(key,token,error){
  if(!SCF_ARCHIVE_KEYS[key])return false;
  const ids=[...new Set((Array.isArray(error?.conflictIds)?error.conflictIds:[]).map(String).filter(Boolean))];if(!ids.length)return false;
  const queue=readSyncQueue(),item=queue[key];if(!item||item.updatedAt!==token||!Array.isArray(item.value))return false;
  const base=Object.prototype.hasOwnProperty.call(item,'baseValue')?item.baseValue:scfRemoteSnapshots.get(key);
  const baseIds=new Set((Array.isArray(base)?base:[]).map(x=>String(x?.id||'')));
  const d=new Date();d.setDate(d.getDate()-7);
  const cut=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const byId=new Map(item.value.map(x=>[String(x?.id||''),x]));
  const old=ids.every(id=>{const x=byId.get(id),day=scfArchiveIso(x?.deliveryDate);return !!x&&!baseIds.has(id)&&!!day&&day<cut;});
  if(!old)return false;
  const drop=new Set(ids);
  queue[key]={...item,value:item.value.filter(x=>!drop.has(String(x?.id||''))),...(Array.isArray(item.patches)?{patches:item.patches.filter(p=>!drop.has(String(p?.id||'')))}:{}),attempts:0};
  writeSyncQueue(queue);
  console.warn('V1021: giữ bản máy chủ cho',ids.length,'mục cũ ('+key+'):',ids.join(', '));
  return true;
}
function removeQueuedWrite(key,updatedAt=''){
  const queue=readSyncQueue();
  if(updatedAt&&queue[key]?.updatedAt!==updatedAt)return false;
  delete queue[key];writeSyncQueue(queue);return true;
}
function scfRememberSyncFailure(key,writeToken,error){
  const queue=readSyncQueue();if(queue[key]?.updatedAt!==writeToken)return;
  queue[key]={...queue[key],attempts:(Number(queue[key].attempts)||0)+1,lastError:{code:String(error?.code||'SCF_SYNC_ERROR'),message:String(error?.message||'Không đồng bộ được dữ liệu'),conflictIds:Array.isArray(error?.conflictIds)?error.conflictIds.slice(0,10):[]}};
  writeSyncQueue(queue);
}
window.scfClearSensitiveLocalData=function(){
  SCF_SENSITIVE_KEYS.forEach(key=>{try{localStorage.removeItem(localCacheKey(key));}catch{}});
  scfMemorySyncQueue={};
  scfMemorySyncQueueReady=true;
  try{sessionStorage.removeItem(SCF_SYNC_QUEUE_KEY);}catch{}
  delete window.__SCF_LAST_SYNC_ERROR;
  delete window.__SCF_COLLECTION_SYNC_RESULTS;
  delete window.__SCF_CONFIRMED_INVOICES;
  delete window.__SCF_AUTH_DIAGNOSTICS;
  delete window.__SCF_FUEL_SYNC_CONFLICT;
  delete window.__SCF_ACCESS_CONTEXT;
  try{sessionStorage.removeItem('scf_auth_diagnostics');}catch{}
  try{localStorage.removeItem(SCF_SYNC_METRICS_KEY);}catch{}
  scfLastSyncErrorNotice={message:'',at:0};
  setSyncState(navigator.onLine?'idle':'offline');
};
window.scfGetSyncState=function(){return window.__SCF_SYNC_STATE||{status:navigator.onLine?'idle':'offline',pending:0};};
window.scfProductionConfigurationPending=function(){
  const queue=readSyncQueue();return ['scf_shifts','scf_prod_shifts','scf_prod_shift_rules','scf_customers'].some(key=>!!queue[key]);
};
window.scfOrderAutomationPending=function(){
  const queue=readSyncQueue();return !!(queue.scf_orders||queue.scf_trips)||window.scfProductionConfigurationPending();
};
window.scfGetSyncReport=function(){
  const queue=readSyncQueue();
  const metrics=readSyncMetrics();
  const labels={
    scf_employees:'Nhân viên SCFOOD',scf_privileged_employees:'Admin & Ban Giám Đốc',scf_orders:'Đơn giao hàng',scf_trips:'Chuyến giao hàng',scf_attendance:'Chấm công',
    scf_advances:'Ứng lương',scf_rewards:'Thưởng phạt',scf_employee_errors:'Lỗi nhân viên',scf_employee_uniforms:'Cấp đồng phục',scf_leaves:'Nghỉ phép',scf_finance_entries:'Dòng tiền',
    scf_finance_debts:'Công nợ',scf_finance_openings:'Số dư đầu kỳ',scf_internal_messages:'Tin nhắn nội bộ',scf_tasks:'Giao việc',scf_notifications:'Thông báo',
    scf_customers:'Khách hàng',scf_products:'Sản phẩm',scf_materials:'Nguyên vật liệu',scf_quotes:'Báo giá',
    scf_ncc_goods:'Nhà cung cấp hàng hóa',scf_goods_purchases:'Đơn mua hàng hóa',scf_fuelpurchases:'Đơn mua xăng dầu'
  };
  return {
    ...window.scfGetSyncState(),
    online:navigator.onLine,
    serverReady:!!sb,
    metrics,
    items:Object.entries(queue).map(([key,item])=>({key,label:labels[key]||key.replace(/^scf_/,'').replaceAll('_',' '),updatedAt:item?.updatedAt||'',bytes:Number(item?.bytes)||syncPayloadBytes(item?.patches||item?.value),recordCount:Array.isArray(item?.patches)?item.patches.length:(Array.isArray(item?.value)?item.value.length:(item?.value&&typeof item.value==='object'?Object.keys(item.value).length:1)),attempts:Number(item?.attempts)||0,mode:item?.patches?'patch':(item?.mode||'full'),errorMessage:item?.lastError?.message||'',errorCode:item?.lastError?.code||''}))
  };
};
function scfSyncPatchSummary(patches){
  return (Array.isArray(patches)?patches:[]).map(patch=>{
    const before=patch.base||patch.expected||{},after=patch.value||{};
    const changed=(a,b)=>[...new Set([...Object.keys(a),...Object.keys(b)])].filter(key=>JSON.stringify(a[key])!==JSON.stringify(b[key]));
    return {id:String(patch.id||''),fields:changed(before,after),lines:(after.lines||[]).flatMap((line,index)=>{
      const old=(before.lines||[]).find(item=>line.id&&item.id===line.id)||(!line.id?(before.lines||[])[index]:null)||{};
      const fields=changed(old,line);return fields.length?[{id:String(line.id||''),index,fields}]:[];
    })};
  });
}
function scfBuildSyncDiagnostics(){
  const report=window.scfGetSyncReport?.()||{},actorId=String(window.__SCF_ACCESS_CONTEXT?.employeeId||'');
  const entries=(window.__SCF_AUTH_DIAGNOSTICS||[]).filter(entry=>!entry.actorId||String(entry.actorId)===actorId).map(entry=>({
    id:entry.id,stage:entry.stage,ms:entry.ms,status:entry.status,outcome:entry.outcome,at:entry.at,...(entry.sentBytes?{sentBytes:entry.sentBytes,packedBytes:entry.packedBytes||0}:{}),
    server:entry.server?{ms:entry.server.ms,steps:(entry.server.steps||[]).map(step=>({stage:step.stage,ms:step.ms,ok:step.ok,code:step.code}))}:undefined
  }));
  return {version:typeof SCF_BUILD_VERSION==='undefined'?'':SCF_BUILD_VERSION,createdAt:new Date().toISOString(),accountId:actorId,
    connection:{online:!!navigator.onLine,status:report.status,pending:report.pending},
    queue:(report.items||[]).map(item=>({key:item.key,mode:item.mode,updatedAt:item.updatedAt,bytes:item.bytes,recordCount:item.recordCount,attempts:item.attempts,changes:scfSyncPatchSummary(readSyncQueue()[item.key]?.patches)})),
    deltas:(Array.isArray(window.__SCF_DELTA_LOG)?window.__SCF_DELTA_LOG:[]).slice(0,10),
    metrics:(report.metrics||[]).map(item=>({key:item.key,mode:item.mode,bytes:item.bytes,durationMs:item.durationMs,ok:item.ok,at:item.at,code:item.code,conflictIds:item.conflictIds})),requests:entries};
}
window.scfDownloadSyncDiagnostics=function(){
  const url=URL.createObjectURL(new Blob([JSON.stringify(scfBuildSyncDiagnostics(),null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='SCFOOD-kiem-tra-dong-bo.json';
  document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
function withRemoteTimeout(promise,ms=DB_REMOTE_TIMEOUT_MS){
  let timer;
  const timeout=new Promise((_,reject)=>{
    timer=setTimeout(()=>{const error=new Error('Supabase timeout');error.code='SCF_REMOTE_TIMEOUT';reject(error);},ms);
  });
  return Promise.race([Promise.resolve(promise),timeout]).finally(()=>clearTimeout(timer));
}
function useLS(key,init){
  const[v,sv]=useState(()=>{try{const s=localStorage.getItem(key);return s?JSON.parse(s):init}catch{return init}});
  useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(v))}catch{}},[key,v]);
  return[v,sv];
}
function openNativeDatePicker(el){
  if(!el||el.type!=='date'||el.disabled||el.readOnly||el.dataset.noAutoPicker==='1') return;
  try{ if(typeof el.showPicker==='function') el.showPicker(); }catch{}
}
document.addEventListener('focusin',e=>{
  const el=e.target;
  if(el&&el.matches&&el.matches('input[type="date"]')) openNativeDatePicker(el);
},true);
document.addEventListener('click',e=>{
  const el=e.target;
  if(el&&el.matches&&el.matches('input[type="date"]')) openNativeDatePicker(el);
},true);
document.addEventListener('keydown',e=>{
  const el=e.target;
  if(!el||!el.matches||!el.matches('input[type="date"]')) return;
  if(e.key==='Enter'||e.key==='ArrowDown'||e.key===' '){
    e.preventDefault();
    openNativeDatePicker(el);
  }
},true);
// Startup/page loads must fail visibly, never treat a network error as an empty
// editable collection. Keep the legacy offline fallback for older standalone tabs.
const scfLocalWrites=new Map();
const scfRemoteVersions=new Map();
const scfRemoteSnapshots=new Map();
// V1032: bản máy chủ lần tải gần nhất của đơn/chuyến + số thứ tự nhật ký → lần sau chỉ tải các mục đã đổi.
// Chỉ cập nhật khi TẢI (không khi lưu) nên luôn đúng bằng bản máy chủ tại mốc đó.
const scfDeltaBases=new Map();
const SCF_DELTA_KEYS=new Set(['scf_orders','scf_trips']);
function scfRebuildCollectionDelta(base,delta){
  if(!Array.isArray(base)||!delta||!Array.isArray(delta.ids)||!Array.isArray(delta.items))return null;
  const changed=new Map(),old=new Map();
  for(const item of delta.items){const id=String(item?.id||'');if(!id||changed.has(id))return null;changed.set(id,item);}
  for(const item of base){const id=String(item?.id||'');if(!id||old.has(id))return null;old.set(id,item);}
  const seen=new Set(),out=[];
  for(const raw of delta.ids){
    const id=String(raw??'');if(!id||seen.has(id))return null;seen.add(id);
    const item=changed.has(id)?changed.get(id):old.get(id);
    if(!item)return null; // mục mới vào khoảng xem / bản cũ thiếu → tải cả danh sách
    out.push(item);
  }
  return out;
}
async function scfLoadCollectionSmart(key){
  const actor=String(window.__SCF_ACCESS_CONTEXT?.employeeId||'');
  const base=SCF_DELTA_KEYS.has(key)?scfDeltaBases.get(key):null;
  const usable=base&&base.actor===actor&&Number.isSafeInteger(base.seq)&&Array.isArray(base.value);
  if(usable){
    const loaded=await serverLoadPermittedCollection(key,{since:base.seq});
    if(!loaded.delta)return loaded;
    const value=scfRebuildCollectionDelta(base.value,loaded.delta);
    // Sao chép để app không dùng chung đối tượng với bản gốc lưu trong máy (giống khi tải cả danh sách).
    if(value)return{value:syncSnapshot(value),updatedAt:loaded.updatedAt,changeSeq:loaded.changeSeq};
  }
  const loaded=await serverLoadPermittedCollection(key);
  return loaded.delta?{value:undefined,updatedAt:loaded.updatedAt}:loaded;
}
function scfRememberDeltaBase(key,loaded,snapshot){
  if(!SCF_DELTA_KEYS.has(key))return;
  if(loaded&&Number.isSafeInteger(loaded.changeSeq)&&Array.isArray(snapshot))scfDeltaBases.set(key,{seq:loaded.changeSeq,value:snapshot,actor:String(window.__SCF_ACCESS_CONTEXT?.employeeId||'')});
  else scfDeltaBases.delete(key);
}
window.scfAcceptWarehouseMergeReceipt=function(receipt){
  const update=(rows,changes,removed=[])=>{const ids=new Set(removed.map(String)),byId=new Map(changes.map(row=>[String(row.id),row]));return(rows||[]).filter(row=>!ids.has(String(row.id))).map(row=>{const id=String(row.id),next=byId.get(id);byId.delete(id);return next||row;}).concat([...byId.values()]);};
  scfRemoteSnapshots.set('scf_orders',update(scfRemoteSnapshots.get('scf_orders'),receipt.orders,receipt.removedIds));
  scfRemoteSnapshots.set('scf_trips',update(scfRemoteSnapshots.get('scf_trips'),[receipt.trip]));
  for(const key of ['scf_orders','scf_trips'])scfRemoteVersions.set(key,String(receipt.updatedAt||''));
};
// V876: lưu chuyến tự động chỉ gửi phần thay đổi so với bản máy chủ đã biết.
let scfAutoTripsPartialSupported=true;
function scfStableJson(value){
  if(Array.isArray(value))return '['+value.map(item=>item===undefined?'null':scfStableJson(item)).join(',')+']';
  if(value&&typeof value==='object')return '{'+Object.keys(value).filter(key=>value[key]!==undefined).sort().map(key=>JSON.stringify(key)+':'+scfStableJson(value[key])).join(',')+'}';
  return JSON.stringify(value)??'null';
}
function scfAutoTripDiff(base,next){
  const baseById=new Map((base||[]).map(trip=>[String(trip?.id||''),trip])),nextIds=new Set(),changed=[];
  for(const trip of next||[]){const id=String(trip?.id||'');nextIds.add(id);const old=baseById.get(id);if(!old||scfStableJson(old)!==scfStableJson(trip))changed.push(trip);}
  const removedIds=[...baseById.entries()].filter(([id,trip])=>id&&!nextIds.has(id)&&trip?.autoCreated).map(([id])=>id);
  return{changed,removedIds};
}
function scfApplyTripChanges(base,changes,removedIds){
  const removed=new Set((removedIds||[]).map(String)),byId=new Map((changes||[]).map(trip=>[String(trip?.id||''),trip]));
  return (base||[]).filter(trip=>!removed.has(String(trip?.id||''))).map(trip=>{const id=String(trip?.id||''),next=byId.get(id);byId.delete(id);return next||trip;}).concat([...byId.values()]);
}
async function scfSaveAutoTrips(val){
  const base=scfRemoteSnapshots.get('scf_trips'),baseVersion=String(scfRemoteVersions.get('scf_trips')||'');
  if(scfAutoTripsPartialSupported&&Array.isArray(base)&&base.length&&typeof serverSaveAutoTripsPartial==='function'){
    const diff=scfAutoTripDiff(base,val);
    if(!diff.changed.length&&!diff.removedIds.length)return{value:base,updatedAt:baseVersion};
    // Gửi ít nhưng máy chủ vẫn phải ghi cả danh sách chuyến: giữ đủ 30 giây.
    const timeoutMs=DB_REMOTE_MAX_TIMEOUT_MS;
    const result=await withRemoteTimeout(serverSaveAutoTripsPartial(diff.changed,diff.removedIds,timeoutMs),timeoutMs);
    if(!result?.unsupported){
      const value=scfApplyTripChanges(base,result.trips,result.removedIds);
      // Chỉ tin là bản đầy đủ khi máy chủ xác nhận không ai sửa xen giữa; nếu không, để trống phiên bản cho app tải lại.
      return{value,updatedAt:baseVersion&&result.previousUpdatedAt===baseVersion?result.updatedAt:''};
    }
    scfAutoTripsPartialSupported=false;
  }
  const timeoutMs=remoteTimeoutFor(val);
  const saved=await withRemoteTimeout(serverSaveAutoTrips(val,timeoutMs),timeoutMs);
  if(!Array.isArray(saved))throw new Error('Máy chủ chưa trả lại danh sách chuyến đã lưu.');
  return{value:saved,updatedAt:''};
}
function syncSnapshot(value){try{return JSON.parse(JSON.stringify(value))}catch{return value}}
function scfPublishMergedCollection(key,value,requested,writeToken){
  if((!Array.isArray(value)&&!(key==='scf_prod_actuals'&&value&&typeof value==='object'))||readSyncQueue()[key]?.updatedAt!==writeToken)return;
  if(JSON.stringify(value)===JSON.stringify(requested))return;
  scfLocalWrites.set(key,{value});
  window.dispatchEvent(new CustomEvent('scf-collection-reconciled',{detail:{key,value,writeToken}}));
}
async function dbGetRequired(key,def){
  if(!serverAuthEnabled())return dbGet(key,def);
  if(!sb)throw new Error('Chưa kết nối được máy chủ dữ liệu.');
  let pending=readSyncQueue()[key];
  // V876: bản gom chuyến tự động đang chờ gửi được tính lại từ đơn hàng sau khi tải; bỏ nó để tải bản máy chủ
  // (có bản gốc thì lần lưu sau chỉ gửi phần thay đổi, không gửi lại cả danh sách).
  if(pending&&key==='scf_trips'&&pending.mode==='auto-trips'&&!scfRemoteSnapshots.has(key)){removeQueuedWrite(key,pending.updatedAt||'');pending=null;}
  if(pending)return pending.value;
  if(SCF_EDGE_WRITE_KEYS.has(key)){
    const before=scfLocalWrites.get(key);
    try{
      setSyncState('syncing','Đang nhận '+syncCollectionLabel(key));
      const loaded=await scfLoadCollectionSmart(key);
      const latest=scfLocalWrites.get(key),queued=readSyncQueue()[key];
      if(queued)return queued.value;
      if(latest!==before)return latest.value;
      const value=loaded&&Object.prototype.hasOwnProperty.call(loaded,'value')&&loaded.value!==undefined?loaded.value:def;
      if(Array.isArray(def)&&!Array.isArray(value))throw new Error('Dữ liệu trả về không đúng định dạng.');
      scfRemoteVersions.set(key,String(loaded?.updatedAt||''));
      const snapshot=syncSnapshot(value);scfRemoteSnapshots.set(key,snapshot);scfRememberDeltaBase(key,loaded,snapshot);
      setSyncState('synced');return value;
    }catch(error){setSyncState('error','Không tải được '+syncCollectionLabel(key));throw new Error('Không tải được '+key+': '+(error.message||'Lỗi kết nối'));}
  }
  const before=scfLocalWrites.get(key);
  try{
    const{data,error}=await withRemoteTimeout(sb.from('kv_store').select('value,updated_at').eq('key',key).maybeSingle());
    if(error)throw error;
    // An edit made while this request was in flight wins over its old snapshot,
    // including an edit whose queued write has already finished.
    const latest=scfLocalWrites.get(key),queued=readSyncQueue()[key];
    if(queued)return queued.value;
    if(latest!==before)return latest.value;
    const value=data&&Object.prototype.hasOwnProperty.call(data,'value')?data.value:def;
    scfRemoteVersions.set(key,String(data?.updated_at||''));
    if(Array.isArray(value))scfRemoteSnapshots.set(key,syncSnapshot(value));
    if(Array.isArray(def)&&!Array.isArray(value))throw new Error('Dữ liệu trả về không đúng định dạng.');
    return value;
  }catch(error){
    setSyncState(navigator.onLine?'error':'offline','Không tải được '+key);
    throw new Error('Không tải được '+key+': '+(error.message||'Lỗi kết nối'));
  }
}
async function dbGetChangedKeys(keys){
  const wanted=[...new Set((keys||[]).map(String).filter(Boolean))];
  if(!wanted.length||!sb)return[];
  if(serverAuthEnabled()){
    const versions=await serverLoadPermittedCollectionVersions(wanted);
    return versions.filter(row=>String(row?.updatedAt||'')!==String(scfRemoteVersions.get(String(row?.key||''))||'')).map(row=>String(row.key));
  }
  const{data,error}=await withRemoteTimeout(sb.from('kv_store').select('key,updated_at').in('key',wanted),10000);
  if(error)throw error;
  return (data||[]).filter(row=>String(row?.updated_at||'')!==String(scfRemoteVersions.get(String(row?.key||''))||'')).map(row=>String(row.key));
}
async function dbGet(key,def){
  if(serverAuthEnabled()){
    if(!sb){setSyncState('error','Không kết nối được máy chủ');return def;}
    try{const{data}=await sb.auth.getSession();if(!data?.session)return def;}catch{setSyncState('error','Không kiểm tra được phiên đăng nhập');return def;}
  }
  if(serverAuthEnabled()&&(key==='scf_employees'||key==='scf_privileged_employees')){
    try{setSyncState('syncing','Đang nhận danh sách nhân viên');const employees=await serverLoadEmployees();setSyncState('synced');return employees;}
    catch(e){console.warn('serverLoadEmployees:',e.message);setSyncState('error','Không tải được danh sách nhân viên');return def;}
  }
  if(serverAuthEnabled()&&SCF_EDGE_WRITE_KEYS.has(key)){
    try{
      setSyncState('syncing','Đang nhận '+syncCollectionLabel(key));
      const loaded=await scfLoadCollectionSmart(key);
      const value=loaded&&Object.prototype.hasOwnProperty.call(loaded,'value')&&loaded.value!==undefined?loaded.value:def;
      const snapshot=syncSnapshot(value);scfRemoteVersions.set(key,String(loaded?.updatedAt||''));scfRemoteSnapshots.set(key,snapshot);scfRememberDeltaBase(key,loaded,snapshot);
      setSyncState('synced');return value;
    }catch(error){setSyncState('error','Không tải được '+syncCollectionLabel(key));return def;}
  }
  // Khi online thì ưu tiên dữ liệu mới từ Supabase để các máy đồng bộ với nhau.
  if(sb)try{
    setSyncState('syncing','Đang nhận dữ liệu');
    const{data,error}=await withRemoteTimeout(sb.from('kv_store').select('value,updated_at').eq('key',key).maybeSingle());
    if(error)throw error;
    if(data&&Object.prototype.hasOwnProperty.call(data,'value')){
      scfRemoteVersions.set(key,String(data.updated_at||''));
      if(Array.isArray(data.value))scfRemoteSnapshots.set(key,syncSnapshot(data.value));
      if(allowPersistentLocalCache(key))try{localStorage.setItem(localCacheKey(key),JSON.stringify(data.value));}catch{}
      setSyncState('synced');return data.value;
    }
  }catch(e){console.warn('dbGet Supabase:',e.message);setSyncState(navigator.onLine?'error':'offline','Đang dùng dữ liệu trên máy');}
  // Mất mạng hoặc Supabase lỗi thì dùng dữ liệu lưu trên máy.
  if(allowPersistentLocalCache(key))try{const ls=localStorage.getItem(localCacheKey(key));if(ls)return JSON.parse(ls);}catch{}
  return def;
}
function scfVerifyInvoiceSave(key,saved,value,patches){
  if(key!=='scf_orders')return;
  const rows=Array.isArray(saved?.items)?saved.items:saved?.value;
  const changed=patches||((value||[]).map(item=>({id:item.id,value:item})));
  for(const patch of changed){
    for(const field of ['invoiceImage','driverInvoiceImage']){
      if(!patch.value?.[field]||patch.base?.[field]===patch.value[field])continue;
      const row=rows?.find(item=>String(item.id)===String(patch.id));
      if(row?.[field]!==patch.value[field])throw new Error('Máy chủ chưa xác nhận ảnh hóa đơn của đơn '+patch.id+'. Ảnh vẫn đang chờ đồng bộ.');
    }
  }
  window.__SCF_CONFIRMED_INVOICES=window.__SCF_CONFIRMED_INVOICES||{};
  for(const row of rows||[])window.__SCF_CONFIRMED_INVOICES[String(row.id)]=row.invoiceImage||'';
}
function scfVerifyOrderTripSave(key,saved,value,patches){
  if(key!=='scf_orders')return;
  const rows=Array.isArray(saved?.items)?saved.items:saved?.value;
  const changed=patches||((value||[]).map(item=>({id:item.id,value:item})));
  for(const patch of changed){
    if(patch.base&&String(patch.base.tripId||'')===String(patch.value?.tripId||'')&&patch.base.tripAssignMode===patch.value?.tripAssignMode)continue;
    const row=rows?.find(item=>String(item.id)===String(patch.id));
    if(!row||String(row.tripId||'')!==String(patch.value?.tripId||'')||row.tripAssignMode!==patch.value?.tripAssignMode){
      throw new Error('Máy chủ chưa xác nhận chuyến của đơn '+patch.id+'. Thay đổi vẫn đang chờ đồng bộ.');
    }
  }
  window.__SCF_CONFIRMED_ORDER_TRIPS=window.__SCF_CONFIRMED_ORDER_TRIPS||{};
  for(const row of rows||[])window.__SCF_CONFIRMED_ORDER_TRIPS[String(row.id)]={tripId:String(row.tripId||''),tripAssignMode:row.tripAssignMode||''};
}
function scfSavedOrderPatchesMatch(saved,patches){
  if(!Array.isArray(saved?.items)||!Array.isArray(patches)||!patches.length)return false;
  return patches.every(patch=>{
    const row=saved.items.find(item=>String(item?.id||'')===String(patch.id||''));
    if(!row)return false;
    const before=patch.base||{},after=patch.value||{};
    return [...new Set([...Object.keys(before),...Object.keys(after)])].every(field=>{
      if(field==='id')return true;
      const baseHas=Object.prototype.hasOwnProperty.call(before,field),nextHas=Object.prototype.hasOwnProperty.call(after,field);
      if(baseHas===nextHas&&JSON.stringify(before[field])===JSON.stringify(after[field]))return true;
      return Object.prototype.hasOwnProperty.call(row,field)===nextHas&&JSON.stringify(row[field])===JSON.stringify(after[field]);
    });
  });
}
function scfVerifyTripDriverSave(key,saved,value){
  if(key!=='scf_trips')return;
  const before=new Map((scfRemoteSnapshots.get(key)||[]).map(trip=>[String(trip.id),trip]));
  const rows=new Map((saved?.value||[]).map(trip=>[String(trip.id),trip]));
  for(const trip of value||[]){
    if(trip.driverAssignMode!=='manual')continue;
    const old=before.get(String(trip.id));
    if(old&&String(old.driverId||'')===String(trip.driverId||'')&&String(old.driverName||'')===String(trip.driverName||'')&&old.driverAssignMode===trip.driverAssignMode)continue;
    const row=rows.get(String(trip.id));
    if(!row||String(row.driverId||'')!==String(trip.driverId||'')||String(row.driverName||'')!==String(trip.driverName||'')||row.driverAssignMode!=='manual'){
      throw new Error('Máy chủ chưa xác nhận lái xe của chuyến '+trip.id+'. Thay đổi vẫn đang chờ đồng bộ.');
    }
  }
}
function scfRebaseFuelCollection(current,incoming,base){
  const stable=list=>Array.isArray(list)&&list.every(row=>row&&String(row.id||'').trim())&&new Set(list.map(row=>String(row.id))).size===list.length;
  if(!stable(current)||!stable(incoming))throw new Error('Danh sách xăng dầu có mã trống hoặc trùng. Thay đổi vẫn được giữ trên máy.');
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const currentMap=new Map(current.map(row=>[String(row.id),row]));
  const incomingMap=new Map(incoming.map(row=>[String(row.id),row]));
  const baseMap=stable(base)?new Map(base.map(row=>[String(row.id),row])):null;
  const merged=new Map(currentMap),conflicts=[];
  const conflict=(id,fields,local=incomingMap.get(id)||null,remote=currentMap.get(id)||null)=>conflicts.push({id,fields,local,remote});
  for(const local of incoming){
    const id=String(local.id),remote=currentMap.get(id),before=baseMap?.get(id);
    if(!remote){
      if(!before)merged.set(id,local);
      else if(!same(local,before))conflict(id,['Đơn đã bị xóa trên máy chủ']);
      continue;
    }
    if(same(local,remote))continue;
    if(!before){conflict(id,['Thiếu dữ liệu nền để xác định thay đổi']);continue;}
    const row={...remote},fields=[];
    // Số lít/đơn giá/thành tiền và mã/tên nhân viên phải được chọn cùng nhau.
    // Ghép từng trường độc lập có thể tạo một đơn sai tổng tiền hoặc sai người.
    for(const group of [['liters','price','amount'],['buyerId','buyerName']]){
      const changed=(record)=>group.some(field=>!same(record[field],before[field]));
      if(changed(local)&&changed(remote)&&group.some(field=>!same(local[field],remote[field])))fields.push(...group);
    }
    for(const field of new Set([...Object.keys(before),...Object.keys(local),...Object.keys(remote)])){
      if(field==='id'||field==='updatedAt'||field==='updatedBy')continue;
      if(fields.includes(field))continue;
      const has=(obj)=>Object.prototype.hasOwnProperty.call(obj,field);
      const localChanged=has(local)!==has(before)||!same(local[field],before[field]);
      if(!localChanged)continue;
      const serverChanged=has(remote)!==has(before)||!same(remote[field],before[field]);
      if(serverChanged&&(has(local)!==has(remote)||!same(local[field],remote[field]))){fields.push(field);continue;}
      if(has(local))row[field]=local[field];else delete row[field];
    }
    if(fields.length){
      const localChoice={...row,updatedAt:local.updatedAt,updatedBy:local.updatedBy},remoteChoice={...row};
      for(const field of fields){if(Object.prototype.hasOwnProperty.call(local,field))localChoice[field]=local[field];else delete localChoice[field];}
      conflict(id,[...new Set(fields)],localChoice,remoteChoice);continue;
    }
    if(!same(row,remote)){
      if(local.updatedAt!==undefined)row.updatedAt=local.updatedAt;
      if(local.updatedBy!==undefined)row.updatedBy=local.updatedBy;
    }
    merged.set(id,row);
  }
  if(baseMap)for(const[id,before]of baseMap){
    if(incomingMap.has(id)||!currentMap.has(id))continue;
    if(same(currentMap.get(id),before))merged.delete(id);
    else conflict(id,['Đơn bị xóa ở máy này và được sửa trên máy chủ']);
  }
  return{value:[...merged.values()],conflicts};
}
async function scfSaveFuelAfterConflict(val,baseValue,timeoutMs){
  const key='scf_fuelpurchases',pending=readSyncQueue()[key],owner=String(window.__SCF_ACCESS_CONTEXT?.employeeId||'');
  if(!pending||pending.value!==val){const stale=new Error('Thay đổi mới đang được chuẩn bị đồng bộ.');stale.code='SCF_STALE_WRITE';throw stale;}
  const loaded=await withRemoteTimeout(serverLoadPermittedCollection(key),timeoutMs);
  const stillCurrent=()=>String(window.__SCF_ACCESS_CONTEXT?.employeeId||'')===owner&&readSyncQueue()[key]?.updatedAt===pending?.updatedAt;
  if(!pending||!stillCurrent()){const stale=new Error('Thay đổi mới đang được chuẩn bị đồng bộ.');stale.code='SCF_STALE_WRITE';throw stale;}
  const remote=loaded?.value??[],rebased=scfRebaseFuelCollection(remote,val,baseValue);
  if(rebased.conflicts.length){
    window.__SCF_FUEL_SYNC_CONFLICT={owner,writeToken:pending.updatedAt,remote,updatedAt:loaded.updatedAt||'',value:rebased.value,conflicts:rebased.conflicts};
    window.dispatchEvent(new CustomEvent('scf-fuel-sync-conflict'));
    const error=new Error('Có '+rebased.conflicts.length+' đơn xăng dầu cần đối chiếu. Mở Đơn mua xăng dầu và bấm “Kiểm tra đơn xung đột”. Các đơn chờ vẫn được giữ trên máy.');
    error.code='SCF_FUEL_WRITE_CONFLICT';error.conflictIds=rebased.conflicts.map(row=>row.id);throw error;
  }
  if(JSON.stringify(rebased.value)===JSON.stringify(remote))return{value:remote,updatedAt:loaded.updatedAt||''};
  if(!stillCurrent()){const stale=new Error('Thay đổi mới đang được chuẩn bị đồng bộ.');stale.code='SCF_STALE_WRITE';throw stale;}
  return withRemoteTimeout(serverSavePermittedCollection(key,rebased.value,loaded.updatedAt||'',remote,timeoutMs),timeoutMs);
}
window.scfResolveFuelSyncConflict=async function(choices){
  const conflict=window.__SCF_FUEL_SYNC_CONFLICT,key='scf_fuelpurchases',pending=readSyncQueue()[key];
  if(!conflict||conflict.owner!==String(window.__SCF_ACCESS_CONTEXT?.employeeId||'')||pending?.updatedAt!==conflict.writeToken)throw new Error('Dữ liệu chờ đã thay đổi. Bấm Đồng bộ lại để kiểm tra phiên bản mới nhất.');
  if(conflict.conflicts.some(row=>!['local','remote'].includes(choices?.[row.id])))throw new Error('Chọn dữ liệu cần giữ cho từng đơn xung đột.');
  const rows=new Map(conflict.value.map(row=>[String(row.id),row]));
  for(const row of conflict.conflicts){const chosen=choices[row.id]==='local'?row.local:row.remote;if(chosen)rows.set(row.id,chosen);else rows.delete(row.id);}
  const value=[...rows.values()],stamp=queueRemoteWrite(key,value,{syncing:true});
  const queue=readSyncQueue();queue[key]={...queue[key],baseValue:syncSnapshot(conflict.remote),expectedUpdatedAt:conflict.updatedAt};writeSyncQueue(queue);
  scfLocalWrites.set(key,{value});window.dispatchEvent(new CustomEvent('scf-collection-reconciled',{detail:{key,value,writeToken:stamp}}));
  delete window.__SCF_FUEL_SYNC_CONFLICT;window.dispatchEvent(new CustomEvent('scf-fuel-sync-conflict'));
  return window.scfSendCollectionsNow([key]);
};
function scfRestoreClippedNotificationTail(value,base){
  if(!Array.isArray(value)||value.length<2000||!Array.isArray(base)||base.length<2000)return value;
  const ids=new Set(value.map(item=>String(item?.id||'')));
  const firstMissing=base.findIndex(item=>!ids.has(String(item?.id||'')));
  if(firstMissing<0)return value;
  const tail=base.slice(firstMissing);
  // V705 prepended a new notice then sliced to 2,000: only restore a missing
  // contiguous tail, never reinterpret arbitrary removals as an append.
  if(tail.some(item=>ids.has(String(item?.id||''))))return value;
  return [...value,...tail];
}
// Notification read receipts are monotonic. Recover only identical notice content;
// never reinterpret an ID collision in orders or overwrite a different notification.
function scfRebaseNotificationReadState(value,base,remote){
  const stable=rows=>Array.isArray(rows)&&rows.every(row=>row&&String(row.id||'').trim())&&new Set(rows.map(row=>String(row.id))).size===rows.length;
  if(!stable(value)||!stable(remote)||base!==undefined&&!stable(base))return null;
  const payload=row=>JSON.stringify(Object.fromEntries(Object.keys(row||{}).filter(key=>key!=='readAt').sort().map(key=>[key,row[key]])));
  const bases=new Map((base||[]).map(row=>[String(row.id),row])),locals=new Map(value.map(row=>[String(row.id),row]));
  if([...bases.keys()].some(id=>!locals.has(id)))return null; // Explicit deletions need their normal conflict review.
  const merged=new Map(remote.map(row=>[String(row.id),row])),added=[];
  for(const row of value){const id=String(row.id),old=bases.get(id),current=merged.get(id);
    if(old&&JSON.stringify(row)===JSON.stringify(old))continue;
    if(old&&payload(row)!==payload(old))return null;
    if(!current){if(!old){added.push(row);merged.set(id,row);}continue;}
    if(payload(current)!==payload(row))return null;
    const readAt=current.readAt||row.readAt||'';
    merged.set(id,readAt===current.readAt?current:{...current,readAt});
  }
  return [...added,...remote.map(row=>merged.get(String(row.id)))];
}
async function scfSaveNotificationsAfterConflict(value,base,timeoutMs,actor){
  const ensureActor=()=>{if(actor!==String(window.__SCF_ACCESS_CONTEXT?.employeeId||''))throw new Error('Tài khoản đã thay đổi. Giữ nguyên hàng chờ để kiểm tra.');};
  ensureActor();const loaded=await serverLoadPermittedCollection('scf_notifications');ensureActor();
  const merged=scfRebaseNotificationReadState(value,base,loaded.value);
  if(!merged){const error=new Error('Thông báo cùng mã đã đổi nội dung hoặc có thao tác xóa. Giữ hàng chờ để kiểm tra.');error.code='SCF_WRITE_CONFLICT';throw error;}
  if(JSON.stringify(merged)===JSON.stringify(loaded.value))return loaded;
  return withRemoteTimeout(serverSavePermittedCollection('scf_notifications',merged,loaded.updatedAt||'',loaded.value,timeoutMs),timeoutMs);
}
// V916: Quy tắc chấm công (scf_work_rules) là một đối tượng, không phải danh sách có mã.
// Trước đây sau mỗi lần lưu thành công, app không cập nhật bản gốc của đối tượng này và máy
// chủ so phiên bản theo chuỗi ("…Z" ≠ "…+00:00"), nên từ lần lưu thứ hai đều báo "máy khác
// vừa sửa" dù chính máy này lưu. Nay: giữ bản gốc sau khi lưu; khi bị báo xung đột thì tải bản
// máy chủ, ghép 3 chiều theo từng mục (bản gốc / máy này / máy chủ) rồi lưu lại. Chỉ dừng lại
// để kiểm tra khi cùng một mục bị hai máy sửa khác nhau.
const SCF_OBJECT_MERGE_CONFLICT={conflict:true};
function scfPlainSyncObject(value){return !!value&&typeof value==='object'&&!Array.isArray(value);}
// Máy chủ lưu JSONB nên thứ tự trường có thể khác: so sánh không phụ thuộc thứ tự trường.
function scfStableSyncJson(value){
  if(Array.isArray(value))return '['+value.map(scfStableSyncJson).join(',')+']';
  if(scfPlainSyncObject(value))return '{'+Object.keys(value).filter(k=>value[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+scfStableSyncJson(value[k])).join(',')+'}';
  return value===undefined?'~':JSON.stringify(value);
}
function scfMergeSyncObject(base,local,remote){
  const same=(a,b)=>scfStableSyncJson(a)===scfStableSyncJson(b);
  if(same(local,remote)||same(local,base))return remote;
  if(same(remote,base))return local;
  if(!scfPlainSyncObject(local)||!scfPlainSyncObject(remote))return SCF_OBJECT_MERGE_CONFLICT;
  const b=scfPlainSyncObject(base)?base:{},own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),out={};
  for(const k of new Set([...Object.keys(remote),...Object.keys(local)])){
    const next=scfMergeSyncObject(own(b,k)?b[k]:undefined,own(local,k)?local[k]:undefined,own(remote,k)?remote[k]:undefined);
    if(next===SCF_OBJECT_MERGE_CONFLICT)return next;
    if(next!==undefined)out[k]=next;
  }
  return out;
}
async function scfSaveObjectAfterConflict(key,value,base,timeoutMs,actor){
  const ensureActor=()=>{if(actor!==String(window.__SCF_ACCESS_CONTEXT?.employeeId||''))throw new Error('Tài khoản đã thay đổi. Giữ nguyên hàng chờ để kiểm tra.');};
  ensureActor();const loaded=await serverLoadPermittedCollection(key);ensureActor();
  const merged=scfMergeSyncObject(base,value,loaded.value);
  if(!scfPlainSyncObject(merged)||merged===SCF_OBJECT_MERGE_CONFLICT){
    const error=new Error('Máy khác vừa sửa cùng mục trong "'+syncCollectionLabel(key)+'". Thay đổi trên máy này vẫn được giữ để kiểm tra.');error.code='SCF_WRITE_CONFLICT';throw error;
  }
  if(scfStableSyncJson(merged)===scfStableSyncJson(loaded.value))return{value:loaded.value,updatedAt:loaded.updatedAt||''};
  return withRemoteTimeout(serverSavePermittedCollection(key,merged,loaded.updatedAt||'',loaded.value,timeoutMs),timeoutMs);
}
window.scfPublishMergedWorkRules=function scfPublishMergedWorkRules(value){
  if(!scfPlainSyncObject(value))return;
  window.__SCF_WORK_RULES=typeof scfNormalizeWorkRules==='function'?scfNormalizeWorkRules(value):value;
  window.dispatchEvent(new CustomEvent('scf-work-rules-reconciled',{detail:{value:window.__SCF_WORK_RULES}}));
};
async function scfSavePermittedCollection(key,val,patches,expectedUpdatedAt,baseValue,timeoutMs){
  const syncActor=String(window.__SCF_ACCESS_CONTEXT?.employeeId||'');
  if(key==='scf_notifications'&&Array.isArray(val)&&val.length>=2000){
    const actor=String(window.__SCF_ACCESS_CONTEXT?.employeeId||'');
    if(!Array.isArray(baseValue)){
      const loaded=await serverLoadPermittedCollection(key);
      if(actor!==String(window.__SCF_ACCESS_CONTEXT?.employeeId||''))throw new Error('Tài khoản đã thay đổi. Giữ nguyên hàng chờ để kiểm tra.');
      baseValue=loaded.value;expectedUpdatedAt=String(loaded.updatedAt||'');
    }
    val=scfRestoreClippedNotificationTail(val,baseValue);
  }
  // Recover full snapshots already queued by older releases. The baseline is
  // essential: never infer deletions or new IDs from a partial server view.
  if(key==='scf_orders'&&!patches&&Array.isArray(baseValue)&&Array.isArray(val)){
    const mutations=scfOrderMutations(baseValue,val);
    if(mutations?.length){
      const actor=String(window.__SCF_ACCESS_CONTEXT?.employeeId||'');
      // Use the server's maximum batch to avoid repeated full-collection writes
      // when notification triggers are paused or fast. On timeout, retry the
      // same idempotent mutations in smaller groups; it may have committed.
      let saved,batchSize=25;
      for(let offset=0;offset<mutations.length;){
        if(actor!==String(window.__SCF_ACCESS_CONTEXT?.employeeId||''))throw new Error('Tài khoản đã thay đổi. Dữ liệu vẫn được giữ trong hàng chờ.');
        const batch=mutations.slice(offset,offset+batchSize);
        try{
          saved=await serverSaveOrderMutationBatch(batch,offset+batch.length>=mutations.length,timeoutMs);
          offset+=batch.length;
        }catch(error){
          if(!['SCF_DATABASE_TIMEOUT','SCF_REMOTE_TIMEOUT','SCF_EDGE_RESOURCE_LIMIT'].includes(error?.code)||batch.length<=1)throw error;
          batchSize=Math.max(1,Math.floor(batch.length/2));
        }
      }
      return saved;
    }
  }
  const payload=patches?{key,patches,expectedUpdatedAt}:{key,value:val,baseValue,expectedUpdatedAt};
  return measuredCollectionSave(key,patches?'patch':'full',payload,async()=>{
    try{return await withRemoteTimeout(patches?serverPatchPermittedCollection(key,patches,expectedUpdatedAt,timeoutMs):serverSavePermittedCollection(key,val,expectedUpdatedAt,baseValue,timeoutMs),timeoutMs);}
    catch(error){
      if(key==='scf_notifications'&&error?.code==='SCF_WRITE_CONFLICT')return scfSaveNotificationsAfterConflict(val,baseValue,timeoutMs,syncActor);
      if(key==='scf_fuelpurchases'&&error?.code==='SCF_WRITE_CONFLICT')return scfSaveFuelAfterConflict(val,baseValue,timeoutMs);
      if(key==='scf_work_rules'&&error?.code==='SCF_WRITE_CONFLICT'&&scfPlainSyncObject(val))return scfSaveObjectAfterConflict(key,val,baseValue,timeoutMs,syncActor);
      if(!['SCF_REMOTE_TIMEOUT','SCF_DATABASE_TIMEOUT'].includes(error?.code)||key!=='scf_orders'||!patches?.length)throw error;
      // A timed-out HTTP response is ambiguous: the server may already have
      // committed the patch. Read only the changed orders before retrying it.
      try{
        const saved=await serverLoadOrderSyncRecords(patches.map(patch=>patch.id),15000);
        if(scfSavedOrderPatchesMatch(saved,patches))return saved;
      }catch(checkError){console.warn('Order save verification:',checkError?.message||checkError);}
      throw error;
    }
  });
}
function scfOrderMutations(base,value){
  const stable=rows=>Array.isArray(rows)&&rows.every(row=>row&&String(row.id||'').trim())&&new Set(rows.map(row=>String(row.id))).size===rows.length;
  if(!stable(base)||!stable(value))return null;
  const before=new Map(base.map(row=>[String(row.id),row])),after=new Map(value.map(row=>[String(row.id),row]));
  const changes=[];
  for(const id of new Set([...before.keys(),...after.keys()])){
    const old=before.get(id)||null,next=after.get(id)||null;
    if(JSON.stringify(old)!==JSON.stringify(next))changes.push({id,base:old,value:next});
  }
  return changes;
}
async function performDbSet(key,val,queuedAt='',mode=''){
  const invoiceActorId=String(window.__SCF_ACCESS_CONTEXT?.employeeId||'');
  if(serverAuthEnabled()){
    if(!sb){if(!readSyncQueue()[key])queueRemoteWrite(key,val,{updatedAt:queuedAt});return false;}
    try{
      const{data}=await sb.auth.getSession();
      if(!data?.session){window.showToast&&window.showToast('Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.','warn');return false;}
    }catch{setSyncState('error','Không kiểm tra được phiên đăng nhập');return false;}
  }
  if(serverAuthEnabled()&&(key==='scf_employees'||key==='scf_privileged_employees')){
    try{const timeoutMs=remoteTimeoutFor(val);setSyncState('syncing','Đang lưu danh sách nhân viên');await withRemoteTimeout(serverSaveEmployees(val,timeoutMs),timeoutMs);removeQueuedWrite(key,queuedAt);setSyncState('synced');return true;}
    catch(e){console.warn('serverSaveEmployees:',e.message);setSyncState('error','Không lưu được danh sách nhân viên');window.showToast&&window.showToast(e.message||'Không lưu được danh sách nhân viên.','error');scheduleSyncRetry();return false;}
  }
  if(serverAuthEnabled()&&key==='scf_trips'&&mode==='auto-trips'){
    try{
      setSyncState('syncing','Đang lưu chuyến tự động');
      const result=await scfSaveAutoTrips(val),saved=result.value;
      if(readSyncQueue()[key]?.updatedAt!==queuedAt)return false;
      scfRemoteSnapshots.set(key,syncSnapshot(saved));scfRemoteVersions.set(key,result.updatedAt);
      scfPublishMergedCollection(key,saved,val,queuedAt);
      removeQueuedWrite(key,queuedAt);window.__SCF_COLLECTION_SYNC_RESULTS[key]={status:'confirmed',updatedAt:queuedAt};setSyncState('synced');return true;
    }
    catch(e){
      if(readSyncQueue()[key]?.updatedAt!==queuedAt)return false;
      console.warn('serverSaveAutoTrips:',e.message);setSyncState('error',e.message||'Không lưu được chuyến tự động');
      window.showToast&&window.showToast(e.message||'Không lưu được chuyến tự động.','error');scheduleSyncRetry();return false;
    }
  }
  if(serverAuthEnabled()&&SCF_EDGE_WRITE_KEYS.has(key)){
    try{
      setSyncState('syncing','Đang kiểm tra quyền và đồng bộ');
      const queued=readSyncQueue()[key]||{};
      // A newer edit owns its own scheduled save. Never mix an old value/token
      // with patches belonging to that newer edit after awaiting authentication.
      if(queued.updatedAt!==queuedAt)return false;
      const expectedUpdatedAt=queued.expectedUpdatedAt??String(scfRemoteVersions.get(key)||'');
      const baseValue=Object.prototype.hasOwnProperty.call(queued,'baseValue')?queued.baseValue:scfRemoteSnapshots.get(key);
      const patches=Array.isArray(queued.patches)&&queued.patches.length?queued.patches:null;
      const timeoutMs=remoteTimeoutFor(patches?{key,patches,expectedUpdatedAt}:{key,value:val,baseValue,expectedUpdatedAt});
      const saved=await scfSavePermittedCollection(key,val,patches,expectedUpdatedAt,baseValue,timeoutMs);
      if(String(window.__SCF_ACCESS_CONTEXT?.employeeId||'')!==invoiceActorId)return false;
      // Keep this photo's server receipt even if a later edit owns the queue.
      // The later edit still keeps its queue and reconciliation safeguards.
      scfVerifyInvoiceSave(key,saved,val,patches);
      if(readSyncQueue()[key]?.updatedAt!==queuedAt)return false;
      scfVerifyOrderTripSave(key,saved,val,patches);
      scfVerifyTripDriverSave(key,saved,val);
      const hasSavedValue=Array.isArray(saved?.value)||((key==='scf_prod_actuals'||key==='scf_work_rules')&&!!saved?.value&&typeof saved.value==='object');
      const merged=hasSavedValue&&JSON.stringify(saved.value)!==JSON.stringify(val);
      if(hasSavedValue)scfRemoteSnapshots.set(key,syncSnapshot(saved.value));else if(patches)scfRemoteSnapshots.set(key,syncSnapshot(val));
      scfRemoteVersions.set(key,(merged&&key!=='scf_prod_actuals'&&key!=='scf_work_rules')||patches?'':String(saved?.updatedAt||''));if(merged&&key==='scf_work_rules')window.scfPublishMergedWorkRules?.(saved.value);
      scfPublishMergedCollection(key,saved?.value,val,queuedAt);
      removeQueuedWrite(key,queuedAt);window.__SCF_COLLECTION_SYNC_RESULTS[key]={status:'confirmed',updatedAt:queuedAt};setSyncState('synced');
      if(merged)setTimeout(()=>window.scfSyncNow?.(),100);return true;
    }catch(e){
      console.warn('serverSavePermittedCollection:',e.message);
      if(readSyncQueue()[key]?.updatedAt!==queuedAt)return false;
      scfRememberSyncFailure(key,queuedAt,e);
      if(e?.code==='SCF_FUEL_WRITE_CONFLICT'){reportSyncError(key,e,val);return false;}
      if(['SCF_DATABASE_BUSY','SCF_DATABASE_TIMEOUT','SCF_EDGE_RESOURCE_LIMIT'].includes(e?.code)){
        setSyncState('syncing','Máy chủ đang bận. Thay đổi vẫn được giữ để tự đồng bộ lại.');scheduleSyncRetry();return false;
      }
      if(e?.code==='SCF_WRITE_CONFLICT'&&scfHealArchiveConflict(key,queuedAt,e)){
        scfRetryAttempt=0;setSyncState('syncing','Giữ bản máy chủ cho chuyến/đơn cũ, đang gửi lại');scheduleSyncRetry();return false;
      }
      if(e?.code==='SCF_WRITE_CONFLICT'){
        // Xung đột do máy khác vừa lưu được giữ lại trong hàng đợi. Với các
        // đơn khác nhau, Edge Function sẽ ghép theo mã đơn ở lần thử lại;
        // người dùng không cần reset hoặc bấm lưu lại thủ công.
        setSyncState('syncing','Đang ghép thay đổi với máy khác rồi thử lại');
        window.showToast&&window.showToast('Máy khác vừa lưu dữ liệu. App đang tự ghép thay đổi và đồng bộ lại…','info',6000);
        scheduleSyncRetry();
        return false;
      }
      if(e?.code==='SCF_DUPLICATE_ORDER_CODE'){
        setSyncState('error','Mã đơn hàng bị trùng');
        window.showToast&&window.showToast(e.message||'Mã đơn hàng bị trùng. Vui lòng nhập lại mã khác.','error',10000);
        removeQueuedWrite(key,queuedAt);
        return false;
      }
      if(e?.code==='SCF_DUPLICATE_DELIVERY_ORDER'){
        setSyncState('error','Đơn hàng đã tồn tại trên máy chủ');
        window.showToast&&window.showToast(e.message||'Đơn hàng đã tồn tại trên máy chủ; app không tạo thêm đơn trùng.','error',12000);
        removeQueuedWrite(key,queuedAt);window.__SCF_COLLECTION_SYNC_RESULTS[key]={status:'rejected',updatedAt:queuedAt,message:e.message||''};
        return false;
      }
      if(scfDropForbiddenRebuildableWrite(key,e,queuedAt)){setSyncState(readSyncQueue()&&Object.keys(readSyncQueue()).length?'syncing':'synced');return false;}
      reportSyncError(key,e,val);scheduleSyncRetry();return false;
    }
  }
  // Chỉ giữ dữ liệu không nhạy cảm lâu dài khi đã bật xác thực máy chủ.
  if(allowPersistentLocalCache(key))try{localStorage.setItem(localCacheKey(key),JSON.stringify(val));}catch(e){console.warn('localStorage save:',e.message);}
  // Sync lên Supabase nếu có
  if(!sb){if(!readSyncQueue()[key])queueRemoteWrite(key,val,{updatedAt:queuedAt});return false;}
  try{
    setSyncState('syncing','Đang gửi thay đổi');
    const{error}=await withRemoteTimeout(sb.from('kv_store').upsert({key,value:val,updated_at:new Date().toISOString()}),remoteTimeoutFor(val));
    if(error)throw error;
    removeQueuedWrite(key,queuedAt);window.__SCF_COLLECTION_SYNC_RESULTS[key]={status:'confirmed',updatedAt:queuedAt};setSyncState('synced');return true;
  }catch(e){console.warn('dbSet Supabase:',e.message);if(!readSyncQueue()[key])queueRemoteWrite(key,val,{updatedAt:queuedAt});scheduleSyncRetry();return false;}
}
const scfWriteChains={};
const scfDebouncedWrites={};
function scfSendQueuedCollection(key){
  const pending=scfDebouncedWrites[key];
  if(pending){clearTimeout(pending.timer);delete scfDebouncedWrites[key];}
  const task=(scfWriteChains[key]||Promise.resolve()).catch(()=>false).then(()=>{
    const item=readSyncQueue()[key];
    return item?performDbSet(key,item.value,item.updatedAt,item.mode):true;
  });
  scfWriteChains[key]=task;
  task.then(ok=>pending?.resolvers.forEach(done=>done(ok)),()=>pending?.resolvers.forEach(done=>done(false)));
  return task;
}
window.scfSendCollectionsNow=function(keys){
  const send=()=>Promise.all([...new Set(keys||[])].map(key=>scfSendQueuedCollection(key)));
  // Tránh gửi trùng nếu một lượt gửi lại toàn bộ hàng đợi đã chạy trước đó.
  return scfFlushPromise?scfFlushPromise.catch(()=>false).then(send):send();
};
function dbSetWithMode(key,val,mode='',options={}){
  // V996: chế độ xem ngoại tuyến không ghi gì (không xếp hàng đợi đồng bộ).
  if(window.__SCF_OFFLINE_MODE){window.showToast?.('Đang mất mạng — chỉ xem, chưa lưu được thay đổi.','warn');return Promise.resolve(false);}
  // V1015: đơn/chuyến cũ tải từ kho lưu chỉ để xem — không gửi lại lên khối hằng ngày; đơn cũ bị sửa/xóa thì đưa về trước rồi mới lưu.
  if(SCF_ARCHIVE_KEYS[key]&&scfArchiveItems[key].size&&Array.isArray(val)){
    const split=scfArchiveSplit(key,val,options.patches,mode);
    if(split.restore.length)return scfArchiveRestoreThen(key,split.restore,()=>dbSetWithMode(key,val,mode,options));
    val=split.value;options={...options,patches:split.patches};
  }
  scfLocalWrites.set(key,{value:val});
  if(allowPersistentLocalCache(key))try{localStorage.setItem(localCacheKey(key),JSON.stringify(val));}catch(e){console.warn('localStorage save:',e.message);}
  const queuedAt=queueRemoteWrite(key,val,{syncing:true,detail:'Đang chuẩn bị đồng bộ',mode,patches:options.patches});
  return new Promise(resolve=>{
    const pending=scfDebouncedWrites[key]||{timer:null,value:val,queuedAt,mode,resolvers:[]};
    pending.value=val;pending.queuedAt=queuedAt;pending.mode=mode;pending.resolvers.push(resolve);
    if(pending.timer)clearTimeout(pending.timer);
    pending.timer=setTimeout(()=>scfSendQueuedCollection(key),SCF_SYNC_DEBOUNCE_MS);
    scfDebouncedWrites[key]=pending;
  });
}
function dbSet(key,val){return dbSetWithMode(key,val,'');}
function dbSetAutoTrips(val){
  // A scheduled automatic pass must not turn a queued manual driver edit into
  // an automatic write; that endpoint deliberately preserves server drivers.
  const pending=readSyncQueue().scf_trips;
  if(pending&&pending.mode!=='auto-trips')return Promise.resolve(false);
  return dbSetWithMode('scf_trips',val,'auto-trips');
}
let scfRetryTimer=null,scfRetryAttempt=0,scfFlushPromise=null;
const SCF_MAX_AUTO_RETRIES=6;
function scheduleSyncRetry(){
  if(scfRetryTimer||!navigator.onLine||!sb)return;
  if(scfRetryAttempt>=SCF_MAX_AUTO_RETRIES){
    setSyncState('error','Máy chủ phản hồi chậm. Đã tạm dừng tự thử để tránh gửi yêu cầu trùng; dữ liệu vẫn được giữ trên máy.');
    return;
  }
  const delays=[2000,5000,15000,30000,60000,120000];
  const delay=delays[Math.min(scfRetryAttempt,delays.length-1)];scfRetryAttempt++;
  scfRetryTimer=setTimeout(async()=>{scfRetryTimer=null;await flushPendingWrites();},delay);
}
async function runPendingWrites(){
  const invoiceActorId=String(window.__SCF_ACCESS_CONTEXT?.employeeId||'');
  if(!navigator.onLine||!sb)return false;
  if(serverAuthEnabled()){
    try{const{data}=await sb.auth.getSession();if(!data?.session)return false;}catch{return false;}
  }
  const queue=readSyncQueue();const entries=Object.entries(queue);
  if(!entries.length){setSyncState('synced');return true;}
  setSyncState('syncing','Đang gửi '+entries.length+' thay đổi');
  const forbiddenKeys=[];
  for(const[key]of entries){
    let waitingResolvers=[],item=null;
    try{
      const debounced=scfDebouncedWrites[key];
      if(debounced){clearTimeout(debounced.timer);waitingResolvers=debounced.resolvers||[];delete scfDebouncedWrites[key];}
      if(scfWriteChains[key])await scfWriteChains[key].catch(()=>false);
      item=readSyncQueue()[key];if(!item){waitingResolvers.forEach(done=>done(true));continue;}
      if(serverAuthEnabled()&&(key==='scf_employees'||key==='scf_privileged_employees')){const timeoutMs=remoteTimeoutFor(item.value);await withRemoteTimeout(serverSaveEmployees(item.value,timeoutMs),timeoutMs);}
      // Manual trip writes must keep their permission/duplicate validation on
      // retry, even when the collection also contains automatically made trips.
      else if(serverAuthEnabled()&&key==='scf_trips'&&item.mode==='auto-trips'){
        const result=await scfSaveAutoTrips(item.value),saved=result.value;
        if(readSyncQueue()[key]?.updatedAt!==item.updatedAt)return false;
        scfRemoteSnapshots.set(key,syncSnapshot(saved));scfRemoteVersions.set(key,result.updatedAt);
        scfPublishMergedCollection(key,saved,item.value,item.updatedAt);
      }
      else if(serverAuthEnabled()&&SCF_EDGE_WRITE_KEYS.has(key)){
        const expectedUpdatedAt=item.expectedUpdatedAt??String(scfRemoteVersions.get(key)||'');
        const baseValue=Object.prototype.hasOwnProperty.call(item,'baseValue')?item.baseValue:scfRemoteSnapshots.get(key);
        const patches=Array.isArray(item.patches)&&item.patches.length?item.patches:null;
        const timeoutMs=remoteTimeoutFor(patches?{key,patches,expectedUpdatedAt}:{key,value:item.value,baseValue,expectedUpdatedAt});
        const saved=await scfSavePermittedCollection(key,item.value,patches,expectedUpdatedAt,baseValue,timeoutMs);
        if(String(window.__SCF_ACCESS_CONTEXT?.employeeId||'')!==invoiceActorId)return false;
        scfVerifyInvoiceSave(key,saved,item.value,patches);
        if(readSyncQueue()[key]?.updatedAt!==item.updatedAt)return false;
        scfVerifyOrderTripSave(key,saved,item.value,patches);
        scfVerifyTripDriverSave(key,saved,item.value);
        const hasSavedValue=Array.isArray(saved?.value)||((key==='scf_prod_actuals'||key==='scf_work_rules')&&!!saved?.value&&typeof saved.value==='object');
        const merged=hasSavedValue&&JSON.stringify(saved.value)!==JSON.stringify(item.value);
        if(hasSavedValue)scfRemoteSnapshots.set(key,syncSnapshot(saved.value));else if(patches)scfRemoteSnapshots.set(key,syncSnapshot(item.value));
        scfRemoteVersions.set(key,(merged&&key!=='scf_prod_actuals'&&key!=='scf_work_rules')||patches?'':String(saved?.updatedAt||''));if(merged&&key==='scf_work_rules')window.scfPublishMergedWorkRules?.(saved.value);
        scfPublishMergedCollection(key,saved?.value,item.value,item.updatedAt);
        if(merged)setTimeout(()=>window.scfSyncNow?.(),100);
      }
      else{
        const{error}=await withRemoteTimeout(sb.from('kv_store').upsert({key,value:item.value,updated_at:item.updatedAt||new Date().toISOString()}),remoteTimeoutFor(item.value));
        if(error)throw error;
      }
      removeQueuedWrite(key,item.updatedAt||'');window.__SCF_COLLECTION_SYNC_RESULTS=window.__SCF_COLLECTION_SYNC_RESULTS||{};window.__SCF_COLLECTION_SYNC_RESULTS[key]={status:'confirmed',updatedAt:item.updatedAt||''};
      waitingResolvers.forEach(done=>done(true));
    }catch(e){
      console.warn('flushPendingWrites '+key+':',e?.message||e);
      waitingResolvers.forEach(done=>done(false));
      if(readSyncQueue()[key]?.updatedAt!==item?.updatedAt)return false;
      scfRememberSyncFailure(key,item?.updatedAt,e);
      if(e?.code==='SCF_FUEL_WRITE_CONFLICT'){reportSyncError(key,e,item?.value);return false;}
      if(['SCF_DATABASE_BUSY','SCF_DATABASE_TIMEOUT'].includes(e?.code)){
        setSyncState('syncing','Máy chủ đang bận. Thay đổi vẫn được giữ để tự đồng bộ lại.');scheduleSyncRetry();return false;
      }
      if(e?.code==='SCF_WRITE_CONFLICT'&&scfHealArchiveConflict(key,item?.updatedAt,e)){
        scfRetryAttempt=0;setSyncState('syncing','Giữ bản máy chủ cho chuyến/đơn cũ, đang gửi lại');scheduleSyncRetry();return false;
      }
      if(e?.code==='SCF_WRITE_CONFLICT'){
        setSyncState('syncing','Đang ghép thay đổi với máy khác rồi thử lại');
        window.showToast&&window.showToast('Máy khác vừa lưu dữ liệu. App đang tự ghép thay đổi và đồng bộ lại…','info',6000);
        scheduleSyncRetry();
        return false;
      }
      if(e?.code==='SCF_DUPLICATE_ORDER_CODE'){
        setSyncState('error','Mã đơn hàng bị trùng');
        window.showToast&&window.showToast(e.message||'Mã đơn hàng bị trùng. Vui lòng nhập lại mã khác.','error',10000);
        removeQueuedWrite(key,item?.updatedAt||'');window.__SCF_COLLECTION_SYNC_RESULTS=window.__SCF_COLLECTION_SYNC_RESULTS||{};window.__SCF_COLLECTION_SYNC_RESULTS[key]={status:'rejected',updatedAt:item?.updatedAt||'',message:e.message||''};
        return false;
      }
      if(e?.code==='SCF_DUPLICATE_DELIVERY_ORDER'){
        setSyncState('error','Đơn hàng đã tồn tại trên máy chủ');
        window.showToast&&window.showToast(e.message||'Đơn hàng đã tồn tại trên máy chủ; app không tạo thêm đơn trùng.','error',12000);
        removeQueuedWrite(key,item?.updatedAt||'');
        return false;
      }
      if(scfDropForbiddenRebuildableWrite(key,e,item?.updatedAt))continue;
      // Thiếu quyền ở một dữ liệu không được chặn các dữ liệu khác phía sau trong hàng chờ.
      if(Number(e?.status)===403){reportSyncError(key,e,item?.value);forbiddenKeys.push(key);continue;}
      reportSyncError(key,e,item?.value);scheduleSyncRetry();return false;
    }
  }
  if(forbiddenKeys.length){scheduleSyncRetry();return false;}
  scfRetryAttempt=0;setSyncState('synced');return true;
}
function flushPendingWrites(){
  if(scfFlushPromise)return scfFlushPromise;
  scfFlushPromise=runPendingWrites().finally(()=>{scfFlushPromise=null;});
  return scfFlushPromise;
}
window.scfFlushPendingWrites=function(){scfRetryAttempt=0;return flushPendingWrites();};
window.scfWaitForCollectionSync=function(key,timeoutMs=35000){
  const started=Date.now();
  return new Promise(resolve=>{
    const check=()=>{
      const pending=readSyncQueue()[key];
      const state=window.__SCF_SYNC_STATE||{};
      if(!pending&&!scfDebouncedWrites[key]){
        const result=window.__SCF_COLLECTION_SYNC_RESULTS?.[key];
        resolve(result?.status==='confirmed'||(!result&&state.status!=='error'));
        return;
      }
      if(Date.now()-started>=timeoutMs){resolve(false);return;}
      setTimeout(check,150);
    };
    check();
  });
};
window.scfWaitForOrderInvoiceSync=async function(orderId,url,timeoutMs=50000){
  const id=String(orderId),deadline=Date.now()+timeoutMs;
  const actorId=String(window.__SCF_ACCESS_CONTEXT?.employeeId||'');
  const verifyAfter=deadline-Math.min(10000,timeoutMs/2);
  let checked=false;
  if(!id||!url)return false;
  if(window.__SCF_CONFIRMED_INVOICES?.[id]===url)return true;
  if(!navigator.onLine)return false;
  // The invoice has its own receipt. Later quantity edits or another order's
  // pending save must not turn an already confirmed photo into a warning.
  window.scfSendCollectionsNow(['scf_orders']).catch(error=>console.warn('Invoice sync:',error?.message||error));
  while(true){
    if(String(window.__SCF_ACCESS_CONTEXT?.employeeId||'')!==actorId)return false;
    if(window.__SCF_CONFIRMED_INVOICES?.[id]===url)return true;
    if(!navigator.onLine||Date.now()>=deadline)return false;
    const pending=readSyncQueue().scf_orders||scfDebouncedWrites.scf_orders;
    if(!checked&&typeof serverLoadOrderSyncRecords==='function'&&(!pending||Date.now()>=verifyAfter)){
      checked=true;
      try{
        const saved=await serverLoadOrderSyncRecords([id],Math.max(1,Math.min(10000,deadline-Date.now())));
        if(String(window.__SCF_ACCESS_CONTEXT?.employeeId||'')!==actorId)return false;
        const row=saved?.items?.find(item=>String(item.id)===id);
        if(row?.invoiceImage===url){
          window.__SCF_CONFIRMED_INVOICES=window.__SCF_CONFIRMED_INVOICES||{};
          window.__SCF_CONFIRMED_INVOICES[id]=url;
          return true;
        }
      }catch(error){console.warn('Invoice verification:',error?.message||error);}
      if(window.__SCF_CONFIRMED_INVOICES?.[id]===url)return true;
      if(!pending)return false;
    }
    await new Promise(resolve=>setTimeout(resolve,150));
  }
};
window.scfWaitForOrderTripSync=async function(orderId,tripId,expectedProduction,timeoutMs=50000){
  const id=String(orderId),destination=String(tripId||''),actor=String(window.__SCF_ACCESS_CONTEXT?.employeeId||''),deadline=Date.now()+timeoutMs;
  const matches=row=>!!row&&String(row.tripId||'')===destination&&row.tripAssignMode==='manual'&&(!expectedProduction||Object.entries(expectedProduction).every(([key,value])=>String(row[key]||'')===String(value||'')));
  if(!navigator.onLine)return false;
  window.scfSendCollectionsNow(['scf_orders','scf_trips']).catch(error=>console.warn('Order transfer sync:',error?.message||error));
  let verifyAfter=Date.now()+Math.min(5000,timeoutMs/3);
  while(Date.now()<deadline){
    if(String(window.__SCF_ACCESS_CONTEXT?.employeeId||'')!==actor||!navigator.onLine)return false;
    const pending=readSyncQueue().scf_orders||scfDebouncedWrites.scf_orders;
    const queued=Array.isArray(pending?.patches)?pending.patches.find(p=>String(p.id)===id)?.value:Array.isArray(pending?.value)?pending.value.find(o=>String(o.id)===id):null;
    if(queued&&!matches(queued))return false;
    // Read the specific server record, even after a reload or an unrelated pending write.
    // Never infer success from the local row or from an empty collection queue.
    if(typeof serverLoadOrderSyncRecords==='function'&&(!pending||Date.now()>=verifyAfter)){
      verifyAfter=Date.now()+5000;
      try{
        const saved=await serverLoadOrderSyncRecords([id],Math.max(1,Math.min(10000,deadline-Date.now())));
        if(String(window.__SCF_ACCESS_CONTEXT?.employeeId||'')!==actor)return false;
        const row=saved?.items?.find(o=>String(o.id)===id);
        if(matches(row))return true;
      }catch(error){console.warn('Transfer verification:',error?.message||error);}
      if(!pending)return false;
    }
    await new Promise(resolve=>setTimeout(resolve,150));
  }
  return false;
};
window.scfWaitForTripDriverSync=async function(tripId,driverId,orderIds,timeoutMs=6000){
  if(!navigator.onLine)return false;
  // Gửi ngay các thay đổi đã xếp hàng; không giữ cửa sổ chờ toàn bộ thời gian
  // timeout HTTP hoặc các lần thử lại của máy chủ.
  // Hai collection vốn độc lập: gửi cùng lúc và không đợi các nhóm dữ liệu
  // khác trong hàng đợi. Mỗi collection vẫn giữ chuỗi ghi riêng chống gửi trùng.
  window.scfSendCollectionsNow(['scf_orders','scf_trips']).catch(error=>console.warn('Trip driver sync:',error?.message||error));
  const results=await Promise.all(['scf_trips','scf_orders'].map(key=>window.scfWaitForCollectionSync(key,timeoutMs)));
  if(results.some(ok=>!ok))return false;
  const trip=(scfRemoteSnapshots.get('scf_trips')||[]).find(item=>String(item.id)===String(tripId));
  if(String(trip?.driverId||'')!==String(driverId)||trip?.driverAssignMode!=='manual')return false;
  const orders=new Map((scfRemoteSnapshots.get('scf_orders')||[]).map(order=>[String(order.id),order]));
  return (orderIds||[]).every(id=>{const order=orders.get(String(id));return String(order?.tripId||'')===String(tripId)&&order?.tripAssignMode==='manual';});
};
window.addEventListener('online',()=>flushPendingWrites());
window.addEventListener('offline',()=>setSyncState('offline','Mất kết nối mạng'));
window.addEventListener('pagehide',persistSyncQueueNow);
document.addEventListener('visibilitychange',()=>{if(document.hidden)persistSyncQueueNow();});
setSyncState(navigator.onLine?'idle':'offline');
if(navigator.onLine&&Object.keys(readSyncQueue()).length)setTimeout(()=>flushPendingWrites(),1500);

// ─── V1015: kho lưu đơn & chuyến cũ (bước 3 tách dữ liệu) ───────────────────────────────
// Khối hằng ngày (scf_orders / scf_trips) chỉ giữ ~7 ngày gần nhất khi công tắc BẬT (bước 4). Đơn cũ hơn nằm trong
// kho lưu theo ngày trên máy chủ. App chỉ tải phần kho lưu khi màn hình cần xem ngày/tháng cũ, ghép vào danh sách
// để mọi màn hình dùng như trước. Khi lưu: bản kho lưu không đổi → bỏ ra (không gửi lại); đơn cũ bị sửa/xóa → gọi
// máy chủ đưa đơn đó về khối hằng ngày trước, rồi lưu bằng đường bình thường (đủ kiểm tra quyền, nhật ký, thông báo).
// Công tắc TẮT → máy chủ báo enabled:false, app không tải gì.
const SCF_ARCHIVE_KEYS={scf_orders:'orders',scf_trips:'trips'};
const scfArchiveItems={scf_orders:new Map(),scf_trips:new Map()};
const scfArchiveMonths=new Map();      // 'YYYY-MM' → chữ ký các ngày đã tải
const scfArchiveMonthTasks=new Map();
let scfArchiveInfo=null,scfArchiveInfoAt=0,scfArchiveInfoTask=null;
const scfArchiveRestoreChains={};
// V1017: 2 phút (trước 10 phút) — chỉ hỏi khi xem ngày cũ, nên ngắn hơn để thấy ngay ngày vừa chuyển lúc 0h05.
const SCF_ARCHIVE_INFO_TTL_MS=2*60000;
window.scfArchiveResetInfo=()=>{scfArchiveInfo=null;scfArchiveInfoAt=0;};
function scfArchiveNormalize(key,items){const list=Array.isArray(items)?items.filter(item=>item&&String(item.id||'').trim()):[];return key==='scf_orders'&&typeof normalizeOrdersForStorage==='function'?normalizeOrdersForStorage(list):list;}
function scfArchiveSame(a,b){return a===b||JSON.stringify(a)===JSON.stringify(b);}
function scfArchiveIso(value){
  const s=String(value||'').trim();
  if(/^\d{4}-\d{2}-\d{2}/.test(s))return s.slice(0,10);
  const m=s.match(/^(\d{2})\/(\d{2})\/(\d{4})/);return m?m[3]+'-'+m[2]+'-'+m[1]:'';
}
function scfArchiveMonthsBetween(from,to){
  const a=scfArchiveIso(from),b=scfArchiveIso(to||from);if(!a||!b)return [];
  const [lo,hi]=a<=b?[a,b]:[b,a],out=[];let y=Number(lo.slice(0,4)),m=Number(lo.slice(5,7));
  const endY=Number(hi.slice(0,4)),endM=Number(hi.slice(5,7));
  while((y<endY||(y===endY&&m<=endM))&&out.length<13){out.push(y+'-'+String(m).padStart(2,'0'));m++;if(m>12){m=1;y++;}}
  return out;
}
// Ghép bản kho lưu vào danh sách vừa tải từ máy chủ. Máy chủ đã có mã đó ở khối hằng ngày (bản khác) → bản máy chủ thắng.
function scfArchiveMergeServer(key,arr){
  const reg=scfArchiveItems[key];if(!reg||!reg.size||!Array.isArray(arr))return arr;
  const present=new Set();
  for(const item of arr){const id=String(item?.id||'');if(!reg.has(id))continue;present.add(id);if(!scfArchiveSame(item,reg.get(id)))reg.delete(id);}
  const extra=[];for(const [id,item] of reg)if(!present.has(id))extra.push(item);
  return extra.length?arr.concat(extra):arr;
}
window.scfArchiveMergeServer=scfArchiveMergeServer;
window.scfArchiveHasItems=key=>!!scfArchiveItems[key]?.size;
window.scfArchiveIsArchived=(key,id)=>!!scfArchiveItems[key]?.has(String(id||''));
async function scfArchiveLoadInfo(force=false){
  if(!force&&scfArchiveInfo&&Date.now()-scfArchiveInfoAt<SCF_ARCHIVE_INFO_TTL_MS)return scfArchiveInfo;
  if(scfArchiveInfoTask)return scfArchiveInfoTask;
  scfArchiveInfoTask=(async()=>{
    try{
      if(typeof invokeScfAuth!=='function'||!serverAuthEnabled()||window.__SCF_OFFLINE_MODE)return null;
      const {data,error}=await invokeScfAuth({body:{action:'order_archive',operation:'days',kind:'both'}},15000);
      // Máy chủ cũ / chưa chạy SQL / lỗi: coi như TẮT trong 10 phút, không hỏi lại liên tục.
      if(error||!data?.ok||data.ready===false){scfArchiveInfo={enabled:false,days:{orders:[],trips:[]}};scfArchiveInfoAt=Date.now();return scfArchiveInfo;}
      scfArchiveInfo={enabled:data.enabled===true,days:{orders:data.days?.orders||[],trips:data.days?.trips||[]}};scfArchiveInfoAt=Date.now();
      return scfArchiveInfo;
    }catch{return scfArchiveInfo;}finally{scfArchiveInfoTask=null;}
  })();
  return scfArchiveInfoTask;
}
function scfArchiveMonthSignature(info,month){
  return ['orders','trips'].map(kind=>(info?.days?.[kind]||[]).filter(d=>String(d.day||'').startsWith(month)).map(d=>d.day+':'+d.count).join(',')).join('|');
}
async function scfArchiveLoadMonth(month,signature){
  const [y,m]=month.split('-').map(Number),last=new Date(y,m,0).getDate();
  const {data,error}=await invokeScfAuth({body:{action:'order_archive',operation:'read',kind:'both',from:month+'-01',to:month+'-'+String(last).padStart(2,'0')}},60000);
  if(error||!data?.ok)throw Error(data?.error||error?.message||'Chưa tải được đơn cũ.');
  let changed=false;
  for(const [key,kind] of Object.entries(SCF_ARCHIVE_KEYS)){
    const reg=scfArchiveItems[key];
    // Bỏ bản cũ của tháng này (đơn có thể đã được đưa về) rồi nạp lại.
    for(const [id,item] of reg)if(scfArchiveIso(item?.deliveryDate).startsWith(month)){reg.delete(id);changed=true;}
    for(const item of scfArchiveNormalize(key,data[kind]))if(!scfArchiveRestoreChains[key]?.ids?.has(String(item.id))){reg.set(String(item.id),item);changed=true;}
  }
  scfArchiveMonths.set(month,signature);
  return changed;
}
// Màn hình gọi khi cần xem đơn/chuyến từ ngày from đến ngày to (ISO hoặc DD/MM/YYYY). Trả về true nếu vừa nạp thêm.
// Kho lưu không bao giờ giữ 3 ngày gần nhất (máy chủ chặn giữ < 3 ngày): xem từ hôm kia trở về sau thì không cần hỏi máy chủ.
function scfArchiveRecentCut(now=new Date()){
  const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()-2);
  return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
}
window.scfArchiveEnsureRange=async function(from,to){
  const a=scfArchiveIso(from),b=scfArchiveIso(to||from);
  if(a&&b&&(a<=b?a:b)>=scfArchiveRecentCut())return false;
  const months=scfArchiveMonthsBetween(from,to);if(!months.length)return false;
  // Công tắc chỉ quyết định có chuyển thêm hay không; kho lưu còn dữ liệu (kể cả khi đã TẮT) thì vẫn phải đọc.
  const info=await scfArchiveLoadInfo();if(!info?.enabled&&!(info?.days?.orders||[]).length&&!(info?.days?.trips||[]).length)return false;
  let changed=false;
  for(const month of months){
    const signature=scfArchiveMonthSignature(info,month);
    if(!signature.replace(/\|/g,'')){if(scfArchiveMonths.has(month))scfArchiveMonths.delete(month);continue;}
    if(scfArchiveMonths.get(month)===signature)continue;
    if(!scfArchiveMonthTasks.has(month))scfArchiveMonthTasks.set(month,scfArchiveLoadMonth(month,signature).finally(()=>scfArchiveMonthTasks.delete(month)));
    try{if(await scfArchiveMonthTasks.get(month))changed=true;}
    catch(e){window.showToast?.(e.message||'Chưa tải được đơn cũ tháng '+month.slice(5)+'/'+month.slice(0,4)+'.','warn');}
  }
  if(changed)window.dispatchEvent(new CustomEvent('scf-archive-loaded'));
  return changed;
};
// Hook cho màn hình: tự tải kho lưu theo khoảng ngày đang xem.
function useScfArchiveRange(from,to){
  const key=String(from||'')+'|'+String(to||'');
  React.useEffect(()=>{if(from)window.scfArchiveEnsureRange(from,to||from);},[key]);
}
window.useScfArchiveRange=useScfArchiveRange;
// Tách danh sách sắp lưu: bỏ bản kho lưu không đổi; đơn cũ bị sửa (hoặc vài đơn cũ bị xóa) → cần đưa về trước.
function scfArchiveSplit(key,val,patches,mode){
  const reg=scfArchiveItems[key];if(!reg?.size||!Array.isArray(val))return {value:val,patches,restore:[]};
  const keep=[],restore=[],seen=new Set();
  for(const item of val){
    const id=String(item?.id||'');if(!reg.has(id)){keep.push(item);continue;}
    seen.add(id);if(scfArchiveSame(item,reg.get(id)))continue;
    if(mode==='auto-trips')continue;   // lượt tạo chuyến tự động không được đụng chuyến cũ
    restore.push(id);keep.push(item);
  }
  // Chỉ coi là "xóa" khi danh sách vẫn còn các đơn cũ khác (người dùng xóa vài đơn), không phải danh sách mới tải từ máy chủ.
  if(mode!=='auto-trips'&&seen.size){const missing=[...reg.keys()].filter(id=>!seen.has(id));if(missing.length&&missing.length<=10)restore.push(...missing);}
  const restoring=new Set(restore);
  return {value:keep,patches:Array.isArray(patches)?patches.filter(p=>!reg.has(String(p?.id||''))||restoring.has(String(p.id))):patches,restore};
}
async function scfArchiveRestore(key,ids){
  const {data,error}=await invokeScfAuth({body:{action:'order_archive',operation:'unarchive',kind:SCF_ARCHIVE_KEYS[key],ids}},30000);
  if(error||!data?.ok)throw Error(data?.error||error?.message||'Chưa đưa được đơn cũ về để lưu.');
  const reg=scfArchiveItems[key];ids.forEach(id=>reg.delete(String(id)));
  const items=scfArchiveNormalize(key,data.items),got=new Set(items.map(item=>String(item.id)));
  const snap=scfRemoteSnapshots.get(key);
  if(Array.isArray(snap))scfRemoteSnapshots.set(key,snap.filter(item=>!got.has(String(item?.id||''))).concat(syncSnapshot(items)));
  if(data.updatedAt)scfRemoteVersions.set(key,String(data.updatedAt));
  // V1017: máy chủ đưa về kèm liên kết (đơn ↔ chuyến). Bỏ các mục đó khỏi danh sách kho lưu trên máy và ghi vào bản gốc
  // để lần lưu sau không coi là mục mới. Không đổi phiên bản của nhóm kia: lần lưu sau gộp với máy chủ như bình thường.
  for(const [kind,part] of Object.entries(data.linked||{})){
    const otherKey='scf_'+kind;if(!SCF_ARCHIVE_KEYS[otherKey]||otherKey===key)continue;
    const linkedItems=scfArchiveNormalize(otherKey,part?.items);if(!linkedItems.length)continue;
    const lgot=new Set(linkedItems.map(item=>String(item.id)));lgot.forEach(id=>scfArchiveItems[otherKey].delete(id));
    const lsnap=scfRemoteSnapshots.get(otherKey);
    if(Array.isArray(lsnap))scfRemoteSnapshots.set(otherKey,lsnap.filter(item=>!lgot.has(String(item?.id||''))).concat(syncSnapshot(linkedItems)));
  }
  return items;
}
function scfArchiveRestoreThen(key,ids,next){
  const chain=scfArchiveRestoreChains[key]||(scfArchiveRestoreChains[key]={promise:Promise.resolve(),ids:new Set()});
  ids.forEach(id=>chain.ids.add(String(id)));
  setSyncState('syncing','Đang mở lại đơn cũ để lưu');
  chain.promise=chain.promise.catch(()=>{}).then(async()=>{
    const todo=ids.map(String).filter(id=>scfArchiveItems[key].has(id));
    for(let attempt=1;todo.length;attempt++){
      try{await scfArchiveRestore(key,todo);break;}
      catch(e){
        if(attempt>=3){window.showToast?.('Chưa lưu được thay đổi đơn cũ: '+(e.message||'lỗi kết nối')+'. Hãy thử lại.','error',10000);setSyncState('error','Chưa mở lại được đơn cũ');throw e;}
        await new Promise(done=>setTimeout(done,2000*attempt));
      }
    }
    ids.forEach(id=>chain.ids.delete(String(id)));
    return next();
  });
  return chain.promise.catch(()=>false);
}
function mkSet(key,setter){return valOrFn=>{
  const access=window.__SCF_ACCESS_CONTEXT;
  if(access?.readOnly&&!(key==='scf_orders'&&access.reportInvoiceUpload)){
    return;
  }
  setter(prev=>{
    const nextRaw=typeof valOrFn==='function'?valOrFn(prev):valOrFn;
    if(nextRaw===prev)return prev;
    if(access?.readOnly&&!scfOnlyMissingInvoiceChanges(prev,nextRaw))return prev;
    const next=key==='scf_orders'?normalizeOrdersForStorage(nextRaw):nextRaw;
    const patches=key==='scf_orders'?collectionRecordPatches(prev,next):null;
    // An empty diff means no edit, not a request to rewrite the collection.
    if(Array.isArray(patches)&&!patches.length)return prev;
    dbSetWithMode(key,next,'',{patches});return next;
  });
};}
// Keep the native picker attached until camera selection is delivered on mobile.
function scfPickPhoto(onFile,source='camera'){
  const input=document.createElement('input');
  input.type='file';input.accept='image/*';
  if(source==='camera')input.capture='environment';
  input.style.cssText='position:fixed;left:-9999px;width:1px;height:1px;opacity:0';
  const cleanup=()=>input.remove();
  input.oncancel=cleanup;
  input.onchange=()=>{
    const file=input.files&&input.files[0];
    cleanup();
    if(file)Promise.resolve(onFile(file)).catch(error=>window.showToast(error.message||'Không lưu được ảnh.','error'));
  };
  document.body.appendChild(input);
  try{input.click();}catch(error){cleanup();throw error;}
}
function resizeImageFile(file,max=1280,quality=.72){
  return new Promise((resolve,reject)=>{
    const objectUrl=URL.createObjectURL(file);
    const release=()=>URL.revokeObjectURL(objectUrl);
    try{
      const img=new Image();
      img.onload=()=>{
        try{
        const scale=Math.min(1,max/Math.max(img.width,img.height));
        const canvas=document.createElement('canvas');
        canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
        const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,canvas.width,canvas.height);
        const dataUrl=canvas.toDataURL('image/jpeg',quality);
        canvas.toBlob(blob=>{canvas.width=canvas.height=1;blob?resolve({blob,dataUrl}):reject(new Error('Không nén được ảnh.'));},'image/jpeg',quality);
        }catch(error){reject(error);}finally{release();}
      };
      img.onerror=()=>{release();reject(new Error('Không đọc được ảnh.'));};
      img.src=objectUrl;
    }catch(error){release();reject(error);}
  });
}
async function uploadPhoto(file,folder='delivery',options={}){
  const img=await resizeImageFile(file,options.max||1280,options.quality||.72);
  if(options.onPrepared)await options.onPrepared(img.dataUrl);
  if(!sb){
    if(options.requireRemote)throw new Error('Chưa kết nối được kho ảnh. Vui lòng kiểm tra mạng rồi thử lại.');
    return img.dataUrl;
  }
  const clean=(file.name||'photo.jpg').toLowerCase().replace(/[^a-z0-9.]+/g,'-').replace(/-+/g,'-');
  const path=folder+'/'+new Date().toISOString().slice(0,10)+'/'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8)+'-'+clean.replace(/\.[^.]+$/,'')+'.jpg';
  try{
    const{error}=await withRemoteTimeout(sb.storage.from(SUPA_PHOTO_BUCKET).upload(path,img.blob,{contentType:'image/jpeg',upsert:false}),30000);
    if(error)throw error;
    const signedUrl=await withRemoteTimeout(createPrivatePhotoUrl(path),15000);
    if(!signedUrl)throw new Error('Không tạo được đường dẫn ảnh bảo mật.');
    return signedUrl;
  }catch(e){
    console.warn('Upload Supabase Storage:',e.message||e);
    if(options.requireRemote)throw new Error('Không tải được ảnh lên kho lưu trữ: '+(e.message||e));
    window.showToast('Chưa upload được ảnh lên Supabase Storage. App tạm lưu ảnh trên máy này. Kiểm tra bucket '+SUPA_PHOTO_BUCKET+' và policy upload/read.','error');
    return img.dataUrl;
  }
}

// V996: XEM NGOẠI TUYẾN. Khi có mạng, mỗi bộ dữ liệu đã tải được chép (chỉ để xem) vào IndexedDB của máy;
// đơn hàng / chuyến chỉ giữ hôm qua, hôm nay, ngày mai (giờ Việt Nam). Mất mạng lúc mở app: dùng bản chép
// (tối đa 3 ngày kể từ lần có mạng, máy còn phiên đăng nhập) ở chế độ chỉ xem. Đăng xuất thì xóa.
const SCF_OFFLINE_DB='scf-offline-v1',SCF_OFFLINE_MAX_AGE_MS=3*86400000,SCF_OFFLINE_DATED_KEYS=new Set(['scf_orders','scf_trips']);
let scfOfflineDbPromise=null,scfOfflinePending=null,scfOfflineTimer=null;
function scfOfflineDb(){
  if(typeof indexedDB==='undefined')return Promise.reject(new Error('Máy không hỗ trợ lưu ngoại tuyến.'));
  return scfOfflineDbPromise||(scfOfflineDbPromise=new Promise((resolve,reject)=>{
    const request=indexedDB.open(SCF_OFFLINE_DB,1);
    request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('snap'))request.result.createObjectStore('snap');};
    request.onsuccess=()=>resolve(request.result);request.onerror=()=>{scfOfflineDbPromise=null;reject(request.error);};
  }));
}
function scfOfflineStore(mode,work){return scfOfflineDb().then(db=>new Promise((resolve,reject)=>{const tx=db.transaction('snap',mode),req=work(tx.objectStore('snap'));tx.oncomplete=()=>resolve(req?.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);}));}
function scfOfflineDayKeys(now=Date.now()){
  return [-1,0,1].map(offset=>new Date(now+7*3600000+offset*86400000).toISOString().slice(0,10).replace(/-/g,''));
}
function scfOfflineDateKey(value){
  const match=String(value||'').trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  return match?match[3]+match[2].padStart(2,'0')+match[1].padStart(2,'0'):'';
}
// Đơn / chuyến: chỉ hôm qua → ngày mai. Bộ dữ liệu khác giữ nguyên (đã giới hạn theo quyền xem của tài khoản).
function scfOfflineTrim(key,value,now=Date.now()){
  if(!SCF_OFFLINE_DATED_KEYS.has(key)||!Array.isArray(value))return value;
  const days=new Set(scfOfflineDayKeys(now));
  return value.filter(row=>days.has(scfOfflineDateKey(row?.deliveryDate)));
}
async function scfOfflineRead(){try{return await scfOfflineStore('readonly',store=>store.get('last'))||null;}catch{return null;}}
function scfOfflineFlush(){
  const snap=scfOfflinePending;scfOfflineTimer=null;if(!snap)return Promise.resolve();
  return scfOfflineStore('readwrite',store=>store.put(snap,'last')).catch(error=>console.warn('Lưu dữ liệu ngoại tuyến:',error?.message||error));
}
function scfOfflineSchedule(){if(scfOfflineTimer)clearTimeout(scfOfflineTimer);scfOfflineTimer=setTimeout(scfOfflineFlush,3000);}
// Gọi khi đăng nhập có mạng thành công: giữ bản chép cũ của cùng tài khoản (màn chưa mở lại vẫn còn), tài khoản khác thì làm mới.
window.scfOfflineSetIdentity=async function({employeeId,authUserId,current,employees}){
  if(window.__SCF_OFFLINE_MODE)return;
  const previous=await scfOfflineRead(),same=previous&&String(previous.employeeId)===String(employeeId);
  const collections={};
  if(same)Object.entries(previous.collections||{}).forEach(([key,item])=>{if(item&&Date.now()-Number(item.savedAt||0)<=SCF_OFFLINE_MAX_AGE_MS)collections[key]=item;});
  scfOfflinePending={version:1,employeeId:String(employeeId),authUserId:String(authUserId||''),current,employees:employees||[],savedAt:Date.now(),collections};
  scfOfflineSchedule();
};
window.scfOfflineRemember=function(key,value){
  if(window.__SCF_OFFLINE_MODE||!scfOfflinePending||value===undefined)return;
  const trimmed=scfOfflineTrim(key,value);
  try{if(JSON.stringify(trimmed).length>12*1024*1024)return;}catch{return;}
  scfOfflinePending.collections[key]={value:trimmed,savedAt:Date.now()};scfOfflinePending.savedAt=Date.now();
  scfOfflineSchedule();
};
window.scfOfflineClear=async function(){
  scfOfflinePending=null;if(scfOfflineTimer){clearTimeout(scfOfflineTimer);scfOfflineTimer=null;}
  try{await scfOfflineStore('readwrite',store=>store.delete('last'));}catch{}
};
// Máy còn phiên đăng nhập của đúng tài khoản đã lưu (đăng xuất thì Supabase xóa phiên).
function scfOfflineHasSession(authUserId){
  try{
    for(let i=0;i<localStorage.length;i++){
      const key=localStorage.key(i);if(!/^sb-.+-auth-token$/.test(String(key||'')))continue;
      const parsed=JSON.parse(localStorage.getItem(key)||'null'),session=parsed?.currentSession||parsed;
      if(session?.user?.id&&(!authUserId||String(session.user.id)===String(authUserId)))return true;
    }
  }catch{}
  return false;
}
window.scfOfflineLoad=async function(now=Date.now()){
  const snap=await scfOfflineRead();
  if(!snap||!snap.current||!scfOfflineHasSession(snap.authUserId))return null;
  const collections={};
  Object.entries(snap.collections||{}).forEach(([key,item])=>{if(item&&now-Number(item.savedAt||0)<=SCF_OFFLINE_MAX_AGE_MS)collections[key]={...item,value:scfOfflineTrim(key,item.value,now)};});
  if(!Object.keys(collections).length)return null;
  return {...snap,collections};
};
window.scfOfflineCollection=function(key){
  const item=window.__SCF_OFFLINE_MODE?.collections?.[key];
  if(!item)throw new Error('Đang mất mạng — màn hình này chưa được tải khi có mạng nên chưa xem được.');
  return item.value;
};
