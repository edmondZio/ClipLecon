/* ClipLeçon 1.8.0 — lecture locale des métadonnées YouTube, sans API tierce. */
(function(root){
  'use strict';
  async function infos(id,preferredTab=null){
    if(!DigiCore.isId(id))return null;
    const tabs=await chrome.tabs.query({url:['https://www.youtube.com/*','https://m.youtube.com/*']});
    const matching=tabs.filter(t=>DigiCore.readUrl(t.url)?.id===id);
    matching.sort((a,b)=>Number(b.id===preferredTab)-Number(a.id===preferredTab)||Number(b.active)-Number(a.active));
    for(const tab of matching){
      let r;
      try{r=await chrome.tabs.sendMessage(tab.id,{type:'GET_VIDEO_DETAILS'});}
      catch{continue;}
      if(r?.id!==id||!Number.isSafeInteger(r.duration)||r.duration<=0)continue;
      return {duration:r.duration,title:String(tab.title||'').replace(/\s*[-–—]\s*YouTube\s*$/i,'').slice(0,180)};
    }
    return null;
  }
  root.YouTubeLocal={infos};
})(globalThis);
