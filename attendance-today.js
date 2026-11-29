/* ─── V922: TÌNH HÌNH CHẤM CÔNG HÔM NAY ───
   Mặc định chỉ Admin; Admin cấp quyền "Tình hình chấm công hôm nay" cho người khác ở phân quyền nhân viên.
   Chưa có lịch ca từng người: "Chưa chấm công" = chưa có lượt vào hợp lệ trong ngày (trừ người nghỉ phép đã duyệt).
   Lái xe tách nhóm riêng. Trang chỉ đọc. */
const SCF_TODAY_FORGOT_OUT_HOURS=14;
function scfTodayNorm(value){return String(value||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/gi,'d').toLowerCase().trim();}
function scfTodayIsDriver(employee){return String(employee?.role||'')==='driver'||[employee?.dept,...(Array.isArray(employee?.departments)?employee.departments:[])].some(value=>scfTodayNorm(value)==='lai xe');}
function scfTodayIsLeader(employee){return['admin','administrator'].includes(String(employee?.role||'').toLowerCase())||scfTodayNorm(employee?.dept).includes('giam doc');}
function scfTodayStamp(record){const t=Date.parse(String(record?.date||'')+'T'+String(record?.time||'00:00').slice(0,8));return Number.isFinite(t)?t:NaN;}
function scfTodayLateMinutes(record){
  const start=String(record?.workShiftStart||'');if(!start)return 0;
  const m=v=>{const p=String(v).split(':');return(Number(p[0])||0)*60+(Number(p[1])||0);};
  let d=((m(record.time)-m(start))%1440+1440)%1440;if(d>720)d-=1440;return d>0?d:0;
}
function scfTodayLeaveOn(leaves,employeeId,date){
  return(leaves||[]).find(item=>String(item.empId)===String(employeeId)&&item.status==='approved'&&String(item.fromDate||'')<=date&&date<=String(item.toDate||item.fromDate||''))||null;
}
// Tính trạng thái từng người trong một ngày. nowMs dùng để xét "quên ra ca".
function scfAttendanceTodayRows({employees,attendance,leaves,requests,date,nowMs=Date.now(),includeLeaders=false,today,schedules=[],workShifts=[]}){
  const valid=(attendance||[]).filter(item=>item&&item.status==='valid'&&Number.isFinite(scfTodayStamp(item)));
  const byEmployee=new Map();
  for(const record of valid){const key=String(record.empId);if(!byEmployee.has(key))byEmployee.set(key,[]);byEmployee.get(key).push(record);}
  for(const list of byEmployee.values())list.sort((a,b)=>scfTodayStamp(a)-scfTodayStamp(b));
  const isToday=date===(today||date);
  return(employees||[]).filter(employee=>employee&&employee.active!==false&&(includeLeaders||!scfTodayIsLeader(employee))).map(employee=>{
    const list=byEmployee.get(String(employee.id))||[],day=list.filter(item=>item.date===date);
    const firstIn=day.find(item=>item.type==='in')||null,lastOut=[...day].reverse().find(item=>item.type==='out')||null;
    const forgotOut=day.filter(item=>item.type==='in').some(item=>{
      const next=list.find(other=>scfTodayStamp(other)>scfTodayStamp(item));
      if(next)return next.type!=='out';
      return nowMs-scfTodayStamp(item)>SCF_TODAY_FORGOT_OUT_HOURS*3600000;
    });
    const leave=scfTodayLeaveOn(leaves,employee.id,date);
    const lateMinutes=firstIn&&firstIn.timeStatus==='Đi muộn'?scfTodayLateMinutes(firstIn):0;
    // V923: có lịch ca thì phân biệt nghỉ tuần / chưa đến giờ ca / vắng.
    const plan=typeof scfScheduledShift==='function'?scfScheduledShift(schedules,employee.id,date,workShifts):{shift:null,off:false,scheduled:false};
    let status=firstIn?(firstIn.timeStatus==='Đi muộn'?'late':'ontime'):leave?'leave':'absent';
    if(status==='absent'&&plan.off)status='off';
    else if(status==='absent'&&plan.shift&&isToday){
      const p=String(plan.shift.start).split(':'),startMs=Date.parse(date+'T'+String(p[0]).padStart(2,'0')+':'+String(p[1]||'00').padStart(2,'0')+':00');
      if(Number.isFinite(startMs)&&nowMs<startMs+15*60000)status='upcoming';
    }
    const pending=(requests||[]).filter(item=>String(item.empId)===String(employee.id)&&item.status==='pending'&&item.date===date).length;
    return{employee,group:scfTodayIsDriver(employee)?'driver':'staff',status,plan,firstIn,lastOut,forgotOut,leave,lateMinutes,pending,records:day,explained:!!firstIn?.explained,isToday};
  });
}
function scfAttendanceTodaySummary(rows){
  return{total:rows.length,present:rows.filter(r=>r.firstIn).length,ontime:rows.filter(r=>r.status==='ontime').length,late:rows.filter(r=>r.status==='late').length,
    absent:rows.filter(r=>r.status==='absent').length,leave:rows.filter(r=>r.status==='leave').length,forgotOut:rows.filter(r=>r.forgotOut).length,
    off:rows.filter(r=>r.status==='off').length,upcoming:rows.filter(r=>r.status==='upcoming').length};
}
function scfTodayNeedsAttention(row){return row.status==='late'||row.status==='absent'||row.forgotOut;}
function scfTodayStatusLabel(row){
  if(row.status==='late')return'Đi muộn'+(row.lateMinutes?' '+row.lateMinutes+' phút':'');
  if(row.status==='ontime')return row.explained?'Đúng giờ (đã giải trình)':'Đúng giờ';
  if(row.status==='leave')return'Nghỉ phép (đã duyệt)';
  if(row.status==='off')return'Nghỉ tuần (theo lịch)';
  if(row.status==='upcoming')return'Chưa đến giờ ca '+row.plan.shift.start;
  if(row.plan?.shift)return'Vắng · '+row.plan.shift.name+' '+row.plan.shift.start;
  return row.isToday?'Chưa chấm công':'Không chấm công';
}
function AttendanceTodayTab({employees,attendance,leaves,attendanceRequests,workSchedules,currentUser}){
  const[date,setDate]=useState(isoDate()),[filter,setFilter]=useState('attention'),[includeLeaders,setIncludeLeaders]=useState(false),[detail,setDetail]=useState(null),[tick,setTick]=useState(0);
  useEffect(()=>{const timer=setInterval(()=>setTick(v=>v+1),60000);return()=>clearInterval(timer);},[]);
  const today=isoDate();
  const workShifts=(typeof scfSharedWorkShifts==='function'&&scfSharedWorkShifts(workSchedules))||(typeof SCF_DEFAULT_WORK_SHIFTS!=='undefined'?SCF_DEFAULT_WORK_SHIFTS:[]);
  const rows=React.useMemo(()=>scfAttendanceTodayRows({employees,attendance,leaves,requests:attendanceRequests,date,nowMs:Date.now(),includeLeaders,today,schedules:workSchedules||[],workShifts}),[employees,attendance,leaves,attendanceRequests,workSchedules,date,includeLeaders,tick]);
  const tone={late:['#FAEEDA','#854F0B'],absent:['#FCEBEB','#A32D2D'],leave:['#E6F1FB','#0C447C'],ontime:['#EAF3DE','#3B6D11'],off:['#F1EFE8','#5F5E5A'],upcoming:['#F1EFE8','#5F5E5A']};
  const card=(label,value,colors,total)=>h('div',{className:'att-today-metric',style:colors?{background:colors[0],color:colors[1]}:null},h('span',null,label),h('b',null,value,total!=null&&h('small',null,'/'+total)));
  const group=(key,title)=>{
    const all=rows.filter(row=>row.group===key).sort((a,b)=>Number(scfTodayNeedsAttention(b))-Number(scfTodayNeedsAttention(a))||String(a.employee.name||'').localeCompare(String(b.employee.name||''),'vi'));
    if(!all.length)return null;
    const sum=scfAttendanceTodaySummary(all),shown=filter==='attention'?all.filter(scfTodayNeedsAttention):all;
    return h('div',{className:'card att-today-group','data-group':key},
      h('div',{className:'att-today-group-title'},title+' · '+sum.total+' người'),
      h('div',{className:'att-today-metrics'},
        card('Có mặt',sum.present,null,sum.total),card('Đúng giờ',sum.ontime,tone.ontime),card('Đi muộn',sum.late,tone.late),
        card(date===today?'Chưa chấm công / vắng':'Không chấm công / vắng',sum.absent,tone.absent),card('Nghỉ phép',sum.leave,tone.leave),card('Nghỉ tuần',sum.off,tone.off),card('Quên ra ca',sum.forgotOut)),
      shown.length?h('div',{className:'tw'},h('table',{className:'att-today-table'},
        h('thead',null,h('tr',null,['Nhân viên','Vào','Ra','Trạng thái'].map(label=>h('th',{key:label},label)))),
        h('tbody',null,shown.map(row=>h('tr',{key:row.employee.id},
          h('td',null,h('button',{type:'button',className:'att-today-name',onClick:()=>setDetail(row),'aria-label':'Xem lượt chấm của '+row.employee.name},row.employee.name||row.employee.id),h('div',{className:'att-today-sub'},row.employee.id+' · '+(row.employee.dept||''))),
          h('td',null,row.firstIn?String(row.firstIn.time||'').slice(0,5):'—'),
          h('td',null,row.lastOut?String(row.lastOut.time||'').slice(0,5):'—'),
          h('td',null,h('span',{className:'badge',style:{background:tone[row.status][0],color:tone[row.status][1]}},scfTodayStatusLabel(row)),
            row.forgotOut&&h('span',{className:'badge att-today-flag'},'Quên ra ca'),
            row.pending>0&&h('span',{className:'att-today-note'},' · đã gửi '+row.pending+' đơn giải trình'))
        )))
      )):h('div',{className:'attendance-no-time'},filter==='attention'?'Không có ai cần chú ý.':'Không có nhân viên.')
    );
  };
  return h('div',{className:'att-today-page'},
    h('div',{className:'ptitle'},h('i',{className:'ti ti-calendar-stats'}),'Tình hình chấm công'),
    h('div',{className:'att-today-toolbar'},
      h('input',{type:'date',value:date,max:today,'aria-label':'Ngày xem',onChange:e=>setDate(e.target.value||today)}),
      date!==today&&h('button',{type:'button',onClick:()=>setDate(today)},'Hôm nay'),
      h('div',{className:'att-today-chips',role:'radiogroup','aria-label':'Lọc'},[['attention','Cần chú ý'],['all','Tất cả']].map(([key,label])=>h('button',{key,type:'button',role:'radio','aria-checked':filter===key,className:filter===key?'on':'',onClick:()=>setFilter(key)},label))),
      h('label',{className:'att-today-leaders'},h('input',{type:'checkbox',checked:includeLeaders,onChange:e=>setIncludeLeaders(e.target.checked)}),' Hiện cả Admin / Ban Giám Đốc')
    ),
    h('div',{className:'att-today-hint'},'Người đã có lịch ca: ngày nghỉ ghi "Nghỉ tuần", có ca mà chưa vào sau giờ bắt đầu 15 phút ghi "Vắng". Người chưa có lịch: chưa có lượt vào hợp lệ ghi "Chưa chấm công". Đã trừ nghỉ phép được duyệt.'),
    group('staff','Nhân viên'),
    group('driver','Lái xe'),
    detail&&h(Modal,{title:(detail.employee.name||detail.employee.id)+' · '+vnDateFromISO(date),onClose:()=>setDetail(null)},
      detail.records.length?h('div',{className:'att-today-detail'},detail.records.map(record=>h('div',{key:record.id,className:'att-today-detail-row'},
        record.photo?h('img',{src:record.photo,alt:'Ảnh chấm công '+String(record.time||'').slice(0,5)}):h('span',{className:'att-today-nophoto'},h('i',{className:'ti ti-photo-off'})),
        h('div',null,h('b',null,(record.type==='in'?'Vào ca':'Ra ca')+' '+String(record.time||'').slice(0,8)),
          h('div',{className:'att-today-sub'},[record.workShiftName,record.timeStatus,record.source==='kiosk'?'Kiosk':record.source==='request'?'Bổ sung theo đơn':'Tự chấm'].filter(Boolean).join(' · ')))
      ))):h('div',{className:'attendance-no-time'},detail.leave?'Nghỉ phép đã duyệt ('+vnDateFromISO(detail.leave.fromDate)+' – '+vnDateFromISO(detail.leave.toDate||detail.leave.fromDate)+').':'Không có lượt chấm nào trong ngày.')
    )
  );
}
