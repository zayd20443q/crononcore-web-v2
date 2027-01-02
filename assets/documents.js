
const LIBS={
  PDFLib:'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js',
  pdfjsLib:'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
  JSZip:'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js',
  mammoth:'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js',
  html2pdf:'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js'
};
const loaded=new Map();
let externalLibrariesAllowed=false;
async function ensureLib(name){
  if(window[name])return;
  if(!externalLibrariesAllowed){
    if(!confirm('Esta operación necesita bibliotecas de cdnjs (Cloudflare). Los archivos se procesan en tu navegador. ¿Permitir la carga de bibliotecas para esta sesión?'))throw new Error('Carga de bibliotecas cancelada.');
    externalLibrariesAllowed=true;
  }
  if(!loaded.has(name))loaded.set(name,new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src=LIBS[name];script.crossOrigin='anonymous';script.referrerPolicy='no-referrer';script.async=true;
    const finish=(ok)=>{
      clearTimeout(timer);
      if(ok&&window[name]){
        if(name==='pdfjsLib')window.pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        resolve();
      }else{script.remove();reject(new Error('No se pudo cargar '+name+'. Comprueba la conexión o prepara el uso sin conexión.'))}
    };
    const timer=setTimeout(()=>finish(false),25000);
    script.onload=()=>finish(true);script.onerror=()=>finish(false);
    document.head.appendChild(script);
  }).catch(err=>{loaded.delete(name);throw err}));
  await loaded.get(name);
}
async function need(name,statusEl){setStatus(statusEl,'Preparando '+name+'…');await ensureLib(name)}
// ---------- state ----------

let mergeFiles = [];
let convertFiles = [];

// ---------- tabs ----------
function moveTabIndicator(tab){
  const indicator = document.getElementById('tab-indicator');
  indicator.style.left = tab.offsetLeft+'px';
  indicator.style.width = tab.offsetWidth+'px';
}
document.querySelectorAll('.tab').forEach(t=>{
  t.addEventListener('click', ()=>{
    document.querySelectorAll('.tab').forEach(x=>{x.classList.remove('active');x.setAttribute('aria-pressed','false')});
    t.classList.add('active');t.setAttribute('aria-pressed','true');
    moveTabIndicator(t);
    ['merge','convert','split','reorder','compress'].forEach(name=>{
      const p = document.getElementById('panel-'+name);
      if(p) p.style.display = (t.dataset.tab===name) ? 'block':'none';
    });
  });
});
function selectTabFromHash(){
  const target=[...document.querySelectorAll('.tab')].find(t=>t.dataset.tab===location.hash.slice(1));
  if(target)target.click();
}
selectTabFromHash();
window.addEventListener('hashchange',selectTabFromHash);
document.getElementById('tabs').addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  const tabs=[...document.querySelectorAll('.tab')];const i=tabs.indexOf(document.activeElement);
  if(i<0)return;e.preventDefault();
  const next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
  tabs[next].focus();tabs[next].click();
});
moveTabIndicator(document.querySelector('.tab.active'));
window.addEventListener('load', ()=> moveTabIndicator(document.querySelector('.tab.active')));
window.addEventListener('resize', ()=> moveTabIndicator(document.querySelector('.tab.active')));

// ---------- helpers ----------
function ext(name){ return (name.split('.').pop()||'').toLowerCase(); }
function humanSize(b){
  if(b<1024) return b+' B';
  if(b<1024*1024) return (b/1024).toFixed(1)+' KB';
  return (b/1024/1024).toFixed(1)+' MB';
}
function detectType(file){
  const e = ext(file.name);
  if(['png','jpg','jpeg','webp','gif','bmp'].includes(e)) return 'image';
  if(e==='pdf') return 'pdf';
  if(e==='csv') return 'csv';
  if(e==='json') return 'json';
  if(['txt','md'].includes(e)) return 'text';
  if(e==='docx') return 'docx';
  return 'other';
}
function setStatus(el, msg, cls){
  el.textContent = msg||'';
  el.className = 'status'+(cls?(' '+cls):'');
}
function download(blob, filename){
  if(!blob)throw Error('No se pudo crear el archivo');
  const url = URL.createObjectURL(blob);
  return {url, filename};
}
function renderOutput(container, blob, filename){
  const {url} = download(blob, filename);
  container.querySelectorAll('a[download]').forEach(a=>URL.revokeObjectURL(a.href));
  container.replaceChildren();
  const div = document.createElement('div');
  div.className = 'output';
  const name=document.createElement("span");name.className="fname";name.textContent=filename;div.appendChild(name);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.textContent = 'Descargar';
  div.appendChild(a);
  container.appendChild(div);
}

