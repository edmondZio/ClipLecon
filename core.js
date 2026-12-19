/* ClipLeçon — logique partagée, aucune dépendance réseau */
(function(root) {
  'use strict';
  const KEY = 'digiclasse_entries_v1';
  const SETTINGS = 'digiclasse_settings_v1';
  const DIGIVIEW_HOME = 'https://ladigitale.dev/digiview/#/';
  function newId() {
    if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64; bytes[8] = (bytes[8] & 63) | 128;
    const hex = Array.from(bytes, b => b.toString(16).padStart(2,'0')).join('');
    return hex.slice(0,8)+'-'+hex.slice(8,12)+'-'+hex.slice(12,16)+'-'+hex.slice(16,20)+'-'+hex.slice(20);
  }
  function isId(s) { return /^[a-zA-Z0-9_-]{11}$/.test(s || ''); }
  function seconds(value) {
    if (typeof value === 'number') return Number.isSafeInteger(Math.floor(value)) && value >= 0 ? Math.floor(value) : null;
    const s = String(value ?? '').trim();
    if (s === '') return 0;
    if (/^\d+(?:\.\d+)?$/.test(s)) { const n=Math.floor(Number(s));return Number.isSafeInteger(n)?n:null; }
    if (/^\d{1,3}:\d{1,2}(?::\d{1,2})?$/.test(s)) {
      const p = s.split(':').map(Number);
      if (p.slice(1).some(x => x >= 60)) return null;
      return p.reduce((sum,x) => sum * 60 + x, 0);
    }
    const re = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/i;
    const m = s.match(re);
    if (m && m[0] && /[hms]/i.test(s)) {const n=Number(m[1]||0)*3600+Number(m[2]||0)*60+Number(m[3]||0);return Number.isSafeInteger(n)?n:null;}
    return null;
  }
  function fmt(sec) {
    sec = Math.max(0, Math.floor(Number(sec) || 0));
    const h = Math.floor(sec/3600), m = Math.floor((sec%3600)/60), s = sec%60;
    return h ? `${h}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}` : `${m}:${String(s).padStart(2,'0')}`;
  }
  function readUrl(raw) {
    const trimmed = String(raw || '').trim();
    if (!trimmed || trimmed.length > 4096) return null;
    let url;
    try { url = new URL(trimmed); } catch { return null; }
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    const host = url.hostname.toLowerCase();
    const path = url.pathname.split('/').filter(Boolean);
    // URL d'intégration directe du lecteur officiel (sans création de fiche serveur).
    if (host === 'ladigitale.dev' && url.pathname === '/digiview/inc/video.php') {
      const id = url.searchParams.get('videoId');
      const start = seconds(url.searchParams.get('debut') || '0');
      const end = seconds(url.searchParams.get('fin') || '0');
      if (isId(id) && start !== null && end !== null && end > start) {
        return {kind:'digiviewDirect', id, start, end, url:officialPlayerUrl(id,start,end)};
      }
    }
    if (host === 'ladigitale.dev' && url.pathname.replace(/\/$/, '') === '/digiview' && /^#\/v\/[a-zA-Z0-9_-]+\/?$/.test(url.hash)) {
      return {kind:'digiview', url:`https://ladigitale.dev/digiview/${url.hash}`};
    }
    let id = null;
    const youtubeHosts = ['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com','www.youtube-nocookie.com','youtube-nocookie.com'];
    if (host === 'youtu.be' || host === 'www.youtu.be') id = path[0];
    else if (youtubeHosts.includes(host)) {
      if (path[0] === 'watch') id = url.searchParams.get('v');
      else if (['embed','shorts','live','v'].includes(path[0])) id = path[1];
    }
    if (!isId(id)) return null;
    const start = seconds(url.searchParams.get('t') || url.searchParams.get('start') || '0');
    return {kind:'youtube', id, start: start === null ? 0 : start, url:`https://www.youtube.com/watch?v=${id}`};
  }
  function youtubeUrl(id,start=0) {
    if (!isId(id)) throw new Error('Identifiant YouTube incorrect');
    return `https://www.youtube.com/watch?v=${id}${start>0 ? '&t='+Math.floor(start)+'s' : ''}`;
  }
  function embedUrl(id,start=0,end=null) {
    if (!isId(id)) throw new Error('Identifiant YouTube incorrect');
    const p = new URLSearchParams({rel:'0', playsinline:'1', iv_load_policy:'3'});
    if (start > 0) p.set('start',String(Math.floor(start)));
    if (end !== null && end > start) p.set('end',String(Math.floor(end)));
    return `https://www.youtube-nocookie.com/embed/${id}?${p.toString()}`;
  }
  // Paramétrage de l'iframe de lecture OFFICIELLE Digiview (inc/video.php).
  // Le code original est fourni par l'utilisateur : inc/video.php -> iframe
  // YouTube nocookie + commandes, masques et limites de lecture.
  // URL partageable construite localement, sans création d'une fiche distante.
  function officialPlayerUrl(id, start, end) {
    if (!isId(id)) throw new Error('Identifiant YouTube incorrect.');
    if (!Number.isSafeInteger(start) || start < 0 || !Number.isSafeInteger(end) || end <= start) {
      throw new Error('Le lecteur Digiview nécessite une fin précise supérieure au début.');
    }
    const params = new URLSearchParams({
      videoId: id, debut: String(start), fin: String(end), largeur: '16', hauteur: '9'
    });
    return `https://ladigitale.dev/digiview/inc/video.php?${params.toString()}`;
  }
  function validDigiview(raw) {
    const result = readUrl(raw);
    return result?.kind === 'digiview' ? result.url : '';
  }
  function normalizedEntry(raw) {
    if (!raw || typeof raw !== 'object' || !isId(raw.videoId)) return null;
    const start=seconds(raw.start), hasEnd=raw.end !== '' && raw.end != null, end=hasEnd ? seconds(raw.end) : null;
    if (start === null || (hasEnd && (end === null || end <= start))) return null;
    const clipTitle = String(raw.title || 'Vidéo sans titre').trim().slice(0,180) || 'Vidéo sans titre';
    return {
      id: typeof raw.id === 'string' && /^[a-z0-9-]{8,80}$/i.test(raw.id) ? raw.id : newId(),
      videoId: raw.videoId, title: clipTitle,
      description: String(raw.description||'').slice(0,2000),
      subject: String(raw.subject||'').trim().slice(0,80),
      start, end,
      digiviewUrl: validDigiview(raw.digiviewUrl),
      favorite: Boolean(raw.favorite),
      createdAt: Number.isFinite(raw.createdAt) && raw.createdAt > 0 ? raw.createdAt : Date.now(),
      updatedAt: Number.isFinite(raw.updatedAt) && raw.updatedAt > 0 ? raw.updatedAt : Date.now()
    };
  }
  function getEntries() { return new Promise(resolve => chrome.storage.local.get([KEY], v => resolve(Array.isArray(v[KEY]) ? v[KEY].map(normalizedEntry).filter(Boolean) : []))); }
  async function setEntries(entries) {
    if (!Array.isArray(entries)) throw new Error('Format de bibliothèque incorrect');
    const filtered=entries.map(normalizedEntry).filter(Boolean);
    if (filtered.length > 1500) throw new Error('Limite : 1 500 extraits');
    await chrome.storage.local.set({[KEY]:filtered});
    return filtered;
  }
  async function getSettings() { const data=await chrome.storage.local.get([SETTINGS]); return data[SETTINGS] || {}; }
  async function setSettings(data) { await chrome.storage.local.set({[SETTINGS]:data}); }
  root.DigiCore = {KEY, SETTINGS, DIGIVIEW_HOME, isId, newId, seconds, fmt, readUrl, youtubeUrl, embedUrl, officialPlayerUrl, validDigiview, normalizedEntry, getEntries, setEntries, getSettings, setSettings};
})(globalThis);
