'use strict';
const $ = id => document.getElementById(id);
const Core = DigiCore;
let entries = [], currentId = null, currentVideoId = '', lastCaptured = null, qrSvg = null, loadedUrl = '';
function message(s, error=false) { const x=$('formStatus'); x.textContent=s; x.classList.toggle('error',error); }
function sourceMessage(s,error=false) { const x=$('sourceInfo');x.textContent=s;x.classList.toggle('error',error); }
function external(url) { chrome.tabs.create({url}); }
function currentUrl() { return currentVideoId ? Core.youtubeUrl(currentVideoId) : ''; }
function dataFromForm() {
  if (!Core.isId(currentVideoId)) throw new Error('Chargez une vidéo YouTube valide.');
  const start=Core.seconds($('start').value), end=$('end').value.trim()===''?null:Core.seconds($('end').value);
  if(start===null) throw new Error('Le début doit être un temps valide (ex. 1:30).');
  if($('end').value.trim()!=='' && (end===null || end<=start)) throw new Error('La fin doit être strictement supérieure au début.');
  const rawDigiview=$('digiviewUrl').value.trim();
  if(rawDigiview && !Core.validDigiview(rawDigiview)) throw new Error('Le lien Digiview doit être un lien vidéo généré du type https://ladigitale.dev/digiview/#/v/…');
  return {videoId:currentVideoId,title:$('title').value.trim()||'Vidéo YouTube',description:$('description').value.trim(),subject:$('subject').value.trim(),start,end,digiviewUrl:rawDigiview?Core.validDigiview(rawDigiview):'',favorite:$('favorite').checked};
}
function drawPreview() {
  // Pas d'iframe youtube-nocookie.com sur chrome-extension:// : error 153 (Referer absent).
  const p = $('videoPreview'); p.replaceChildren();
  if (!currentVideoId) {
    const placeholder=document.createElement('div');placeholder.className='preview-placeholder';
    placeholder.textContent='Chargez une vidéo pour préparer son aperçu.';p.append(placeholder);
    $('previewInfo').textContent='Aucun lecteur YouTube direct n’est chargé depuis Edge.';
    return;
  }
  const cover = document.createElement('img'); cover.className='preview-cover';
  cover.src=`https://i.ytimg.com/vi/${currentVideoId}/hqdefault.jpg`;
  cover.alt='Vignette de la vidéo sélectionnée'; cover.referrerPolicy='no-referrer';
  const overlay=document.createElement('div');overlay.className='preview-overlay';
  const icon=document.createElement('span');icon.className='preview-play';icon.textContent='▶';
  const title=document.createElement('span');title.textContent='Aperçu sur le lecteur Digiview';
  overlay.append(icon,title);p.append(cover,overlay);
  $('previewInfo').textContent='Vignette de prévisualisation. Cliquez sur « Aperçu Digiview » pour charger le lecteur officiel.';
}
async function previewDigiview() {
  if (!Core.isId(currentVideoId)) return message('Chargez d’abord une vidéo YouTube.',true);
  try {
    const a=await formWithEnd();
    const url=Core.officialPlayerUrl(a.videoId,a.start,a.end);
    const p=$('videoPreview');p.replaceChildren();
    const frame=document.createElement('iframe');frame.title='Lecteur officiel Digiview';
    frame.src=url;frame.referrerPolicy='strict-origin-when-cross-origin';
    frame.allow='autoplay; picture-in-picture; fullscreen';frame.allowFullscreen=true;
    p.append(frame);
    $('previewInfo').textContent='Lecteur officiel Digiview. Si l’intégration est bloquée, cliquez sur « Lecteur Digiview » pour l’ouvrir sur le site officiel.';
    message('Aperçu chargé depuis ladigitale.dev (confirmation YouTube éventuelle).');
  } catch(e) {message(e.message,true);drawPreview();}
}
function makeQR(url) {
  qrSvg=null;$('qrTarget').replaceChildren();
  if(!url){const msg=document.createElement('span');msg.className='small muted';msg.textContent='Aucun lien';$('qrTarget').append(msg);return;}
  try{
    const qr=LocalQR.create(url), count=qr.getModuleCount(), margin=4, size=count+margin*2;
    const ns='http://www.w3.org/2000/svg';const s=document.createElementNS(ns,'svg');s.setAttribute('xmlns',ns);s.setAttribute('viewBox',`0 0 ${size} ${size}`);s.setAttribute('shape-rendering','crispEdges');s.setAttribute('class','qr-svg');s.setAttribute('role','img');s.setAttribute('aria-label','Code QR du lien sélectionné');
    const bg=document.createElementNS(ns,'rect');bg.setAttribute('width',size);bg.setAttribute('height',size);bg.setAttribute('fill','#fff');s.append(bg);
    const path=document.createElementNS(ns,'path');let pathData='';
    for(let y=0;y<count;y++){let x=0;while(x<count){if(!qr.isDark(y,x)){x++;continue;}let x2=x+1;while(x2<count && qr.isDark(y,x2))x2++;pathData+=`M${x+margin} ${y+margin}h${x2-x}v1h-${x2-x}z`;x=x2;}}
    path.setAttribute('d',pathData);path.setAttribute('fill','#142926');s.append(path);$('qrTarget').append(s);qrSvg=s;
  }catch(err){const d=document.createElement('p');d.className='small muted';d.textContent='QR non disponible : lien trop long.';$('qrTarget').append(d);}
}
function updateShare() {
  let info;
  try {info=dataFromForm();} catch{info=null;}
  const dv=info?.digiviewUrl||'';
  let link='';
  let isDigiview=false;
  if(dv){link=dv;isDigiview=true;$('shareBadge').textContent='Lien Digiview officiel';$('shareBadge').className='badge ok';$('qrLabel').textContent='Lien de fiche officielle Digiview, créée et hébergée par le service.';}
  else if(info && info.end!==null){
    link=Core.officialPlayerUrl(info.videoId,info.start,info.end);
    isDigiview=true;$('shareBadge').textContent='Lecteur Digiview direct';$('shareBadge').className='badge ok';
    $('qrLabel').textContent='Le QR code ouvre directement le lecteur public Digiview configuré pour cet extrait. Ce lien ne crée aucune fiche sur le serveur et dépend de la disponibilité de son lecteur public.';
  }
  else if(currentVideoId){$('shareBadge').textContent='Fin à renseigner';$('shareBadge').className='badge';$('qrLabel').textContent='Indiquez une fin valide pour obtenir un lien Digiview.';}
  else{$('shareBadge').textContent='Aucun extrait';$('shareBadge').className='badge neutral';$('qrLabel').textContent='Sélectionnez une vidéo pour obtenir son lien.';}
  $('shareUrl').textContent=link;
  $('presentBtn').disabled=!isDigiview;$('copyBtn').disabled=!link;$('copyShare').disabled=!link;$('downloadQR').disabled=!link;
  makeQR(link);
}
function resetForm() {
  infoSerial++;currentId=null;currentVideoId='';loadedUrl='';lastCaptured=null;
  $('sourceUrl').value='';$('title').value='';$('description').value='';$('subject').value='';$('start').value='0:00';$('end').value='';$('digiviewUrl').value='';$('favorite').checked=false;
  $('editorState').textContent='Nouveau';$('editorState').className='badge neutral';$('duplicateBtn').disabled=true;$('deleteBtn').disabled=true;
  $('setStart').disabled=true;$('setEnd').disabled=true;
  sourceMessage('');message('');updateShare();drawPreview();renderEntries();
}
let infoSerial=0;
async function fetchVideoInfo(videoId,{quiet=false}={}){
 const serial=++infoSerial;
 if(!quiet)sourceMessage('Recherche de la durée dans les onglets YouTube ouverts…');
 let info=null;
 try{info=await YouTubeLocal.infos(videoId);}catch{}
 if(currentVideoId!==videoId||serial!==infoSerial)return null;
 if(info){
   if(info.title&&(!$('title').value.trim()||$('title').value==='Vidéo '+videoId))$('title').value=info.title;
   const start=Core.seconds($('start').value);
   if(!$('end').value.trim()&&start!==null&&info.duration>start)$('end').value=Core.fmt(info.duration);
   if(!quiet)sourceMessage('Durée détectée localement : '+Core.fmt(info.duration)+'.');
 }else if(!quiet)sourceMessage('Ouvrez la même vidéo sur YouTube pour détecter sa durée, ou saisissez la fin.');
 updateShare();
 return info;
}
async function formWithEnd(){
 let data=dataFromForm();
 if(data.end===null){
   const id=data.videoId;await fetchVideoInfo(id,{quiet:true});
   data=dataFromForm();if(data.videoId!==id)throw new Error('La sélection vidéo a changé.');
 }
 if(data.end===null)throw new Error('Indiquez la fin de la vidéo (ex. 5:30) ou ouvrez-la dans un onglet YouTube.');
 return data;
}
function fromYoutube(raw) {
 const parsed=Core.readUrl(raw);
 if (!parsed){sourceMessage('Lien YouTube non reconnu. Utilisez l’adresse de la vidéo.',true);return false;}
 if(parsed.kind==='digiview'){
   $('digiviewUrl').value=parsed.url;sourceMessage('Lien Digiview détecté. Chargez également la vidéo YouTube d’origine pour enregistrer la fiche.');updateShare();return true;
 }
 if(parsed.kind==='digiviewDirect'){
   infoSerial++;if(currentVideoId!==parsed.id){currentId=null;$('digiviewUrl').value='';$('title').value='';$('description').value='';$('subject').value='';$('favorite').checked=false;$('duplicateBtn').disabled=true;$('deleteBtn').disabled=true;$('editorState').textContent='Nouveau';}
   currentVideoId=parsed.id;loadedUrl=Core.youtubeUrl(parsed.id);
   $('sourceUrl').value=loadedUrl;$('start').value=Core.fmt(parsed.start);$('end').value=Core.fmt(parsed.end);
   if(!currentId && !$('title').value.trim())$('title').value='Vidéo '+parsed.id;
   sourceMessage('Lien direct Digiview chargé. Les temps de début et de fin ont été récupérés.');
   updateShare();drawPreview();return true;
 }
 if(currentVideoId&&currentVideoId!==parsed.id){resetForm();}
 currentVideoId=parsed.id;loadedUrl=parsed.url;$('sourceUrl').value=Core.youtubeUrl(parsed.id);
 if(!currentId){$('start').value=Core.fmt(parsed.start||0);if(!$('title').value.trim())$('title').value='Vidéo '+parsed.id;}
 sourceMessage('Vidéo '+parsed.id+' reconnue. Vous pouvez fixer son extrait.');
 updateShare();drawPreview();fetchVideoInfo(parsed.id);return true;
}
function loadEntry(id){
 const e=entries.find(x=>x.id===id);if(!e)return;
 infoSerial++;currentId=e.id;currentVideoId=e.videoId;loadedUrl=Core.youtubeUrl(e.videoId);lastCaptured=null;
 $('sourceUrl').value=loadedUrl;$('title').value=e.title;$('description').value=e.description;$('subject').value=e.subject;$('start').value=Core.fmt(e.start);$('end').value=e.end===null?'':Core.fmt(e.end);$('digiviewUrl').value=e.digiviewUrl||'';$('favorite').checked=e.favorite;
 $('editorState').textContent='Modification';$('editorState').className='badge';$('duplicateBtn').disabled=false;$('deleteBtn').disabled=false;$('setStart').disabled=true;$('setEnd').disabled=true;
 sourceMessage('Fiche chargée : '+e.videoId);message('');updateShare();drawPreview();renderEntries();window.scrollTo({top:0,behavior:'smooth'});
}
async function save(){
 try{
   const data=dataFromForm();const now=Date.now();const existing=entries.find(x=>x.id===currentId);
   const e=Core.normalizedEntry({...data,id:existing?.id||Core.newId(),createdAt:existing?.createdAt||now,updatedAt:now});
   if(!e)throw new Error('Fiche incorrecte.');
   entries=existing?entries.map(x=>x.id===currentId?e:x):[e,...entries];
   entries=await Core.setEntries(entries);currentId=e.id;
   $('editorState').textContent='Enregistré';$('editorState').className='badge ok';$('duplicateBtn').disabled=false;$('deleteBtn').disabled=false;
   message('Extrait enregistré localement.');updateShare();renderEntries();
 }catch(err){message(err.message,true);}
}
// Supprime une seule fiche locale, y compris depuis une carte non sélectionnée.
// Les liens directs Digiview déjà partagés sont indépendants du stockage local.
async function removeEntry(id){
 const entry=entries.find(x=>x.id===id);
 if(!entry)return;
 if(!confirm(`Supprimer la fiche « ${entry.title} » de la bibliothèque locale ?\n\nLes liens Digiview déjà partagés ne sont pas supprimés par cette action.`))return;
 try{
   const updated=await Core.setEntries(entries.filter(x=>x.id!==id));
   entries=updated;
   if(currentId===id){resetForm();}
   else {renderEntries();}
   message('Fiche supprimée de la bibliothèque locale.');
 }catch(err){
   message('Suppression impossible : '+(err?.message||String(err)),true);
 }
}
async function remove(){
 if(currentId)await removeEntry(currentId);
}
async function duplicate(){
 try{const data=dataFromForm(); const e=Core.normalizedEntry({...data,title:data.title+' (copie)',id:Core.newId(),createdAt:Date.now(),updatedAt:Date.now()});entries=await Core.setEntries([e,...entries]);loadEntry(e.id);message('Copie créée et enregistrée.');}catch(err){message(err.message,true);}
}
async function favoriteCard(id){const e=entries.find(x=>x.id===id);if(!e)return;e.favorite=!e.favorite;e.updatedAt=Date.now();entries=await Core.setEntries(entries);if(id===currentId)$('favorite').checked=e.favorite;renderEntries();}
function el(type,cls,text){const x=document.createElement(type);if(cls)x.className=cls;if(text!==undefined)x.textContent=text;return x;}
function action(label,fn,cls='btn sm'){const b=el('button',cls,label);b.type='button';b.addEventListener('click',fn);return b;}
function renderEntries(){
 const search=$('search').value.toLocaleLowerCase('fr').trim(),filter=$('filter').value, sort=$('sort').value;
 const list=entries.filter(e=>{
   if(filter==='favorites'&&!e.favorite)return false;
   if(filter==='digiview'&&!e.digiviewUrl&&e.end===null)return false;
   if(filter==='notready'&&(e.digiviewUrl||e.end!==null))return false;
   return [e.title,e.description,e.subject,e.videoId].some(s=>s.toLocaleLowerCase('fr').includes(search));
 }).sort((a,b)=>sort==='title'?a.title.localeCompare(b.title,'fr'):sort==='subject'?a.subject.localeCompare(b.subject,'fr'):sort==='oldest'?a.createdAt-b.createdAt:b.updatedAt-a.updatedAt);
 $('libraryCount').textContent=entries.length+' extrait'+(entries.length>1?'s':'')+' · '+list.length+' affiché'+(list.length>1?'s':'');
 const root=$('entries');root.replaceChildren();
 if(!list.length){root.append(el('div','empty',entries.length?'Aucun extrait ne correspond à vos filtres.':'Votre bibliothèque est vide. Collez un lien YouTube pour créer votre premier extrait.'));return;}
 for(const e of list){
   const card=el('article','entry'+(currentId===e.id?' selected':''));
   const top=el('div','entry-top');
   const img=el('img','entry-image');img.src=`https://i.ytimg.com/vi/${e.videoId}/mqdefault.jpg`;img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';
   const content=el('div');const h=el('h3','entry-title',e.title);const desc=el('p','entry-desc',e.description.slice(0,90)||(e.subject||'Aucune description'));
   const meta=el('div','entry-meta');meta.append(el('span','tag',e.subject||'Sans catégorie'),el('span','',Core.fmt(e.start)+(e.end===null?' → fin':' – '+Core.fmt(e.end))));
   if(e.digiviewUrl||e.end!==null)meta.append(el('span','badge ok','Digiview'));
   content.append(h,desc,meta);top.append(img,content);
   const actions=el('div','entry-actions');actions.append(action('✎ Modifier',()=>loadEntry(e.id)),action(e.favorite?'★ Favori':'☆ Favori',()=>favoriteCard(e.id)),action('▶ Lire',()=>{loadEntry(e.id);playDigiview();}),action(e.digiviewUrl||e.end!==null?'↗ Lien':'↗ YouTube',()=>external(e.digiviewUrl||(e.end!==null?Core.officialPlayerUrl(e.videoId,e.start,e.end):Core.youtubeUrl(e.videoId,e.start)))),action('🗑 Supprimer',()=>removeEntry(e.id),'btn sm danger'));
   card.append(top,actions);root.append(card);
 }
}
async function playDigiview() {
  if (!Core.isId(currentVideoId)) return message('Chargez d’abord une vidéo YouTube.',true);
  const officialUrl=Core.validDigiview($('digiviewUrl').value.trim());
  if (officialUrl) {external(officialUrl);return;}
  try {
    const data=await formWithEnd();
    // Important : la page Digiview doit être la page TOP LEVEL, pas une iframe
    // depuis chrome-extension://. Elle fournit ainsi un Referer HTTPS valide à YouTube.
    external(Core.officialPlayerUrl(data.videoId,data.start,data.end));
    message('Lecteur ouvert sur le site Digiview dans un nouvel onglet.');
  } catch(e) {message(e.message,true);}
}
function shareLink(){
 const dv=Core.validDigiview($('digiviewUrl').value.trim());if(dv)return dv;
 if(!currentVideoId)return '';
 const start=Core.seconds($('start').value),end=$('end').value.trim()===''?null:Core.seconds($('end').value);
 if(start!==null && end!==null && end>start)return Core.officialPlayerUrl(currentVideoId,start,end);
 return '';
}
async function copyLink(){const url=shareLink();if(!url)return message('Aucun lien à copier.',true);try{await navigator.clipboard.writeText(url);message(url.includes('/digiview/')?'Lien de lecture Digiview copié.':'Lien YouTube copié (publicités possibles).');}catch{message('Copie impossible ; sélectionnez le lien affiché.',true);}}
async function official(){
 if(!currentVideoId){message('Chargez d’abord une vidéo YouTube.',true);return;}
 try{await navigator.clipboard.writeText(Core.youtubeUrl(currentVideoId));message('Lien YouTube copié. Collez-le dans Digiview pour créer une fiche si nécessaire, puis reportez ici son lien.');}
 catch{message('Digiview va s’ouvrir. Copiez votre URL YouTube depuis le champ.',false);}
 external(Core.DIGIVIEW_HOME);
}
function exportJson(){
 const content={application:'ClipLeçon',formatVersion:1,exportedAt:new Date().toISOString(),entries};
 const blob=new Blob([JSON.stringify(content,null,2)],{type:'application/json'});downloadBlob(blob,'ClipLecon-sauvegarde-'+new Date().toISOString().slice(0,10)+'.json');message('Sauvegarde JSON exportée.');
}
function downloadBlob(blob,name){const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);}
async function importJson(file){
 if(!file)return;
 if(file.size>4_000_000)return message('Fichier trop volumineux (4 Mo maximum).',true);
 try{
  const raw=JSON.parse(await file.text());if(!['ClipLeçon','ClipLecon','DigiViewExt','DigiClasse'].includes(raw.application)||raw.formatVersion!==1||!Array.isArray(raw.entries))throw new Error('Ce fichier n’est pas une sauvegarde ClipLeçon, DigiViewExt ou DigiClasse v1.');
  if(raw.entries.length>1500)throw new Error('La sauvegarde contient trop de fiches.');
  const incoming=raw.entries.map(Core.normalizedEntry).filter(Boolean);
  if(incoming.length!==raw.entries.length)throw new Error('Certaines fiches sont incorrectes : importation annulée.');
  if(!confirm(`Importer ${incoming.length} fiche(s) ? Les identifiants déjà présents seront remplacés ; les autres fiches seront conservées.`))return;
  const byId=new Map(entries.map(e=>[e.id,e]));incoming.forEach(e=>byId.set(e.id,e));
  if(byId.size>1500)throw new Error('La bibliothèque dépasserait 1 500 fiches.');
  entries=await Core.setEntries([...byId.values()]);renderEntries();message(`${incoming.length} fiche(s) importée(s).`);
 }catch(err){message('Importation impossible : '+err.message,true);}
 finally{$('importFile').value='';}
}
async function captureTime(){
 try{
  const tabs=await chrome.tabs.query({url:['https://www.youtube.com/*','https://m.youtube.com/*']});
  const matching=tabs.filter(t=>Core.readUrl(t.url)?.id===currentVideoId);
  if(!matching.length)throw new Error('Ouvrez la même vidéo dans un onglet YouTube pour récupérer sa position.');
  matching.sort((a,b)=>Number(Boolean(b.active))-Number(Boolean(a.active)));
  const resp=await chrome.tabs.sendMessage(matching[0].id,{type:'GET_VIDEO_TIME'});
  if(!resp || !Number.isFinite(resp.seconds))throw new Error('La vidéo YouTube doit être chargée et visible.');
  lastCaptured=Math.floor(resp.seconds);$('setStart').disabled=false;$('setEnd').disabled=false;message('Position récupérée : '+Core.fmt(lastCaptured)+'. Choisissez « Début ici » ou « Fin ici ».');
 }catch(err){message(err.message||'Position indisponible. Rechargez la page YouTube.',true);}
}

