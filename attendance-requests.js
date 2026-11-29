/* ─── V921: ĐƠN GIẢI TRÌNH / BỔ SUNG CÔNG ───
   Nhân viên gửi đơn (quên chấm, sửa giờ, giải trình đi muộn/về sớm) trong 3 ngày.
   Quản lý (nhân viên mình quản lý) và Admin duyệt; duyệt xong mới tạo/sửa bản ghi chấm công.
   Đơn lưu riêng ở scf_attendance_requests để không lẫn vào bảng chấm công (báo công, KPI 4P, kiosk). */
const SCF_ATT_REQUEST_DAYS=3;
const SCF_ATT_REQUEST_KINDS={missing:'Quên chấm công',fix:'Sửa giờ chấm công',explain:'Giải trình đi muộn / về sớm'};
const SCF_ATT_REQUEST_STATUS={pending:'Chờ duyệt',approved:'Đã duyệt',rejected:'Từ chối'};
function scfAttDayNumber(iso){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso||''));return m?Date.UTC(+m[1],+m[2]-1,+m[3])/86400000:NaN;}
// Ngày cần bổ sung phải trong khoảng [hôm nay − 3 ngày, hôm nay].
function scfAttRequestDeadlineOk(dateIso,todayIso){
  const d=scfAttDayNumber(dateIso),t=scfAttDayNumber(todayIso);
  return Number.isFinite(d)&&Number.isFinite(t)&&d<=t&&t-d<=SCF_ATT_REQUEST_DAYS;
}
function scfAttTime(value){const m=/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(String(value||'').trim());if(!m||+m[1]>23||+m[2]>59)return'';return String(m[1]).padStart(2,'0')+':'+m[2]+':'+(m[3]||'00');}
function scfAttMinutes(value){const p=String(value||'').split(':');return(Number(p[0])||0)*60+(Number(p[1])||0);}
// Cùng quy tắc với chấm công (V921): vào ca trong 90 phút trước giờ bắt đầu thì thuộc ca đó.
function scfAttShiftFor(workShifts,time,type){
  const minutes=scfAttMinutes(time),list=Array.isArray(workShifts)?workShifts:[];
  if(type==='in'){
    const lead=sh=>{let d=((scfAttMinutes(sh.start)-minutes)%1440+1440)%1440;return d>720?d-1440:d;};
    const upcoming=list.filter(sh=>lead(sh)>0&&lead(sh)<=90).sort((a,b)=>lead(a)-lead(b))[0];
    if(upcoming)return upcoming;
  }
  return list.find(item=>{const s=scfAttMinutes(item.start),e=scfAttMinutes(item.end);return s<e?minutes>=s&&minutes<e:minutes>=s||minutes<e;})||list[0]||null;
}
function scfIsAdminRole(user){return['admin','administrator'].includes(String(user?.role||'').toLowerCase());}
// Quản lý duyệt nhân viên mình quản lý (không tự duyệt đơn của mình); Admin duyệt tất cả.
function scfAttRequestCanReview(user,request,managedIds){
  if(!user||!request)return false;
  if(scfIsAdminRole(user))return true;
  return String(user.role||'')==='manager'&&String(request.empId)!==String(user.id)&&!!managedIds&&managedIds.has(request.empId);
}
function scfAttRequestKey(request){return request.kind==='missing'?['missing',request.empId,request.date,request.type].join('|'):[request.kind,request.empId,request.recordId].join('|');}
function scfAttRequestDuplicate(requests,draft){return(requests||[]).find(item=>item.status==='pending'&&scfAttRequestKey(item)===scfAttRequestKey(draft))||null;}
// Kiểm tra đơn trước khi gửi; trả về câu lỗi hoặc ''.
function scfAttRequestValidate(draft,{requests,attendance,todayIso}){
  if(!SCF_ATT_REQUEST_KINDS[draft.kind])return'Chọn loại đơn.';
  if(String(draft.reason||'').trim().length<5)return'Nhập lý do (ít nhất 5 ký tự).';
  if(draft.kind==='missing'){
    if(!scfAttRequestDeadlineOk(draft.date,todayIso))return'Chỉ được bổ sung công trong '+SCF_ATT_REQUEST_DAYS+' ngày gần nhất.';
    if(!['in','out'].includes(draft.type))return'Chọn vào ca hay ra ca.';
    if(!scfAttTime(draft.time))return'Nhập giờ thực tế (ví dụ 17:05).';
  }else{
    const record=(attendance||[]).find(item=>String(item.id)===String(draft.recordId));
    if(!record||String(record.empId)!==String(draft.empId))return'Chọn lượt chấm công cần '+(draft.kind==='fix'?'sửa':'giải trình')+'.';
    if(!scfAttRequestDeadlineOk(record.date,todayIso))return'Chỉ được gửi đơn cho lượt chấm trong '+SCF_ATT_REQUEST_DAYS+' ngày gần nhất.';
    if(draft.kind==='fix'&&!scfAttTime(draft.time))return'Nhập giờ đúng (ví dụ 06:55).';
    if(draft.kind==='fix'&&scfAttTime(draft.time)===record.time&&(draft.type||record.type)===record.type)return'Giờ mới đang giống giờ cũ.';
  }
  if(scfAttRequestDuplicate(requests,draft))return'Đã có đơn cùng nội dung đang chờ duyệt.';
  return'';
}
function scfAttJoinNote(...parts){return parts.map(item=>String(item||'').trim()).filter(Boolean).join(' • ');}
// Áp dụng đơn đã duyệt vào bảng chấm công. Không đổi mảng gốc.
function scfAttRequestApply(attendance,request,{approver,stamp,workShifts,timeStatus,newId}){
  const list=Array.isArray(attendance)?attendance:[];
  const statusOf=(type,time,shift)=>typeof timeStatus==='function'?timeStatus(type,time,shift):'Đúng giờ';
  if(request.kind==='missing'){
    const time=scfAttTime(request.time),shift=scfAttShiftFor(workShifts,time,request.type);
    const record={id:newId,empId:request.empId,empName:request.empName,dept:request.dept||'',date:request.date,time,type:request.type,
      workShiftId:shift?.id||'',workShiftName:shift?.name||'',workShiftStart:shift?.start||'',workShiftEnd:shift?.end||'',
      timeStatus:statusOf(request.type,time,shift),faceScore:null,faceOk:null,gpsOk:null,distance:null,photo:request.photo||'',
      status:'valid',source:'request',requestId:request.id,createdBy:approver,createdAt:stamp,approvedBy:approver,approvedAt:stamp,
      note:scfAttJoinNote('Bổ sung theo đơn: '+request.reason,'duyệt bởi '+approver)};
    return{attendance:[record,...list],recordId:record.id};
  }
  const index=list.findIndex(item=>String(item.id)===String(request.recordId));
  if(index<0)throw new Error('Lượt chấm công gốc không còn. Không duyệt được đơn này.');
  const old=list[index];let updated;
  if(request.kind==='fix'){
    const time=scfAttTime(request.time),type=request.type||old.type;
    const shift=(workShifts||[]).find(item=>item.id===old.workShiftId)||scfAttShiftFor(workShifts,time,type);
    updated={...old,time,type,timeStatus:statusOf(type,time,shift),status:'valid',requestId:request.id,original:old.original||{time:old.time,type:old.type},
      editedBy:approver,editedAt:stamp,note:scfAttJoinNote(old.note,'Sửa theo đơn ('+String(old.time||'').slice(0,5)+' → '+time.slice(0,5)+')','duyệt bởi '+approver)};
  }else{
    updated={...old,timeStatus:'Đúng giờ',requestId:request.id,explained:{reason:request.reason,by:approver,at:stamp,originalStatus:request.lateLabel||old.timeStatus||''},
      note:scfAttJoinNote(old.note,'Đã giải trình: '+request.reason,'chấp nhận bởi '+approver)};
  }
  const next=[...list];next[index]=updated;
  return{attendance:next,recordId:updated.id};
}
function scfAttRequestDescribe(request){
  const typeLabel=request.type==='out'?'ra ca':'vào ca';
  if(request.kind==='missing')return'Quên chấm '+typeLabel+' · '+vnDateFromISO(request.date)+' lúc '+String(request.time||'').slice(0,5);
  if(request.kind==='fix')return'Sửa giờ '+typeLabel+' · '+vnDateFromISO(request.date)+': '+String(request.oldTime||'').slice(0,5)+' → '+String(request.time||'').slice(0,5);
  return'Giải trình '+String(request.lateLabel||'đi muộn / về sớm').toLowerCase()+' · '+vnDateFromISO(request.date)+' ('+String(request.oldTime||'').slice(0,5)+')';
}
function ScfAttRequestStatus({status}){
  const tone=status==='approved'?['#EAF3DE','#3B6D11']:status==='rejected'?['#FCEBEB','#A32D2D']:['#FAEEDA','#854F0B'];
  return h('span',{className:'badge',style:{background:tone[0],color:tone[1]}},SCF_ATT_REQUEST_STATUS[status]||status);
}
// mode 'mine': nhân viên gửi đơn và xem đơn của mình. mode 'review': Quản lý/Admin duyệt.
function ScfAttendanceRequestsPanel({mode='mine',requests,setRequests,attendance,setAttendance,employees,currentUser,workShifts,timeStatus,managedIds,notify,closings}){
  // V925: tháng đã chốt bảng công thì không gửi/duyệt đơn cho tháng đó (phải mở chốt trước).
  const lockedFor=(empId,date)=>typeof scfAttendanceLocked==='function'&&scfAttendanceLocked(closings,empId,date);
  const list=Array.isArray(requests)?requests:[];
  const today=isoDate();
  const[open,setOpen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const[rejecting,setRejecting]=useState(null),[rejectReason,setRejectReason]=useState(''),[photoBusy,setPhotoBusy]=useState(false);
  const blank=()=>({kind:'missing',date:today,type:'in',time:'',recordId:'',reason:'',photo:''});
  const[draft,setDraft]=useState(blank);
  const set=(key,value)=>{setError('');setDraft(prev=>({...prev,[key]:value}));};
  const me=(employees||[]).find(item=>String(item.id)===String(currentUser.id))||currentUser;
  const recentOwn=(attendance||[]).filter(item=>String(item.empId)===String(currentUser.id)&&item.status==='valid'&&scfAttRequestDeadlineOk(item.date,today))
    .sort((a,b)=>(String(b.date)+String(b.time)).localeCompare(String(a.date)+String(a.time)));
  const lateOwn=recentOwn.filter(item=>['Đi muộn','Về sớm'].includes(item.timeStatus||(typeof timeStatus==='function'?timeStatus(item.type,item.time,item.workShiftId):'')));
  const recordLabel=item=>vnDateFromISO(item.date)+' · '+(item.type==='in'?'Vào ca':'Ra ca')+' '+String(item.time||'').slice(0,5)+(item.timeStatus&&item.timeStatus!=='Đúng giờ'?' · '+item.timeStatus:'');
  const reviewers=request=>{
    const managed=String(request.empId)!==''&&(employees||[]).some(item=>String(item.id)===String(request.empId)&&managedIds?.has(item.id));
    return(employees||[]).filter(item=>item.active!==false&&String(item.id)!==String(request.empId)&&(scfIsAdminRole(item)||managed&&item.role==='manager')).map(item=>String(item.id));
  };
  const pickPhoto=async event=>{
    const file=event.target.files?.[0];event.target.value='';if(!file)return;
    setPhotoBusy(true);
    try{const url=await uploadPhoto(file,'attendance-requests',{max:1280,quality:.75,requireRemote:true});set('photo',url);}
    catch(err){window.showToast(err.message||'Chưa tải được ảnh minh chứng.','error',7000);}
    finally{setPhotoBusy(false);}
  };
  const submit=()=>{
    if(busy)return;
    const record=draft.kind==='missing'?null:(attendance||[]).find(item=>String(item.id)===String(draft.recordId));
    const request={id:'GT'+uid(),empId:currentUser.id,empName:me.name||currentUser.name||'',dept:me.dept||'',kind:draft.kind,
      date:record?record.date:draft.date,type:draft.kind==='missing'?draft.type:(draft.kind==='fix'?(draft.type||record?.type):record?.type),
      time:draft.kind==='explain'?String(record?.time||''):scfAttTime(draft.time),recordId:record?.id||'',oldTime:record?.time||'',oldType:record?.type||'',
      lateLabel:draft.kind==='explain'?(record?.timeStatus||(typeof timeStatus==='function'?timeStatus(record?.type,record?.time,record?.workShiftId):'')):'',
      reason:String(draft.reason||'').trim(),photo:draft.photo||'',status:'pending',createdAt:fmtDT(),createdAtIso:new Date().toISOString(),createdBy:currentUser.name||''};
    const problem=scfAttRequestValidate({...draft,empId:currentUser.id,...(draft.kind==='explain'?{type:record?.type}:{})},{requests:list,attendance,todayIso:today});
    if(problem){setError(problem);return;}
    if(lockedFor(currentUser.id,request.date)){setError(scfAttendanceLockedMessage(request.date));return;}
    setBusy(true);
    setRequests(prev=>[request,...(Array.isArray(prev)?prev:[])]);
    notify?.({recipientIds:reviewers(request),title:'Đơn giải trình chấm công mới',message:request.empName+': '+scfAttRequestDescribe(request)+'. Lý do: '+request.reason,icon:'ti-file-pencil',type:'warning',sourceType:'attendance-request',sourceId:request.id,targetPage:'attendance_report'});
    window.showToast('Đã gửi đơn. Quản lý sẽ duyệt.','success');
    setDraft(blank());setOpen(false);setBusy(false);
  };
  const approve=request=>{
    if(busy||!scfAttRequestCanReview(currentUser,request,managedIds))return;
    if(lockedFor(request.empId,request.date)){window.showToast(scfAttendanceLockedMessage(request.date),'warn',7000);return;}
    const stamp=fmtDT(),approver=currentUser.name||currentUser.id,newId='CC'+uid(),ctx={approver,stamp,workShifts,timeStatus,newId};
    let result;
    try{result=scfAttRequestApply(attendance,request,ctx);}catch(err){window.showToast(err.message,'error',8000);return;}
    setBusy(true);
    setAttendance(prev=>{try{return scfAttRequestApply(prev,request,ctx).attendance;}catch{return prev;}});
    setRequests(prev=>(prev||[]).map(item=>item.id===request.id?{...item,status:'approved',reviewedBy:approver,reviewedAt:stamp,resultRecordId:result.recordId}:item));
    notify?.({recipientIds:[String(request.empId)],title:'Đơn giải trình đã được duyệt',message:scfAttRequestDescribe(request)+' · duyệt bởi '+approver,icon:'ti-check',type:'success',sourceType:'attendance-request',sourceId:request.id,targetPage:'attendance'});
    window.showToast('Đã duyệt đơn của '+request.empName+'.','success');setBusy(false);
  };
  const reject=()=>{
    const request=rejecting;if(!request||busy)return;
    const reason=String(rejectReason||'').trim();if(reason.length<3){setError('Nhập lý do từ chối.');return;}
    const stamp=fmtDT(),approver=currentUser.name||currentUser.id;
    setRequests(prev=>(prev||[]).map(item=>item.id===request.id?{...item,status:'rejected',reviewedBy:approver,reviewedAt:stamp,rejectReason:reason}:item));
    notify?.({recipientIds:[String(request.empId)],title:'Đơn giải trình bị từ chối',message:scfAttRequestDescribe(request)+'. Lý do: '+reason,icon:'ti-x',type:'error',sourceType:'attendance-request',sourceId:request.id,targetPage:'attendance'});
    window.showToast('Đã từ chối đơn của '+request.empName+'.','info');setRejecting(null);setRejectReason('');setError('');
  };
  const requestCard=(request,actions)=>h('div',{className:'att-request-card',key:request.id},
    h('div',{className:'att-request-head'},h('b',null,(request.empName||request.empId)+' · '+request.empId),h('span',null,'gửi '+(request.createdAt||''))),
    h('div',null,scfAttRequestDescribe(request)),
    h('div',{className:'att-request-reason'},'Lý do: '+request.reason),
    request.photo&&h('a',{href:request.photo,target:'_blank',rel:'noopener',className:'att-request-photo'},h('img',{src:request.photo,alt:'Ảnh minh chứng của '+request.empName})),
    request.status==='rejected'&&request.rejectReason&&h('div',{className:'att-request-reject'},'Lý do từ chối: '+request.rejectReason),
    request.status!=='pending'&&h('div',{className:'att-request-meta'},(request.status==='approved'?'Duyệt':'Từ chối')+' bởi '+(request.reviewedBy||'')+' lúc '+(request.reviewedAt||'')),
    actions
  );
  if(mode==='review'){
    const visible=list.filter(item=>scfAttRequestCanReview(currentUser,item,managedIds));
    const pending=visible.filter(item=>item.status==='pending').sort((a,b)=>String(b.createdAtIso||'').localeCompare(String(a.createdAtIso||'')));
    const done=visible.filter(item=>item.status!=='pending').sort((a,b)=>String(b.reviewedAt||'').localeCompare(String(a.reviewedAt||''))).slice(0,15);
    return h('div',{className:'card att-requests-review'},
      h('div',{className:'att-request-title'},h('span',null,'Đơn giải trình chờ duyệt'),h('span',{className:'badge',style:{background:pending.length?'#FAEEDA':'#EAF3DE',color:pending.length?'#854F0B':'#3B6D11'}},pending.length+' đơn')),
      pending.length?pending.map(request=>requestCard(request,h('div',{className:'att-request-actions'},
        h('button',{className:'bp','data-scf-action':'write',disabled:busy,onClick:()=>approve(request)},h('i',{className:'ti ti-check'}),request.kind==='explain'?' Chấp nhận':' Duyệt'),
        h('button',{'data-scf-action':'write',disabled:busy,onClick:()=>{setRejecting(request);setRejectReason('');setError('');}},h('i',{className:'ti ti-x'}),request.kind==='explain'?' Không chấp nhận':' Từ chối')
      ))):h('div',{className:'attendance-no-time'},'Không có đơn nào chờ duyệt.'),
      done.length>0&&h('details',{className:'att-request-done'},h('summary',null,'Đã xử lý gần đây ('+done.length+')'),done.map(request=>h('div',{key:request.id,className:'att-request-done-row'},h(ScfAttRequestStatus,{status:request.status}),' '+request.empName+' · '+scfAttRequestDescribe(request)))),
      rejecting&&h(Modal,{title:'Từ chối đơn · '+rejecting.empName,onClose:()=>setRejecting(null)},
        h('div',{style:{marginBottom:8}},scfAttRequestDescribe(rejecting)),
        h(F,{label:'Lý do từ chối'},h('textarea',{value:rejectReason,rows:3,'aria-label':'Lý do từ chối',onChange:e=>{setRejectReason(e.target.value);setError('');}})),
        error&&h('div',{className:'att-request-error',role:'alert'},error),
        h('div',{style:{display:'flex',gap:6,justifyContent:'flex-end'}},h('button',{onClick:()=>setRejecting(null)},'Hủy'),h('button',{className:'bdel',onClick:reject},'Từ chối đơn'))
      )
    );
  }
  const mine=list.filter(item=>String(item.empId)===String(currentUser.id)).sort((a,b)=>String(b.createdAtIso||'').localeCompare(String(a.createdAtIso||''))).slice(0,10);
  const minDate=new Date(Date.parse(today+'T00:00:00Z')-SCF_ATT_REQUEST_DAYS*86400000).toISOString().slice(0,10);
  return h('div',{className:'card att-requests-mine'},
    h('div',{className:'att-request-title'},h('span',null,'Giải trình / bổ sung công'),h('button',{className:'bp','data-scf-action':'write',onClick:()=>{setDraft(blank());setError('');setOpen(true);}},h('i',{className:'ti ti-file-pencil'}),' Gửi đơn')),
    mine.length?h('div',{className:'att-request-mine-list'},mine.map(request=>h('div',{key:request.id,className:'att-request-mine-row'},
      h('div',null,h('div',null,scfAttRequestDescribe(request)),request.status==='rejected'&&request.rejectReason&&h('small',{className:'att-request-reject'},'Lý do từ chối: '+request.rejectReason)),
      h(ScfAttRequestStatus,{status:request.status})))):h('div',{className:'attendance-no-time'},'Quên chấm hoặc chấm sai giờ? Gửi đơn trong '+SCF_ATT_REQUEST_DAYS+' ngày để quản lý duyệt.'),
    open&&h(Modal,{title:'Giải trình / bổ sung công',onClose:()=>setOpen(false)},
      h('div',{className:'att-request-kinds',role:'radiogroup','aria-label':'Loại đơn'},Object.entries(SCF_ATT_REQUEST_KINDS).map(([key,label])=>h('button',{key,type:'button',role:'radio','aria-checked':draft.kind===key,className:draft.kind===key?'on':'',onClick:()=>setDraft({...blank(),kind:key,reason:draft.reason,photo:draft.photo})},label))),
      draft.kind==='missing'&&h('div',{className:'att-request-grid'},
        h(F,{label:'Ngày'},h('input',{type:'date',value:draft.date,min:minDate,max:today,'aria-label':'Ngày cần bổ sung',onChange:e=>set('date',e.target.value)})),
        h(F,{label:'Vào / ra'},h('select',{value:draft.type,'aria-label':'Vào ca hay ra ca',onChange:e=>set('type',e.target.value)},h('option',{value:'in'},'Vào ca'),h('option',{value:'out'},'Ra ca'))),
        h(F,{label:'Giờ thực tế'},h('input',{type:'time',value:draft.time,'aria-label':'Giờ thực tế',onChange:e=>set('time',e.target.value)}))
      ),
      draft.kind!=='missing'&&h(F,{label:draft.kind==='fix'?'Lượt chấm cần sửa':'Lượt chấm cần giải trình'},h('select',{value:draft.recordId,'aria-label':'Chọn lượt chấm công',onChange:e=>{const r=recentOwn.find(item=>String(item.id)===e.target.value);setDraft(prev=>({...prev,recordId:e.target.value,type:r?.type||prev.type,time:draft.kind==='fix'?String(r?.time||'').slice(0,5):prev.time}));setError('');}},
        h('option',{value:''},'— Chọn —'),(draft.kind==='fix'?recentOwn:lateOwn).map(item=>h('option',{key:item.id,value:item.id},recordLabel(item))))),
      draft.kind!=='missing'&&!(draft.kind==='fix'?recentOwn:lateOwn).length&&h('div',{className:'attendance-no-time'},draft.kind==='fix'?'Không có lượt chấm nào trong '+SCF_ATT_REQUEST_DAYS+' ngày gần nhất.':'Không có lượt đi muộn / về sớm nào trong '+SCF_ATT_REQUEST_DAYS+' ngày gần nhất.'),
      draft.kind==='fix'&&draft.recordId&&h('div',{className:'att-request-grid'},
        h(F,{label:'Giờ đúng'},h('input',{type:'time',value:draft.time,'aria-label':'Giờ đúng',onChange:e=>set('time',e.target.value)})),
        h(F,{label:'Vào / ra'},h('select',{value:draft.type,'aria-label':'Loại lượt chấm đúng',onChange:e=>set('type',e.target.value)},h('option',{value:'in'},'Vào ca'),h('option',{value:'out'},'Ra ca')))
      ),
      h(F,{label:'Lý do'},h('textarea',{rows:3,value:draft.reason,'aria-label':'Lý do',placeholder:'Điện thoại hết pin lúc ra ca',onChange:e=>set('reason',e.target.value)})),
      h('label',{className:'att-request-photo-pick'},h('i',{className:'ti ti-camera'}),photoBusy?' Đang tải ảnh…':draft.photo?' Đã có ảnh minh chứng (chọn lại)':' Ảnh minh chứng (không bắt buộc)',h('input',{type:'file',accept:'image/*',style:{display:'none'},onChange:pickPhoto,disabled:photoBusy})),
      h('div',{className:'att-request-hint'},'Gửi trong '+SCF_ATT_REQUEST_DAYS+' ngày kể từ ngày cần bổ sung. Quản lý duyệt xong mới tính công.'),
      error&&h('div',{className:'att-request-error',role:'alert'},error),
      h('div',{style:{display:'flex',gap:6,justifyContent:'flex-end',marginTop:10}},h('button',{onClick:()=>setOpen(false)},'Hủy'),h('button',{className:'bp',disabled:busy||photoBusy,onClick:submit},'Gửi đơn'))
    )
  );
}
