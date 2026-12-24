(function(){
  const region=document.querySelector('[data-art-filters]'); if(!region||!window.GC_ARTWORKS)return;
  const shop=document.getElementById('gc-shop-grid'),grid=shop||document.getElementById('catalogue');
  const inventory=[...GC_ARTWORKS.fermigrante.filter(x=>!x.excluded),...GC_ARTWORKS.trazos];
  // Alternate the two represented artists towards the start of the shop.
  const data=shop?[...inventory.filter(x=>x.artist==='Indhira'&&x.status==='available'),...inventory.filter(x=>x.artist==='Fermigrante'),...inventory.filter(x=>x.status==='sold')]:GC_ARTWORKS.fermigrante.filter(x=>!x.excluded);
  const normalized=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const bi=(es,en)=>'<span data-cro-lang="es">'+escape(es)+'</span><span data-cro-lang="en">'+escape(en)+'</span>';
  const inches=n=>Math.round(n/2.54*10)/10;
  const price=n=>'MXN $'+n.toLocaleString('en-US');
  const link=(msg)=>'https://wa.me/524152169737?text='+encodeURIComponent(msg);
  if(shop){for(const x of data){
    const card=document.createElement('article');card.className='gc-art-card';card.dataset.artId=x.id;
    const titles=bi(x.es,x.en),size=x.diameter?bi('Ø '+x.diameter+' cm','Ø '+inches(x.diameter)+' in'):x.size?bi(x.size.join(' × ')+' cm'+(x.sizeFramed?' (con marco)':''),x.size.map(inches).join(' × ')+' in'+(x.sizeFramed?' (framed)':'')):bi('Medidas en catálogo','Dimensions in catalogue');
    const mediums=x.mediumEs&&x.mediumEn?bi(x.mediumEs,x.mediumEn):x.technique==='painting'?bi('Pintura','Painting'):bi('Carboncillo','Charcoal');
    const format=x.format==='paper'?bi('Papel','Paper'):bi('Lienzo','Canvas');
    let p=x.status==='sold'?bi('Vendida','Sold'):x.framed?bi('Desde '+price(x.priceMXN),'From '+price(x.priceMXN)):price(x.priceMXN);
    const msgES='Hola, quisiera consultar disponibilidad y costo de envío de '+x.es+' ('+x.artist+').';
    const msgEN='Hello, I would like to confirm availability and shipping for '+x.en+' ('+x.artist+').';
    const buy=x.status==='available'?'<a href="'+escape(link(msgEN))+'" data-href-es="'+escape(link(msgES))+'" data-href-en="'+escape(link(msgEN))+'" data-lead-type="artwork_inquiry" target="_blank" rel="noopener">'+bi('Consultar por WhatsApp','Ask on WhatsApp')+'</a>':'';
    card.innerHTML='<a href="'+x.href+'" data-art-select="'+x.id+'"><img loading="lazy" decoding="async" src="'+x.image+'" alt="'+escape(x.es+' / '+x.en+', '+x.artist)+'" width="600" height="460"></a><div class="gc-art-info"><small>'+x.artist+' · '+mediums+'</small><h3>'+titles+'</h3><p>'+format+' · '+size+'</p><p class="gc-art-price">'+p+'</p><div class="gc-art-actions"><a href="'+x.href+'" data-art-select="'+x.id+'">'+bi('Ver obra','View artwork')+'</a>'+buy+'</div></div>';grid.append(card);
  }}
  const controls=[...region.querySelectorAll('[data-gc-filter]')],more=document.querySelector('[data-gc-more]'),cards=new Map([...grid.querySelectorAll('[data-art-id]')].map(e=>[e.dataset.artId,e]));
  let limit=shop?12:Infinity;
  let lastLanguage;
  function localized(){const lang=document.documentElement.lang;if(lastLanguage===lang)return;lastLanguage=lang;const es=lang==='es';for(const el of region.querySelectorAll('[data-es][data-en]')){const value=el.dataset[es?'es':'en'];if(el.tagName==='OPTION')el.textContent=value;else if(el.tagName==='INPUT')el.placeholder=value;else el.setAttribute('aria-label',value);}update(false);}
  function state(){return Object.fromEntries(controls.map(el=>[el.dataset.gcFilter,el.value]));}
  function update(track){
    const q=state();const matched=data.filter(x=>{
      if(q.search&&!normalized(x.es+' '+x.en+' '+x.artist).includes(normalized(q.search)))return false;
      if(q.artist&&x.artist!==q.artist||q.technique&&x.technique!==q.technique||q.format&&x.format!==q.format||q.status&&x.status!==q.status)return false;
      if(q.price&&(!x.priceMXN||(q.price==='low'?x.priceMXN>7000:q.price==='mid'?x.priceMXN<=7000||x.priceMXN>15000:x.priceMXN<=15000)))return false;
      const size=x.size?Math.max(...x.size):null;
      if(q.size&&(q.size==='unknown'?size!==null:size===null|| (q.size==='small'?size>80:q.size==='medium'?size<=80||size>100:size<=100)))return false;
      return true;
    });
    if(q.sort)matched.sort((a,b)=>a.priceMXN==null?1:b.priceMXN==null?-1:q.sort==='asc'?a.priceMXN-b.priceMXN:b.priceMXN-a.priceMXN);
    const visible=new Set(matched.slice(0,limit).map(x=>x.id));for(const [id,card] of cards)card.hidden=!visible.has(id);
    const order=[...matched.map(x=>x.id),...data.filter(x=>!matched.includes(x)).map(x=>x.id)];const current=[...grid.querySelectorAll('[data-art-id]')].map(e=>e.dataset.artId);if(order.join('|')!==current.join('|'))for(const id of order){const card=cards.get(id);if(card)grid.append(card);}
    const es=document.documentElement.lang==='es';region.querySelector('[data-gc-results]').textContent=es?matched.length+' obras'+(limit<matched.length?' · mostrando '+limit:''):matched.length+' artworks'+(limit<matched.length?' · showing '+limit:'');
    region.querySelector('[data-gc-empty]').hidden=matched.length!==0;if(more)more.hidden=matched.length<=limit;
    if(track&&window.gcTrackAnalyticsEvent){const {search,...selected}=q;window.gcTrackAnalyticsEvent('filter_catalogue',{...selected,has_search:!!search,result_count:matched.length,catalogue:shop?'shop':'fermigrante'});}
  }
  let debounce;
  controls.forEach(el=>el.addEventListener(el.tagName==='INPUT'?'input':'change',()=>{limit=shop?12:Infinity;update(el.tagName!=='INPUT');if(el.tagName==='INPUT'){clearTimeout(debounce);debounce=setTimeout(()=>update(true),650);}}));
  region.querySelector('[data-gc-reset]').addEventListener('click',()=>{controls.forEach(el=>el.value=el.dataset.gcFilter==='status'?'available':'');limit=shop?12:Infinity;update(true);});
  if(more)more.addEventListener('click',()=>{limit+=12;update(false);});
  new MutationObserver(localized).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  localized();
  if(location.hash&&/^#obra-\d+$/.test(location.hash)){const target=document.getElementById(location.hash.slice(1));if(target)requestAnimationFrame(()=>target.scrollIntoView());}
})();