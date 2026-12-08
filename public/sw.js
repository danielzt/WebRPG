// Service worker mínimo: o Samsung Internet e Chromes antigos só oferecem "Instalar app" com um.
// Não guarda nada em cache (o jogo sempre vem do servidor); sem conexão, a página avisa em vez de dar erro do navegador.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).catch(() => new Response(
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body style="background:#2A1A10;color:#FFF4DC;font:18px sans-serif;text-align:center;padding:40px">Castelo Lume precisa de internet. Confira a conexão e tente de novo.',
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } })));
});
