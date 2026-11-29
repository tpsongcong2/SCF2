/* V925: trang "Chốt bảng công" — chốt theo tháng, khóa sửa, nhân viên xác nhận trong 3 ngày, mở chốt riêng từng người. */
function scfClosingPrevMonth(today){const d=new Date(String(today).slice(0,7)+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()-1);return d.toISOString().slice(0,7);}
function scfClosingIsLeader(employee){return['admin','administrator'].includes(String(employee?.role||'').toLowerCase())||String(employee?.dept||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().includes('giam doc');}
function scfClosingRows({employees,attendance,requests,closings,month,workShifts,includeLeaders=false}){
  const people=new Map();
  for(const e of Array.isArray(employees)?employees:[])if(e&&e.id&&(includeLeaders||!scfClosingIsLeader(e)))people.set(String(e.id),e);
  const ids=new Set([...(attendance||[]).filter(r=>r&&String(r.date||'').startsWith(month)&&r.status==='valid'&&people.has(String(r.empId))).map(r=>String(r.empId)),
    ...(closings||[]).filter(c=>c&&c.month===month&&people.has(String(c.empId))).map(c=>String(c.empId))]);
  return[...ids].map(id=>{
    const employee=people.get(id),summary=scfMonthlyAttendanceSummary({records:attendance,requests,empId:id,month,workShifts}),closing=scfClosingFor(closings,id,month);
    const pendingRequests=(requests||[]).filter(r=>r&&String(r.empId)===id&&String(r.date||'').startsWith(month)&&r.status==='pending').length;
    const reviewRecords=(attendance||[]).filter(r=>r&&String(r.empId)===id&&String(r.date||'').startsWith(month)&&r.status!=='valid'&&r.status!=='rejected').length;
    return{id,employee,summary,closing,state:scfClosingState(closing),pendingRequests,reviewRecords};
  }).sort((a,b)=>String(a.employee?.name||'').localeCompare(String(b.employee?.name||''),'vi'));
}
function AttendanceClosingTab({employees,attendance,attendanceRequests,attendanceClosings,setAttendanceClosings,workSchedules,currentUser,canEdit,notify}){
  const today=isoDate(),thisMonth=today.slice(0,7);
  const[month,setMonth]=useState(scfClosingPrevMonth(today)),[filter,setFilter]=useState('all'),[q,setQ]=useState(''),[includeLeaders,setIncludeLeaders]=useState(false);
  const[reopen,setReopen]=useState(null),[reason,setReason]=useState(''),[detail,setDetail]=useState(null);
  const workShifts=(typeof scfSharedWorkShifts==='function'&&scfSharedWorkShifts(workSchedules))||(typeof SCF_DEFAULT_WORK_SHIFTS!=='undefined'?SCF_DEFAULT_WORK_SHIFTS:[]);
  const closings=Array.isArray(attendanceClosings)?attendanceClosings:[];
  const rows=scfClosingRows({employees,attendance,requests:attendanceRequests,closings,month,workShifts,includeLeaders});
  const pastMonth=month<thisMonth,editable=!!canEdit&&typeof setAttendanceClosings==='function'&&!window.__SCF_ACCESS_CONTEXT?.readOnly;
  const actor={id:currentUser.id,name:currentUser.name||currentUser.id},label=scfClosingMonthLabel(month);
  const count=state=>rows.filter(r=>r.state===state).length;
  const openRows=rows.filter(r=>r.state==='none'||r.state==='open');
  const warnRequests=rows.reduce((n,r)=>n+r.pendingRequests,0),warnRecords=rows.reduce((n,r)=>n+r.reviewRecords,0);
  const visible=rows.filter(r=>(filter==='all'||(filter==='open'?['none','open'].includes(r.state):filter==='confirmed'?['agreed','auto'].includes(r.state):r.state===filter))
    &&(!q||[r.employee?.name,r.id,r.employee?.dept].some(v=>String(v||'').toLowerCase().includes(q.toLowerCase()))));
  const informClosed=(targets,again)=>notify?.({recipientIds:targets.map(r=>r.id),title:'Bảng công '+label+(again?' đã chốt lại':' đã chốt'),
    message:'Vào Báo cáo ngày công để Đồng ý hoặc Báo sai trong '+SCF_CLOSING_CONFIRM_DAYS+' ngày. Quá hạn được tính là đồng ý.',icon:'ti-lock-check',type:'info',sourceType:'attendance-closing',sourceId:month,targetPage:'attendance_report'});
  const close=async targets=>{
    if(!editable||!pastMonth||!targets.length)return;
    const warn=targets.reduce((n,r)=>n+r.pendingRequests+r.reviewRecords,0);
    const text='Chốt bảng công '+label+' cho '+targets.length+' người? Sau khi chốt, dữ liệu chấm công tháng này của họ bị khóa.'+(warn?' Còn '+warn+' đơn/lượt chấm chưa duyệt — chốt bây giờ sẽ không tính các mục này.':'');
    if(!(await window.scfConfirm(text,'Chốt bảng công',!!warn)))return;
    const nowIso=new Date().toISOString(),again=targets.some(r=>r.closing);
    setAttendanceClosings(prev=>targets.reduce((list,r)=>scfCloseEmployeeMonth(list,{month,employee:{id:r.id,name:r.employee?.name,dept:r.employee?.dept},
      summary:scfMonthlyAttendanceSummary({records:attendance,requests:attendanceRequests,empId:r.id,month,workShifts}),actor,nowIso}),Array.isArray(prev)?prev:[]));
    informClosed(targets,again&&targets.length===1);
    window.showToast('Đã chốt bảng công '+label+' cho '+targets.length+' người.','success');
  };
  const doReopen=()=>{
    const targets=reopen==='all'?rows.filter(r=>r.closing?.status==='closed'):rows.filter(r=>r.id===reopen&&r.closing?.status==='closed');
    if(!reason.trim()){window.showToast('Ghi lý do mở chốt.','warn');return;}
    const nowIso=new Date().toISOString();
    setAttendanceClosings(prev=>targets.reduce((list,r)=>scfReopenEmployeeMonth(list,{month,empId:r.id,actor,nowIso,reason}),Array.isArray(prev)?prev:[]));
    window.showToast('Đã mở chốt '+targets.length+' người. Sửa xong hãy bấm "Chốt lại".','success');
    setReopen(null);setReason('');
  };
  const stateTone={none:'',open:'warn',waiting:'info',agreed:'ok',auto:'ok',disputed:'bad'};
  const exportRows=rows.map(r=>({empId:r.id,empName:r.employee?.name||'',dept:r.employee?.dept||'',month,workDays:(r.closing?.snapshot||r.summary).workDays,hours:(r.closing?.snapshot||r.summary).hours,
    overtime:(r.closing?.snapshot||r.summary).overtime,late:(r.closing?.snapshot||r.summary).late,early:(r.closing?.snapshot||r.summary).early,requests:(r.closing?.snapshot||r.summary).requests,
    state:scfClosingStateLabel(r.closing),note:r.closing?.response?.note||'',closedAt:r.closing?.closedAt?scfClosingTime(r.closing.closedAt):''}));
  const metric=(text,value,key)=>h('button',{type:'button',className:'att-closing-metric'+(filter===key?' on':''),onClick:()=>setFilter(key)},h('small',null,text),h('b',null,value));
  const figures=r=>{const s=r.closing?.status==='closed'?r.closing.snapshot||{}:r.summary;return s;};
  const changed=r=>r.closing?.status==='closed'&&['workDays','hours','overtime','late','early'].some(k=>Number(r.closing.snapshot?.[k]||0)!==Number(r.summary[k]||0));
  return h('div',{className:'att-closing-page'},
    h('div',{className:'ptitle'},h('i',{className:'ti ti-lock-check'}),'Chốt bảng công'),
    h('div',{className:'card att-closing-head'},
      h('div',{className:'att-closing-tools'},
        h('input',{type:'month',value:month,max:thisMonth,onChange:e=>setMonth(e.target.value||scfClosingPrevMonth(today))}),
        h('input',{type:'search',placeholder:'Tìm nhân viên…',value:q,onChange:e=>setQ(e.target.value)}),
        h('label',{className:'att-closing-check'},h('input',{type:'checkbox',checked:includeLeaders,onChange:e=>setIncludeLeaders(e.target.checked)}),' Hiện cả Admin / Ban Giám Đốc'),
        h(ExportBtn,{onClick:()=>xlsxExport(exportRows,[['empId','Mã NV'],['empName','Nhân viên'],['dept','Bộ phận'],['month','Tháng'],['workDays','Ngày công'],['hours','Tổng giờ'],['overtime','Tăng ca'],['late','Đi muộn'],['early','Về sớm'],['requests','Đơn giải trình'],['state','Trạng thái'],['note','Ý kiến nhân viên'],['closedAt','Chốt lúc']],'chot-bang-cong-'+month)})),
      h('div',{className:'att-closing-metrics'},
        metric('Tất cả',rows.length,'all'),metric('Chưa chốt',openRows.length,'open'),metric('Chờ xác nhận',count('waiting'),'waiting'),
        metric('Đã xác nhận',count('agreed')+count('auto'),'confirmed'),metric('Báo sai',count('disputed'),'disputed')),
      !pastMonth&&h('div',{className:'att-closing-warn'},h('i',{className:'ti ti-info-circle'}),' Chỉ chốt được tháng đã kết thúc. '+label+' chưa hết tháng.'),
      pastMonth&&(warnRequests||warnRecords)>0&&h('div',{className:'att-closing-warn'},h('i',{className:'ti ti-alert-triangle'}),' Còn '+warnRequests+' đơn giải trình chờ duyệt và '+warnRecords+' lượt chấm cần duyệt trong '+label+'. Nên duyệt xong trước khi chốt.'),
      editable&&pastMonth&&h('div',{className:'att-closing-actions'},
        h('button',{type:'button',className:'btn-p',disabled:!openRows.length,onClick:()=>close(openRows)},h('i',{className:'ti ti-lock'}),' Chốt '+label+(openRows.length?' ('+openRows.length+' người)':'')),
        rows.some(r=>r.closing?.status==='closed')&&h('button',{type:'button',onClick:()=>{setReopen('all');setReason('');}},h('i',{className:'ti ti-lock-open'}),' Mở chốt cả tháng'))),
    h('div',{className:'card'},h('div',{className:'tw'},h('table',{className:'att-closing-table'},
      h('thead',null,h('tr',null,...['Nhân viên','Ngày công','Tổng giờ','Tăng ca','Đi muộn','Về sớm','Đơn','Trạng thái',''].map(c=>h('th',{key:c},c)))),
      h('tbody',null,visible.length?visible.map(r=>{const s=figures(r);return h('tr',{key:r.id,className:'att-closing-row '+r.state},
        h('td',null,h('button',{type:'button',className:'att-closing-name',onClick:()=>setDetail(r.id)},h('b',null,r.employee?.name||r.id)),h('div',{style:{fontSize:11,color:'var(--tx2)'}},r.id+(r.employee?.dept?' · '+r.employee.dept:''))),
        h('td',null,h('b',null,s.workDays)),h('td',null,s.hours),h('td',null,s.overtime||'—'),h('td',null,s.late||'—'),h('td',null,s.early||'—'),h('td',null,s.requests||'—'),
        h('td',null,h('span',{className:'att-closing-badge '+(stateTone[r.state]||'')},scfClosingStateLabel(r.closing)),
          r.state==='disputed'&&h('div',{className:'att-closing-reason'},'“'+(r.closing.response?.note||'')+'”'),
          (r.pendingRequests+r.reviewRecords)>0&&['none','open'].includes(r.state)&&h('div',{className:'att-closing-reason'},(r.pendingRequests+r.reviewRecords)+' mục chưa duyệt'),
          changed(r)&&h('div',{className:'att-closing-reason'},'Số hiện tại khác bản chốt')),
        h('td',null,editable&&pastMonth&&(['none','open'].includes(r.state)
          ?h('button',{type:'button',className:'btn-p',onClick:()=>close([r])},r.closing?'Chốt lại':'Chốt')
          :h('button',{type:'button',onClick:()=>{setReopen(r.id);setReason(r.state==='disputed'?'Nhân viên báo sai: '+(r.closing.response?.note||''):'');}},'Mở chốt'))));}):
        h('tr',null,h('td',{colSpan:9,className:'empty-st'},rows.length?'Không có ai ở bộ lọc này.':'Chưa có dữ liệu chấm công hợp lệ trong '+label+'.')))))),
    reopen&&h(Modal,{title:reopen==='all'?'Mở chốt cả '+label:'Mở chốt '+(rows.find(r=>r.id===reopen)?.employee?.name||reopen),onClose:()=>setReopen(null)},
      h('div',{className:'att-closing-modal'},
        h('p',null,'Sau khi mở chốt, được sửa / bổ sung chấm công và duyệt đơn của tháng này. Sửa xong bấm "Chốt lại", nhân viên sẽ nhận thông báo để xác nhận lại.'),
        h('textarea',{value:reason,maxLength:300,placeholder:'Lý do mở chốt',onChange:e=>setReason(e.target.value)}),
        h('div',{className:'att-closing-actions'},h('button',{type:'button',onClick:()=>setReopen(null)},'Hủy'),h('button',{type:'button',className:'btn-p',onClick:doReopen},'Mở chốt')))),
    detail&&(()=>{const r=rows.find(x=>x.id===detail);if(!r)return null;const history=Array.isArray(r.closing?.history)?r.closing.history:[];
      const names={close:'Chốt',reclose:'Chốt lại',reopen:'Mở chốt',agreed:'Nhân viên đồng ý',disputed:'Nhân viên báo sai'};
      return h(Modal,{title:(r.employee?.name||r.id)+' · '+label,onClose:()=>setDetail(null)},h('div',{className:'att-closing-modal'},
        h('div',{className:'att-closing-figures'},[['Ngày công',r.summary.workDays],['Tổng giờ',r.summary.hours],['Tăng ca',r.summary.overtime||0],['Đi muộn',r.summary.late],['Về sớm',r.summary.early],['Đơn giải trình',r.summary.requests]].map(([k,v])=>h('div',{key:k},h('small',null,k),h('b',null,v)))),
        h('small',null,'Số tính theo dữ liệu hiện tại.'+(r.closing?.status==='closed'?' Bản chốt: '+r.closing.snapshot?.workDays+' ngày, '+r.closing.snapshot?.hours+' giờ.':'')),
        h('div',{className:'att-closing-history'},history.length?history.slice().reverse().map((item,i)=>h('div',{key:i},h('b',null,names[item.action]||item.action),' · '+scfClosingTime(item.at)+(item.byName?' · '+item.byName:'')+(item.note?' — '+item.note:''))):h('small',null,'Chưa chốt lần nào.'))));})()
  );
}
