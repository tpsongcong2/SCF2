/* ─── SIDEBAR ─── */
/* ═══════ COLLAPSIBLE SIDEBAR + MUA HÀNG + BÁO CÁO ═══════ */

/* --- NCC (Nhà cung cấp) --- */
function NCCForm({ncc,onSave,onClose}) {
    const [f,sf]=useState(ncc||{code:'',name:'',taxCode:'',address:'',phone:'',email:'',contact:'',note:''});
    const s=(k,v)=>sf(p=>({...p,[k]:v}));
    return h(Modal,{title:ncc?'Sửa NCC':'Thêm nhà cung cấp',onClose},
      h('div',{className:'g2'},h(F,{label:'Mã NCC'},h('input',{value:f.code,onChange:e=>s('code',e.target.value),placeholder:'NCC001'})),h(F,{label:'Tên NCC *'},h('input',{value:f.name,onChange:e=>s('name',e.target.value)}))),
      h('div',{className:'g2'},h(F,{label:'Mã số thuế'},h('input',{value:f.taxCode,onChange:e=>s('taxCode',e.target.value)})),h(F,{label:'Người liên hệ'},h('input',{value:f.contact,onChange:e=>s('contact',e.target.value)}))),
      h('div',{className:'g2'},h(F,{label:'Điện thoại'},h('input',{value:f.phone,onChange:e=>s('phone',e.target.value)})),h(F,{label:'Email'},h('input',{value:f.email,onChange:e=>s('email',e.target.value)}))),
      h(F,{label:'Địa chỉ'},h('input',{value:f.address,onChange:e=>s('address',e.target.value)})),
      h(F,{label:'Ghi chú'},h('textarea',{value:f.note,onChange:e=>s('note',e.target.value),rows:2})),
      h(Row,null,h('button',{onClick:onClose},'Hủy'),h('button',{className:'bp',onClick:()=>{if(!f.name){window.showToast('Nhập tên NCC!','warn');return;}onSave({...f,id:ncc?.id||'NCC'+uid()});},style:{padding:'8px 20px'}},'Lưu NCC'))
    );
}
function NCCTab({nccs,setNCCs,purchases,setPurchases,title='Nhà cung cấp',fileName='Nha_cung_cap',readOnly=false}) {
  const [modal,sm]=useState(null); const [edit,se]=useState(null); const [q,sq]=useState('');
  const [mergeOpen,setMergeOpen]=useState(false); const [keepId,setKeepId]=useState(''); const [mergeId,setMergeId]=useState('');
  const norm=s=>String(s||'').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const save=d=>{if(edit)setNCCs(p=>p.map(x=>x.id===edit.id?d:x));else setNCCs(p=>[...p,d]);sm(null);se(null);};
  const del=id=>{
    const target=(nccs||[]).find(x=>x.id===id);
    const linked=(purchases||[]).filter(p=>{
      const byId=String(p.nccId||'')===String(id);
      const byName=target && norm(p.nccName)===norm(target.name);
      const byCode=target?.code && norm(p.nccName)===norm(target.code);
      return byId||byName||byCode;
    });
    const msg=linked.length
      ? `NCC này đang có ${linked.length} đơn mua liên quan. Nếu xóa, các đơn cũ sẽ mất liên kết NCC. Bạn vẫn muốn xóa chứ?`
      : 'Bạn có chắc muốn xóa nhà cung cấp này?';
    const title=linked.length?'Cảnh báo NCC đang có đơn':'Xóa NCC';
    window.scfConfirm(msg,title,true).then(ok=>{
      if(ok){
        setNCCs(p=>p.filter(x=>x.id!==id));
        window.showToast('Đã xóa NCC','success');
      }
    });
  };
  const openMerge=()=>{
    const first=(nccs||[])[0]?.id||'';
    const second=(nccs||[]).find(x=>x.id!==first)?.id||'';
    setKeepId(first);setMergeId(second);setMergeOpen(true);
  };
  const mergeSuppliers=()=>{
    if(!keepId||!mergeId||keepId===mergeId){window.showToast('Chọn 2 NCC khác nhau để gộp.','warn');return;}
    const keep=(nccs||[]).find(x=>x.id===keepId),old=(nccs||[]).find(x=>x.id===mergeId);
    if(!keep||!old)return;
    const isOld=p=>String(p.nccId||'')===String(old.id)||norm(p.nccName)===norm(old.name)||(old.code&&norm(p.nccName)===norm(old.code));
    const affected=(purchases||[]).filter(isOld).length;
    window.scfConfirm('Gộp "'+(old.name||old.code)+'" vào "'+(keep.name||keep.code)+'"? '+affected+' đơn mua liên quan sẽ tự chuyển sang NCC giữ lại.','Gộp nhà cung cấp',true).then(ok=>{
      if(!ok)return;
      setPurchases&&setPurchases(prev=>(prev||[]).map(p=>isOld(p)?{...p,nccId:keep.id,nccName:keep.name}:p));
      setNCCs(prev=>(prev||[]).filter(x=>x.id!==old.id));
      setMergeOpen(false);
      window.showToast('Đã gộp NCC và chuyển '+affected+' đơn mua.','success');
    });
  };
  const importNcc=rows=>{
    const mapped=rows.map(r=>({
      id:'NCC'+uid(),
      code:r['Mã NCC']||r['Mã']||r.code||'',
      name:r['Tên NCC']||r['Tên nhà cung cấp']||r['Tên']||r.name||'',
      taxCode:r['MST']||r['Mã số thuế']||r.taxCode||'',
      phone:r['Điện thoại']||r['SĐT']||r.phone||'',
      email:r.Email||r.email||'',
      contact:r['Người LH']||r['Người liên hệ']||r.contact||'',
      address:r['Địa chỉ']||r.address||'',
      note:r['Ghi chú']||r.note||''
    })).filter(x=>x.name);
    if(!mapped.length){window.showToast('File chưa có dòng NCC hợp lệ.','warn');return;}
    setNCCs(prev=>{const next=[...prev];mapped.forEach(n=>{const i=next.findIndex(x=>(n.code&&x.code===n.code)||x.name.toLowerCase()===n.name.toLowerCase());if(i>=0)next[i]={...next[i],...n,id:next[i].id};else next.push(n);});return next;});
  };
  const list=nccs.filter(x=>!q||String(x.name||'').toLowerCase().includes(q.toLowerCase())||String(x.code||'').toLowerCase().includes(q.toLowerCase())||String(x.phone||'').includes(q)).slice().sort((a,b)=>{
    const codeNo=x=>{const m=String(x.code||'').trim().match(/^NCC0*(\d+)$/i);return m?Number(m[1]):Number.POSITIVE_INFINITY;};
    const na=codeNo(a),nb=codeNo(b);
    if(na!==nb)return na-nb;
    const byCode=String(a.code||'').localeCompare(String(b.code||''),'vi',{numeric:true});
    return byCode||String(a.name||'').localeCompare(String(b.name||''),'vi');
  });
  return h('div',null,
    h('div',{className:'ptitle'},h('i',{className:'ti ti-building-store',style:{fontSize:20}}),title),
    h('div',{style:{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'1rem',flexWrap:'wrap',gap:8}},
      h(SearchBar,{value:q,onChange:sq,placeholder:'Tìm NCC...'}),
      h('div',{style:{display:'flex',gap:6,flexWrap:'wrap'}},
        h(ExportBtn,{onClick:()=>xlsxExport(nccs,[['code','Mã NCC'],['name','Tên NCC'],['taxCode','MST'],['phone','Điện thoại'],['email','Email'],['contact','Người LH'],['address','Địa chỉ'],['note','Ghi chú']],fileName)}),
        !readOnly&&h(ImportBtn,{onFile:importNcc}),
        !readOnly&&h('button',{onClick:openMerge,disabled:(nccs||[]).length<2,style:{fontSize:12,padding:'6px 12px'}},h('i',{className:'ti ti-git-merge',style:{fontSize:14}}),'Gộp NCC'),
        !readOnly&&h(AddBtn,{onClick:()=>{se(null);sm('f')},label:'Thêm NCC'})
      )
    ),
    h('div',{className:'mobile-only report-mobile-section'},
      list.length?list.map(x=>h('div',{key:'mncc_'+x.id,className:'mobile-data-card'},
        h('div',{className:'mobile-data-head'},
          h('div',null,
            h('div',{className:'mobile-data-title'},x.name||'—'),
            h('div',{className:'mobile-data-sub'},x.code||x.id||'—')
          ),
          h('div',{className:'mobile-data-sub'},x.phone||'—')
        ),
        h('div',{className:'mobile-data-grid'},
          h('div',{className:'mobile-data-item'},h('b',null,'MST'),h('span',null,x.taxCode||'—')),
          h('div',{className:'mobile-data-item'},h('b',null,'Người LH'),h('span',null,x.contact||'—'))
        ),
        (x.address||x.email)&&h('div',{style:{marginTop:8,fontSize:12,color:'var(--tx2)'}},
          [x.address,x.email].filter(Boolean).join(' • ')
        ),
        !readOnly&&h('div',{className:'fuel-mobile-actions',style:{marginTop:8}},
          h('button',{className:'bi',onClick:()=>{se(x);sm('f')}},h('i',{className:'ti ti-edit',style:{fontSize:15}})),
          h('button',{className:'bi',onClick:()=>del(x.id),style:{color:'#A32D2D'}},h('i',{className:'ti ti-trash',style:{fontSize:15}}))
        )
      )):h('div',{className:'card',style:{textAlign:'center',color:'var(--tx2)'}},'Chưa có nhà cung cấp nào.')
    ),
    h('div',{className:'tw desktop-only'},h('table',null,
      h('thead',null,h('tr',null,...['Mã NCC','Tên NCC','MST','Điện thoại','Người LH','Địa chỉ',''].map(c=>h('th',{key:c},c)))),
      h('tbody',null,list.length?list.map(x=>h('tr',{key:x.id},
        h('td',null,h('span',{style:{color:'var(--pri)',fontWeight:500}},x.code||x.id)),
        h('td',null,h('div',{style:{fontWeight:500}},x.name),x.email&&h('div',{style:{fontSize:11,color:'var(--tx2)'}},x.email)),
        h('td',null,x.taxCode||'—'),h('td',null,x.phone||'—'),h('td',null,x.contact||'—'),
        h('td',null,h('span',{style:{color:'var(--tx2)',fontSize:12,display:'block',maxWidth:150,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}},x.address||'—')),
        h('td',null,!readOnly&&h('div',{style:{display:'flex',gap:2}},
          h('button',{className:'bi',onClick:()=>{se(x);sm('f')}},h('i',{className:'ti ti-edit',style:{fontSize:15}})),
          h('button',{className:'bi',onClick:()=>del(x.id),style:{color:'#A32D2D'}},h('i',{className:'ti ti-trash',style:{fontSize:15}}))
        ))
      )):h('tr',null,h('td',{colSpan:7,className:'empty-st'},'Chưa có nhà cung cấp nào.')))
    )),
    modal==='f'&&h(NCCForm,{ncc:edit,onSave:save,onClose:()=>{sm(null);se(null);}}),
    mergeOpen&&h(Modal,{title:'Gộp nhà cung cấp',onClose:()=>setMergeOpen(false)},
      h('div',{style:{fontSize:13,color:'var(--tx2)',marginBottom:12}},'Đơn mua của NCC bị gộp sẽ tự đổi sang NCC được giữ lại.'),
      h(F,{label:'NCC giữ lại *'},h('select',{value:keepId,onChange:e=>setKeepId(e.target.value)},h('option',{value:''},'— Chọn NCC giữ lại —'),(nccs||[]).map(x=>h('option',{key:x.id,value:x.id},(x.code?x.code+' · ':'')+x.name)))),
      h(F,{label:'NCC gộp vào / xóa *'},h('select',{value:mergeId,onChange:e=>setMergeId(e.target.value)},h('option',{value:''},'— Chọn NCC cần gộp —'),(nccs||[]).filter(x=>x.id!==keepId).map(x=>h('option',{key:x.id,value:x.id},(x.code?x.code+' · ':'')+x.name)))),
      h(Row,null,h('button',{onClick:()=>setMergeOpen(false)},'Hủy'),h('button',{className:'bp',onClick:mergeSuppliers,style:{padding:'8px 20px'}},h('i',{className:'ti ti-git-merge',style:{fontSize:14}}),'Gộp NCC'))
    )
  );
}

/* --- Đơn mua hàng --- */
function PurchaseItemPicker({items,value,onChange,isGoods}){
  const normalize=value=>String(value||'').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/\s+/g,' ');
  const selected=(items||[]).find(item=>String(item.id)===String(value));
  const[query,setQuery]=useState(selected?[selected.code,selected.name].filter(Boolean).join(' - '):'');
  const[group,setGroup]=useState(selected?.goodsGroup||'');
  const[open,setOpen]=useState(false);
  useEffect(()=>{
    const current=(items||[]).find(item=>String(item.id)===String(value));
    if(current){
      setQuery([current.code,current.name].filter(Boolean).join(' - '));
      if(current.goodsGroup)setGroup(current.goodsGroup);
    }else if(value)setQuery('');
  },[value,selected?.id]);
  const groups=[...new Set((items||[]).map(item=>String(item.goodsGroup||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'vi',{numeric:true}));
  const needle=normalize(query);
  const matches=(items||[])
    .filter(item=>(!isGoods||!group||(group==='__ungrouped__'?!String(item.goodsGroup||'').trim():String(item.goodsGroup||'').trim()===group)))
    .filter(item=>!needle||normalize([item.code,item.name,item.goodsGroup].filter(Boolean).join(' ')).includes(needle))
    .sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'vi',{numeric:true}))
    .slice(0,40);
  const choose=item=>{setQuery([item.code,item.name].filter(Boolean).join(' - '));setGroup(item.goodsGroup||group);setOpen(false);onChange(item.id);};
  return h('div',{style:{position:'relative',display:'grid',gap:4}},
    isGoods&&h('select',{value:group,onChange:e=>{setGroup(e.target.value);setQuery('');setOpen(true);if(value)onChange('');},style:{fontSize:11,padding:'4px 7px'},title:'Nhóm hàng hóa'},
      h('option',{value:''},'Tất cả nhóm hàng hóa'),
      ...groups.map(name=>h('option',{key:name,value:name},name)),
      (items||[]).some(item=>!String(item.goodsGroup||'').trim())&&h('option',{value:'__ungrouped__'},'Chưa có nhóm')
    ),
    h('div',{style:{position:'relative'}},
      h('i',{className:'ti ti-search',style:{position:'absolute',left:9,top:'50%',transform:'translateY(-50%)',fontSize:13,color:'var(--tx2)',pointerEvents:'none'}}),
      h('input',{value:query,onFocus:()=>setOpen(true),onChange:e=>{setQuery(e.target.value);setOpen(true);if(value)onChange('');},onBlur:()=>setTimeout(()=>setOpen(false),150),onKeyDown:e=>{if(e.key==='Enter'&&matches[0]){e.preventDefault();choose(matches[0]);}if(e.key==='Escape')setOpen(false);},placeholder:'Gõ mã hoặc tên '+(isGoods?'hàng hóa':'vật tư')+'...',autoComplete:'off',role:'combobox','aria-expanded':open,style:{fontSize:13,paddingLeft:30,borderColor:value?'#52b788':'var(--bd)'}})
    ),
    open&&h('div',{role:'listbox',style:{position:'absolute',zIndex:300,left:0,right:0,top:'100%',maxHeight:260,overflowY:'auto',background:'#fff',border:'1px solid var(--pri)',borderRadius:'var(--r)',boxShadow:'0 8px 24px rgba(0,0,0,.18)'}},
      matches.length?matches.map(item=>h('button',{key:item.id,type:'button',onMouseDown:e=>{e.preventDefault();choose(item);},style:{display:'block',width:'100%',padding:'8px 10px',textAlign:'left',background:String(item.id)===String(value)?'#EAF3DE':'#fff',border:'none',borderBottom:'1px solid #eee',cursor:'pointer'}},
        h('div',{style:{fontWeight:600,fontSize:13}},[item.code,item.name].filter(Boolean).join(' - ')),
        h('div',{style:{fontSize:11,color:'var(--tx2)',marginTop:2}},[item.goodsGroup,item.unit].filter(Boolean).join(' · ')||'Chưa có nhóm')
      )):h('div',{style:{padding:'10px',fontSize:12,color:'var(--tx2)',textAlign:'center'}},'Không tìm thấy '+(isGoods?'hàng hóa':'vật tư'))
    )
  );
}
function goodsPurchaseTotal(order){
  return (order?.lines||[]).reduce((total,line)=>{
    const subtotal=(Number(line.qty)||0)*(Number(line.price)||0);
    return total+subtotal+Math.round(subtotal*(Number(line.vatPercent)||0)/100);
  },0);
}
function goodsPurchaseConfirmedPayments(order){
  return (order?.supplierPayments||[]).filter(payment=>payment.status!=='void');
}
function goodsPurchaseIsPayable(order){
  return order?.status!=='cancelled'&&(order?.status==='received'||Boolean(order?.receivedDate)||Boolean(String(order?.invoiceNo||'').trim()));
}
function goodsPurchasePaymentSummary(order){
  const total=goodsPurchaseTotal(order);
  const paid=goodsPurchaseConfirmedPayments(order).reduce((sum,payment)=>sum+(Number(payment.amount)||0),0);
  return {total,paid,remaining:Math.max(0,total-paid),eligible:goodsPurchaseIsPayable(order)};
}
// V1057: tự tạo đơn mua hàng hóa NHÁP đúng phần thiếu kho của đơn bán (máy chủ tính; Admin/Kế toán bật/tắt, chọn NCC mặc định).
function GoodsAutoPurchasePanel({goods,nccs}){
  const [open,setOpen]=useState(false),[state,setState]=useState(null),[draft,setDraft]=useState(null),[busy,setBusy]=useState(''),[error,setError]=useState(''),[find,setFind]=useState('');
  const call=async(operation,extra={})=>{
    const {data,error:err}=await invokeScfAuth({body:{action:'goods_auto_purchase',operation,...extra}},60000);
    if(err||!data?.ok)throw Error(data?.error||err?.message||'Máy chủ chưa hỗ trợ tự động mua hàng hóa (cần dán scf-auth bản mới).');
    return data;
  };
  const reload=async()=>{setError('');try{const data=await call('load');setState(data);setDraft({enabled:data.settings?.enabled===true,suppliers:{...(data.settings?.suppliers||{})}});}catch(e){setError(e.message);}};
  useEffect(()=>{if(typeof invokeScfAuth==='function')reload();},[]);
  const settings=state?.settings||{},last=settings.lastRun,canEdit=!!state?.canEdit;
  const run=async(kind)=>{
    setBusy(kind);setError('');
    try{
      const data=kind==='save'?await call('save_settings',{settings:draft}):await call('sync');
      const r=data.sync||{};
      window.showToast(r.enabled===false?'Đã lưu. Tự động mua đang TẮT.':'Đồng bộ xong: tạo '+(r.created||0)+', sửa '+(r.updated||0)+', hủy '+(r.cancelled||0)+' đơn mua nháp.','success',6000);
      window.scfSyncNow?.();await reload();
    }catch(e){setError(e.message);}finally{setBusy('');}
  };
  const nccName=id=>(nccs||[]).find(n=>String(n.id)===String(id))?.name||'';
  const mapped=goods.filter(g=>draft?.suppliers?.[g.id]).length;
  const findKey=normalizeLookupText(find||'');
  const shownGoods=goods.filter(g=>!findKey||normalizeLookupText(g.name).includes(findKey)).sort((a,b)=>(draft?.suppliers?.[b.id]?1:0)-(draft?.suppliers?.[a.id]?1:0)||a.name.localeCompare(b.name,'vi')).slice(0,findKey?200:60);
  return h('div',{className:'card',style:{marginBottom:'1rem',padding:'12px 14px'}},
    h('div',{style:{display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,flexWrap:'wrap'}},
      h('div',null,h('b',null,h('i',{className:'ti ti-robot',style:{marginRight:6}}),'Tự động tạo đơn mua từ đơn bán'),
        h('span',{style:{marginLeft:10,fontSize:12,padding:'2px 8px',borderRadius:10,background:settings.enabled?'#e8f5ee':'#f3f3f3',color:settings.enabled?'#1e6b47':'#666',fontWeight:600}},settings.enabled?'ĐANG BẬT':'ĐANG TẮT'),
        h('div',{style:{fontSize:12,color:'var(--tx2)',marginTop:4}},'Đơn bán có hàng hóa mà kho không đủ → tự tạo đơn mua NHÁP đúng phần thiếu (NCC mặc định). Muốn mua nhiều hơn thì sửa đơn mua nháp; đơn đã sửa không tự đổi nữa.')),
      h('div',{style:{display:'flex',gap:6}},
        h('button',{type:'button',disabled:!!busy||!settings.enabled,onClick:()=>run('sync'),title:'Tính lại ngay theo tồn kho và đơn bán hiện tại'},h('i',{className:busy==='sync'?'ti ti-loader-2':'ti ti-refresh'}),' Đồng bộ ngay'),
        h('button',{type:'button','aria-expanded':open,onClick:()=>setOpen(v=>!v)},h('i',{className:open?'ti ti-chevron-up':'ti ti-settings'}),open?' Đóng':' Cài đặt'))),
    last&&h('div',{style:{fontSize:12,color:'var(--tx2)',marginTop:6}},'Lần chạy gần nhất: '+new Date(last.at).toLocaleString('vi-VN')+' · tạo '+last.created+' · sửa '+last.updated+' · hủy '+last.cancelled,
      (last.missingSupplier||[]).length>0&&h('div',{style:{color:'#b45309',marginTop:3}},'Thiếu hàng nhưng CHƯA chọn NCC mặc định: '+[...new Set(last.missingSupplier.map(m=>m.productName))].join(', '))),
    error&&h('div',{role:'alert',style:{color:'#b91c1c',fontSize:12.5,marginTop:6}},error),
    open&&draft&&h('div',{style:{marginTop:10,borderTop:'1px solid var(--bd)',paddingTop:10}},
      h('label',{style:{display:'flex',alignItems:'center',gap:8,fontWeight:600,marginBottom:8}},h('input',{type:'checkbox',checked:!!draft.enabled,disabled:!canEdit,onChange:e=>setDraft(d=>({...d,enabled:e.target.checked})),style:{width:20,height:20}}),'Bật tự động tạo đơn mua'),
      h('div',{style:{fontSize:12,color:'var(--tx2)',marginBottom:6}},'NCC mặc định cho từng hàng hóa ('+mapped+'/'+goods.length+' đã chọn). Chỉ hàng đã chọn NCC mới tự tạo đơn mua. Hàng có theo dõi kho 9h (vd QUẨY ĐÔI) tính theo tồn thật; hàng không theo dõi kho coi tồn = 0 (trừ đơn mua đang chờ nhận).'),
      h('input',{type:'search',value:find,onChange:e=>setFind(e.target.value),placeholder:'Tìm hàng hóa để chọn NCC… (đang hiện hàng đã chọn NCC trước)','aria-label':'Tìm hàng hóa',style:{marginBottom:6,width:'100%'}}),
      h('div',{className:'tw',style:{maxHeight:320,overflow:'auto'}},h('table',null,
        h('thead',null,h('tr',null,h('th',null,'Hàng hóa'),h('th',null,'ĐVT'),h('th',null,'NCC mặc định'))),
        h('tbody',null,shownGoods.map(g=>h('tr',{key:g.id},h('td',null,g.name),h('td',null,g.unit||''),
          h('td',null,h('select',{value:draft.suppliers[g.id]||'',disabled:!canEdit,'aria-label':'NCC mặc định '+g.name,onChange:e=>{const v=e.target.value;setDraft(d=>({...d,suppliers:{...d.suppliers,[g.id]:v}}));}},
            h('option',{value:''},'— Chưa chọn —'),(nccs||[]).map(n=>h('option',{key:n.id,value:n.id},n.name)),
            draft.suppliers[g.id]&&!nccName(draft.suppliers[g.id])&&h('option',{value:draft.suppliers[g.id]},'(NCC đã xóa)')))))))),
      canEdit?h('div',{style:{display:'flex',justifyContent:'flex-end',marginTop:8}},h('button',{type:'button',className:'bp',disabled:!!busy,onClick:()=>run('save')},h('i',{className:busy==='save'?'ti ti-loader-2':'ti ti-device-floppy'}),' Lưu cài đặt')):
        h('div',{style:{fontSize:12,color:'var(--tx2)',marginTop:8}},'Chỉ Admin hoặc Kế toán được đổi cài đặt.'),
      settings.updatedBy&&h('div',{style:{fontSize:11.5,color:'var(--tx2)',marginTop:6}},'Sửa cài đặt gần nhất: '+settings.updatedBy+(settings.updatedAt?' · '+new Date(settings.updatedAt).toLocaleString('vi-VN'):''))));
}
function PurchaseTab({purchases,setPurchases,nccs,setNCCs,materials,products,prodCats,cu,setPage,mode='material'}) {
  const [modal,sm]=useState(null); const [edit,se]=useState(null); const [q,sq]=useState('');
  const [paymentOrderId,setPaymentOrderId]=useState('');
  const [historyOrderId,setHistoryOrderId]=useState('');
  const [paymentEditId,setPaymentEditId]=useState('');
  const [paymentForm,setPaymentForm]=useState({date:isoDate(),amount:'',method:'bank',reference:'',note:''});
  const [filterDay,setFilterDay]=useState(''); const [filterMonth,setFilterMonth]=useState(''); const [filterNcc,setFilterNcc]=useState('');
  const isGoods=mode==='goods';
  const [goodsInventoryView,setGoodsInventoryView]=useState(false);
  const itemLabel=isGoods?'Hàng hóa':'Nguyên vật liệu';
  const itemLabelLower=isGoods?'hàng hóa':'nguyên vật liệu';
  const orderTitle=isGoods?'Đơn mua hàng hàng hóa':'Đơn mua hàng NVL';
  const itemPrefix=isGoods?'P_':'M_';
  const itemCatalog=isGoods?(products||[]).filter(product=>isGoodsProduct(product,prodCats||[])):(materials||[]);
  let seq=purchases.length+1;
  const numMoney=v=>Number(String(v??'').replace(/[^\d-]/g,''))||0;
  const vatRate=v=>Math.min(100,Math.max(0,numFmt(v)||0));
  const lineSubtotal=l=>(numFmt(l?.qty)||0)*(numFmt(l?.price)||0);
  const lineVatAmount=l=>Math.round(lineSubtotal(l)*vatRate(l?.vatPercent)/100);
  const lineAmountAfterVat=l=>lineSubtotal(l)+lineVatAmount(l);
  const formatQty=v=>{
    const n=Number(v);
    return Number.isFinite(n)?n.toLocaleString('vi-VN',{maximumFractionDigits:6}):'';
  };
  const parseQty=v=>{
    const raw=String(v??'').trim().replace(/\s/g,'').replace(/\./g,'').replace(',','.');
    const n=Number(raw);
    return Number.isFinite(n)?n:0;
  };
  const fmtPurchaseDate=s=>fmtAnyDate(s);
  const emptyLine=()=>({id:uid(),itemId:'',name:'',unit:'',qty:0,price:0,vatPercent:0,vatAmount:0,amountAfterTax:0,note:''});
  const findPurchaseItem=l=>{
    const rawId=String(l?.itemId||'').trim();
    const name=String(l?.name||'').trim().toLowerCase();
    const rawCode=rawId.replace(/^[MP]_/,'').toLowerCase();
    return itemCatalog.find(m=>{
      const id=String(m.id||'').trim().toLowerCase();
      const code=String(m.code||'').trim().toLowerCase();
      const matName=String(m.name||'').trim().toLowerCase();
      return rawId===(itemPrefix+m.id) || rawCode===id || rawCode===code || (name && (matName===name || code===name));
    })||null;
  };
  const resolveLine=l=>{
    const found=findPurchaseItem(l);
    const name=String(l?.name||'').trim();
    const resolved={...emptyLine(),...l,itemId:found?(itemPrefix+found.id):'',name:found?found.name:name,unit:found?.unit||l?.unit||'',qty:numFmt(l?.qty||0),price:numFmt(l?.price||0),vatPercent:vatRate(l?.vatPercent)};
    return {...resolved,vatAmount:lineVatAmount(resolved),amountAfterTax:lineAmountAfterVat(resolved)};
  };
  const buildForm=po=>po?{...po,nccId:po.nccId||'',nccName:po.nccName||'',orderDate:toIsoDate(po.orderDate)||isoDate(),lines:(po.lines||[]).length?(po.lines||[]).map(resolveLine):[emptyLine()]}:{nccId:'',nccName:'',orderDate:isoDate(),lines:[emptyLine()]};
  const [form,sf2]=useState(buildForm(null));
  const s2=(k,v)=>sf2(p=>({...p,[k]:v}));
  const setNcc=id=>{const n=nccs.find(x=>x.id===id);sf2(p=>({...p,nccId:id,nccName:n?n.name:''}));};
  const allItems=itemCatalog.map(m=>({id:itemPrefix+m.id,code:m.code||m.id||'',name:m.name||'',unit:m.unit,goodsGroup:isGoods?String(m.goodsGroup||'').trim():'',price:numFmt(m.purchasePrice||m.price||0)})).sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'vi'));
  const upd=(id,data)=>sf2(p=>({...p,lines:p.lines.map(l=>l.id===id?data:l)}));
  const addLine=()=>sf2(p=>({...p,lines:[...(p.lines||[]),emptyLine()]}));
  const delLine=id=>sf2(p=>{
    const next=(p.lines||[]).filter(l=>l.id!==id);
    return {...p,lines:next.length?next:[emptyLine()]};
  });
  const openAdd=()=>{se(null);sf2(buildForm(null));sm('f');};
  const openEdit=o=>{se(o);sf2(buildForm(o));sm('f');};
  const syncNccFromPurchases=()=>{
    const seen=new Set();
    const mapped=(purchases||[]).map(p=>({
      id:p.nccId||('NCC'+uid()),
      code:p.nccCode||p.nccId||'',
      name:p.nccName||'',
      taxCode:p.nccTaxCode||'',
      phone:p.nccPhone||'',
      email:p.nccEmail||'',
      contact:p.nccContact||'',
      address:p.nccAddress||'',
      note:p.nccNote||''
    })).filter(x=>x.name&&!seen.has((x.code||x.name).toLowerCase())&&(seen.add((x.code||x.name).toLowerCase()),true));
    if(!mapped.length){window.showToast('Không có NCC mới để cập nhật.','warn');return;}
    setNCCs(prev=>{
      const next=[...prev];
      mapped.forEach(n=>{
        const i=next.findIndex(x=>(n.code&&x.code===n.code)||String(x.name||'').toLowerCase()===String(n.name||'').toLowerCase());
        if(i>=0) next[i]={...next[i],...n,id:next[i].id};
        else next.push({...n,id:n.id||('NCC'+uid())});
      });
      return next;
    });
    window.showToast('Đã cập nhật NCC từ đơn mua','success');
  };
  const importRows=rows=>{
    const mapped=(rows||[]).map(r=>{
      const nccName=r['NCC']||r['Nhà cung cấp']||r['nccName']||r['ncc']||'';
      const itemName=r['Vật tư']||r['Hàng hóa']||r['Sản phẩm']||r['Mặt hàng']||r['itemName']||r['item']||'';
      const itemMatch=itemCatalog.find(m=>String(m.name||'').trim().toLowerCase()===String(itemName||'').trim().toLowerCase()||String(m.code||'').trim().toLowerCase()===String(itemName||'').trim().toLowerCase());
      const qty=numFmt(r['Số lượng']||r['itemQty']||r['qty']||0);
      const price=numMoney(r['Đơn giá']||r['itemPrice']||r['price']||0);
      const total=numMoney(r['Thành tiền']||r['itemTotal']||r['total']||qty*price);
      const vatPercent=vatRate(r['VAT (%)']||r['VAT']||r['Thuế suất VAT']||r['vatPercent']||0);
      const vatAmount=numMoney(r['Tiền VAT']||r['vatAmount']||Math.round(total*vatPercent/100));
      const amountAfterTax=numMoney(r['Thành tiền VAT']||r['Thành tiền sau VAT']||r['Thành tiền sau thuế']||r['amountAfterTax']||(total+vatAmount));
      const orderDate=r['Ngày nhập']||r['Ngày đặt']||r['orderDate']||r['date']||'';
      const statusRaw=String(r['Trạng thái']||r['status']||'').toLowerCase();
      const payRaw=String(r['Thanh toán']||r['paymentStatus']||'').toLowerCase();
      return {
        id:(isGoods?'DMHH':'DM')+uid(),
        status:statusRaw.includes('đã nhận')?'received':statusRaw.includes('đã đặt')?'ordered':statusRaw.includes('hủy')?'cancelled':'draft',
        paymentStatus:payRaw.includes('đã')||payRaw.includes('paid')?'paid':payRaw.includes('một phần')?'partial':'unpaid',
        nccId:(nccs||[]).find(n=>String(n.name||'').toLowerCase()===String(nccName).toLowerCase())?.id||'',
        nccName,
        orderDate,
        deliveryDate:r['Hạn giao']||r['deliveryDate']||'',
        receivedDate:r['Ngày nhận']||r['receivedDate']||'',
        invoiceNo:r['Số hóa đơn']||r['invoiceNo']||'',
        note:r['Ghi chú đơn']||r['note']||'',
        lines:[{id:uid(),itemId:itemMatch?(itemPrefix+itemMatch.id):'',name:itemMatch?itemMatch.name:itemName,unit:r['ĐVT']||r['itemUnit']||itemMatch?.unit||'',qty,price,vatPercent,vatAmount,amountAfterTax,note:r['Ghi chú dòng']||r['lineNote']||''}],
        createdAt:fmtDT(),
        createdBy:cu.name,
        createdById:String(cu.id||''),
        updatedAt:fmtDT(),
        updatedBy:cu.name,
        history:[{id:'LS'+uid(),at:fmtDT(),atIso:new Date().toISOString(),by:cu.name,byId:String(cu.id||''),action:'Nhập từ Excel',changes:['NCC: '+(nccName||'—'),(itemMatch?itemMatch.name:itemName)+': '+qty+' × '+price+'đ']}]
      };
    }).filter(x=>x.nccName||x.lines[0].name||x.orderDate);
    if(!mapped.length){window.showToast('File chưa có dòng đơn mua hợp lệ.','warn');return;}
    setPurchases(prev=>[...mapped,...prev]);
    window.showToast('Đã nhập '+mapped.length+' đơn mua','success');
  };
  const total=(form.lines||[]).reduce((sum,l)=>sum+lineSubtotal(l),0);
  const totalAfterVat=(form.lines||[]).reduce((sum,l)=>sum+lineAmountAfterVat(l),0);
  const paymentOrder=isGoods?(purchases||[]).find(order=>order.id===paymentOrderId):null;
  const paymentSummary=paymentOrder?goodsPurchasePaymentSummary(paymentOrder):null;
  const openPaymentOrder=order=>{setPaymentOrderId(order.id);setPaymentEditId('');setPaymentForm({date:isoDate(),amount:'',method:'bank',reference:'',note:''});sm('payment');};
  const editPayment=payment=>{setPaymentEditId(payment.id);setPaymentForm({date:toIsoDate(payment.date)||isoDate(),amount:String(payment.amount||''),method:payment.method||'bank',reference:payment.reference||'',note:payment.note||''});};
  const savePayment=()=>{
    if(!paymentOrder||!paymentSummary?.eligible){window.showToast('Chỉ lập phiếu chi khi đã nhận hàng hoặc có số hóa đơn.','warn');return;}
    const amount=Number(paymentForm.amount);
    const original=goodsPurchaseConfirmedPayments(paymentOrder).find(x=>x.id===paymentEditId);
    if(paymentEditId&&!original){window.showToast('Phiếu chi đã thay đổi; vui lòng tải lại đơn.','warn');return;}
    const available=paymentSummary.remaining+(Number(original?.amount)||0);
    if(!paymentForm.date||!Number.isSafeInteger(amount)||amount<=0||amount>available){window.showToast('Số tiền phải là số nguyên dương và không vượt công nợ còn lại.','warn');return;}
    const now=fmtDT();
    const payment={id:paymentEditId||('PCNCC'+uid()),date:paymentForm.date,amount,method:paymentForm.method==='cash'?'cash':'bank',reference:String(paymentForm.reference||'').trim(),note:String(paymentForm.note||'').trim(),status:'confirmed',updatedAt:now,updatedBy:cu.name};
    setPurchases(prev=>prev.map(order=>{
      if(order.id!==paymentOrder.id)return order;
      const old=order.supplierPayments||[];
      const next=paymentEditId?old.map(x=>x.id===paymentEditId?{...x,...payment,history:[...(x.history||[]),{at:now,by:cu.name,action:'edit',previous:{date:x.date,amount:x.amount,method:x.method,reference:x.reference,note:x.note}}]}:x):[...old,{...payment,createdAt:now,createdBy:cu.name,history:[{at:now,by:cu.name,action:'create'}]}];
      return {...order,supplierPayments:next,updatedAt:now,updatedBy:cu.name};
    }));
    setPaymentEditId('');setPaymentForm({date:isoDate(),amount:'',method:'bank',reference:'',note:''});
    window.showToast('Đã lưu phiếu chi nhà cung cấp.','success');
  };
  const voidPayment=payment=>{
    window.scfConfirm('Hủy phiếu chi '+payment.id+'? Giao dịch sẽ được giữ lại trong lịch sử nhưng không tính đã thanh toán.','Hủy phiếu chi',true).then(ok=>{
      if(!ok)return;
      const reason=window.prompt('Lý do hủy phiếu chi:');
      if(!String(reason||'').trim()){window.showToast('Cần ghi lý do hủy.','warn');return;}
      const now=fmtDT();
      setPurchases(prev=>prev.map(order=>order.id!==paymentOrderId?order:{...order,supplierPayments:(order.supplierPayments||[]).map(x=>x.id!==payment.id?x:{...x,status:'void',voidedAt:now,voidedBy:cu.name,voidReason:reason.trim(),history:[...(x.history||[]),{at:now,by:cu.name,action:'void',reason:reason.trim()}]}),updatedAt:now,updatedBy:cu.name}));
      setPaymentEditId('');window.showToast('Đã hủy phiếu chi.','success');
    });
  };
  // V1055: lịch sử nhập / sửa đơn mua (ai tạo, ai sửa, sửa gì).
  const purchaseStatusText=v=>({draft:'Nháp',ordered:'Đã đặt',received:'Đã nhận',cancelled:'Đã hủy'}[v]||v||'—');
  const purchaseLineText=l=>(l.name||'—')+': '+(Number(l.qty)||0).toLocaleString('vi-VN')+(l.unit?' '+l.unit:'')+' × '+(Number(l.price)||0).toLocaleString('vi-VN')+'đ'+(vatRate(l.vatPercent)?' · VAT '+vatRate(l.vatPercent)+'%':'');
  const purchaseChanges=(before,after)=>{
    const out=[],d=v=>fmtPurchaseDate(v)||'—',field=(label,a,b,fmt=x=>String(x||'—'))=>{if(String(a||'')!==String(b||''))out.push(label+': '+fmt(a)+' → '+fmt(b));};
    field('NCC',before.nccName,after.nccName);field('Ngày nhập',toIsoDate(before.orderDate),toIsoDate(after.orderDate),d);
    field('Trạng thái',before.status,after.status,purchaseStatusText);field('Ngày nhận',toIsoDate(before.receivedDate),toIsoDate(after.receivedDate),d);
    field('Giờ nhận',before.receivedTime,after.receivedTime);field('Số hóa đơn',before.invoiceNo,after.invoiceNo);field('Ghi chú',before.note,after.note);
    const key=l=>String(l.id||''),old=new Map((before.lines||[]).map(l=>[key(l),l]));
    (after.lines||[]).forEach(l=>{const o=old.get(key(l));if(!o){out.push('Thêm: '+purchaseLineText(l));return;}old.delete(key(l));const a=purchaseLineText(o),b=purchaseLineText(l);if(a!==b)out.push('Sửa: '+a+' → '+b);});
    old.forEach(l=>out.push('Bỏ: '+purchaseLineText(l)));
    return out;
  };
  const purchaseHistoryEntry=(action,changes)=>({id:'LS'+uid(),at:fmtDT(),atIso:new Date().toISOString(),by:cu.name,byId:String(cu.id||''),action,changes});
  const saveForm=()=>{
    if(!form.nccId){window.showToast('Chọn NCC!','warn');return;}
    const cleanLines=(form.lines||[]).map(l=>{
      const clean={...l,qty:numFmt(l.qty||0),price:numFmt(l.price||0),vatPercent:vatRate(l.vatPercent)};
      return {...clean,vatAmount:lineVatAmount(clean),amountAfterTax:lineAmountAfterVat(clean)};
    }).filter(l=>l.itemId&&l.name&&l.qty>0);
    if(!cleanLines.length){window.showToast('Nhập ít nhất 1 dòng '+itemLabelLower+' hợp lệ.','warn');return;}
    // V877: giờ nhận không bắt buộc (để trống tạm tính 00:00 của ngày nhận).
    if(isGoods&&form.status==='received'&&!toIsoDate(form.receivedDate)){window.showToast('Đơn đã nhận cần ngày nhận hàng để tính kho 9h.','warn');return;}
    const data={...form,orderDate:toIsoDate(form.orderDate)||isoDate(),lines:cleanLines,updatedBy:cu.name,updatedAt:fmtDT()};
    if(isGoods&&edit){
      const paid=goodsPurchasePaymentSummary(edit).paid;
      const newTotal=goodsPurchaseTotal(data);
      if(paid>0&&(data.nccId!==edit.nccId||!goodsPurchaseIsPayable(data)||newTotal<paid)){
        window.showToast('Đơn đã có phiếu chi: không đổi NCC, bỏ xác nhận nhận hàng/hóa đơn hoặc giảm tổng tiền dưới số đã trả.','warn');return;
      }
    }
    if(edit){
      const changes=purchaseChanges(edit,data);
      // V1057: đơn mua tự động đã được người sửa → khóa, máy chủ không tự đổi số lượng nữa.
      const lock=edit.autoSource==='sales_order'&&changes.length&&!edit.autoLocked;
      setPurchases(p=>p.map(x=>x.id===edit.id?{...x,...data,...(lock?{autoLocked:true}:{}),history:[...(x.history||[]),...(changes.length?[purchaseHistoryEntry('Sửa đơn',lock?[...changes,'Đơn tự động → chuyển sang sửa tay (không tự đổi nữa)']:changes)]:[])]}:x));
    }else{
      const id=(isGoods?'DMHH':'DM')+String(seq++).toString().padStart(4,'0');
      setPurchases(p=>[...p,{...data,status:data.status||'draft',id,createdAt:fmtDT(),createdBy:cu.name,createdById:String(cu.id||''),history:[purchaseHistoryEntry('Tạo đơn',[('NCC: '+(data.nccName||'—')),...data.lines.map(purchaseLineText)])]}]);
    }
    sm(null);se(null);
  };
  const del=id=>{if(isGoods&&(purchases.find(x=>x.id===id)?.supplierPayments||[]).length){window.showToast('Không thể xóa đơn đã có lịch sử phiếu chi.','warn');return;}
    // V1057: đơn mua tự động không xóa hẳn (máy chủ sẽ tạo lại) → chuyển Đã hủy + khóa, giữ lịch sử.
    if(purchases.find(x=>x.id===id)?.autoSource==='sales_order'){window.scfConfirm('Hủy đơn mua tự động này? Đơn sẽ chuyển Đã hủy và không tự tạo lại cho đơn bán này.','Hủy đơn mua tự động',true).then(ok=>{if(ok){setPurchases(p=>p.map(x=>x.id===id?{...x,status:'cancelled',autoLocked:true,autoCancelled:false,updatedAt:fmtDT(),updatedBy:cu.name,history:[...(x.history||[]),purchaseHistoryEntry('Hủy đơn',['Người dùng hủy đơn mua tự động'])]}:x));window.showToast('Đã hủy đơn mua tự động','success');}});return;}window.scfConfirm('Bạn có chắc muốn xóa đơn mua này?','Xóa đơn mua',true).then(ok=>{if(ok){setPurchases(p=>p.filter(x=>x.id!==id));window.showToast('Đã xóa đơn mua','success');}});};
  const normalizeFilterText=value=>String(value||'').trim().toLowerCase();
  const nccOptions=[...new Set([...(nccs||[]).map(n=>n.name),...(purchases||[]).map(p=>p.nccName)].filter(Boolean))].sort((a,b)=>String(a).localeCompare(String(b),'vi'));
  const list=purchases
    .filter(x=>{
      if(q&&!(String(x.nccName||'').toLowerCase().includes(q.toLowerCase())||String(x.id||'').toLowerCase().includes(q.toLowerCase())||String(x.invoiceNo||'').toLowerCase().includes(q.toLowerCase()))) return false;
      const dateIso=toIsoDate(x.orderDate||x.createdAt||x.updatedAt)||'';
      if(filterDay&&dateIso!==filterDay)return false;
      if(filterMonth&&!dateIso.startsWith(filterMonth))return false;
      if(filterNcc&&normalizeFilterText(x.nccName)!==normalizeFilterText(filterNcc))return false;
      return true;
    })
    .slice()
    .sort((a,b)=>{
      const da=parseAnyDate(a.orderDate||a.createdAt||a.updatedAt);
      const db=parseAnyDate(b.orderDate||b.createdAt||b.updatedAt);
      const ta=da?da.getTime():0;
      const tb=db?db.getTime():0;
      if(tb!==ta) return tb-ta;
      return String(b.id||'').localeCompare(String(a.id||''),'vi',{numeric:true});
    });
  const goodsDebtTotals=isGoods?list.reduce((result,order)=>{
    const summary=goodsPurchasePaymentSummary(order);
    if(summary.eligible){result.payable+=summary.total;result.paid+=summary.paid;result.remaining+=summary.remaining;}
    return result;
  },{payable:0,paid:0,remaining:0}):null;
  const exportRows=list.flatMap(p=>(p.lines||[]).map(l=>({...p,itemName:l.name,itemUnit:l.unit,itemQty:l.qty,itemPrice:l.price,itemTotal:lineSubtotal(l),itemVatPercent:vatRate(l.vatPercent),itemVatAmount:lineVatAmount(l),itemAmountAfterTax:lineAmountAfterVat(l)})));
  const tableRows=list.flatMap(o=>(o.lines&&o.lines.length?o.lines:[emptyLine()]).map((line,idx)=>({
    rowKey:o.id+'_'+(line.id||idx),
    id:o.id,
    orderDate:o.orderDate,
    nccName:o.nccName,
    lineName:line.name||'—',
    lineQty:line.qty??0,
    linePrice:line.price||0,
    lineTotal:lineSubtotal(line),
    lineVatPercent:vatRate(line.vatPercent),
    lineAmountAfterTax:lineAmountAfterVat(line),
    isFirst:idx===0,
    rowCount:(o.lines||[]).length||1,
    source:o
  })));
  const goodsTabs=()=>h('div',{className:'goods-inventory-toolbar'},h('button',{className:!goodsInventoryView?'bp':'',onClick:()=>setGoodsInventoryView(false)},'Đơn mua hàng'),h('button',{className:goodsInventoryView===true?'bp':'',onClick:()=>setGoodsInventoryView(true)},'Nhập – xuất – tồn'),h('button',{className:goodsInventoryView==='tracking'?'bp':'',onClick:()=>setGoodsInventoryView('tracking')},'DS HH theo dõi Nhập – Xuất – Tồn'));
  if(isGoods&&goodsInventoryView)return h('div',null,goodsTabs(),goodsInventoryView==='tracking'?h(GoodsInventoryTracking,{currentUser:cu,onBack:()=>setGoodsInventoryView(true)}):h(GoodsInventoryTab,{currentUser:cu,onTracking:()=>setGoodsInventoryView('tracking')}));
  return h('div',null,
    isGoods&&goodsTabs(),
    h('div',{className:'ptitle'},h('i',{className:'ti '+(isGoods?'ti-packages':'ti-shopping-cart'),style:{fontSize:20}}),orderTitle),
    h('div',{style:{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'1rem',flexWrap:'wrap',gap:8}},
      h('div',{style:{fontSize:12,color:'var(--tx2)'}},'Hiển thị đơn mới lên trên, có thể xem nhanh trên điện thoại theo từng thẻ.'),
      h('div',{style:{display:'flex',gap:6,flexWrap:'wrap'}},
        h('button',{onClick:()=>setPage(isGoods?'nccgoods':'nccs'),style:{fontSize:12,padding:'6px 12px'}},h('i',{className:'ti ti-building-store',style:{fontSize:14}}),isGoods?'Nhà CC Hàng hóa':'Nhà CC NVL'),
        h('button',{onClick:syncNccFromPurchases,style:{fontSize:12,padding:'6px 12px'}},h('i',{className:'ti ti-refresh',style:{fontSize:14}}),'Cập nhật NCC'),
        h(ImportBtn,{onFile:importRows}),
        h(ExportBtn,{onClick:()=>xlsxExport(exportRows,[['orderDate','Ngày nhập'],['nccName','NCC'],['itemName',itemLabel],['itemQty','Số lượng'],['itemPrice','Đơn giá'],['itemTotal','Thành tiền'],['itemVatPercent','VAT (%)'],['itemVatAmount','Tiền VAT'],['itemAmountAfterTax','Thành tiền VAT']],isGoods?'Don_mua_hang_hang_hoa':'Don_mua_hang_NVL')}),
        h(AddBtn,{onClick:openAdd,label:'Tạo đơn mua'})
      ),
      h('div',{style:{fontSize:12,color:'var(--tx2)',fontWeight:500}},'Hiển thị: '+list.length+' đơn')
    ),
    h('div',{className:'card',style:{marginBottom:'1rem',padding:'12px 14px'}},
      h('div',{className:'responsive-filter-grid',style:{gridTemplateColumns:'1.35fr repeat(3,minmax(150px,1fr)) auto'}},
        h(F,{label:'Tìm nhanh'},h(SearchBar,{value:q,onChange:sq,placeholder:'Mã đơn, NCC, hóa đơn...'})),
        h(F,{label:'Theo ngày'},h('input',{type:'date',value:filterDay,onChange:e=>{setFilterDay(e.target.value);if(e.target.value)setFilterMonth('');}})),
        h(F,{label:'Theo tháng'},h('input',{type:'month',value:filterMonth,onChange:e=>{setFilterMonth(e.target.value);if(e.target.value)setFilterDay('');}})),
        h(F,{label:'Nhà cung cấp'},h('select',{value:filterNcc,onChange:e=>setFilterNcc(e.target.value)},h('option',{value:''},'Tất cả NCC'),nccOptions.map(name=>h('option',{key:name,value:name},name)))),
        h('button',{type:'button',onClick:()=>{sq('');setFilterDay('');setFilterMonth('');setFilterNcc('');},style:{height:38,alignSelf:'end'}},h('i',{className:'ti ti-filter-off',style:{fontSize:14}}),'Xóa lọc')
      )
    ),
    isGoods&&h(GoodsAutoPurchasePanel,{goods:itemCatalog.map(p=>({id:String(p.id),name:p.name||'',unit:p.unit||''})).sort((a,b)=>a.name.localeCompare(b.name,'vi')),nccs}),
    isGoods&&h('div',{className:'g3',style:{marginBottom:'1rem'}},
      h('div',{className:'card'},'Phải trả theo đơn đã nhận / có hóa đơn',h('div',{style:{fontSize:18,fontWeight:700}},goodsDebtTotals.payable.toLocaleString('vi-VN')+'đ')),
      h('div',{className:'card'},'Đã chi có phiếu',h('div',{style:{fontSize:18,fontWeight:700}},goodsDebtTotals.paid.toLocaleString('vi-VN')+'đ')),
      h('div',{className:'card'},'Còn phải trả',h('div',{style:{fontSize:18,fontWeight:700,color:'var(--pri)'}},goodsDebtTotals.remaining.toLocaleString('vi-VN')+'đ'))
    ),
    h('div',{className:'mobile-only mobile-card-list'},
      list.length?list.map(o=>{
        const lines=(o.lines&&o.lines.length?o.lines:[emptyLine()]);
        const totalAmount=lines.reduce((s,l)=>s+lineAmountAfterVat(l),0);
        return h('div',{key:'m_'+o.id,className:'mobile-data-card'},
          h('div',{className:'mobile-data-head'},
            h('div',null,
              h('div',{className:'mobile-data-title'},o.nccName||'—',o.autoSource==='sales_order'&&(x=>h('span',{title:'Đơn mua tự động từ đơn bán'+(x.autoFromPoint?' '+x.autoFromPoint:''),style:{marginLeft:6,fontSize:10.5,padding:'1px 6px',borderRadius:8,background:x.autoLocked?'#fff3e0':'#e8f5ee',color:x.autoLocked?'#9a5b00':'#1e6b47',fontWeight:700,verticalAlign:'middle'}},x.autoLocked?'TỰ ĐỘNG · ĐÃ SỬA':'TỰ ĐỘNG'))(o)),
              h('div',{className:'mobile-data-sub'},o.id||'—')
            ),
            h('div',{className:'mobile-data-sub'},fmtPurchaseDate(o.orderDate))
          ),
          h('div',{className:'mobile-data-grid'},
            h('div',{className:'mobile-data-item'},h('b',null,'Số dòng '+(isGoods?'hàng hóa':'NVL')),h('span',null,String(lines.length))),
            h('div',{className:'mobile-data-item'},h('b',null,'Tổng tiền VAT'),h('span',null,totalAmount.toLocaleString('vi-VN')+'đ')),
            isGoods&&h('div',{className:'mobile-data-item'},h('b',null,'Công nợ còn lại'),h('span',null,goodsPurchasePaymentSummary(o).eligible?goodsPurchasePaymentSummary(o).remaining.toLocaleString('vi-VN')+'đ':'Chưa phát sinh'))
          ),
          h('div',{style:{display:'grid',gap:6}},
            lines.map((line,idx)=>h('div',{key:o.id+'_'+(line.id||idx),style:{padding:'8px 10px',border:'1px solid var(--bd)',borderRadius:10,background:'#fff'}},
              h('div',{style:{fontWeight:600,fontSize:13}},line.name||'—'),
              h('div',{className:'mobile-data-sub'},'SL: '+((Number(line.qty)||0).toLocaleString('vi-VN'))+' | Đơn giá: '+((Number(line.price)||0).toLocaleString('vi-VN'))+'đ | VAT: '+vatRate(line.vatPercent)+'%')
            ))
          ),
          h('div',{className:'mobile-data-actions'},
            isGoods&&h('button',{className:'bi',title:'Công nợ & phiếu chi',onClick:()=>openPaymentOrder(o)},h('i',{className:'ti ti-receipt-2',style:{fontSize:16}})),
            h('button',{className:'bi',title:'Lịch sử nhập / sửa đơn','aria-label':'Lịch sử đơn '+o.id,onClick:()=>setHistoryOrderId(o.id)},h('i',{className:'ti ti-history',style:{fontSize:15}})),
            h('button',{className:'bi',onClick:()=>openEdit(o)},h('i',{className:'ti ti-edit',style:{fontSize:15}})),
            h('button',{className:'bi',onClick:()=>del(o.id),style:{color:'#A32D2D'}},h('i',{className:'ti ti-trash',style:{fontSize:15}}))
          )
        );
      }):h('div',{className:'card',style:{textAlign:'center',color:'var(--tx2)'}},'Chưa có đơn mua hàng nào.')
    ),
    h('div',{className:'tw desktop-only',style:{maxHeight:'calc(100vh - 250px)',overflow:'auto'}},h('table',null,
      h('thead',null,h('tr',null,...['Ngày nhập','NCC',itemLabel,'Số lượng','Đơn giá','Thành tiền','VAT (%)','Thành tiền VAT',...(isGoods?['Công nợ']:[]),''].map(c=>h('th',{key:c,style:{position:'sticky',top:0,zIndex:3,background:'var(--bg2)',boxShadow:'0 1px 0 var(--bd)'}},c)))),
      h('tbody',null,tableRows.length?tableRows.map(r=>h('tr',{key:r.rowKey},
        r.isFirst&&h('td',{rowSpan:r.rowCount},fmtPurchaseDate(r.orderDate)),
        r.isFirst&&h('td',{rowSpan:r.rowCount},h('div',{style:{fontWeight:500}},r.nccName||'—',r.source?.autoSource==='sales_order'&&(x=>h('span',{title:'Đơn mua tự động từ đơn bán'+(x.autoFromPoint?' '+x.autoFromPoint:''),style:{marginLeft:6,fontSize:10.5,padding:'1px 6px',borderRadius:8,background:x.autoLocked?'#fff3e0':'#e8f5ee',color:x.autoLocked?'#9a5b00':'#1e6b47',fontWeight:700,verticalAlign:'middle'}},x.autoLocked?'TỰ ĐỘNG · ĐÃ SỬA':'TỰ ĐỘNG'))(r.source))),
        h('td',null,r.lineName),
        h('td',null,(Number(r.lineQty)||0).toLocaleString('vi-VN')),
        h('td',null,(Number(r.linePrice)||0).toLocaleString('vi-VN')+'đ'),
        h('td',null,r.lineTotal.toLocaleString('vi-VN')+'đ'),
        h('td',null,r.lineVatPercent+'%'),
        h('td',null,h('span',{style:{fontWeight:500,color:'var(--pri)'}},r.lineAmountAfterTax.toLocaleString('vi-VN')+'đ')),
        isGoods&&r.isFirst&&h('td',{rowSpan:r.rowCount},goodsPurchasePaymentSummary(r.source).eligible?h('b',null,goodsPurchasePaymentSummary(r.source).remaining.toLocaleString('vi-VN')+'đ'):'Chưa phát sinh'),
        r.isFirst&&h('td',{rowSpan:r.rowCount},h('div',{style:{display:'flex',gap:2}},
          isGoods&&h('button',{className:'bi',title:'Công nợ & phiếu chi',onClick:()=>openPaymentOrder(r.source)},h('i',{className:'ti ti-receipt-2',style:{fontSize:15}})),
          h('button',{className:'bi',title:'Lịch sử nhập / sửa đơn','aria-label':'Lịch sử đơn '+r.id,onClick:()=>setHistoryOrderId(r.id)},h('i',{className:'ti ti-history',style:{fontSize:15}})),
          h('button',{className:'bi',onClick:()=>openEdit(r.source)},h('i',{className:'ti ti-edit',style:{fontSize:15}})),
          h('button',{className:'bi',onClick:()=>del(r.id),style:{color:'#A32D2D'}},h('i',{className:'ti ti-trash',style:{fontSize:15}}))
        ))
      )):h('tr',null,h('td',{colSpan:isGoods?10:9,className:'empty-st'},'Chưa có đơn mua hàng nào.')))
    )),
    modal==='f'&&h(Modal,{title:edit?'Sửa '+orderTitle:'Tạo '+orderTitle.toLowerCase(),lg:true,onClose:()=>{sm(null);se(null);}},
      h('div',{className:'g2'},
        h(F,{label:'Nhà cung cấp *'},h('select',{value:form.nccId,onChange:e=>setNcc(e.target.value)},h('option',{value:''},'— Chọn NCC —'),nccs.map(n=>h('option',{key:n.id,value:n.id},n.name)))),
        h(F,{label:'Ngày nhập'},h('input',{type:'date',value:toIsoDate(form.orderDate),onChange:e=>s2('orderDate',e.target.value)}))
      ),
      isGoods&&h('div',{className:'g2',style:{marginTop:10}},
        h(F,{label:'Trạng thái nhận hàng'},h('select',{value:form.status||'draft',onChange:e=>{const value=e.target.value;s2('status',value);if(isGoods&&value==='received'&&!toIsoDate(form.receivedDate))s2('receivedDate',toIsoDate(form.orderDate)||isoDate());}},h('option',{value:'draft'},'Nháp'),h('option',{value:'ordered'},'Đã đặt'),h('option',{value:'received'},'Đã nhận'),h('option',{value:'cancelled'},'Đã hủy'))),
        h(F,{label:'Ngày nhận hàng'},h('input',{type:'date',value:toIsoDate(form.receivedDate)||'',onChange:e=>s2('receivedDate',e.target.value)})),
        isGoods&&h(F,{label:'Giờ nhận hàng (không bắt buộc)'},h('input',{type:'time',value:form.receivedTime||'',onChange:e=>s2('receivedTime',e.target.value)})),
        h(F,{label:'Số hóa đơn'},h('input',{value:form.invoiceNo||'',onChange:e=>s2('invoiceNo',e.target.value),placeholder:'Nếu đã có hóa đơn'}))
      ),
      h('hr',{className:'divider'}),
      h('div',{style:{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}},
        h('div',{style:{fontWeight:500,fontSize:13,color:'var(--pri3)'}},'Chi tiết '+itemLabelLower),
        total>0&&h('div',{style:{fontWeight:600,color:'var(--pri)',fontSize:14}},'Tổng: '+total.toLocaleString('vi-VN')+'đ · Sau VAT: '+totalAfterVat.toLocaleString('vi-VN')+'đ')
      ),
      h('div',{className:'po-line-head'},[itemLabel,'Số lượng','Đơn giá','Thành tiền','VAT (%)','Thành tiền VAT',''].map(c=>h('span',{key:c,style:{fontSize:11,color:'var(--tx2)',fontWeight:500}},c))),
      h('div',null,(form.lines||[]).map((line,idx)=>{
        const lineTotal=lineSubtotal(line);
        const amountAfterVat=lineAmountAfterVat(line);
        return h('div',{key:line.id,className:'po-line-row'},
          h(PurchaseItemPicker,{items:allItems,value:line.itemId,isGoods,onChange:itemId=>{const it=allItems.find(x=>x.id===itemId)||{};upd(line.id,{...line,itemId:itemId||'',name:it.name||'',unit:it.unit||'',price:it.price||0});}}),
          h('input',{type:'text',inputMode:'decimal',value:formatQty(line.qty),onChange:e=>upd(line.id,{...line,qty:parseQty(e.target.value)}),style:{fontSize:13},placeholder:'Số lượng',title:'Số lượng'}),
          h(NumInput,{value:line.price,onChange:v=>upd(line.id,{...line,price:v}),style:{fontSize:13},placeholder:'Đơn giá',title:'Đơn giá'}),
          h('input',{value:lineTotal.toLocaleString('vi-VN'),readOnly:true,style:{fontSize:13,background:'var(--bg2)',cursor:'default',fontWeight:600},placeholder:'Thành tiền',title:'Thành tiền'}),
          h('input',{type:'number',min:0,max:100,step:'0.1',value:vatRate(line.vatPercent),onChange:e=>upd(line.id,{...line,vatPercent:vatRate(e.target.value)}),style:{fontSize:13},placeholder:'VAT %',title:'VAT (%)'}),
          h('input',{value:amountAfterVat.toLocaleString('vi-VN'),readOnly:true,style:{fontSize:13,background:'var(--bg2)',cursor:'default',fontWeight:600,color:'var(--pri)'},placeholder:'Thành tiền VAT',title:'Thành tiền đã gồm VAT'}),
          h('div',{style:{display:'flex',justifyContent:'center'}},
            h('button',{className:idx===0?'bp':'bdel',type:'button',onClick:()=>idx===0?addLine():delLine(line.id),style:idx===0?{padding:'7px 10px'}:{}},
              h('i',{className:'ti '+(idx===0?'ti-plus':'ti-trash'),style:{fontSize:14}}),
              idx===0?'Thêm':''
            )
          )
        );
      })),
      h('div',{style:{fontSize:12,color:'var(--tx2)',marginBottom:8}},'Một đơn có thể có nhiều dòng '+itemLabelLower+'.'),
      h(Row,null,h('button',{onClick:()=>{sm(null);se(null);}},'Hủy'),h('button',{className:'bp',onClick:saveForm,style:{padding:'8px 20px'}},h('i',{className:'ti ti-device-floppy',style:{fontSize:14}}),'Lưu đơn mua'))
    ),
    (()=>{const order=historyOrderId&&(purchases||[]).find(x=>x.id===historyOrderId);if(!order)return null;
      const entries=[...(order.history||[])].reverse();
      const fallback=[order.updatedAt&&(String(order.updatedBy||'')!==String(order.createdBy||'')||String(order.updatedAt).slice(0,10)!==String(order.createdAt||'').slice(0,10))?{id:'u',at:order.updatedAt,by:order.updatedBy,action:'Sửa gần nhất',changes:[]}:null,(order.createdBy||order.createdAt)?{id:'c',at:order.createdAt,by:order.createdBy,action:'Tạo đơn',changes:[]}:null].filter(Boolean);
      const shown=entries.length?entries:fallback;
      return h(Modal,{title:'Lịch sử đơn mua · '+order.id,onClose:()=>setHistoryOrderId('')},
        h('div',{style:{fontSize:13,color:'var(--tx2)',marginBottom:10}},(order.nccName||'—')+' · Ngày nhập '+(fmtPurchaseDate(order.orderDate)||'—')),
        !entries.length&&h('div',{style:{fontSize:12,color:'var(--tx2)',marginBottom:8}},'Đơn tạo trước bản V1055 nên chỉ có người tạo / người sửa gần nhất.'),
        shown.length?h('div',{style:{display:'grid',gap:8}},shown.map(item=>h('div',{key:item.id||item.at,style:{border:'1px solid var(--bd)',borderRadius:8,padding:'8px 10px',background:'#fff'}},
          h('div',{style:{display:'flex',justifyContent:'space-between',gap:8,flexWrap:'wrap'}},h('b',null,item.action||'Cập nhật'),h('span',{style:{fontSize:12,color:'var(--tx2)'}},(item.at||'—')+' · '+(item.by||'—'))),
          (item.changes||[]).length>0&&h('ul',{style:{margin:'6px 0 0',paddingLeft:18,fontSize:12.5}},item.changes.map((c,i)=>h('li',{key:i},c)))))):h('div',{className:'empty-st'},'Chưa có lịch sử.'));
    })(),
    isGoods&&modal==='payment'&&paymentOrder&&h(Modal,{title:'Công nợ & thanh toán · '+paymentOrder.id,lg:true,onClose:()=>sm(null)},
      h('div',{style:{marginBottom:12}},h('b',null,paymentOrder.nccName||'—'),paymentOrder.invoiceNo?' · Hóa đơn '+paymentOrder.invoiceNo:'', ' · '+fmtPurchaseDate(paymentOrder.orderDate)),
      h('div',{className:'g3',style:{marginBottom:12}},
        h('div',{className:'card'},'Tổng sau VAT',h('div',{style:{fontWeight:700,fontSize:18}},paymentSummary.total.toLocaleString('vi-VN')+'đ')),
        h('div',{className:'card'},'Đã chi',h('div',{style:{fontWeight:700,fontSize:18}},paymentSummary.paid.toLocaleString('vi-VN')+'đ')),
        h('div',{className:'card'},'Còn nợ',h('div',{style:{fontWeight:700,fontSize:18,color:'var(--pri)'}},paymentSummary.remaining.toLocaleString('vi-VN')+'đ'))
      ),
      !paymentSummary.eligible&&h('div',{className:'finance-note',style:{marginBottom:12}},'Đơn nháp hoặc mới đặt chưa ghi nhận công nợ. Hãy xác nhận đã nhận hàng hoặc nhập số hóa đơn trước khi lập phiếu chi.'),
      paymentSummary.eligible&&h('div',{className:'card',style:{marginBottom:12}},
        h('div',{style:{fontWeight:700,marginBottom:10}},paymentEditId?'Sửa phiếu chi':'Lập phiếu chi'),
        h('div',{className:'g2'},
          h(F,{label:'Ngày chi *'},h('input',{type:'date',value:paymentForm.date,onChange:e=>setPaymentForm(p=>({...p,date:e.target.value}))})),
          h(F,{label:'Số tiền *'},h('input',{type:'number',min:1,max:paymentSummary.remaining+(Number(goodsPurchaseConfirmedPayments(paymentOrder).find(x=>x.id===paymentEditId)?.amount)||0),value:paymentForm.amount,onChange:e=>setPaymentForm(p=>({...p,amount:e.target.value})),placeholder:'Không vượt số còn nợ'})),
          h(F,{label:'Phương thức'},h('select',{value:paymentForm.method,onChange:e=>setPaymentForm(p=>({...p,method:e.target.value}))},h('option',{value:'bank'},'Chuyển khoản'),h('option',{value:'cash'},'Tiền mặt'))),
          h(F,{label:'Số chứng từ / tham chiếu'},h('input',{value:paymentForm.reference,onChange:e=>setPaymentForm(p=>({...p,reference:e.target.value}))})),
          h(F,{label:'Ghi chú'},h('input',{value:paymentForm.note,onChange:e=>setPaymentForm(p=>({...p,note:e.target.value}))}))
        ),
        h('div',{style:{display:'flex',gap:8,marginTop:10}},h('button',{className:'bp',onClick:savePayment,disabled:paymentSummary.remaining<=0&&!paymentEditId},paymentEditId?'Lưu sửa phiếu chi':'Lưu phiếu chi'),paymentEditId&&h('button',{onClick:()=>{setPaymentEditId('');setPaymentForm({date:isoDate(),amount:'',method:'bank',reference:'',note:''});}},'Hủy sửa'))
      ),
      h('div',{style:{fontWeight:700,marginBottom:8}},'Lịch sử phiếu chi'),
      h('div',{className:'tw'},
        h('table',null,
          h('thead',null,h('tr',null,...['Ngày','Mã phiếu','Số tiền','Phương thức','Người lập','Trạng thái',''].map(label=>h('th',{key:label},label)))),
          h('tbody',null,(paymentOrder.supplierPayments||[]).length
            ?(paymentOrder.supplierPayments||[]).map(payment=>h('tr',{key:payment.id},
              h('td',null,fmtPurchaseDate(payment.date)),
              h('td',null,payment.reference||payment.id),
              h('td',null,(Number(payment.amount)||0).toLocaleString('vi-VN')+'đ'),
              h('td',null,payment.method==='cash'?'Tiền mặt':'Chuyển khoản'),
              h('td',null,payment.createdBy||'—'),
              h('td',null,payment.status==='void'?'Đã hủy'+(payment.voidReason?' · '+payment.voidReason:''):'Đã xác nhận'),
              h('td',null,payment.status!=='void'&&h('div',{style:{display:'flex',gap:4}},
                h('button',{className:'bi',title:'Sửa',onClick:()=>editPayment(payment)},h('i',{className:'ti ti-edit'})),
                h('button',{className:'bi bdel',title:'Hủy phiếu',onClick:()=>voidPayment(payment)},h('i',{className:'ti ti-ban'}))
              ))
            ))
            :h('tr',null,h('td',{colSpan:7,className:'empty-st'},'Chưa có phiếu chi'))
          )
        )
      ),
      paymentOrder.paymentStatus&&paymentOrder.paymentStatus!=='unpaid'&&!(paymentOrder.supplierPayments||[]).length&&h('div',{className:'finance-note',style:{marginTop:10}},'Trạng thái thanh toán nhập từ dữ liệu cũ chưa có chứng từ và số tiền; chưa được tính là đã chi.')
    )
  );
}

/* --- Đơn mua xăng dầu --- */
function fuelPurchaseAmount(liters,price){
  return Math.round(Math.round(numFmt(liters||0)*1000)*numFmt(price||0)/1000);
}
function scfFuelIsDriver(employee){
  const role=String(employee?.role||'').trim().toLowerCase();
  return !['admin','administrator'].includes(role)&&(role==='driver'||employeeDepartmentIncludes(employee,'Lái xe'));
}
function scfFuelBelongsToBuyer(row,employee,employees){
  const id=String(employee?.id||'').trim(),buyerId=String(row?.buyerId||'').trim();
  if(!id)return false;
  if(buyerId)return buyerId===id;
  const name=value=>String(value||'').trim().toLowerCase().replace(/\s+/g,' ');
  const ownName=name(employee?.name);
  return !!ownName&&name(row?.buyerName)===ownName&&!(employees||[]).some(other=>String(other?.id||'').trim()!==id&&name(other?.name)===ownName);
}
function FuelSyncConflictNotice({currentUser,employees}={}){
  const read=()=>{
    const value=window.__SCF_FUEL_SYNC_CONFLICT;
    if(value?.owner!==String(window.__SCF_ACCESS_CONTEXT?.employeeId||''))return null;
    if(!scfFuelIsDriver(currentUser))return value;
    const conflicts=(value.conflicts||[]).filter(row=>(!row.local||scfFuelBelongsToBuyer(row.local,currentUser,employees))&&(!row.remote||scfFuelBelongsToBuyer(row.remote,currentUser,employees)));
    return conflicts.length?{...value,conflicts}:null;
  };
  const[conflict,setConflict]=useState(read),[open,setOpen]=useState(false),[choices,setChoices]=useState({}),[busy,setBusy]=useState(false);
  useEffect(()=>{const update=()=>{setConflict(read());setChoices({});};update();window.addEventListener('scf-fuel-sync-conflict',update);return()=>window.removeEventListener('scf-fuel-sync-conflict',update);},[currentUser,employees]);
  if(!conflict)return null;
  const fields=[['date','Ngày mua'],['vehicle','Xe'],['buyerName','Nhân viên đổ xăng'],['liters','Số lít'],['price','Giá/lít'],['amount','Thành tiền'],['note','Ghi chú'],['updatedAt','Sửa lúc'],['updatedBy','Người sửa']];
  const apply=async()=>{
    setBusy(true);
    try{const saved=await window.scfResolveFuelSyncConflict(choices);setOpen(false);if(saved?.every(Boolean))window.showToast('Đã đối chiếu và đồng bộ đơn xăng dầu.','success');else window.showToast('Lựa chọn đã được giữ. Kiểm tra trạng thái đồng bộ để biết kết quả gửi.','warn');}
    catch(error){window.showToast(error.message||'Chưa đối chiếu được đơn xăng dầu.','error');}
    finally{setBusy(false);}
  };
  return h(React.Fragment,null,
    h('div',{role:'alert',className:'card',style:{borderColor:'#f0cf7a',background:'#fff8e1',marginBottom:12}},h('b',null,conflict.conflicts.length+' đơn xăng dầu cần đối chiếu. '),h('button',{type:'button',onClick:()=>setOpen(true)},'Kiểm tra đơn xung đột')),
    open&&h(Modal,{title:'Đối chiếu đơn xăng dầu chờ đồng bộ',lg:'xl',onClose:()=>{if(!busy)setOpen(false);}},
      h('p',null,'Chọn bản cần giữ cho từng đơn. Các đơn khác được ghép tự động; đóng cửa sổ này vẫn giữ nguyên dữ liệu chờ.'),
      conflict.conflicts.map(row=>h('div',{key:row.id,className:'card',style:{marginBottom:12}},
        h('b',null,row.id),
        h('div',{className:'tw'},h('table',null,
          h('thead',null,h('tr',null,h('th',null,'Thông tin'),h('th',null,'Trên máy chủ'),h('th',null,'Trên máy này'))),
          h('tbody',null,fields.map(([key,label])=>h('tr',{key},h('td',null,label),h('td',null,row.remote?String(row.remote[key]??'—'):'Đơn đã bị xóa'),h('td',null,row.local?String(row.local[key]??'—'):'Đơn đã bị xóa'))),
            ...[['meterImage','Ảnh cây xăng'],['plateImage','Ảnh biển số']].map(([field,label])=>h('tr',{key:field},h('td',null,label),...['remote','local'].map(side=>h('td',{key:side},row[side]?.[field]?h('a',{href:row[side][field],target:'_blank',rel:'noopener noreferrer'},'Xem ảnh'):'—'))))
          )
        )),
        h('div',{style:{display:'flex',gap:12,flexWrap:'wrap',marginTop:10}},...['remote','local'].map(choice=>h('label',{key:choice,style:{display:'flex',alignItems:'center',gap:6}},h('input',{type:'radio',name:'fuel-conflict-'+row.id,checked:choices[row.id]===choice,disabled:busy,onChange:()=>setChoices(previous=>({...previous,[row.id]:choice})),style:{width:18,height:18}}),choice==='remote'?'Giữ bản trên máy chủ':'Giữ bản trên máy này')))
      )),
      h(Row,null,h('button',{type:'button',disabled:busy,onClick:()=>setOpen(false)},'Đóng'),h('button',{type:'button',className:'bp',disabled:busy||conflict.conflicts.some(row=>!choices[row.id]),onClick:apply},busy?'Đang đồng bộ…':'Lưu lựa chọn và đồng bộ'))
    )
  );
}
function FuelPurchaseTab({rows,setRows,employees,assets,currentUser}) {
  const [filtersOpen,setFiltersOpen]=useState(false);
  const [modal,setModal]=useState(false);
  const [edit,setEdit]=useState(null);
  const [q,sq]=useState('');
  const [df,sdf]=useState('');
  const [dt,sdt]=useState('');
  const [buyerFilter,setBuyerFilter]=useState('');
  const [vehicleFilter,setVehicleFilter]=useState('');
  const [uploading,setUploading]=useState('');
  const [quickCaptureStep,setQuickCaptureStep]=useState('meter');
  const normalizeText=s=>String(s||'').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const canOpen=canAccess(currentUser?.role,'fuelpurchases',currentUser?.permissions,employeeDepartments(currentUser));
  const canManage=canOpen&&canWrite(currentUser?.role,'fuelpurchases',currentUser?.permLevels);
  const canRemove=canOpen&&canDel(currentUser?.role,'fuelpurchases',currentUser?.permLevels);
  const canChooseBuyer=currentUser?.role==='admin';
  const isDriver=scfFuelIsDriver(currentUser);
  const isOwn=row=>!isDriver||scfFuelBelongsToBuyer(row,currentUser,employees);
  const scopedRows=(rows||[]).filter(isOwn);
  const selfOption=currentUser?{id:currentUser.id,name:currentUser.name||currentUser.id,label:(currentUser.name||currentUser.id)+(currentUser.id?' - '+currentUser.id:'')}:null;
  const driverOptions=(employees||[])
    .filter(e=>canChooseBuyer||e.role==='driver'||employeeHasDepartment(e,'Lái xe'))
    .map(e=>({id:e.id,name:e.name||e.id,label:(e.name||e.id)+(e.id?' - '+e.id:'')}))
    .sort((a,b)=>a.label.localeCompare(b.label,'vi'));
  const buyerOptions=isDriver?(selfOption?[selfOption]:[]):(selfOption?[selfOption,...driverOptions.filter(d=>d.id!==selfOption.id)]:driverOptions);
  const vehicleOptions=[...new Set([
    ...(assets||[])
      .map(a=>String(a.name||a.code||a.id||'').trim())
      .filter(Boolean)
      .filter(name=>{
        const t=normalizeText(name);
        const looksLikeVehicle=/^\d{4,6}$/.test(name)||t.includes('xe')||/\b\d{2}[a-z]-?\d{3,5}\b/i.test(name);
        const looksLikeMachine=t.startsWith('may ')||t.includes('máy')||t.includes('may')||t.includes('bom')||t.includes('bơm')||t.includes('inox');
        return looksLikeVehicle&&!looksLikeMachine;
      }),
    ...(scopedRows.map(r=>String(r.vehicle||'').trim()).filter(Boolean))
  ])].sort((a,b)=>a.localeCompare(b,'vi'));
  const filterVehicleOptions=isDriver?[...new Set(scopedRows.map(row=>String(row.vehicle||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'vi')):vehicleOptions;
  const blankForm=buyerId=>{
    const d=buyerOptions.find(x=>x.id===buyerId);
    return {
      buyerId:buyerId||'',
      buyerName:d?.name||'',
      date:isoDate(),
      vehicle:'',
      liters:0,
      price:0,
      amount:0,
      plateImage:'',
      plateImageName:'',
      meterImage:'',
      meterImageName:'',
      image:'',
      imageName:'',
      note:''
    };
  };
  const defaultBuyerId=(isDriver&&currentUser?.id)||selfOption?.id||'';
  const [form,setForm]=useState(blankForm(defaultBuyerId));
  const setF=(k,v)=>setForm(p=>{
    const next={...p,[k]:v};
    next.amount=fuelPurchaseAmount(next.liters,next.price);
    return next;
  });
  const openAdd=()=>{
    setEdit(null);
    setForm(blankForm(defaultBuyerId));
    setQuickCaptureStep('meter');
    setModal(true);
  };
  const openEdit=row=>{
    if(!canEditRow(row))return;
    setEdit(row);
    setQuickCaptureStep(!row.meterImage?'meter':!row.plateImage?'plate':'meter');
    setForm({
      buyerId:row.buyerId||'',
      buyerName:row.buyerName||'',
      date:toIsoDate(row.date)||isoDate(),
      vehicle:row.vehicle||'',
      liters:numFmt(row.liters||0),
      price:numFmt(row.price||0),
      amount:numFmt(row.amount||0),
      plateImage:row.plateImage||'',
      plateImageName:row.plateImageName||'',
      meterImage:row.meterImage||row.image||'',
      meterImageName:row.meterImageName||row.imageName||'',
      image:row.image||'',
      imageName:row.imageName||'',
      note:row.note||''
    });
    setModal(true);
  };
  const canEditRow=row=>canManage&&(!isDriver||isOwn(row));
  const canDeleteRow=row=>canRemove&&(!isDriver||isOwn(row));
  const countImages=row=>((row.plateImage?1:0)+(row.meterImage?1:0)+((!row.plateImage&&!row.meterImage&&row.image)?1:0));
  const renderImageActions=row=>{
    const items=[];
    if(row.plateImage)items.push(h('button',{key:'plate',className:'bi',title:'Xem ảnh biển số',onClick:()=>window.open(row.plateImage,'_blank')},h('i',{className:'ti ti-id',style:{fontSize:15,color:'var(--pri)'}})));
    if(row.meterImage)items.push(h('button',{key:'meter',className:'bi',title:'Xem ảnh cây xăng',onClick:()=>window.open(row.meterImage,'_blank')},h('i',{className:'ti ti-gas-station',style:{fontSize:15,color:'var(--pri)'}})));
    if(!items.length&&row.image)items.push(h('button',{key:'legacy',className:'bi',title:'Xem ảnh',onClick:()=>window.open(row.image,'_blank')},h('i',{className:'ti ti-photo',style:{fontSize:15,color:'var(--pri)'}})));
    return items.length?h('div',{style:{display:'flex',gap:4,flexWrap:'wrap'}},items):'—';
  };
  const inRange=dateValue=>{
    const d=parseAnyDate(dateValue);
    if(!d) return !df&&!dt;
    const from=df?parseAnyDate(df):null;
    const to=dt?parseAnyDate(dt):null;
    if(from&&d<from) return false;
    if(to&&d>to) return false;
    return true;
  };
  const visible=scopedRows
    .filter(r=>inRange(r.date||r.createdAt||r.updatedAt)
      && (!buyerFilter||String(r.buyerId||'')===String(buyerFilter))
      && (!vehicleFilter||String(r.vehicle||'')===String(vehicleFilter))
      && (!q||[r.date,r.vehicle,r.buyerName,r.note,r.imageName,r.plateImageName,r.meterImageName].join(' ').toLowerCase().includes(q.toLowerCase())))
    .slice()
    .sort((a,b)=>{
      const da=parseAnyDate(a.date||a.createdAt||a.updatedAt);
      const db=parseAnyDate(b.date||b.createdAt||b.updatedAt);
      const ta=da?da.getTime():0;
      const tb=db?db.getTime():0;
      if(tb!==ta) return tb-ta;
      return String(b.id||'').localeCompare(String(a.id||''),'vi',{numeric:true});
    });
  const save=()=>{
    const liveEdit=edit?(rows||[]).find(row=>row.id===edit.id):null;
    if(!canManage||(edit&&(!liveEdit||!canEditRow(liveEdit)))){window.showToast('Bạn chỉ được sửa đơn xăng dầu của mình.','warn');return;}
    if(uploading){window.showToast('Chờ lưu ảnh xong trước khi lưu đơn.','warn');return;}
    if(!form.date||!form.vehicle||numFmt(form.liters)<=0||numFmt(form.price)<=0){
      window.showToast('Nhập ngày mua, xe, số lít và giá tiền.','warn');
      return;
    }
    const selectedBuyer=canChooseBuyer?buyerOptions.find(x=>x.id===form.buyerId):null;
    const preservedBuyer=canChooseBuyer&&edit?.buyerId&&edit.buyerId===form.buyerId;
    if(canChooseBuyer&&!selectedBuyer&&!preservedBuyer){window.showToast('Hãy chọn nhân viên đổ xăng.','warn');return;}
    const buyerId=canChooseBuyer?form.buyerId:(edit?.buyerId||currentUser.id||'');
    const buyerName=canChooseBuyer?(selectedBuyer?.name||edit?.buyerName||form.buyerName||''):(edit?.buyerName||currentUser.name||'');
    const data={
      ...form,
      buyerId,
      buyerName,
      date:toIsoDate(form.date)||isoDate(),
      liters:numFmt(form.liters||0),
      price:numFmt(form.price||0),
      amount:fuelPurchaseAmount(form.liters,form.price),
      image:form.meterImage||form.plateImage||form.image||'',
      imageName:form.meterImageName||form.plateImageName||form.imageName||'',
      updatedAt:fmtDT(),
      updatedBy:currentUser.name
    };
    if(edit){
      setRows(prev=>prev.map(x=>x.id===edit.id?{...x,...data}:x));
      window.showToast('Đã cập nhật đơn mua xăng dầu','success');
    }else{
      setRows(prev=>[{
        ...data,
        id:'XD'+uid(),
        createdAt:fmtDT(),
        createdBy:currentUser.name
      },...prev]);
      window.showToast('Đã thêm đơn mua xăng dầu','success');
    }
    setModal(false);
    setEdit(null);
  };
  const del=id=>{
    if(!canDeleteRow((rows||[]).find(row=>row.id===id)))return;
    window.scfConfirm('Bạn có chắc muốn xóa đơn mua xăng dầu này?','Xóa đơn',true).then(ok=>{
      if(ok){
        setRows(prev=>prev.filter(x=>x.id!==id||!canDeleteRow(x)));
        window.showToast('Đã xóa đơn mua xăng dầu','success');
      }
    });
  };
  const pickFuelPhoto=async(file,kind)=>{
    if(!file||uploading)return false;
    try{
      setUploading(kind);
      const url=await uploadPhoto(file,'fuel-purchases/'+(kind==='plate'?'plates/':'meters/')+(edit?.id||'new'));
      const name=file.name||'anh.jpg';
      setForm(p=>kind==='plate'?{...p,plateImage:url,plateImageName:name}:{...p,meterImage:url,meterImageName:name,image:url,imageName:name});
      return true;
    }catch(e){window.showToast('Chưa lưu được ảnh. Vui lòng thử lại.','error');return false;}
    finally{setUploading('');}
  };
  const pickPlateImage=file=>pickFuelPhoto(file,'plate');
  const pickMeterImage=file=>pickFuelPhoto(file,'meter');
  const photoField=(kind,label)=>{
    const photo=kind==='plate'?form.plateImage:(form.meterImage||form.image);
    return h('div',{className:'fuel-photo-field'},
      photo&&h('img',{src:photo,alt:kind==='plate'?'Ảnh xe và biển số đã chọn':'Ảnh cây xăng đã chọn',className:'fuel-photo-preview'}),
      h('label',{style:{display:'flex',alignItems:'center',justifyContent:'center',gap:8,padding:14,minHeight:54,border:'1px solid var(--pri)',borderRadius:10,fontSize:18,fontWeight:600,cursor:'pointer'}},
        h('i',{className:'ti ti-camera'}),uploading===kind?'Đang lưu ảnh…':label,
        h('input',{type:'file',accept:'image/*',capture:'environment',disabled:!!uploading,style:{display:'none'},onChange:e=>{pickFuelPhoto(e.target.files?.[0],kind);e.target.value='';}})
      ),
      photo&&h('button',{type:'button',onClick:()=>window.open(photo,'_blank'),style:{marginTop:6,width:'100%'}},'✓ Xem ảnh đã lưu'),
      h('label',{style:{display:'block',fontSize:14,textAlign:'center',padding:8,cursor:'pointer'}},'Chọn ảnh có sẵn',
        h('input',{type:'file',accept:'image/*',disabled:!!uploading,style:{display:'none'},onChange:e=>{pickFuelPhoto(e.target.files?.[0],kind);e.target.value='';}}))
    );
  };
  const captureBothFuelImages=()=>{
    if(uploading)return;
    const step=quickCaptureStep;
    const input=document.createElement('input');
    input.type='file';
    input.accept='image/*';
    input.setAttribute('capture','environment');
    input.style.display='none';
    document.body.appendChild(input);
    const cleanup=()=>setTimeout(()=>input.remove(),0);
    input.addEventListener('change',async()=>{
      const file=input.files?.[0]||null;
      cleanup();
      if(!file)return;
      if(step==='meter'){
        const ok=await pickMeterImage(file);
        if(ok){
          setQuickCaptureStep('plate');
          window.showToast('Đã lưu ảnh cây xăng. Bấm “Chụp biển số” để chụp tiếp.','success');
        }
      }else{
        const ok=await pickPlateImage(file);
        if(ok){
          setQuickCaptureStep('meter');
          window.showToast('Đã chụp đủ 2 ảnh cho đơn xăng dầu.','success');
        }
      }
    },{once:true});
    input.addEventListener('cancel',cleanup,{once:true});
    input.click();
  };
  return h('div',{className:'fuel-purchase-page'},
    h('div',{className:'ptitle'},h('i',{className:'ti ti-gas-station',style:{fontSize:20}}),'Đơn mua xăng dầu'),
    h(FuelSyncConflictNotice,{currentUser,employees}),
    h('div',{className:'mobile-only fuel-overview'},
      h('div',null,h('span',null,'Tổng tiền theo bộ lọc'),h('strong',null,visible.reduce((sum,row)=>sum+numFmt(row.amount||0),0).toLocaleString('vi-VN')+' đ')),
      h('div',null,h('b',null,visible.length+' đơn'),h('span',null,visible.reduce((sum,row)=>sum+numFmt(row.liters||0),0).toLocaleString('vi-VN')+' lít'))
    ),
    h('div',{style:{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'1rem',flexWrap:'wrap',gap:8}},
      h('div',{style:{fontSize:12,color:'var(--tx2)'}},isDriver?'Chỉ hiển thị đơn xăng dầu do bạn đổ.':'Lọc theo ngày, người đổ và xe để xem nhanh trên điện thoại.'),
      h('div',{style:{display:'flex',gap:6,flexWrap:'wrap'}},
        h(ExportBtn,{onClick:()=>xlsxExport(visible.map(r=>({...r,image:r.meterImage||r.plateImage||r.image||''})),[['date','Ngày mua'],['buyerName','Người đổ'],['vehicle','Xe'],['liters','Số lít'],['price','Giá tiền'],['amount','Thành tiền'],['note','Chú ý'],['plateImage','Ảnh biển số'],['meterImage','Ảnh cây xăng'],['image','Ảnh chính']],'Don_mua_xang_dau')}),
        canManage&&h(AddBtn,{onClick:openAdd,label:'Thêm đơn mua xăng dầu'})
      )
    ),
    h('button',{type:'button',className:'mobile-only fuel-filter-toggle','aria-expanded':filtersOpen,'aria-controls':'fuel-filter-panel',onClick:()=>setFiltersOpen(value=>!value)},h('i',{className:'ti ti-filter'}),'Tìm kiếm và bộ lọc',h('span',null,[q,df,dt,buyerFilter,vehicleFilter].filter(Boolean).length?'Đang lọc':filtersOpen?'Thu gọn':'Mở')),
    h('div',{id:'fuel-filter-panel',className:'card fuel-filter-panel'+(filtersOpen?' is-open':''),style:{marginBottom:'1rem',padding:'12px 14px'}},
      h('div',{className:'responsive-filter-grid'},
        h(F,{label:'Tìm nhanh'},
          h(SearchBar,{value:q,onChange:sq,placeholder:'Tên, xe, ghi chú...'})
        ),
        h(F,{label:'Từ ngày'},
          h('input',{type:'date',value:df,onChange:e=>sdf(e.target.value)})
        ),
        h(F,{label:'Đến ngày'},
          h('input',{type:'date',value:dt,onChange:e=>sdt(e.target.value)})
        ),
        h(F,{label:'Người đổ'},
          h('select',{value:buyerFilter,onChange:e=>setBuyerFilter(e.target.value)},
            h('option',{value:''},'Tất cả'),
            ...buyerOptions.map(b=>h('option',{key:b.id,value:b.id},b.name||b.label))
          )
        ),
        h(F,{label:'Xe'},
          h('select',{value:vehicleFilter,onChange:e=>setVehicleFilter(e.target.value)},
            h('option',{value:''},'Tất cả'),
            ...filterVehicleOptions.map(v=>h('option',{key:v,value:v},v))
          )
        ),
        h('div',{style:{display:'flex',alignItems:'flex-end'}},
          h('button',{'data-scf-action':'view',
            type:'button',
            onClick:()=>{sq('');sdf('');sdt('');setBuyerFilter('');setVehicleFilter('');}
          },h('i',{className:'ti ti-filter-off',style:{fontSize:14}}),'Xóa lọc')
        )
      )
    ),
    h('div',{className:'mobile-only fuel-mobile-list'},
      visible.length?visible.map(r=>h('div',{key:'m_'+r.id,className:'fuel-mobile-card'},
        h('div',{className:'fuel-mobile-card-head'},
          h('div',null,
            h('div',{className:'fuel-mobile-card-title'},r.vehicle||'—'),
            h('div',{style:{fontSize:13,fontWeight:600,color:'var(--pri)'}},r.buyerName||'—')
          ),
          h('div',{className:'fuel-mobile-card-date'},fmtAnyDate(r.date)||'—')
        ),
        h('div',{className:'fuel-mobile-meta'},
          h('div',{className:'fuel-mobile-meta-item'},h('b',null,'Số lít'),h('span',null,numFmt(r.liters||0)?numFmt(r.liters).toLocaleString('vi-VN',{maximumFractionDigits:3}):'—')),
          h('div',{className:'fuel-mobile-meta-item'},h('b',null,'Giá tiền'),h('span',null,numFmt(r.price||0)?Number(r.price).toLocaleString('vi-VN'):'—')),
          h('div',{className:'fuel-mobile-meta-item'},h('b',null,'Thành tiền'),h('span',null,numFmt(r.amount||0)?Number(r.amount).toLocaleString('vi-VN'):'—')),
          h('div',{className:'fuel-mobile-meta-item'},h('b',null,'Ảnh'),h('span',null,countImages(r)?(countImages(r)+' ảnh'):'Chưa có ảnh'))
        ),
        r.note&&h('div',{className:'fuel-mobile-note'},r.note),
        h('div',{className:'fuel-mobile-actions'},
          (()=>{const imgs=renderImageActions(r);return imgs==='—'?null:imgs;})(),
          canEditRow(r)&&h('button',{className:'bi',title:'Sửa đơn',onClick:()=>openEdit(r)},h('i',{className:'ti ti-edit',style:{fontSize:15}}),' Sửa'),
          canDeleteRow(r)&&h('button',{className:'bi',title:'Xóa đơn','aria-label':'Xóa đơn xăng dầu của xe '+r.vehicle,onClick:()=>del(r.id),style:{color:'#A32D2D'}},h('i',{className:'ti ti-trash',style:{fontSize:15}}))
        )
      )):h('div',{className:'card',style:{textAlign:'center',color:'var(--tx2)'}},'Chưa có đơn mua xăng dầu nào.')
    ),
    h('div',{className:'tw desktop-only'},h('table',null,
      h('thead',null,h('tr',null,...['Ngày mua','Người đổ','Xe','Số lít','Giá tiền','Thành tiền','Ảnh','Chú ý',''].map(c=>h('th',{key:c},c)))),
      h('tbody',null,visible.length?visible.map(r=>h('tr',{key:r.id},
        h('td',null,fmtAnyDate(r.date)||'—'),
        h('td',null,h('div',{style:{fontWeight:600}},r.buyerName||'—')),
        h('td',null,r.vehicle||'—'),
        h('td',null,numFmt(r.liters||0)||'—'),
        h('td',null,numFmt(r.price||0)?Number(r.price).toLocaleString('vi-VN'):'—'),
        h('td',null,h('span',{style:{fontWeight:600,color:'var(--pri)'}},numFmt(r.amount||0)?Number(r.amount).toLocaleString('vi-VN'):'—')),
        h('td',null,renderImageActions(r)),
        h('td',null,r.note?h('span',{className:'badge',style:{background:'#FFF3CD',color:'#8A5A00',maxWidth:220,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}},r.note):'—'),
        h('td',null,h('div',{style:{display:'flex',gap:2}},
          canEditRow(r)&&h('button',{className:'bi',onClick:()=>openEdit(r)},h('i',{className:'ti ti-edit',style:{fontSize:15}})),
          canDeleteRow(r)&&h('button',{className:'bi',onClick:()=>del(r.id),style:{color:'#A32D2D'}},h('i',{className:'ti ti-trash',style:{fontSize:15}}))
        ))
      )):h('tr',null,h('td',{colSpan:9,className:'empty-st'},'Chưa có đơn mua xăng dầu nào.')))
    )),
    canManage&&modal&&h(Modal,{className:'fuel-entry-modal',title:edit?'Sửa đơn xăng dầu':'Thêm đơn xăng dầu',onClose:()=>{if(!uploading){setModal(false);setEdit(null);}}},
      h('div',{className:'fuel-form-heading'},'Thông tin lần đổ nhiên liệu'),
      canChooseBuyer?h(F,{label:'Nhân viên đổ xăng *'},h('select',{value:form.buyerId,onChange:e=>{const buyer=buyerOptions.find(x=>x.id===e.target.value);setForm(p=>({...p,buyerId:buyer?.id||'',buyerName:buyer?.name||''}));},style:{fontSize:16,minHeight:48}},
        h('option',{value:''},'— Chọn nhân viên đổ xăng —'),
        form.buyerId&&!buyerOptions.some(x=>x.id===form.buyerId)&&h('option',{value:form.buyerId},form.buyerName||form.buyerId),
        buyerOptions.map(b=>h('option',{key:b.id,value:b.id},b.label))
      )):h('div',{style:{fontSize:14,color:'var(--tx2)',marginBottom:12}},'Người đổ: '+(form.buyerName||currentUser.name||'')),
      h(F,{label:'Xe / biển số *'},h('input',{value:form.vehicle,onChange:e=>setF('vehicle',e.target.value.toUpperCase()),list:'fuel-vehicle-options',placeholder:'Chọn hoặc nhập biển số',style:{fontSize:20,minHeight:48}})),
      h('datalist',{id:'fuel-vehicle-options'},vehicleOptions.map(v=>h('option',{key:v,value:v},v))),
      h(F,{label:'Số lít *'},h('input',{type:'text',inputMode:'decimal',value:form.liters||'',onChange:e=>{if(/^\d*[.,]?\d{0,3}$/.test(e.target.value))setF('liters',e.target.value);},placeholder:'18,025',style:{fontSize:28,fontWeight:700,minHeight:60,padding:12}})),
      h(F,{label:'Đơn giá (đồng/lít) *'},h('input',{type:'text',inputMode:'numeric',value:form.price||'',onChange:e=>{if(/^\d*$/.test(e.target.value))setF('price',e.target.value);},placeholder:'27740',style:{fontSize:28,fontWeight:700,minHeight:60,padding:12}})),
      h('div',{className:'fuel-form-total',role:'status',style:{background:'var(--bg2)',padding:14,borderRadius:10,marginBottom:14}},
        h('div',{style:{fontSize:16}},'Thành tiền'),
        h('div',{style:{fontSize:30,fontWeight:700,color:'var(--pri)'}},fuelPurchaseAmount(form.liters,form.price).toLocaleString('vi-VN')+' đ')
      ),
      h('div',{className:'fuel-form-heading'},'Ảnh đối chiếu',h('small',null,((form.plateImage?1:0)+((form.meterImage||form.image)?1:0))+'/2 ảnh đã chọn')),
      h('div',{className:'fuel-photo-grid',style:{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:10,marginBottom:12}},photoField('meter','Chụp cây xăng'),photoField('plate','Chụp biển số')),
      h('details',null,h('summary',{style:{padding:'10px 0',fontSize:16,cursor:'pointer'}},'Ngày mua: '+(fmtAnyDate(form.date)||'')+' · Ghi chú'),
        h(F,{label:'Ngày mua *'},h('input',{type:'date',value:toIsoDate(form.date),onChange:e=>setF('date',e.target.value),style:{fontSize:18}})),
        h(F,{label:'Ghi chú'},h('textarea',{value:form.note,onChange:e=>setF('note',e.target.value),rows:2,style:{fontSize:18}}))
      ),
      h('div',{className:'fuel-save-bar'},h('button',{className:'bp',disabled:!!uploading,onClick:save,style:{width:'100%',minHeight:56,fontSize:22,fontWeight:700,marginTop:12}},uploading?'Đang lưu ảnh…':'Lưu đơn'))
    )
  );
}

function reportMonthDateRange(value){
  const [year,month]=String(value||'').split('-').map(Number);
  if(!year||!month)return{from:'',to:''};
  const pad=n=>String(n).padStart(2,'0');
  return{from:year+'-'+pad(month)+'-01',to:year+'-'+pad(month)+'-'+pad(new Date(year,month,0).getDate())};
}

function FuelPurchaseReportTab({rows}){
  const todayText=fmtDate();
  const todayIso=todayText.split('/').reverse().join('-');
  const [df,sdf]=useState(todayIso);
  const [dt,sdt]=useState(todayIso);
  const [monthFilter,setMonthFilter]=useState(todayIso.slice(0,7));
  const [buyerFilter,setBuyerFilter]=useState('');
  const [vehicleFilter,setVehicleFilter]=useState('');
  const pad2=n=>String(n).padStart(2,'0');
  useEffect(()=>{
    if(!monthFilter) return;
    const parts=String(monthFilter).split('-');
    if(parts.length!==2) return;
    const y=Number(parts[0]);
    const m=Number(parts[1]);
    if(!y||!m) return;
    const lastDay=new Date(y,m,0).getDate();
    sdf(`${y}-${pad2(m)}-01`);
    sdt(`${y}-${pad2(m)}-${pad2(lastDay)}`);
  },[monthFilter]);
  const monthKey=v=>{
    const d=parseAnyDate(v);
    return d?(d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')):'';
  };
  const monthLabel=ym=>{
    if(!ym) return 'Chưa rõ tháng';
    const [y,m]=String(ym).split('-');
    return 'Tháng '+Number(m)+'/'+y;
  };
  const inRange=v=>{
    const d=parseAnyDate(v);
    if(!d) return false;
    const from=df?parseAnyDate(df):null;
    const to=dt?parseAnyDate(dt):null;
    if(from&&d<from) return false;
    if(to&&d>to) return false;
    return true;
  };
  const buyerOptions=[...new Map((rows||[]).filter(r=>r.buyerId||r.buyerName).map(r=>[
    String(r.buyerId||r.buyerName||''),
    {id:String(r.buyerId||r.buyerName||''),name:r.buyerName||r.buyerId||'Chưa rõ'}
  ])).values()].sort((a,b)=>a.name.localeCompare(b.name,'vi'));
  const vehicleOptions=[...new Set((rows||[]).map(r=>String(r.vehicle||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'vi'));
  const filtered=(rows||[]).filter(r=>
    inRange(r.date||r.createdAt||r.updatedAt)
    && (!buyerFilter||String(r.buyerId||r.buyerName||'')===String(buyerFilter))
    && (!vehicleFilter||String(r.vehicle||'')===String(vehicleFilter))
  );
  const totalLiters=filtered.reduce((s,r)=>s+(numFmt(r.liters)||0),0);
  const totalAmount=filtered.reduce((s,r)=>s+(numFmt(r.amount)||0),0);
  const totalCount=filtered.length;
  const addGroup=(map,key,seed)=>{
    if(!map[key]) map[key]=seed;
    return map[key];
  };
  const byMonth={};
  const byVehicle={};
  const byBuyer={};
  filtered.forEach(r=>{
    const liters=numFmt(r.liters)||0;
    const amount=numFmt(r.amount)||0;
    const mk=monthKey(r.date||r.createdAt||r.updatedAt)||'unknown';
    const monthItem=addGroup(byMonth,mk,{key:mk,label:monthLabel(mk),count:0,liters:0,amount:0});
    monthItem.count++; monthItem.liters+=liters; monthItem.amount+=amount;
    const vk=String(r.vehicle||'Chưa rõ xe');
    const vehicleItem=addGroup(byVehicle,vk,{key:vk,label:vk,count:0,liters:0,amount:0});
    vehicleItem.count++; vehicleItem.liters+=liters; vehicleItem.amount+=amount;
    const bk=String(r.buyerName||r.buyerId||'Chưa rõ người đổ');
    const buyerItem=addGroup(byBuyer,bk,{key:bk,label:bk,count:0,liters:0,amount:0});
    buyerItem.count++; buyerItem.liters+=liters; buyerItem.amount+=amount;
  });
  const sortGroups=list=>list.sort((a,b)=>{
    if(b.amount!==a.amount) return b.amount-a.amount;
    return String(a.label||'').localeCompare(String(b.label||''),'vi');
  });
  const monthRows=sortGroups(Object.values(byMonth));
  const vehicleRows=sortGroups(Object.values(byVehicle));
  const buyerRows=sortGroups(Object.values(byBuyer));
  const exportRows=filtered.map(r=>({
    date:fmtAnyDate(r.date)||'',
    buyerName:r.buyerName||'',
    vehicle:r.vehicle||'',
    liters:numFmt(r.liters)||0,
    price:numFmt(r.price)||0,
    amount:numFmt(r.amount)||0,
    note:r.note||''
  }));
  const renderGroupTable=(title,items,cols,emptyText)=>h('div',{className:'tw'},
    h('table',null,
      h('thead',null,h('tr',null,cols.map(c=>h('th',{key:c.key||c.label},c.label)))),
      h('tbody',null,
        items.length?items.map(row=>h('tr',{key:row.key},
          cols.map(c=>h('td',{key:c.key||c.label},
            c.render?c.render(row):row[c.key]
          ))
        )):h('tr',null,h('td',{colSpan:cols.length,className:'empty-st'},emptyText||('Chưa có dữ liệu '+title.toLowerCase()+'.')))
      )
    )
  );
  return h('div',null,
    h('div',{className:'ptitle'},h('i',{className:'ti ti-gas-station',style:{fontSize:20}}),'Báo cáo mua xăng dầu'),
    h('div',{className:'card',style:{marginBottom:'1rem'}},
      h('div',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:'0 1rem'}},
        h(F,{label:'Tháng nhanh'},
          h('div',{style:{display:'flex',gap:8,alignItems:'center'}},
            h('input',{type:'month',value:monthFilter,onChange:e=>setMonthFilter(e.target.value)}),
            h('button',{type:'button',onClick:()=>setMonthFilter(''),style:{whiteSpace:'nowrap',padding:'8px 12px'}},'Bỏ tháng')
          )
        ),
        h(F,{label:'Từ ngày'},h('input',{type:'date',value:df,onChange:e=>{setMonthFilter('');sdf(e.target.value);}})),
        h(F,{label:'Đến ngày'},h('input',{type:'date',value:dt,onChange:e=>{setMonthFilter('');sdt(e.target.value);}})),
        h(F,{label:'Người đổ'},
          h('select',{value:buyerFilter,onChange:e=>setBuyerFilter(e.target.value)},
            h('option',{value:''},'Tất cả'),
            buyerOptions.map(x=>h('option',{key:x.id,value:x.id},x.name))
          )
        ),
        h(F,{label:'Xe'},
          h('select',{value:vehicleFilter,onChange:e=>setVehicleFilter(e.target.value)},
            h('option',{value:''},'Tất cả'),
            vehicleOptions.map(x=>h('option',{key:x,value:x},x))
          )
        )
      ),
      h('div',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:'1rem',marginTop:4}},
        h('div',{style:{background:'var(--bg2)',borderRadius:'var(--r)',padding:'12px 16px'}},h('div',{style:{fontSize:11,color:'var(--tx2)',marginBottom:4}},'Số lần đổ'),h('div',{style:{fontSize:24,fontWeight:700,color:'var(--pri)'}},totalCount)),
        h('div',{style:{background:'var(--bg2)',borderRadius:'var(--r)',padding:'12px 16px'}},h('div',{style:{fontSize:11,color:'var(--tx2)',marginBottom:4}},'Tổng số lít'),h('div',{style:{fontSize:24,fontWeight:700,color:'var(--pri)'}},totalLiters.toLocaleString('vi-VN'))),
        h('div',{style:{background:'var(--bg2)',borderRadius:'var(--r)',padding:'12px 16px'}},h('div',{style:{fontSize:11,color:'var(--tx2)',marginBottom:4}},'Tổng tiền'),h('div',{style:{fontSize:24,fontWeight:700,color:'var(--pri)'}},totalAmount.toLocaleString('vi-VN')+'đ'))
      ),
      h('div',{style:{display:'flex',justifyContent:'flex-end',marginTop:10}},
        h(ExportBtn,{onClick:()=>xlsxExport(exportRows,[['date','Ngày mua'],['buyerName','Người đổ'],['vehicle','Xe'],['liters','Số lít'],['price','Đơn giá'],['amount','Thành tiền'],['note','Ghi chú']],'Bao_cao_xang_dau')})
      )
    ),
    h('div',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(320px,1fr))',gap:'1rem',marginBottom:'1rem'}},
      h('div',null,
        h('div',{style:{fontWeight:700,color:'var(--pri3)',margin:'0 0 8px 2px'}},'Theo tháng'),
        renderGroupTable('Theo tháng',monthRows,[
          {key:'label',label:'Tháng'},
          {key:'count',label:'Số lần'},
          {key:'liters',label:'Số lít',render:r=>r.liters.toLocaleString('vi-VN')},
          {key:'amount',label:'Tiền',render:r=>r.amount.toLocaleString('vi-VN')+'đ'}
        ],'Chưa có dữ liệu theo tháng.')
      ),
      h('div',null,
        h('div',{style:{fontWeight:700,color:'var(--pri3)',margin:'0 0 8px 2px'}},'Theo xe'),
        renderGroupTable('Theo xe',vehicleRows,[
          {key:'label',label:'Xe'},
          {key:'count',label:'Số lần'},
          {key:'liters',label:'Số lít',render:r=>r.liters.toLocaleString('vi-VN')},
          {key:'amount',label:'Tiền',render:r=>r.amount.toLocaleString('vi-VN')+'đ'}
        ],'Chưa có dữ liệu theo xe.')
      ),
      h('div',null,
        h('div',{style:{fontWeight:700,color:'var(--pri3)',margin:'0 0 8px 2px'}},'Theo người đổ'),
        renderGroupTable('Theo người đổ',buyerRows,[
          {key:'label',label:'Người đổ'},
          {key:'count',label:'Số lần'},
          {key:'liters',label:'Số lít',render:r=>r.liters.toLocaleString('vi-VN')},
          {key:'amount',label:'Tiền',render:r=>r.amount.toLocaleString('vi-VN')+'đ'}
        ],'Chưa có dữ liệu theo người đổ.')
      )
    ),
    h('div',{className:'tw'},h('table',null,
      h('thead',null,h('tr',null,...['Ngày mua','Người đổ','Xe','Số lít','Thành tiền','Ghi chú'].map(c=>h('th',{key:c},c)))),
      h('tbody',null,
        filtered.length?filtered.map(r=>h('tr',{key:r.id},
          h('td',null,fmtAnyDate(r.date)||'—'),
          h('td',null,r.buyerName||'—'),
          h('td',null,r.vehicle||'—'),
          h('td',null,(numFmt(r.liters)||0).toLocaleString('vi-VN')),
          h('td',null,(numFmt(r.amount)||0).toLocaleString('vi-VN')+'đ'),
          h('td',null,r.note||'—')
        )):h('tr',null,h('td',{colSpan:6,className:'empty-st'},'Chưa có dữ liệu mua xăng dầu theo bộ lọc.'))
      )
    ))
  );
}

function MaintenanceReportTab(){
  const todayText=fmtDate();
  const todayIso=todayText.split('/').reverse().join('-');
  const currentMonth=todayIso.slice(0,7);
  const initialRange=reportMonthDateRange(currentMonth);
  const [monthFilter,setMonthFilter]=useState(currentMonth);
  const [df,sdf]=useState(initialRange.from);
  const [dt,sdt]=useState(initialRange.to);
  const [vehicleRows,setVehicleRows]=useState([]);
  const [machineRows,setMachineRows]=useState([]);
  useEffect(()=>{
    if(!monthFilter)return;
    const range=reportMonthDateRange(monthFilter);
    sdf(range.from);sdt(range.to);
  },[monthFilter]);
  useEffect(()=>{
    let off=false;
    (async()=>{
      try{
        const [vehicles,machines]=await Promise.all([
          dbGet('scf_maint_vehicle',[]),
          dbGet('scf_maint_machine',[])
        ]);
        if(off) return;
        setVehicleRows(Array.isArray(vehicles)?vehicles:[]);
        setMachineRows(Array.isArray(machines)?machines:[]);
      }catch(e){
        if(off) return;
        try{
          const vehicles=JSON.parse(localStorage.getItem('scf_maint_vehicle')||'[]');
          const machines=JSON.parse(localStorage.getItem('scf_maint_machine')||'[]');
          setVehicleRows(Array.isArray(vehicles)?vehicles:[]);
          setMachineRows(Array.isArray(machines)?machines:[]);
        }catch(_e){}
      }
    })();
    return ()=>{off=true;};
  },[]);
  const monthKey=v=>{
    const d=parseAnyDate(v);
    return d?(d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')):'';
  };
  const monthLabel=ym=>{
    if(!ym) return 'Chưa rõ tháng';
    const [y,m]=String(ym).split('-');
    return 'Tháng '+Number(m)+'/'+y;
  };
  const inRange=v=>{
    const d=parseAnyDate(v);
    if(!d) return false;
    const from=df?parseAnyDate(df):null;
    const to=dt?parseAnyDate(dt):null;
    if(from&&d<from) return false;
    if(to&&d>to) return false;
    return true;
  };
  const getRepairerNames=r=>{
    const direct=Array.isArray(r?.repairerNames)?r.repairerNames.map(x=>String(x||'').trim()).filter(Boolean):[];
    if(direct.length) return [...new Set(direct)];
    return String(r?.repairerText||'').split(',').map(x=>x.trim()).filter(Boolean);
  };
  const filteredVehicle=(vehicleRows||[]).filter(r=>inRange(r.date||r.createdAt||r.updatedAt));
  const filteredMachine=(machineRows||[]).filter(r=>inRange(r.date||r.createdAt||r.updatedAt));
  const totalVehicleAmount=filteredVehicle.reduce((s,r)=>s+(numFmt(r.amount)||0),0);
  const totalMachineAmount=filteredMachine.reduce((s,r)=>s+(numFmt(r.amount)||0),0);
  const groupList=(source,keyGetter,labelGetter,amountGetter,countIncrement=1)=>{
    const map={};
    source.forEach(item=>{
      const key=keyGetter(item)||'unknown';
      if(!map[key]) map[key]={key,label:labelGetter(item,key),count:0,amount:0};
      map[key].count+=countIncrement;
      map[key].amount+=amountGetter(item)||0;
    });
    return Object.values(map).sort((a,b)=>{
      if(b.amount!==a.amount) return b.amount-a.amount;
      return String(a.label||'').localeCompare(String(b.label||''),'vi');
    });
  };
  const vehicleByMonth=groupList(filteredVehicle,r=>monthKey(r.date||r.createdAt||r.updatedAt),(_,k)=>monthLabel(k),r=>numFmt(r.amount)||0);
  const vehicleByAsset=groupList(filteredVehicle,r=>String(r.vehicle||'Chưa rõ xe'),r=>String(r.vehicle||'Chưa rõ xe'),r=>numFmt(r.amount)||0);
  const vehicleByGarage=groupList(filteredVehicle,r=>String(r.garage||'Chưa rõ gara'),r=>String(r.garage||'Chưa rõ gara'),r=>numFmt(r.amount)||0);
  const machineByMonth=groupList(filteredMachine,r=>monthKey(r.date||r.createdAt||r.updatedAt),(_,k)=>monthLabel(k),r=>numFmt(r.amount)||0);
  const machineByAsset=groupList(filteredMachine,r=>String(r.vehicle||'Chưa rõ máy'),r=>String(r.vehicle||'Chưa rõ máy'),r=>numFmt(r.amount)||0);
  const machineRepairerEntries=filteredMachine.flatMap(r=>{
    const repairers=getRepairerNames(r);
    const amount=numFmt(r.amount)||0;
    return (repairers.length?repairers:['Chưa rõ người sửa']).map(name=>({name,amount,date:r.date||r.createdAt||r.updatedAt}));
  });
  const machineByRepairer=groupList(machineRepairerEntries,r=>String(r.name||'Chưa rõ người sửa'),r=>String(r.name||'Chưa rõ người sửa'),r=>numFmt(r.amount)||0);
  const exportVehicleRows=filteredVehicle.map(r=>({
    type:'Sửa xe',
    month:monthLabel(monthKey(r.date||r.createdAt||r.updatedAt)),
    date:fmtAnyDate(r.date)||'',
    asset:r.vehicle||'',
    service:r.service||'',
    km:r.km||'',
    garage:r.garage||'',
    repairer:'',
    amount:numFmt(r.amount)||0,
    invoice:r.invoice||''
  }));
  const exportMachineRows=filteredMachine.map(r=>({
    type:'Sửa máy',
    month:monthLabel(monthKey(r.date||r.createdAt||r.updatedAt)),
    date:fmtAnyDate(r.date)||'',
    asset:r.vehicle||'',
    service:r.service||'',
    km:'',
    garage:'',
    repairer:getRepairerNames(r).join(', '),
    amount:numFmt(r.amount)||0,
    invoice:r.invoice||''
  }));
  const detailVehicleRows=filteredVehicle
    .slice()
    .sort((a,b)=>{
      const da=parseAnyDate(a.date||a.createdAt||a.updatedAt);
      const db=parseAnyDate(b.date||b.createdAt||b.updatedAt);
      return (db?db.getTime():0)-(da?da.getTime():0);
    });
  const detailMachineRows=filteredMachine
    .slice()
    .sort((a,b)=>{
      const da=parseAnyDate(a.date||a.createdAt||a.updatedAt);
      const db=parseAnyDate(b.date||b.createdAt||b.updatedAt);
      return (db?db.getTime():0)-(da?da.getTime():0);
    });
  const renderGroupTable=(title,rows,cols,empty)=>h('div',null,
    h('div',{style:{fontWeight:700,color:'var(--pri3)',margin:'0 0 8px 2px'}},title),
    h('div',{className:'tw'},
      h('table',null,
        h('thead',null,h('tr',null,cols.map(c=>h('th',{key:c.key||c.label},c.label)))),
        h('tbody',null,
          rows.length?rows.map(r=>h('tr',{key:r.key},
            cols.map(c=>h('td',{key:c.key||c.label},c.render?c.render(r):r[c.key]))
          )):h('tr',null,h('td',{colSpan:cols.length,className:'empty-st'},empty))
        )
      )
    )
  );
  return h('div',null,
    h('div',{className:'ptitle'},h('i',{className:'ti ti-tool',style:{fontSize:20}}),'Báo cáo sửa chữa'),
    h('div',{className:'card',style:{marginBottom:'1rem'}},
      h('div',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:'0 1rem'}},
        h(F,{label:'Tháng'},h('input',{type:'month',value:monthFilter,onChange:e=>setMonthFilter(e.target.value)})),
        h(F,{label:'Từ ngày'},h('input',{type:'date',value:df,onChange:e=>{setMonthFilter('');sdf(e.target.value);}})),
        h(F,{label:'Đến ngày'},h('input',{type:'date',value:dt,onChange:e=>{setMonthFilter('');sdt(e.target.value);}}))
      ),
      h('div',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:'1rem',marginTop:4}},
        h('div',{style:{background:'var(--bg2)',borderRadius:'var(--r)',padding:'12px 16px'}},h('div',{style:{fontSize:11,color:'var(--tx2)',marginBottom:4}},'Tiền sửa xe'),h('div',{style:{fontSize:24,fontWeight:700,color:'var(--pri)'}},totalVehicleAmount.toLocaleString('vi-VN')+'đ')),
        h('div',{style:{background:'var(--bg2)',borderRadius:'var(--r)',padding:'12px 16px'}},h('div',{style:{fontSize:11,color:'var(--tx2)',marginBottom:4}},'Tiền sửa máy'),h('div',{style:{fontSize:24,fontWeight:700,color:'var(--pri)'}},totalMachineAmount.toLocaleString('vi-VN')+'đ')),
        h('div',{style:{background:'var(--bg2)',borderRadius:'var(--r)',padding:'12px 16px'}},h('div',{style:{fontSize:11,color:'var(--tx2)',marginBottom:4}},'Tổng chi sửa chữa'),h('div',{style:{fontSize:24,fontWeight:700,color:'var(--pri)'}},(totalVehicleAmount+totalMachineAmount).toLocaleString('vi-VN')+'đ'))
      ),
      h('div',{style:{display:'flex',justifyContent:'flex-end',marginTop:10}},
        h(ExportBtn,{onClick:()=>xlsxExport([...exportVehicleRows,...exportMachineRows],[['type','Loại'],['month','Tháng'],['date','Ngày'],['asset','Xe / máy'],['service','Dịch vụ'],['km','Tại KM'],['garage','Gara sửa'],['repairer','Người sửa'],['amount','Thành tiền'],['invoice','Hóa đơn']],'Bao_cao_sua_chua')})
      )
    ),
    h('div',{className:'card',style:{marginBottom:'1rem'}},
      h('div',{style:{fontWeight:800,fontSize:16,color:'var(--pri3)',marginBottom:12}},'Sửa xe'),
      h('div',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(320px,1fr))',gap:'1rem'}},
        renderGroupTable('Theo tháng',vehicleByMonth,[
          {key:'label',label:'Tháng'},
          {key:'count',label:'Lượt'},
          {key:'amount',label:'Tiền',render:r=>r.amount.toLocaleString('vi-VN')+'đ'}
        ],'Chưa có dữ liệu sửa xe theo tháng.'),
        renderGroupTable('Theo xe',vehicleByAsset,[
          {key:'label',label:'Xe'},
          {key:'count',label:'Lượt'},
          {key:'amount',label:'Tiền',render:r=>r.amount.toLocaleString('vi-VN')+'đ'}
        ],'Chưa có dữ liệu sửa xe theo xe.'),
        renderGroupTable('Theo gara sửa',vehicleByGarage,[
          {key:'label',label:'Gara sửa'},
          {key:'count',label:'Lượt'},
          {key:'amount',label:'Tiền',render:r=>r.amount.toLocaleString('vi-VN')+'đ'}
        ],'Chưa có dữ liệu theo gara sửa.')
      ),
      h('div',{className:'tw',style:{marginTop:14}},h('table',null,
        h('thead',null,h('tr',null,...['Ngày','Xe','Dịch vụ','Tại KM','Gara sửa','Tiền','Hóa đơn'].map(c=>h('th',{key:c},c)))),
        h('tbody',null,
          detailVehicleRows.length?detailVehicleRows.map(r=>h('tr',{key:r.id||[r.date,r.vehicle,r.service].join('_')},
            h('td',null,fmtAnyDate(r.date)||'—'),
            h('td',null,r.vehicle||'—'),
            h('td',null,r.service||'—'),
            h('td',null,r.km||'—'),
            h('td',null,r.garage||'—'),
            h('td',null,(numFmt(r.amount)||0).toLocaleString('vi-VN')+'đ'),
            h('td',null,r.invoice||'—')
          )):h('tr',null,h('td',{colSpan:7,className:'empty-st'},'Chưa có chi tiết sửa xe.'))
        )
      ))
    ),
    h('div',{className:'card'},
      h('div',{style:{fontWeight:800,fontSize:16,color:'var(--pri3)',marginBottom:12}},'Sửa máy'),
      h('div',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(320px,1fr))',gap:'1rem'}},
        renderGroupTable('Theo tháng',machineByMonth,[
          {key:'label',label:'Tháng'},
          {key:'count',label:'Lượt'},
          {key:'amount',label:'Tiền',render:r=>r.amount.toLocaleString('vi-VN')+'đ'}
        ],'Chưa có dữ liệu sửa máy theo tháng.'),
        renderGroupTable('Theo máy',machineByAsset,[
          {key:'label',label:'Máy'},
          {key:'count',label:'Lượt'},
          {key:'amount',label:'Tiền',render:r=>r.amount.toLocaleString('vi-VN')+'đ'}
        ],'Chưa có dữ liệu sửa máy theo máy.'),
        renderGroupTable('Theo người sửa',machineByRepairer,[
          {key:'label',label:'Người sửa'},
          {key:'count',label:'Lượt'},
          {key:'amount',label:'Tiền',render:r=>r.amount.toLocaleString('vi-VN')+'đ'}
        ],'Chưa có dữ liệu theo người sửa.')
      ),
      h('div',{className:'tw',style:{marginTop:14}},h('table',null,
        h('thead',null,h('tr',null,...['Ngày','Máy','Dịch vụ','Người sửa','Tiền','Hóa đơn'].map(c=>h('th',{key:c},c)))),
        h('tbody',null,
          detailMachineRows.length?detailMachineRows.map(r=>h('tr',{key:r.id||[r.date,r.vehicle,r.service].join('_')},
            h('td',null,fmtAnyDate(r.date)||'—'),
            h('td',null,r.vehicle||'—'),
            h('td',null,r.service||'—'),
            h('td',null,getRepairerNames(r).join(', ')||'—'),
            h('td',null,(numFmt(r.amount)||0).toLocaleString('vi-VN')+'đ'),
            h('td',null,r.invoice||'—')
          )):h('tr',null,h('td',{colSpan:6,className:'empty-st'},'Chưa có chi tiết sửa máy.'))
        )
      ))
    )
  );
}

/* --- Báo cáo mua hàng --- */
function PurchaseReportTab({purchases,goodsPurchases,nccs}) {
  const _td5=fmtDate();const _ti5=_td5.split('/').reverse().join('-');const _mr5=reportMonthDateRange(_ti5.slice(0,7));const [df,sdf]=useState(_mr5.from); const [dt,sdt]=useState(_mr5.to); const [periodMode,setPeriodMode]=useState('month'); const [month,setMonth]=useState(_ti5.slice(0,7)); const [purchaseType,setPurchaseType]=useState('all'); const [ncc,sn]=useState(''); const [status,ss]=useState('all');
  const fmtPurchaseDate=s=>fmtAnyDate(s);
  const parseDate=s=>parseAnyDate(s);
  const purchaseSubtotal=l=>(Number(l?.qty)||0)*(Number(l?.price)||0);
  const purchaseVatPercent=l=>Math.min(100,Math.max(0,Number(l?.vatPercent)||0));
  const purchaseVatAmount=l=>Math.round(purchaseSubtotal(l)*purchaseVatPercent(l)/100);
  const purchaseAmountAfterVat=l=>purchaseSubtotal(l)+purchaseVatAmount(l);
  const allPurchases=[...(purchases||[]).map(p=>({...p,purchaseType:'material'})),...(goodsPurchases||[]).map(p=>({...p,purchaseType:'goods'}))];
  const inRange=d=>{const dt2=parseDate(d);if(!dt2)return false;if(periodMode==='month')return !month||(dt2.getFullYear()===Number(month.slice(0,4))&&dt2.getMonth()+1===Number(month.slice(5,7)));const f2=df?parseDate(df):null;const t=dt?parseDate(dt):null;if(f2&&dt2<f2)return false;if(t&&dt2>t)return false;return true;};
  const filtered=allPurchases.filter(p=>inRange(p.orderDate||p.createdAt||p.updatedAt)&&(purchaseType==='all'||p.purchaseType===purchaseType)&&(!ncc||p.nccId===ncc)&&(status==='all'||p.status===status));
  const active=filtered.filter(p=>p.status!=='cancelled');
  const totalBeforeVat=active.reduce((s,p)=>s+(p.lines||[]).reduce((s2,l)=>s2+purchaseSubtotal(l),0),0);
  const totalAmt=active.reduce((s,p)=>s+(p.lines||[]).reduce((s2,l)=>s2+purchaseAmountAfterVat(l),0),0);
  const totalItems=active.reduce((s,p)=>s+(p.lines||[]).reduce((s2,l)=>s2+(Number(l.qty)||0),0),0);
  const detailRows=active.flatMap(p=>(p.lines||[]).map(l=>({id:p.id,purchaseType:p.purchaseType,purchaseTypeLabel:p.purchaseType==='goods'?'Hàng hóa':'NVL',nccName:p.nccName,orderDate:p.orderDate,deliveryDate:p.deliveryDate,receivedDate:p.receivedDate||'',invoiceNo:p.invoiceNo||'',status:p.status,itemName:l.name||'',unit:l.unit||'',qty:Number(l.qty)||0,price:Number(l.price)||0,total:purchaseSubtotal(l),vatPercent:purchaseVatPercent(l),vatAmount:purchaseVatAmount(l),amountAfterTax:purchaseAmountAfterVat(l)})));
  const byNcc={};active.forEach(p=>{if(!byNcc[p.nccId])byNcc[p.nccId]={name:p.nccName||'Chưa rõ NCC',orders:0,qty:0,total:0};byNcc[p.nccId].orders++;(p.lines||[]).forEach(l=>{byNcc[p.nccId].qty+=Number(l.qty)||0;byNcc[p.nccId].total+=purchaseAmountAfterVat(l);});});
  const byItem={};detailRows.forEach(r=>{const k=r.itemName||'Chưa rõ mặt hàng';if(!byItem[k])byItem[k]={name:k,unit:r.unit,qty:0,total:0};byItem[k].qty+=r.qty;byItem[k].total+=r.amountAfterTax;});
  const allYears=[...new Set(allPurchases.map(p=>parseDate(p.orderDate||p.createdAt||p.updatedAt)).filter(Boolean).map(d=>String(d.getFullYear())))].sort();
  const itemOptions=[...new Set(detailRows.map(r=>r.itemName).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'vi'));
  const defaultYear=(parseDate(dt)||new Date()).getFullYear();
  const [chartItem, setChartItem] = useState('');
  const [chartYear, setChartYear] = useState(String(defaultYear));
  const chartMonths=Array.from({length:12},(_,i)=>({month:i+1,label:'T'+String(i+1),qty:0,total:0,unit:''}));
  detailRows.forEach(r=>{
    const d=parseDate(r.orderDate);
    if(!d) return;
    if(chartItem && r.itemName!==chartItem) return;
    if(String(d.getFullYear())!==String(chartYear)) return;
    const idx=d.getMonth();
    chartMonths[idx].qty+=Number(r.qty)||0;
    chartMonths[idx].total+=Number(r.amountAfterTax)||0;
    chartMonths[idx].unit=chartMonths[idx].unit||r.unit||'';
  });
  const chartMax=Math.max(...chartMonths.map(m=>m.total),0);
  const statusMap={all:'Tất cả',draft:'Nháp',ordered:'Đã đặt',received:'Đã nhận',cancelled:'Hủy'};
  return h('div',null,
    h('div',{className:'ptitle'},h('i',{className:'ti ti-chart-bar',style:{fontSize:20}}),'Báo cáo mua hàng'),
    h('div',{className:'card',style:{marginBottom:'1.25rem'}},
      h('div',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:'0 1rem'}},
        h(F,{label:'Lọc thời gian'},h('select',{value:periodMode,onChange:e=>setPeriodMode(e.target.value)},h('option',{value:'range'},'Từ ngày đến ngày'),h('option',{value:'month'},'Theo tháng'))),
        periodMode==='month'
          ?h(F,{label:'Tháng'},h('input',{type:'month',value:month,onChange:e=>setMonth(e.target.value)}))
          :h(React.Fragment,null,h(F,{label:'Từ ngày'},h('input',{type:'date',value:df,onChange:e=>sdf(e.target.value)})),h(F,{label:'Đến ngày'},h('input',{type:'date',value:dt,onChange:e=>sdt(e.target.value)}))),
        h(F,{label:'Loại đơn mua'},h('select',{value:purchaseType,onChange:e=>setPurchaseType(e.target.value)},h('option',{value:'all'},'Tất cả'),h('option',{value:'material'},'Đơn mua hàng NVL'),h('option',{value:'goods'},'Đơn mua hàng hàng hóa'))),
        h(F,{label:'Nhà cung cấp'},h('select',{value:ncc,onChange:e=>sn(e.target.value)},h('option',{value:''},'Tất cả NCC'),(nccs||[]).map(n=>h('option',{key:n.id,value:n.id},n.name)))),
        h(F,{label:'Trạng thái'},h('select',{value:status,onChange:e=>ss(e.target.value)},Object.entries(statusMap).map(([v,l])=>h('option',{key:v,value:v},l))))
      ),
      h('div',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:'1rem',marginTop:4}},
        h('div',{style:{background:'var(--bg2)',borderRadius:'var(--r)',padding:'12px 16px'}},h('div',{style:{fontSize:11,color:'var(--tx2)',marginBottom:4}},'Số đơn mua'),h('div',{style:{fontSize:24,fontWeight:600,color:'var(--pri)'}},filtered.length)),
        h('div',{style:{background:'var(--bg2)',borderRadius:'var(--r)',padding:'12px 16px'}},h('div',{style:{fontSize:11,color:'var(--tx2)',marginBottom:4}},'Tổng số lượng'),h('div',{style:{fontSize:24,fontWeight:600,color:'var(--pri)'}},totalItems.toLocaleString())),
        h('div',{style:{background:'var(--bg2)',borderRadius:'var(--r)',padding:'12px 16px'}},h('div',{style:{fontSize:11,color:'var(--tx2)',marginBottom:4}},'Tổng tiền trước VAT'),h('div',{style:{fontSize:22,fontWeight:600,color:'var(--pri)'}},totalBeforeVat.toLocaleString('vi-VN')+'đ')),
        h('div',{style:{background:'var(--bg2)',borderRadius:'var(--r)',padding:'12px 16px'}},h('div',{style:{fontSize:11,color:'var(--tx2)',marginBottom:4}},'Tổng tiền sau VAT'),h('div',{style:{fontSize:22,fontWeight:600,color:'var(--pri)'}},totalAmt.toLocaleString('vi-VN')+'đ'))
      ),
      h('div',{style:{display:'flex',justifyContent:'flex-end',marginTop:10}},
        h(ExportBtn,{onClick:()=>xlsxExport(detailRows,[['id','Mã đơn'],['purchaseTypeLabel','Loại đơn'],['nccName','Nhà cung cấp'],['orderDate','Ngày đặt'],['deliveryDate','Hạn giao'],['receivedDate','Ngày nhận'],['invoiceNo','Số hóa đơn'],['status','Trạng thái'],['itemName','Mặt hàng'],['unit','ĐVT'],['qty','Số lượng'],['price','Đơn giá'],['total','Thành tiền'],['vatPercent','VAT (%)'],['vatAmount','Tiền VAT'],['amountAfterTax','Thành tiền VAT']],'Bao_cao_mua_hang')})
      )
    ),
    h('div',{className:'card',style:{marginBottom:'1.25rem'}},
      h('div',{style:{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap',marginBottom:10}},
        h('div',{style:{fontWeight:600,color:'var(--pri3)'}},'Biểu đồ mua hàng theo tháng'),
        h('div',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:'0 1rem',flex:'1 1 420px'}},
          h(F,{label:'Mặt hàng'},h('select',{value:chartItem,onChange:e=>setChartItem(e.target.value)},h('option',{value:''},'Tất cả mặt hàng'),itemOptions.map(x=>h('option',{key:x,value:x},x)))),
          h(F,{label:'Năm'},h('select',{value:chartYear,onChange:e=>setChartYear(e.target.value)},(allYears.length?allYears:[String(defaultYear)]).map(y=>h('option',{key:y,value:y},y))))
        )
      ),
      h('div',{className:'chart-scroll'},
        h('div',{className:'chart-bars-12'},
          chartMonths.map(m=>h('div',{key:m.month,style:{display:'flex',flexDirection:'column',alignItems:'center',gap:6}},
            h('div',{style:{fontSize:11,color:'var(--tx2)',minHeight:30,textAlign:'center'}},m.total?m.total.toLocaleString('vi-VN')+'đ':'0'),
            h('div',{style:{height:160,width:'100%',display:'flex',alignItems:'flex-end',justifyContent:'center',background:'linear-gradient(180deg,#f8fbf9,transparent)',borderRadius:8}},
              h('div',{style:{width:'78%',height:(chartMax?Math.max(10,Math.round((m.total/chartMax)*150)):4),background:'linear-gradient(180deg,var(--pri2),var(--pri))',borderRadius:'8px 8px 2px 2px',transition:'height .2s ease'}})
            ),
            h('div',{style:{fontSize:12,fontWeight:600,color:'var(--pri3)'}},m.label),
            h('div',{style:{fontSize:11,color:'var(--tx2)',textAlign:'center'}},(m.qty||0).toLocaleString('vi-VN')+(m.unit?' '+m.unit:''))
          ))
        )
      ),
      h('div',{style:{fontSize:12,color:'var(--tx2)',marginTop:10}},'Biểu đồ hiển thị đủ 12 tháng của năm đã chọn, kể cả tháng chưa phát sinh mua.')
    ),
    h('div',{className:'mobile-only report-mobile-section'},
      Object.entries(byNcc).length?Object.entries(byNcc).map(([id,v])=>h('div',{key:'mncc_'+id,className:'mobile-data-card'},
        h('div',{className:'mobile-data-head'},
          h('div',{className:'mobile-data-title'},v.name),
          h('div',{className:'mobile-data-sub'},v.orders+' đơn')
        ),
        h('div',{className:'mobile-data-grid'},
          h('div',{className:'mobile-data-item'},h('b',null,'Số lượng'),h('span',null,v.qty.toLocaleString())),
          h('div',{className:'mobile-data-item'},h('b',null,'Tổng tiền'),h('span',null,v.total.toLocaleString('vi-VN')+'đ'))
        )
      )):h('div',{className:'card',style:{textAlign:'center',color:'var(--tx2)'}},'Chưa có dữ liệu theo nhà cung cấp.')
    ),
    h('div',{className:'mobile-only report-mobile-section'},
      Object.entries(byItem).length?Object.entries(byItem).map(([id,v])=>h('div',{key:'mitem_'+id,className:'mobile-data-card'},
        h('div',{className:'mobile-data-head'},
          h('div',{className:'mobile-data-title'},v.name),
          h('div',{className:'mobile-data-sub'},v.unit||'—')
        ),
        h('div',{className:'mobile-data-grid'},
          h('div',{className:'mobile-data-item'},h('b',null,'Số lượng'),h('span',null,v.qty.toLocaleString())),
          h('div',{className:'mobile-data-item'},h('b',null,'Tổng tiền'),h('span',null,v.total.toLocaleString('vi-VN')+'đ'))
        )
      )):h('div',{className:'card',style:{textAlign:'center',color:'var(--tx2)'}},'Chưa có dữ liệu mặt hàng.')
    ),
    h('div',{className:'report-grid-2 desktop-only'},
      h('div',{className:'tw'},h('table',null,
        h('thead',null,h('tr',null,...['Nhà cung cấp','Số đơn','Số lượng','Tổng tiền'].map(c=>h('th',{key:c},c)))),
        h('tbody',null,Object.entries(byNcc).length?Object.entries(byNcc).map(([id,v])=>h('tr',{key:id},h('td',null,h('div',{style:{fontWeight:500}},v.name)),h('td',null,v.orders+' đơn'),h('td',null,v.qty.toLocaleString()),h('td',null,h('span',{style:{fontWeight:500,color:'var(--pri)'}},v.total.toLocaleString('vi-VN')+'đ')))):h('tr',null,h('td',{colSpan:4,className:'empty-st'},'Chưa có dữ liệu theo bộ lọc.'))),
        Object.entries(byNcc).length?h('tfoot',null,h('tr',{style:{background:'var(--bg2)',fontWeight:700}},
          h('td',null,'TỔNG CỘNG'),
          h('td',null,active.length+' đơn'),
          h('td',null,totalItems.toLocaleString()),
          h('td',null,h('span',{style:{color:'var(--pri)'}},totalAmt.toLocaleString('vi-VN')+'đ'))
        )):null
      )),
      h('div',{className:'tw'},h('table',null,
        h('thead',null,h('tr',null,...['Mặt hàng','ĐVT','Số lượng','Tổng tiền'].map(c=>h('th',{key:c},c)))),
        h('tbody',null,Object.entries(byItem).length?Object.entries(byItem).map(([id,v])=>h('tr',{key:id},h('td',null,h('div',{style:{fontWeight:500}},v.name)),h('td',null,v.unit||'—'),h('td',null,v.qty.toLocaleString()),h('td',null,h('span',{style:{fontWeight:500,color:'var(--pri)'}},v.total.toLocaleString('vi-VN')+'đ')))):h('tr',null,h('td',{colSpan:4,className:'empty-st'},'Chưa có dữ liệu mặt hàng.'))),
        Object.entries(byItem).length?h('tfoot',null,h('tr',{style:{background:'var(--bg2)',fontWeight:700}},
          h('td',null,'TỔNG CỘNG'),
          h('td',null,'—'),
          h('td',null,totalItems.toLocaleString()),
          h('td',null,h('span',{style:{color:'var(--pri)'}},totalAmt.toLocaleString('vi-VN')+'đ'))
        )):null
      ))
    ),
    h('div',{className:'mobile-only report-mobile-section'},
      detailRows.length?detailRows.map((r,i)=>h('div',{key:'mdetail_'+r.id+'_'+i,className:'mobile-data-card'},
        h('div',{className:'mobile-data-head'},
          h('div',null,
            h('div',{className:'mobile-data-title'},r.itemName||'—'),
            h('div',{className:'mobile-data-sub'},r.nccName||'—')
          ),
          h('div',{className:'mobile-data-sub'},fmtPurchaseDate(r.orderDate))
        ),
        h('div',{className:'mobile-data-grid'},
          h('div',{className:'mobile-data-item'},h('b',null,'Số lượng'),h('span',null,r.qty.toLocaleString()+' '+(r.unit||''))),
          h('div',{className:'mobile-data-item'},h('b',null,'Đơn giá'),h('span',null,r.price?r.price.toLocaleString('vi-VN')+'đ':'—')),
          h('div',{className:'mobile-data-item'},h('b',null,'Thành tiền'),h('span',null,r.total.toLocaleString('vi-VN')+'đ')),
          h('div',{className:'mobile-data-item'},h('b',null,'VAT'),h('span',null,r.vatPercent+'%')),
          h('div',{className:'mobile-data-item'},h('b',null,'Thành tiền VAT'),h('span',null,r.amountAfterTax.toLocaleString('vi-VN')+'đ')),
          h('div',{className:'mobile-data-item'},h('b',null,'Hóa đơn'),h('span',null,r.invoiceNo||'—'))
        )
      )):h('div',{className:'card',style:{textAlign:'center',color:'var(--tx2)'}},'Chưa có chi tiết mua hàng.')
    ),
    h('div',{className:'tw desktop-only'},h('table',null,
      h('thead',null,h('tr',null,...['Mã đơn','Loại đơn','Ngày đặt','NCC','Mặt hàng','SL','Đơn giá','Thành tiền','VAT (%)','Thành tiền VAT'].map(c=>h('th',{key:c},c)))),
      h('tbody',null,detailRows.length?detailRows.map((r,i)=>h('tr',{key:r.id+'_'+i},h('td',null,r.id),h('td',null,r.purchaseTypeLabel),h('td',null,fmtPurchaseDate(r.orderDate)),h('td',null,r.nccName),h('td',null,r.itemName),h('td',null,r.qty.toLocaleString()+' '+(r.unit||'')),h('td',null,r.price?r.price.toLocaleString('vi-VN')+'đ':'—'),h('td',null,r.total.toLocaleString('vi-VN')+'đ'),h('td',null,r.vatPercent+'%'),h('td',null,h('span',{style:{fontWeight:500,color:'var(--pri)'}},r.amountAfterTax.toLocaleString('vi-VN')+'đ')))):h('tr',null,h('td',{colSpan:10,className:'empty-st'},'Chưa có chi tiết mua hàng.')))
    ))
  );
}

function MaterialOpeningForm({record,materials,month,onSave,onClose}){
  const build=(rec)=>rec?{...rec,qty:numFmt(rec.qty||0)}:{month:month||isoDate().slice(0,7),materialId:'',qty:0,note:''};
  const [f,sf]=useState(build(record));
  const setF=(k,v)=>sf(p=>({...p,[k]:v}));
  const save=()=>{
    const mat=(materials||[]).find(m=>m.id===f.materialId);
    if(!f.month){window.showToast('Chọn tháng.','warn');return;}
    if(!mat){window.showToast('Chọn nguyên vật liệu.','warn');return;}
    if(numFmt(f.qty)<0){window.showToast('Tồn đầu tháng không được âm.','warn');return;}
    onSave({
      ...f,
      month:f.month,
      materialId:mat.id,
      materialCode:mat.code||mat.id||'',
      materialName:mat.name||'',
      group:mat.group||'',
      unit:mat.unit||'',
      qty:numFmt(f.qty||0),
      note:f.note||''
    });
  };
  return h(Modal,{title:record?'Sửa tồn đầu tháng':'Thêm tồn đầu tháng',onClose},
    h('div',{className:'g2'},
      h(F,{label:'Tháng *'},h('input',{type:'month',value:f.month,onChange:e=>setF('month',e.target.value)})),
      h(F,{label:'Nguyên vật liệu *'},
        h('select',{value:f.materialId,onChange:e=>setF('materialId',e.target.value)},
          h('option',{value:''},'— Chọn nguyên vật liệu —'),
          (materials||[]).slice().sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'vi')).map(m=>h('option',{key:m.id,value:m.id},(m.code||m.id||'')+' - '+(m.name||'')))
        )
      )
    ),
    h('div',{className:'g2'},
      h(F,{label:'Tồn đầu tháng *'},h(NumInput,{value:f.qty,onChange:v=>setF('qty',v)})),
      h(F,{label:'Đơn vị'},h('input',{value:(materials||[]).find(m=>m.id===f.materialId)?.unit||record?.unit||'',readOnly:true,style:{background:'var(--bg2)'}}))
    ),
    h(F,{label:'Ghi chú'},h('textarea',{value:f.note||'',onChange:e=>setF('note',e.target.value),rows:2,placeholder:'Ghi chú nếu cần...'})),
    h(Row,null,
      h('button',{onClick:onClose},'Hủy'),
      h('button',{className:'bp',onClick:save},'Lưu')
    )
  );
}

/* --- Báo cáo NVL tồn và tiêu dùng --- */
function MaterialUsageReportTab({materials,purchases,monthOpenings,setMonthOpenings}){
  const currentMonth=isoDate().slice(0,7);
  const [month,setMonth]=useState(currentMonth);
  const [q,sq]=useState('');
  const [draftClosing,setDraftClosing]=useState({});
  const normalize=s=>String(s||'').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const monthLabel=ym=>{
    if(!ym) return '';
    const [y,m]=String(ym).split('-');
    return 'Tháng '+Number(m)+'/'+y;
  };
  const shiftMonth=(ym,delta)=>{
    const [y,m]=String(ym||currentMonth).split('-').map(Number);
    const d=new Date(y||new Date().getFullYear(),(m||1)-1,1);
    d.setMonth(d.getMonth()+delta);
    return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
  };
  const prevMonth=shiftMonth(month,-1);
  const parseMonthDate=ym=>{
    if(!ym||!/^\d{4}-\d{2}$/.test(String(ym))) return null;
    const [y,m]=String(ym).split('-').map(Number);
    return new Date(y,m-1,1);
  };
  const matchMaterial=line=>{
    const rawId=String(line?.itemId||'').trim().replace(/^M_/,'');
    const nameKey=normalize(line?.name);
    return (materials||[]).find(m=>{
      const id=normalize(m.id);
      const code=normalize(m.code);
      const name=normalize(m.name);
      return (rawId && (rawId===id||rawId===code)) || (nameKey && (nameKey===name || nameKey===code));
    })||null;
  };
  const importClosings=rows=>{
    const targetMonth=month||currentMonth;
    const mapped=(rows||[]).map(r=>{
      const code=String(r['Mã NVL']||r['Mã vật tư']||r['code']||'').trim();
      const name=String(r['Tên nguyên vật liệu']||r['Tên NVL']||r['Tên vật tư']||r['name']||'').trim();
      const found=(materials||[]).find(m=>{
        return (code && normalize(m.code||m.id)===normalize(code)) || (name && normalize(m.name)===normalize(name));
      });
      if(!found) return null;
      return {
        id:'TCK'+uid(),
        month:String(r['Tháng']||r['month']||targetMonth).trim()||targetMonth,
        materialId:found.id,
        materialCode:found.code||found.id||'',
        materialName:found.name||'',
        group:found.group||'',
        unit:found.unit||'',
        qty:numFmt(r['Tồn cuối tháng']||r['Tồn cuối']||r['Số lượng']||r['qty']||0),
        note:r['Ghi chú']||r['note']||'',
        createdAt:fmtDT(),
        updatedAt:fmtDT()
      };
    }).filter(Boolean);
    if(!mapped.length){window.showToast('File chưa có dòng tồn cuối tháng hợp lệ.','warn');return;}
    setMonthOpenings(prev=>{
      const next=[...(prev||[])];
      mapped.forEach(rec=>{
        const idx=next.findIndex(x=>x.month===rec.month&&x.materialId===rec.materialId);
        if(idx>=0) next[idx]={...next[idx],...rec,id:next[idx].id};
        else next.unshift(rec);
      });
      return next;
    });
    window.showToast('Đã nhập '+mapped.length+' dòng tồn cuối tháng','success');
  };
  const previousClosingMap=new Map((monthOpenings||[]).filter(x=>x.month===prevMonth).map(x=>[x.materialId,Number(x.qty)||0]));
  const currentClosingMap=new Map((monthOpenings||[]).filter(x=>x.month===month).map(x=>[x.materialId,Number(x.qty)||0]));
  const purchaseRows=(purchases||[]).filter(p=>p.status!=='cancelled').flatMap(p=>(p.lines||[]).map(l=>{
    const dt=parseAnyDate(p.orderDate||p.createdAt||p.updatedAt);
    if(!dt) return null;
    const ym=dt.getFullYear()+'-'+String(dt.getMonth()+1).padStart(2,'0');
    if(ym!==month) return null;
    const found=matchMaterial(l);
    return {
      materialId:found?.id||'EXT_'+normalize(l.name||l.itemId||uid()),
      materialCode:found?.code||'',
      materialName:found?.name||l.name||'',
      group:found?.group||'',
      unit:found?.unit||l.unit||'',
      qty:Number(l.qty)||0
    };
  })).filter(Boolean);
  const purchaseMap=new Map();
  purchaseRows.forEach(r=>{
    const cur=purchaseMap.get(r.materialId)||{qty:0,unit:r.unit||'',materialName:r.materialName||'',materialCode:r.materialCode||'',group:r.group||''};
    cur.qty+=r.qty;
    purchaseMap.set(r.materialId,cur);
  });
  const materialBase=(materials||[]).map(m=>({id:m.id,code:m.code||m.id||'',name:m.name||'',group:m.group||'',unit:m.unit||''}));
  const extraMaterials=[...new Set([
    ...purchaseRows.map(x=>x.materialId),
    ...(monthOpenings||[]).filter(x=>x.month===prevMonth).map(x=>x.materialId),
    ...(monthOpenings||[]).filter(x=>x.month===month).map(x=>x.materialId)
  ])].filter(id=>!materialBase.some(m=>m.id===id)).map(id=>{
    const found=materialBase.find(m=>m.id===id);
    if(found) return found;
    const pr=purchaseRows.find(x=>x.materialId===id);
    return {id,code:pr?.materialCode||'',name:pr?.materialName||'',group:pr?.group||'',unit:pr?.unit||''};
  });
  const activeMaterials=[...materialBase,...extraMaterials];
  const reportRows=activeMaterials
    .map(m=>{
      const opening=Number(previousClosingMap.get(m.id)||0);
      const incoming=Number(purchaseMap.get(m.id)?.qty||0);
      const ending=currentClosingMap.has(m.id)?Number(currentClosingMap.get(m.id)||0):null;
      const consumed=ending===null?null:(opening+incoming-ending);
      const flags=[];
      if(ending!==null&&consumed!==null&&consumed<0) flags.push('Tiêu dùng âm');
      if(ending!==null&&ending>(opening+incoming)) flags.push('Tồn cuối lớn hơn số có thể có');
      return {
        id:m.id,
        code:m.code||m.id||'',
        name:m.name||'',
        group:m.group||'',
        unit:m.unit||purchaseMap.get(m.id)?.unit||'',
        opening,
        incoming,
        ending,
        consumed,
        flags,
        note:ending===null?'Chưa nhập tồn cuối '+monthLabel(month):flags.join(' • ')
      };
    })
    .filter(r=>!q||[r.code,r.name,r.group].some(v=>normalize(v).includes(normalize(q))))
    .sort((a,b)=>{
      const af=a.flags?.length?1:0;
      const bf=b.flags?.length?1:0;
      if(bf!==af) return bf-af;
      const ai=Number(a.incoming)||0;
      const bi=Number(b.incoming)||0;
      if(bi!==ai) return bi-ai;
      return String(a.name||'').localeCompare(String(b.name||''),'vi');
    });
  useEffect(()=>{
    const next={};
    reportRows.forEach(r=>{ next[r.id]=r.ending===null?'':String(r.ending); });
    setDraftClosing(next);
  },[month,reportRows.map(r=>r.id+':'+(r.ending===null?'':r.ending)).join('|')]);
  const setClosing=(id,v)=>setDraftClosing(prev=>({...prev,[id]:v}));
  const saveClosings=()=>{
    if(!reportRows.length){window.showToast('Tháng này chưa có nguyên vật liệu phát sinh để nhập tồn cuối.','warn');return;}
    const now=fmtDT();
    setMonthOpenings(prev=>{
      const next=[...(prev||[])];
      reportRows.forEach(r=>{
        const raw=draftClosing[r.id];
        if(raw===''||raw===null||typeof raw==='undefined') return;
        const qty=Math.max(0,numFmt(raw||0));
        const idx=next.findIndex(x=>x.month===month&&x.materialId===r.id);
        const payload={
          month,
          materialId:r.id,
          materialCode:r.code||r.id||'',
          materialName:r.name||'',
          group:r.group||'',
          unit:r.unit||'',
          qty,
          note:'',
          updatedAt:now
        };
        if(idx>=0) next[idx]={...next[idx],...payload};
        else next.unshift({...payload,id:'TCK'+uid(),createdAt:now});
      });
      return next;
    });
    window.showToast('Đã lưu tồn cuối tháng','success');
  };
  const summary={
    opening:reportRows.reduce((s,r)=>s+r.opening,0),
    incoming:reportRows.reduce((s,r)=>s+r.incoming,0),
    ending:reportRows.reduce((s,r)=>s+(r.ending===null?0:r.ending),0),
    consumed:reportRows.reduce((s,r)=>s+(r.consumed===null?0:r.consumed),0),
    missing:reportRows.filter(r=>r.ending===null).length
  };
  const chartMaterialOptions=materialBase.filter(m=>m.name).sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'vi'));
  const availableYears=[...new Set([
    ...(monthOpenings||[]).map(x=>String(x.month||'').slice(0,4)).filter(Boolean),
    ...(purchases||[]).map(p=>{const d=parseAnyDate(p.orderDate||p.createdAt||p.updatedAt);return d?String(d.getFullYear()):'';}).filter(Boolean)
  ])].sort();
  const [chartMaterial,setChartMaterial]=useState('');
  const [chartYear,setChartYear]=useState(String((parseMonthDate(month)||new Date()).getFullYear()));
  const chartMonths=Array.from({length:12},(_,i)=>{
    const ym=chartYear+'-'+String(i+1).padStart(2,'0');
    const pm=shiftMonth(ym,-1);
    const matFilter=chartMaterial||'';
    const opening=(monthOpenings||[]).filter(x=>x.month===pm&&(!matFilter||x.materialId===matFilter)).reduce((s,x)=>s+(Number(x.qty)||0),0);
    const ending=(monthOpenings||[]).filter(x=>x.month===ym&&(!matFilter||x.materialId===matFilter)).reduce((s,x)=>s+(Number(x.qty)||0),0);
    const endingExists=(monthOpenings||[]).some(x=>x.month===ym&&(!matFilter||x.materialId===matFilter));
    const incoming=(purchases||[]).filter(p=>p.status!=='cancelled').flatMap(p=>(p.lines||[]).map(l=>({p,l}))).reduce((sum,item)=>{
      const d=parseAnyDate(item.p.orderDate||item.p.createdAt||item.p.updatedAt);
      if(!d) return sum;
      const ym2=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
      if(ym2!==ym) return sum;
      const found=matchMaterial(item.l);
      if(matFilter && found?.id!==matFilter) return sum;
      if(matFilter && !found && matFilter) return sum;
      return sum+(Number(item.l.qty)||0);
    },0);
    const consumed=endingExists?(opening+incoming-ending):0;
    const unit=matFilter?(chartMaterialOptions.find(m=>m.id===matFilter)?.unit||''):'';
    return {month:i+1,label:'T'+String(i+1),opening,incoming,ending:endingExists?ending:null,consumed,unit};
  });
  const chartMax=Math.max(...chartMonths.map(m=>m.consumed||0),0);
  const exportRows=reportRows.map(r=>({
    month:monthLabel(month),
    previousMonth:monthLabel(prevMonth),
    code:r.code,
    name:r.name,
    group:r.group,
    unit:r.unit,
    opening:r.opening,
    incoming:r.incoming,
    ending:r.ending===null?'':r.ending,
    consumed:r.consumed===null?'':r.consumed,
    note:r.note||''
  }));
  return h('div',null,
    h('div',{className:'ptitle'},h('i',{className:'ti ti-chart-histogram',style:{fontSize:20}}),'Báo cáo NVL tồn và tiêu dùng'),
    h('div',{className:'card',style:{marginBottom:'1rem'}},
      h('div',{style:{display:'grid',gridTemplateColumns:'1.2fr 1fr 1fr auto',gap:'0.75rem 1rem',alignItems:'end'}},
        h(F,{label:'Tìm nguyên vật liệu'},h('input',{value:q,onChange:e=>sq(e.target.value),placeholder:'Tên, mã, nhóm NVL...'})),
        h(F,{label:'Tháng báo cáo'},h('input',{type:'month',value:month,onChange:e=>setMonth(e.target.value||currentMonth)})),
        h('div',{style:{fontSize:12,color:'var(--tx2)',paddingBottom:8}},'Tiêu dùng tháng = Tồn cuối '+monthLabel(prevMonth)+' + Nhập tháng - Tồn cuối '+monthLabel(month)),
        h('div',{style:{display:'flex',gap:6,justifyContent:'flex-end',flexWrap:'wrap'}},
          h(ExportBtn,{onClick:()=>xlsxExport(exportRows,[['month','Tháng báo cáo'],['previousMonth','Tháng lấy tồn đầu'],['code','Mã NVL'],['name','Tên nguyên vật liệu'],['group','Nhóm NVL'],['unit','ĐVT'],['opening','Tồn đầu tháng'],['incoming','Nhập trong tháng'],['ending','Tồn cuối tháng'],['consumed','Tiêu dùng tháng'],['note','Ghi chú']],'Bao_cao_NVL_ton_va_tieu_dung')}),
          h(ImportBtn,{onFile:importClosings}),
          h('button',{className:'bp',onClick:saveClosings},h('i',{className:'ti ti-device-floppy',style:{fontSize:14}}),'Lưu tồn cuối tháng')
        )
      )
    ),
    h('div',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:'1rem',marginBottom:'1rem'}},
      h('div',{style:{background:'var(--bg2)',borderRadius:'var(--r)',padding:'12px 16px'}},h('div',{style:{fontSize:11,color:'var(--tx2)',marginBottom:4}},'Tổng tồn đầu tháng'),h('div',{style:{fontSize:24,fontWeight:600,color:'var(--pri)'}},summary.opening.toLocaleString('vi-VN'))),
      h('div',{style:{background:'var(--bg2)',borderRadius:'var(--r)',padding:'12px 16px'}},h('div',{style:{fontSize:11,color:'var(--tx2)',marginBottom:4}},'Tổng nhập trong tháng'),h('div',{style:{fontSize:24,fontWeight:600,color:'var(--pri)'}},summary.incoming.toLocaleString('vi-VN'))),
      h('div',{style:{background:'var(--bg2)',borderRadius:'var(--r)',padding:'12px 16px'}},h('div',{style:{fontSize:11,color:'var(--tx2)',marginBottom:4}},'Tổng tiêu dùng tháng'),h('div',{style:{fontSize:24,fontWeight:600,color:'var(--pri)'}},summary.consumed.toLocaleString('vi-VN'))),
      h('div',{style:{background:'var(--bg2)',borderRadius:'var(--r)',padding:'12px 16px'}},h('div',{style:{fontSize:11,color:'var(--tx2)',marginBottom:4}},'Dòng chưa nhập tồn cuối'),h('div',{style:{fontSize:24,fontWeight:600,color:summary.missing?'#C77D00':'var(--pri)'}},summary.missing))
    ),
    h('div',{className:'mobile-only report-mobile-section'},
      reportRows.length?reportRows.map(r=>h('div',{key:'mclosing_'+r.id,className:'mobile-data-card',style:r.flags?.length?{borderColor:'#C77D00',background:'#FFF8E7'}:{}} ,
        h('div',{className:'mobile-data-head'},
          h('div',null,
            h('div',{className:'mobile-data-title'},(r.code||r.id)+' - '+(r.name||'—')),
            h('div',{className:'mobile-data-sub'},(r.group||'Không nhóm')+(r.unit?' • '+r.unit:''))
          ),
          !!r.flags?.length&&h('div',{className:'mobile-data-sub',style:{color:'#8A5A00',fontWeight:600}},r.flags.join(' • '))
        ),
        h('div',{className:'mobile-data-grid'},
          h('div',{className:'mobile-data-item'},h('b',null,'Tồn đầu'),h('span',null,r.opening.toLocaleString('vi-VN'))),
          h('div',{className:'mobile-data-item'},h('b',null,'Nhập tháng'),h('span',null,r.incoming.toLocaleString('vi-VN')))
        ),
        h('div',{style:{marginTop:10}},
          h(F,{label:'Tồn cuối tháng'},h('input',{type:'number',min:0,step:'0.01',value:draftClosing[r.id]??'',onChange:e=>setClosing(r.id,e.target.value),placeholder:'Nhập tồn cuối...',style:{borderColor:r.flags?.length?'#C77D00':''}}))
        )
      )):h('div',{className:'card',style:{textAlign:'center',color:'var(--tx2)'}},'Tháng này chưa có nguyên vật liệu phát sinh hoặc tồn chuyển sang.')
    ),
    h('div',{className:'report-grid-2 desktop-only',style:{marginBottom:'1rem'}},
      h('div',{className:'tw'},h('table',null,
        h('thead',null,h('tr',null,...['Mã NVL','Tên nguyên vật liệu','Tồn đầu tháng','Nhập trong tháng','Tồn cuối tháng','ĐVT'].map(c=>h('th',{key:c},c)))),
        h('tbody',null,reportRows.length?reportRows.map(r=>h('tr',{key:r.id,style:r.flags?.length?{background:'#FFF8E7'}:{}},
          h('td',null,h('span',{style:{fontWeight:500,color:'var(--pri)'}},r.code||r.id)),
          h('td',null,
            h('div',{style:{fontWeight:500}},r.name||'—'),
            !!r.flags?.length&&h('div',{style:{display:'flex',gap:4,flexWrap:'wrap',marginTop:4}},r.flags.map(flag=>h('span',{key:flag,className:'badge',style:{background:'#FFF3CD',color:'#8A5A00'}},flag)))
          ),
          h('td',null,r.opening.toLocaleString('vi-VN')),
          h('td',null,r.incoming.toLocaleString('vi-VN')),
          h('td',null,h('input',{type:'number',min:0,step:'0.01',value:draftClosing[r.id]??'',onChange:e=>setClosing(r.id,e.target.value),placeholder:'Nhập tồn cuối...',style:{maxWidth:140,borderColor:r.flags?.length?'#C77D00':''}})),
          h('td',null,r.unit||'—')
        )):h('tr',null,h('td',{colSpan:6,className:'empty-st'},'Tháng này chưa có nguyên vật liệu phát sinh hoặc tồn chuyển sang.')))
      )),
      h('div',{className:'card'},
        h('div',{style:{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap',marginBottom:10}},
          h('div',{style:{fontWeight:600,color:'var(--pri3)'}},'Đồ thị tiêu dùng NVL theo tháng'),
          h('div',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:'0 1rem',flex:'1 1 420px'}},
            h(F,{label:'Nguyên vật liệu'},h('select',{value:chartMaterial,onChange:e=>setChartMaterial(e.target.value)},h('option',{value:''},'Tất cả nguyên vật liệu'),chartMaterialOptions.map(x=>h('option',{key:x.id,value:x.id},x.name)))),
            h(F,{label:'Năm'},h('select',{value:chartYear,onChange:e=>setChartYear(e.target.value)},(availableYears.length?availableYears:[String(new Date().getFullYear())]).map(y=>h('option',{key:y,value:y},y))))
          )
        ),
        h('div',{className:'chart-scroll'},
          h('div',{className:'chart-bars-12'},
            chartMonths.map(m=>h('div',{key:m.month,style:{display:'flex',flexDirection:'column',alignItems:'center',gap:6}},
              h('div',{style:{fontSize:11,color:'var(--tx2)',minHeight:30,textAlign:'center'}},(m.consumed||0).toLocaleString('vi-VN')),
              h('div',{style:{height:160,width:'100%',display:'flex',alignItems:'flex-end',justifyContent:'center',background:'linear-gradient(180deg,#f8fbf9,transparent)',borderRadius:8}},
                h('div',{style:{width:'78%',height:(chartMax?Math.max(10,Math.round((m.consumed/chartMax)*150)):4),background:'linear-gradient(180deg,#8fcf6d,#2d6a4f)',borderRadius:'8px 8px 2px 2px',transition:'height .2s ease'}})
              ),
              h('div',{style:{fontSize:12,fontWeight:600,color:'var(--pri3)'}},m.label),
              h('div',{style:{fontSize:11,color:'var(--tx2)',textAlign:'center'}},(m.unit||''))
            ))
          )
        ),
        h('div',{style:{fontSize:12,color:'var(--tx2)',marginTop:10}},'Bảng bên trái hiện sẵn các nguyên vật liệu phát sinh trong tháng để nhập tồn cuối trực tiếp.')
      )
    ),
    h('div',{className:'mobile-only report-mobile-section'},
      reportRows.length?reportRows.map(r=>h('div',{key:'mreport_'+r.id,className:'mobile-data-card',style:r.flags?.length?{borderColor:'#C77D00',background:'#FFF8E7'}:{}} ,
        h('div',{className:'mobile-data-head'},
          h('div',null,
            h('div',{className:'mobile-data-title'},r.name||'—'),
            h('div',{className:'mobile-data-sub'},(r.code||r.id)+(r.group?' • '+r.group:''))
          ),
          h('div',{className:'mobile-data-sub'},r.unit||'—')
        ),
        h('div',{className:'mobile-data-grid'},
          h('div',{className:'mobile-data-item'},h('b',null,'Tồn đầu'),h('span',null,r.opening.toLocaleString('vi-VN'))),
          h('div',{className:'mobile-data-item'},h('b',null,'Nhập tháng'),h('span',null,r.incoming.toLocaleString('vi-VN'))),
          h('div',{className:'mobile-data-item'},h('b',null,'Tồn cuối'),h('span',null,r.ending===null?'—':r.ending.toLocaleString('vi-VN'))),
          h('div',{className:'mobile-data-item'},h('b',null,'Tiêu dùng'),h('span',null,r.consumed===null?'Chưa nhập tồn cuối':r.consumed.toLocaleString('vi-VN')))
        ),
        h('div',{style:{marginTop:8,fontSize:12,color:r.flags?.length?'#8A5A00':'var(--tx2)'}},r.note||'—')
      )):h('div',{className:'card',style:{textAlign:'center',color:'var(--tx2)'}},'Chưa có dữ liệu NVL theo tháng đã chọn.')
    ),
    h('div',{className:'tw desktop-only'},h('table',null,
      h('thead',null,h('tr',null,...['Mã NVL','Tên nguyên vật liệu','Nhóm NVL','ĐVT','Tồn đầu tháng','Nhập trong tháng','Tồn cuối tháng','Tiêu dùng tháng','Ghi chú'].map(c=>h('th',{key:c},c)))),
      h('tbody',null,reportRows.length?reportRows.map(r=>h('tr',{key:r.id,style:r.flags?.length?{background:'#FFF8E7'}:{}},
        h('td',null,h('span',{style:{fontWeight:500,color:'var(--pri)'}},r.code||r.id)),
        h('td',null,
          h('div',{style:{fontWeight:500}},r.name||'—'),
          !!r.flags?.length&&h('div',{style:{display:'flex',gap:4,flexWrap:'wrap',marginTop:4}},r.flags.map(flag=>h('span',{key:flag,className:'badge',style:{background:'#FFF3CD',color:'#8A5A00'}},flag)))
        ),
        h('td',null,r.group||'—'),
        h('td',null,r.unit||'—'),
        h('td',null,r.opening.toLocaleString('vi-VN')),
        h('td',null,r.incoming.toLocaleString('vi-VN')),
        h('td',null,r.ending===null?'—':r.ending.toLocaleString('vi-VN')),
        h('td',null,h('span',{style:{fontWeight:600,color:r.consumed===null?'#C77D00':'var(--pri)'}},r.consumed===null?'Chưa nhập tồn cuối':r.consumed.toLocaleString('vi-VN'))),
        h('td',null,r.note||'—')
      )):h('tr',null,h('td',{colSpan:9,className:'empty-st'},'Chưa có dữ liệu NVL theo tháng đã chọn.')))
    ))
  );
}

function PowderDebtReportTab({customers}){
  const storageKey='scf_powdersales';
  const [rows]=useLS(storageKey,[]);
  const today=fmtDate().split('/').reverse().join('-');
  const currentMonth=today.slice(0,7);
  const initialRange=reportMonthDateRange(currentMonth);
  const [monthFilter,setMonthFilter]=useState(currentMonth);
  const [df,sdf]=useState(initialRange.from);
  const [dt,sdt]=useState(initialRange.to);
  const [customer,scustomer]=useState('');
  useEffect(()=>{
    if(!monthFilter)return;
    const range=reportMonthDateRange(monthFilter);
    sdf(range.from);sdt(range.to);
  },[monthFilter]);
  const customerOptions=[...new Set((customers||[]).map(c=>c.name).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'vi'));
  const numMoney=v=>Number(String(v??'').replace(/[^\d-]/g,''))||0;
  const parseDate=s=>{if(!s)return null;const v=String(s).trim();if(/^\d{4}-\d{2}-\d{2}$/.test(v)){const[y,m,d]=v.split('-');return new Date(Number(y),Number(m)-1,Number(d));}const[d,m,y]=v.split('/');return new Date(Number(y),Number(m)-1,Number(d));};
  const inRange=d=>{const dt2=parseDate(d);if(!dt2||Number.isNaN(dt2.getTime()))return false;const f2=df?parseDate(df):null;const t=dt?parseDate(dt):null;if(f2&&dt2<f2)return false;if(t&&dt2>t)return false;return true;};
  const list=(rows||[]).filter(r=>inRange(r.date)&&(!customer||r.customer===customer)).slice().sort((a,b)=>parseVNDateKey(a.date)-parseVNDateKey(b.date));
  const total=list.reduce((s,r)=>s+numMoney(r.amount),0);
  const fmtMoney=n=>numMoney(n).toLocaleString('vi-VN');
  return h('div',null,
    h('div',{className:'ptitle'},h('i',{className:'ti ti-report-money',style:{fontSize:20}}),'Báo cáo công nợ'),
    h('div',{className:'card',style:{marginBottom:'1rem'}} ,
      h('div',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:'0.75rem 1rem'}} ,
        h(F,{label:'Tháng'},h('input',{type:'month',value:monthFilter,onChange:e=>setMonthFilter(e.target.value)})),
        h(F,{label:'Từ ngày'},h('input',{type:'date',value:df,onChange:e=>{setMonthFilter('');sdf(e.target.value);}})),
        h(F,{label:'Đến ngày'},h('input',{type:'date',value:dt,onChange:e=>{setMonthFilter('');sdt(e.target.value);}})),
        h(F,{label:'Khách hàng'},h('select',{value:customer,onChange:e=>scustomer(e.target.value)},h('option',{value:''},'Tất cả khách hàng'),customerOptions.map(c=>h('option',{key:c,value:c},c))))
      ),
      h('div',{style:{display:'flex',justifyContent:'flex-end',marginTop:10}},
        h(ExportBtn,{onClick:()=>xlsxExport(list,[['date','Ngày'],['qtyQua','SL'],['weight','Khối lượng'],['price','Đơn giá'],['amount','Thành tiền'],['status','Tình trạng'],['customer','Khách hàng'],['driverName','Lái xe']],'Bao_cao_cong_no')})
      )
    ),
    h('div',{className:'mobile-only report-mobile-section'},
      list.length?list.map(r=>h('div',{key:'debt_'+r.id,className:'mobile-data-card'},
        h('div',{className:'mobile-data-head'},
          h('div',{className:'mobile-data-title'},r.customer||'—'),
          h('div',{className:'mobile-data-sub'},r.date||'—')
        ),
        h('div',{className:'mobile-data-grid'},
          h('div',{className:'mobile-data-item'},h('b',null,'SL'),h('span',null,Number(r.weight)||0)),
          h('div',{className:'mobile-data-item'},h('b',null,'Đơn vị'),h('span',null,'kg')),
          h('div',{className:'mobile-data-item'},h('b',null,'Đơn giá'),h('span',null,fmtMoney(r.price))),
          h('div',{className:'mobile-data-item'},h('b',null,'Thành tiền'),h('span',null,fmtMoney(r.amount)))
        )
      )):h('div',{className:'card',style:{textAlign:'center',color:'var(--tx2)'}},'Chưa có dữ liệu công nợ.')
    ),
    h('div',{className:'tw desktop-only',style:{overflowX:'auto'}},
      h('table',null,
        h('thead',null,h('tr',null,...['Ngày','SL','Đơn vị','Đơn giá','Thành tiền'].map(c=>h('th',{key:c},c)))),
        h('tbody',null,list.length?list.map(r=>h('tr',{key:r.id},
          h('td',null,r.date||'—'),
          h('td',null,Number(r.weight)||0),
          h('td',null,'kg'),
          h('td',null,fmtMoney(r.price)),
          h('td',null,h('span',{style:{fontWeight:500,color:'var(--pri)'}},fmtMoney(r.amount)))
        )):h('tr',null,h('td',{colSpan:5,className:'empty-st'},'Chưa có dữ liệu công nợ.'))),
        h('tfoot',null,h('tr',null,
          h('td',{style:{fontWeight:700,background:'#fff200'}},'TỔNG'),
          h('td',{style:{background:'#fff200'}},''),
          h('td',{style:{background:'#fff200'}},''),
          h('td',{style:{background:'#fff200'}},''),
          h('td',{style:{fontWeight:700,background:'#fff200'}},fmtMoney(total))
        ))
      )
    )
  );
}

function SyncDataReportTab(){
  const readReport=()=>window.scfGetSyncReport?window.scfGetSyncReport():{status:navigator.onLine?'idle':'offline',pending:0,online:navigator.onLine,serverReady:false,items:[]};
  const[report,setReport]=useState(readReport);
  const[busy,setBusy]=useState(false);
  useEffect(()=>{
    const update=()=>setReport(readReport());
    window.addEventListener('scf-sync-state',update);
    window.addEventListener('online',update);
    window.addEventListener('offline',update);
    return()=>{window.removeEventListener('scf-sync-state',update);window.removeEventListener('online',update);window.removeEventListener('offline',update);};
  },[]);
  const retry=async()=>{
    if(busy)return;
    setBusy(true);
    try{await window.scfFlushPendingWrites?.();}
    finally{setBusy(false);setReport(readReport());}
  };
  const pending=Number(report.pending)||0;
  const metrics=Array.isArray(report.metrics)?report.metrics:[];
  const successful=metrics.filter(item=>item.ok);
  const latestMetric=metrics[0]||null;
  const averageMs=successful.length?Math.round(successful.reduce((sum,item)=>sum+(Number(item.durationMs)||0),0)/successful.length):0;
  const patchCount=metrics.filter(item=>item.mode==='patch').length;
  const healthy=report.online&&report.serverReady&&!pending&&report.status!=='error';
  const statusLabel=!report.online?'Ngoại tuyến':pending?'Chờ đồng bộ ('+pending+')':report.status==='syncing'?'Đang đồng bộ':'Đã đồng bộ';
  const statusColor=healthy?'#0F6E56':report.status==='syncing'?'#185FA5':'#8A5A00';
  const formatTime=value=>{
    if(!value)return '—';
    const date=new Date(value);
    return Number.isNaN(date.getTime())?'—':date.toLocaleString('vi-VN');
  };
  const formatBytes=value=>{
    const bytes=Number(value)||0;
    if(bytes>=1024*1024)return (bytes/1024/1024).toFixed(2)+' MB';
    if(bytes>=1024)return (bytes/1024).toFixed(1)+' KB';
    return bytes+' B';
  };
  return h('div',null,
    h('div',{className:'ptitle'},h('i',{className:'ti ti-cloud-data-connection',style:{fontSize:20}}),'Đồng bộ dữ liệu'),
    h('div',{className:'g3',style:{marginBottom:'1rem'}},
      h('div',{className:'sc'},h('div',{style:{fontSize:11,color:'var(--tx2)',marginBottom:5}},'TRẠNG THÁI'),h('div',{style:{fontSize:18,fontWeight:700,color:statusColor}},statusLabel)),
      h('div',{className:'sc'},h('div',{style:{fontSize:11,color:'var(--tx2)',marginBottom:5}},'KẾT NỐI MẠNG'),h('div',{style:{fontSize:18,fontWeight:700,color:report.online?'#0F6E56':'#A32D2D'}},report.online?'Đang trực tuyến':'Mất kết nối')),
      h('div',{className:'sc'},h('div',{style:{fontSize:11,color:'var(--tx2)',marginBottom:5}},'MÁY CHỦ DỮ LIỆU'),h('div',{style:{fontSize:18,fontWeight:700,color:report.serverReady?'#0F6E56':'#A32D2D'}},report.serverReady?'Sẵn sàng':'Chưa kết nối'))
    ),
    h('div',{className:'g3',style:{marginBottom:'1rem'}},
      h('div',{className:'sc'},h('div',{style:{fontSize:11,color:'var(--tx2)',marginBottom:5}},'LẦN LƯU GẦN NHẤT'),h('div',{style:{fontSize:18,fontWeight:700,color:latestMetric?.ok?'#0F6E56':latestMetric?'#A32D2D':'var(--tx2)'}},latestMetric?latestMetric.durationMs+' ms':'Chưa có dữ liệu'),latestMetric&&h('div',{style:{fontSize:12,color:'var(--tx2)',marginTop:4}},latestMetric.mode==='patch'?'Chỉ gửi đơn thay đổi':'Gửi toàn bộ nhóm dữ liệu')),
      h('div',{className:'sc'},h('div',{style:{fontSize:11,color:'var(--tx2)',marginBottom:5}},'TRUNG BÌNH LƯU'),h('div',{style:{fontSize:18,fontWeight:700}},successful.length?averageMs+' ms':'—'),h('div',{style:{fontSize:12,color:'var(--tx2)',marginTop:4}},successful.length+' lần thành công gần nhất')),
      h('div',{className:'sc'},h('div',{style:{fontSize:11,color:'var(--tx2)',marginBottom:5}},'LƯU NHANH THEO ĐƠN'),h('div',{style:{fontSize:18,fontWeight:700,color:'#185FA5'}},patchCount+' lần'),h('div',{style:{fontSize:12,color:'var(--tx2)',marginTop:4}},'Trong '+metrics.length+' lần lưu gần nhất'))
    ),
    h('div',{className:'card'},
      h('div',{style:{display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,flexWrap:'wrap',marginBottom:12}},
        h('div',null,
          h('div',{style:{fontWeight:700,color:'var(--pri3)'}},pending?'Dữ liệu đang chờ gửi':'Không có dữ liệu chờ'),
          h('div',{style:{fontSize:12,color:'var(--tx2)',marginTop:3}},pending?'Mỗi dòng là một nhóm dữ liệu, không phải số bản ghi.':'Các thay đổi trên máy này đã được gửi lên máy chủ.')
        ),
        h('button',{className:'bp',type:'button',onClick:retry,disabled:busy||!report.online||!report.serverReady},
          h('i',{className:'ti '+(busy?'ti-refresh spin':'ti-cloud-upload')}),busy?'Đang thử lại...':'Đồng bộ lại'
        )
      ),
      pending?h('div',{className:'tw'},h('table',null,
        h('thead',null,h('tr',null,h('th',null,'Nhóm dữ liệu'),h('th',null,'Dung lượng gửi'),h('th',null,'Số lần thử lại'),h('th',null,'Thời điểm đưa vào hàng chờ'),h('th',null,'Tình trạng'))),
        h('tbody',null,(report.items||[]).map(item=>h('tr',{key:item.key},
          h('td',null,h('b',null,item.label)),
          h('td',null,formatBytes(item.bytes)),
          h('td',null,item.attempts||0),
          h('td',null,formatTime(item.updatedAt)),
          h('td',null,h('span',{className:'badge',style:{background:'#FFF3CD',color:'#8A5A00'}},'Chờ đồng bộ'))
        )))
      )):h('div',{className:'empty-st',style:{padding:'2rem 1rem'}},h('i',{className:'ti ti-circle-check',style:{fontSize:28,color:'#0F6E56',display:'block',marginBottom:7}}),'Dữ liệu đã được đồng bộ đầy đủ.'),
      report.detail&&h('div',{style:{fontSize:12,color:'var(--tx2)',marginTop:10}},'Thông tin gần nhất: '+report.detail)
    ),
    metrics.length?h('div',{className:'card',style:{marginTop:'1rem'}},
      h('div',{style:{fontWeight:700,color:'var(--pri3)',marginBottom:10}},'30 lần lưu gần nhất'),
      h('div',{className:'tw'},h('table',null,
        h('thead',null,h('tr',null,h('th',null,'Thời điểm'),h('th',null,'Cách lưu'),h('th',null,'Dung lượng gửi'),h('th',null,'Phản hồi'),h('th',null,'Kết quả'))),
        h('tbody',null,metrics.map((item,index)=>h('tr',{key:item.at+'-'+index},
          h('td',null,formatTime(item.at)),
          h('td',null,item.mode==='patch'?'Theo đơn thay đổi':'Toàn bộ dữ liệu'),
          h('td',null,formatBytes(item.bytes)),
          h('td',null,(Number(item.durationMs)||0)+' ms'),
          h('td',null,h('span',{className:'badge',style:{background:item.ok?'#DFF3EA':'#FDE2E2',color:item.ok?'#0F6E56':'#A32D2D'}},item.ok?'Thành công':'Lỗi'))
        )))
      ))
    ):null
  );
}

// V1012: RAM máy chủ cơ sở dữ liệu (Supabase Metrics API, máy chủ đo mỗi 5 phút).
const SCF_HEALTH_LEVEL_TEXT={ok:'Ổn định',warn:'Căng — đang theo dõi',danger:'Sắp quá tải — nên Restart project',unknown:'Chưa đọc được số liệu'};
const SCF_HEALTH_LIMITS_CLIENT={warn:85,danger:92};
const SCF_HEALTH_LEVEL_COLOR={ok:'#16835d',warn:'#b26a00',danger:'#b42318',unknown:'#64748b'};
function scfSupabaseRestartUrl(){const ref=String(typeof SUPA_URL==='string'?SUPA_URL:'').replace(/^https?:\/\//,'').split('.')[0];return 'https://supabase.com/dashboard/project/'+(ref||'_')+'/settings/general';}
function scfHealthGb(bytes){const n=Number(bytes);return Number.isFinite(n)?(n/1073741824).toFixed(2).replace('.',',')+' GB':'—';}
// Gộp số đo 5 phút thành từng giờ (lấy mức cao nhất trong giờ) cho biểu đồ 24 giờ.
function scfHealthHourly(history){
  const rank={unknown:0,ok:1,warn:2,danger:3},map=new Map();
  for(const row of Array.isArray(history)?history:[]){
    const t=Date.parse(row.at);if(!Number.isFinite(t))continue;
    const hour=Math.floor(t/3600000)*3600000,cur=map.get(hour)||{at:hour,usedPct:null,swapUsed:null,level:'unknown',samples:0};
    cur.samples++;
    if(row.usedPct!==null&&row.usedPct!==undefined)cur.usedPct=Math.max(cur.usedPct??0,Number(row.usedPct));
    if(row.swapUsed!==null&&row.swapUsed!==undefined)cur.swapUsed=Math.max(cur.swapUsed??0,Number(row.swapUsed));
    if(rank[row.level]>rank[cur.level])cur.level=row.level;
    map.set(hour,cur);
  }
  return [...map.values()].sort((a,b)=>a.at-b.at);
}
function scfHealthAlert(health){
  const cur=health?.current;if(!cur)return null;
  if(cur.level==='danger')return {level:'danger',text:'Máy chủ sắp quá tải RAM ('+cur.reasons.join('; ')+'). Nếu app chậm hoặc lỗi kết nối: Supabase → Settings → General → Restart project.'};
  if(cur.level==='warn')return {level:'warn',text:'RAM máy chủ đang căng ('+cur.reasons.join('; ')+').'};
  return null;
}
// V1014: tách dữ liệu đơn & chuyến — bước 2: công tắc (luôn TẮT ở bản này) + CHẠY THỬ (chỉ đếm, không chuyển dữ liệu).
async function scfArchiveCall(operation,extra={},timeoutMs=60000){
  const {data,error}=await invokeScfAuth({body:{action:'order_archive',operation,...extra}},timeoutMs);
  if(error)throw Error(error.message||'Máy chủ chưa trả lời.');
  if(data?.error)throw Error(data.error);
  return data||{};
}
function scfArchiveMb(bytes){const n=Number(bytes)||0;return (n/1048576).toFixed(n>=10485760?1:2).replace('.',',')+' MB';}
function scfArchiveVnDate(value){const s=String(value||'').slice(0,10);return /^\d{4}-\d{2}-\d{2}$/.test(s)?s.split('-').reverse().join('/'):'—';}
const SCF_ARCHIVE_RUN_LABELS={dry_run:'Chạy thử',move:'Chuyển sang kho lưu',restore_all:'Gộp trả lại toàn bộ',error:'Lỗi — dữ liệu giữ nguyên',skip:'Bỏ qua'};
const SCF_ARCHIVE_KEEP_REASONS={editedLastHour:'vừa sửa trong 1 giờ',openTrip:'đang giao / chờ duyệt',tripStays:'có chuyến còn mới',orderStays:'có đơn còn mới',warehouseLinkStays:'có đơn kho liên quan còn mới',undated:'không có ngày giao',noId:'không có mã',duplicateId:'trùng mã',alreadyArchived:'mã đã có trong kho lưu'};
function scfArchiveRunSummary(run){
  const r=run?.result||{};
  if(run?.mode==='error'||r.ok===false&&r.error)return r.error||'Lỗi';
  if(run?.mode==='restore_all')return 'Trả về '+Number(r.orders?.returned||0).toLocaleString('vi-VN')+' đơn, '+Number(r.trips?.returned||0).toLocaleString('vi-VN')+' chuyến · công tắc TẮT';
  if(run?.mode==='move'){
    const reasons=['orders','trips'].flatMap(k=>Object.entries(r[k]?.keptReasons||{}).map(([w,n])=>n+' '+(k==='orders'?'đơn':'chuyến')+' '+(SCF_ARCHIVE_KEEP_REASONS[w]||w)));
    return 'Chuyển '+Number(r.orders?.moved||0).toLocaleString('vi-VN')+' đơn, '+Number(r.trips?.moved||0).toLocaleString('vi-VN')+' chuyến'
      +(r.hotBytesBefore?' · khối hằng ngày '+scfArchiveMb(r.hotBytesBefore)+' → '+scfArchiveMb(r.hotBytesAfter):'')
      +(r.ms?' · '+(Number(r.totalMs||r.ms)/1000).toFixed(1).replace('.',',')+' giây':'')
      +(reasons.length?' · giữ lại: '+reasons.join(', '):'');
  }
  if(run?.mode==='dry_run')return 'Sẽ chuyển '+Number(r.orders?.move||0).toLocaleString('vi-VN')+' đơn, '+Number(r.trips?.move||0).toLocaleString('vi-VN')+' chuyến';
  return '';
}
function ScfArchivePanel(){
  const[info,setInfo]=useState(null),[busy,setBusy]=useState(''),[error,setError]=useState(''),[plan,setPlan]=useState(null),[notice,setNotice]=useState('');
  const load=async()=>{setError('');try{const d=await scfArchiveCall('status');setInfo(d);if(!plan){const dry=(d.runs||[]).find(r=>r.mode==='dry_run');if(dry)setPlan({...dry.result,at:dry.at,actor:dry.actor});}}catch(e){setError(e.message);}};
  useEffect(()=>{load();},[]);
  const after=()=>{window.scfArchiveResetInfo?.();return load();};
  // Máy chủ chạy bằng lịch trong vòng 1 phút: theo dõi tới khi có kết quả mới (tối đa ~4 phút).
  const waitScheduled=async mode=>{
    const before=Math.max(0,...((info?.runs||[]).map(r=>Number(r.id)||0)));
    setNotice('Đã xếp lịch — máy chủ sẽ '+(mode==='move'?'sao lưu rồi chuyển':'chụp lại rồi gộp trả lại')+' trong vòng 1 phút. Có thể để trang này mở để xem kết quả.');
    window.scfArchiveResetInfo?.();
    for(let i=0;i<24;i++){
      await new Promise(done=>setTimeout(done,10000));
      let d=null;try{d=await scfArchiveCall('status');}catch{continue;}
      setInfo(d);
      const fresh=(d.runs||[]).find(r=>Number(r.id)>before&&(r.mode===mode||r.mode==='error'));
      if(fresh&&!d.pending){if(fresh.mode==='error'){setNotice('');setError('Chưa chạy được (dữ liệu giữ nguyên): '+scfArchiveRunSummary(fresh));}else setNotice(scfArchiveRunSummary(fresh));window.scfArchiveResetInfo?.();return;}
    }
    setNotice('Máy chủ chưa báo kết quả sau 4 phút — tải lại trang này sau ít phút để xem.');
  };
  const run=async(key,task)=>{setBusy(key);setError('');setNotice('');try{await task();}catch(e){setError(e.message);}finally{setBusy('');}};
  const dryRun=()=>run('dry',async()=>{const d=await scfArchiveCall('dry_run');setPlan({...d.plan,at:new Date().toISOString()});await load();});
  const state=info?.state,enabled=state?.enabled===true;
  const archived=(info?.archive||[]).reduce((t,r)=>{const k=r.kind==='trips'?'trips':'orders';t[k].count+=Number(r.item_count)||0;t[k].bytes+=Number(r.bytes)||0;t[k].days++;t.from=!t.from||r.day<t.from?r.day:t.from;t.to=!t.to||r.day>t.to?r.day:t.to;return t;},{orders:{count:0,bytes:0,days:0},trips:{count:0,bytes:0,days:0},from:'',to:''});
  const hasArchive=archived.orders.count+archived.trips.count>0;
  const toggle=()=>run('toggle',async()=>{
    if(!enabled){
      const ok=await window.scfConfirm('Bật tách dữ liệu đơn & chuyến?\n\n• Mỗi đêm 0h05 máy chủ tự chuyển đơn/chuyến cũ hơn '+(state?.keepDays||7)+' ngày sang kho lưu (sao lưu lúc 23h40 trước đó).\n• Từ lúc bật, app CŨ (trước V1017, kể cả FACE MASK bản cũ) KHÔNG lưu được đơn/chuyến — hãy cập nhật app trên mọi máy.\n• Xem ngày/tháng cũ vẫn được, app tự tải từ kho lưu.\n\nBật xong, bấm "Chuyển ngay" để chuyển lần đầu (hoặc chờ 0h05).','Bật kho lưu đơn cũ',false,'Bật');
      if(!ok)return;
    }else{
      const ok=await window.scfConfirm('Tắt tách dữ liệu?\n\nTừ đêm nay máy chủ KHÔNG chuyển thêm. Đơn/chuyến đã ở kho lưu vẫn nằm trong kho lưu và vẫn xem được. Muốn đưa tất cả về như cũ thì dùng "Gộp trả lại toàn bộ".','Tắt kho lưu đơn cũ',true,'Tắt');
      if(!ok)return;
    }
    await scfArchiveCall('save_settings',{enabled:!enabled,keepDays:state?.keepDays||7});
    setNotice(enabled?'Đã tắt. Máy chủ sẽ không chuyển thêm.':'Đã bật. Bấm "Chuyển ngay" để chuyển lần đầu, hoặc để máy chủ tự chuyển lúc 0h05.');
    await after();
  });
  const moveNow=()=>run('move',async()=>{
    const ok=await window.scfConfirm('Chuyển ngay đơn/chuyến cũ hơn '+(state?.keepDays||7)+' ngày sang kho lưu?\n\n• Máy chủ sao lưu trước, rồi chuyển trong một lần; đếm lại trước/sau, lệch là tự hủy, dữ liệu giữ nguyên.\n• Máy chủ chạy trong vòng 1 phút sau khi bấm; lần đầu mất khoảng 10–60 giây, trong lúc đó việc lưu đơn của người khác phải chờ.\n• Nên bấm lúc vắng người dùng, tốt nhất ngay sau khi Restart project.','Chuyển ngay',false,'Chuyển');
    if(!ok)return;
    await scfArchiveCall('move_now',{},30000);
    await waitScheduled('move');
  });
  const restoreAll=()=>run('restore',async()=>{
    const ok=await window.scfConfirm('Gộp trả lại TOÀN BỘ kho lưu về khối đơn hằng ngày?\n\n• Toàn bộ '+archived.orders.count.toLocaleString('vi-VN')+' đơn và '+archived.trips.count.toLocaleString('vi-VN')+' chuyến cũ quay về như trước khi tách.\n• Công tắc tự TẮT. Khối đơn hằng ngày sẽ lớn lại (máy chủ nặng RAM như trước).\n• Chỉ dùng khi tách dữ liệu gây lỗi.','Gộp trả lại toàn bộ',true,'Gộp trả lại');
    if(!ok)return;
    await scfArchiveCall('restore_all',{},30000);
    await waitScheduled('restore_all');
  });
  const row=(label,p)=>p&&h('tr',{key:label},h('td',null,h('b',null,label)),
    h('td',null,(Number(p.total)||0).toLocaleString('vi-VN'),h('div',{className:'scf-archive-sub'},scfArchiveMb(p.bytesTotal))),
    h('td',null,h('span',{style:{color:'#16835d',fontWeight:700}},(Number(p.keep)+Number(p.undated||0)).toLocaleString('vi-VN')),h('div',{className:'scf-archive-sub'},scfArchiveMb(p.bytesKeep)+(p.oldestKeep?' · từ '+scfArchiveVnDate(p.oldestKeep):''))),
    h('td',null,h('span',{style:{color:'#185FA5',fontWeight:700}},(Number(p.move)||0).toLocaleString('vi-VN')),h('div',{className:'scf-archive-sub'},scfArchiveMb(p.bytesMove)+(p.newestMove?' · đến '+scfArchiveVnDate(p.newestMove):''))),
    h('td',null,(p.months||[]).map(m=>h('div',{key:m.month,className:'scf-archive-sub'},'Tháng '+m.month.slice(5)+'/'+m.month.slice(0,4)+': '+Number(m.count).toLocaleString('vi-VN')+' · '+scfArchiveMb(m.bytes)))));
  const pct=plan?.orders?.bytesTotal?Math.round(100-(Number(plan.orders.bytesKeep)/Number(plan.orders.bytesTotal))*100):null;
  const runs=(info?.runs||[]).filter(r=>r.mode!=='restore').slice(0,6);
  return h('div',{className:'card scf-archive-panel'},
    h('div',{className:'scf-usage-section-title'},'Tách dữ liệu đơn & chuyến (giữ '+(state?.keepDays||7)+' ngày gần nhất, phần cũ chuyển sang kho lưu)'),
    h('div',{className:'scf-archive-head'},
      h('span',{className:'scf-archive-switch '+(enabled?'on':'off')},h('i',{className:'ti '+(enabled?'ti-toggle-right':'ti-toggle-left')}),enabled?' Công tắc: BẬT':' Công tắc: TẮT'),
      h('span',{className:'scf-archive-note'},enabled?'Sao lưu 23h40 · tự chuyển đơn/chuyến cũ lúc 0h05 mỗi đêm. App cũ (trước V1017) không lưu được đơn/chuyến.':'Đang tắt: không chuyển gì. Bật để máy chủ tự chuyển mỗi đêm 0h05.'),
      h('button',{className:enabled?'bs':'bp',type:'button',disabled:!!busy||!info?.ready||!enabled&&!info?.moveReady,onClick:toggle,title:!info?.moveReady?'Cần chạy SQL V1017 trước':''},h('i',{className:'ti '+(busy==='toggle'?'ti-refresh spin':enabled?'ti-toggle-left':'ti-toggle-right')}),enabled?' Tắt':' Bật'),
      h('button',{className:'bp',type:'button',disabled:!!busy||!enabled||!!info?.pending,onClick:moveNow},h('i',{className:'ti '+(busy==='move'?'ti-refresh spin':'ti-archive')}),busy==='move'?' Đang chuyển…':' Chuyển ngay'),
      h('button',{className:'bs',type:'button',disabled:!!busy||!info?.ready,onClick:dryRun},h('i',{className:'ti '+(busy==='dry'?'ti-refresh spin':'ti-player-play')}),busy==='dry'?' Đang chạy thử…':' Chạy thử (chỉ đếm)'),
      hasArchive&&h('button',{className:'bs',type:'button',style:{color:'#b42318'},disabled:!!busy||!!info?.pending,onClick:restoreAll},h('i',{className:'ti '+(busy==='restore'?'ti-refresh spin':'ti-arrow-back-up')}),busy==='restore'?' Đang gộp trả lại…':' Gộp trả lại toàn bộ')),
    error&&h('div',{className:'scf-usage-alert danger'},h('i',{className:'ti ti-alert-triangle'}),' ',error),
    info?.pending&&!busy&&h('div',{className:'scf-usage-alert info'},h('i',{className:'ti ti-clock'}),' Đang chờ máy chủ chạy "'+(info.pending.mode==='move'?'Chuyển ngay':'Gộp trả lại')+'"'+(info.pending.actor?' ('+info.pending.actor+')':'')+' — bấm lúc '+new Date(info.pending.at).toLocaleTimeString('vi-VN')+'.'),
    notice&&h('div',{className:'scf-usage-alert ok'},h('i',{className:'ti ti-circle-check'}),' ',notice),
    info&&!info.ready&&h('div',{className:'scf-usage-alert warn'},h('i',{className:'ti ti-database-cog'}),' ',info.error||'Chưa chạy SQL V1014.'),
    info?.ready&&!info.moveReady&&h('div',{className:'scf-usage-alert warn'},h('i',{className:'ti ti-database-cog'}),' Chưa chạy SQL V1017 (20261215_order_archive_move.sql) — chưa bật được.'),
    h('div',{className:'scf-archive-meta'},hasArchive
      ?'Kho lưu: '+archived.orders.count.toLocaleString('vi-VN')+' đơn ('+scfArchiveMb(archived.orders.bytes)+') · '+archived.trips.count.toLocaleString('vi-VN')+' chuyến ('+scfArchiveMb(archived.trips.bytes)+') · ngày giao '+scfArchiveVnDate(archived.from)+' – '+scfArchiveVnDate(archived.to)
      :'Kho lưu đang trống.'),
    runs.length>0&&h('div',{className:'tw'},h('table',null,
      h('thead',null,h('tr',null,...['Lúc','Việc','Người chạy','Kết quả'].map(c=>h('th',{key:c},c)))),
      h('tbody',null,runs.map(r=>h('tr',{key:r.id},
        h('td',{style:{whiteSpace:'nowrap'}},new Date(r.at).toLocaleString('vi-VN')),
        h('td',null,h('b',{style:{color:r.mode==='error'?'#b42318':undefined}},SCF_ARCHIVE_RUN_LABELS[r.mode]||r.mode)),
        h('td',null,r.actor||''),
        h('td',null,h('span',{className:'scf-archive-sub'},scfArchiveRunSummary(r)))))))),
    plan&&h(React.Fragment,null,
      h('div',{className:'scf-archive-meta',style:{marginTop:10}},'Lần chạy thử: '+new Date(plan.at||plan.generatedAt).toLocaleString('vi-VN')+(plan.actor?' · '+plan.actor:'')+' · Hôm nay '+scfArchiveVnDate(plan.today)+' · giữ đơn/chuyến có ngày giao từ '+scfArchiveVnDate(plan.cutoff)+' trở đi'+(plan.durationMs?' · '+plan.durationMs+' ms':'')),
      pct!==null&&h('div',{className:'scf-usage-alert ok'},h('i',{className:'ti ti-chart-arrows-vertical'}),' Khối đơn hằng ngày sẽ giảm từ '+scfArchiveMb(plan.orders.bytesTotal)+' còn '+scfArchiveMb(plan.orders.bytesKeep)+' (nhẹ hơn '+pct+'%).'),
      h('div',{className:'tw'},h('table',null,
        h('thead',null,h('tr',null,...['Nhóm','Tổng hiện có','Giữ lại','Sẽ chuyển sang kho lưu','Theo tháng'].map(c=>h('th',{key:c},c)))),
        h('tbody',null,row('Đơn hàng',plan.orders),row('Chuyến giao hàng',plan.trips)))),
      (plan.warnings||[]).length>0&&h('div',{className:'scf-usage-alerts',style:{marginTop:10}},plan.warnings.map((w,i)=>h('div',{key:i,className:'scf-usage-alert info'},h('i',{className:'ti ti-info-circle'}),' ',w))),
      h('div',{className:'scf-archive-note',style:{marginTop:8}},'Chạy thử chỉ đọc dữ liệu, không thay đổi gì.')));
}
// V948: Báo cáo dung lượng & hạn mức Supabase — đủ chỉ tiêu gói, dự báo cuối kỳ, cảnh báo tăng đột biến.
// Không tải toàn bộ dữ liệu app về máy nữa (trước V948 trang này tải ~26 MB mỗi lần mở): dung lượng từng nhóm do máy chủ đo.
function SupabaseUsageReportTab(){
  const[usage,setUsage]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState('');
  const[form,setForm]=useState(null),[saving,setSaving]=useState(false),[showQuota,setShowQuota]=useState(false);
  const load=async()=>{
    setLoading(true);setError('');
    try{
      const cycleProbe=scfUsageCycle((usage?.settings?.cycleDay)||8);
      const next=await serverLoadSupabaseUsage({since:new Date(cycleProbe.start).toISOString()});
      setUsage(next);
    }catch(e){setError(e?.message||'Không tải được số liệu Supabase.');}
    finally{setLoading(false);}
  };
  useEffect(()=>{load();},[]);
  const result=usage?scfUsageAssess(usage):null,cycle=result?.cycle;
  const settings=usage?.settings||{};
  const openForm=()=>{
    const values={},quotas={};
    const show=v=>v===undefined||v===null?'':String(v).replace('.',',');
    SCF_USAGE_METRICS.forEach(m=>{values[m.key]=show(settings.official?.values?.[m.key]);quotas[m.key]=show(settings.quotas?.[m.key]??m.quota);});
    const local=new Date(Date.now()+7*3600000).toISOString().slice(0,16);
    setForm({cycleDay:String(settings.cycleDay||8),at:local,values,quotas});
  };
  const save=async()=>{
    if(!form)return;setSaving(true);
    try{
      // GB: dấu chấm hay phẩy đều là phần thập phân (335,223 = 335.223). Lượt/người: số nguyên, bỏ mọi dấu chấm/phẩy.
      const num=(v,unit)=>{const t=String(v??'').trim().replace(/\s/g,'');if(t==='')return null;return Number(unit==='GB'?t.replace(',','.'):t.replace(/[.,]/g,''));};
      const values={},quotas={};
      for(const m of SCF_USAGE_METRICS){
        const v=num(form.values[m.key],m.unit),q=num(form.quotas[m.key],m.unit);
        if(v!==null){if(!Number.isFinite(v)||v<0)throw Error(m.label+': số đã dùng không hợp lệ.');values[m.key]=v;}
        if(q!==null){if(!Number.isFinite(q)||q<=0)throw Error(m.label+': hạn mức không hợp lệ.');quotas[m.key]=q;}
      }
      const at=Date.parse(form.at+':00+07:00');
      if(Object.keys(values).length&&!Number.isFinite(at))throw Error('Chọn thời điểm xem số liệu trên Supabase.');
      await serverSaveSupabaseUsageSettings({cycleDay:Number(form.cycleDay)||8,plan:'Pro',quotas,official:{values,at:Number.isFinite(at)?new Date(at).toISOString():''}});
      window.showToast('Đã lưu số liệu và hạn mức Supabase.','success');setForm(null);await load();
    }catch(e){window.showToast(e?.message||'Chưa lưu được.','error');}
    finally{setSaving(false);}
  };
  const color=pct=>pct===null?'#64748b':pct>=100?'#b42318':pct>=80?'#b26a00':'#16835d';
  const bar=(pct,projectedPct)=>h('div',{className:'scf-usage-bar'},
    projectedPct!==null&&projectedPct>(pct||0)&&h('div',{className:'scf-usage-bar-proj',style:{width:Math.min(100,projectedPct)+'%'}}),
    h('div',{className:'scf-usage-bar-used',style:{width:Math.min(100,Math.max(pct||0,pct?1:0))+'%',background:color(pct)}}));
  const mainCard=m=>h('div',{key:m.key,className:'card scf-usage-card'},
    h('div',{className:'scf-usage-card-title'},m.label,h('span',{className:'scf-usage-src'},SCF_USAGE_SOURCE_LABEL[m.source])),
    h('div',{className:'scf-usage-card-value',style:{color:color(m.pct)}},scfUsageFmt(m.used,m.unit),h('small',null,' / '+scfUsageFmt(m.quota,m.unit))),
    bar(m.pct,m.projectedPct),
    h('div',{className:'scf-usage-card-meta'},m.pct===null?'Chưa có số liệu':(m.pct.toFixed(m.pct<1?2:1).replace('.',',')+'% đã dùng'),
      m.projected!==null&&m.source==='meter'&&h('span',{style:{color:color(m.projectedPct),fontWeight:700}},' · Dự báo cuối kỳ ~'+scfUsageFmt(m.projected,m.unit)+' ('+Math.round(m.projectedPct)+'%)')),
    m.rate!==null&&h('div',{className:'scf-usage-card-meta'},'Tốc độ: ~'+scfUsageFmt(m.rate,m.unit)+'/ngày · Mức an toàn ≤ '+scfUsageFmt(m.dailyBudget,m.unit)+'/ngày'),
    m.hitAt&&h('div',{className:'scf-usage-card-meta',style:{color:'#b42318',fontWeight:700}},'Chạm hạn mức khoảng '+new Date(m.hitAt).toLocaleDateString('vi-VN')),
    m.note&&h('div',{className:'scf-usage-card-note'},m.note));
  // Biểu đồ cột theo ngày trong kỳ, kèm vạch mức an toàn/ngày.
  const dailyChart=(field,unitScale,unit,label,budget)=>{
    if(!result)return null;
    const days=[];for(let t=cycle.start;t<=Math.min(cycle.end-1,Date.now());t+=86400000)days.push(scfUsageVnDay(t));
    const map=new Map(result.daily.map(d=>[d.day,d]));
    const vals=days.map(day=>({day,v:(map.get(day)?.[field]||0)/unitScale}));
    const max=Math.max(budget||0,...vals.map(x=>x.v),0.0001);
    return h('div',{className:'card scf-usage-chart'},
      h('div',{className:'scf-usage-chart-title'},label,budget?h('span',null,' — vạch đỏ: mức an toàn '+scfUsageFmt(budget,unit)+'/ngày'):null),
      h('div',{className:'scf-usage-bars'},
        budget&&h('div',{className:'scf-usage-budget',style:{bottom:(budget/max*100)+'%'}}),
        vals.map(x=>h('div',{key:x.day,className:'scf-usage-col',title:x.day.split('-').reverse().join('/')+': '+scfUsageFmt(x.v,unit)},
          h('div',{className:'scf-usage-col-fill'+(budget&&x.v>budget?' over':'')+(x.day===result.today?' today':''),style:{height:Math.max(x.v?2:0,x.v/max*100)+'%'}}),
          h('span',null,x.day.slice(8))))));
  };
  const hourlyChart=()=>{
    if(!result?.hourly?.length)return null;
    const rows=result.hourly.slice(-24),max=Math.max(...rows.map(r=>r.bytes),1);
    return h('div',{className:'card scf-usage-chart'},
      h('div',{className:'scf-usage-chart-title'},'Egress 24 giờ gần nhất (theo giờ)'),
      h('div',{className:'scf-usage-bars'},rows.map(r=>h('div',{key:r.at,className:'scf-usage-col',title:new Date(r.at).toLocaleString('vi-VN')+': '+scfUsageBytes(r.bytes)+' · '+r.requests.toLocaleString('vi-VN')+' lượt'},
        h('div',{className:'scf-usage-col-fill',style:{height:Math.max(r.bytes?2:0,r.bytes/max*100)+'%'}}),
        h('span',null,new Date(r.at+7*3600000).getUTCHours())))));
  };
  const health=usage?.health||null,healthCur=health?.current||null;
  const healthCard=()=>{
    const level=healthCur?.level||'unknown',c=SCF_HEALTH_LEVEL_COLOR[level];
    return h('div',{key:'health',className:'card scf-usage-card scf-health-card'},
      h('div',{className:'scf-usage-card-title'},'RAM máy chủ (cơ sở dữ liệu)',h('span',{className:'scf-usage-src'},'Đo trực tiếp')),
      healthCur&&!healthCur.error?h(React.Fragment,null,
        h('div',{className:'scf-usage-card-value',style:{color:c}},scfHealthGb(Number(healthCur.memTotal)-Number(healthCur.memAvailable)),h('small',null,' / '+scfHealthGb(healthCur.memTotal))),
        bar(healthCur.usedPct===null?null:Math.min(100,healthCur.usedPct),null),
        h('div',{className:'scf-usage-card-meta',style:{color:c,fontWeight:700}},(healthCur.usedPct===null?'—':String(healthCur.usedPct).replace('.',',')+'% đã dùng')+' · '+SCF_HEALTH_LEVEL_TEXT[level]),
        h('div',{className:'scf-usage-card-meta'},'Tràn ổ đĩa (swap): '+scfHealthGb(healthCur.swapUsed)+' · Bộ nhớ cam kết: '+scfHealthGb(healthCur.committed)+(healthCur.cpuBusy!==null&&healthCur.cpuBusy!==undefined?' · CPU '+String(healthCur.cpuBusy).replace('.',',')+'%':'')))
      :h('div',{className:'scf-usage-card-meta',style:{color:c,fontWeight:700,marginTop:6}},SCF_HEALTH_LEVEL_TEXT.unknown+(healthCur?.error?': '+healthCur.error:'')),
      level==='danger'&&h('a',{className:'bs scf-health-restart',href:scfSupabaseRestartUrl(),target:'_blank',rel:'noopener'},h('i',{className:'ti ti-external-link'}),' Mở trang Restart project'),
      health&&!health.ready&&h('div',{className:'scf-usage-card-note'},'Chưa chạy SQL V1012 (supabase/migrations/20261212_server_health.sql) nên chưa có lịch sử 24 giờ và chưa tự báo Admin.'));
  };
  const healthChart=()=>{
    const rows=scfHealthHourly(health?.history).slice(-24);if(!rows.length)return null;
    return h('div',{className:'card scf-usage-chart'},
      h('div',{className:'scf-usage-chart-title'},'RAM máy chủ 24 giờ gần nhất',h('span',null,' — cao nhất mỗi giờ; vạch đỏ: '+SCF_HEALTH_LIMITS_CLIENT.danger+'%')),
      h('div',{className:'scf-usage-bars'},
        h('div',{className:'scf-usage-budget',style:{bottom:SCF_HEALTH_LIMITS_CLIENT.danger+'%'}}),
        rows.map(r=>h('div',{key:r.at,className:'scf-usage-col',title:new Date(r.at).toLocaleString('vi-VN')+': RAM '+(r.usedPct===null?'—':String(r.usedPct).replace('.',',')+'%')+' · swap '+scfHealthGb(r.swapUsed)+' · '+SCF_HEALTH_LEVEL_TEXT[r.level]},
          h('div',{className:'scf-usage-col-fill scf-health-'+r.level,style:{height:Math.max(r.usedPct?2:0,Math.min(100,r.usedPct||0))+'%'}}),
          h('span',null,new Date(r.at+7*3600000).getUTCHours())))));
  };
  const healthAlert=scfHealthAlert(health);
  const actions=usage?.meter?.actions||[];
  const totalOut=actions.reduce((s,a)=>s+(Number(a.bytesOut)||0),0);
  return h('div',{className:'scf-usage-page'},
    h('div',{className:'ptitle',style:{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap'}},
      h('span',null,h('i',{className:'ti ti-gauge',style:{fontSize:20}}),' Hạn mức Supabase & cảnh báo'),
      h('span',{style:{display:'flex',gap:8}},
        h('button',{className:'bs',onClick:openForm,disabled:!usage},h('i',{className:'ti ti-edit'}),' Nhập số từ Supabase / hạn mức'),
        h('button',{className:'bp',onClick:load,disabled:loading},h('i',{className:'ti ti-refresh'}),loading?' Đang tải...':' Cập nhật'))),
    error&&h('div',{className:'scf-usage-alert danger'},h('i',{className:'ti ti-alert-triangle'}),' ',error),
    loading&&!usage&&h('div',{className:'empty-st'},'Đang lấy số liệu Supabase...'),
    result&&h(React.Fragment,null,
      h('div',{className:'scf-usage-cycle'},'Gói ',h('b',null,settings.plan||'Pro'),' · Kỳ ',h('b',null,new Date(cycle.start).toLocaleDateString('vi-VN')+' – '+new Date(cycle.end).toLocaleDateString('vi-VN')),
        ' · Đã qua '+cycle.elapsedDays.toFixed(1).replace('.',',')+' / '+Math.round(cycle.days)+' ngày · Còn '+cycle.remainingDays.toFixed(1).replace('.',',')+' ngày',
        usage.serverNow&&h('span',{style:{color:'var(--tx2)'}},' · Đo lúc '+new Date(usage.serverNow).toLocaleString('vi-VN'))),
      h('div',{className:'scf-usage-alerts'},
        healthAlert&&h('div',{key:'health',className:'scf-usage-alert '+healthAlert.level},h('i',{className:'ti ti-server-bolt'}),' ',healthAlert.text),
        result.alerts.length?result.alerts.map((a,i)=>h('div',{key:i,className:'scf-usage-alert '+a.level},h('i',{className:'ti '+(a.level==='danger'?'ti-alert-octagon':a.level==='warn'?'ti-alert-triangle':'ti-info-circle')}),' ',a.text))
          :h('div',{className:'scf-usage-alert ok'},h('i',{className:'ti ti-circle-check'}),' Mọi chỉ tiêu trong hạn mức, không có tăng đột biến.')),
      h('div',{className:'scf-usage-cards'},healthCard(),result.metrics.filter(m=>m.main).map(mainCard)),
      h('div',{className:'scf-usage-charts'},
        dailyChart('bytes',SCF_GB,'GB','Egress theo ngày trong kỳ',result.metrics.find(m=>m.key==='egress')?.dailyBudget),
        dailyChart('requests',1,'count','Lượt gọi máy chủ theo ngày',result.metrics.find(m=>m.key==='edgeInvocations')?.dailyBudget),
        hourlyChart(),
        healthChart()),
      h('div',{className:'card'},
        h('div',{className:'scf-usage-section-title'},'Tất cả chỉ tiêu gói '+(settings.plan||'Pro')),
        h('div',{className:'tw'},h('table',null,
          h('thead',null,h('tr',null,...['Chỉ tiêu','Đã dùng','Hạn mức','%','Dự báo cuối kỳ','Nguồn số liệu'].map(c=>h('th',{key:c},c)))),
          h('tbody',null,result.metrics.map(m=>h('tr',{key:m.key},
            h('td',null,h('b',null,m.label)),h('td',null,scfUsageFmt(m.used,m.unit)),h('td',null,scfUsageFmt(m.quota,m.unit)),
            h('td',null,m.pct===null?'—':h('span',{style:{color:color(m.pct),fontWeight:700}},m.pct.toFixed(1).replace('.',',')+'%'),bar(m.pct,m.projectedPct)),
            h('td',null,m.projected===null?'—':h('span',{style:{color:color(m.projectedPct),fontWeight:700}},scfUsageFmt(m.projected,m.unit)+' ('+Math.round(m.projectedPct)+'%)')),
            h('td',null,SCF_USAGE_SOURCE_LABEL[m.source],m.note?h('div',{style:{fontSize:11,color:'var(--tx2)'}},m.note):null))))))),
      actions.length>0&&h('div',{className:'card'},
        h('div',{className:'scf-usage-section-title'},'Lệnh tốn Egress nhất trong kỳ (từ '+new Date(usage.since).toLocaleDateString('vi-VN')+')'),
        h('div',{className:'tw'},h('table',null,
          h('thead',null,h('tr',null,...['Lệnh máy chủ','Lượt gọi','Lỗi','Gửi đi','Trước nén','Nén giảm','% Egress'].map(c=>h('th',{key:c},c)))),
          h('tbody',null,actions.slice(0,15).map(a=>{const out=Number(a.bytesOut)||0,raw=Number(a.bytesRaw)||0;return h('tr',{key:a.action},
            h('td',null,h('code',null,a.action)),h('td',null,(Number(a.requests)||0).toLocaleString('vi-VN')),h('td',null,(Number(a.errors)||0).toLocaleString('vi-VN')),
            h('td',null,scfUsageBytes(out)),h('td',null,scfUsageBytes(raw)),h('td',null,raw>out?Math.round(100-out*100/raw)+'%':'—'),
            h('td',null,totalOut?(out*100/totalOut).toFixed(1).replace('.',',')+'%':'—'));}))))),
      h(ScfArchivePanel),
      Array.isArray(usage.kvSizes)&&h('div',{className:'card'},
        h('div',{className:'scf-usage-section-title'},'Dung lượng từng nhóm dữ liệu (đo trên máy chủ)'),
        h('div',{className:'tw'},h('table',null,
          h('thead',null,h('tr',null,...['Nhóm dữ liệu','Số bản ghi','Dung lượng','Cập nhật'].map(c=>h('th',{key:c},c)))),
          h('tbody',null,usage.kvSizes.slice(0,25).map(k=>h('tr',{key:k.key},
            h('td',null,typeof syncCollectionLabel==='function'?syncCollectionLabel(k.key):k.key,h('div',{style:{fontSize:11,color:'var(--tx2)'}},k.key)),
            h('td',null,(Number(k.count)||0).toLocaleString('vi-VN')),h('td',null,scfUsageBytes(k.bytes)),
            h('td',null,k.updatedAt?new Date(k.updatedAt).toLocaleString('vi-VN'):'—')))))))),
    form&&h(Modal,{title:'Số liệu chính thức từ Supabase & hạn mức gói',onClose:()=>setForm(null),lg:true},
      h('p',{style:{fontSize:13,color:'var(--tx2)'}},'Mở Supabase → Organization → Usage, chép số đang hiện vào cột "Đã dùng". App cộng thêm phần tự đếm từ thời điểm này để dự báo. Ô để trống thì bỏ qua. Số GB dùng dấu phẩy, ví dụ 335,223.'),
      h('div',{className:'g2'},
        h(F,{label:'Thời điểm xem số trên Supabase (giờ VN)'},h('input',{type:'datetime-local',value:form.at,onChange:e=>setForm(p=>({...p,at:e.target.value}))})),
        h(F,{label:'Ngày bắt đầu kỳ thanh toán (hằng tháng)'},h('input',{type:'number',min:1,max:28,value:form.cycleDay,onChange:e=>setForm(p=>({...p,cycleDay:e.target.value}))}))),
      h('div',{className:'tw'},h('table',null,
        h('thead',null,h('tr',null,h('th',null,'Chỉ tiêu'),h('th',null,'Đã dùng (theo Supabase)'),showQuota&&h('th',null,'Hạn mức'))),
        h('tbody',null,SCF_USAGE_METRICS.map(m=>h('tr',{key:m.key},
          h('td',null,m.label,h('div',{style:{fontSize:11,color:'var(--tx2)'}},m.unit==='GB'?'Đơn vị GB':'Đơn vị lượt / người')),
          h('td',null,h('input',{value:form.values[m.key],inputMode:'decimal','aria-label':'Đã dùng '+m.label,placeholder:m.source==='live'?'Tự đo':'',onChange:e=>{const v=e.target.value;setForm(p=>({...p,values:{...p.values,[m.key]:v}}));}})),
          showQuota&&h('td',null,h('input',{value:form.quotas[m.key],inputMode:'decimal','aria-label':'Hạn mức '+m.label,onChange:e=>{const v=e.target.value;setForm(p=>({...p,quotas:{...p.quotas,[m.key]:v}}));}}))))))),
      h('label',{style:{display:'flex',gap:8,alignItems:'center',margin:'10px 0'}},h('input',{type:'checkbox',checked:showQuota,onChange:e=>setShowQuota(e.target.checked),style:{width:'auto'}}),'Sửa hạn mức gói (khi đổi gói / Supabase đổi hạn mức)'),
      h(Row,null,h('button',{onClick:()=>setForm(null)},'Hủy'),h('button',{className:'bp',disabled:saving,onClick:save},saving?'Đang lưu…':'Lưu')))
  );
}
function scfReportCustomerNameKey(value){
  return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/Đ/g,'D').replace(/đ/g,'d').toUpperCase().replace(/\s+/g,' ').trim();
}
function scfReportCustomerByName(customers){
  return new Map((customers||[]).map(customer=>[scfReportCustomerNameKey(customer?.name),customer]).filter(([key])=>key));
}
function scfResolveReportCustomer(order,customers,customersByName){
  const list=customers||[];
  const byId=list.find(customer=>String(customer?.id||'')===String(order?.customerId||order?.custId||''));
  if(byId)return byId;
  const nameKey=scfReportCustomerNameKey(order?.customer||order?.customerName);
  return nameKey?(customersByName||scfReportCustomerByName(list)).get(nameKey):undefined;
}
function scfReportCustomerIdentity(order,customers,customersByName){
  const customer=scfResolveReportCustomer(order,customers,customersByName);
  if(customer)return String(customer.id||customer.name||'');
  const nameKey=scfReportCustomerNameKey(order?.customer||order?.customerName);
  return nameKey?'legacy:'+nameKey:'';
}
function scfSalesDebtCustomerOptions(customers,orders){
  const list=customers||[];
  const customersByName=scfReportCustomerByName(list);
  const entries=list.map(customer=>{
    const id=String(customer.id||customer.name||'');
    return[id,{id,label:customer.name||customer.id||'Chưa xác định'}];
  });
  (orders||[]).forEach(order=>{
    const customer=scfResolveReportCustomer(order,list,customersByName);
    const id=scfReportCustomerIdentity(order,list,customersByName);
    if(id)entries.push([id,{id,label:customer?.name||order.customer||order.customerName||id}]);
  });
  return [...new Map(entries).values()].sort((a,b)=>a.label.localeCompare(b.label,'vi'));
}
function scfSalesDebtWelstoryCustomerId(options){
  const normalized=(options||[]).map(item=>({item,key:scfReportCustomerNameKey(item?.label)}));
  return (normalized.find(entry=>entry.key==='WELSTORY')||normalized.find(entry=>entry.key.includes('WELSTORY')))?.item?.id||'';
}
function scfDebtOrderHasInvoice(order){
  return !['cancelled','failed'].includes(order?.status)&&(order?.lines||[]).some(line=>(numFmt(line?.qtyInvoice)||0)>0);
}
function scfDebtOrderDelivered(order,completedOrderIds,completedTrips){
  return !!(order?.driverCompletedAt||order?.accountingConfirmedAt)||order?.status==='done'||completedOrderIds.has(String(order?.id))||completedTrips.some(trip=>String(trip.id)===String(order?.tripId))||(order?.lines||[]).some(line=>line.deliveredAt||Number(line.qtyDelivered)>0);
}
function scfDebtDeliveredQty(line,order,completedOrderIds,completedTrips){
  // Match the SL giao field, including an explicit accounting correction to zero.
  // V927: cùng cách tính với trang Chuyến giao hàng (chưa ai nhập SL giao thì = SL đặt hiện tại).
  return scfEffectiveDeliveredQty(line)||0;
}
function scfDebtDateKey(value){
  const text=String(value||'').trim();
  const vn=text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:$|[ T])/);
  const iso=text.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|[ T])/);
  if(!vn&&!iso)return '';
  const year=Number(vn?vn[3]:iso[1]),month=Number(vn?vn[2]:iso[2]),day=Number(vn?vn[1]:iso[3]);
  const date=new Date(year,month-1,day);
  if(date.getFullYear()!==year||date.getMonth()!==month-1||date.getDate()!==day)return '';
  return String(year)+'-'+String(month).padStart(2,'0')+'-'+String(day).padStart(2,'0');
}
function scfDebtFormatDate(value){
  const key=scfDebtDateKey(value);
  return key?key.split('-').reverse().join('/'):'—';
}
function scfCanCorrectDebtQuantities(user){
  return ['admin','administrator'].includes(String(user?.role||'').trim().toLowerCase())||employeeDepartmentIncludes(user,'Kế toán');
}
// V928: SL giao chỉ sửa ở trang Chuyến giao hàng; ở Báo cáo công nợ chỉ Admin sửa SL giao. SL hóa đơn giữ như cũ.
function scfCanCorrectDebtDelivered(user){return['admin','administrator'].includes(String(user?.role||'').trim().toLowerCase());}
function scfCorrectDebtQuantity(orders,user,orderId,lineId,lineIndex,field,value){
  if(!scfCanCorrectDebtQuantities(user)||!['qtyInvoice','qtyDelivered'].includes(field))return orders;
  if(field==='qtyDelivered'&&!scfCanCorrectDebtDelivered(user))return orders;
  const quantity=Number(value);
  if(String(value).trim()===''||!Number.isFinite(quantity)||quantity<0)return orders;
  const stamp=fmtDT(),actor=user?.name||'Người dùng';
  return orders.map(order=>{
    if(String(order.id)!==String(orderId)||['cancelled','failed'].includes(order.status))return order;
    const index=lineId!==undefined&&lineId!==null&&lineId!==''?(order.lines||[]).findIndex(line=>String(line.id)===String(lineId)):lineIndex;
    const line=order.lines?.[index];if(!line)return order;
    const previous=field==='qtyInvoice'?(numFmt(line.qtyInvoice)||0):scfDebtDeliveredQty(line,order);
    if(previous===quantity)return order;
    const invoice=field==='qtyInvoice';
    return {...order,lines:order.lines.map((item,i)=>i===index?{...item,[field]:quantity,...(invoice?{invoiceQtyAt:stamp,invoiceQtyBy:actor}:{deliveredAt:stamp,deliveredBy:actor})}:item),updatedAt:stamp,updatedBy:actor,
      orderHistory:[...(order.orderHistory||[]),{id:'LS'+uid(),action:invoice?'Sửa số lượng hóa đơn':'Sửa số lượng đã giao',changes:[(line.productName||'Sản phẩm')+': '+previous+' → '+quantity+(line.unit?' '+line.unit:'')],at:stamp,atIso:new Date().toISOString(),by:actor,byId:user?.id||''}]};
  });
}
function scfDebtSalePrice(order,line,products,quotes,customers){
  for(const key of ['salePrice','sellPrice','unitPrice'])if(line[key]!==undefined&&line[key]!==null&&line[key]!=='')return numFmt(line[key])||0;
  const customer=scfResolveReportCustomer(order,customers);
  const point=(customer?.points||[]).find(p=>String(p.id)===String(order.pointId)||p.name===order.pointName);
  const date=scfDebtDateKey(order.deliveryDate||order.date);
  const matches=(quotes||[]).filter(q=>{
    if(['cancelled','expired'].includes(q.status))return false;
    if(q.customerId&&String(q.customerId)!==String(order.customerId||order.custId||customer?.id||''))return false;
    if(q.customer&&q.customer!==(order.customer||order.customerName||customer?.name))return false;
    const ids=q.pointIds||(q.pointId?[q.pointId]:[]),names=q.pointNames||[],areas=q.areaNames||[];
    if(!ids.some(id=>String(id)===String(order.pointId||point?.id||''))&&!names.includes(order.pointName||point?.name)&&!areas.includes(order.area||point?.area))return false;
    if(q.dateFrom&&(!date||date<scfDebtDateKey(q.dateFrom)))return false;
    if(q.dateTo&&(!date||date>scfDebtDateKey(q.dateTo)))return false;
    return (q.lines||[]).some(l=>line.productId&&String(l.productId)===String(line.productId)||l.productName&&l.productName===line.productName);
  }).sort((a,b)=>scfDebtDateKey(b.dateFrom).localeCompare(scfDebtDateKey(a.dateFrom)));
  const quoted=matches[0]?.lines?.find(l=>line.productId&&String(l.productId)===String(line.productId)||l.productName&&l.productName===line.productName);
  if(quoted)return numFmt(quoted.price)||0;
  const product=(products||[]).find(p=>String(p.id)===String(line.productId));
  for(const key of ['salePrice','sellPrice','priceSale'])if(product?.[key]!==undefined&&product[key]!==null&&product[key]!=='')return numFmt(product[key])||0;
  return null;
}
function scfDebtOrderMembership(order,customers){
  const id=String(order.customerId||order.custId||'');
  const name=normalizeLookupText(order.customer||order.customerName||'');
  const owners=id?(customers||[]).filter(c=>String(c.id)===id):name?(customers||[]).filter(c=>normalizeLookupText(c.name)===name):(customers||[]);
  const pointId=String(order.pointId||order.ptId||''),pointName=normalizeLookupText(order.pointName||order.address||'');
  const matches=owners.flatMap(customer=>(customer.points||[]).filter(point=>{
    const ids=[String(point.id||''),...(point.mergedPointIds||[]).map(String)];
    const names=[point.name,...(point.nameAliases||[])].map(normalizeLookupText);
    return ((pointId&&ids.includes(pointId))||(pointName&&names.includes(pointName)))&&scfPointCoversOrder(point,order);
  }).map(point=>({customer,point})));
  if(!matches.length||new Set(matches.map(m=>String(m.customer.id))).size>1)return null;
  return matches[0];
}
function SalesDebtReportTab({orders,setOrders,customers,products,quotes=[],trips=[],currentUser}){
  if(typeof scfWarehouseOrders!=='undefined')orders=scfWarehouseOrders.invoiceView(scfWarehouseOrders.accounting(orders),trips,products);
  const displayDate=value=>scfDebtFormatDate(value).replace(/\/(\d{2})(\d{2})$/,'/$2');
  const today=isoDate();
  const [showQuantitySummary,setShowQuantitySummary]=useLS('scf_debt_quantity_summary_'+String(currentUser?.id||''),false);
  const canShowInlineInvoices=['admin','administrator','driver'].includes(String(currentUser?.role||'').trim().toLowerCase())||employeeDepartmentIncludes(currentUser,'Kế toán')||employeeHasDepartment(currentUser,'Lái xe');
  const[inlineInvoicePreference,setInlineInvoicePreference]=useLS('scf_debt_inline_invoices_'+String(currentUser?.id||''),false);
  const[showDifferenceInvoices,setShowDifferenceInvoices]=useState(false);
  const[inlineInvoiceSize,setInlineInvoiceSize]=useLS('scf_inline_invoice_size_'+String(currentUser?.id||''),'medium');
  const showInlineInvoices=canShowInlineInvoices&&inlineInvoicePreference===true;
  const invoiceSize=['small','medium','large'].includes(inlineInvoiceSize)?inlineInvoiceSize:'medium';
  const customerOptions=scfSalesDebtCustomerOptions(customers,orders);
  const welstoryCustomerId=scfSalesDebtWelstoryCustomerId(customerOptions);
  const debtExportUser=useRef(currentUser);debtExportUser.current=currentUser;
  const canSelectAllCustomers=canViewAllDebtCustomers(currentUser);
  const defaultCustomerId=welstoryCustomerId||customerOptions[0]?.id||'';
  const [fromDate,setFromDate]=useState(today.slice(0,7)+'-01');
  const [toDate,setToDate]=useState(today);
  const [dateMode,setDateMode]=useState('range');
  const [selectedDate,setSelectedDate]=useState(today);
  const [selectedMonth,setSelectedMonth]=useState(today.slice(0,7));
  // V904: ô Báo cáo công nợ – còn nợ tính đến hết ngày giao đang liên kết.
  // V1015: công nợ ngày/khoảng/tháng cũ → tự tải đơn & chuyến từ kho lưu.
  if(typeof useScfArchiveRange==='function')useScfArchiveRange(dateMode==='day'?selectedDate:dateMode==='month'?selectedMonth+'-01':fromDate,dateMode==='day'?selectedDate:dateMode==='month'?selectedMonth+'-28':toDate);
  if(typeof useScfSplitDate==='function')useScfSplitDate('debt',dateMode==='day'?selectedDate:dateMode==='range'?toDate:'',iso=>{if(dateMode==='day'){setSelectedDate(iso);return;}setDateMode('range');setToDate(iso);if(!fromDate||fromDate>iso)setFromDate(iso.slice(0,7)+'-01');});
  const [invoiceImageFilter,setInvoiceImageFilter]=useState('all');
  const [customerId,setCustomerId]=useState(()=>defaultCustomerId||'__WELSTORY__');
  const [pointKey,setPointKey]=useState('');
  const [productId,setProductId]=useState('');
  const [driverName,setDriverName]=useState('');
  const [debtDifferenceProductKey,setDebtDifferenceProductKey]=useState('');
  const debtExportBusy=useRef(false);const[debtExporting,setDebtExporting]=useState('');
  const canCorrectQuantities=typeof setOrders==='function'&&scfCanCorrectDebtQuantities(currentUser);
  const canCorrectDelivered=canCorrectQuantities&&scfCanCorrectDebtDelivered(currentUser);
  useEffect(()=>{
    if(!defaultCustomerId)return;
    // Người không có quyền xem tổng hợp vẫn được chọn từng khách hàng. Chỉ
    // ngăn trạng thái rỗng (Tất cả khách hàng) khi quyền tổng hợp bị tắt.
    setCustomerId(current=>current==='__WELSTORY__'||(!canSelectAllCustomers&&!current)?defaultCustomerId:current);
  },[defaultCustomerId,canSelectAllCustomers]);
  const dateValue=value=>{const key=scfDebtDateKey(value);return key?new Date(key+'T00:00:00').getTime():NaN;};
  const dateKey=scfDebtDateKey;
  const completedTrips=trips.filter(trip=>['completion_pending','completed'].includes(trip.status));
  const completedOrderIds=new Set(completedTrips.flatMap(trip=>trip.orderIds||[]).map(String));
  // Công nợ phải lấy mọi hóa đơn đã nhập, không phụ thuộc đơn đã giao hay chưa.
  const reportOrders=(orders||[]).filter(order=>order?.status!=='failed'&&(order?.lines||[]).length>0);
  const deliveredQty=(line,order)=>order?.status==='cancelled'?0:scfDebtDeliveredQty(line,order,completedOrderIds,completedTrips);
  const invoiceQty=(line,order)=>order?.status==='cancelled'?0:(numFmt(line?.qtyInvoice)||0);
  const customersByName=scfReportCustomerByName(customers);
  const customerFor=order=>scfResolveReportCustomer(order,customers,customersByName);
  const customerIdentity=order=>scfReportCustomerIdentity(order,customers,customersByName);
  const customerMatch=order=>!customerId||customerIdentity(order)===customerId;
  const driverFor=order=>{
    const orderIds=[order?.id,order?.orderId].filter(Boolean).map(String);
    const trip=(trips||[]).find(item=>String(item.id||'')===String(order?.tripId||'')||(item.orderIds||[]).some(id=>orderIds.includes(String(id))));
    return trip?.driverName||order?.driverName||order?.assignedDriverName||'—';
  };
  const productIdentity=line=>{
    const product=(products||[]).find(item=>String(item.id||'')===String(line?.productId||''));
    return String(line?.productId||'legacy:'+scfReportCustomerNameKey(line?.productName||product?.name||''));
  };
  const driverOptions=[...new Set(reportOrders.map(driverFor).filter(name=>name&&name!=='—'))].sort((a,b)=>a.localeCompare(b,'vi'));
  const customerChoices=customerOptions;
  const pointIdentity=order=>{
    const customer=customerFor(order);
    const point=(customer?.points||[]).find(point=>order.pointId?String(point.id)===String(order.pointId):String(point.name||'').trim()===String(order.pointName||'').trim());
    return JSON.stringify([customerIdentity(order),String(point?.id||order.pointId||order.pointName||order.address||'')]);
  };
  const catalogPoints=(customers||[]).filter(customer=>!customerId||String(customer.id||customer.name)===customerId).flatMap(customer=>(customer.points||[]).map(point=>({customerId:customer.id,customer:customer.name,pointId:point.id,pointName:point.name,address:point.address})));
  const pointOptions=[...new Map([...catalogPoints,...(orders||[]).filter(customerMatch)].map(order=>{
    const key=pointIdentity(order);return[key,{key,label:order.pointName||order.address||'Chưa xác định'}];
  }).filter(([key])=>key)).values()].sort((a,b)=>a.label.localeCompare(b.label,'vi'));
  const fromTime=fromDate?dateValue(fromDate):NaN,toTime=toDate?dateValue(toDate):NaN;
  const scopedMatchedOrders=reportOrders.filter(order=>{
    const orderDate=dateKey(order.deliveryDate||order.date);
    if(dateMode==='day'&&orderDate!==selectedDate)return false;
    if(dateMode==='month'&&(!selectedMonth||!orderDate.startsWith(selectedMonth+'-')))return false;
    if(dateMode==='range'){
      const time=dateValue(order.deliveryDate||order.date);
      if(Number.isFinite(fromTime)&&(!Number.isFinite(time)||time<fromTime))return false;
      if(Number.isFinite(toTime)&&(!Number.isFinite(time)||time>toTime))return false;
    }
    const hasInvoiceImage=String(order.invoiceImage||'').trim().length>0;
    if(invoiceImageFilter==='with'&&!hasInvoiceImage)return false;
    if(invoiceImageFilter==='without'&&hasInvoiceImage)return false;
    if(!customerMatch(order)&&customerIdentity(order))return false;
    if(pointKey&&pointIdentity(order)!==pointKey)return false;
    if(driverName&&driverFor(order)!==driverName)return false;
    return true;
  }).sort((a,b)=>dateValue(b.deliveryDate||b.date)-dateValue(a.deliveryDate||a.date));
  const unassignedDebtOrders=scopedMatchedOrders.filter(order=>!scfDebtOrderMembership(order,customers));
  const baseMatchedOrders=scopedMatchedOrders.filter(order=>{const membership=scfDebtOrderMembership(order,customers);return !!membership&&(!customerId||customerIdentity(order)===customerId||String(membership.customer.id)===customerId);});
  const productSourceOrders=baseMatchedOrders;
  const productOptions=[...new Map(productSourceOrders.flatMap(order=>(order.lines||[]).map(line=>{
    const product=(products||[]).find(item=>String(item.id||'')===String(line.productId||''));
    const id=productIdentity(line),label=line.productName||product?.name||'Chưa xác định';
    return[id,{id,label}];
  }))).values()].sort((a,b)=>a.label.localeCompare(b.label,'vi'));
  const effectiveProductId=productOptions.some(item=>item.id===productId)?productId:'';
  useEffect(()=>{if(productId&&!productOptions.some(item=>item.id===productId))setProductId('');},[productId,productOptions.map(item=>item.id).join('|')]);
  const visibleLines=order=>(order?.lines||[]).filter(line=>!effectiveProductId||productIdentity(line)===effectiveProductId);
  const matchedOrders=baseMatchedOrders.filter(order=>!effectiveProductId||visibleLines(order).length);
  const orderCounts={total:matchedOrders.length,withInvoice:matchedOrders.filter(order=>String(order.invoiceImage||'').trim().length>0).length};
  orderCounts.withoutInvoice=orderCounts.total-orderCounts.withInvoice;
  const filtered=matchedOrders;
  const productMap=new Map();
  const debtProductKey=line=>String(line.productId||line.productName||(products||[]).find(item=>String(item.id||'')===String(line.productId||''))?.name||'unknown');
  const differenceOrdersByProduct=new Map();
  filtered.forEach(order=>{
    const quantities=new Map();
    visibleLines(order).forEach(line=>{
      const key=debtProductKey(line);
      const entry=quantities.get(key)||{order,invoice:0,delivered:0,notes:[],lines:[]};
      entry.lines.push({line,index:(order.lines||[]).indexOf(line)});
      entry.invoice+=invoiceQty(line,order);
      entry.delivered+=deliveredQty(line,order);
      const note=String(line.note||'').trim();
      if(note&&!entry.notes.includes(note))entry.notes.push(note);
      quantities.set(key,entry);
    });
    quantities.forEach((entry,key)=>{
      if(Math.abs(entry.delivered-entry.invoice)<0.000001)return;
      if(!differenceOrdersByProduct.has(key))differenceOrdersByProduct.set(key,[]);
      differenceOrdersByProduct.get(key).push(entry);
    });
  });
  filtered.forEach(order=>visibleLines(order).forEach(line=>{
    const product=(products||[]).find(item=>String(item.id||'')===String(line.productId||''));
    const key=String(line.productId||line.productName||product?.name||'unknown');
    const current=productMap.get(key)||{key,name:line.productName||product?.name||'Chưa xác định',unit:line.unit||product?.unit||'',invoice:0,delivered:0,orders:0};
    current.invoice+=invoiceQty(line,order);
    current.delivered+=deliveredQty(line,order);
    current.orders+=1;productMap.set(key,current);
  }));
  const productRows=[...productMap.values()].sort((a,b)=>a.name.localeCompare(b.name,'vi'));
  const differenceProduct=productRows.find(row=>row.key===debtDifferenceProductKey);
  const differenceOrders=differenceOrdersByProduct.get(debtDifferenceProductKey)||[];
  const totals=filtered.reduce((sum,order)=>{sum.invoice+=visibleLines(order).reduce((value,line)=>value+(invoiceQty(line,order)),0);sum.delivered+=visibleLines(order).reduce((value,line)=>value+deliveredQty(line,order),0);return sum;},{invoice:0,delivered:0});
  const invoiceRows=filtered.flatMap(order=>{
    const lines=visibleLines(order);
    return lines.map((line,lineIndex)=>({order,line,lineIndex}));
  });
  const qty=value=>(numFmt(value)||0).toLocaleString('vi-VN',{maximumFractionDigits:2});
  const differenceQtyControl=(order,lines,field,total)=>!(field==='qtyDelivered'?canCorrectDelivered:canCorrectQuantities)?qty(total):h('div',{style:{display:'grid',gap:6}},
    lines.length>1&&h('small',null,'Tổng: '+qty(total)),
    lines.map(({line,index},i)=>h('div',{key:line.id||index},lines.length>1&&h('small',null,'Dòng '+(i+1)+' '),h(TripDeliveredQtyConfirm,{line,field,style:{width:80},onCommit:value=>setOrders(previous=>scfCorrectDebtQuantity(previous,currentUser,order.warehouseOrderId||order.id,line.id,index,field,value))})))
  );
  const exportExcel=async()=>{
    if(debtExportBusy.current){window.showToast('Đang xuất Excel, vui lòng chờ…','info');return;}
    debtExportBusy.current=true;setDebtExporting('Đang chuẩn bị…');
    try{
    // V1046: tự tải công cụ Excel nếu chưa có (trước đây chỉ báo "chưa tải xong").
    if(!window.XLSX&&typeof scfLoadOptionalScript==='function')await scfLoadOptionalScript('XLSX','https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js','Chưa tải được công cụ Excel. Kiểm tra kết nối rồi thử lại.');
    if(!window.XLSX)throw Error('Chưa tải được công cụ Excel. Kiểm tra kết nối rồi thử lại.');
    const exportActor=debtExportUser.current;
    const invoiceLinks=new Map();
    const imageUrls=[...new Set(filtered.map(order=>String(order.invoiceImage||'').trim()).filter(Boolean))];
    // V1046: tạo link ảnh theo lô 100 ảnh/lượt (trước: 1 ảnh/lượt → 861 ảnh mất vài phút và 1 lượt chậm làm hỏng cả file).
    // Ảnh nào không tạo được link thì để trống ô ảnh, vẫn xuất file và báo số ảnh lỗi.
    const pathOf=new Map();imageUrls.forEach(url=>{const path=storagePhotoPathFromUrl(url);if(path)pathOf.set(url,path);else if(/^https?:\/\//i.test(url))invoiceLinks.set(url,url);});
    const paths=[...new Set(pathOf.values())],signed=new Map();let imageErrors=0;
    const signOne=async path=>{try{const u=await withRemoteTimeout(createPrivatePhotoUrl(path),20000);if(u)signed.set(path,u);}catch{}};
    for(let offset=0;offset<paths.length;offset+=100){
      setDebtExporting('Đang tạo link ảnh '+Math.min(offset+100,paths.length)+'/'+paths.length+'…');
      const chunk=paths.slice(offset,offset+100);
      try{
        const{data,error}=await withRemoteTimeout(sb.storage.from(SUPA_PHOTO_BUCKET).createSignedUrls(chunk,SUPA_PHOTO_SIGNED_URL_TTL),30000);
        if(error)throw error;
        (data||[]).forEach(item=>{if(item?.signedUrl&&item?.path)signed.set(item.path,item.signedUrl);});
      }catch(error){console.warn('Tạo link ảnh theo lô lỗi, thử từng ảnh:',error?.message||error);}
      const left=chunk.filter(path=>!signed.has(path));
      for(let i=0;i<left.length;i+=8)await Promise.all(left.slice(i,i+8).map(signOne));
    }
    pathOf.forEach((path,url)=>{const u=signed.get(path);if(u)invoiceLinks.set(url,u);else imageErrors++;});
    setDebtExporting('Đang tạo file Excel…');
    const showQuoteColumn=canViewDebtQuoteColumn(exportActor);
    const productAmountColumn=showQuoteColumn?'F':'E',orderAmountColumn=showQuoteColumn?'H':'G',imageColumn=showQuoteColumn?'J':'H';
    const customerLabel=customerOptions.find(item=>item.id===customerId)?.label||(customerId?'WELSTORY':'Tất cả khách hàng');
    const pointLabel=pointOptions.find(item=>item.key===pointKey)?.label||'Tất cả địa điểm';
    const productLabel=productOptions.find(item=>item.id===productId)?.label||'Tất cả sản phẩm';
    const driverLabel=driverName||'Tất cả lái xe';
    const periodRows=dateMode==='day'?[['Ngày giao',scfDebtFormatDate(selectedDate)||selectedDate]]:dateMode==='month'?[['Tháng giao',selectedMonth]]:[['Từ ngày',scfDebtFormatDate(fromDate)||fromDate],['Đến ngày',scfDebtFormatDate(toDate)||toDate]];
    const imageLabel={all:'Tất cả',with:'Có ảnh hóa đơn',without:'Không có ảnh hóa đơn'}[invoiceImageFilter]||'Tất cả';
    const overview=[
      ['BÁO CÁO CÔNG NỢ - TẤT CẢ HÓA ĐƠN ĐÃ NHẬP'],...periodRows,['Ảnh hóa đơn',imageLabel],
      ['Khách hàng',customerLabel],['Địa điểm',pointLabel],['Sản phẩm',productLabel],['Lái xe',driverLabel],[],['Tổng số đơn',orderCounts.total],['Đơn có ảnh hóa đơn',orderCounts.withInvoice],['Đơn chưa có ảnh hóa đơn',orderCounts.withoutInvoice],
      ['Ảnh hóa đơn','Bấm Xem ảnh hóa đơn để mở. Liên kết ảnh bảo mật có hiệu lực 7 ngày từ lúc xuất; hãy xuất lại khi hết hạn.'],
      ['TỔNG SL HÓA ĐƠN',totals.invoice]
    ];
    const debtPrintName=(order,line)=>{
      const fallback=line.productName||(products||[]).find(p=>String(p.id)===String(line.productId))?.name||'';
      return typeof scfOrderPrintProductName==='function'?scfOrderPrintProductName(order,{...line,productName:fallback},products,customerFor(order))||fallback:fallback;
    };
    const pricedProducts=new Map();
    let totalAmount=0,missingPrices=0;
    filtered.forEach(order=>visibleLines(order).forEach(line=>{
      const price=showQuoteColumn?scfDebtSalePrice(order,line,products,quotes,customers):null,quantity=invoiceQty(line,order);
      const amount=price===null?null:quantity*price;
      if(price===null)missingPrices++;
      totalAmount+=amount||0;
      // V950: tên in theo khách hàng (bảng trong sản phẩm) cho Excel công nợ; tách dòng khi khác tên in.
      const printName=debtPrintName(order,line);
      const key=JSON.stringify([debtProductKey(line),line.unit||'',price,printName]);
      const row=pricedProducts.get(key)||{name:printName||'Chưa xác định',unit:line.unit||'',price,quantity:0,amount:price===null?null:0};
      row.quantity+=quantity;if(amount!==null)row.amount+=amount;pricedProducts.set(key,row);
    }));
    overview.push(['TỔNG THÀNH TIỀN',totalAmount],['Dòng chưa có giá bán',missingPrices],['Đơn cần kiểm tra khách hàng/địa điểm (chưa tính công nợ)',unassignedDebtOrders.length]);
    const productsData=[['STT','Sản phẩm','ĐVT','SL hóa đơn','Giá','Thành tiền'],...[...pricedProducts.values()].sort((a,b)=>a.name.localeCompare(b.name,'vi')).map((row,index)=>[index+1,row.name,row.unit,row.quantity,row.price,row.amount])];
    const ordersData=[['Lái xe','Ngày giao','Địa điểm','Sản phẩm','ĐVT','SL hóa đơn','Giá','Thành tiền','Giờ giao','Ảnh hóa đơn','Chú ý','Trạng thái']];
    const pointExports=new Map();
    filtered.forEach(order=>{
      const key=pointIdentity(order);
      const group=pointExports.get(key)||{name:order.pointName||order.address||'Chưa xác định',customer:customerFor(order)?.name||order.customer||'Chưa xác định',orders:0,quantity:0,amount:0,missingPrices:0,data:[ordersData[0]]};
      group.orders++;
      visibleLines(order).forEach(line=>{
      const price=showQuoteColumn?scfDebtSalePrice(order,line,products,quotes,customers):null,quantity=invoiceQty(line,order);
      const row=[
      driverFor(order),scfDebtFormatDate(order.deliveryDate||order.date)||'',order.pointName||order.address||'',debtPrintName(order,line),line.unit||'',
      quantity,price,price===null?null:quantity*price,order.deliveryTime||'',invoiceLinks.get(String(order.invoiceImage||'').trim())||'',String(line.note||''),order.status==='cancelled'?'Đã hủy':order.status||''
      ];
      ordersData.push(row);group.data.push(row);group.quantity+=quantity;group.amount+=row[7]||0;if(price===null)group.missingPrices++;
      });
      pointExports.set(key,group);
    });
    const productTotalRow=productsData.length;
    const orderTotalRow=ordersData.length;
    productsData.push(['','TỔNG','',totals.invoice,'',totalAmount]);
    ordersData.push(['TỔNG','','','','',totals.invoice,'',totalAmount,'','','','']);
    const wb=XLSX.utils.book_new();
    const summaryName='Tổng hợp công nợ';
    const usedSheetNames=new Set(['Tong quan','Tong hop san pham','Hoa don da nhap',summaryName].map(name=>name.toLocaleLowerCase('vi')));
    const pointSheetName=value=>{
      const base=String(value||'Địa điểm').replace(/[\\/?*\[\]:\x00-\x1f]/g,' ').trim().replace(/^'+|'+$/g,'')||'Địa điểm';
      let name=base.slice(0,31).replace(/'+$/g,''),suffix=1;
      while(usedSheetNames.has(name.toLocaleLowerCase('vi'))){const tail=' ('+(++suffix)+')';name=base.slice(0,31-tail.length).replace(/'+$/g,'')+tail;}
      usedSheetNames.add(name.toLocaleLowerCase('vi'));return name;
    };
    const groups=[...pointExports.values()].sort((a,b)=>a.name.localeCompare(b.name,'vi')||a.customer.localeCompare(b.customer,'vi'));
    groups.forEach(group=>{
      group.sheetName=pointSheetName(group.name);group.totalRow=group.data.length+1;
      group.data.push(['TỔNG','','','','',group.quantity,'',group.amount,'','','','']);
    });
    const sheets=[['Tong quan',overview],['Tong hop san pham',productsData],['Hoa don da nhap',ordersData],...groups.map(group=>[group.sheetName,group.data,group])];
    sheets.forEach(([name,data,group])=>{
      const priceIndex=name==='Tong hop san pham'?4:name==='Hoa don da nhap'||group?6:-1;
      const exportData=showQuoteColumn?data:priceIndex>=0?data.map(row=>row.filter((_,index)=>index!==priceIndex&&index!==priceIndex+1)):data.filter(row=>!['TỔNG THÀNH TIỀN','Dòng chưa có giá bán'].includes(row[0]));
      const ws=XLSX.utils.aoa_to_sheet(exportData);ws['!cols']=exportData[0].map((_,column)=>({wch:Math.min(45,Math.max(12,...exportData.map(row=>String(row[column]??'').length+2)))}));
      if(name==='Tong quan')ws['!cols']=[{wch:32},{wch:80}];
      if(name==='Tong hop san pham')ws['D'+(productTotalRow+1)]={t:'n',v:totals.invoice,f:productTotalRow>1?'SUM(D2:D'+productTotalRow+')':'0'};
      if(showQuoteColumn&&name==='Tong hop san pham')ws[productAmountColumn+(productTotalRow+1)]={t:'n',v:totalAmount,f:productTotalRow>1?'SUM('+productAmountColumn+'2:'+productAmountColumn+productTotalRow+')':'0'};
      if(showQuoteColumn&&name==='Tong hop san pham')for(let row=1;row<productTotalRow;row++){
        if(data[row][4]!==null)ws['F'+(row+1)]={t:'n',v:data[row][5],f:'D'+(row+1)+'*E'+(row+1),z:'#,##0.##'};
      }
      if(name==='Hoa don da nhap'||group){
        const lastDataRow=group?group.totalRow-1:orderTotalRow;
        for(let row=1;showQuoteColumn&&row<lastDataRow;row++)if(data[row][6]!==null)ws['H'+(row+1)]={t:'n',v:data[row][7],f:'F'+(row+1)+'*G'+(row+1),z:'#,##0.##'};
        ws['F'+(lastDataRow+1)]={t:'n',v:group?group.quantity:totals.invoice,f:lastDataRow>1?'SUM(F2:F'+lastDataRow+')':'0',z:'#,##0.##'};
        if(showQuoteColumn)ws[orderAmountColumn+(lastDataRow+1)]={t:'n',v:group?group.amount:totalAmount,f:lastDataRow>1?'SUM('+orderAmountColumn+'2:'+orderAmountColumn+lastDataRow+')':'0',z:'#,##0.##'};
        ws['!cols'][showQuoteColumn?9:7]={wch:24};
        ws['!autofilter']={ref:'A1:'+(showQuoteColumn?'L':'J')+lastDataRow};
        for(let row=1;row<lastDataRow;row++){
          const url=data[row][9];
          if(url)ws[imageColumn+(row+1)]={t:'s',v:'Xem ảnh hóa đơn',l:{Target:url,Tooltip:'Mở ảnh hóa đơn (liên kết bảo mật có hiệu lực 7 ngày)'},s:{font:{color:{rgb:'0563C1'},underline:true}}};
        }
      }
      XLSX.utils.book_append_sheet(wb,ws,name);
    });
    const summaryData=[['STT','Khách hàng','Địa điểm','Số đơn','SL hóa đơn','Thành tiền','Dòng chưa có giá bán'],
      ...groups.map((group,index)=>[index+1,group.customer,group.name,group.orders,group.quantity,group.amount,group.missingPrices]),
      ['','TỔNG','',filtered.length,totals.invoice,totalAmount,missingPrices]];
    const summary=XLSX.utils.aoa_to_sheet(showQuoteColumn?summaryData:summaryData.map(row=>row.slice(0,5)));
    summary['!cols']=[{wch:6},{wch:25},{wch:32},{wch:12},{wch:18},...(showQuoteColumn?[{wch:22},{wch:23}]:[])];
    groups.forEach((group,index)=>{
      const row=index+2,ref="'"+group.sheetName.replace(/'/g,"''")+"'!";
      summary['C'+row]={t:'s',v:group.name,l:{Target:'#'+ref+'A1',Tooltip:'Mở công nợ địa điểm'}};
      summary['E'+row]={t:'n',v:group.quantity,f:ref+'F'+group.totalRow,z:'#,##0.##'};
      if(showQuoteColumn)summary['F'+row]={t:'n',v:group.amount,f:ref+orderAmountColumn+group.totalRow,z:'#,##0.##'};
    });
    (showQuoteColumn?['D','E','F','G']:['D','E']).forEach((column,index)=>{
      summary[column+summaryData.length]={t:'n',v:[filtered.length,totals.invoice,totalAmount,missingPrices][index],f:groups.length?'SUM('+column+'2:'+column+(groups.length+1)+')':'0',z:'#,##0.##'};
    });
    summary['!autofilter']={ref:'A1:'+(showQuoteColumn?'G':'E')+(groups.length+1)};
    XLSX.utils.book_append_sheet(wb,summary,summaryName);
    const fileCustomer=customerLabel.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').replace(/[^a-zA-Z0-9 -]/g,' ').trim().replace(/\s+/g,'_').slice(0,80)||'Tat_ca_khach_hang';
    const monthEnd=selectedMonth?new Date(Number(selectedMonth.slice(0,4)),Number(selectedMonth.slice(5,7)),0).getDate():0;
    const fileFrom=dateMode==='day'?selectedDate:dateMode==='month'?selectedMonth+'-01':fromDate;
    const fileTo=dateMode==='day'?selectedDate:dateMode==='month'?selectedMonth+'-'+String(monthEnd).padStart(2,'0'):toDate;
    const fileDate=value=>{const key=scfDebtDateKey(value);return key?key.split('-').reverse().join('-'):'Khong_gioi_han';};
    if(String(debtExportUser.current?.id||'')!==String(exportActor?.id||'')||canViewDebtQuoteColumn(debtExportUser.current)!==showQuoteColumn)throw Error('Quyền xuất báo giá đã thay đổi. Hãy xuất lại báo cáo.');
    XLSX.writeFile(wb,'Cong_no_'+fileCustomer+'_tu_'+fileDate(fileFrom)+'_den_'+fileDate(fileTo)+'.xlsx');
    window.showToast(imageErrors?'Đã xuất Excel. '+imageErrors+' ảnh hóa đơn chưa tạo được link (ô ảnh để trống) — có thể xuất lại sau.':'Đã xuất Excel công nợ.',imageErrors?'warn':'success');
    }catch(error){console.error('Xuất Excel công nợ lỗi:',error);window.showToast(error?.message==='Supabase timeout'?'Máy chủ phản hồi chậm, chưa xuất được Excel. Vui lòng thử lại.':(error?.message||'Chưa xuất được Excel. Vui lòng thử lại.'),'error');}
    finally{debtExportBusy.current=false;setDebtExporting('');}
  };
  const debtHeaderFilter=label=>{
    const select=(value,setValue,options,all)=>h('select',{'aria-label':'Giá trị lọc '+label,value,onChange:e=>setValue(e.target.value)},h('option',{value:''},all),options.map(([value,text])=>h('option',{key:value,value},text)));
    if(label==='Ngày giao')return h(ScfHeaderFilter,{label,active:dateMode==='day'?!!selectedDate:dateMode==='month'?!!selectedMonth:!!fromDate||!!toDate,onClear:()=>{setDateMode('range');setFromDate('');setToDate('');setSelectedDate('');setSelectedMonth('');}},
      h('select',{'aria-label':'Lọc thời gian',value:dateMode,onChange:e=>setDateMode(e.target.value)},h('option',{value:'range'},'Khoảng ngày'),h('option',{value:'day'},'Theo ngày'),h('option',{value:'month'},'Theo tháng')),
      dateMode==='range'?h(React.Fragment,null,h('label',null,'Từ ngày',h('input',{type:'date',value:fromDate,onChange:e=>setFromDate(e.target.value)})),h('label',null,'Đến ngày',h('input',{type:'date',value:toDate,onChange:e=>setToDate(e.target.value)}))):h('input',{'aria-label':dateMode==='day'?'Ngày giao':'Tháng giao',type:dateMode==='day'?'date':'month',value:dateMode==='day'?selectedDate:selectedMonth,onChange:e=>(dateMode==='day'?setSelectedDate:setSelectedMonth)(e.target.value)}));
    if(label==='Địa điểm')return h(ScfHeaderFilter,{label,active:!!pointKey,onClear:()=>setPointKey('')},select(pointKey,setPointKey,pointOptions.map(item=>[item.key,item.label]),'Tất cả địa điểm'));
    if(label==='Sản phẩm')return h(ScfHeaderFilter,{label,active:!!productId,onClear:()=>setProductId('')},select(productId,setProductId,productOptions.map(item=>[item.id,item.label]),'Tất cả sản phẩm'));
    if(label==='Lái xe')return h(ScfHeaderFilter,{label,active:!!driverName,onClear:()=>setDriverName('')},select(driverName,setDriverName,driverOptions.map(name=>[name,name]),'Tất cả lái xe'));
    if(label==='Ảnh HĐ')return h(ScfHeaderFilter,{label,active:invoiceImageFilter!=='all',onClear:()=>setInvoiceImageFilter('all')},select(invoiceImageFilter,value=>setInvoiceImageFilter(value||'all'),[['all','Tất cả'],['with','Có ảnh hóa đơn'],['without','Không có ảnh hóa đơn']],'Không giới hạn'));
    return label;
  };
  return h('div',null,
    h('div',{className:'ptitle',style:{display:'flex',justifyContent:'space-between',alignItems:'center',gap:10}},
      h('span',null,h('i',{className:'ti ti-report-money'}),'Báo cáo công nợ'),
      h(ExportBtn,{onClick:exportExcel,busy:!!debtExporting,label:debtExporting})
    ),
    h('div',{className:'card',style:{marginBottom:14}},
      canShowInlineInvoices&&h('div',{className:'debt-invoice-display-controls'},
        h('button',{type:'button',className:'bs trip-invoice-mode-toggle'+(showInlineInvoices?' active':''),'data-scf-action':'view','aria-pressed':showInlineInvoices,onClick:()=>setInlineInvoicePreference(!showInlineInvoices)},h('i',{className:showInlineInvoices?'ti ti-photo-off':'ti ti-photo'}),showInlineInvoices?' Ẩn ảnh hóa đơn':' Hiện ảnh hóa đơn'),
        showInlineInvoices&&h(InvoiceImageSizeSelect,{value:invoiceSize,onChange:setInlineInvoiceSize})
      ),
      h('div',{className:'g3'},
        h(F,{label:'Lọc thời gian'},h('select',{value:dateMode,onChange:event=>setDateMode(event.target.value)},
          h('option',{value:'range'},'Khoảng ngày'),h('option',{value:'day'},'Theo ngày'),h('option',{value:'month'},'Theo tháng')
        )),
        dateMode==='range'?h(F,{label:'Từ ngày'},h('input',{type:'date',value:fromDate,onChange:event=>setFromDate(event.target.value)})):
          dateMode==='day'?h(F,{label:'Ngày giao'},h('input',{type:'date',value:selectedDate,onChange:event=>setSelectedDate(event.target.value)})):
            h(F,{label:'Tháng giao'},h('input',{type:'month',value:selectedMonth,onChange:event=>setSelectedMonth(event.target.value)})),
        dateMode==='range'?h(F,{label:'Đến ngày'},h('input',{type:'date',value:toDate,onChange:event=>setToDate(event.target.value)})):h('div',null)
      ),
      h('div',{className:'g3'},
        h(F,{label:'Khách hàng'},h('select',{value:customerId,title:canSelectAllCustomers?'Được chọn từng khách hàng hoặc xem tất cả khách hàng':'Được chọn từng khách hàng; không được xem tổng hợp tất cả',onChange:event=>{setCustomerId(event.target.value);setPointKey('');}},canSelectAllCustomers&&h('option',{value:''},'Tất cả khách hàng'),customerChoices.map(item=>h('option',{key:item.id,value:item.id},item.label)))),
        h(F,{label:'Địa điểm'},h('select',{value:pointKey,onChange:event=>setPointKey(event.target.value)},h('option',{value:''},'Tất cả địa điểm'),pointOptions.map(item=>h('option',{key:item.key,value:item.key},item.label)))),
        h(F,{label:'Ảnh hóa đơn'},h('select',{value:invoiceImageFilter,onChange:event=>setInvoiceImageFilter(event.target.value)},
          h('option',{value:'all'},'Tất cả'),h('option',{value:'with'},'Có ảnh hóa đơn'),h('option',{value:'without'},'Không có ảnh hóa đơn')
        ))
      ),
      h('div',{className:'g3'},
        h(F,{label:'Sản phẩm'},h('select',{value:productId,onChange:event=>setProductId(event.target.value)},h('option',{value:''},'Tất cả sản phẩm'),productOptions.map(item=>h('option',{key:item.id,value:item.id},item.label)))),
        h(F,{label:'Lái xe'},h('select',{value:driverName,onChange:event=>setDriverName(event.target.value)},h('option',{value:''},'Tất cả lái xe'),driverOptions.map(name=>h('option',{key:name,value:name},name)))),
        h('div',null)
      )
    ),
    unassignedDebtOrders.length>0&&h('div',{className:'card',role:'alert',style:{marginBottom:14,border:'1px solid #e0a800'}},
      h('b',null,'Có '+unassignedDebtOrders.length+' đơn có địa điểm chưa xác định được khách hàng trong thời gian giao hoặc đã ngừng bán. Các đơn này chưa tính vào công nợ.'),
      h('div',{className:'tw',style:{marginTop:8}},h('table',null,
        h('thead',null,h('tr',null,...['Ngày giao','Giờ giao','Địa điểm','Khách hàng trên đơn','SL hóa đơn'].map(label=>h('th',{key:label},label)))),
        h('tbody',null,unassignedDebtOrders.map(order=>h('tr',{key:order.id},h('td',null,displayDate(order.deliveryDate||order.date)),h('td',null,order.deliveryTime||'—'),h('td',null,order.pointName||order.address||'Chưa có địa điểm'),h('td',null,order.customer||order.customerName||'Chưa có khách hàng'),h('td',null,qty((order.lines||[]).reduce((sum,line)=>sum+(invoiceQty(line,order)),0))))))
      ))
    ),
    h('div',{className:'g3',style:{marginBottom:14}},
      h('div',{className:'sc'},h('div',{style:{fontSize:12,color:'var(--tx2)'}},'Tổng số đơn'),h('div',{style:{fontSize:24,fontWeight:700,color:'var(--pri3)'}},orderCounts.total.toLocaleString('vi-VN')),h('div',{style:{fontSize:13,marginTop:6}},'Có ảnh hóa đơn: ',h('b',null,orderCounts.withInvoice.toLocaleString('vi-VN')),' · Chưa có ảnh hóa đơn: ',h('b',null,orderCounts.withoutInvoice.toLocaleString('vi-VN')))),
      h('div',{className:'sc'},h('div',{style:{fontSize:12,color:'var(--tx2)'}},'Tổng SL hóa đơn'),h('div',{style:{fontSize:24,fontWeight:700}},qty(totals.invoice))),
      h('div',{className:'sc'},h('div',{style:{fontSize:12,color:'var(--tx2)'}},'Tổng SL đã giao'),h('div',{style:{fontSize:24,fontWeight:700,color:'var(--pri)'}},qty(totals.delivered)))
    ),
    h('div',{className:'card',style:{marginBottom:14}},
      h('div',{style:{display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,flexWrap:'wrap',marginBottom:showQuantitySummary?10:0}},h('b',{style:{color:'var(--pri3)'}},'Tổng hợp sản phẩm theo hóa đơn'),h('button',{type:'button','aria-expanded':showQuantitySummary===true,'aria-controls':'debt-quantity-summary',onClick:()=>setShowQuantitySummary(!showQuantitySummary)},showQuantitySummary?'Ẩn bảng tổng hợp':'Hiện bảng tổng hợp')),
      showQuantitySummary&&h('div',{className:'tw',id:'debt-quantity-summary'},h('table',null,
        h('thead',null,h('tr',null,...['STT','Sản phẩm','ĐVT','SL hóa đơn','SL đã giao','Chênh lệch','Đơn lệch'].map(label=>h('th',{key:label},label)))),
        h('tbody',null,productRows.length?productRows.map((row,index)=>h('tr',{key:row.key},h('td',null,index+1),h('td',null,h('b',null,row.name)),h('td',null,row.unit||'—'),h('td',null,qty(row.invoice)),h('td',null,h('b',{style:{color:'var(--pri)'}},qty(row.delivered))),h('td',null,qty(row.delivered-row.invoice)),h('td',null,(differenceOrdersByProduct.get(row.key)||[]).length?h('span',null,differenceOrdersByProduct.get(row.key).length+' đơn · ',h('button',{type:'button','data-scf-action':'view','aria-expanded':debtDifferenceProductKey===row.key,'aria-controls':'debt-difference-orders',style:{color:'var(--pri)',textDecoration:'underline'},onClick:()=>setDebtDifferenceProductKey(debtDifferenceProductKey===row.key?'':row.key)},debtDifferenceProductKey===row.key?'Ẩn':'Xem')):'—'))):h('tr',null,h('td',{colSpan:7,className:'empty-st'},'Không có hóa đơn đã nhập theo bộ lọc.')))
      )),
      showQuantitySummary&&differenceProduct&&differenceOrders.length>0&&h('div',{id:'debt-difference-orders',style:{marginTop:16}},
        h('div',{style:{display:'flex',alignItems:'center',justifyContent:'space-between',gap:10,flexWrap:'wrap',marginBottom:10}},
          h('b',{style:{color:'var(--pri3)'}},'Các đơn lệch · '+differenceProduct.name+' ('+differenceOrders.length+' đơn)'),
          canShowInlineInvoices&&h('div',{style:{display:'flex',alignItems:'center',gap:8}},
            h('button',{type:'button','data-scf-action':'view','aria-expanded':showDifferenceInvoices,'aria-controls':'debt-difference-invoice-table',onClick:()=>setShowDifferenceInvoices(value=>!value)},h('i',{className:showDifferenceInvoices?'ti ti-photo-off':'ti ti-photo'}),showDifferenceInvoices?' Ẩn ảnh hóa đơn':' Hiện ảnh hóa đơn'),
            showDifferenceInvoices&&h(InvoiceImageSizeSelect,{value:invoiceSize,onChange:setInlineInvoiceSize})
          )
        ),
        !canCorrectDelivered&&h('div',{className:'debt-delivered-note'},h('i',{className:'ti ti-info-circle'}),' SL đã giao sửa ở trang Chuyến giao hàng.'),
        h('div',{className:'tw'},h('table',{id:'debt-difference-invoice-table'},
          h('thead',null,h('tr',null,...['Lái xe','Ngày giao','Khách hàng','Địa điểm','Sản phẩm','ĐVT','SL hóa đơn','SL đã giao','Chênh lệch','Giờ giao','Chú ý',...(canShowInlineInvoices&&showDifferenceInvoices?['Ảnh HĐ']:[])].map(label=>h('th',{key:label},label)))),
          h('tbody',null,differenceOrders.flatMap(({order})=>(order.lines||[]).map((line,lineIndex)=>{
            const invoice=invoiceQty(line,order),delivered=deliveredQty(line,order);
            return h('tr',{key:String(order.id)+'-'+(line.id||lineIndex)},
              h('td',null,driverFor(order)),h('td',null,displayDate(order.deliveryDate||order.date)),h('td',null,order.customer||order.customerName||'—'),h('td',null,order.pointName||order.address||'—'),
              h('td',null,line.productName||'—'),h('td',null,line.unit||'—'),
              h('td',null,differenceQtyControl(order,[{line,index:lineIndex}],'qtyInvoice',invoice)),h('td',null,differenceQtyControl(order,[{line,index:lineIndex}],'qtyDelivered',delivered)),
              h('td',null,h('b',{style:{color:Math.abs(delivered-invoice)>0.000001?'var(--danger,#c0392b)':'var(--pri)'}},qty(delivered-invoice))),h('td',null,order.deliveryTime||'—'),h('td',{style:{whiteSpace:'pre-wrap'}},String(line.note||'').trim()||'—'),
              canShowInlineInvoices&&showDifferenceInvoices&&lineIndex===0&&h('td',{rowSpan:order.lines.length,style:{textAlign:'center',minWidth:{small:205,medium:280,large:420}[invoiceSize]}},order.invoiceImage
                ?h(TripInvoicePreview,{key:order.invoiceImage,src:order.invoiceImage,orderId:order.warehouseInvoiceInherited?'':(order.warehouseOrderId||order.id),size:invoiceSize,landscape:true,label:'Hóa đơn '+(order.pointName||order.address||'')+' · '+displayDate(order.deliveryDate||order.date)})
                :h('span',null,'Chưa có ảnh hóa đơn'))
            );
          })))
        ))
      )
    ),
    h('div',{className:'card'},
      h('div',{style:{fontWeight:700,color:'var(--pri3)',marginBottom:10}},'Các đơn hàng và hóa đơn (gồm đơn hủy, đơn số lượng 0)'),
      h('div',{className:'tw'},h('table',{className:'debt-invoice-table',style:{'--debt-invoice-image-width':showInlineInvoices?({small:'205px',medium:'280px',large:'420px'}[invoiceSize]):'90px'}},
        h('colgroup',null,...['driver','date','point','product','qty','qty','time','image','note'].map((kind,index)=>h('col',{key:index,className:'debt-invoice-col-'+kind}))),
        h('thead',null,h('tr',null,...['Lái xe','Ngày giao','Địa điểm','Sản phẩm','SL hóa đơn','SL đã giao','Giờ giao','Ảnh HĐ','Chú ý'].map(label=>h('th',{key:label},debtHeaderFilter(label))))),
        h('tbody',null,invoiceRows.length?invoiceRows.map(({order,line,lineIndex})=>{
          const invoice=line?(invoiceQty(line,order)):0;
          const delivered=line?deliveredQty(line,order):0;
          return h('tr',{key:(order.id||order.orderId||'order')+'-'+(line?.id||lineIndex)},
            h('td',null,h('b',null,driverFor(order))),
            h('td',null,displayDate(order.deliveryDate||order.date)||'—'),
            h('td',null,order.pointName||order.address||'—'),
            h('td',null,line?.productName||'—',order.status==='cancelled'&&h('div',{style:{color:'#a32d2d',fontWeight:700}},'Đã hủy')),
            h('td',{className:'debt-invoice-qty'},qty(invoice)),
            h('td',{className:'debt-invoice-qty'},h('b',{style:{color:'var(--pri)'}},qty(delivered))),
            h('td',null,h('b',null,order.deliveryTime||'—')),
            // One image cell spans this order's visible product lines.
            lineIndex===0&&h('td',{rowSpan:Math.max(1,visibleLines(order).length),style:{textAlign:'center'}},order.invoiceImage
              ?showInlineInvoices?h(TripInvoicePreview,{key:order.invoiceImage,src:order.invoiceImage,orderId:order.warehouseInvoiceInherited?'':(order.warehouseOrderId||order.id),size:invoiceSize,landscape:true,label:'Hóa đơn '+(order.pointName||order.address||'')+' · '+(displayDate(order.deliveryDate||order.date)||'')})
                :h('button',{type:'button',className:'bi',title:'Xem ảnh hóa đơn',onClick:()=>window.open(order.invoiceImage,'_blank')},h('i',{className:'ti ti-photo-check',style:{fontSize:16,color:'var(--pri)'}}))
              :'—'),
            h('td',{className:'debt-invoice-note'},String(line?.note||'').trim()||'—')
          );
        }):h('tr',null,h('td',{colSpan:9,className:'empty-st'},'Không có hóa đơn đã nhập theo bộ lọc.')))
      ))
    )
  );
}

function InvoiceUploadReportTab({orders,setOrders,currentUser,customers,products,trips=[],setPage}){
  // V914: lái xe (được tích "Hóa đơn") chỉ thấy đơn thuộc các chuyến đã giao cho mình; không tải ảnh ở đây.
  const driverOnly=typeof scfIsDriverOnlyUser==='function'&&scfIsDriverOnlyUser(currentUser);
  if(driverOnly){
    const own=(trips||[]).filter(trip=>typeof scfTripBelongsToDriver==='function'&&scfTripBelongsToDriver(trip,currentUser)&&(!!trip.driverDispatchedAt||['active','completion_pending','completed'].includes(trip.status)));
    const ownIds=new Set(own.map(trip=>String(trip.id))),listed=new Set(own.flatMap(trip=>(trip.orderIds||[]).map(String)));
    orders=(orders||[]).filter(order=>order.tripId?ownIds.has(String(order.tripId)):listed.has(String(order.id)));
    trips=own;
  }
  if(typeof scfWarehouseOrders!=='undefined')orders=scfWarehouseOrders.invoiceView(orders,trips,products);
  // Use the same explicit day/month interpretation as the report filters.
  // The generic formatter guesses US month/day for ambiguous slash dates.
  const displayDate=value=>{const key=dateKey(value);return key?key.slice(8,10)+'/'+key.slice(5,7)+'/'+key.slice(2,4):'—';};
  const canUpload=!driverOnly&&!!setOrders&&!!currentUser&&(currentUser.role==='admin'||employeeDepartmentIncludes(currentUser,'Kế toán'))&&canAccess(currentUser.role,'invoicereport',currentUser.permissions);
  const live=React.useRef({}),busy=React.useRef(new Set());live.current={orders,currentUser,canUpload};
  const uploadInvoice=async(order,file)=>{
    const id=String(order.id||''),actor=String(currentUser?.id||'');
    const allowed=()=>live.current.canUpload&&String(live.current.currentUser?.id||'')===actor&&String(window.__SCF_ACCESS_CONTEXT?.employeeId||'')===actor&&(window.__SCF_ACCESS_CONTEXT?.page==='invoicereport'||(window.__SCF_ACCESS_CONTEXT?.page==='split'&&(window.__SCF_ACCESS_CONTEXT?.splitPages||[]).includes('invoicereport')));
    if(!file||!id||!allowed()||busy.current.has(id))return;
    if(String((live.current.orders||[]).find(item=>String(item.id)===id)?.invoiceImage||'').trim())return;
    busy.current.add(id);setUploading(prev=>({...prev,[id]:true}));setUploadNotice('Đang tải ảnh hóa đơn…');
    try{
      const url=await uploadPhoto(file,'order-invoices/'+id,{requireRemote:true});
      if(!allowed())return;
      const latest=(live.current.orders||[]).find(item=>String(item.id)===id);
      if(!latest||String(latest.invoiceImage||'').trim())throw new Error('Đơn đã có ảnh hoặc đã thay đổi. Hãy kiểm tra lại.');
      setOrders(prev=>prev.map(item=>String(item.id)===id&&!String(item.invoiceImage||'').trim()?{...item,invoiceImage:url,invoiceImageName:file.name||'hoa-don.jpg',invoiceUploadedAt:fmtDT(),invoiceUploadedBy:currentUser?.name||''}:item));
      setUploadNotice('Ảnh đã tải lên · Đang chờ máy chủ xác nhận đơn hàng…');
      window.scfPrepareUploadedInvoiceOrientation?.(id,'invoice',url,async()=>{
        await new Promise(resolve=>setTimeout(resolve,0));return window.scfWaitForOrderInvoiceSync(id,url,50000);
      });
      await new Promise(resolve=>setTimeout(resolve,0));persistSyncQueueNow();
      const confirmed=await window.scfWaitForOrderInvoiceSync(id,url,50000);
      if(allowed())setUploadNotice(confirmed?'Đã lưu ảnh hóa đơn lên máy chủ.':'Ảnh đã tải lên nhưng đơn chưa được máy chủ xác nhận. Kiểm tra trạng thái đồng bộ.');
    }catch(error){if(allowed())setUploadNotice('Chưa lưu được ảnh: '+(error.message||error)+'. Có thể chọn ảnh và thử lại.');}
    finally{busy.current.delete(id);setUploading(prev=>{const next={...prev};delete next[id];return next;});}
  };
  const pickInvoice=(order,source)=>{if(canUpload)scfPickPhoto(file=>uploadInvoice(order,file),source);};
  const today=isoDate();
  const [fromDate,setFromDate]=useState(today.slice(0,7)+'-01');
  const [toDate,setToDate]=useState(today);
  const [customerName,setCustomerName]=useState('');
  const [pointName,setPointName]=useState('');
  const [keyword,setKeyword]=useState('');
  const [imageFilter,setImageFilter]=useState('without');
  const [uploadNotice,setUploadNotice]=useState('');const [uploading,setUploading]=useState({});
  const [showBaskets,setShowBaskets]=useState(false);
  const [activeFilter,setActiveFilter]=useState('');
  const [selectedDriver,setSelectedDriver]=useState('');
  const [noteMode,setNoteMode]=useState('');
  const [noteText,setNoteText]=useState('');
  const [area,setArea]=useState('');
  const [selectedProduct,setSelectedProduct]=useState('');
  const [dateMode,setDateMode]=useState('range');
  const [month,setMonth]=useState(today.slice(0,7));
  // V904: ô Báo cáo hóa đơn – lọc một ngày giao theo liên kết.
  // V1015: khoảng ngày cũ → tự tải đơn & chuyến từ kho lưu.
  if(typeof useScfArchiveRange==='function')useScfArchiveRange(fromDate,toDate);
  if(typeof useScfSplitDate==='function')useScfSplitDate('invoice',fromDate&&fromDate===toDate?fromDate:'',iso=>{setDateMode('day');setFromDate(iso);setToDate(iso);});
  const productLabel=line=>line?.productName||(products||[]).find(p=>String(p.id)===String(line?.productId))?.name||'Sản phẩm';
  const areaFor=order=>{
    const customer=(customers||[]).find(c=>String(c.id)===String(order.customerId||order.custId)||c.name===(order.customer||order.customerName));
    const point=(customer?.points||[]).find(p=>(order.pointId||order.ptId)?String(p.id)===String(order.pointId||order.ptId):p.name===order.pointName);
    return String(point?.area||order.area||'').trim();
  };
  const dateISO=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const chooseMonth=value=>{setMonth(value);if(!/^\d{4}-\d{2}$/.test(value))return;const[y,m]=value.split('-').map(Number);setFromDate(value+'-01');setToDate(dateISO(new Date(y,m,0)));};
  const chooseDateMode=value=>{setDateMode(value);if(['today','tomorrow','yesterday'].includes(value)){const d=new Date(today+'T12:00:00');d.setDate(d.getDate()+({today:0,tomorrow:1,yesterday:-1}[value]));const date=dateISO(d);setFromDate(date);setToDate(date);}else if(value==='month')chooseMonth(month);else if(value==='day'){setFromDate(today);setToDate(today);}else if(value==='all'){setFromDate('');setToDate('');}};
  const clearInvoiceColumnFilter=key=>{
    if(key==='date'){setFromDate('');setToDate('');setDateMode('all');}
    if(key==='point'){setCustomerName('');setArea('');setPointName('');setKeyword('');}
    if(key==='product')setSelectedProduct('');
    if(key==='image')setImageFilter('all');
    if(key==='driver')setSelectedDriver('');
    if(key==='note'){setNoteMode('');setNoteText('');}
    setActiveFilter('');
  };
  const filterButton=(key,label,active)=>h('span',{className:'invoice-report-filter-button'+(active?' is-filtered':'')},
    h('button',{type:'button','data-scf-action':'view','aria-label':'Lọc '+label,'aria-expanded':activeFilter===key,onClick:()=>setActiveFilter(activeFilter===key?'':key)},label),
    h('button',{type:'button','data-scf-action':'view',disabled:!active,'aria-label':'Xóa lọc '+label,title:active?'Xóa lọc '+label:'Chưa lọc '+label,onClick:()=>clearInvoiceColumnFilter(key),style:{color:active?'#d32f2f':undefined}},h('i',{className:'ti ti-filter','aria-hidden':true})));
  const dateKey=value=>{
    const text=String(value||'').trim();
    const vn=text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    const iso=text.match(/^(\d{4})-(\d{2})-(\d{2})/);
    return vn?`${vn[3]}-${String(vn[2]).padStart(2,'0')}-${String(vn[1]).padStart(2,'0')}`:iso?`${iso[1]}-${iso[2]}-${iso[3]}`:'';
  };
  const hasUploadedInvoice=order=>String(order?.invoiceImage||'').trim().length>0;
  const invoiceQty=order=>(order.lines||[]).reduce((sum,line)=>sum+(numFmt(line.qtyInvoice??line.qtyOrder??line.qty)||0),0);
  // Market customers do not require invoice photos. Exclude them from every
  // checklist, export and coverage denominator, including full-trip checks.
  const isMarketOrder=order=>{
    const id=String(order.customerId||order.custId||'').trim(),name=String(order.customer||order.customerName||'').trim(),pointId=String(order.pointId||order.ptId||'').trim();
    const customer=(id&&(customers||[]).find(c=>String(c.id)===id))||
      (name&&(customers||[]).find(c=>String(c.name||'').trim()===name))||
      (pointId&&(customers||[]).find(c=>(c.points||[]).some(p=>String(p.id)===pointId)));
    return String(customer?.group||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase()==='CHO';
  };
  const eligible=(orders||[]).filter(order=>!['cancelled','failed'].includes(order?.status)&&invoiceQty(order)>0&&!isMarketOrder(order));
  // Customer completion covers the selected dates, independently of the selected customer,
  // point, keyword and photo subset so the customer selector remains a stable overview.
  const customerCoverage=new Map();
  eligible.forEach(order=>{
    const date=dateKey(order.deliveryDate||order.date);
    if((fromDate&&(!date||date<fromDate))||(toDate&&(!date||date>toDate)))return;
    const name=String(order.customer||order.customerName||'').trim();if(!name)return;
    const counts=customerCoverage.get(name)||{total:0,missing:0};counts.total++;if(!hasUploadedInvoice(order))counts.missing++;customerCoverage.set(name,counts);
  });
  const customerOptionLabel=name=>{
    const counts=customerCoverage.get(name);
    return counts?.missing?name+' · Thiếu ảnh '+counts.missing.toLocaleString('vi-VN')+' đơn':name;
  };
  const customerOptions=[...new Set(eligible.map(order=>String(order.customer||order.customerName||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'vi'));
  // Point labels use the selected date/customer/area scope, independently of
  // the currently selected point or photo subset. Count each invoice once per point.
  const pointCoverage=new Map();
  eligible.forEach(order=>{
    const date=dateKey(order.deliveryDate||order.date);
    if((fromDate&&(!date||date<fromDate))||(toDate&&(!date||date>toDate)))return;
    if(customerName&&String(order.customer||order.customerName||'').trim()!==customerName)return;
    if(area&&areaFor(order)!==area)return;
    const names=new Set([order.pointName||order.address||'',...(order.lines||[]).map(line=>line.warehouseSourcePointName||'')].map(name=>String(name).trim()).filter(Boolean));
    for(const name of names)pointCoverage.set(name,(pointCoverage.get(name)||0)+(hasUploadedInvoice(order)?0:1));
  });
  const pointOptionLabel=name=>pointCoverage.get(name)?name+' · Thiếu ảnh '+pointCoverage.get(name).toLocaleString('vi-VN')+' đơn':name;
  const pointOptions=[...new Set(eligible.filter(order=>(!customerName||String(order.customer||order.customerName||'').trim()===customerName)&&(!area||areaFor(order)===area)).flatMap(order=>[order.pointName||order.address||'',...(order.lines||[]).map(line=>line.warehouseSourcePointName||'')]).map(String).map(value=>value.trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'vi'));
  const areaOptions=[...new Set(eligible.map(areaFor).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'vi'));
  const productOptions=[...new Set(eligible.flatMap(o=>(o.lines||[]).map(productLabel)))].sort((a,b)=>a.localeCompare(b,'vi'));
  const normalize=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  // Lái xe của chuyến chứa đơn; chú ý gồm ghi chú đơn và ghi chú từng dòng sản phẩm.
  const driverFor=order=>{const trip=(trips||[]).find(item=>String(item.id||'')===String(order.tripId||''));return String(trip?.driverName||order.driverName||'').trim()||'Chưa có lái xe';};
  const notesFor=order=>[String(order.note||'').trim(),...(order.lines||[]).map(line=>String(line?.note||'').trim())].filter(Boolean);
  const driverOptions=[...new Set(eligible.map(driverFor))].sort((a,b)=>a==='Chưa có lái xe'?1:b==='Chưa có lái xe'?-1:a.localeCompare(b,'vi'));
  const noteActive=!!noteMode||!!noteText.trim();
  const scoped=eligible.filter(order=>{
    const date=dateKey(order.deliveryDate||order.date);
    if(selectedDriver&&driverFor(order)!==selectedDriver)return false;
    if(noteMode||noteText.trim()){const notes=notesFor(order);if(noteMode==='has'&&!notes.length)return false;if(noteMode==='none'&&notes.length)return false;if(noteText.trim()&&!notes.some(note=>normalize(note).includes(normalize(noteText))))return false;}
    if(fromDate&&(!date||date<fromDate))return false;
    if(toDate&&(!date||date>toDate))return false;
    if(customerName&&String(order.customer||order.customerName||'').trim()!==customerName)return false;
    if(pointName&&String(order.pointName||order.address||'').trim()!==pointName&&!(order.lines||[]).some(line=>line.warehouseSourcePointName===pointName))return false;
    if(area&&areaFor(order)!==area)return false;
    if(selectedProduct&&!(order.lines||[]).some(line=>productLabel(line)===selectedProduct))return false;
    if(keyword){
      const haystack=[order.orderId,order.id,order.customer,order.customerName,order.pointName,order.address,...(order.lines||[]).flatMap(line=>[line.productName,line.warehouseSourcePointName,line.warehouseSourceDeliveryTime])].map(normalize).join(' ');
      if(!haystack.includes(normalize(keyword)))return false;
    }
    return true;
  }).sort((a,b)=>dateKey(a.deliveryDate||a.date).localeCompare(dateKey(b.deliveryDate||b.date),'vi')||String(a.deliveryTime||'').localeCompare(String(b.deliveryTime||''),'vi')||String(a.pointName||'').localeCompare(String(b.pointName||''),'vi'));
  const withImage=scoped.filter(hasUploadedInvoice).length,withoutImage=scoped.length-withImage;
  const percent=count=>(scoped.length?count/scoped.length*100:0).toLocaleString('vi-VN',{maximumFractionDigits:1})+'%';
  // Select trips through the report scope, then check every eligible order in each trip.
  // A customer/product/photo filter must never make a partially photographed trip look complete.
  const scopedTripIds=new Set(scoped.map(order=>String(order.tripId||'').trim()).filter(Boolean));
  const tripCoverage=new Map([...scopedTripIds].map(id=>[id,{total:0,missing:0}]));
  eligible.forEach(order=>{
    const coverage=tripCoverage.get(String(order.tripId||'').trim());if(!coverage)return;
    coverage.total++;if(!hasUploadedInvoice(order))coverage.missing++;
  });
  const completeTrips=[...tripCoverage.values()].filter(coverage=>coverage.total>0&&coverage.missing===0).length;
  const incompleteTrips=tripCoverage.size-completeTrips;
  const unassignedOrders=scoped.filter(order=>!String(order.tripId||'').trim()).length;
  const tripPercent=count=>(tripCoverage.size?count/tripCoverage.size*100:0).toLocaleString('vi-VN',{maximumFractionDigits:1})+'%';
  const filtered=scoped.filter(order=>imageFilter==='all'||(imageFilter==='with'?hasUploadedInvoice(order):!hasUploadedInvoice(order))).map(order=>selectedProduct||(pointName&&order.warehouseMerged&&pointName!==order.pointName)?{...order,lines:(order.lines||[]).filter(line=>(!selectedProduct||productLabel(line)===selectedProduct)&&(!pointName||pointName===order.pointName||line.warehouseSourcePointName===pointName))}:order);
  const listTitle=imageFilter==='without'?'Đơn chưa có ảnh hóa đơn':imageFilter==='with'?'Đơn đã có ảnh hóa đơn':'Các đơn và ảnh hóa đơn';
  const productName=line=>line?.productName||(products||[]).find(product=>String(product.id||'')===String(line?.productId||''))?.name||'Sản phẩm';
  const qty=value=>(numFmt(value)||0).toLocaleString('vi-VN',{maximumFractionDigits:2});
  const productDetail=order=>(order.lines||[]).map(line=>productName(line)+': '+qty(line.qtyInvoice??line.qtyOrder??line.qty)+(line.unit?' '+line.unit:'')).join('; ');
  const statusText=status=>({pending:'Chờ xếp',scheduled:'Đã xếp',assigned:'Đã xếp',delivering:'Đang giao',done:'Đã giao',cancelled:'Hủy',failed:'Giao lỗi'})[status]||status||'Chưa xác định';
  const tripText=order=>{
    const trip=(trips||[]).find(item=>String(item.id||'')===String(order.tripId||''));
    return trip?[trip.shiftName||trip.name||trip.code,trip.driverName].filter(Boolean).join(' · '):(order.tripName||order.shiftName||'Chưa có chuyến');
  };
  const totalLines=filtered.reduce((sum,order)=>sum+(order.lines||[]).length,0);
  const totalQty=filtered.reduce((sum,order)=>sum+invoiceQty(order),0);
  const basketTotals=filtered.reduce((sum,order)=>({out:sum.out+numFmt(order.workOut||0),back:sum.back+numFmt(order.workReturn||0)}),{out:0,back:0});
  // V917: tài khoản lái xe không có cột Chụp HĐ (chỉ Kế toán/Admin được bổ sung ảnh).
  const showCaptureColumn=!driverOnly;
  const renderInvoiceActions=order=>!showCaptureColumn?null:canUpload&&!hasUploadedInvoice(order)?h('div',{className:'invoice-report-capture-actions'},h('button',{type:'button',className:'bp','data-scf-action':'report-invoice',disabled:!!uploading[order.id],onClick:()=>pickInvoice(order,'camera')},h('i',{className:'ti ti-camera'}),uploading[order.id]?' Đang lưu…':' Chụp HĐ'),h('button',{type:'button','data-scf-action':'report-invoice',disabled:!!uploading[order.id],onClick:()=>pickInvoice(order,'upload')},'Chọn ảnh')):hasUploadedInvoice(order)?h('small',null,'Đã có ảnh'):'Chỉ kế toán hoặc Admin được bổ sung ảnh';
  const exportExcel=()=>{
    if(!window.XLSX){window.showToast('Công cụ Excel chưa tải xong. Vui lòng thử lại.','warn');return;}
    const rows=[['Lái xe','Ngày giao','Địa điểm','Sản phẩm','SL HĐ','Giờ','Chú ý',...(showBaskets?['Rổ đi','Rổ về']:[]),'Ảnh HĐ']];
    filtered.forEach(order=>(order.lines?.length?order.lines:[null]).forEach((line,index)=>rows.push([driverFor(order),fmtAnyDate(line?.warehouseSourceDeliveryDate||order.deliveryDate||order.date)||'',line?.warehouseSourcePointName||order.pointName||order.address||'',line?productName(line):'',numFmt(line?.qtyInvoice??line?.qtyOrder??line?.qty??0),line?.warehouseSourceDeliveryTime||order.deliveryTime||'',[String(line?.note||'').trim(),index===0?String(order.note||'').trim():''].filter((note,i,notes)=>note&&notes.indexOf(note)===i).join('\n'),...(showBaskets?[index===0?numFmt(order.workOut||0):'',index===0?numFmt(order.workReturn||0):'']:[]),hasUploadedInvoice(order)?order.invoiceImage:'Chưa có ảnh'])));
    if(showBaskets){rows.push([],['Tổng rổ đi',basketTotals.out],['Tổng rổ về',basketTotals.back],['Hiệu rổ đi - rổ về',basketTotals.out-basketTotals.back]);}
    const exportSheet=XLSX.utils.aoa_to_sheet(rows);
    exportSheet['!cols']=[12,26,38,14,10,...(showBaskets?[12,12]:[]),48].map(wch=>({wch}));
    const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,exportSheet,'Bao cao hoa don');
    XLSX.writeFile(wb,'Bao_cao_hoa_don_'+imageFilter+'_' +(fromDate||'tat_ca')+'_'+(toDate||'tat_ca')+'.xlsx');
  };
  return h('div',{className:'invoice-report-page'},
    h('div',{className:'ptitle',style:{display:'flex',justifyContent:'space-between',alignItems:'center',gap:10}},
      h('span',null,h('i',{className:'ti ti-file-alert'}),'Báo cáo hóa đơn'),
      h('div',{style:{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}},h('button',{type:'button','data-scf-action':'view','aria-expanded':showBaskets,'aria-controls':'invoice-basket-summary',onClick:()=>setShowBaskets(v=>!v)},showBaskets?'Ẩn công rổ':'Hiện công rổ'),h(ExportBtn,{onClick:exportExcel}))
    ),
    h('div',{className:'invoice-report-mobile-filter-bar'},filterButton('driver','Lái xe',!!selectedDriver),filterButton('date','Ngày giao',!!fromDate||!!toDate),filterButton('point','Địa điểm',!!pointName||!!area||!!customerName||!!keyword),filterButton('product','Sản phẩm',!!selectedProduct),filterButton('note','Chú ý',noteActive),filterButton('image','Ảnh HĐ',imageFilter!=='all')),
    activeFilter&&h('div',{className:'invoice-report-filter-backdrop',onClick:()=>setActiveFilter('')}),
    h('div',{id:'invoice-report-filters',className:'invoice-report-filters'+(activeFilter?' is-open':''),role:'dialog','aria-label':'Bộ lọc báo cáo hóa đơn','aria-modal':true,onKeyDown:event=>{if(event.key==='Escape')setActiveFilter('');}},
      h('div',{className:'invoice-report-filter-title'},h('strong',null,'Lọc '+({driver:'lái xe',date:'ngày giao',point:'địa điểm',product:'sản phẩm',note:'chú ý',image:'ảnh hóa đơn'}[activeFilter]||'')),h('button',{type:'button','aria-label':'Đóng bộ lọc',onClick:()=>setActiveFilter('')},'×')),
      h('div',{hidden:activeFilter!=='date'},
        h(F,{label:'Chọn thời gian'},h('select',{'aria-label':'Chọn thời gian',value:dateMode,onChange:e=>chooseDateMode(e.target.value)},...[['today','Hôm nay'],['tomorrow','Ngày mai'],['yesterday','Hôm qua'],['month','Theo tháng'],['day','Một ngày'],['range','Khoảng ngày'],['all','Không giới hạn']].map(([value,label])=>h('option',{key:value,value},label)))),
        h('div',{hidden:dateMode!=='month'},h(F,{label:'Tháng'},h('input',{type:'month',value:month,onChange:e=>chooseMonth(e.target.value)}))),
        h(F,{label:'Từ ngày'},h('input',{type:'date',value:fromDate,onChange:e=>{setFromDate(e.target.value);if(dateMode==='day')setToDate(e.target.value);else setDateMode('range');}})),
        h('div',{hidden:dateMode==='day'},h(F,{label:'Đến ngày'},h('input',{type:'date',value:toDate,onChange:e=>{setToDate(e.target.value);setDateMode('range');}})))
      ),
      h('div',{hidden:activeFilter!=='point'},
        h(F,{label:'Khách hàng'},h('select',{value:customerName,onChange:e=>{setCustomerName(e.target.value);setPointName('');}},h('option',{value:''},'Khách hàng'),customerOptions.map(name=>h('option',{key:name,value:name},customerOptionLabel(name))))),
        h(F,{label:'Khu vực'},h('select',{value:area,onChange:e=>{setArea(e.target.value);setPointName('');}},h('option',{value:''},'Khu vực'),areaOptions.map(name=>h('option',{key:name,value:name},name)))),
        h(F,{label:'Địa điểm'},h('select',{value:pointName,onChange:e=>setPointName(e.target.value)},h('option',{value:''},'Địa điểm'),pointOptions.map(name=>h('option',{key:name,value:name},pointOptionLabel(name))))),
        h(F,{label:'Tìm đơn hàng'},h('input',{value:keyword,onChange:e=>setKeyword(e.target.value),placeholder:'Mã đơn, khách hàng, địa điểm...'}))
      ),
      h('div',{hidden:activeFilter!=='product'},h(F,{label:'Sản phẩm'},h('select',{value:selectedProduct,onChange:e=>setSelectedProduct(e.target.value)},h('option',{value:''},'Sản phẩm'),productOptions.map(name=>h('option',{key:name,value:name},name))))),
      h('div',{hidden:activeFilter!=='driver'},h(F,{label:'Lái xe'},h('select',{'aria-label':'Lọc lái xe',value:selectedDriver,onChange:e=>setSelectedDriver(e.target.value)},h('option',{value:''},'Tất cả lái xe'),driverOptions.map(name=>h('option',{key:name,value:name},name))))),
      h('div',{hidden:activeFilter!=='note'},h(F,{label:'Chú ý'},h('select',{'aria-label':'Lọc chú ý',value:noteMode,onChange:e=>setNoteMode(e.target.value)},h('option',{value:''},'Tất cả'),h('option',{value:'has'},'Có chú ý'),h('option',{value:'none'},'Không có chú ý'))),h(F,{label:'Chú ý có chứa'},h('input',{'aria-label':'Tìm trong chú ý',value:noteText,placeholder:'VD: hủy, cùng HĐ',onChange:e=>setNoteText(e.target.value)}))),
      h('div',{hidden:activeFilter!=='image'},h(F,{label:'Ảnh hóa đơn'},h('select',{'aria-label':'Lọc ảnh hóa đơn',value:imageFilter,onChange:e=>setImageFilter(e.target.value)},h('option',{value:'without'},'Chưa có ảnh'),h('option',{value:'with'},'Đã có ảnh'),h('option',{value:'all'},'Có và chưa có ảnh')))),
      h('button',{type:'button',className:'bp',onClick:()=>setActiveFilter('')},'Xong')
    ),
    h('div',{className:'invoice-report-filter-summary'},h('span',null,[fromDate||toDate?[fromDate?displayDate(fromDate):'…',toDate?displayDate(toDate):'…'].join(' – '):'Không giới hạn ngày',selectedDriver,customerName,area,pointName,selectedProduct,keyword,noteMode==='has'?'Có chú ý':noteMode==='none'?'Không có chú ý':'',noteText.trim()?'Chú ý: '+noteText.trim():'',imageFilter==='without'?'Chưa có ảnh':imageFilter==='with'?'Đã có ảnh':'Có và chưa có ảnh'].filter(Boolean).join(' · ')),h('button',{type:'button',className:'bs',onClick:()=>{setFromDate('');setToDate('');setCustomerName('');setPointName('');setArea('');setSelectedProduct('');setKeyword('');setImageFilter('all');setDateMode('all');setSelectedDriver('');setNoteMode('');setNoteText('');}},'Xóa lọc')),
    h('div',{className:'g3 invoice-upload-summary',style:{marginBottom:8}},
      h('div',{className:'sc'},h('div',null,'Tổng đơn theo bộ lọc'),h('b',{style:{fontSize:24}},scoped.length.toLocaleString('vi-VN'))),
      h('div',{className:'sc'},h('div',null,'Chưa có ảnh hóa đơn'),h('b',{style:{fontSize:24,color:'#b45309'}},withoutImage.toLocaleString('vi-VN')+' đơn · '+percent(withoutImage)),h('div',null,withoutImage+' / '+scoped.length+' đơn')),
      h('div',{className:'sc'},h('div',null,'Đã có ảnh hóa đơn'),h('b',{style:{fontSize:24,color:'var(--pri)'}},withImage.toLocaleString('vi-VN')+' đơn · '+percent(withImage)),h('div',null,withImage+' / '+scoped.length+' đơn'))
    ),
    h('p',{style:{fontSize:12,color:'var(--tx2)',marginBottom:14}},'Tỷ lệ trên tổng đơn theo ngày, khách hàng, khu vực, địa điểm, sản phẩm và từ khóa; không thay đổi khi chọn nhóm ảnh.'),
    h('div',{className:'g3 invoice-upload-summary invoice-trip-summary','aria-label':'Thống kê đủ ảnh hóa đơn theo chuyến',style:{marginBottom:8}},
      h('div',{className:'sc'},h('div',null,'Tổng chuyến theo bộ lọc'),h('b',{style:{fontSize:24}},tripCoverage.size.toLocaleString('vi-VN'))),
      h('div',{className:'sc'},h('div',null,'Chuyến chưa đủ ảnh hóa đơn'),h('b',{style:{fontSize:24,color:'#b45309'}},incompleteTrips.toLocaleString('vi-VN')+' chuyến · '+tripPercent(incompleteTrips)),h('div',null,incompleteTrips+' / '+tripCoverage.size+' chuyến')),
      h('div',{className:'sc'},h('div',null,'Chuyến đã đủ ảnh hóa đơn'),h('b',{style:{fontSize:24,color:'var(--pri)'}},completeTrips.toLocaleString('vi-VN')+' chuyến · '+tripPercent(completeTrips)),h('div',null,completeTrips+' / '+tripCoverage.size+' chuyến'))
    ),
    h('p',{className:'invoice-trip-summary-note',style:{fontSize:12,color:'var(--tx2)',marginBottom:14}},'Tính các chuyến có đơn khớp bộ lọc; đủ ảnh khi tất cả đơn hợp lệ trong chuyến đều có ảnh, kể cả đơn ngoài bộ lọc. Không đổi tỷ lệ khi lọc nhóm ảnh.',unassignedOrders?' Có '+unassignedOrders.toLocaleString('vi-VN')+' đơn chưa xếp chuyến, không tính vào tỷ lệ chuyến.':''),
    h('div',{style:{display:'flex',gap:16,flexWrap:'wrap',marginBottom:14,fontSize:13}},h('span',null,'Đang hiển thị: ',h('b',null,filtered.length.toLocaleString('vi-VN')),' đơn'),h('span',null,'Số dòng sản phẩm: ',h('b',null,totalLines.toLocaleString('vi-VN'))),h('span',null,'Tổng SL hóa đơn: ',h('b',null,qty(totalQty)))),
    showBaskets&&h('div',{id:'invoice-basket-summary',className:'g3',style:{marginBottom:14}},
      ...[['Tổng rổ đi',basketTotals.out],['Tổng rổ về',basketTotals.back],['Hiệu rổ đi - rổ về',basketTotals.out-basketTotals.back]].map(([label,value])=>h('div',{key:label,className:'sc'},h('div',null,label),h('b',{style:{fontSize:24,color:'var(--pri3)'}},qty(value))))
    ),
    h('div',{className:'card'},
      h('div',{style:{display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,marginBottom:10}},
        h('div',{style:{fontWeight:700,color:'var(--pri3)'}},listTitle),
        h('span',{style:{fontSize:12,color:'var(--tx2)'}},'Không tính đơn hủy, giao lỗi và đơn SL HĐ = 0')
      ),
      uploadNotice&&h('p',{role:'status',style:{marginBottom:10,color:'var(--pri3)'}},uploadNotice),
      h('div',{className:'invoice-report-mobile-list'},filtered.length?filtered.map(order=>h('article',{key:order.id,className:'invoice-report-order-card'},
        h('div',{className:'invoice-report-card-heading'},h('strong',null,order.pointName||order.address||'—'),h('span',{className:hasUploadedInvoice(order)?'invoice-report-photo-ready':'invoice-report-photo-missing'},hasUploadedInvoice(order)?'Có ảnh':'Thiếu ảnh')),
        h('div',{className:'invoice-report-card-meta'},h('span',null,displayDate(order.deliveryDate||order.date)||'—'),h('b',null,order.deliveryTime||'—')),
        h('small',{className:'invoice-report-card-customer'},[order.customer||order.customerName||'','Lái xe: '+driverFor(order)].filter(Boolean).join(' · ')),
        h('div',{className:'invoice-report-card-products'},...(order.lines||[]).map((line,index)=>h('div',{key:line.id||index},h('span',null,productName(line),order.warehouseMerged&&h('small',null,' · '+(line.warehouseSourcePointName||'')+' · '+(line.warehouseSourceDeliveryTime||''))),h('b',null,qty(line.qtyInvoice??line.qtyOrder??line.qty??0)+(line.unit?' '+line.unit:''))))),
        showBaskets&&h('div',{className:'invoice-report-card-baskets'},h('span',null,'Rổ đi: ',h('b',null,qty(order.workOut||0))),h('span',null,'Rổ về: ',h('b',null,qty(order.workReturn||0)))),
        hasUploadedInvoice(order)&&h('div',{className:'invoice-report-card-preview'},h(TripInvoicePreview,{key:order.invoiceImage,src:order.invoiceImage,orderId:order.warehouseInvoiceInherited?'':(order.warehouseOrderId||order.id),size:'medium',landscape:true,label:'Hóa đơn '+(order.pointName||order.id)})),
        renderInvoiceActions(order)
      )):h('p',{className:'empty-st'},'Không có đơn theo bộ lọc ảnh hóa đơn đang chọn.')),
      h('div',{className:'tw invoice-report-desktop-table'},h('table',{className:'invoice-upload-report-table'},
        h('thead',null,h('tr',null,...['Lái xe','Ngày giao','Địa điểm','Sản phẩm','SL HĐ','Giờ','Chú ý',...(showBaskets?['Rổ đi','Rổ về']:[]),'Ảnh HĐ',...(showCaptureColumn?['Chụp HĐ']:[])].map(label=>h('th',{key:label},label==='Lái xe'?filterButton('driver',label,!!selectedDriver):label==='Chú ý'?filterButton('note',label,noteActive):label==='Ngày giao'?filterButton('date',label,!!fromDate||!!toDate):label==='Địa điểm'?filterButton('point',label,!!pointName||!!area||!!customerName||!!keyword):label==='Sản phẩm'?filterButton('product',label,!!selectedProduct):label==='Ảnh HĐ'?filterButton('image',label,imageFilter!=='all'):label)))),
        h('tbody',null,filtered.length?filtered.flatMap(order=>{
          const lines=order.lines?.length?order.lines:[null],count=lines.length;
          return lines.map((line,index)=>h('tr',{key:String(order.id)+'-'+index,style:{background:hasUploadedInvoice(order)?'':'#fff8dc'}},
            index===0&&h('td',{rowSpan:count},driverFor(order)),
            index===0&&h('td',{rowSpan:count},displayDate(order.deliveryDate||order.date)||'—'),
            order.warehouseMerged?h('td',null,line?.warehouseSourcePointName||order.pointName||'—'):index===0&&h('td',{rowSpan:count},order.pointName||order.address||'—'),
            h('td',null,line?productName(line)+(line.unit?' ('+line.unit+')':''):'—'),
            h('td',null,qty(line?.qtyInvoice??line?.qtyOrder??line?.qty??0)),
            order.warehouseMerged?h('td',null,line?.warehouseSourceDeliveryTime||order.deliveryTime||'—'):index===0&&h('td',{rowSpan:count},order.deliveryTime||'—'),
            h('td',{style:{whiteSpace:'pre-wrap',minWidth:140,color:'var(--danger,#c0392b)'}},[String(line?.note||'').trim(),index===0?String(order.note||'').trim():''].filter((note,i,notes)=>note&&notes.indexOf(note)===i).join('\n')||'—'),
            showBaskets&&index===0&&h('td',{rowSpan:count},qty(order.workOut||0)),
            showBaskets&&index===0&&h('td',{rowSpan:count},qty(order.workReturn||0)),
            index===0&&h('td',{rowSpan:count},hasUploadedInvoice(order)?h(TripInvoicePreview,{key:order.invoiceImage,src:order.invoiceImage,orderId:order.warehouseInvoiceInherited?'':(order.warehouseOrderId||order.id),size:'small',landscape:true,label:'Hóa đơn '+(order.pointName||order.id)}):'Chưa có ảnh'),
            showCaptureColumn&&index===0&&h('td',{rowSpan:count},renderInvoiceActions(order))
          ));
        }):h('tr',null,h('td',{colSpan:(showBaskets?11:9)-(showCaptureColumn?0:1),className:'empty-st'},'Không có đơn theo bộ lọc ảnh hóa đơn đang chọn.')))

      ))
    )
  );
}

function SalesReportTab({orders,customers,products,shifts,quotes}) {
  const _td2=fmtDate();const _ti2=_td2.split('/').reverse().join('-');const _mr2=reportMonthDateRange(_ti2.slice(0,7));const [df,sdf]=useState(_mr2.from); const [dt,sdt]=useState(_mr2.to);
  const [period,setPeriod]=useState('month'); const [monthVal,setMonthVal]=useState(_ti2.slice(0,7)); const [weekVal,setWeekVal]=useState('');
  // V1015: tháng/tuần cũ → tự tải đơn từ kho lưu.
  const salesWeek=period==='week'&&weekVal&&typeof isoWeekDateKeyRange==='function'?isoWeekDateKeyRange(weekVal):null,salesIso=k=>String(k||'').replace(/^(\d{4})(\d{2})(\d{2})$/,'$1-$2-$3');
  if(typeof useScfArchiveRange==='function')useScfArchiveRange(salesWeek?salesIso(salesWeek[0]):monthVal?monthVal+'-01':'',salesWeek?salesIso(salesWeek[1]):monthVal?monthVal+'-28':'');
  const [cust,sCust]=useState(''); const [pt,sPt]=useState(''); const [prod,sProd]=useState(''); const [status,ss]=useState('all'); const [area,sa]=useState('all'); const [shift,ssh]=useState('all'); const [quoteStatus,setQuoteStatus]=useState('all');
  const parseDate=s=>{if(!s)return null;const v=String(s).trim();if(/^\d{4}-\d{2}-\d{2}$/.test(v)){const[y,m,d]=v.split('-');return new Date(Number(y),Number(m)-1,Number(d));}const[d,m,y]=v.split('/');return new Date(Number(y),Number(m)-1,Number(d));};
  const isoOf=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const setMonthRange=v=>{setMonthVal(v);if(!v)return;const[y,m]=v.split('-').map(Number);const a=new Date(y,m-1,1);const b=new Date(y,m,0);sdf(isoOf(a));sdt(isoOf(b));};
  const setWeekRange=v=>{setWeekVal(v);if(!v)return;const[y,w]=v.split('-W').map(Number);const jan4=new Date(y,0,4);const monday=new Date(jan4);monday.setDate(jan4.getDate()-((jan4.getDay()+6)%7)+(w-1)*7);const sunday=new Date(monday);sunday.setDate(monday.getDate()+6);sdf(isoOf(monday));sdt(isoOf(sunday));};
  const inRange=d=>{const dt2=parseDate(d);if(!dt2||Number.isNaN(dt2.getTime()))return false;const f2=df?parseDate(df):null;const t=dt?parseDate(dt):null;if(f2&&dt2<f2)return false;if(t&&dt2>t)return false;return true;};
  const getPoint=o=>{
    const targetName=String(o.pointName||'').trim();
    if(targetName)for(const c of (customers||[]))for(const p of (c.points||[]))if(String(p.name||'').trim()===targetName)return{...p,customerName:c.name,customerId:c.id};
    for(const c of (customers||[]))for(const p of (c.points||[]))if(p.id===o.pointId||p.id===o.ptId)return{...p,customerName:c.name,customerId:c.id};
    return{};
  };
  const orderArea=o=>o.area||getPoint(o).area||((shifts||[]).find(s=>s.id===o.shiftId||s.id===o.prodShiftId)||{}).area||'';
  const orderShift=o=>o.prodShiftId||o.shiftId||((shifts||[]).find(s=>s.timeStart===o.deliveryTime)||{}).id||'';
  const statusLabel={pending:'Chờ xếp',scheduled:'Đã xếp',assigned:'Đã xếp',delivering:'Đang giao',done:'Đã giao',cancelled:'Hủy'};
  const dateKey=s=>{const d=parseDate(s);return d&&Number.isFinite(d.getTime())?d.getTime():0;};
  const quotePrice=(o,l)=>{
    const pInfo=getPoint(o);
    const od=dateKey(o.deliveryDate);
    const usable=(quotes||[]).filter(q=>{
      if(['cancelled','expired'].includes(q.status))return false;
      if(q.customerId&&q.customerId!==(o.customerId||o.custId||pInfo.customerId))return false;
      if(q.customer&&o.customer&&q.customer!==o.customer)return false;
      const pts=q.pointIds||(q.pointId?[q.pointId]:[]);
      const pointNames=q.pointNames||[];
      const qAreas=q.areaNames||[];
      if(!pts.length&&!pointNames.length&&!qAreas.length)return false;
      const orderPointName=String(o.pointName||pInfo.name||'').trim();
      const pointOk=pointNames.length?pointNames.some(name=>String(name||'').trim()===orderPointName):(pts.length&&pts.includes(o.pointId||o.ptId||pInfo.id));
      const areaOk=qAreas.length&&qAreas.includes(orderArea(o));
      if(!pointOk&&!areaOk)return false;
      if(q.dateFrom&&od<dateKey(q.dateFrom))return false;
      if(q.dateTo&&od>dateKey(q.dateTo))return false;
      return (q.lines||[]).some(ql=>ql.productId===l.productId||(ql.productName&&ql.productName===l.productName));
    }).sort((a,b)=>dateKey(b.dateFrom)-dateKey(a.dateFrom));
    const q=usable[0];
    const ql=q&&(q.lines||[]).find(x=>x.productId===l.productId||(x.productName&&x.productName===l.productName));
    return ql?numFmt(ql.price):0;
  };
  const salePrice=(o,l,p2)=>{
    const fromLine=numFmt(l.salePrice||l.sellPrice||l.unitPrice);
    if(fromLine)return fromLine;
    const fromQuote=quotePrice(o,l);
    if(fromQuote)return fromQuote;
    const fromProduct=numFmt(p2.salePrice||p2.sellPrice||p2.priceSale||p2.price||0);
    if(fromProduct)return fromProduct;
    return l.purchasePrice?0:numFmt(l.price||0);
  };
  const filtered=(orders||[]).filter(o=>{
    if(!inRange(o.deliveryDate))return false;
    if(cust&&o.custId!==cust&&o.customerId!==cust)return false;
    if(pt&&o.ptId!==pt&&o.pointId!==pt)return false;
    if(status!=='all'&&o.status!==status)return false;
    if(area!=='all'&&orderArea(o)!==area)return false;
    if(shift!=='all'&&orderShift(o)!==shift)return false;
    const relevantLines=(o.lines||[]).filter(l=>!prod||l.productId===prod);
    if(prod&&!relevantLines.length)return false;
    if(quoteStatus!=='all'){
      const quotedCount=relevantLines.filter(l=>quotePrice(o,l)>0).length;
      const hasAny=quotedCount>0;
      const hasMissing=relevantLines.length===0||quotedCount<relevantLines.length;
      if(quoteStatus==='complete'&&hasMissing)return false;
      if(quoteStatus==='missing'&&!hasMissing)return false;
      if(quoteStatus==='none'&&hasAny)return false;
    }
    return true;
  });
  const active=filtered.filter(o=>o.status!=='cancelled');
  const filtLines=active.flatMap(o=>(o.lines||[]).filter(l=>!prod||l.productId===prod).map(l=>{
    const p2=products.find(x=>x.id===l.productId)||{};
    const qtyProd=numFmt(l.qtyProd)||numFmt(l.qty)||numFmt(l.quantity)||0;
    const qtyInv=numFmt(l.qtyInvoice)||qtyProd;
    const qtyDelivered=l.qtyDelivered!==undefined&&l.qtyDelivered!==''?numFmt(l.qtyDelivered):'';
    const price=salePrice(o,l,p2);
    const unit=String(l.unit||p2.unit||'');
    const qtyForWeight=qtyInv||qtyProd;
    const unitKey=unit.trim().toLowerCase().replace(/[^a-z]/g,'');
    const weight=(unitKey==='kg'||unitKey==='kgs'||unitKey==='kilogram'||unitKey==='kilograms')?qtyForWeight:(numFmt(p2.weightPerUnit)||numFmt(l.weightPerUnit)||0)*qtyForWeight;
    return {...l,orderId:o.id,date:o.deliveryDate,time:o.deliveryTime||'',customer:o.customer||getPoint(o).customerName||'',point:o.pointName||getPoint(o).name||'',area:orderArea(o),status:o.status,invoiceNo:o.invoiceNo||'',productName:l.productName||p2.name||'',unit,qtyProd,qtyInv,qtyDelivered,price,amount:qtyInv*price,weight};
  }));
  const totalQtyProd=filtLines.reduce((s,l)=>s+l.qtyProd,0);
  const totalQtyInv=filtLines.reduce((s,l)=>s+l.qtyInv,0);
  const totalDelivered=filtLines.reduce((s,l)=>s+(l.qtyDelivered===''?0:l.qtyDelivered),0);
  const totalWeight=filtLines.reduce((s,l)=>s+l.weight,0);
  const totalAmount=filtLines.reduce((s,l)=>s+l.amount,0);
  const missingPrice=filtLines.filter(l=>!l.price).length;
  const byProd={};filtLines.forEach(l=>{const k=l.productId||l.productName;if(!byProd[k])byProd[k]={name:l.productName,unit:l.unit,qtyProd:0,qtyInv:0,qtyDelivered:0,weight:0,amount:0};byProd[k].qtyProd+=l.qtyProd;byProd[k].qtyInv+=l.qtyInv;byProd[k].qtyDelivered+=l.qtyDelivered===''?0:l.qtyDelivered;byProd[k].weight+=l.weight;byProd[k].amount+=l.amount;});
  const sxName=name=>String(name||'').replace(/\s+/g,' ').replace(/\s*,\s*\d+(?:[.,]\d+)?\s*KG\s*\/\s*PAC\b/ig,'').replace(/\s+\d+(?:[.,]\d+)?\s*KG\s*\/\s*PAC\b/ig,'').replace(/\s*,\s*PAC\b/ig,'').trim().toUpperCase();
  const byProdKg={};filtLines.forEach(l=>{const k=sxName(l.productName);if(!k)return;if(!byProdKg[k])byProdKg[k]={name:k,qtyInv:0,qtyDelivered:0,weight:0};byProdKg[k].qtyInv+=l.qtyInv;byProdKg[k].qtyDelivered+=l.qtyDelivered===''?0:l.qtyDelivered;byProdKg[k].weight+=l.weight;});
  const byCust={};active.forEach(o=>{const name=o.customer||getPoint(o).customerName||'Chưa rõ KH';if(!byCust[name])byCust[name]={orders:0,lines:0,qty:0,weight:0,amount:0};byCust[name].orders++;(o.lines||[]).forEach(l=>{if(prod&&l.productId!==prod)return;const p2=products.find(x=>x.id===l.productId)||{};const q=numFmt(l.qtyInvoice)||numFmt(l.qtyProd)||numFmt(l.qty)||0;byCust[name].lines++;byCust[name].qty+=q;byCust[name].weight+=(String(l.unit||p2.unit||'').toLowerCase().includes('kg')?q:(numFmt(p2.weightPerUnit)||0)*q);byCust[name].amount+=q*numFmt(l.price||l.salePrice||p2.price||0);});});
  const byArea={};filtLines.forEach(l=>{const k=l.area||'Chưa có KV';if(!byArea[k])byArea[k]={orders:new Set(),qty:0,weight:0,amount:0};byArea[k].orders.add(l.orderId);byArea[k].qty+=l.qtyInv;byArea[k].weight+=l.weight;byArea[k].amount+=l.amount;});
  const detailRows=filtLines.map(l=>({date:l.date,time:l.time,orderId:l.orderId,customer:l.customer,point:l.point,area:l.area,productName:l.productName,unit:l.unit,qtyProd:l.qtyProd,qtyInvoice:l.qtyInv,qtyDelivered:l.qtyDelivered,weight:l.weight,price:l.price,amount:l.amount,status:statusLabel[l.status]||l.status,invoiceNo:l.invoiceNo}));
  const selCust=customers.find(c=>c.id===cust);
  const areas=[...new Set((customers||[]).flatMap(c=>(c.points||[]).map(p=>p.area).filter(Boolean)).concat((orders||[]).map(o=>orderArea(o)).filter(Boolean)))].sort();
  return h('div',null,
    h('div',{className:'ptitle'},h('i',{className:'ti ti-chart-line',style:{fontSize:20}}),'Báo cáo bán hàng'),
    h('div',{className:'card',style:{marginBottom:'1.25rem'}},
      h('div',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:'0 1rem'}},
        h(F,{label:'Kiểu lọc'},h('select',{value:period,onChange:e=>setPeriod(e.target.value)},
          h('option',{value:'day'},'Theo ngày'),
          h('option',{value:'week'},'Theo tuần'),
          h('option',{value:'month'},'Theo tháng'),
          h('option',{value:'custom'},'Tùy chọn')
        )),
        period==='month'&&h(F,{label:'Chọn tháng'},h('input',{type:'month',value:monthVal,onChange:e=>setMonthRange(e.target.value)})),
        period==='week'&&h(F,{label:'Chọn tuần'},h('input',{type:'week',value:weekVal,onChange:e=>setWeekRange(e.target.value)})),
        h(F,{label:'Từ ngày'},h('input',{type:'date',value:df,onChange:e=>sdf(e.target.value)})),
        h(F,{label:'Đến ngày'},h('input',{type:'date',value:dt,onChange:e=>sdt(e.target.value)})),
        h(F,{label:'Khách hàng'},h('select',{value:cust,onChange:e=>{sCust(e.target.value);sPt('');}},h('option',{value:''},'Tất cả KH'),customers.map(c=>h('option',{key:c.id,value:c.id},c.name)))),
        h(F,{label:'Địa điểm giao'},h('select',{value:pt,onChange:e=>sPt(e.target.value),disabled:!selCust},h('option',{value:''},'Tất cả địa điểm'),(selCust?.points||[]).map(p2=>h('option',{key:p2.id,value:p2.id},p2.name)))),
        h(F,{label:'Khu vực'},h('select',{value:area,onChange:e=>sa(e.target.value)},h('option',{value:'all'},'Tất cả khu vực'),areas.map(a=>h('option',{key:a,value:a},a)))),
        h(F,{label:'Ca / giờ'},h('select',{value:shift,onChange:e=>ssh(e.target.value)},h('option',{value:'all'},'Tất cả ca'),(shifts||[]).map(s=>h('option',{key:s.id,value:s.id},(s.timeStart?s.timeStart+' - ':'')+s.name+(s.area?' - '+s.area:''))))),
        h(F,{label:'Sản phẩm'},h('select',{value:prod,onChange:e=>sProd(e.target.value)},h('option',{value:''},'Tất cả SP'),products.map(p2=>h('option',{key:p2.id,value:p2.id},p2.name)))),
        h(F,{label:'Trạng thái'},h('select',{value:status,onChange:e=>ss(e.target.value)},h('option',{value:'all'},'Tất cả trạng thái'),Object.entries(statusLabel).map(([v,l])=>h('option',{key:v,value:v},l)))),
        h(F,{label:'Tình trạng báo giá'},h('select',{value:quoteStatus,onChange:e=>setQuoteStatus(e.target.value)},
          h('option',{value:'all'},'Tất cả đơn'),
          h('option',{value:'complete'},'Đủ báo giá'),
          h('option',{value:'missing'},'Thiếu báo giá'),
          h('option',{value:'none'},'Không có báo giá')
        ))
      ),
      h('div',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))',gap:'1rem',marginTop:4}},
        [['Số đơn hàng',filtered.length+' đơn','ti-file-invoice'],['SL Đặt',totalQtyProd.toLocaleString(),'ti-building-factory'],['SL hóa đơn',totalQtyInv.toLocaleString(),'ti-receipt'],['SL đã giao',totalDelivered.toLocaleString(),'ti-truck-delivery'],['Tổng khối lượng',totalWeight.toFixed(2)+' kg','ti-weight'],['Doanh thu',totalAmount?totalAmount.toLocaleString('vi-VN')+'đ':'—','ti-cash'],['Thiếu giá bán',missingPrice+' dòng','ti-alert-circle']].map(([l,v,ic])=>
          h('div',{key:l,style:{background:'var(--bg2)',borderRadius:'var(--r)',padding:'12px 16px'}},
            h('div',{style:{fontSize:11,color:'var(--tx2)',marginBottom:4,display:'flex',alignItems:'center',gap:5}},h('i',{className:'ti '+ic,style:{fontSize:12}}),l),
            h('div',{style:{fontSize:20,fontWeight:600,color:'var(--pri)'}},v)
          )
        )
      ),
      h('div',{style:{display:'flex',justifyContent:'flex-end',marginTop:10}},
        h(ExportBtn,{onClick:()=>xlsxExport(detailRows,[['date','Ngày giao'],['time','Giờ'],['orderId','Mã đơn'],['customer','Khách hàng'],['point','Địa điểm'],['area','Khu vực'],['productName','Sản phẩm'],['unit','ĐVT'],['qtyProd','SL Đặt'],['qtyInvoice','SL HĐ'],['qtyDelivered','SL đã giao'],['weight','Kg'],['price','Đơn giá'],['amount','Thành tiền'],['status','Trạng thái'],['invoiceNo','Hóa đơn']],'Bao_cao_ban_hang')})
      )
    ),
    h('div',{className:'mobile-only report-mobile-section'},
      Object.keys(byProd).length?Object.entries(byProd).map(([id,v])=>h('div',{key:'mprod_'+id,className:'mobile-data-card'},
        h('div',{className:'mobile-data-head'},
          h('div',null,
            h('div',{className:'mobile-data-title'},v.name),
            h('div',{className:'mobile-data-sub'},v.unit||'—')
          ),
          h('div',{className:'mobile-data-sub'},v.amount?v.amount.toLocaleString('vi-VN')+'đ':'—')
        ),
        h('div',{className:'mobile-data-grid'},
          h('div',{className:'mobile-data-item'},h('b',null,'SL Đặt'),h('span',null,v.qtyProd.toLocaleString())),
          h('div',{className:'mobile-data-item'},h('b',null,'SL HĐ'),h('span',null,v.qtyInv.toLocaleString())),
          h('div',{className:'mobile-data-item'},h('b',null,'SL giao'),h('span',null,v.qtyDelivered.toLocaleString())),
          h('div',{className:'mobile-data-item'},h('b',null,'Kg'),h('span',null,v.weight.toFixed(2)))
        )
      )):h('div',{className:'card',style:{textAlign:'center',color:'var(--tx2)'}},'Chưa có dữ liệu sản phẩm.')
    ),
    h('div',{className:'mobile-only report-mobile-section'},
      Object.keys(byCust).length?Object.entries(byCust).map(([name,v])=>h('div',{key:'mcust_'+name,className:'mobile-data-card'},
        h('div',{className:'mobile-data-head'},
          h('div',{className:'mobile-data-title'},name),
          h('div',{className:'mobile-data-sub'},v.orders+' đơn')
        ),
        h('div',{className:'mobile-data-grid'},
          h('div',{className:'mobile-data-item'},h('b',null,'Mặt hàng'),h('span',null,v.lines)),
          h('div',{className:'mobile-data-item'},h('b',null,'SL HĐ'),h('span',null,v.qty.toLocaleString())),
          h('div',{className:'mobile-data-item'},h('b',null,'Kg'),h('span',null,v.weight.toFixed(2))),
          h('div',{className:'mobile-data-item'},h('b',null,'Doanh thu'),h('span',null,v.amount?v.amount.toLocaleString('vi-VN')+'đ':'—'))
        )
      )):h('div',{className:'card',style:{textAlign:'center',color:'var(--tx2)'}},'Chưa có dữ liệu khách hàng.')
    ),
    h('div',{className:'report-grid-2 desktop-only'},
      h('div',null,
        h('div',{style:{fontWeight:600,color:'var(--pri3)',margin:'0 0 6px 4px'}},'Thống kê sản phẩm'),
        h('div',{className:'tw'},h('table',null,
          h('thead',null,h('tr',null,...['Sản phẩm','ĐVT','SL Đặt','SL HĐ','SL giao','Kg','Doanh thu'].map(c=>h('th',{key:c},c)))),
          h('tbody',null,Object.keys(byProd).length?Object.entries(byProd).map(([id,v])=>h('tr',{key:id},
            h('td',null,h('div',{style:{fontWeight:500}},v.name)),h('td',null,h('span',{className:'badge sbadge'},v.unit||'—')),
            h('td',null,h('span',{style:{fontWeight:600,color:'var(--pri)'}},v.qtyProd.toLocaleString())),
            h('td',null,h('span',{style:{fontWeight:600}},v.qtyInv.toLocaleString())),
            h('td',null,v.qtyDelivered.toLocaleString()),h('td',null,v.weight.toFixed(2)),
            h('td',null,v.amount?v.amount.toLocaleString('vi-VN')+'đ':'—')
          )):h('tr',null,h('td',{colSpan:7,className:'empty-st'},'Chưa có dữ liệu sản phẩm.')))
        ))
      ),
      h('div',{className:'tw'},h('table',null,
        h('thead',null,h('tr',null,...['Khách hàng','Số đơn','Số mặt hàng','SL HĐ','Kg','Doanh thu'].map(c=>h('th',{key:c},c)))),
        h('tbody',null,Object.keys(byCust).length?Object.entries(byCust).map(([name,v])=>h('tr',{key:name},h('td',null,h('div',{style:{fontWeight:500}},name)),h('td',null,v.orders+' đơn'),h('td',null,v.lines+' mặt hàng'),h('td',null,v.qty.toLocaleString()),h('td',null,v.weight.toFixed(2)),h('td',null,v.amount?v.amount.toLocaleString('vi-VN')+'đ':'—'))):h('tr',null,h('td',{colSpan:6,className:'empty-st'},'Chưa có dữ liệu khách hàng.')))
      ))
    ),
    h('div',{className:'mobile-only report-mobile-section'},
      Object.keys(byProdKg).length?Object.entries(byProdKg).map(([id,v])=>h('div',{key:'mkg_'+id,className:'mobile-data-card'},
        h('div',{className:'mobile-data-head'},
          h('div',{className:'mobile-data-title'},v.name),
          h('div',{className:'mobile-data-sub'},v.weight.toFixed(2)+' kg')
        ),
        h('div',{className:'mobile-data-grid'},
          h('div',{className:'mobile-data-item'},h('b',null,'SL HĐ'),h('span',null,v.qtyInv.toLocaleString())),
          h('div',{className:'mobile-data-item'},h('b',null,'SL giao'),h('span',null,v.qtyDelivered.toLocaleString()))
        )
      )):h('div',{className:'card',style:{textAlign:'center',color:'var(--tx2)'}},'Chưa có dữ liệu quy đổi kg.')
    ),
    h('div',{className:'desktop-only'},
      h('div',{style:{fontWeight:600,color:'var(--pri3)',margin:'0 0 6px 4px'}},'Thống kê sản phẩm quy đổi kg'),
      h('div',{className:'tw',style:{marginBottom:'1rem'}},h('table',null,
        h('thead',null,h('tr',null,...['Sản phẩm SX','SL hóa đơn','SL đã giao','Kg'].map(c=>h('th',{key:c},c)))),
        h('tbody',null,Object.keys(byProdKg).length?Object.entries(byProdKg).map(([id,v])=>h('tr',{key:'kg_'+id},
          h('td',null,h('div',{style:{fontWeight:500}},v.name)),
          h('td',null,h('span',{style:{fontWeight:600}},v.qtyInv.toLocaleString())),
          h('td',null,v.qtyDelivered.toLocaleString()),
          h('td',null,h('span',{style:{fontWeight:650,color:'var(--pri)'}},v.weight.toFixed(2)+' kg'))
        )):h('tr',null,h('td',{colSpan:4,className:'empty-st'},'Chưa có dữ liệu quy đổi kg.')))
      ))
    ),
    h('div',{className:'mobile-only report-mobile-section'},
      Object.keys(byArea).length?Object.entries(byArea).map(([name,v])=>h('div',{key:'marea_'+name,className:'mobile-data-card'},
        h('div',{className:'mobile-data-head'},
          h('div',{className:'mobile-data-title'},name),
          h('div',{className:'mobile-data-sub'},v.orders.size+' đơn')
        ),
        h('div',{className:'mobile-data-grid'},
          h('div',{className:'mobile-data-item'},h('b',null,'SL HĐ'),h('span',null,v.qty.toLocaleString())),
          h('div',{className:'mobile-data-item'},h('b',null,'Kg'),h('span',null,v.weight.toFixed(2))),
          h('div',{className:'mobile-data-item'},h('b',null,'Doanh thu'),h('span',null,v.amount?v.amount.toLocaleString('vi-VN')+'đ':'—'))
        )
      )):h('div',{className:'card',style:{textAlign:'center',color:'var(--tx2)'}},'Chưa có dữ liệu khu vực.')
    ),
    h('div',{className:'tw desktop-only',style:{marginBottom:'1rem'}},h('table',null,
      h('thead',null,h('tr',null,...['Khu vực','Số đơn','SL HĐ','Kg','Doanh thu'].map(c=>h('th',{key:c},c)))),
      h('tbody',null,Object.keys(byArea).length?Object.entries(byArea).map(([name,v])=>h('tr',{key:name},h('td',null,h('b',null,name)),h('td',null,v.orders.size+' đơn'),h('td',null,v.qty.toLocaleString()),h('td',null,v.weight.toFixed(2)),h('td',null,v.amount?v.amount.toLocaleString('vi-VN')+'đ':'—'))):h('tr',null,h('td',{colSpan:5,className:'empty-st'},'Chưa có dữ liệu khu vực.')))
    )),
    h('div',{className:'mobile-only report-mobile-section'},
      detailRows.length?detailRows.map((r,i)=>h('div',{key:'msale_'+r.orderId+'_'+i,className:'mobile-data-card'},
        h('div',{className:'mobile-data-head'},
          h('div',null,
            h('div',{className:'mobile-data-title'},r.productName),
            h('div',{className:'mobile-data-sub'},r.customer+' • '+(r.point||'—'))
          ),
          h('div',{className:'mobile-data-sub'},r.date+' '+(r.time||''))
        ),
        h('div',{className:'mobile-data-grid'},
          h('div',{className:'mobile-data-item'},h('b',null,'SL HĐ'),h('span',null,r.qtyInvoice.toLocaleString())),
          h('div',{className:'mobile-data-item'},h('b',null,'SL giao'),h('span',null,r.qtyDelivered===''?'—':r.qtyDelivered.toLocaleString())),
          h('div',{className:'mobile-data-item'},h('b',null,'Kg'),h('span',null,r.weight.toFixed(2))),
          h('div',{className:'mobile-data-item'},h('b',null,'Doanh thu'),h('span',null,r.amount?r.amount.toLocaleString('vi-VN')+'đ':'—'))
        ),
        h('div',{className:'mobile-data-sub'},'KV: '+(r.area||'—')+' • Trạng thái: '+r.status)
      )):h('div',{className:'card',style:{textAlign:'center',color:'var(--tx2)'}},'Chưa có chi tiết bán hàng.')
    ),
    h('div',{className:'tw desktop-only'},h('table',null,
      h('thead',null,h('tr',null,...['Ngày','Giờ','Mã đơn','Khách hàng','Địa điểm','KV','Sản phẩm','SL Đặt','SL HĐ','SL giao','Kg','Đơn giá','Doanh thu','Trạng thái'].map(c=>h('th',{key:c},c)))),
      h('tbody',null,detailRows.length?detailRows.map((r,i)=>h('tr',{key:r.orderId+'_'+i},h('td',null,r.date),h('td',null,r.time||'—'),h('td',null,r.orderId),h('td',null,r.customer),h('td',null,r.point),h('td',null,h('span',{className:'badge sbadge'},r.area||'—')),h('td',null,r.productName),h('td',null,r.qtyProd.toLocaleString()),h('td',null,r.qtyInvoice.toLocaleString()),h('td',null,r.qtyDelivered===''?'—':r.qtyDelivered.toLocaleString()),h('td',null,r.weight.toFixed(2)),h('td',null,r.price?r.price.toLocaleString('vi-VN')+'đ':h('span',{style:{color:'#A32D2D'}},'Thiếu giá')),h('td',null,r.amount?r.amount.toLocaleString('vi-VN')+'đ':'—'),h('td',null,r.status))):h('tr',null,h('td',{colSpan:14,className:'empty-st'},'Chưa có chi tiết bán hàng.')))
    ))
  );
}
