'use strict';
// Compatibilité des anciens favoris v1.1 : pas d'iframe YouTube imbriquée
// dans une page chrome-extension://, qui peut aboutir à l'erreur 153.
const qs = new URLSearchParams(location.search);
const videoId = qs.get('videoId') || '';
const start = DigiCore.seconds(qs.get('start') || '0');
const end = DigiCore.seconds(qs.get('end') || '');
try {
  const url = DigiCore.officialPlayerUrl(videoId, start, end);
  // L'URL officielle est affichée en haut de l'onglet; l'identité du site
  // est transmise au lecteur YouTube par le navigateur de façon ordinaire.
  location.replace(url);
} catch (error) {
  const container = document.getElementById('display');
  container.replaceChildren();
  const message = document.createElement('p');
  message.className = 'placeholder';
  message.textContent = 'Impossible d’ouvrir Digiview : ' + error.message;
  container.append(message);
  document.getElementById('error').textContent = error.message;
  document.getElementById('site').disabled = true;
}
document.getElementById('full').addEventListener('click', () => document.documentElement.requestFullscreen().catch(() => {}));
document.getElementById('reload').addEventListener('click', () => location.reload());
document.getElementById('site').addEventListener('click', () => {
  try { chrome.tabs.create({url: DigiCore.officialPlayerUrl(videoId,start,end)}); } catch {}
});
document.getElementById('close').addEventListener('click', () => window.close());
