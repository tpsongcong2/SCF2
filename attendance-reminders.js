/* V924: nhắc chấm công — thông báo điện thoại (Web Push dùng chung với thông báo đơn hàng) + mục Thông báo trong app. */
const SCF_REMINDER_PAGES=['attendance','attendance_today'];
async function scfAttendanceReminderRequest(operation,data={}){
  const {data:result,error}=await invokeScfAuth({body:{action:'attendance_reminders',operation,...data}},20000);
  if(error||!result?.ok)throw Error(result?.error||'Chưa kết nối được nhắc chấm công. Cần dán gói máy chủ scf-auth V924.');
  return result;
}
function scfReminderTime(iso){
  const d=new Date(iso);if(!Number.isFinite(d.getTime()))return'';
  const p=n=>String(n).padStart(2,'0');
  return p(d.getHours())+':'+p(d.getMinutes())+' '+p(d.getDate())+'/'+p(d.getMonth()+1)+'/'+d.getFullYear();
}
function scfReminderAsNotification(item){
  return{id:'REM:'+item.id,reminderId:String(item.id),kind:'attendance-reminder',title:item.title||'Nhắc chấm công',message:item.body||'',
    icon:item.kind==='manager'?'ti-users':item.kind==='forgot_out'?'ti-logout-2':'ti-clock-exclamation',
    targetPage:SCF_REMINDER_PAGES.includes(item.page)?item.page:'attendance',createdAtIso:item.created_at||'',createdAt:scfReminderTime(item.created_at),readAt:item.read_at||''};
}
// Tải lời nhắc của người đang đăng nhập: khi mở app, khi quay lại app (tối đa 2 phút/lần) và mỗi 5 phút khi app đang mở.
function useAttendanceReminders(user){
  const[items,setItems]=useState([]);
  const lastRef=useRef(0),idRef=useRef('');
  const id=String(user?.id||'');idRef.current=id;
  const refresh=async force=>{
    const current=idRef.current;if(!current||(!force&&Date.now()-lastRef.current<120000))return;
    lastRef.current=Date.now();
    try{const result=await scfAttendanceReminderRequest('list');if(idRef.current===current)setItems((result.items||[]).map(scfReminderAsNotification));}catch{}
  };
  const refreshRef=useRef(refresh);refreshRef.current=refresh;
  useEffect(()=>{
    setItems([]);lastRef.current=0;if(!id)return;
    const first=setTimeout(()=>refreshRef.current(true),2500);
    const onVisible=()=>{if(document.visibilityState==='visible')refreshRef.current(false);};
    const onRefresh=()=>refreshRef.current(true);
    const timer=setInterval(()=>{if(document.visibilityState==='visible')refreshRef.current(true);},5*60000);
    document.addEventListener('visibilitychange',onVisible);window.addEventListener('scf-attendance-reminder-refresh',onRefresh);
    return()=>{clearTimeout(first);clearInterval(timer);document.removeEventListener('visibilitychange',onVisible);window.removeEventListener('scf-attendance-reminder-refresh',onRefresh);};
  },[id]);
  const markRead=async target=>{
    const all=target==='all',reminderId=all?'':String(target||'').replace(/^REM:/,'');
    if(!all&&!reminderId)return;
    setItems(prev=>prev.map(n=>(all||n.reminderId===reminderId)&&!n.readAt?{...n,readAt:'đã đọc'}:n));
    try{await scfAttendanceReminderRequest('read',all?{all:true}:{ids:[reminderId]});}catch{}
  };
  return{items,unread:items.filter(n=>!n.readAt).length,markRead,refresh:()=>refreshRef.current(true)};
}
async function scfReminderPushState(user){
  if(!window.isSecureContext||!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window))return'unsupported';
  if(Notification.permission!=='granted')return'off';
  try{if(localStorage.getItem('scf_production_push_disabled_'+user?.id)==='1')return'off';}catch{}
  const registration=await navigator.serviceWorker.getRegistration();
  const subscription=await registration?.pushManager?.getSubscription();
  return subscription?'on':'off';
}
// Thẻ mời nhân viên bật nhắc trên điện thoại (chỉ hiện khi máy này chưa bật).
function ScfReminderOptIn({currentUser,show}){
  const[state,setState]=useState('checking'),[busy,setBusy]=useState(false);
  useEffect(()=>{let alive=true;if(!show)return;scfReminderPushState(currentUser).then(value=>{if(alive)setState(value);}).catch(()=>{if(alive)setState('off');});return()=>{alive=false;};},[currentUser?.id,show]);
  if(!show||state==='checking'||state==='on')return null;
  const enable=async()=>{
    setBusy(true);
    try{await scfEnableProductionPush(currentUser);setState('on');window.showToast('Đã bật nhắc chấm công trên thiết bị này.','success');}
    catch(error){window.showToast(error.message,'warn');}
    finally{setBusy(false);}
  };
  return h('div',{className:'card att-reminder-optin'},
    h('i',{className:'ti ti-bell-ringing'}),
    h('div',null,h('b',null,'Nhận nhắc chấm công trên điện thoại'),
      h('small',null,state==='unsupported'?'Thiết bị này chưa nhận được thông báo. Trên iPhone: thêm SCFOOD vào Màn hình chính rồi mở app từ biểu tượng đó.':'App nhắc trước giờ vào ca 15 phút, khi quá giờ vào ca chưa chấm và khi quên chấm ra.')),
    state!=='unsupported'&&h('button',{className:'btn-p',disabled:busy,onClick:enable},busy?'Đang bật…':'Bật nhắc'));
}
async function scfGenerateVapidKeys(){
  if(!window.crypto?.subtle)throw Error('Trình duyệt không hỗ trợ tạo khóa. Hãy mở app bằng Chrome hoặc Edge mới.');
  const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
  const jwk=await crypto.subtle.exportKey('jwk',pair.privateKey),raw=new Uint8Array(await crypto.subtle.exportKey('raw',pair.publicKey));
  const b64=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  const random=new Uint8Array(32);crypto.getRandomValues(random);
  return{publicKey:b64(raw),privateKey:String(jwk.d||''),dispatchSecret:b64(random)};
}
function scfCopyText(text,label){
  const done=()=>window.showToast('Đã chép '+label+'.','success');
  try{navigator.clipboard.writeText(text).then(done,()=>window.showToast('Không chép được, hãy bôi đen và chép tay.','warn'));}catch{window.showToast('Không chép được, hãy bôi đen và chép tay.','warn');}
}
// Admin: kiểm tra cấu hình, tạo khóa lần đầu, gửi thử.
function ScfAttendanceReminderSettings({currentUser}){
  const[status,setStatus]=useState(null),[error,setError]=useState(''),[keys,setKeys]=useState(null),[busy,setBusy]=useState(''),[showSetup,setShowSetup]=useState(false);
  const load=async()=>{
    setBusy('load');setError('');
    try{setStatus(await scfAttendanceReminderRequest('status'));}catch(e){setStatus(null);setError(e.message);}
    finally{setBusy('');}
  };
  useEffect(()=>{load();},[]);
  const generate=async()=>{try{setKeys(await scfGenerateVapidKeys());}catch(e){window.showToast(e.message,'warn');}};
  const enableHere=async()=>{
    setBusy('enable');
    try{await scfEnableProductionPush(currentUser);window.showToast('Đã bật thông báo trên máy này.','success');await load();}
    catch(e){window.showToast(e.message,'warn');}finally{setBusy('');}
  };
  const sendTest=async()=>{
    setBusy('test');
    try{
      const result=await scfAttendanceReminderRequest('test');
      window.dispatchEvent(new Event('scf-attendance-reminder-refresh'));
      if(result.sent)window.showToast('Đã gửi thử tới '+result.sent+' thiết bị của bạn.','success');
      else window.showToast('Đã tạo nhắc thử trong mục Thông báo. Điện thoại chưa nhận vì '+(result.pushConfigured?'tài khoản này chưa bật thông báo trên thiết bị nào':'máy chủ chưa có khóa thông báo')+'.','warn',7000);
    }catch(e){window.showToast(e.message,'warn');}finally{setBusy('');}
  };
  const s=status||{},serverKeys=!!(s.vapid&&s.dispatchSecret),allOk=serverKeys&&s.pushTable&&s.table&&s.ready;
  const check=(ok,label,hint)=>h('div',{className:'att-rem-check '+(ok?'ok':'bad')},
    h('i',{className:'ti '+(ok?'ti-circle-check':'ti-alert-circle')}),
    h('div',null,h('b',null,label),!ok&&hint&&h('small',null,hint)));
  const url=(typeof SUPA_URL==='string'?SUPA_URL:'https://<ma-du-an>.supabase.co')+'/functions/v1/scf-auth';
  const secretForSql=keys?.dispatchSecret||'<giá trị SCF_PUSH_DISPATCH_SECRET>';
  const sql="select vault.create_secret('"+url+"','scf_production_push_url');\nselect vault.create_secret('"+secretForSql+"','scf_production_push_secret');";
  const field=(name,value)=>h('div',{className:'att-rem-key',key:name},h('code',null,name),h('input',{readOnly:true,value,onFocus:e=>e.target.select()}),h('button',{type:'button',onClick:()=>scfCopyText(value,name)},h('i',{className:'ti ti-copy'})));
  return h('div',{className:'card att-reminder-settings'},
    h('div',{className:'attendance-manager-title'},h('i',{className:'ti ti-bell-ringing'}),' Nhắc chấm công'),
    h('div',{className:'att-rem-rules'},'Nhắc người đã được xếp lịch ca: trước giờ vào ca 15 phút; quá giờ vào ca 15 phút chưa chấm; 30 phút sau giờ hết ca chưa chấm ra. Quá giờ vào ca 15 phút, Admin và người có quyền "Tình hình chấm công hôm nay" nhận danh sách người chưa chấm. Người nghỉ phép đã duyệt hoặc nghỉ tuần theo lịch không bị nhắc.'),
    error&&h('div',{className:'att-rem-error'},h('i',{className:'ti ti-alert-triangle'}),' ',error),
    status&&h('div',{className:'att-rem-checks'},
      check(serverKeys,'1. Khóa thông báo trên máy chủ','Tạo khóa ở mục "Hướng dẫn cài đặt" bên dưới rồi dán vào Supabase → Edge Functions → Secrets.'),
      check(s.pushTable,'2. Bảng thông báo điện thoại','Chạy file supabase/migrations/20261023_production_push.sql trong Supabase SQL Editor.'),
      check(s.table,'3. Bảng nhắc chấm công','Chạy file supabase/migrations/20261129_attendance_reminders.sql trong Supabase SQL Editor.'),
      check(s.ready,'4. Lịch chạy 5 phút một lần','Sau bước 3, chạy 2 lệnh vault.create_secret ở mục "Hướng dẫn cài đặt".'),
      check(s.meSubscribed,'5. Máy này đã bật thông báo','Bấm "Bật thông báo trên máy này".'),
      h('div',{className:'att-rem-count'},'Số người đã bật thông báo trên điện thoại: ',h('b',null,s.subscribedPeople||0))),
    h('div',{className:'att-rem-actions'},
      h('button',{type:'button',disabled:!!busy,onClick:load},h('i',{className:'ti ti-refresh'}),busy==='load'?' Đang kiểm tra…':' Kiểm tra lại'),
      h('button',{type:'button',disabled:!!busy||!status,onClick:enableHere},h('i',{className:'ti ti-device-mobile'}),' Bật thông báo trên máy này'),
      h('button',{type:'button',className:'btn-p',disabled:!!busy||!status,onClick:sendTest},h('i',{className:'ti ti-send'}),busy==='test'?' Đang gửi…':' Gửi thử cho tôi'),
      h('button',{type:'button',onClick:()=>setShowSetup(v=>!v)},h('i',{className:'ti ti-book'}),showSetup?' Ẩn hướng dẫn':' Hướng dẫn cài đặt')),
    (showSetup||(status&&!allOk))&&h('div',{className:'att-rem-setup'},
      h('b',null,'Hướng dẫn cài đặt (làm một lần)'),
      h('ol',null,
        h('li',null,serverKeys?'Máy chủ đã có khóa thông báo — không cần tạo lại (tạo lại sẽ làm mọi điện thoại phải bật thông báo lại).':
          h('span',null,'Bấm ',h('button',{type:'button',onClick:generate},'Tạo khóa'),' rồi vào Supabase → Edge Functions → Secrets, thêm 4 giá trị dưới đây. Khóa chỉ hiện trên màn hình này, app không lưu lại.')),
        !serverKeys&&keys&&h('li',{className:'att-rem-keys'},
          field('SCF_VAPID_PUBLIC_KEY',keys.publicKey),field('SCF_VAPID_PRIVATE_KEY',keys.privateKey),
          field('SCF_VAPID_SUBJECT','mailto:admin@scfood.vn'),field('SCF_PUSH_DISPATCH_SECRET',keys.dispatchSecret)),
        h('li',null,'Supabase → SQL Editor: chạy file 20261023_production_push.sql (nếu chưa chạy), rồi chạy file 20261129_attendance_reminders.sql.'),
        h('li',null,'Vẫn trong SQL Editor, chạy 2 lệnh sau (chỉ chạy một lần',serverKeys?'; thay giá trị SCF_PUSH_DISPATCH_SECRET đang có trên máy chủ':'',' ):',
          h('pre',null,sql),h('button',{type:'button',onClick:()=>scfCopyText(sql,'lệnh SQL')},h('i',{className:'ti ti-copy'}),' Chép lệnh')),
        h('li',null,'Bấm "Kiểm tra lại". Đủ 4 dấu xanh đầu là xong; bấm "Bật thông báo trên máy này" rồi "Gửi thử cho tôi".'),
        h('li',null,'Nhân viên mở trang Chấm công trên điện thoại của mình và bấm "Bật nhắc". iPhone cần thêm SCFOOD vào Màn hình chính trước.')))
  );
}