// ---------- generic dropzone wiring ----------
function wireDropzone(dzId, inputId, onFiles){
  const dz = document.getElementById(dzId);
  const input = document.getElementById(inputId);
  dz.addEventListener('click', ()=>input.click());
  dz.addEventListener('keydown', e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); input.click(); } });
  input.addEventListener('change', e=>{onFiles(Array.from(e.target.files));input.value='';});
  dz.addEventListener('dragover', e=>{e.preventDefault(); dz.classList.add('drag');});
  dz.addEventListener('dragleave', ()=> dz.classList.remove('drag'));
  dz.addEventListener('drop', e=>{
    e.preventDefault(); dz.classList.remove('drag');
    onFiles(Array.from(e.dataTransfer.files));
  });
}

function renderStack(stackId, files, onRemove){
  const stack = document.getElementById(stackId);
  stack.innerHTML = '';
  files.forEach((f,i)=>{
    const card = document.createElement('div');
    card.className = 'card';
    for(const [cls,text] of [['badge',ext(f.name)||'archivo'],['name',f.name],['size',humanSize(f.size)]]){
      const span=document.createElement('span');span.className=cls;span.textContent=text;card.appendChild(span);
    }
    const remove=document.createElement('button');remove.type='button';remove.className='rm';remove.textContent='✕';remove.setAttribute('aria-label','Quitar '+f.name);card.appendChild(remove);
    card.querySelector('.rm').addEventListener('click', ()=> onRemove(i));
    stack.appendChild(card);
  });
}

// ================= MERGE TAB =================
wireDropzone('dz-merge','file-merge', files=>{
  mergeFiles = mergeFiles.concat(files);
  refreshMerge();
});
function refreshMerge(){
  renderStack('stack-merge', mergeFiles, i=>{
    mergeFiles.splice(i,1); refreshMerge();
  });
  document.getElementById('btn-merge').disabled = mergeFiles.length < 2;
  const types = new Set(mergeFiles.map(detectType));
  document.getElementById('merge-options').style.display = (types.size===1 && types.has('image')) ? 'block':'none';
  document.getElementById('output-merge').innerHTML = '';
  setStatus(document.getElementById('status-merge'), mergeFiles.length ? `Seleccionados ${mergeFiles.length} archivos` : '');
}

