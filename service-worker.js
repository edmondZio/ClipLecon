'use strict';
const HOME='workspace.html';
function openWorkspace(url='', title='') {
  const params=new URLSearchParams();
  if(url)params.set('url',url.slice(0,4096));
  if(title)params.set('title',title.slice(0,180));
  const target=chrome.runtime.getURL(HOME)+(params.toString()?'?'+params:'');
  return chrome.tabs.create({url:target});
}
function setupMenu() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({id:'digiclasse_page',title:'Préparer cette vidéo dans ClipLeçon',contexts:['page'],documentUrlPatterns:['*://www.youtube.com/*','*://m.youtube.com/*','*://youtu.be/*']});
    chrome.contextMenus.create({id:'digiclasse_link',title:'Préparer ce lien dans ClipLeçon',contexts:['link'],targetUrlPatterns:['*://www.youtube.com/*','*://m.youtube.com/*','*://youtu.be/*','https://ladigitale.dev/digiview/*']});
  });
}
chrome.runtime.onInstalled.addListener(setupMenu);
chrome.contextMenus.onClicked.addListener(info => {
  if (info.menuItemId === 'digiclasse_page') openWorkspace(info.pageUrl || '');
  if (info.menuItemId === 'digiclasse_link') openWorkspace(info.linkUrl || '');
});
chrome.runtime.onMessage.addListener((msg,sender) => {
  if (msg?.type === 'OPEN_WORKSPACE' && sender.tab?.url && /^https:\/\/(www|m)\.youtube\.com\//.test(sender.tab.url)) openWorkspace(sender.tab.url, String(msg.title||sender.tab.title||'').replace(/\s*-\s*YouTube\s*$/i,''));
});
chrome.commands.onCommand.addListener(cmd => { if (cmd === 'open-workspace') openWorkspace(); });
