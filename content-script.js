/* ClipLeçon v1.8.0 — panneau d'extrait persistant, sur demande uniquement.
 * La fenêtre native d'extension Edge se ferme dès qu'on redonne le focus à YouTube.
 * Ce panneau dans la page n'est pas une fenêtre popup et reste ouvert pendant la navigation dans la vidéo.
 */
(() => {
  'use strict';
  // Retirer le bouton d'injection des versions antérieures si encore présent dans la page.
  document.getElementById('digiclasse-quick-launch')?.remove();
  // Masquer aussi l'ancien bouton si un script v1.5 encore actif tente de le recréer.
  if(!document.getElementById('digiclasse-hide-old-launch')) {
    const style=document.createElement('style');style.id='digiclasse-hide-old-launch';
    style.textContent='#digiclasse-quick-launch{display:none!important}';
    (document.head||document.documentElement).append(style);
  }
  if (globalThis.__digiclasseContentV16) return;
  globalThis.__digiclasseContentV16 = true;

  const C = globalThis.DigiCore;
  let host = null, ui = null, currentId = null, endWasManuallyEdited = false;
  let watchedVideo=null;
  let poll = null, selectedUrl = '', svgSource = '', busy = false;
  const el = id => ui?.getElementById(id);
  const onYoutube = () => /^(www\.|m\.)?youtube\.com$/.test(location.hostname);
  const pageVideo = () => onYoutube() && !document.querySelector('.ad-showing') ?
    (document.querySelector('video.html5-main-video') || document.querySelector('video')) : null;
  const videoDuration = () => {
    const d = pageVideo()?.duration;
    return Number.isFinite(d) && d > 0 ? Math.floor(d) : null;
  };
  const videoPosition = () => {
    const t = pageVideo()?.currentTime;
    return Number.isFinite(t) && t >= 0 ? Math.floor(t) : null;
  };
  const pageId = () => {
    const parsed = C?.readUrl(location.href);
    return parsed?.kind === 'youtube' ? parsed.id : null;
  };
  function notify(message, error=false) {
    if (!el('status')) return;
    el('status').textContent = message;
    el('status').classList.toggle('error', error);
  }
  function clearResult(){
    selectedUrl = ''; svgSource = '';
    if (el('result')) el('result').hidden = true;
    if (el('qr')) el('qr').replaceChildren();
  }
  function chooseDuration() {
    if (!ui || !el('end')) return;
    const dur = videoDuration();
    if (dur && (!endWasManuallyEdited || !el('end').value.trim())) {
      const desired = C.fmt(dur);
      if (el('end').value !== desired) {
        el('end').value = desired;
        clearResult();
      }
      el('durationHint').textContent = 'Fin préremplie : durée de la vidéo ('+desired+'). Modifiable.';
    } else if (!dur && !el('end').value.trim()) {
      el('durationHint').textContent = 'Durée non encore disponible : attendez le chargement ou saisissez la fin.';
    }
  }
  function closePanel() {
    if(watchedVideo){watchedVideo.removeEventListener('loadedmetadata',chooseDuration);watchedVideo.removeEventListener('durationchange',chooseDuration);watchedVideo=null;}
    if (poll) clearInterval(poll);
    poll = null;
    host?.remove();host=null;ui=null;currentId=null;selectedUrl='';svgSource='';busy=false;
  }
  function qrDraw(url) {
    const qr = LocalQR.create(url), modules=qr.getModuleCount(),pad=4,full=modules+pad*2;
    const ns='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(ns,'svg');
    svg.setAttribute('xmlns',ns);svg.setAttribute('viewBox',`0 0 ${full} ${full}`);
    svg.setAttribute('role','img');svg.setAttribute('aria-label','QR code du lien Digiview');
    svg.setAttribute('shape-rendering','crispEdges');
    const bg=document.createElementNS(ns,'rect');bg.setAttribute('width',full);bg.setAttribute('height',full);bg.setAttribute('fill','#fff');svg.append(bg);
    const path=document.createElementNS(ns,'path');let d='';
    for(let y=0;y<modules;y++)for(let x=0;x<modules;){
      if(!qr.isDark(y,x)){x++;continue;}
      let x2=x+1;while(x2<modules&&qr.isDark(y,x2))x2++;
      d+=`M${x+pad} ${y+pad}h${x2-x}v1h-${x2-x}z`;x=x2;
    }
    path.setAttribute('d',d);path.setAttribute('fill','#142c28');svg.append(path);
    el('qr').replaceChildren(svg);
    svgSource=new XMLSerializer().serializeToString(svg);
  }
  async function save(s,url) {
    // Même clé et même format que la bibliothèque v1.5 : aucune migration requise.
    const entries=await C.getEntries();
    const existing=entries.find(e=>e.videoId===s.id&&e.start===s.start&&e.end===s.end&&e.title===s.title);
    const n=C.normalizedEntry({videoId:s.id,title:s.title,description:existing?.description||'',subject:existing?.subject||'',start:s.start,end:s.end,
      digiviewUrl:existing?.digiviewUrl||'',favorite:existing?.favorite||false,id:existing?.id||C.newId(),createdAt:existing?.createdAt||Date.now(),updatedAt:Date.now()});
    await C.setEntries([n,...entries.filter(e=>e.id!==n.id)]);
  }
  async function generate() {
    if(busy)return;
    clearResult();
    const a=C.seconds(el('start').value), b=C.seconds(el('end').value),
      id=pageId(),title=el('title').value.trim().slice(0,180)||'Vidéo YouTube';
    if (!id || id!==currentId) return notify('La vidéo a changé. Ouvrez à nouveau ClipLeçon.', true);
    if (a===null || b===null || !el('end').value.trim()) return notify('Saisissez un début et une fin valides.',true);
    if (b<=a) return notify('La fin doit être supérieure au début.',true);
    busy=true;el('generate').disabled=true;
    try {
      const url=C.officialPlayerUrl(id,a,b);
      qrDraw(url);
      selectedUrl=url;el('shareUrl').value=url;el('result').hidden=false;
      try{await save({id,title,start:a,end:b},url);notify('Lien et QR code prêts. Extrait enregistré dans la bibliothèque.');}
      catch(e){notify('Lien et QR code prêts, mais bibliothèque non enregistrée : '+e.message,true);}
    }catch(e){notify('Erreur de création : '+e.message,true);}
    finally{busy=false;el('generate').disabled=false;}
  }
  async function copyLink() {
    if(!selectedUrl)return;
    try{await navigator.clipboard.writeText(selectedUrl);notify('Lien copié.');}
    catch {
      const ta=el('shareUrl');ta.focus();ta.select();
      // Secours pour les restrictions du presse-papiers dans un script de contenu.
      try {if(document.execCommand('copy')){notify('Lien copié.');return;}}catch{}
      notify('Copiez le lien sélectionné avec Ctrl+C.',true);
    }
  }
  function downloadQr() {
    if(!svgSource)return;
    const url=URL.createObjectURL(new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n',svgSource],{type:'image/svg+xml'}));
    const a=document.createElement('a');a.href=url;a.download='ClipLecon-QR.svg';a.style.display='none';
    ui.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2500);
  }
  function readTime(field) {
    const pos=videoPosition();
    if(pos===null) return notify('Position indisponible : vérifiez que la vidéo YouTube est chargée et non en publicité.',true);
    el(field).value=C.fmt(pos);
    if(field==='end')endWasManuallyEdited=true;
    clearResult();notify((field==='start'?'Début':'Fin')+' fixé à '+C.fmt(pos)+'.');
  }
  const STYLES=`
    *{box-sizing:border-box}button,input,textarea{font:inherit}button{cursor:pointer}button:disabled{opacity:.5;cursor:wait}
    .panel{font:13px/1.4 system-ui,-apple-system,Segoe UI,sans-serif;color:#173b32;background:#f8fbf9;border:1px solid #a8d6c9;
      border-radius:14px;box-shadow:0 14px 45px #0007,0 1px 4px #0003;max-height:calc(100vh - 38px);overflow-y:auto}
    .handle{padding:11px 12px;background:#23456c;color:white;display:flex;align-items:center;gap:9px;border-radius:13px 13px 0 0;cursor:grab;user-select:none}
    .handle:active{cursor:grabbing}.mark{display:grid;place-items:center;background:white;color:#23456c;font-weight:900;width:29px;height:29px;border-radius:9px}
    .headcopy{flex:1}.headcopy strong{display:block;font-size:14px}.headcopy small{display:block;opacity:.93;font-size:10.5px}
    .headbutton{border:1px solid #9ccfc2;background:#ffffff22;color:white;border-radius:7px;width:27px;height:27px;font-size:18px;line-height:1}
    .body{padding:13px}.title-label{display:block;font-size:11px;font-weight:750;margin-bottom:5px}.title{width:100%;border:1px solid #c7ded4;border-radius:8px;padding:8px;color:#183b32;background:white;font-size:12px}
    .time-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:11px}.time-grid label{display:block;font-size:11px;font-weight:700;margin-bottom:5px}
    .input-row{display:flex;gap:4px}.time{min-width:0;width:100%;padding:9px;border:1px solid #cadfd5;border-radius:8px;background:white}
    .clock{width:35px;flex-shrink:0;background:#e4f3ed;border:1px solid #c7ded4;border-radius:8px;font-size:18px}
    .hint{color:#53786c;font-size:10.5px;margin:7px 0}.generate{width:100%;border:0;border-radius:9px;background:#23456c;color:#fff;font-weight:800;padding:11px;margin-top:8px;font-size:12px}
    .status{margin:7px 0 0;color:#176b54;font-size:11px;overflow-wrap:anywhere}.status.error{color:#a63429}
    .result{border:1px solid #b8dbcd;border-radius:10px;background:#e9f7f0;margin-top:10px;padding:10px}
    .result-inner{display:flex;gap:8px}.qr{background:white;padding:4px;border-radius:8px;flex:0 0 auto;align-self:flex-start}.qr svg{width:122px;height:122px;display:block}
    .right{flex:1;min-width:0}.right textarea{resize:none;width:100%;min-height:65px;border:1px solid #cadfd5;border-radius:6px;background:white;padding:6px;font-size:10px;color:#244d40;overflow-wrap:anywhere}
    .actions{display:flex;gap:5px;flex-wrap:wrap;margin-top:6px}.actions button,.actions a{border:1px solid #b9d8cd;background:white;color:#215a4c;border-radius:7px;padding:6px 8px;font-weight:750;font-size:11px;text-decoration:none}
    .actions a{display:inline-block}.notes{font-size:10px;color:#587469;margin:9px 0 0}
    button:focus-visible,input:focus-visible,textarea:focus-visible,a:focus-visible{outline:3px solid #efbc67;outline-offset:2px}
    :host([data-collapsed]) .body{display:none}:host([data-collapsed]) .handle{border-radius:13px}
    [hidden]{display:none!important}
  `;
  const MARKUP=`<div class="panel" role="dialog" aria-label="ClipLeçon — préparer un extrait" aria-modal="false">
    <div class="handle" id="handle"><span class="mark">▶</span><span class="headcopy"><strong>ClipLeçon · Extrait</strong><small>Reste ouvert pendant la lecture YouTube · déplaçable</small></span>
      <button class="headbutton" type="button" id="collapse" title="Réduire / développer" aria-label="Réduire">−</button>
      <button class="headbutton" type="button" id="close" title="Fermer ClipLeçon" aria-label="Fermer">×</button></div>
    <div class="body"><label class="title-label" for="title">Titre (bibliothèque locale)</label><input class="title" id="title" maxlength="180" type="text">
      <div class="time-grid"><div><label for="start">Début</label><div class="input-row"><input id="start" class="time" inputmode="numeric" value="0:00"><button id="startHere" class="clock" type="button" title="Choisir la position de lecture comme début">◷</button></div></div>
      <div><label for="end">Fin</label><div class="input-row"><input id="end" class="time" inputmode="numeric" placeholder="Fin de la vidéo"><button id="endHere" class="clock" type="button" title="Choisir la position de lecture comme fin">◷</button></div></div></div>
      <p class="hint" id="durationHint">Lecture de la durée…</p>
      <button id="generate" class="generate" type="button">Générer le lien et le QR code</button><p id="status" class="status" role="status" aria-live="polite">Avancez la vidéo, puis cliquez sur l'horloge de fin.</p>
      <div id="result" class="result" hidden><strong>Prêt à partager</strong><div class="result-inner"><div id="qr" class="qr"></div><div class="right">
        <textarea id="shareUrl" aria-label="Lien public Digiview" readonly spellcheck="false"></textarea><div class="actions">
        <button type="button" id="copy">Copier</button><a id="test" target="_blank" rel="noopener noreferrer">Tester</a>
        <button type="button" id="download">QR SVG</button></div></div></div>
        <p class="notes">Lecture via Digiview, sans fiche enregistrée sur le serveur.</p></div>
    </div></div>`;
  function setupDrag() {
    const handle=el('handle');let dragging=false,x=0,y=0,x0=0,y0=0;
    handle.addEventListener('pointerdown',event=>{
      if(event.target.closest('button')||event.button!==0)return;
      const rect=host.getBoundingClientRect();dragging=true;x=event.clientX;y=event.clientY;x0=rect.left;y0=rect.top;
      handle.setPointerCapture(event.pointerId);
    });
    handle.addEventListener('pointermove',event=>{
      if(!dragging)return;
      const w=host.getBoundingClientRect().width,h=host.getBoundingClientRect().height;
      host.style.right='auto';host.style.left=Math.max(0,Math.min(window.innerWidth-w,x0+event.clientX-x))+'px';
      host.style.top=Math.max(0,Math.min(window.innerHeight-Math.min(65,h),y0+event.clientY-y))+'px';
    });
    handle.addEventListener('pointerup',()=>{dragging=false;});
    handle.addEventListener('pointercancel',()=>{dragging=false;});
  }
  function showPanel(data={}) {
    const id=pageId();
    if(!onYoutube()||!id||data.id&&data.id!==id)return {ok:false,error:'Ouvrez une vidéo YouTube valide.'};
    if(host&&host.isConnected&&currentId===id){host.removeAttribute('data-collapsed');return {ok:true,alreadyOpen:true};}
    closePanel();currentId=id;endWasManuallyEdited=false;
    host=document.createElement('div');host.id='digiclasse-extrait-panel';
    host.style.cssText='position:fixed;top:80px;right:18px;width:min(370px,calc(100vw - 20px));z-index:2147483645;direction:ltr;';
    ui=host.attachShadow({mode:'open'});
    const style=document.createElement('style');style.textContent=STYLES;ui.append(style);
    const wrapper=document.createElement('div');wrapper.innerHTML=MARKUP;ui.append(...wrapper.childNodes);
    (document.body||document.documentElement).append(host);
    const sourceTitle=String(data.title||document.title||'').replace(/\s*[-–—]\s*YouTube\s*$/i,'').slice(0,180);
    el('title').value=sourceTitle;
    el('start').value=String(data.start??C.fmt(C.readUrl(location.href)?.start||0));
    if(data.end!=null&&String(data.end).trim()){
      el('end').value=String(data.end);endWasManuallyEdited=true;
    }
    if(!endWasManuallyEdited)chooseDuration();
    el('startHere').addEventListener('click',()=>readTime('start'));
    el('endHere').addEventListener('click',()=>readTime('end'));
    el('start').addEventListener('input',clearResult);
    el('end').addEventListener('input',()=>{endWasManuallyEdited=true;clearResult();});
    el('title').addEventListener('input',clearResult);
    el('generate').addEventListener('click',async()=>{await generate();if(selectedUrl)el('test').href=selectedUrl;});
    el('copy').addEventListener('click',copyLink);el('download').addEventListener('click',downloadQr);
    el('close').addEventListener('click',closePanel);
    el('collapse').addEventListener('click',()=>{
      const collapsed=host.toggleAttribute('data-collapsed');el('collapse').textContent=collapsed?'▢':'−';
    });
    setupDrag();
    const vid=pageVideo();
    if(vid){watchedVideo=vid;vid.addEventListener('loadedmetadata',chooseDuration);vid.addEventListener('durationchange',chooseDuration);}
    poll=setInterval(()=>{if(!host?.isConnected){closePanel();return;}if(pageId()!==currentId){closePanel();return;}
      chooseDuration();
    },1200);
    return {ok:true};
  }
  chrome.runtime.onMessage.addListener((msg,_sender,sendResponse)=>{
    if(msg?.type==='GET_VIDEO_TIME'){const t=videoPosition();sendResponse(t!==null?{seconds:t}:null);return;}
    if(msg?.type==='GET_VIDEO_DETAILS'){sendResponse({id:pageId(),duration:videoDuration(),seconds:videoPosition()});return;}
    if(msg?.type==='OPEN_FLOATING_EDITOR') {try{sendResponse(showPanel(msg));}catch(e){sendResponse({ok:false,error:String(e.message||e)});}return;}
  });
  document.addEventListener('yt-navigate-finish',()=>{if(host&&pageId()!==currentId)closePanel();});
})();
