(function(){
  'use strict';

  function int(value){return Math.floor(value);}
  function jdFromDate(day,month,year){
    var a=int((14-month)/12),y=year+4800-a,m=month+12*a-3;
    var jd=day+int((153*m+2)/5)+365*y+int(y/4)-int(y/100)+int(y/400)-32045;
    if(jd<2299161)jd=day+int((153*m+2)/5)+365*y+int(y/4)-32083;
    return jd;
  }
  function jdToDate(jd){
    var a,b,c,d,e,m;
    if(jd>2299160){a=jd+32044;b=int((4*a+3)/146097);c=a-int(b*146097/4);}
    else{b=0;c=jd+32082;}
    d=int((4*c+3)/1461);e=c-int(1461*d/4);m=int((5*e+2)/153);
    return [e-int((153*m+2)/5)+1,m+3-12*int(m/10),b*100+d-4800+int(m/10)];
  }
  function newMoon(k){
    var t=k/1236.85,t2=t*t,t3=t2*t,dr=Math.PI/180;
    var jd=2415020.75933+29.53058868*k+0.0001178*t2-0.000000155*t3+0.00033*Math.sin((166.56+132.87*t-0.009173*t2)*dr);
    var m=359.2242+29.10535608*k-0.0000333*t2-0.00000347*t3;
    var mp=306.0253+385.81691806*k+0.0107306*t2+0.00001236*t3;
    var f=21.2964+390.67050646*k-0.0016528*t2-0.00000239*t3;
    var c1=(0.1734-0.000393*t)*Math.sin(m*dr)+0.0021*Math.sin(2*m*dr)-0.4068*Math.sin(mp*dr)+0.0161*Math.sin(2*mp*dr)-0.0004*Math.sin(3*mp*dr)+0.0104*Math.sin(2*f*dr)-0.0051*Math.sin((m+mp)*dr)-0.0074*Math.sin((m-mp)*dr)+0.0004*Math.sin((2*f+m)*dr)-0.0004*Math.sin((2*f-m)*dr)-0.0006*Math.sin((2*f+mp)*dr)+0.001*Math.sin((2*f-mp)*dr)+0.0005*Math.sin((2*mp+m)*dr);
    var delta=t<-11?0.001+0.000839*t+0.0002261*t2-0.00000845*t3-0.000000081*t*t3:-0.000278+0.000265*t+0.000262*t2;
    return jd+c1-delta;
  }
  function sunLongitude(jdn){
    var t=(jdn-2451545)/36525,t2=t*t,dr=Math.PI/180;
    var m=357.5291+35999.0503*t-0.0001559*t2-0.00000048*t*t2;
    var l0=280.46645+36000.76983*t+0.0003032*t2;
    var dl=(1.9146-0.004817*t-0.000014*t2)*Math.sin(dr*m)+(0.019993-0.000101*t)*Math.sin(2*dr*m)+0.00029*Math.sin(3*dr*m);
    var l=(l0+dl)*dr;l-=Math.PI*2*int(l/(Math.PI*2));return l;
  }
  function newMoonDay(k,timeZone){return int(newMoon(k)+0.5+timeZone/24);}
  function sunSector(dayNumber,timeZone){return int(sunLongitude(dayNumber-0.5-timeZone/24)/Math.PI*6);}
  function lunarMonth11(year,timeZone){
    var off=jdFromDate(31,12,year)-2415021,k=int(off/29.530588853),nm=newMoonDay(k,timeZone);
    if(sunSector(nm,timeZone)>=9)nm=newMoonDay(k-1,timeZone);
    return nm;
  }
  function leapMonthOffset(a11,timeZone){
    var k=int((a11-2415021.076998695)/29.530588853+0.5),last=0,i=1,arc=sunSector(newMoonDay(k+i,timeZone),timeZone);
    do{last=arc;i++;arc=sunSector(newMoonDay(k+i,timeZone),timeZone);}while(arc!==last&&i<14);
    return i-1;
  }
  function lunarToSolar(day,month,year,leap){
    var timeZone=7,a11,b11;
    if(month<11){a11=lunarMonth11(year-1,timeZone);b11=lunarMonth11(year,timeZone);}
    else{a11=lunarMonth11(year,timeZone);b11=lunarMonth11(year+1,timeZone);}
    if(leap&&b11-a11<=365)return null;
    var k=int(0.5+(a11-2415021.076998695)/29.530588853),off=month-11;if(off<0)off+=12;
    if(b11-a11>365){
      var leapOff=leapMonthOffset(a11,timeZone),leapMonth=leapOff-2;if(leapMonth<0)leapMonth+=12;
      if(leap&&month!==leapMonth)return null;if(leap||off>=leapOff)off++;
    }
    return jdToDate(newMoonDay(k+off,timeZone)+day-1);
  }
  function pad(value){return String(value).padStart(2,'0');}
  function iso(parts){return parts[2]+'-'+pad(parts[1])+'-'+pad(parts[0]);}
  function dateInfo(text,referenceIso){
    var match=String(text||'').match(/ngày[^0-9]{0,12}(\d{1,2})\s*[\/.-]\s*(\d{1,2})(?:\s*[\/.-]\s*(\d{2,4}))?/i);
    if(!match)return null;
    var day=Number(match[1]),month=Number(match[2]),explicit=match[3]?Number(match[3]):0;
    if(explicit&&explicit<100)explicit+=2000;
    if(day<1||day>30||month<1||month>12)return null;
    var refIso=referenceIso||new Date().toISOString().slice(0,10),refYear=Number(refIso.slice(0,4)),refTime=Date.parse(refIso+'T12:00:00Z');
    var years=explicit?[explicit]:[refYear-1,refYear,refYear+1],best=null,wantsLeap=/nhuận/i.test(String(text||''));
    years.forEach(function(year){
      (wantsLeap?[true]:[false,true]).forEach(function(leap){
        var solar=lunarToSolar(day,month,year,leap);if(!solar)return;
        var solarIso=iso(solar),distance=Math.abs(Date.parse(solarIso+'T12:00:00Z')-refTime);
        if(!best||distance<best.distance)best={solar:solarIso,lunar:day+'/'+month+(leap?' nhuận':'')+'/'+year,distance:distance};
      });
    });
    return best;
  }
  function emptyRow(){return {customer_id:'',customer:'',bun_tuoi:0,bun_soi_to:0,bun_la:0,e:0,e_banh_cuon:0,pho_tuoi:0,quay_doi:0};}
  function fieldQuantity(key,value){var n=Number(value||0);return key==='e'||key==='e_banh_cuon'?-Math.abs(n):n;}
  function total(row){return ['bun_tuoi','bun_soi_to','bun_la','pho_tuoi'].reduce(function(sum,key){return sum+Number(row[key]||0);},0)-Math.abs(Number(row.e||0));}
  function plain(value){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();}
  function parse(text){
    var rows=[];
    String(text||'').split(/\r?\n/).forEach(function(raw){
      var line=raw.replace(/^[\s*#•-]+/,'').replace(/\*\*/g,'').trim();
      var pair=line.match(/^([^:]{1,50}):\s*(.+)$/);if(!pair||plain(pair[1])==='ngay')return;
      var row=emptyRow();row.customer=pair[1].trim();var expression=pair[2].split('=')[0].replace(/[−–—﹣－]/g,'-').replace(/b\s*\/\s*c/gi,'BC'),found=false;
      var token=/([+-]?)\s*(\d+(?:[.,]\d+)?)\s*(Ế\s*BC|E\s*BC|BC\s*Ế|BC\s*E|BC|BP|ST|C|P|Q|Ế|E|QUẨY)?/gi,match;
      while((match=token.exec(expression))){
        var value=Number(match[2].replace(',','.'))*(match[1]==='-'?-1:1),code=plain(match[3]||'').replace(/\s/g,'');
        
        var key=code==='st'?'bun_soi_to':code==='c'?'bun_la':code==='p'||code==='bp'?'pho_tuoi':code==='q'||code==='quay'?'quay_doi':code==='bc'||code==='ebc'||code==='bce'?'e_banh_cuon':code==='e'||(!code&&match[1]==='-')?'e':'bun_tuoi';
        row[key]+=key==='quay_doi'?value*50:fieldQuantity(key,value);found=true;
      }
      if(found)rows.push(row);
    });
    return rows;
  }

  function parseDays(text,reference){
    var groups=[],current=null,prefix=[];
    String(text||'').split(/\r?\n/).forEach(function(line){
      if(/ngày/i.test(line)){
        var info=dateInfo(line,reference);
        if(!info)throw new Error('Ngày không hợp lệ: '+line);
        if(!current&&parse(prefix.join('\n')).length)throw new Error('Có dòng khách trước dòng ngày đầu tiên.');
        current={solar:info.solar,lunar:info.lunar,lines:[line]};groups.push(current);
      }else if(current)current.lines.push(line);else prefix.push(line);
    });
    return groups.map(function(group){group.content=group.lines.join('\n');group.rows=parse(group.content).map(function(row){row.order_date=group.solar;row.lunar_date=group.lunar;return row;});return group;});
  }
  window.QLKHSongCong={parseDays:parseDays,dateInfo:dateInfo,parse:parse,emptyRow:emptyRow,total:total,fieldQuantity:fieldQuantity,lunarToSolar:lunarToSolar};
})();

/* Embedded Song Cong table UI - keep this module self-contained. */
(function(api){
  'use strict';
  if(!api)return;

  var numericFields=['bun_tuoi','bun_soi_to','bun_la','e','e_banh_cuon','pho_tuoi','quay_doi'];
  var customerCatalog=[],areaCatalog=[];
  var productLabels={bun_tuoi:'Bún tươi',bun_soi_to:'Bún tươi sợi to',bun_la:'Bún lá',pho_tuoi:'Bánh phở tươi',banh_cuon_nhan:'Bánh cuốn nhân',quay_doi:'Quẩy đôi'};
  var productAliases={bun_tuoi:['bun tuoi','bun roi'],bun_soi_to:['bun tuoi soi to','bun soi to'],bun_la:['bun la'],pho_tuoi:['banh pho tuoi','pho tuoi'],banh_cuon_nhan:['banh cuon nhan'],quay_doi:['quay doi','quay']};
  function plain(value){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();}
  function fieldLabel(key){return {bun_tuoi:productLabels.bun_tuoi,bun_soi_to:productLabels.bun_soi_to,bun_la:productLabels.bun_la,e:'Ế '+productLabels.bun_tuoi,e_banh_cuon:'Ế '+productLabels.banh_cuon_nhan,pho_tuoi:productLabels.pho_tuoi,quay_doi:productLabels.quay_doi+' (cái, HH)'}[key]||key;}
  function setProducts(items){Object.keys(productAliases).forEach(function(key){var aliases=productAliases[key],exact=(items||[]).find(function(item){return aliases.indexOf(plain(item.name))>=0;});var found=exact||(items||[]).find(function(item){var value=plain((item.name||'')+' '+(item.code||''));return aliases.some(function(alias){return value.indexOf(alias)>=0;});});if(found&&found.name)productLabels[key]=String(found.name);});}
  function setCustomers(items,areaItems){customerCatalog=(items||[]).filter(function(x){return x&&x.id&&x.name&&x.active!==false;}).map(function(x){return {id:String(x.id),name:String(x.name),code:String(x.code||''),area_id:String(x.area_id||'')};}).sort(function(a,b){return a.name.localeCompare(b.name,'vi');});if(Array.isArray(areaItems))areaCatalog=areaItems.filter(function(x){return x&&x.id&&x.name;}).map(function(x){return {id:String(x.id),name:String(x.name),active:x.active!==false};}).sort(function(a,b){return a.name.localeCompare(b.name,'vi');});}
  function distance(a,b){var prev=Array.from({length:b.length+1},function(_,i){return i;});for(var i=1;i<=a.length;i++){var next=[i];for(var j=1;j<=b.length;j++)next[j]=Math.min(next[j-1]+1,prev[j]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));prev=next;}return prev[b.length];}
  function matchCustomer(value){var q=plain(value);if(!q)return null;var al=window.QLKHHints&&window.QLKHHints.aliasFor(value);if(al){var aliasHit=customerCatalog.find(function(x){return x.id===al;});if(aliasHit)return aliasHit;}var exact=customerCatalog.filter(function(x){return plain(x.name)===q||plain(x.code)===q;});if(exact.length===1)return exact[0];var token=customerCatalog.filter(function(x){var n=plain(x.name);return n.split(/\s+/).indexOf(q)>=0||q.split(/\s+/).indexOf(n)>=0;});if(token.length===1)return token[0];var ranked=customerCatalog.map(function(x){var n=plain(x.name),d=distance(q,n);return {item:x,d:d,score:1-d/Math.max(q.length,n.length,1)};}).filter(function(x){return x.score>=0.72&&x.d<=(q.length<=5?1:2);}).sort(function(a,b){return b.score-a.score||a.d-b.d;});return ranked.length&&(!ranked[1]||ranked[0].score>ranked[1].score)?ranked[0].item:null;}
  function matchCustomers(rows,items){setCustomers(items);var missing=[];var output=(rows||[]).map(function(source){var row=Object.assign(api.emptyRow(),source),found=customerCatalog.find(function(x){return x.id===String(row.customer_id||'');})||matchCustomer(row.customer);if(found){row.area_id=found.area_id||'__unassigned__';row.customer_id=found.id;row.customer=found.name;}else{row.customer_id='';if(row.customer)missing.push(row.customer);}return row;});return {rows:output,missing:missing};}
  function areaOptions(row){var selected=String(row.area_id||''),html='<option value="">— Chọn khu vực trước —</option>';html+=areaCatalog.filter(function(x){return x.active||x.id===selected;}).map(function(x){return '<option value="'+esc(x.id)+'" '+(x.id===selected?'selected':'')+'>'+esc(x.name)+'</option>';}).join('');if(customerCatalog.some(function(x){return !x.area_id;}))html+='<option value="__unassigned__" '+(selected==='__unassigned__'?'selected':'')+'>Chưa phân khu vực</option>';return html;}
  function customerOptions(row){var selected=String(row.customer_id||''),areaId=String(row.area_id||''),list=customerCatalog.filter(function(x){return areaId==='__unassigned__'?!x.area_id:x.area_id===areaId;}),html='<option value="">'+(areaId?'— Chọn khách hàng —':'— Hãy chọn khu vực —')+'</option>';return html+list.map(function(x){return '<option value="'+esc(x.id)+'" data-name="'+esc(x.name)+'" '+(x.id===selected?'selected':'')+'>'+esc(x.name)+'</option>';}).join('');}
  function esc(value){return String(value==null?'':value).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function dateText(value){if(!value)return '—';var parts=String(value).slice(0,10).split('-');return parts.length===3?parts[2]+'/'+parts[1]+'/'+parts[0]:value;}
  function rowMarkup(row,index,solar,lunar,editable){
    solar=row.order_date||solar;lunar=row.lunar_date||lunar;
    var cells,orig=(!row.customer_id&&row.customer)?row.customer:'';
    if(editable){
      cells='<td class="sc-wide" data-label="Khách hàng"><div class="market-customer-picker">'+(orig?'<div class="entry-orig-hint">AI đọc: <b>'+esc(orig)+'</b> · chưa khớp khách, hãy chọn</div>':'')+'<select data-sc-area>'+areaOptions(row)+'</select><select data-sc-customer '+(row.area_id?'':'disabled')+'>'+customerOptions(row)+'</select></div></td>'+numericFields.map(function(key){return '<td data-label="'+esc(fieldLabel(key))+'"><input data-sc-field="'+key+'" type="number" step="any" inputmode="decimal" value="'+api.fieldQuantity(key,row[key])+'"></td>';}).join('');
    }else{
      cells='<td class="sc-wide" data-label="Khách hàng"><b>'+esc(row.customer||'—')+'</b></td>'+numericFields.map(function(key){return '<td data-label="'+esc(fieldLabel(key))+'">'+api.fieldQuantity(key,row[key])+'</td>';}).join('');
    }
    return '<tr data-sc-row="'+index+'" data-sc-date="'+esc(solar)+'" data-sc-lunar="'+esc(lunar)+'" data-sc-orig="'+esc(orig)+'"><td class="song-cong-stt sc-wide" data-date="'+esc(dateText(solar))+'" data-lunar="'+esc(lunar||'—')+'">'+(index+1)+'</td><td class="sc-date">'+dateText(solar)+'</td><td class="sc-date">'+esc(lunar||'—')+'</td>'+cells+'<td class="song-cong-total" data-sc-total data-label="Tổng bún/phở">'+api.total(row)+'</td>'+(editable?'<td class="sc-act"><button type="button" class="icon-btn danger" data-sc-remove="'+index+'"><i class="ti ti-trash"></i></button></td>':'')+'</tr>';
  }
  function summaryMarkup(rows,editable){
    if(!rows.length)return '';
    var sums={};numericFields.forEach(function(key){sums[key]=rows.reduce(function(sum,row){return sum+api.fieldQuantity(key,row[key]);},0);});
    var grand=rows.reduce(function(sum,row){return sum+api.total(row);},0);
    return '<tfoot><tr class="song-cong-summary"><td class="sc-hide"></td><td colspan="3" class="sc-wide">TỔNG CỘNG</td>'+numericFields.map(function(key){return '<td data-label="'+esc(fieldLabel(key))+'" data-sc-summary="'+key+'">'+sums[key]+'</td>';}).join('')+'<td class="song-cong-total" data-label="Tổng bún/phở" data-sc-summary="total">'+grand+'</td>'+(editable?'<td class="sc-hide"></td>':'')+'</tr></tfoot>';
  }
  function tableMarkup(rows,solar,lunar,editable){
    var body=rows.length?rows.map(function(row,index){
      var html=rowMarkup(row,index,solar,lunar,editable),day=row.order_date||solar;
      if(index===rows.length-1||(rows[index+1].order_date||solar)!==day){
        var start=index;while(start>0&&(rows[start-1].order_date||solar)===day)start--;
        var group=rows.slice(start,index+1);
        html+='<tr class="song-cong-summary song-cong-day-total" data-sc-day-start="'+start+'" data-sc-day-end="'+index+'"><td colspan="4" class="sc-wide">TỔNG NGÀY '+esc(dateText(day))+' · Âm '+esc(row.lunar_date||lunar||'—')+'</td>'+numericFields.map(function(key){return '<td data-label="'+esc(fieldLabel(key))+'" data-sc-day-field="'+key+'">'+group.reduce(function(sum,item){return sum+api.fieldQuantity(key,item[key]);},0)+'</td>';}).join('')+'<td class="song-cong-total" data-label="Tổng bún/phở" data-sc-day-field="total">'+group.reduce(function(sum,item){return sum+api.total(item);},0)+'</td>'+(editable?'<td class="sc-hide"></td>':'')+'</tr>';
      }return html;
    }).join(''):'<tr><td colspan="'+(editable?13:12)+'" class="song-cong-empty">Chưa có dòng. Hãy bấm “Chuyển sang bảng”.</td></tr>';
    return '<div class="song-cong-table-wrap"><table class="song-cong-table"><thead><tr><th>STT</th><th>Ngày dương</th><th>Ngày âm</th><th>Tên khách</th><th>'+esc(productLabels.bun_tuoi)+'</th><th>'+esc(productLabels.bun_soi_to)+'</th><th>'+esc(productLabels.bun_la)+'</th><th>Ế '+esc(productLabels.bun_tuoi)+'</th><th>Ế '+esc(productLabels.banh_cuon_nhan)+'</th><th>'+esc(productLabels.pho_tuoi)+'</th><th>'+esc(productLabels.quay_doi)+' (cái, HH)</th><th>Tổng bún/phở</th>'+(editable?'<th></th>':'')+'</tr></thead><tbody>'+body+'</tbody>'+summaryMarkup(rows,editable)+'</table></div>';
  }
  function collect(target){
    return Array.from(target.querySelectorAll('[data-sc-row]')).map(function(tr){
      var row=api.emptyRow(),area=tr.querySelector('[data-sc-area]'),customer=tr.querySelector('[data-sc-customer]');row.area_id=area&&area.value||'';row.order_date=tr.dataset.scDate;row.lunar_date=tr.dataset.scLunar;
      if(customer){row.customer_id=customer.value;row.customer=customer.selectedOptions[0]&&customer.selectedOptions[0].dataset.name||customer.selectedOptions[0]&&customer.selectedOptions[0].textContent.replace(/^Không tìm được:\s*/,'').trim()||'';}
      tr.querySelectorAll('[data-sc-field]').forEach(function(input){row[input.dataset.scField]=api.fieldQuantity(input.dataset.scField,input.value);});
      return row;
    }).filter(function(row){return row.customer||numericFields.some(function(key){return api.fieldQuantity(key,row[key])!==0;});});
  }
  function refreshSummary(target){var rows=collect(target),sums={};target.querySelectorAll('[data-sc-day-start]').forEach(function(summary){var group=Array.from(target.querySelectorAll('[data-sc-row]')).slice(Number(summary.dataset.scDayStart),Number(summary.dataset.scDayEnd)+1).map(function(tr){var item=api.emptyRow();tr.querySelectorAll('[data-sc-field]').forEach(function(input){item[input.dataset.scField]=api.fieldQuantity(input.dataset.scField,input.value);});return item;});summary.querySelectorAll('[data-sc-day-field]').forEach(function(cell){var key=cell.dataset.scDayField;cell.textContent=group.reduce(function(sum,item){return sum+(key==='total'?api.total(item):api.fieldQuantity(key,item[key]));},0);});});numericFields.forEach(function(key){sums[key]=rows.reduce(function(sum,row){return sum+api.fieldQuantity(key,row[key]);},0);});target.querySelectorAll('[data-sc-summary]').forEach(function(cell){cell.textContent=cell.dataset.scSummary==='total'?rows.reduce(function(sum,row){return sum+api.total(row);},0):sums[cell.dataset.scSummary];});}
  function bind(target,solar,lunar){
    target.querySelectorAll('[data-sc-row]').forEach(function(tr){var area=tr.querySelector('[data-sc-area]'),select=tr.querySelector('[data-sc-customer]');area.onchange=function(){select.disabled=!area.value;select.innerHTML=customerOptions({area_id:area.value});select.classList.toggle('song-cong-customer-missing',!!area.value);};select.onchange=function(){select.classList.toggle('song-cong-customer-missing',!select.value);var orig=tr.dataset.scOrig;if(orig&&select.value&&window.QLKHHints)window.QLKHHints.learn(orig,select.value);};select.classList.toggle('song-cong-customer-missing',!!area.value&&!select.value);});
    target.querySelectorAll('[data-sc-field]').forEach(function(input){input.oninput=function(){if((input.dataset.scField==='e'||input.dataset.scField==='e_banh_cuon')&&Number(input.value)>0)input.value=-Math.abs(Number(input.value));var tr=input.closest('[data-sc-row]'),row=api.emptyRow();tr.querySelectorAll('[data-sc-field]').forEach(function(el){row[el.dataset.scField]=api.fieldQuantity(el.dataset.scField,el.value);});tr.querySelector('[data-sc-total]').textContent=api.total(row);refreshSummary(target);};});
    target.querySelectorAll('[data-sc-remove]').forEach(function(button){button.onclick=function(){var rows=collect(target);rows.splice(Number(button.dataset.scRemove),1);renderEditor(target,rows,solar,lunar);};});
  }
  function renderEditor(target,rows,solar,lunar){target.innerHTML=tableMarkup(rows||[],solar,lunar,true);bind(target,solar,lunar);if(window.QLKHHints)window.QLKHHints.attach(target,'bun_song_cong',{row:'[data-sc-row]',customer:'[data-sc-customer]',field:'[data-sc-field]',keyAttr:'scField',dateKey:'scDate'});}

  api.tableMarkup=tableMarkup;
  api.renderEditor=renderEditor;
  api.collect=collect;
  api.setCustomers=setCustomers;
  api.setProducts=setProducts;
  api.matchCustomers=matchCustomers;
})(window.QLKHSongCong);
