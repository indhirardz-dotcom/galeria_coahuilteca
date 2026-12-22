/* Anonymous visit attribution and commercial intent events. A click is not a sale. */
(function () {
  window.dataLayer=window.dataLayer||[];
  window.gtag=window.gtag||function(){window.dataLayer.push(arguments);};
  function makeCode(){const bytes=new Uint8Array(6);try{crypto.getRandomValues(bytes);}catch(_){for(let i=0;i<6;i++)bytes[i]=Math.floor(Math.random()*256);}return 'GC-'+Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('').toUpperCase();}
  function safe(value){return String(value||'').replace(/[^a-zA-Z0-9_.-]/g,'').slice(0,75);}
  function context(){
    try{const stored=JSON.parse(sessionStorage.getItem('gc_visit_context_v1')||'null');if(stored&&/^GC-[A-F0-9]{12}$/.test(stored.visit_ref))return stored;}catch(_){}
    const q=new URLSearchParams(location.search);let ref='';try{const u=new URL(document.referrer);if(u.origin!==location.origin)ref=u.hostname;}catch(_){}
    const value={visit_ref:makeCode(),landing_page:location.pathname,traffic_source:safe(q.get('utm_source'))||safe(ref)||'direct',traffic_medium:safe(q.get('utm_medium'))||(ref?'referral':'direct'),traffic_campaign:safe(q.get('utm_campaign'))||'none'};
    try{sessionStorage.setItem('gc_visit_context_v1',JSON.stringify(value));}catch(_){}
    return value;
  }
  const visit=context();
  function track(eventName,parameters){
    const payload=Object.assign({transport_type:'beacon',page_path:location.pathname},visit,parameters||{});
    window.gtag('event',eventName,payload);
  }
  window.gcTrackAnalyticsEvent=track;
  track('gc_visit_page',{});
  if(/^\/(?:shop|fermigrante|trazos-san-miguel)(?:\.html)?\/?$/.test(location.pathname))track('view_item_list',{item_list_id:location.pathname.replace(/[^a-z-]/g,'')});
  if(/^\/collectors(?:\.html)?\/?$/.test(location.pathname))track('collector_services_view',{});
  if(/^#(?:obra-\d+|trazos-\d+)$/.test(location.hash)){const card=document.getElementById(location.hash.slice(1));if(card?.dataset.artId)track('view_item',{item_id:card.dataset.artId});}
  function outbound(event){
    const link=event.target.closest&&event.target.closest('a');
    if(!link)return;
    let url;try{url=new URL(link.href);}catch(_){return;}
    const card=link.closest('[data-art-id]');
    const artId=link.dataset.artSelect||card?.dataset.artId||'';
    if(link.dataset.artSelect){track('select_item',{item_id:artId});}
    if(link.matches('[data-gumroad-overlay-checkout="true"]')||/(^|\.)gumroad\.com$/i.test(url.hostname)){
      const heading=link.closest('article, .product-card, .art-card, .product')?.querySelector('h2,h3,.product-title');
      track('begin_checkout',{item_id:url.pathname,item_name:heading?heading.textContent.trim():link.textContent.trim(),checkout_provider:'gumroad'});return;
    }
    if(/^(www\.)?wa\.me$/i.test(url.hostname)){
      const message=url.searchParams.get('text')||'';
      const lower=(message+' '+link.textContent).toLowerCase();
      const leadType=link.dataset.leadType||(artId?'artwork_inquiry':/portrait|retrato/.test(lower)?'portrait':/experience|class|workshop|experiencia|clase|taller/.test(lower)?'art_experience':/artwork|available|obra|disponible|collection|coleccion|purchase/.test(lower)?'artwork_inquiry':'general_inquiry');
      // The customer chooses whether to send the message. No personal data or message text is sent to analytics.
      const clean=message.replace(/\n\nRef: GC-[A-F0-9]{12}(?:\nWeb: [^\n]*)?$/i,'');
      url.searchParams.set('text',clean+'\n\nRef: '+visit.visit_ref+'\nWeb: '+visit.traffic_source+' / '+visit.traffic_medium);link.href=url.href;
      track('whatsapp_click',{method:'whatsapp',lead_type:leadType,service_id:link.dataset.service||'',item_id:artId});
      if(link.dataset.service)track('collector_service_click',{service_id:link.dataset.service,method:'whatsapp'});
      return;
    }
    if(url.origin===location.origin&&url.pathname==='/collectors')track('collector_navigation',{});
    else if(/airbnb\./i.test(url.hostname))track('airbnb_click',{});
    else if(/(^|\.)maps\.google\.|maps\.app\.goo\.gl|google\.(com|com\.mx)\/maps/i.test(url.hostname+url.pathname))track('map_click',{});
    else if(url.protocol==='mailto:'||link.getAttribute('href')?.startsWith('mailto:'))track('contact_email_click',{});
    else if(link.getAttribute('href')?.startsWith('tel:'))track('contact_phone_click',{});
    else if(link.closest('.gc-testimonials'))track('review_source_click',{});
    else if(link.closest('#agenda-events')&&url.origin!==location.origin)track('agenda_source_click',{event_category:'agenda'});
  }
  document.addEventListener('click',outbound,true);
  document.addEventListener('auxclick',e=>{if(e.button===1)outbound(e);},true);
  document.addEventListener('click',e=>{const button=e.target.closest?.('.work-image');const card=button?.closest('[data-art-id]');if(card?.dataset.artId)track('view_item',{item_id:card.dataset.artId});},true);
  document.querySelectorAll('audio').forEach(function (audio, index) {
    var started = false;
    var sentProgress = {};
    var source = audio.querySelector('source');
    var label = audio.previousElementSibling;
    var language = label ? label.textContent.replace(/^Audio\s*(in|en)\s*/i, '').trim() : 'unknown';
    var audioName = source ? source.getAttribute('src').split('/').pop() : 'audio-' + (index + 1);
    var parameters = { audio_title: document.title, audio_language: language, audio_file: audioName };

    audio.addEventListener('play', function () {
      if (started) return;
      started = true;
      track('audio_start', parameters);
    });

    audio.addEventListener('timeupdate', function () {
      if (!started || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
      var percent = Math.floor((audio.currentTime / audio.duration) * 100);
      [25, 50, 75].forEach(function (threshold) {
        if (percent >= threshold && !sentProgress[threshold]) {
          sentProgress[threshold] = true;
          track('audio_progress', Object.assign({ audio_percent: threshold }, parameters));
        }
      });
    });

    audio.addEventListener('ended', function () {
      if (started) track('audio_complete', Object.assign({ audio_percent: 100 }, parameters));
    });
  });


})();