// Présentation uniquement : les champs cachés restent dans le DOM et sont
// conservés à l'enregistrement, à l'import et à l'export (sans migration).
async function setViewMode(mode, persist=false) {
  const simple = mode !== 'complete';
  document.body.classList.toggle('simple-mode', simple);
  const toggle = $('modeToggle');
  toggle.textContent = simple ? '⚙ Mode complet' : '↙ Mode épuré';
  toggle.setAttribute('aria-pressed', String(!simple));
  toggle.setAttribute('title', simple ? 'Afficher toutes les options' : 'Masquer les options secondaires');
  if(persist) {
    try {
      const settings = await Core.getSettings();
      await Core.setSettings({...settings, uiMode:simple?'simple':'complete'});
    }catch(e) {message('Préférence d’affichage non enregistrée : '+e.message,true);}
  }
}
async function initViewMode(){
  try {const settings=await Core.getSettings();await setViewMode(settings.uiMode==='complete'?'complete':'simple');}
  catch {await setViewMode('simple');}
}

function bind(){
 $('modeToggle').addEventListener('click',()=>setViewMode(document.body.classList.contains('simple-mode')?'complete':'simple',true));
 $('libraryJump').addEventListener('click',()=>document.querySelector('.library').scrollIntoView({behavior:'smooth',block:'start'}));
 $('loadBtn').addEventListener('click',()=>fromYoutube($('sourceUrl').value));
 $('sourceUrl').addEventListener('keydown',e=>{if(e.key==='Enter'){$('loadBtn').click();e.preventDefault();}});
 $('saveBtn').addEventListener('click',save);$('newBtn').addEventListener('click',resetForm);$('deleteBtn').addEventListener('click',remove);$('duplicateBtn').addEventListener('click',duplicate);
 $('previewBtn').addEventListener('click',previewDigiview);$('digiviewPlayerBtn').addEventListener('click',playDigiview);$('presentBtn').addEventListener('click',()=>{const u=shareLink();if(u.includes('ladigitale.dev/digiview/'))external(u);else message('Renseignez une fin ou créez un lien Digiview officiel.',true);});
 $('createDigiviewBtn').addEventListener('click',official);$('copyBtn').addEventListener('click',copyLink);$('copyShare').addEventListener('click',copyLink);
 $('downloadQR').addEventListener('click',()=>{if(!qrSvg)return message('Aucun QR à enregistrer.',true);const svg=new XMLSerializer().serializeToString(qrSvg);downloadBlob(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}),'ClipLecon-QR.svg');});
 $('exportBtn').addEventListener('click',exportJson);$('importBtn').addEventListener('click',()=>$('importFile').click());$('importFile').addEventListener('change',e=>importJson(e.target.files[0]));
 for(const name of ['search','filter','sort'])$(''+name).addEventListener(name==='search'?'input':'change',renderEntries);
 for(const name of ['start','end','digiviewUrl'])$(name).addEventListener('change',()=>{updateShare();});
 $('captureTime').addEventListener('click',captureTime);
 $('setStart').addEventListener('click',()=>{if(lastCaptured!==null){$('start').value=Core.fmt(lastCaptured);updateShare();message('Début défini à '+Core.fmt(lastCaptured));}});
 $('setEnd').addEventListener('click',()=>{if(lastCaptured!==null){$('end').value=Core.fmt(lastCaptured);updateShare();message('Fin définie à '+Core.fmt(lastCaptured));}});
}
async function init(){
 bind();
 await initViewMode();
 try{entries=await Core.getEntries();}catch(err){message('Stockage local inaccessible : '+err.message,true);}
 resetForm();
 const incoming=new URL(location.href).searchParams.get('url');
 if(incoming){const suppliedTitle=new URL(location.href).searchParams.get('title');if(suppliedTitle)$('title').value=suppliedTitle.slice(0,180);fromYoutube(incoming);}
}
init();