document.getElementById('btn-merge').addEventListener('click', async ()=>{
  const statusEl = document.getElementById('status-merge');
  const outEl = document.getElementById('output-merge');
  outEl.innerHTML = '';
  const btn = document.getElementById('btn-merge');
  btn.disabled = true;
  try{
    const legacyDoc = mergeFiles.find(f=>ext(f.name)==='doc');
    if(legacyDoc){
      throw new Error(`No se admite el formato antiguo .doc: ${legacyDoc.name}. Guarda primero como .docx con Word o LibreOffice.`);
    }
    const types = new Set(mergeFiles.map(detectType));
    setStatus(statusEl, 'Procesando…');

    if(types.size===1 && types.has('pdf')){
      await need('PDFLib',statusEl);
      const merged = await PDFLib.PDFDocument.create();
      for(const f of mergeFiles){
        setStatus(statusEl, `Leyendo ${f.name} …`);
        const bytes = await f.arrayBuffer();
        const src = await PDFLib.PDFDocument.load(bytes);
        const pages = await merged.copyPages(src, src.getPageIndices());
        pages.forEach(p=>merged.addPage(p));
      }
      const out = await merged.save();
      renderOutput(outEl, new Blob([out],{type:'application/pdf'}), 'merged.pdf');
      setStatus(statusEl, 'Listo. ', 'ok');

    } else if(types.size===1 && types.has('image')){
      const mode = document.getElementById('merge-image-mode').value;
      if(mode==='pdf'){
        await need('PDFLib',statusEl);
        const doc = await PDFLib.PDFDocument.create();
        for(const f of mergeFiles){
          setStatus(statusEl, `Añadiendo ${f.name} …`);
          const bytes = await f.arrayBuffer();
          const e = ext(f.name);
          let img;
          if(e==='png') img = await doc.embedPng(bytes);
          else img = await doc.embedJpg(await toJpegBytes(f));
          const page = doc.addPage([img.width, img.height]);
          page.drawImage(img, {x:0,y:0,width:img.width,height:img.height});
        }
        const out = await doc.save();
        renderOutput(outEl, new Blob([out],{type:'application/pdf'}), 'merged.pdf');
      } else {
        const blob = await stackImagesVertically(mergeFiles, statusEl);
        renderOutput(outEl, blob, 'merged.png');
      }
      setStatus(statusEl, 'Listo. ', 'ok');

    } else if(types.size===1 && (types.has('text')||types.has('csv'))){
      let combined = '';
      for(const f of mergeFiles){
        const text = await f.text();
        combined += `\n----- ${f.name} -----\n` + text + '\n';
      }
      renderOutput(outEl, new Blob([combined.trim()],{type:'text/plain'}), 'merged.txt');
      setStatus(statusEl, 'Listo. ', 'ok');

    } else {
      // mixed types -> build one PDF, converting images/text pages as needed
      await need('PDFLib',statusEl);
      setStatus(statusEl, 'Formatos mixtos: se unirán en un PDF…');
      const doc = await PDFLib.PDFDocument.create();
      for(const f of mergeFiles){
        const t = detectType(f);
        setStatus(statusEl, `Procesando ${f.name} (${t}) …`);
        if(t==='pdf'){
          const bytes = await f.arrayBuffer();
          const src = await PDFLib.PDFDocument.load(bytes);
          const pages = await doc.copyPages(src, src.getPageIndices());
          pages.forEach(p=>doc.addPage(p));
        } else if(t==='image'){
          const bytes = await f.arrayBuffer();
          const e = ext(f.name);
          let img;
          if(e==='png') img = await doc.embedPng(bytes);
          else img = await doc.embedJpg(await toJpegBytes(f));
          const page = doc.addPage([img.width, img.height]);
          page.drawImage(img, {x:0,y:0,width:img.width,height:img.height});
        } else if(t==='text'||t==='csv'){
          const text = await f.text();
          const blob = await textToPdfBlob(text);
          const src = await PDFLib.PDFDocument.load(await blob.arrayBuffer());
          const pages = await doc.copyPages(src, src.getPageIndices());
          pages.forEach(p=>doc.addPage(p));
        } else if(t==='docx'){
          const blob = await docxToPdf(f);
          const src = await PDFLib.PDFDocument.load(await blob.arrayBuffer());
          const pages = await doc.copyPages(src, src.getPageIndices());
          pages.forEach(p=>doc.addPage(p));
        } else {
          throw new Error(`Tipo de archivo no compatible: ${f.name}`);
        }
      }
      const out = await doc.save();
      renderOutput(outEl, new Blob([out],{type:'application/pdf'}), 'merged.pdf');
      setStatus(statusEl, 'Listo. Texto convertido a páginas PDF simples.', 'ok');
    }
  }catch(err){
    console.error(err);
    setStatus(document.getElementById('status-merge'), 'Error: '+err.message, 'err');
  }finally{
    btn.disabled = mergeFiles.length < 2;
  }
});

async function toJpegBytes(file){
  // ensure jpg-like bytes for embedJpg; re-encode via canvas to be safe
  const img = await loadImage(file);
  const canvas = document.createElement('canvas');
  canvas.width = img.width; canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(img,0,0);
  const blob = await new Promise(res=>canvas.toBlob(res,'image/jpeg',0.92));
  return new Uint8Array(await blob.arrayBuffer());
}
function loadImage(file){
  return new Promise((resolve,reject)=>{
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = ()=>{ URL.revokeObjectURL(url);resolve(img); };
    img.onerror = ()=>{URL.revokeObjectURL(url);reject(new Error('No se pudo abrir la imagen'));};
    img.src = url;
  });
}
async function stackImagesVertically(files, statusEl){
  const imgs = [];
  for(const f of files){
    setStatus(statusEl, `Leyendo ${f.name} …`);
    imgs.push(await loadImage(f));
  }
  const width = Math.max(...imgs.map(i=>i.width));
  const height = imgs.reduce((s,i)=>s+i.height*(width/i.width),0);
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = Math.round(height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0,0,canvas.width,canvas.height);
  let y = 0;
  for(const img of imgs){
    const w = width, h = img.height*(width/img.width);
    ctx.drawImage(img,0,y,w,h);
    y += h;
  }
  return await new Promise(res=>canvas.toBlob(res,'image/png'));
}

// ================= CONVERT TAB =================
const targetsByType = {
  image: [['png','PNG'],['jpg','JPEG'],['webp','WEBP']],
  pdf: [['png-zip','Extraer imágenes PNG (zip)']],
  csv: [['json','JSON']],
  json: [['csv','CSV']],
  text: [['pdf','PDF simple']],
  docx: [['pdf','PDF']]
};

