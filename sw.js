/* MAJESTOSO · service worker
   - deixa o site instalável como app
   - guarda uma cópia das telas para abrir mesmo com internet ruim (sempre tenta a rede primeiro)
   - recebe as notificações (push) e abre o site no lugar certo ao tocar */
const CACHE = 'majestoso-v14';
const BASE = ['./', 'index.html', 'styles.css', 'app.js', 'up.js', 'config.js', 'logo.svg', 'manifest.webmanifest', 'icons/i192.png', 'icons/i512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// só arquivos do próprio site; banco de dados (Supabase) e fontes passam direto
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('.m4a')) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { texto: e.data && e.data.text() }; }
  const titulo = d.titulo || 'MAJESTOSO';
  const mostrar = self.registration.showNotification(titulo, {
    body: d.texto || '',
    icon: 'icons/i192.png',
    tag: d.tag || undefined,
    renotify: !!d.tag,
    vibrate: d.guerra ? [300, 120, 300, 120, 600] : [200, 80, 200],
    requireInteraction: !!d.guerra,
    data: { url: d.url || '#/avisos' },
  });
  e.waitUntil(mostrar.then(() => recibo(d.envio, true, ''), x => recibo(d.envio, false, String(x && x.message || x))));
});

// recibo de entrega: o aparelho avisa o banco que a notificação chegou (e se conseguiu mostrar).
// Usa só a chave pública do site; o banco só aceita aparelho cadastrado.
const NUVEM = 'https://yflaautspmxslivcclbf.supabase.co', CHAVE = 'sb_publishable_MnFUQO7l-xA8btCL-dCwWA_PnkreFvr';
async function recibo(envio, mostrou, erro) {
  try {
    const s = await self.registration.pushManager.getSubscription();
    if (!s) return;
    const permissao = self.Notification ? self.Notification.permission : '?';
    await fetch(NUVEM + '/rest/v1/rpc/push_recibo', {
      method: 'POST',
      headers: { apikey: CHAVE, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ep: s.endpoint, envio: envio || '', mostrou, permissao, erro }),
    });
  } catch (x) {}
}

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const alvo = new URL('./' + (e.notification.data && e.notification.data.url || ''), self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    const w = ws.find(x => x.url.startsWith(self.registration.scope));
    if (w) { w.navigate(alvo).catch(() => {}); return w.focus(); }
    return self.clients.openWindow(alvo);
  }));
});
