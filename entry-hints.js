/* QLKH - gợi ý khi nhập đơn: nhớ tên sửa tay, nhớ thứ tự khách, tô màu ô nghi sai. */
(function(){
  'use strict';
  var ALIAS_KEY='qlkh_name_aliases_v1';
  var drafts=[],statCache={};
  var META={customer_id:1,customer:1,area_id:1,stt:1,order_date:1,lunar_date:1,id:1};

  function plain(v){return String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase().replace(/\s+/g,' ').trim();}
  function readAliases(){try{return JSON.parse(window.localStorage.getItem(ALIAS_KEY)||'{}')||{};}catch(e){return {};}}
  function aliasFor(name){var key=plain(name);return key?(readAliases()[key]||''):'';}
  function learn(name,customerId){
    var key=plain(name);if(!key||!customerId)return;
    try{var map=readAliases();if(map[key]===customerId)return;map[key]=customerId;window.localStorage.setItem(ALIAS_KEY,JSON.stringify(map));}catch(e){}
  }
  function setDrafts(list){drafts=Array.isArray(list)?list:[];statCache={};}
  function day(d){return String(d&&d.order_date||'').slice(0,10);}

  /* Tổng có dấu của một ô: "5+1" = 6, "10-2" = 8. */
  function amount(value){
    var text=String(value==null?'':value).replace(/,/g,'.'),re=/([+-]?)\s*(\d+(?:\.\d+)?)/g,m,sum=0,any=false;
    while((m=re.exec(text))){sum+=(m[1]==='-'?-1:1)*Number(m[2]);any=true;}
    return any?Math.abs(sum):0;
  }
  function unclear(value){var t=String(value==null?'':value).trim();return !!t&&(/không rõ|\?/i.test(t)||!/\d/.test(t));}

  function recentDrafts(group,exclude){
    return drafts.filter(function(d){return d.order_group===group&&Array.isArray(d.table_rows)&&d.table_rows.length&&day(d)!==exclude;})
      .sort(function(a,b){return day(b).localeCompare(day(a));});
  }

  /* Thứ tự khách: lấy theo lần lưu gần nhất, khách chỉ có ở các lần cũ hơn được chèn vào sau khách đứng trước nó. */
  function customerOrder(group,exclude){
    var list=recentDrafts(group,exclude||'').slice(0,14);
    if(!list.length)return [];
    var out=[],seen={};
    function item(r){return {customer_id:r.customer_id,customer:r.customer||'',area_id:r.area_id||'',stt:r.stt||''};}
    list[0].table_rows.forEach(function(r){if(r&&r.customer_id&&!seen[r.customer_id]){seen[r.customer_id]=1;out.push(item(r));}});
    list.slice(1).forEach(function(d){
      var prev=-1;
      d.table_rows.forEach(function(r){
        if(!r||!r.customer_id)return;
        var at=out.findIndex(function(x){return x.customer_id===r.customer_id;});
        if(at>=0){prev=at;return;}
        out.splice(prev+1,0,item(r));seen[r.customer_id]=1;prev++;
      });
    });
    return out;
  }

  function stats(group,exclude){
    var key=group+'|'+exclude;
    if(statCache[key])return statCache[key];
    var map={};
    recentDrafts(group,exclude).slice(0,40).forEach(function(d){
      d.table_rows.forEach(function(r){
        if(!r||!r.customer_id)return;
        var s=map[r.customer_id]||(map[r.customer_id]={days:0,keys:{}});s.days++;
        Object.keys(r).forEach(function(k){
          if(META[k])return;var v=amount(r[k]),e=s.keys[k]||(s.keys[k]={max:0,nonzero:0});
          if(v>0){e.nonzero++;if(v>e.max)e.max=v;}
        });
      });
    });
    statCache[key]=map;return map;
  }

  function flag(group,exclude,customerId,key,raw){
    if(unclear(raw))return {type:'unclear',msg:'AI chưa đọc rõ ô này. Hãy đối chiếu với ảnh.'};
    var v=amount(raw);if(!v||!customerId)return null;
    var s=stats(group,exclude)[customerId];if(!s||s.days<3)return null;
    var e=s.keys[key];
    if(!e||!e.nonzero)return {type:'new',msg:'Khách này chưa từng lấy mặt hàng này trong '+s.days+' lần nhập gần nhất. Hãy kiểm tra lại.'};
    if(v>e.max*1.5&&v-e.max>=3)return {type:'high',msg:'Cao hơn mọi lần trước (cao nhất trước đây: '+e.max+'). Hãy kiểm tra lại.'};
    return null;
  }

  function mark(target){
    var cfg=target.__hintCfg;if(!cfg)return;
    var dateEl=document.getElementById('orderVisionDate'),baseDate=dateEl?String(dateEl.value||'').slice(0,10):'',count=0;
    target.querySelectorAll(cfg.row).forEach(function(tr){
      var select=tr.querySelector(cfg.customer),cid=select?select.value:'',date=(cfg.dateKey&&tr.dataset[cfg.dateKey]||baseDate).slice(0,10);
      tr.querySelectorAll(cfg.field).forEach(function(input){
        var key=cfg.key||input.dataset[cfg.keyAttr],res=flag(cfg.group,date,cid,key,input.value);
        input.classList.toggle('entry-cell-warn',!!res);
        if(res){input.title=res.msg;count++;}else if(input.title&&/^(AI chưa|Khách này chưa|Cao hơn)/.test(input.title))input.removeAttribute('title');
      });
    });
    var bar=target.querySelector('.entry-hint-bar');
    if(!bar){bar=document.createElement('div');bar.className='entry-hint-bar';target.insertBefore(bar,target.firstChild);}
    bar.hidden=!count;
    bar.textContent=count?'Có '+count+' ô tô vàng: số lượng khác thường so với các lần trước hoặc AI chưa đọc rõ. Hãy đối chiếu với ảnh rồi mới lưu.':'';
  }

  /* Gọi sau mỗi lần vẽ bảng. Chỉ gắn sự kiện một lần cho mỗi vùng bảng. */
  function attach(target,group,cfg){
    if(!target)return;
    cfg.group=group;target.__hintCfg=cfg;
    if(!target.__hintBound){
      target.__hintBound=true;
      var later=function(){clearTimeout(target.__hintTimer);target.__hintTimer=setTimeout(function(){mark(target);},120);};
      target.addEventListener('input',later);target.addEventListener('change',later);
    }
    mark(target);
  }

  window.QLKHHints={aliasFor:aliasFor,learn:learn,setDrafts:setDrafts,customerOrder:customerOrder,attach:attach,plain:plain};
})();