wireDropzone('dz-convert','file-convert', files=>{
  convertFiles = convertFiles.concat(files);
  refreshConvert();
});
function refreshConvert(){
  renderStack('stack-convert', convertFiles, i=>{
    convertFiles.splice(i,1); refreshConvert();
  });
  document.getElementById('btn-convert').disabled = convertFiles.length===0;
  document.getElementById('output-convert').innerHTML = '';
  const optsEl = document.getElementById('convert-options');
  const select = document.getElementById('convert-target');
  const qualityRow = document.getElementById('quality-row');

  if(convertFiles.length===0){ optsEl.style.display='none'; return; }
  const types = new Set(convertFiles.map(detectType));
  // Only support uniform-type batches for a clear target list
  if(types.size!==1 || !targetsByType[[...types][0]]){
    optsEl.style.display='none';
    setStatus(document.getElementById('status-convert'), 'Selecciona archivos del mismo tipo (por ejemplo, imágenes o CSV).');
    document.getElementById('btn-convert').disabled = true;
    return;
  }
  const type = [...types][0];
  select.replaceChildren(...targetsByType[type].map(([v,l])=>{const el=document.createElement('option');el.value=v;el.textContent=l;return el}));
  optsEl.style.display = 'block';
  qualityRow.style.display = (type==='image') ? 'block':'none';
  select.onchange = ()=>{ qualityRow.style.display = (type==='image' && select.value!=='png') ? 'block':'none'; };
  select.onchange();
  setStatus(document.getElementById('status-convert'), `Seleccionados ${convertFiles.length} archivos`);
}

document.getElementById('btn-convert').addEventListener('click', async ()=>{
  const statusEl = document.getElementById('status-convert');
  const outEl = document.getElementById('output-convert');
  outEl.innerHTML = '';
  const btn = document.getElementById('btn-convert');
  btn.disabled = true;
  const target = document.getElementById('convert-target').value;
  const quality = parseFloat(document.getElementById('convert-quality').value);
  try{
    const types = new Set(convertFiles.map(detectType));
    const type = [...types][0];
    const outputs = []; // {name, blob}

    if(type==='image'){
      for(const f of convertFiles){
        setStatus(statusEl, `Convertir ${f.name} …`);
        const img = await loadImage(f);
        const canvas = document.createElement('canvas');
        canvas.width = img.width; canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if(target!=='png'){ ctx.fillStyle='#fff'; ctx.fillRect(0,0,canvas.width,canvas.height); }
        ctx.drawImage(img,0,0);
        const mime = target==='jpg' ? 'image/jpeg' : target==='webp' ? 'image/webp' : 'image/png';
        const blob = await new Promise(res=>canvas.toBlob(res, mime, target==='png'?undefined:quality));
        outputs.push({name: f.name.replace(/\.[^.]+$/,'')+'.'+target, blob});
      }
    } else if(type==='pdf' && target==='png-zip'){
      await need('pdfjsLib',statusEl);
      for(const f of convertFiles){
        setStatus(statusEl, `Leyendo ${f.name} …`);
        const bytes = await f.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({data: bytes,isEvalSupported:false}).promise;
        for(let p=1; p<=pdf.numPages; p++){
          setStatus(statusEl, `${f.name} — Página ${p}/${pdf.numPages} páginas …`);
          const page = await pdf.getPage(p);
          const viewport = page.getViewport({scale: 2});
          const canvas = document.createElement('canvas');
          canvas.width = viewport.width; canvas.height = viewport.height;
          await page.render({canvasContext: canvas.getContext('2d'), viewport}).promise;
          const blob = await new Promise(res=>canvas.toBlob(res,'image/png'));
          outputs.push({name: f.name.replace(/\.pdf$/i,'')+`_p${p}.png`, blob});
        }
      }
    } else if(type==='csv' && target==='json'){
      for(const f of convertFiles){
        setStatus(statusEl, `Convertir ${f.name} …`);
        const text = await f.text();
        const json = csvToJson(text);
        outputs.push({name: f.name.replace(/\.csv$/i,'')+'.json', blob: new Blob([JSON.stringify(json,null,2)],{type:'application/json'})});
      }
    } else if(type==='json' && target==='csv'){
      for(const f of convertFiles){
        setStatus(statusEl, `Convertir ${f.name} …`);
        const text = await f.text();
        const data = JSON.parse(text);
        const csv = jsonToCsv(Array.isArray(data)?data:[data]);
        outputs.push({name: f.name.replace(/\.json$/i,'')+'.csv', blob: new Blob([csv],{type:'text/csv'})});
      }
    } else if(type==='docx' && target==='pdf'){
      for(const f of convertFiles){
        setStatus(statusEl, `Convertir ${f.name} …`);
        const blob = await docxToPdf(f);
        outputs.push({name: f.name.replace(/\.docx$/i,'')+'.pdf', blob});
      }
    } else if(type==='text' && target==='pdf'){
      for(const f of convertFiles){
        setStatus(statusEl, `Convertir ${f.name} …`);
        const text = await f.text();
        const blob = await textToPdfBlob(text);
        outputs.push({name: f.name.replace(/\.[^.]+$/,'')+'.pdf', blob});
      }
    } else {
      throw new Error('Conversión no compatible');
    }

    if(outputs.length===1){
      renderOutput(outEl, outputs[0].blob, outputs[0].name);
    } else {
      await need('JSZip',statusEl);
      setStatus(statusEl, 'Creando ZIP …');
      const zip = new JSZip();
      for(const o of outputs) zip.file(o.name, o.blob);
      const zipBlob = await zip.generateAsync({type:'blob'});
      renderOutput(outEl, zipBlob, 'converted.zip');
    }
    setStatus(statusEl, `Listo. Total:  ${outputs.length} archivos.`, 'ok');
  }catch(err){
    console.error(err);
    setStatus(document.getElementById('status-convert'), 'Error: '+err.message, 'err');
  }finally{
    btn.disabled = convertFiles.length===0;
  }
});

