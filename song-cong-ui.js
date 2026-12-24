(function(api){
  'use strict';
  if(!api)return;

  var numericFields=['bun_tuoi','bun_soi_to','bun_la','e','pho_tuoi','quay_doi'];
  var customerCatalog=[];
  function plain(value){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();}
  function setCustomers(items){customerCatalog=(items||[]).filter(function(x){return x&&x.id&&x.name&&x.active!==false;}).map(function(x){return {id:String(x.id),name:String(x.name),code:String(x.code||'')};}).sort(function(a,b){return a.name.localeCompare(b.name,'vi');});}
  function distance(a,b){var prev=Array.from({length:b.length+1},function(_,i){return i;});for(var i=1;i<=a.length;i++){var next=[i];for(var j=1;j<=b.length;j++)next[j]=Math.min(next[j-1]+1,prev[j]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));prev=next;}return prev[b.length];}
  function matchCustomer(value){var q=plain(value);if(!q)return null;var exact=customerCatalog.filter(function(x){return plain(x.name)===q||plain(x.code)===q;});if(exact.length===1)return exact[0];var token=customerCatalog.filter(function(x){var n=plain(x.name);return n.split(/\s+/).indexOf(q)>=0||q.split(/\s+/).indexOf(n)>=0;});if(token.length===1)return token[0];var ranked=customerCatalog.map(function(x){var n=plain(x.name),d=distance(q,n);return {item:x,d:d,score:1-d/Math.max(q.length,n.length,1)};}).filter(function(x){return x.score>=0.72&&x.d<=(q.length<=5?1:2);}).sort(function(a,b){return b.score-a.score||a.d-b.d;});return ranked.length&&(!ranked[1]||ranked[0].score>ranked[1].score)?ranked[0].item:null;}
  function matchCustomers(rows,items){setCustomers(items);var missing=[];var output=(rows||[]).map(function(source){var row=Object.assign(api.emptyRow(),source),found=customerCatalog.find(function(x){return x.id===String(row.customer_id||'');})||matchCustomer(row.customer);if(found){row.customer_id=found.id;row.customer=found.name;}else{row.customer_id='';if(row.customer)missing.push(row.customer);}return row;});return {rows:output,missing:missing};}
  function customerOptions(row){var selected=String(row.customer_id||''),html='';if(!selected)html='<option value="" selected>'+(row.customer?'Không tìm được: '+esc(row.customer):'Chọn khách hàng')+'</option>';else html='<option value="">Chọn khách hàng</option>';return html+customerCatalog.map(function(x){return '<option value="'+esc(x.id)+'" data-name="'+esc(x.name)+'" '+(x.id===selected?'selected':'')+'>'+esc(x.name)+(x.code?' · '+esc(x.code):'')+'</option>';}).join('');}
  function esc(value){return String(value==null?'':value).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function dateText(value){if(!value)return '—';var parts=String(value).slice(0,10).split('-');return parts.length===3?parts[2]+'/'+parts[1]+'/'+parts[0]:value;}
  function rowMarkup(row,index,solar,lunar,editable){
    var cells;
    if(editable){
      cells='<td><select data-sc-customer>'+customerOptions(row)+'</select></td>'+numericFields.map(function(key){return '<td><input data-sc-field="'+key+'" type="number" step="any" value="'+Number(row[key]||0)+'"></td>';}).join('');
    }else{
      cells='<td><b>'+esc(row.customer||'—')+'</b></td>'+numericFields.map(function(key){return '<td>'+Number(row[key]||0)+'</td>';}).join('');
    }
    return '<tr data-sc-row="'+index+'"><td class="song-cong-stt">'+(index+1)+'</td><td>'+dateText(solar)+'</td><td>'+esc(lunar||'—')+'</td>'+cells+'<td class="song-cong-total" data-sc-total>'+api.total(row)+'</td>'+(editable?'<td><button type="button" class="icon-btn danger" data-sc-remove="'+index+'"><i class="ti ti-trash"></i></button></td>':'')+'</tr>';
  }
  function summaryMarkup(rows,editable){
    if(!rows.length)return '';
    var sums={};numericFields.forEach(function(key){sums[key]=rows.reduce(function(sum,row){return sum+Number(row[key]||0);},0);});
    var grand=rows.reduce(function(sum,row){return sum+api.total(row);},0);
    return '<tfoot><tr class="song-cong-summary"><td></td><td colspan="3">TỔNG CỘNG</td>'+numericFields.map(function(key){return '<td data-sc-summary="'+key+'">'+sums[key]+'</td>';}).join('')+'<td class="song-cong-total" data-sc-summary="total">'+grand+'</td>'+(editable?'<td></td>':'')+'</tr></tfoot>';
  }
  function tableMarkup(rows,solar,lunar,editable){
    var body=rows.length?rows.map(function(row,index){return rowMarkup(row,index,solar,lunar,editable);}).join(''):'<tr><td colspan="'+(editable?12:11)+'" class="song-cong-empty">Chưa có dòng. Hãy bấm “Chuyển sang bảng”.</td></tr>';
    return '<div class="song-cong-table-wrap"><table class="song-cong-table"><thead><tr><th>STT</th><th>Ngày dương</th><th>Ngày âm</th><th>Tên khách</th><th>Bún tươi</th><th>Bún tươi sợi to</th><th>Bún lá</th><th>Ế trả về</th><th>Bánh phở tươi</th><th>Quẩy đôi (cái, HH)</th><th>Tổng bún/phở</th>'+(editable?'<th></th>':'')+'</tr></thead><tbody>'+body+'</tbody>'+summaryMarkup(rows,editable)+'</table></div>';
  }
  function collect(target){
    return Array.from(target.querySelectorAll('[data-sc-row]')).map(function(tr){
      var row=api.emptyRow(),customer=tr.querySelector('[data-sc-customer]');
      if(customer){row.customer_id=customer.value;row.customer=customer.selectedOptions[0]&&customer.selectedOptions[0].dataset.name||customer.selectedOptions[0]&&customer.selectedOptions[0].textContent.replace(/^Không tìm được:\s*/,'').trim()||'';}
      tr.querySelectorAll('[data-sc-field]').forEach(function(input){row[input.dataset.scField]=Number(input.value||0);});
      return row;
    }).filter(function(row){return row.customer||numericFields.some(function(key){return Number(row[key]||0)!==0;});});
  }
  function refreshSummary(target){var rows=collect(target),sums={};numericFields.forEach(function(key){sums[key]=rows.reduce(function(sum,row){return sum+Number(row[key]||0);},0);});target.querySelectorAll('[data-sc-summary]').forEach(function(cell){cell.textContent=cell.dataset.scSummary==='total'?rows.reduce(function(sum,row){return sum+api.total(row);},0):sums[cell.dataset.scSummary];});}
  function bind(target,solar,lunar){
    target.querySelectorAll('[data-sc-customer]').forEach(function(select){select.onchange=function(){select.classList.toggle('song-cong-customer-missing',!select.value);};select.classList.toggle('song-cong-customer-missing',!select.value);});
    target.querySelectorAll('[data-sc-field]').forEach(function(input){input.oninput=function(){var tr=input.closest('[data-sc-row]'),row=api.emptyRow();tr.querySelectorAll('[data-sc-field]').forEach(function(el){row[el.dataset.scField]=Number(el.value||0);});tr.querySelector('[data-sc-total]').textContent=api.total(row);refreshSummary(target);};});
    target.querySelectorAll('[data-sc-remove]').forEach(function(button){button.onclick=function(){var rows=collect(target);rows.splice(Number(button.dataset.scRemove),1);renderEditor(target,rows,solar,lunar);};});
  }
  function renderEditor(target,rows,solar,lunar){target.innerHTML=tableMarkup(rows||[],solar,lunar,true);bind(target,solar,lunar);}

  api.tableMarkup=tableMarkup;
  api.renderEditor=renderEditor;
  api.collect=collect;
  api.setCustomers=setCustomers;
  api.matchCustomers=matchCustomers;
})(window.QLKHSongCong);
