// Roda em segundo plano, só para mostrar avisos. Não guarda páginas nem dados.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(d.titulo || 'The Woods', { body: d.texto || '', icon: 'icone192.png', badge: 'selo.png', lang: 'pt-BR', data: { rota: d.rota } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const rota = /^#\/[\w/]*$/.test(e.notification.data?.rota) ? e.notification.data.rota : '#/hoje';
  e.waitUntil((async () => {
    const abertas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const tela = abertas.find((c) => c.url.startsWith(self.registration.scope));
    if (!tela) return self.clients.openWindow(`${self.registration.scope}${rota}`);
    tela.postMessage({ rota });
    return tela.focus();
  })());
});