// ================= SPLIT TAB =================
let splitFile = null;
wireDropzone('dz-split','file-split', files=>{
  const f = files.find(f=>ext(f.name)==='pdf');
  if(!f){ setStatus(document.getElementById('status-split'),'Selecciona un PDF','err'); return; }
  splitFile = f;
  refreshSplit();
});
function refreshSplit(){
  renderStack('stack-split', splitFile?[splitFile]:[], ()=>{ splitFile=null; refreshSplit(); });
  document.getElementById('split-options').style.display = splitFile?'block':'none';
  document.getElementById('btn-split').disabled = !splitFile;
  document.getElementById('output-split').innerHTML='';
  setStatus(document.getElementById('status-split'), splitFile?`Seleccionado: ${splitFile.name}`:'');
}
document.getElementById('split-mode').addEventListener('change', e=>{
  document.getElementById('split-range-row').style.display = e.target.value==='range'?'block':'none';
});
function parsePageSpec(spec,total){
  const pages=new Set();
  for(const part of String(spec).split(',')){
    const value=part.trim();
    const m=value.match(/^(\d+)\s*(?:-\s*(\d+))?$/);
    if(!m)throw Error('Intervalo no válido: '+value);
    const a=Number(m[1]),b=m[2]?Number(m[2]):a;
    if(!Number.isSafeInteger(a)||!Number.isSafeInteger(b)||a<1||b<1||a>total||b>total)throw Error('Las páginas deben estar entre 1 y '+total);
    for(let n=Math.min(a,b);n<=Math.max(a,b);n++)pages.add(n);
  }
  if(!pages.size)throw Error('Selecciona al menos una página');
  return [...pages].sort((a,b)=>a-b);
}
document.getElementById('btn-split').addEventListener('click', async ()=>{
  const statusEl = document.getElementById('status-split');
  const outEl = document.getElementById('output-split');
  const btn = document.getElementById('btn-split');
  outEl.innerHTML=''; btn.disabled = true;
  try{
    await need('PDFLib',statusEl);
    const bytes = await splitFile.arrayBuffer();
    const src = await PDFLib.PDFDocument.load(bytes);
    const total = src.getPageCount();
    const base = splitFile.name.replace(/\.pdf$/i,'');
    const mode = document.getElementById('split-mode').value;
    if(mode==='all'){
      await need('JSZip',statusEl);
      const zip = new JSZip();
      for(let i=0;i<total;i++){
        setStatus(statusEl, `Procesando página ${i+1}/${total} páginas …`);
        const doc = await PDFLib.PDFDocument.create();
        const [pg] = await doc.copyPages(src,[i]);
        doc.addPage(pg);
        zip.file(`${base}_p${i+1}.pdf`, await doc.save());
      }
      setStatus(statusEl,'Creando ZIP …');
      renderOutput(outEl, await zip.generateAsync({type:'blob'}), base+'_split.zip');
    } else {
      const spec = document.getElementById('split-range').value;
      const pages = parsePageSpec(spec, total);
      setStatus(statusEl, `Extrayendo ${pages.length} páginas …`);
      const doc = await PDFLib.PDFDocument.create();
      const copied = await doc.copyPages(src, pages.map(n=>n-1));
      copied.forEach(p=>doc.addPage(p));
      const out = await doc.save();
      renderOutput(outEl, new Blob([out],{type:'application/pdf'}), `${base}_p${pages[0]}-${pages[pages.length-1]}.pdf`);
    }
    setStatus(statusEl,'Listo. ','ok');
  }catch(err){
    console.error(err);
    setStatus(statusEl,'Error: '+err.message,'err');
  }finally{ btn.disabled = !splitFile; }
});

