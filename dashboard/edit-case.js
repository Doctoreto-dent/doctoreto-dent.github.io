(function(){
  'use strict';
  var URL_BASE='https://vzhlnugxuojpyjosrmep.supabase.co';
  var KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ6aGxudWd4dW9qcHlqb3NybWVwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU2MDk2NTEsImV4cCI6MjExMTE4NTY1MX0.8Z-KLPcMKsenuQCEh5ooEzuzJEJ7esm8p72ugKIbKho';
  var editingId=null;      // id of the case in edit mode
  var lastCases=[];        // real rows from the last cases list request (same order as the cards)
  var specs=[];
  function $(id){return document.getElementById(id);}
  function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
  function api(method,path,body){
    var t=sessionStorage.getItem('t');
    var h={apikey:KEY,'Content-Type':'application/json'};
    if(t)h.Authorization='Bearer '+t;
    if(method==='PATCH')h.Prefer='return=minimal';
    return window.__ecFetch(URL_BASE+path,{method:method,headers:h,body:body?JSON.stringify(body):undefined}).then(function(r){
      return r.text().then(function(x){
        var j=null;try{j=JSON.parse(x);}catch(e){}
        if(!r.ok){
          var m=j&&(j.message||j.error_description||j.msg);
          if(r.status===401||/JWT/i.test(m||''))throw new Error('انتهت الجلسة، اعمل تحديث للصفحة وسجل الدخول من جديد');
          throw new Error(m||('خطأ '+r.status));
        }
        return j;
      });
    });
  }

  // Wrap fetch: remember the real cases list, and show the case being edited with the
  // full "draft" controls (add photos, details). Nothing is written to the database by this.
  window.__ecFetch=window.fetch.bind(window);
  window.fetch=function(input,init){
    var url=typeof input==='string'?input:(input&&input.url)||'';
    var method=((init&&init.method)||'GET').toUpperCase();
    var isCases=method==='GET'&&url.indexOf('/rest/v1/cases?select=*')>=0;
    var isSpecs=method==='GET'&&url.indexOf('/rest/v1/specialties?select=*')>=0;
    var p=window.__ecFetch(input,init);
    if(!isCases&&!isSpecs)return p;
    return p.then(function(r){
      return r.clone().json().then(function(rows){
        if(!Array.isArray(rows))return r;
        if(isSpecs){specs=rows;return r;}
        lastCases=rows.map(function(c){return Object.assign({},c);});
        if(!editingId)return r;
        var fake=rows.map(function(c){if(c.id===editingId&&c.status==='published'){c=Object.assign({},c);c.status='draft';}return c;});
        return new Response(JSON.stringify(fake),{status:r.status,headers:{'Content-Type':'application/json'}});
      }).catch(function(){return r;});
    });
  };

  function reload(){var tab=document.querySelector('#tabs [data-t="cases"]');if(tab)tab.click();}
  function field(label,node){var l=el('label',null,label);l.appendChild(node);return l;}

  function buildPanel(c,card){
    var panel=el('div','ec-panel');
    var pub=c.status==='published';
    panel.appendChild(el('h3',null,'تعديل الحالة'));
    if(pub)panel.appendChild(el('p','ec-warn','الحالة لسه منشورة على الموقع. أي حفظ أو رفع أو حذف صورة بيظهر على الموقع فورا.'));
    var ta=el('input');ta.maxLength=120;ta.value=c.title_ar||'';
    var te=el('input');te.maxLength=120;te.dir='ltr';te.value=c.title_en||'';
    var sp=el('select');
    var none=el('option',null,'بدون تخصص');none.value='';sp.appendChild(none);
    specs.forEach(function(s){var o=el('option',null,s.name_ar+(s.enabled?'':' (مقفول)'));o.value=s.key;sp.appendChild(o);});
    sp.value=c.specialty_key||'';
    var da=el('textarea');da.maxLength=1000;da.value=c.description_ar||'';
    var de=el('textarea');de.maxLength=1000;de.dir='ltr';de.value=c.description_en||'';
    panel.appendChild(field('العنوان بالعربي',ta));
    panel.appendChild(field('Title in English',te));
    panel.appendChild(field('التخصص',sp));
    panel.appendChild(field('الوصف بالعربي',da));
    panel.appendChild(field('Description in English',de));
    var msg=el('p','err');
    var save=el('button',null,'حفظ البيانات');
    save.onclick=function(){
      msg.className='err';msg.textContent='';
      if(!ta.value.trim()||!te.value.trim()){msg.textContent='العنوان مطلوب بالعربي والإنجليزي';return;}
      if(pub&&!window.confirm('هذه الحالة منشورة، التعديل هيظهر على الموقع فورا. حفظ؟'))return;
      save.disabled=true;
      api('PATCH','/rest/v1/cases?id=eq.'+encodeURIComponent(c.id),{
        title_ar:ta.value.trim(),title_en:te.value.trim(),
        specialty_key:sp.value||null,description_ar:da.value,description_en:de.value
      }).then(function(){reload();}).catch(function(e){msg.textContent=e.message;save.disabled=false;});
    };
    var done=el('button','sec','إنهاء التعديل');
    done.onclick=function(){editingId=null;reload();};
    panel.appendChild(el('p','hint','تحت: الصور (إضافة، حذف، ترتيب، قبل/بعد) وتفاصيل الحالة (القصة والخطوات). كل واحدة ليها زرار الحفظ بتاعها.'));
    panel.appendChild(msg);panel.appendChild(save);panel.appendChild(done);
    return panel;
  }

  function prepareEditing(card,c){
    var badge=card.querySelector(':scope > .badge');
    if(badge&&c.status==='published'){badge.textContent='منشورة (قيد التعديل)';badge.className='badge pub';}
    // hide the publish button: the case is already published
    Array.prototype.forEach.call(card.querySelectorAll(':scope > button'),function(b){
      if(c.status==='published'&&b.textContent.trim()==='نشر')b.classList.add('ec-hide');
    });
    if(c.status!=='published')return;
    // keep the patient-consent gate for adding photos to a published case
    Array.prototype.forEach.call(card.querySelectorAll(':scope > button.sec'),function(b){
      if(b.textContent.trim()!=='رفع الملفات المحددة')return;
      b.addEventListener('click',function(ev){
        var boxes=card.querySelectorAll(':scope > label.chk input[type=checkbox]');
        var ok=boxes.length&&Array.prototype.every.call(boxes,function(x){return x.checked;});
        if(!ok){
          ev.stopImmediatePropagation();ev.preventDefault();
          var m=card.querySelector(':scope > p.err:last-of-type');
          if(m){m.className='err';m.textContent='الحالة منشورة. علّم التأكيدات الثلاثة (موافقة المريض، عدم ظهور الملامح، خلو الملفات من البيانات) قبل رفع صور.';}
        }
      },true);
    });
  }

  function decorate(){
    var list=$('list');if(!list)return;
    var cards=Array.prototype.slice.call(list.querySelectorAll(':scope > .card'));
    cards.forEach(function(card,idx){
      var c=lastCases[idx];
      var title=card.querySelector(':scope > b');
      if(!c||!title||title.textContent!==(c.title_ar+' / '+c.title_en))return;
      var editing=c.id===editingId;
      var state=editing?'edit':'view';
      if(card.getAttribute('data-ec')===state)return;
      Array.prototype.forEach.call(card.querySelectorAll(':scope > .ec-btn, :scope > .ec-panel'),function(n){n.remove();});
      card.setAttribute('data-ec',state);
      if(editing){
        var panel=buildPanel(c,card);
        title.parentNode.insertBefore(panel,title.nextSibling);
        prepareEditing(card,c);
        card.classList.add('ec-editing');
      }else{
        card.classList.remove('ec-editing');
        var btn=el('button','sec ec-btn','✎ تعديل');
        btn.type='button';
        btn.onclick=function(){
          editingId=c.id;
          var sc=window.scrollY;
          reload();
          var t=setInterval(function(){
            var ec=document.querySelector('#list > .card.ec-editing');
            if(ec){clearInterval(t);ec.scrollIntoView({block:'start'});}
          },200);setTimeout(function(){clearInterval(t);},5000);
        };
        var badges=card.querySelectorAll(':scope > .badge');
        var anchor=badges.length?badges[badges.length-1]:title;
        anchor.parentNode.insertBefore(btn,anchor.nextSibling);
      }
    });
  }
  function start(){
    var list=$('list');if(!list)return;
    new MutationObserver(decorate).observe(list,{childList:true});
    decorate();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
