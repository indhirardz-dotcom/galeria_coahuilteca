(function(){
 const controls=[...document.querySelectorAll('[data-af]')],cards=[...document.querySelectorAll('#agenda-events .event[data-end]')];if(!controls.length)return;
 const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const iso=d=>d.toISOString().slice(0,10),add=(d,n)=>{const copy=new Date(d);copy.setUTCDate(copy.getUTCDate()+n);return copy;};
 function today(){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Mexico_City',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const get=t=>parts.find(p=>p.type===t).value;return new Date(get('year')+'-'+get('month')+'-'+get('day')+'T00:00:00Z');}
 function update(track){
  const q=Object.fromEntries(controls.map(e=>[e.dataset.af,e.value]));const d=today(),startToday=iso(d);let start=startToday,end='9999-12-31';
  if(q.date==='today')end=start;
  if(q.date==='tomorrow')start=end=iso(add(d,1));
  if(q.date==='week')end=iso(add(d,6));
  if(q.date==='weekend'){const days=(6-d.getUTCDay()+7)%7;start=d.getUTCDay()===0?startToday:iso(add(d,days));end=d.getUTCDay()===0?startToday:iso(add(d,days+1));}
  if(/^\d{4}-\d{2}$/.test(q.date)){const month=new Date(q.date+'-01T00:00:00Z');const next=new Date(month);next.setUTCMonth(next.getUTCMonth()+1);start=[startToday,iso(month)].sort().pop();end=iso(add(next,-1));}
  let count=0;cards.forEach(card=>{
   const category=card.querySelector('i [data-agenda-language="es"]')?.textContent.trim()||'';
   const fee=norm(card.querySelector('.free [data-agenda-language="es"],.tag [data-agenda-language="es"],.paid [data-agenda-language="es"],.event-fee [data-agenda-language="es"]')?.textContent);
   const cost=fee.includes('entrada libre')?'free':fee.includes('sin cover')?'nocover':fee.includes('donativo voluntario')?'donation':'other';
   let timeMatch=card.dataset.end>=startToday&&start<=end&&card.dataset.start<=end&&card.dataset.end>=start;
   if(start===end&&new Date(start+'T00:00:00Z').getUTCDay()===1&&/mar[–-]dom/i.test(card.querySelector('.date')?.textContent||''))timeMatch=false;
   const visible=timeMatch&&(!q.cost||q.cost===cost)&&(!q.category||q.category===category)&&(!q.search||norm(card.textContent).includes(norm(q.search)));
   card.hidden=!visible;if(visible)count++;
  });
  document.querySelectorAll('#agenda-events .agenda-month').forEach(section=>section.hidden=!section.querySelector('.event:not([hidden])'));
  document.getElementById('agenda-empty').hidden=count!==0;
  const es=document.documentElement.lang==='es';document.getElementById('af-count').textContent=count+(es?' eventos':' events');
  if(track&&window.gcTrackAnalyticsEvent)window.gcTrackAnalyticsEvent('filter_agenda',{date_filter:q.date,cost_filter:q.cost,category:q.category,has_search:!!q.search,result_count:count});
 }
 function localize(){const es=document.documentElement.lang==='es';document.querySelectorAll('.af [data-es][data-en]').forEach(el=>{const value=el.dataset[es?'es':'en'];if(el.tagName==='INPUT')el.placeholder=value;else if(el.tagName==='OPTION')el.textContent=value;else el.setAttribute('aria-label',value);});update(false);}
 let timer;controls.forEach(el=>el.addEventListener(el.tagName==='INPUT'?'input':'change',()=>{update(el.tagName!=='INPUT');if(el.tagName==='INPUT'){clearTimeout(timer);timer=setTimeout(()=>update(true),650);}}));
 document.getElementById('af-reset').addEventListener('click',()=>{controls.forEach(e=>e.value='');update(true);});
 new MutationObserver(localize).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});window.addEventListener('pageshow',()=>update(false));document.addEventListener('visibilitychange',()=>{if(!document.hidden)update(false);});setInterval(()=>update(false),60000);localize();
})();