// ================= REORDER TAB =================
let reorderState = null; // {file, order:[pageIdx], thumbs:[dataUrl]}
wireDropzone('dz-reorder','file-reorder', async files=>{
  const f = files.find(f=>ext(f.name)==='pdf');
  const statusEl = document.getElementById('status-reorder');
  if(!f){ setStatus(statusEl,'Selecciona un PDF','err'); return; }
  document.getElementById('output-reorder').innerHTML='';
  reorderState=null;renderThumbs();
  try{
    await need('pdfjsLib',statusEl);
    setStatus(statusEl,'Generando miniaturas …');
    const bytes = await f.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({data: bytes.slice(0),isEvalSupported:false}).promise;
    const thumbs = [];
    for(let p=1;p<=pdf.numPages;p++){
      setStatus(statusEl, `Miniatura ${p}/${pdf.numPages} …`);
      const page = await pdf.getPage(p);
      const viewport = page.getViewport({scale: 0.35});
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width; canvas.height = viewport.height;
      await page.render({canvasContext: canvas.getContext('2d'), viewport}).promise;
      thumbs.push(canvas.toDataURL('image/jpeg',0.7));
    }
    reorderState = { file:f, bytes, order:thumbs.map((_,i)=>i), thumbs };
    renderThumbs();
    setStatus(statusEl, `Total:  ${thumbs.length} páginas. Usa las flechas para ordenar y ✕ para eliminar.`);
  }catch(err){
    console.error(err);
    setStatus(statusEl,'Error de lectura: '+err.message,'err');
  }
});
function renderThumbs(){
  const grid = document.getElementById('thumbs-reorder');
  grid.innerHTML='';
  if(!reorderState) { document.getElementById('btn-reorder').disabled=true; return; }
  reorderState.order.forEach((pageIdx, pos)=>{
    const div = document.createElement('div');
    div.className='thumb';
    div.innerHTML = `<img src="${reorderState.thumbs[pageIdx]}" alt="Página ${pageIdx+1} páginas">
      <div class="bar">
        <span class="pg">Original: ${pageIdx+1}páginas</span>
        <span class="ctl">
          <button data-act="left" title="Mover antes" aria-label="Mover antes">‹</button>
          <button data-act="right" title="Mover después" aria-label="Mover después">›</button>
          <button data-act="del" class="del" title="Eliminar" aria-label="Eliminar">✕</button>
        </span>
      </div>`;
    div.querySelectorAll('button').forEach(b=>{
      b.addEventListener('click', ()=>{
        const o = reorderState.order;
        if(b.dataset.act==='left' && pos>0){ [o[pos-1],o[pos]]=[o[pos],o[pos-1]]; }
        else if(b.dataset.act==='right' && pos<o.length-1){ [o[pos+1],o[pos]]=[o[pos],o[pos+1]]; }
        else if(b.dataset.act==='del'){ o.splice(pos,1); }
        renderThumbs();
      });
    });
    grid.appendChild(div);
  });
  document.getElementById('btn-reorder').disabled = reorderState.order.length===0;
}
document.getElementById('btn-reorder').addEventListener('click', async ()=>{
  const statusEl = document.getElementById('status-reorder');
  const outEl = document.getElementById('output-reorder');
  const btn = document.getElementById('btn-reorder');
  btn.disabled = true;
  try{
    await need('PDFLib',statusEl);
    setStatus(statusEl,'Reconstruyendo PDF …');
    const src = await PDFLib.PDFDocument.load(reorderState.bytes);
    const doc = await PDFLib.PDFDocument.create();
    const copied = await doc.copyPages(src, reorderState.order);
    copied.forEach(p=>doc.addPage(p));
    const out = await doc.save();
    const base = reorderState.file.name.replace(/\.pdf$/i,'');
    renderOutput(outEl, new Blob([out],{type:'application/pdf'}), base+'_reordered.pdf');
    setStatus(statusEl,'Listo. ','ok');
  }catch(err){
    console.error(err);
    setStatus(statusEl,'Error: '+err.message,'err');
  }finally{ btn.disabled = false; }
});

