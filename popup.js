/* ClipLeçon v1.8.0 — partage direct Digiview, édition persistante des extraits sur YouTube.
   Panneau local et partage direct ; aucune publication automatique. */
'use strict';
const $=id=>document.getElementById(id);
const C=DigiCore;
const state={tabId:null,videoId:'',title:'',duration:null,sourceUrl:'',readyUrl:'',qrSvg:'',busy:false};
function choice(name){return document.querySelector(`input[name="${name}"]:checked`)?.value||'';}
function tell(s,error=false){$('status').textContent=s;$('status').classList.toggle('error',error);}
function clearResult(){state.readyUrl='';state.qrSvg='';$('result').hidden=true;$('shareUrl').value='';$('qrTarget').replaceChildren();}
function htmlEscape(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
function updateMode(){const clipped=choice('scope')==='clip';$('clipFields').hidden=!clipped;$('durationFallback').hidden=true;clearResult();}
// Le popup standard Edge se ferme lorsqu'on reprend la lecture YouTube.
// On utilise à sa place un panneau flottant injecté UNIQUEMENT à la demande.
async function openEditorOnYoutube(){
  const p=C.readUrl($('sourceUrl').value.trim());
  if(!p || p.kind!=='youtube' || typeof state.tabId!=='number')return false;
  try {
    const tab=await chrome.tabs.get(state.tabId);
    const active=C.readUrl(tab.url||'');
    if(!active || active.kind!=='youtube' || active.id!==p.id)return false;
    const payload={type:'OPEN_FLOATING_EDITOR',id:p.id,title:$('videoTitle').value.trim(),start:$('start').value.trim()||'0:00',end:$('end').value.trim()};
    let response;
    try{response=await chrome.tabs.sendMessage(state.tabId,payload);}
    catch{
      // Rechargement de la page YouTube parfois nécessaire après mise à jour de l'extension.
      // Réinjecter à la demande plutôt que laisser un bouton persistant sur YouTube.
      await chrome.scripting.executeScript({target:{tabId:state.tabId},files:['core.js','vendor/qr.js','content-script.js']});
      response=await chrome.tabs.sendMessage(state.tabId,payload);
    }
    if(!response?.ok)throw new Error(response?.error||'Le panneau YouTube n’a pas pu s’ouvrir.');
    window.close();return true;
  }catch(e){tell('Panneau dans YouTube indisponible : '+(e?.message||e)+'. Saisissez les temps ici.',true);return false;}
}
async function selectScope(){
  updateMode();
  if(choice('scope')!=='clip')return;
  // Préremplissage de la fin : durée totale si elle est disponible.
  // Le panneau sur YouTube effectue aussi cette opération directement, sans requête serveur.
  if(typeof state.tabId==='number'){
    const moved=await openEditorOnYoutube();if(moved)return;
  }
  const p=C.readUrl($('sourceUrl').value);
  if(p?.kind==='youtube'){
    const dur=await getVideoDuration(p.id);
    if(dur && !$('end').value.trim()){$('end').value=C.fmt(dur);tell('Fin préremplie avec la durée complète. Vous pouvez la modifier.');}
  }
}

function setUrl(raw,{changeTitle=true}={}){
  const p=C.readUrl(raw);
  if (!p || p.kind!=='youtube') {state.videoId='';tell('Collez l’adresse d’une vidéo YouTube valide.',true);return false;}
  const changed=p.id!==state.videoId;
  state.videoId=p.id;state.sourceUrl=p.url;
  $('videoThumb').src=`https://i.ytimg.com/vi/${p.id}/mqdefault.jpg`; $('videoThumb').hidden=false;
  if(changed){state.duration=null;$('fullDuration').value='';$('durationFallback').hidden=true;if(changeTitle){$('videoTitle').value='';state.title='';} $('end').value=''; $('start').value=C.fmt(p.start||0);}
  clearResult();tell('Vidéo détectée. Choisissez votre mode de partage.');return true;
}
async function init(){
  try {
    const tabs=await chrome.tabs.query({active:true,currentWindow:true});const tab=tabs[0];
    if(tab){state.tabId=tab.id;const p=C.readUrl(tab.url||'');if(p?.kind==='youtube'){
      $('sourceUrl').value=tab.url;setUrl(tab.url);
      state.title=String(tab.title||'').replace(/\s*[-–—]\s*YouTube\s*$/i,'').slice(0,180);$('videoTitle').value=state.title;
    }else if(p?.kind==='digiviewDirect'){
      $('sourceUrl').value=C.youtubeUrl(p.id);setUrl(C.youtubeUrl(p.id));document.querySelector('input[name="scope"][value="clip"]').checked=true;$('start').value=C.fmt(p.start);$('end').value=C.fmt(p.end);updateMode();
    }else tell('Ouvrez une vidéo YouTube ou collez son lien.');}
  } catch(e) {tell('Collez une adresse YouTube pour commencer.');}
}
function snapshot(){
  const value=$('sourceUrl').value.trim();const p=C.readUrl(value);
  if(!p || p.kind!=='youtube')throw new Error('Veuillez ouvrir une vidéo YouTube ou coller son URL.');
  if(p.id!==state.videoId){setUrl(value,{changeTitle:false});state.title=$('videoTitle').value.trim();}
  const title=$('videoTitle').value.trim().slice(0,180)||'Vidéo YouTube';
  let start=0,end=null;const clip=choice('scope')==='clip';
  if(clip){start=C.seconds($('start').value);end=C.seconds($('end').value);
    if(start===null)throw new Error('Heure de début invalide. Exemple : 1:20.');
    if($('end').value.trim()===''||end===null)throw new Error('Indiquez la fin de l’extrait. Exemple : 4:30.');
    if(end<=start)throw new Error('La fin doit être supérieure au début.');
  }
  return {id:p.id,title,clip,start,end};
}
async function currentPosition(){
 if(typeof state.tabId!=='number')throw new Error('Ouvrez la vidéo YouTube dans l’onglet actif.');
 const query=C.readUrl($('sourceUrl').value);const tab=await chrome.tabs.get(state.tabId);
 if(query?.kind!=='youtube'||C.readUrl(tab.url)?.id!==query.id)throw new Error('Ouvrez la même vidéo sur YouTube pour récupérer sa position.');
 const [data]=await chrome.scripting.executeScript({target:{tabId:state.tabId},func:()=>{
   if(!/^(www\.|m\.)?youtube\.com$/.test(location.hostname))return null;
   const video=document.querySelector('video.html5-main-video, video');
   const ad=!!document.querySelector('.ad-showing');
   return video&&!ad&&Number.isFinite(video.currentTime)?Math.floor(video.currentTime):null;
 }});
 if(!Number.isInteger(data?.result))throw new Error('Position YouTube indisponible. Saisissez le temps manuellement.');
 return data.result;
}
async function getVideoDuration(id){
 if(state.videoId===id&&Number.isSafeInteger(state.duration)&&state.duration>0)return state.duration;
 // The current content script supports watch, shorts and live URLs.
 try{
   const info=await YouTubeLocal.infos(id,state.tabId);
   if(info&&state.videoId===id){
     state.duration=info.duration;
     if(info.title&&!$('videoTitle').value.trim())$('videoTitle').value=info.title;
     return info.duration;
   }
 }catch{/* La durée peut être saisie manuellement. */}
 // Secours local pour une page déjà ouverte avant l'installation de l'extension.
 if(typeof state.tabId==='number')try{
   const tab=await chrome.tabs.get(state.tabId);
   if(C.readUrl(tab.url)?.id===id){
     const [out]=await chrome.scripting.executeScript({target:{tabId:state.tabId},func:()=>{
       if(!/^(www\.|m\.)?youtube\.com$/.test(location.hostname)||document.querySelector('.ad-showing'))return null;
       const v=document.querySelector('video.html5-main-video,video');
       return {url:location.href,duration:v&&Number.isFinite(v.duration)?Math.floor(v.duration):null};
     }});
     if(C.readUrl(out?.result?.url)?.id===id&&Number.isSafeInteger(out.result.duration)&&out.result.duration>0){
       state.duration=out.result.duration;return state.duration;
     }
   }
 }catch{}
 return null;
}

function renderQR(url){
 const qr=LocalQR.create(url),count=qr.getModuleCount(),margin=4,size=count+margin*2,ns='http://www.w3.org/2000/svg';
 const s=document.createElementNS(ns,'svg');s.setAttribute('xmlns',ns);s.setAttribute('viewBox',`0 0 ${size} ${size}`);s.setAttribute('shape-rendering','crispEdges');s.setAttribute('role','img');s.setAttribute('aria-label','Code QR du lien public');
 const bg=document.createElementNS(ns,'rect');bg.setAttribute('width',size);bg.setAttribute('height',size);bg.setAttribute('fill','#fff');s.append(bg);
 const path=document.createElementNS(ns,'path');let data='';
 for(let y=0;y<count;y++){let x=0;while(x<count){if(!qr.isDark(y,x)){x++;continue;}let x2=x+1;while(x2<count&&qr.isDark(y,x2))x2++;data+=`M${x+margin} ${y+margin}h${x2-x}v1h-${x2-x}z`;x=x2;}}
 path.setAttribute('d',data);path.setAttribute('fill','#142c28');s.append(path);
 $('qrTarget').replaceChildren(s);
 state.qrSvg=new XMLSerializer().serializeToString(s);
}
async function saveToLibrary(s,link){
 try {
   const entries=await C.getEntries();const existing=entries.find(e=>e.videoId===s.id&&e.start===s.start&&e.end===s.end&&e.title===s.title);
   const raw={videoId:s.id,title:s.title,description:existing?.description||'',subject:existing?.subject||'',start:s.start,end:s.end,digiviewUrl: /^https:\/\/ladigitale\.dev\/digiview\/#\/v\//.test(link)?link:existing?.digiviewUrl||'',favorite:existing?.favorite||false,id:existing?.id||C.newId(),createdAt:existing?.createdAt||Date.now(),updatedAt:Date.now()};
   const entry=C.normalizedEntry(raw);await C.setEntries([entry,...entries.filter(e=>e.id!==entry.id)]);
 }catch(e){tell('Lien prêt, mais non enregistré dans la bibliothèque : '+e.message,true);}
}
async function generate(){
 if(state.busy)return;clearResult();let s;
 try{s=snapshot();}catch(e){tell(e.message,true);return;}
 state.busy=true;$('generate').disabled=true;$('generate').textContent='Création du lien…';tell('Préparation du lien public…');
 try {
   let fin=s.end;
   if(!s.clip){
     tell('Vérification de la durée de la vidéo…');
     fin=await getVideoDuration(s.id);
     if(!fin){
       const manual=$('fullDuration').value.trim();
       fin=manual?C.seconds(manual):null;
       if(!Number.isSafeInteger(fin)||fin<=0){
         $('durationFallback').hidden=false;
         throw new Error('Durée indisponible : ouvre la vidéo YouTube et attends son chargement, ou indique sa durée totale.');
       }
     }
     $('durationFallback').hidden=true;
   }
   if(s.start>=fin)throw new Error('L’extrait commence après la fin de la vidéo.');
   // Seule une URL de lecture directe est créée. Aucun POST de publication.
   const link=C.officialPlayerUrl(s.id,s.start,fin);
   s.end=fin;
   renderQR(link);state.readyUrl=link;$('shareUrl').value=link;$('result').hidden=false;
   $('shareNotice').textContent='Lien direct vers le lecteur Digiview, sans fiche publiée. Les élèves n’ont pas besoin de l’extension. La lecture dépend de La Digitale et de YouTube.';
   await saveToLibrary(s,link);
   tell('Lien et QR code prêts. Vérifiez la lecture avec « Tester » avant de partager.');
 }catch(e){tell('Impossible de générer ce lien : '+(e?.message||e),true);}finally{state.busy=false;$('generate').disabled=false;$('generate').textContent='Générer le lien et le QR code';}
}
function openWorkspace(){const raw=$('sourceUrl').value.trim();const params=new URLSearchParams();if(C.readUrl(raw))params.set('url',raw);if($('videoTitle').value.trim())params.set('title',$('videoTitle').value.trim());chrome.tabs.create({url:chrome.runtime.getURL('workspace.html')+(params.toString()?'?'+params:'')});window.close();}
async function copyResult(){
 if(!state.readyUrl)return;
 try{await navigator.clipboard.writeText(state.readyUrl);tell('Lien copié dans le presse-papiers.');}
 catch{const input=$('shareUrl');input.focus();input.select();tell('Copie automatique bloquée : le lien est sélectionné. Utilisez Ctrl+C.',true);}
}
function downloadQR(){
 if(!state.qrSvg)return;
 const blob=new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n',state.qrSvg],{type:'image/svg+xml;charset=utf-8'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='ClipLecon-QR.svg';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
for(const el of document.querySelectorAll('input[name="scope"]'))el.addEventListener('change',()=>{void selectScope();});
for(const name of ['sourceUrl','videoTitle','start','end','fullDuration'])$(name).addEventListener('input',clearResult);
$('sourceUrl').addEventListener('change',()=>{const raw=$('sourceUrl').value;if(setUrl(raw)){$('videoTitle').value='';}});
$('videoThumb').addEventListener('error',()=>{$('videoThumb').hidden=true;});
$('startHere').addEventListener('click',async()=>{try{$('start').value=C.fmt(await currentPosition());clearResult();tell('Début enregistré.');}catch(e){tell(e.message,true);}});
$('endHere').addEventListener('click',async()=>{try{$('end').value=C.fmt(await currentPosition());clearResult();tell('Fin enregistrée.');}catch(e){tell(e.message,true);}});
$('generate').addEventListener('click',generate);
$('copyLink').addEventListener('click',copyResult);
$('openLink').addEventListener('click',()=>{if(state.readyUrl)chrome.tabs.create({url:state.readyUrl});});
$('downloadQr').addEventListener('click',downloadQR);
$('openSource').addEventListener('click',()=>{const p=C.readUrl($('sourceUrl').value);if(p?.kind==='youtube')chrome.tabs.create({url:C.youtubeUrl(p.id)});});
$('openAtelier').addEventListener('click',openWorkspace);
$('openLibrary').addEventListener('click',openWorkspace);
init();
