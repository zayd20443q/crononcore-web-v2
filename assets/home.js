
(() => {
  const logo=document.querySelector('.brand img');
  logo.src=document.querySelector('link[rel="icon"]').href;logo.hidden=false;
  const messages=['Espero que encuentres algo interesante.','Disculpa el desorden. Estamos trabajando.','Aquí siempre hay algo en desarrollo.','Pasa, estás en nuestro pequeño laboratorio.'];
  document.querySelector('.welcome').textContent=messages[Math.floor(Math.random()*messages.length)];
  const workshop=document.querySelector('.workshop'),room=document.querySelector('.room'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const sections=[...document.querySelectorAll('main section')],nav=[...document.querySelectorAll('.nav-links a')];
  // Do not cover direct links into a project.
  
  
  let px=0,py=0,queued=false;
  const schedule=()=>{if(!queued){queued=true;requestAnimationFrame(update)}};
  function update(){
    queued=false;
    const rect=workshop.getBoundingClientRect();
    if(!reduced.matches && rect.bottom>0 && rect.top<innerHeight){
      room.style.setProperty('--x',px+'px');room.style.setProperty('--y',py+'px');
      room.style.setProperty('--scroll',Math.max(-8,Math.min(8,(rect.top-innerHeight*.28)*.025))+'px');
    }
    const header=document.querySelector('header').getBoundingClientRect().height;
    let selected=sections[0].id;
    for(const section of sections){if(section.getBoundingClientRect().top<=header+55)selected=section.id}
    const last=sections.at(-1),lastRect=last.getBoundingClientRect();
    if(innerHeight+scrollY>=document.documentElement.scrollHeight-4 && lastRect.top<innerHeight && lastRect.bottom>header && scrollY>0)selected=last.id;
    for(const a of nav){const active=a.hash==='#'+selected;a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')}
  }
  workshop.addEventListener('pointermove',e=>{if(reduced.matches||e.pointerType==='touch')return;const r=workshop.getBoundingClientRect();px=((e.clientX-r.left)/r.width-.5)*16;py=((e.clientY-r.top)/r.height-.5)*12;schedule()},{passive:true});
  workshop.addEventListener('pointerleave',()=>{px=py=0;schedule()});
  addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});addEventListener('hashchange',schedule);
  update();
})();
(() => {
  const $=id=>document.getElementById(id);
  const normalize=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const catalog=[
    ['Calculadora','Herramienta · operaciones, decimales, paréntesis','calculadora.html','suma resta multiplicar dividir matemáticas'],
    ['Generador QR','Herramienta · códigos para enlaces y texto','generador-qr.html','código qr png descargar'],
    ['Unir archivos','Documentos · PDF, texto e imágenes','documentos.html#merge','combinar unir pdf word docx'],
    ['Convertir formatos','Documentos · imágenes, CSV, JSON, DOCX','documentos.html#convert','convertir pdf png jpg jpeg webp csv json word texto'],
    ['Dividir PDF','Documentos · separar o extraer páginas','documentos.html#split','dividir pdf páginas extraer'],
    ['Ordenar páginas PDF','Documentos · reorganizar o eliminar páginas','documentos.html#reorder','ordenar páginas pdf reorganizar'],
    ['Comprimir imágenes','Documentos · reducir tamaño','documentos.html#compress','comprimir imágenes jpg jpeg peso calidad'],
    ['CronoPort','Proyecto · compatibilidad de mods','cronoport.html','minecraft forge fabric diario avances'],
    ['CronoGeo','Proyecto · juego de estrategia','cronogeo.html','países economía geopolítica'],
    ['Guía de CronoTools','Ayuda · uso sin conexión','guia-cronotools.html','offline descargar pwa instalar tutorial'],
    ['Actualizaciones','Historial de versiones WEB','actualizaciones.html','novedades cambios versión'],
    ['Privacidad','Información de datos personales','privacidad.html','cookies datos privacidad'],
    ['Cookies y datos locales','Gestionar almacenamiento','cookies.html','cookies caché favoritos eliminar'],
    ['Información legal','Condiciones y créditos','aviso-legal.html','aviso legal derechos licencias']
  ];
  const input=$('siteSearch'), results=$('siteResults');
  let matches=[];
  function renderSearch(){
    const terms=normalize(input.value).split(/\s+/).filter(Boolean);
    results.replaceChildren();
    if(!terms.length){results.hidden=true;$('searchCount').textContent='';matches=[];return}
    matches=catalog.filter(item=>terms.every(t=>normalize(item.join(' ')).includes(t)));
    if(!matches.length){const li=document.createElement('li');li.className='empty';li.textContent='Sin resultados. Prueba otra búsqueda.';results.append(li)}
    for(const [name,desc,url] of matches){
      const li=document.createElement('li'),a=document.createElement('a'),strong=document.createElement('strong'),small=document.createElement('small');
      a.href=url;strong.textContent=name;small.textContent=desc;a.append(strong,small);li.append(a);results.append(li);
    }
    results.hidden=false;
    $('searchCount').textContent=matches.length+' resultados';
  }
  input.addEventListener('input',renderSearch);
  input.addEventListener('focus',renderSearch);
  input.addEventListener('keydown',e=>{
    if(e.key==='Escape'){results.hidden=true;return}
    if(e.key==='ArrowDown'){const a=results.querySelector('a');if(a){e.preventDefault();a.focus()}}
    if(e.key==='Enter'&&matches.length===1){e.preventDefault();location.href=matches[0][2]}
  });
  results.addEventListener('keydown',e=>{
    const links=[...results.querySelectorAll('a')],n=links.indexOf(document.activeElement);
    if(e.key==='Escape'){results.hidden=true;input.focus();results.hidden=true}
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const next=n+(e.key==='ArrowDown'?1:-1);if(next<0)input.focus();else links[Math.min(next,links.length-1)]?.focus()}
  });
  document.addEventListener('click',e=>{if(!$('siteSearchBox').contains(e.target))results.hidden=true});
  $('siteSearchBox').addEventListener('focusout',e=>{if(e.relatedTarget&&!$('siteSearchBox').contains(e.relatedTarget))results.hidden=true});
  // Favorites: tolerate corrupted or unavailable local storage.
  let fav=[];
  try{const parsed=JSON.parse(localStorage.getItem('cronofav')||'[]');if(Array.isArray(parsed))fav=parsed.filter(x=>['0','1','2'].includes(x))}catch{}
  const toolKeywords=['calculadora operaciones matemáticas suma resta','generador qr código enlaces png texto','documentos archivos unir combinar convertir dividir ordenar pdf csv json docx comprimir imágenes'];
  function filter(){
    const query=normalize($('toolSearch').value);
    document.querySelectorAll('[data-tool]').forEach(t=>{
      const f=fav.includes(t.dataset.tool);
      t.hidden=!normalize(toolKeywords[Number(t.dataset.tool)]).includes(query)||($('onlyFav').checked&&!f);
      const b=t.querySelector('.favTool');
      b.textContent=f?'★':'☆';b.title=f?'Quitar favorita':'Guardar favorita';b.setAttribute('aria-label',b.title+' '+t.querySelector('h3').textContent);b.setAttribute('aria-pressed',String(f));
    });
    $('emptyTools').hidden=!!document.querySelector('[data-tool]:not([hidden])');
  }
  document.querySelectorAll('.favTool').forEach(b=>b.onclick=()=>{
    const k=b.dataset.fav;fav=fav.includes(k)?fav.filter(x=>x!==k):[...fav,k];
    try{localStorage.setItem('cronofav',JSON.stringify(fav))}catch{}
    filter();
  });
  $('toolSearch').oninput=filter;$('onlyFav').onchange=filter;filter();
  const status=$('offlineStatus');
  document.querySelectorAll('.fullTool').forEach(b=>b.onclick=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else if(b.closest('.utility').requestFullscreen)await b.closest('.utility').requestFullscreen();else throw Error()}
    catch{status.textContent='Pantalla completa no disponible en este navegador.'}
  });
  document.addEventListener('fullscreenchange',()=>document.querySelectorAll('.fullTool').forEach(b=>{
    const open=document.fullscreenElement===b.closest('.utility');b.setAttribute('aria-label',open?'Salir de pantalla completa':'Pantalla completa');b.title=b.getAttribute('aria-label');
  }));
  const detail=$('inlineDocs');detail.addEventListener('toggle',()=>{const f=detail.querySelector('iframe');if(detail.open&&!f.hasAttribute('src'))f.src=f.dataset.src});
  let installPrompt;
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e});
  $('installTools').onclick=async()=>{
    if('serviceWorker' in navigator&&isSecureContext)startRegistration();
    if(installPrompt){try{await installPrompt.prompt()}catch{status.textContent='No se pudo abrir la instalación.'}installPrompt=null}
    else status.textContent='Usa el menú del navegador: Instalar aplicación o Añadir a pantalla de inicio, si está disponible.';
  };
  let registration=null, active=null;
  function message(type,timeout=20000){
    return new Promise((resolve,reject)=>{
      if(!active)return reject(Error('Caché no disponible'));
      const channel=new MessageChannel(),timer=setTimeout(()=>{channel.port1.close();reject(Error('Tiempo agotado'))},timeout);
      channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();resolve(e.data)};
      active.postMessage({type},[channel.port2]);
    });
  }
  function startRegistration(){
    if(registration||!('serviceWorker' in navigator)||!isSecureContext)return registration;
    registration=navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(r=>{active=r.active;return r}).catch(()=>{status.textContent='No se pudo activar la caché. Comprueba HTTPS o la configuración del navegador.';return null});
    return registration;
  }
  if('serviceWorker' in navigator&&isSecureContext){
    navigator.serviceWorker.addEventListener('controllerchange',async()=>{try{active=(await navigator.serviceWorker.ready).active}catch{}});
    if(navigator.serviceWorker.controller)startRegistration();
  }
  $('offlineTools').onclick=async()=>{
    if(!confirm('Preparar el modo sin conexión guarda recursos en este navegador y descarga bibliotecas de cdnjs (Cloudflare). ¿Continuar?'))return;
    startRegistration();
    if(!registration){status.textContent='Abre la web con HTTPS para preparar la caché. Las copias HTML autónomas no lo necesitan.';return}
    const button=$('offlineTools');button.disabled=true;status.textContent='Preparando recursos…';
    try{
      const r=await Promise.race([registration,new Promise((_,reject)=>setTimeout(()=>reject(Error()),20000))]);if(!r)throw Error();
      const data=await message('prepare',90000);
      status.textContent=data.failed.length?'Preparación parcial. No se descargaron '+data.failed.length+' recursos; vuelve a intentarlo con conexión.':'Recursos guardados. Prueba cada función sin conexión antes de confiar en ella.';
    }catch{status.textContent='No se completó la preparación. Comprueba la conexión y vuelve a intentarlo.'}
    finally{button.disabled=false}
  };
})();