// ================= COMPRESS TAB =================
let compressFiles = [];
wireDropzone('dz-compress','file-compress', files=>{
  compressFiles = compressFiles.concat(files.filter(f=>detectType(f)==='image'));
  refreshCompress();
});
function refreshCompress(){
  renderStack('stack-compress', compressFiles, i=>{ compressFiles.splice(i,1); refreshCompress(); });
  document.getElementById('compress-options').style.display = compressFiles.length?'block':'none';
  document.getElementById('btn-compress').disabled = compressFiles.length===0;
  document.getElementById('output-compress').innerHTML='';
  setStatus(document.getElementById('status-compress'), compressFiles.length?`Seleccionados ${compressFiles.length} imágenes`:'');
}
document.getElementById('btn-compress').addEventListener('click', async ()=>{
  const statusEl = document.getElementById('status-compress');
  const outEl = document.getElementById('output-compress');
  const btn = document.getElementById('btn-compress');
  outEl.innerHTML=''; btn.disabled=true;
  try{
    const quality = parseFloat(document.getElementById('compress-level').value);
    const maxDim = parseInt(document.getElementById('compress-maxdim').value,10);
    const outputs = [];
    let before=0, after=0;
    for(const f of compressFiles){
      setStatus(statusEl, `Comprimir ${f.name} …`);
      const img = await loadImage(f);
      let w = img.width, h = img.height;
      if(maxDim>0 && Math.max(w,h)>maxDim){
        const r = maxDim/Math.max(w,h);
        w = Math.round(w*r); h = Math.round(h*r);
      }
      const canvas = document.createElement('canvas');
      canvas.width=w; canvas.height=h;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle='#fff'; ctx.fillRect(0,0,w,h);
      ctx.drawImage(img,0,0,w,h);
      const blob = await new Promise(res=>canvas.toBlob(res,'image/jpeg',quality));
      before += f.size; after += blob.size;
      outputs.push({name: f.name.replace(/\.[^.]+$/,'')+'_compressed.jpg', blob});
    }
    if(outputs.length===1){
      renderOutput(outEl, outputs[0].blob, outputs[0].name);
    } else {
      await need('JSZip',statusEl);
      setStatus(statusEl,'Creando ZIP …');
      const zip = new JSZip();
      for(const o of outputs) zip.file(o.name,o.blob);
      renderOutput(outEl, await zip.generateAsync({type:'blob'}), 'compressed.zip');
    }
    const saved = before>0 ? Math.round((1-after/before)*100) : 0;
    setStatus(statusEl, `Listo. ${humanSize(before)} → ${humanSize(after)} (${saved>=0?"ahorro del "+saved+"%":"aumento del "+(-saved)+"%"})`, 'ok');
  }catch(err){
    console.error(err);
    setStatus(statusEl,'Error: '+err.message,'err');
  }finally{ btn.disabled = compressFiles.length===0; }
});

// html2canvas produces a blank capture for position:fixed/absolute targets, so the
// container must stay in normal document flow; a zero-height clipping wrapper hides it instead.
// It also mis-renders (blank capture) when the page is scrolled at capture time, which real
// clicks on the convert button trigger via scroll-into-view, so scroll position is reset first.
async function renderElementToPdfBlob(container){
  await ensureLib('html2pdf');
  const wrapper = document.createElement('div');
  wrapper.style.cssText = 'height:0;overflow:hidden;';
  wrapper.appendChild(container);
  document.body.appendChild(wrapper);
  await Promise.all([...container.querySelectorAll('img')].map(img=>
    img.complete ? Promise.resolve() : new Promise(res=>{ img.onload = img.onerror = res; })
  ));
  const prevScrollX = window.scrollX, prevScrollY = window.scrollY;
  window.scrollTo(0, 0);
  try{
    return await html2pdf().set({
      margin: 10,
      image: {type:'jpeg', quality:0.95},
      html2canvas: {scale:2, useCORS:true},
      jsPDF: {unit:'mm', format:'a4', orientation:'portrait'}
    }).from(container).outputPdf('blob');
  } finally {
    wrapper.remove();
    window.scrollTo(prevScrollX, prevScrollY);
  }
}

