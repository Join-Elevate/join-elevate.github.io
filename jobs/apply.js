/* Elevate apply helper: source detection, strict form submit, sticky apply bar. No cookies, no third-party scripts. */
(function(){
  var CAL='https://calendly.com/peterdouglas';
  var KEY='je_src';

  function clean(s){return String(s||'').replace(/[^\w .\-\/+]/g,'').slice(0,60);}
  function label(raw){
    var s=String(raw||'').toLowerCase();
    var map=[['instagram','Instagram'],['ig','Instagram'],['facebook','Facebook'],['fb','Facebook'],['meta','Facebook'],['handshake','Handshake'],['tiktok','TikTok'],['google','Google job listing'],['bing','Bing'],['adzuna','Adzuna'],['careerjet','Careerjet'],['jooble','Jooble'],['talent','Talent.com'],['jobrapido','Jobrapido'],['postjobfree','PostJobFree'],['twitter','X'],['x','X']];
    for(var i=0;i<map.length;i++){ if(s===map[i][0]||(map[i][0].length>2&&s.indexOf(map[i][0])>-1)) return map[i][1]; }
    return clean(raw)||'';
  }
  function fromReferrer(){
    var r=document.referrer; if(!r) return null;
    var h; try{h=new URL(r).hostname.toLowerCase();}catch(e){return null;}
    if(h===location.hostname) return null;
    if(/(^|\.)google\./.test(h)) return 'Google job listing';
    if(/instagram\.com$/.test(h)) return 'Instagram';
    if(/(facebook\.com|fb\.com|fb\.me)$/.test(h)) return 'Facebook';
    if(/joinhandshake\.com$/.test(h)) return 'Handshake';
    if(/tiktok\.com$/.test(h)) return 'TikTok';
    if(/bing\.com$/.test(h)) return 'Bing';
    if(/(^|\.)t\.co$|twitter\.com$|x\.com$/.test(h)) return 'X';
    var l=label(h); return l||h.replace(/^www\./,'');
  }
  function detect(){
    var out={source:'',utm_source:'',utm_medium:'',utm_campaign:'',referrer:document.referrer||'',landing:location.pathname};
    var p; try{p=new URLSearchParams(location.search);}catch(e){p=null;}
    var utm=p&&(p.get('utm_source')||p.get('source')||p.get('ref'));
    if(utm){
      out.utm_source=clean(utm); out.utm_medium=clean(p.get('utm_medium')); out.utm_campaign=clean(p.get('utm_campaign'));
      out.source=label(utm);
    } else {
      var ref=fromReferrer(); if(ref) out.source=ref;
    }
    if(out.source){ try{sessionStorage.setItem(KEY,JSON.stringify(out));}catch(e){} return out; }
    var saved=null; try{saved=JSON.parse(sessionStorage.getItem(KEY)||'null');}catch(e){}
    if(saved && saved.source) return saved;
    out.source='Direct / unknown'; return out;
  }
  var info=detect();

  function ready(fn){ if(document.readyState!=='loading') fn(); else document.addEventListener('DOMContentLoaded',fn); }
  ready(function(){
    var form=document.getElementById('apply-form');
    if(form){
      function hidden(name,val){ var i=form.querySelector('input[name="'+name+'"]'); if(!i){i=document.createElement('input');i.type='hidden';i.name=name;form.appendChild(i);} i.value=val; }
      var sel=form.querySelector('select[name="heard_about"]');
      var hv=form.querySelector('input[name="heard_about"]');
      if(hv) hv.value=info.source||'Direct / unknown';
      hidden('detected_source',info.source||'');
      hidden('utm_source',info.utm_source||''); hidden('utm_medium',info.utm_medium||''); hidden('utm_campaign',info.utm_campaign||'');
      hidden('referrer',info.referrer||''); hidden('landing_page',info.landing||location.pathname);
      if(sel && info.source){ // preselect on the home form only when the option exists
        for(var i=0;i<sel.options.length;i++){ if(sel.options[i].text===info.source || (info.source==='Google job listing'&&sel.options[i].text==='Google')){ sel.selectedIndex=i; break; } }
      }

      var card=document.getElementById('form-card'),err=document.getElementById('form-error'),btn=document.getElementById('submit-btn'),thanks=document.getElementById('thanks');
      var btnHTML=btn.innerHTML;
      form.addEventListener('submit',function(e){
        e.preventDefault(); err.classList.remove('show');
        if(!form.checkValidity()){ form.reportValidity(); var bad=form.querySelector(':invalid'); if(bad) bad.focus(); return; }
        btn.disabled=true; btn.textContent='Sending…';
        var d={}; new FormData(form).forEach(function(v,k){d[k]=v;}); d._replyto=d.email; d.source_page=location.href;
        var ctl=('AbortController' in window)?new AbortController():null; var to=setTimeout(function(){ if(ctl) ctl.abort(); },20000);
        function fail(){
          clearTimeout(to);
          err.innerHTML='<b>Your application was not sent.</b> Please try again in a moment, or <a href="'+CAL+'" target="_blank" rel="noopener">book a call at calendly.com/peterdouglas</a> and we will take it from there.';
          err.classList.add('show'); btn.disabled=false; btn.innerHTML=btnHTML; err.scrollIntoView({block:'center',behavior:'smooth'});
        }
        fetch('https://formsubmit.co/ajax/peterdouglas32@gmail.com',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(d),signal:ctl?ctl.signal:undefined})
          .then(function(r){ if(!r.ok) throw new Error('http '+r.status); return r.json(); })
          .then(function(res){
            if(!res || !(res.success===true || res.success==='true')) throw new Error('not accepted');
            clearTimeout(to); card.classList.add('done');
            card.scrollIntoView({behavior:'smooth',block:'center'}); thanks.focus({preventScroll:true});
          })
          .catch(fail);
      });
    }

    var bar=document.getElementById('apply-bar'), target=document.getElementById('apply');
    if(bar && target && 'IntersectionObserver' in window){
      new IntersectionObserver(function(en){ bar.classList.toggle('hide',en[0].isIntersecting); },{threshold:0.05}).observe(document.getElementById('form-card')||target);
    }
  });
})();
