/* ─── V948: CẢNH BÁO HẠN MỨC SUPABASE (chỉ Admin) ───
 * Supabase không cho đọc Egress / lượt gọi qua API, nên máy chủ scf-auth tự đếm (scf_usage_hourly).
 * Tệp này nạp sẵn: định nghĩa hạn mức gói, tính kỳ thanh toán, dự báo cuối kỳ, phát hiện tăng đột biến,
 * và dải cảnh báo hiện trên mọi trang cho Admin. Trang chi tiết: Cài đặt → Báo cáo dung lượng Supabase.
 */
const SCF_GB=1024*1024*1024;
// Hạn mức gói Pro theo trang Usage của tổ chức (02/12/2026). Admin sửa được trong trang báo cáo.
// source: meter = máy chủ tự đếm (scf-auth), live = đo trực tiếp trong project, official = nhập từ Supabase Usage.
const SCF_USAGE_METRICS=[
  {key:'egress',label:'Egress (lưu lượng tải xuống)',unit:'GB',quota:250,source:'meter',main:true},
  {key:'edgeInvocations',label:'Lượt gọi Edge Function',unit:'count',quota:2000000,source:'meter',main:true},
  {key:'cachedEgress',label:'Cached Egress',unit:'GB',quota:250,source:'official'},
  {key:'databaseSize',label:'Dung lượng cơ sở dữ liệu',unit:'GB',quota:8,source:'live',main:true},
  {key:'storageSize',label:'Dung lượng Storage',unit:'GB',quota:100,source:'live',main:true},
  {key:'mau',label:'Người dùng hoạt động tháng (MAU)',unit:'count',quota:100000,source:'live'},
  {key:'mauSso',label:'MAU đăng nhập SSO',unit:'count',quota:50,source:'official'},
  {key:'mauThirdParty',label:'MAU bên thứ ba',unit:'count',quota:100000,source:'official'},
  {key:'realtimeMessages',label:'Tin nhắn Realtime',unit:'count',quota:5000000,source:'official'},
  {key:'realtimePeak',label:'Kết nối Realtime đồng thời (đỉnh)',unit:'count',quota:500,source:'official'},
  {key:'logIngestion',label:'Log Ingestion',unit:'GB',quota:20,source:'official'},
  {key:'logQuery',label:'Log Query',unit:'GB',quota:2000,source:'official'},
  {key:'imageTransformations',label:'Biến đổi ảnh Storage',unit:'count',quota:100,source:'official'}
];
const SCF_USAGE_SOURCE_LABEL={meter:'App tự đếm',live:'Đo trực tiếp',official:'Nhập từ Supabase'};
function scfUsageFmt(value,unit){
  if(value===null||value===undefined||!Number.isFinite(Number(value)))return '—';
  const n=Number(value);
  if(unit==='GB')return (n>=100?n.toFixed(0):n>=10?n.toFixed(1):n.toFixed(2)).replace('.',',')+' GB';
  return Math.round(n).toLocaleString('vi-VN');
}
function scfUsageBytes(n){const v=Number(n)||0;if(v>=SCF_GB)return (v/SCF_GB).toFixed(2).replace('.',',')+' GB';if(v>=1048576)return (v/1048576).toFixed(1).replace('.',',')+' MB';if(v>=1024)return (v/1024).toFixed(0)+' KB';return v+' B';}
// Ngày theo giờ Việt Nam dạng YYYY-MM-DD.
function scfUsageVnDay(ms){return new Date(ms+7*3600000).toISOString().slice(0,10);}
// Kỳ thanh toán: từ ngày cycleDay 00:00 (giờ VN) tháng này/tháng trước tới cùng ngày tháng sau.
function scfUsageCycle(cycleDay=8,now=Date.now()){
  const day=Math.min(28,Math.max(1,Math.round(Number(cycleDay)||8)));
  const vn=new Date(now+7*3600000);let y=vn.getUTCFullYear(),m=vn.getUTCMonth();
  if(vn.getUTCDate()<day){m--;if(m<0){m=11;y--;}}
  const start=Date.UTC(y,m,day)-7*3600000,end=Date.UTC(m===11?y+1:y,(m+1)%12,day)-7*3600000;
  return {start,end,days:(end-start)/86400000,elapsedDays:(now-start)/86400000,remainingDays:Math.max(0,(end-now)/86400000),startDay:scfUsageVnDay(start),endDay:scfUsageVnDay(end-1)};
}
function scfUsageMedian(values){const list=values.filter(v=>Number.isFinite(v)).sort((a,b)=>a-b);if(!list.length)return 0;const mid=Math.floor(list.length/2);return list.length%2?list[mid]:(list[mid-1]+list[mid])/2;}
// Đánh giá toàn bộ: số đã dùng, dự báo cuối kỳ, mức an toàn/ngày, cảnh báo vượt và tăng đột biến.
function scfUsageAssess(usage,now=Date.now()){
  const settings=usage?.settings||{},quotas=settings.quotas||{},official=settings.official||{},officialValues=official.values||{};
  const cycle=scfUsageCycle(settings.cycleDay||8,now),meter=usage?.meter||null;
  const daily=(meter?.daily||[]).map(d=>({day:String(d.day),bytes:Number(d.bytesOut)||0,raw:Number(d.bytesRaw)||0,requests:Number(d.requests)||0,errors:Number(d.errors)||0})).sort((a,b)=>a.day.localeCompare(b.day));
  const hourly=(meter?.hourly||[]).map(h=>({at:Date.parse(h.hour),bytes:Number(h.bytesOut)||0,requests:Number(h.requests)||0})).filter(h=>Number.isFinite(h.at)).sort((a,b)=>a.at-b.at);
  const today=scfUsageVnDay(now),dayStart=Date.parse(today+'T00:00:00+07:00'),dayFraction=Math.min(1,Math.max(0.0001,(now-dayStart)/86400000));
  const firstHour=Date.parse(meter?.firstHour||'');
  const officialAt=Date.parse(official.at||''),officialInCycle=Number.isFinite(officialAt)&&officialAt>=cycle.start&&officialAt<=now;
  // Phần app đếm được kể từ một thời điểm (theo ngày; ngày của mốc tính theo phần còn lại của ngày đó).
  const meterSince=(field,from)=>{
    const fromDay=scfUsageVnDay(from),fromDayStart=Date.parse(fromDay+'T00:00:00+07:00');
    return daily.reduce((sum,d)=>{
      if(d.day<fromDay)return sum;
      if(d.day>fromDay)return sum+d[field];
      const span=d.day===today?Math.max(1,now-fromDayStart):86400000,left=Math.max(0,(d.day===today?now:fromDayStart+86400000)-from);
      return sum+d[field]*Math.min(1,left/span);
    },0);
  };
  const complete=daily.filter(d=>d.day<today&&Date.parse(d.day+'T00:00:00+07:00')>=(Number.isFinite(firstHour)?firstHour:0));
  const todayRow=daily.find(d=>d.day===today)||{bytes:0,requests:0};
  const rateOf=field=>{
    const last=complete.slice(-3);
    if(last.length)return last.reduce((s,d)=>s+d[field],0)/last.length;
    return dayFraction>=0.1?todayRow[field]/dayFraction:0;
  };
  const metrics=SCF_USAGE_METRICS.map(def=>{
    const quota=Number.isFinite(Number(quotas[def.key]))&&Number(quotas[def.key])>0?Number(quotas[def.key]):def.quota;
    let used=null,projected=null,rate=null,note='',source=def.source;
    const off=Number(officialValues[def.key]);
    if(def.source==='meter'){
      const field=def.key==='egress'?'bytes':'requests',scale=def.key==='egress'?SCF_GB:1;
      if(meter){
        rate=rateOf(field)/scale;
        if(officialInCycle&&Number.isFinite(off)){used=off+meterSince(field,officialAt)/scale;note='Số Supabase lúc '+new Date(officialAt).toLocaleString('vi-VN')+' + app đếm từ đó';}
        else{
          used=meterSince(field,cycle.start)/scale;
          note=Number.isFinite(firstHour)&&firstHour>cycle.start?'Chỉ tính từ '+new Date(firstHour).toLocaleString('vi-VN')+' (lúc bắt đầu đếm) — nhập số Supabase để đủ cả kỳ':'App đếm từ đầu kỳ';
        }
        projected=used+rate*cycle.remainingDays;
      }else if(officialInCycle&&Number.isFinite(off)){used=off;source='official';note='Chưa có số app đếm';}
    }else if(def.source==='live'){
      const live=def.key==='databaseSize'?Number(usage?.databaseBytes)/SCF_GB:def.key==='storageSize'?Number(usage?.storageBytes)/SCF_GB:def.key==='mau'?Number(usage?.monthlyActiveUsers):NaN;
      if(Number.isFinite(live)){used=live;projected=live;}
    }else if(Number.isFinite(off)){
      used=off;note=official.at?'Nhập lúc '+new Date(official.at).toLocaleString('vi-VN'):'';
      if(officialInCycle&&cycle.elapsedDays>=1&&['cachedEgress','realtimeMessages','logIngestion','logQuery','imageTransformations'].includes(def.key))projected=off/((officialAt-cycle.start)/86400000)*cycle.days;
    }
    const pct=used===null?null:used/quota*100,projectedPct=projected===null?null:projected/quota*100;
    // Ngày dự kiến chạm hạn mức nếu giữ tốc độ hiện tại.
    let hitAt=null;
    if(rate>0&&used!==null&&used<quota){const at=now+(quota-used)/rate*86400000;if(at<cycle.end)hitAt=at;}
    return {...def,quota,used,projected,pct,projectedPct,rate,note,source,hitAt,dailyBudget:quota/cycle.days};
  });
  const alerts=[];
  const add=(level,text,key)=>alerts.push({level,text,key});
  for(const m of metrics){
    if(m.pct===null)continue;
    const show=v=>scfUsageFmt(v,m.unit);
    if(m.pct>=100)add('danger',m.label+' đã vượt hạn mức: '+show(m.used)+' / '+show(m.quota)+'.',m.key);
    else if(m.projectedPct!==null&&m.projectedPct>=100)add('danger',m.label+' dự báo VƯỢT cuối kỳ: ~'+show(m.projected)+' / '+show(m.quota)+(m.hitAt?' — chạm hạn mức khoảng '+new Date(m.hitAt).toLocaleDateString('vi-VN'):'')+'.',m.key);
    else if(m.pct>=80)add('warn',m.label+' đã dùng '+Math.round(m.pct)+'% hạn mức ('+show(m.used)+' / '+show(m.quota)+').',m.key);
    else if(m.projectedPct!==null&&m.projectedPct>=85)add('warn',m.label+' dự báo dùng '+Math.round(m.projectedPct)+'% hạn mức cuối kỳ (~'+show(m.projected)+').',m.key);
  }
  // Tăng đột biến theo ngày: hôm nay (quy ra cả ngày) so với trung vị 7 ngày đủ gần nhất.
  const spike=(field,label,minAbs,fmt)=>{
    const base=scfUsageMedian(complete.slice(-7).map(d=>d[field]));
    if(dayFraction<0.2||!base)return;
    const todayFull=todayRow[field]/dayFraction,ratio=todayFull/base;
    if(ratio>=2&&todayFull>=minAbs)add(ratio>=3?'danger':'warn',label+' hôm nay tăng đột biến ×'+ratio.toFixed(1).replace('.',',')+' so với bình thường (~'+fmt(todayFull)+'/ngày, thường '+fmt(base)+'/ngày).','spike-'+field);
  };
  if(meter){
    spike('bytes','Egress',SCF_GB,v=>scfUsageBytes(v));
    spike('requests','Lượt gọi máy chủ',20000,v=>Math.round(v).toLocaleString('vi-VN'));
    // Tăng đột biến theo giờ: giờ vừa xong so với trung vị 48 giờ trước đó.
    const doneHours=hourly.filter(h=>h.at+3600000<=now),lastHour=doneHours[doneHours.length-1];
    if(lastHour&&now-lastHour.at<=2*3600000){
      const base=scfUsageMedian(doneHours.slice(-49,-1).map(h=>h.bytes));
      if(base>0&&lastHour.bytes>=3*base&&lastHour.bytes>=200*1048576)add('warn','Egress giờ '+new Date(lastHour.at).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'})+' tăng ×'+(lastHour.bytes/base).toFixed(1).replace('.',',')+' ('+scfUsageBytes(lastHour.bytes)+'/giờ, thường '+scfUsageBytes(base)+').','spike-hour');
    }
  }
  if(usage&&!meter)add('info',usage.meterError||'Chưa có số đếm Egress từ máy chủ.','meter-missing');
  if(!officialInCycle)add('info','Chưa nhập số chính thức của kỳ này từ Supabase → Usage. Nhập để số Egress và dự báo đủ cả kỳ.','official-missing');
  else if(now-officialAt>7*86400000)add('info','Số chính thức nhập lúc '+new Date(officialAt).toLocaleDateString('vi-VN')+' — nên cập nhật lại để hiệu chỉnh.','official-old');
  const rank={danger:3,warn:2,info:1};
  alerts.sort((a,b)=>rank[b.level]-rank[a.level]);
  return {cycle,metrics,alerts,level:alerts.some(a=>a.level==='danger')?'danger':alerts.some(a=>a.level==='warn')?'warn':'ok',daily,hourly,today,complete};
}
// Dải cảnh báo trên mọi trang cho Admin: kiểm tra khi mở app và mỗi 60 phút (gói nhỏ, không tải dung lượng bảng).
function ScfUsageAlertBanner({onOpen}){
  const[state,setState]=useState(null),[hidden,setHidden]=useState(false);
  useEffect(()=>{
    let active=true,timer=null;
    const check=async()=>{
      try{
        if(typeof serverLoadSupabaseUsage!=='function'||document.visibilityState==='hidden')return;
        const usage=await serverLoadSupabaseUsage({lite:true});
        if(!active)return;
        const result=scfUsageAssess(usage);setState(result);
        if(result.level!=='ok'){
          const key='scf_usage_alert_toast_'+result.today+'_'+result.level;
          let seen=false;try{seen=!!localStorage.getItem(key);localStorage.setItem(key,'1');}catch{}
          if(!seen&&window.showToast)window.showToast('Cảnh báo Supabase: '+result.alerts.filter(a=>a.level!=='info')[0]?.text,result.level==='danger'?'error':'warn',15000);
        }
      }catch(error){console.warn('Usage alert:',error?.message||error);}
    };
    const start=setTimeout(check,15000);timer=setInterval(check,60*60*1000);
    return()=>{active=false;clearTimeout(start);clearInterval(timer);};
  },[]);
  if(!state||state.level==='ok'||hidden)return null;
  const top=state.alerts.filter(a=>a.level!=='info');
  return h('div',{className:'scf-usage-banner '+state.level,role:'alert'},
    h('i',{className:'ti '+(state.level==='danger'?'ti-alert-octagon':'ti-alert-triangle')}),
    h('div',{className:'scf-usage-banner-text'},h('b',null,'Supabase: '),top[0]?.text,top.length>1?h('span',null,' (+'+(top.length-1)+' cảnh báo khác)'):null),
    h('button',{type:'button',className:'bs',onClick:onOpen},'Xem chi tiết'),
    h('button',{type:'button',className:'bi','aria-label':'Ẩn cảnh báo',title:'Ẩn tới khi tải lại app',onClick:()=>setHidden(true)},h('i',{className:'ti ti-x'})));
}