async function docxToPdf(file){
  await ensureLib('mammoth');
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.convertToHtml({arrayBuffer});
  const container = document.createElement('div');
  container.style.cssText = 'width:700px;background:#fff;color:#111;padding:24px;font-family:sans-serif;line-height:1.5;';
  // Treat DOCX-derived HTML as untrusted; copy only inert formatting and embedded image data.
  const template=document.createElement('template');template.innerHTML=result.value;
  const allowed=new Set(['P','SPAN','DIV','H1','H2','H3','H4','H5','H6','B','STRONG','I','EM','U','S','SUB','SUP','BR','UL','OL','LI','TABLE','THEAD','TBODY','TR','TD','TH','BLOCKQUOTE','PRE','HR','IMG','A']);
  function copy(node,parent){
    if(node.nodeType===3){parent.appendChild(document.createTextNode(node.textContent));return}
    if(node.nodeType!==1||['SCRIPT','STYLE','SVG','IFRAME','OBJECT','EMBED','FORM','TEMPLATE'].includes(node.tagName))return;
    if(!allowed.has(node.tagName)){for(const child of node.childNodes)copy(child,parent);return}
    const el=document.createElement(node.tagName.toLowerCase());
    if(node.tagName==='IMG'){
      const src=node.getAttribute('src')||'';
      if(!/^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+$/i.test(src))return;
      el.src=src;el.alt=node.getAttribute('alt')||'';
    }
    if(['TD','TH'].includes(node.tagName))for(const attr of ['colspan','rowspan']){
      const n=Number(node.getAttribute(attr));if(Number.isInteger(n)&&n>0&&n<=100)el.setAttribute(attr,n);
    }
    for(const child of node.childNodes)copy(child,el);
    parent.appendChild(el);
  }
  for(const node of template.content.childNodes)copy(node,container);
  // mammoth emits images at native pixel resolution, not the size Word displayed them at,
  // so an embedded photo (e.g. 4000x3000) would blow far past the page without this.
  container.querySelectorAll('img').forEach(img=>{
    img.style.maxWidth = '100%';
    img.style.height = 'auto';
    img.style.display = 'block';
  });
  return renderElementToPdfBlob(container);
}

// PDFLib's standard fonts only support WinAnsi encoding and throw on CJK or other
// non-Latin characters, so plain text is rasterized via html2pdf instead (same as docx).
async function textToPdfBlob(text){
  const container = document.createElement('div');
  container.style.cssText = "width:700px;background:#fff;color:#111;padding:24px;font-family:'JetBrains Mono',monospace;font-size:12px;line-height:1.6;white-space:pre-wrap;word-break:break-word;";
  container.textContent = text;
  return renderElementToPdfBlob(container);
}

function csvToJson(text){
  const rows = parseCsv(text.replace(/^\uFEFF/,''));
  if(rows.length===0) return [];
  const headers = rows[0];
  if(new Set(headers).size!==headers.length)throw Error('El CSV tiene encabezados duplicados');
  return rows.slice(1).map(r=>{
    if(r.length!==headers.length)throw Error('Las filas CSV no tienen el mismo número de columnas');
    const obj = Object.create(null);
    headers.forEach((h,i)=> obj[h] = r[i] !== undefined ? r[i] : '');
    return obj;
  });
}
function parseCsv(text){
  const rows = [];
  let row = [], field = '', inQuotes = false;
  for(let i=0;i<text.length;i++){
    const c = text[i];
    if(inQuotes){
      if(c === '"'){
        if(text[i+1] === '"'){ field+='"'; i++; } else { inQuotes = false; }
      } else field += c;
    } else {
      if(c === '"') inQuotes = true;
      else if(c === ','){ row.push(field); field=''; }
      else if(c === '\n'){ row.push(field); rows.push(row); row=[]; field=''; }
      else if(c === '\r'){ /* skip */ }
      else field += c;
    }
  }
  if(inQuotes)throw Error('Comillas CSV sin cerrar');
  if(field.length || row.length){ row.push(field); rows.push(row); }
  return rows.filter(r => !(r.length===1 && r[0]===''));
}
function jsonToCsv(arr){
  if(arr.length===0) return '';
  const headers = [...new Set(arr.flatMap(o=>Object.keys(o)))];
  const esc = v => {
    const s = v===undefined||v===null ? '' : String(v);
    return /[",\r\n]/.test(s) ? '"'+s.replace(/"/g,'""')+'"' : s;
  };
  const lines = [headers.map(esc).join(',')];
  for(const obj of arr) lines.push(headers.map(h=>esc(obj[h])).join(','));
  return lines.join('\n');
}
