/* ─── V923: LỊCH CA THEO TỪNG NGƯỜI ───
   Mỗi người: ca mặc định + ngày nghỉ tuần; sửa riêng từng ngày (đổi ca, nghỉ). Admin + người được cấp quyền "Lịch ca".
   Dữ liệu ở scf_work_schedules: {id:'SHIFTS',kind:'shifts'} (ca dùng chung), {id:'DEF|NV',kind:'default'}, {id:'DAY|NV|ngày',kind:'day'}.
   Ô ngày để trống ("Theo mặc định") thì không ghi đè. Không xóa bản ghi (người được cấp quyền thường không có quyền xóa). */
const SCF_WEEKDAY_LABELS=['CN','T2','T3','T4','T5','T6','T7'];
function scfWsIso(date){return date.toISOString().slice(0,10);}
function scfWsAddDays(iso,days){return scfWsIso(new Date(Date.parse(iso+'T00:00:00Z')+days*86400000));}
function scfWsWeekStart(iso){const d=new Date(iso+'T00:00:00Z'),dow=d.getUTCDay();return scfWsAddDays(iso,dow===0?-6:1-dow);}
function scfWsUpsert(list,record){const rows=Array.isArray(list)?list:[];const index=rows.findIndex(item=>item.id===record.id);if(index<0)return[...rows,record];const next=[...rows];next[index]={...rows[index],...record};return next;}
function scfWsSetDefault(list,empId,shiftId,offDays,actor,stamp){return scfWsUpsert(list,{id:'DEF|'+empId,kind:'default',empId,shiftId:shiftId||'',offDays:[...new Set((offDays||[]).map(Number))].filter(n=>n>=0&&n<=6).sort(),updatedBy:actor,updatedAt:stamp});}
function scfWsSetDay(list,empId,date,value,actor,stamp){return scfWsUpsert(list,{id:'DAY|'+empId+'|'+date,kind:'day',empId,date,shiftId:value||'',updatedBy:actor,updatedAt:stamp});}
// Chép lịch tuần trước: ô nào tuần trước khác mặc định của tuần này thì ghi đè cho tuần này.
function scfWsCopyPreviousWeek(list,employeeIds,weekStart,actor,stamp){
  let next=Array.isArray(list)?list:[];
  for(const empId of employeeIds)for(let i=0;i<7;i++){
    const date=scfWsAddDays(weekStart,i),prev=scfScheduleFor(next,empId,scfWsAddDays(date,-7)),current=scfScheduleFor(next,empId,date);
    const want=prev?.value||'',have=current?.value||'';
    if(want&&want!==have)next=scfWsSetDay(next,empId,date,want,actor,stamp);
  }
  return next;
}
function WorkScheduleTab({employees,workSchedules,setWorkSchedules,currentUser,canEdit=true}){
  const list=Array.isArray(workSchedules)?workSchedules:[];
  const shifts=scfSharedWorkShifts(list)||SCF_DEFAULT_WORK_SHIFTS;
  const today=isoDate();
  const[weekStart,setWeekStart]=useState(()=>scfWsWeekStart(today)),[dept,setDept]=useState(''),[editing,setEditing]=useState(null),[q,setQ]=useState('');
  const days=Array.from({length:7},(_,i)=>scfWsAddDays(weekStart,i));
  const staff=(employees||[]).filter(e=>e&&e.active!==false&&!['admin','administrator'].includes(String(e.role||'').toLowerCase())&&!String(e.dept||'').toLowerCase().includes('giám đốc'));
  const depts=[...new Set(staff.map(e=>e.dept||'Khác'))].sort((a,b)=>a.localeCompare(b,'vi'));
  const shown=staff.filter(e=>(!dept||(e.dept||'Khác')===dept)&&(!q||(e.id+' '+e.name).toLowerCase().includes(q.toLowerCase()))).sort((a,b)=>String(a.dept||'').localeCompare(String(b.dept||''),'vi')||String(a.name||'').localeCompare(String(b.name||''),'vi'));
  const shiftById=id=>shifts.find(sh=>sh.id===id);
  const actor=currentUser?.name||currentUser?.id||'';
  const write=fn=>{if(!canEdit){window.showToast('Bạn chỉ được xem lịch ca.','warn');return;}setWorkSchedules(prev=>fn(Array.isArray(prev)?prev:[]));};
  const cellStyle=value=>{const sh=shiftById(value);return value==='off'?{background:'#F1EFE8',color:'#5F5E5A'}:sh?{background:sh.color||'#E6F1FB',color:sh.textColor||'#0C447C'}:{};};
  const shortName=value=>value==='off'?'Nghỉ':(shiftById(value)?.name||'').replace(/^Ca\s+/i,'')||'—';
  const defaultOf=empId=>list.find(item=>item.kind==='default'&&String(item.empId)===String(empId))||null;
  const defaultLabel=empId=>{const d=defaultOf(empId),sh=d&&shiftById(d.shiftId);if(!sh)return'Chưa đặt';const off=(d.offDays||[]).map(n=>SCF_WEEKDAY_LABELS[n]).join(', ');return sh.name+(off?' · nghỉ '+off:'');};
  const saveDefault=()=>{const e=editing;if(!e)return;write(prev=>scfWsSetDefault(prev,e.empId,e.shiftId,e.offDays,actor,fmtDT()));setEditing(null);window.showToast('Đã lưu ca mặc định.','success');};
  return h('div',{className:'ws-page'},
    h('div',{className:'ptitle'},h('i',{className:'ti ti-calendar-time'}),'Lịch ca'),
    !scfSharedWorkShifts(list)&&h('div',{className:'ws-warning',role:'status'},'Chưa có danh sách ca dùng chung, đang dùng 3 ca mặc định. Admin vào Cài đặt chấm công, bấm "Dùng các ca này cho mọi máy" để mọi máy cùng giờ ca.'),
    h('div',{className:'ws-toolbar'},
      h('button',{type:'button','aria-label':'Tuần trước',onClick:()=>setWeekStart(scfWsAddDays(weekStart,-7))},h('i',{className:'ti ti-chevron-left'})),
      h('b',null,vnDateFromISO(days[0])+' – '+vnDateFromISO(days[6])),
      h('button',{type:'button','aria-label':'Tuần sau',onClick:()=>setWeekStart(scfWsAddDays(weekStart,7))},h('i',{className:'ti ti-chevron-right'})),
      h('button',{type:'button',onClick:()=>setWeekStart(scfWsWeekStart(today))},'Tuần này'),
      h('select',{value:dept,'aria-label':'Bộ phận',onChange:e=>setDept(e.target.value)},h('option',{value:''},'Tất cả bộ phận'),depts.map(d=>h('option',{key:d,value:d},d))),
      h('input',{value:q,placeholder:'Tìm nhân viên',onChange:e=>setQ(e.target.value),'aria-label':'Tìm nhân viên'}),
      canEdit&&h('button',{type:'button',className:'bs',onClick:()=>{write(prev=>scfWsCopyPreviousWeek(prev,shown.map(e=>e.id),weekStart,actor,fmtDT()));window.showToast('Đã chép lịch tuần trước cho '+shown.length+' người.','success');}},h('i',{className:'ti ti-copy'}),' Chép lịch tuần trước')
    ),
    h('div',{className:'ws-legend'},shifts.map(sh=>h('span',{key:sh.id},h('i',{style:{background:sh.color||'#E6F1FB'}}),sh.name+' '+sh.start+'–'+sh.end)),h('span',null,h('i',{style:{background:'#F1EFE8'}}),'Nghỉ'),h('span',{className:'ws-legend-note'},'Viền đậm = sửa riêng ngày đó')),
    h('div',{className:'tw'},h('table',{className:'ws-table'},
      h('thead',null,h('tr',null,h('th',null,'Nhân viên'),h('th',null,'Mặc định'),days.map(d=>h('th',{key:d,className:d===today?'ws-today':''},SCF_WEEKDAY_LABELS[new Date(d+'T00:00:00Z').getUTCDay()],h('br'),d.slice(8,10)+'/'+d.slice(5,7))))),
      h('tbody',null,shown.length?shown.map(e=>h('tr',{key:e.id},
        h('td',{className:'ws-name'},h('b',null,e.name||e.id),h('div',null,e.id+' · '+(e.dept||''))),
        h('td',null,h('button',{type:'button',className:'ws-default','aria-label':'Ca mặc định của '+e.name,onClick:()=>{const d=defaultOf(e.id);setEditing({empId:e.id,name:e.name,shiftId:d?.shiftId||'',offDays:d?.offDays||[0]});}},defaultLabel(e.id))),
        days.map(d=>{
          const override=list.find(item=>item.kind==='day'&&String(item.empId)===String(e.id)&&item.date===d&&item.shiftId);
          const eff=scfScheduleFor(list,e.id,d);
          return h('td',{key:d,className:override?'ws-cell ws-override':'ws-cell'},
            h('select',{value:override?.shiftId||'','aria-label':'Ca của '+e.name+' ngày '+vnDateFromISO(d),disabled:!canEdit,style:cellStyle(eff?.value),onChange:ev=>write(prev=>scfWsSetDay(prev,e.id,d,ev.target.value,actor,fmtDT()))},
              h('option',{value:''},eff&&!override?shortName(eff.value)+' (mặc định)':'Theo mặc định'),
              shifts.map(sh=>h('option',{key:sh.id,value:sh.id},sh.name)),
              h('option',{value:'off'},'Nghỉ')));
        })
      )):h('tr',null,h('td',{colSpan:9,className:'empty-st'},'Không có nhân viên.')))
    )),
    editing&&h(Modal,{title:'Ca mặc định · '+editing.name,onClose:()=>setEditing(null)},
      h(F,{label:'Ca làm thường ngày'},h('select',{value:editing.shiftId,'aria-label':'Ca mặc định',onChange:e=>setEditing(p=>({...p,shiftId:e.target.value}))},h('option',{value:''},'Chưa đặt'),shifts.map(sh=>h('option',{key:sh.id,value:sh.id},sh.name+' '+sh.start+'–'+sh.end)))),
      h('div',{className:'ws-offdays'},h('div',null,'Ngày nghỉ tuần'),[1,2,3,4,5,6,0].map(n=>h('label',{key:n},h('input',{type:'checkbox',checked:editing.offDays.includes(n),onChange:ev=>setEditing(p=>({...p,offDays:ev.target.checked?[...p.offDays,n]:p.offDays.filter(x=>x!==n)}))}),' '+SCF_WEEKDAY_LABELS[n]))),
      h('div',{style:{display:'flex',gap:6,justifyContent:'flex-end',marginTop:10}},h('button',{onClick:()=>setEditing(null)},'Hủy'),canEdit&&h('button',{className:'bp',onClick:saveDefault},'Lưu'))
    )
  );
}
