// sw.js — deixa o app funcionando 100% sem internet.
// A CADA PUBLICAÇÃO: suba VERSAO (senão o celular continua com os arquivos antigos)
// e, se criou arquivo novo, acrescente em ARQUIVOS.

const VERSAO = 'v0.3.0';
const CACHE = `coelho-${VERSAO}`;

const ARQUIVOS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'config-fiscal.js',
  'css/app.css',
  'js/app.js',
  'js/db.js',
  'js/dados.js',
  'js/calculos.js',
  'js/formato.js',
  'js/ui.js',
  'js/ajuda.js',
  'js/pdf.js',
  'js/documentos.js',
  'js/compartilhar.js',
  'js/exemplo.js',
  'js/telas/inicio.js',
  'js/telas/assistente.js',
  'js/telas/configuracoes.js',
  'js/telas/precos.js',
  'js/telas/em-breve.js',
  'js/telas/parceiro.js',
  'js/telas/orcamento.js',
  'js/telas/etapa.js',
  'js/telas/orcamentos.js',
  'js/telas/dias.js',
  'js/telas/cobrar.js',
  'js/telas/recebimentos.js',
  'js/telas/recebimento.js',
  'js/telas/relatorio.js',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)));
  // não chama skipWaiting aqui: o app mostra "Nova versão, toque para atualizar"
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const nomes = await caches.keys();
    await Promise.all(nomes.filter(n => n.startsWith('coelho-') && n !== CACHE).map(n => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => {
  if (e.data === 'atualizar') self.skipWaiting();
});

// Primeiro o que está guardado no celular; se não tiver, busca na internet.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // no computer (localhost) busca primeiro na rede, para ver as mudanças na hora
    if (location.hostname === 'localhost') {
      try { return await fetch(e.request); } catch { /* sem servidor: usa a cópia */ }
    }
    const achou = await cache.match(e.request, { ignoreSearch: true });
    if (achou) return achou;
    try {
      return await fetch(e.request);
    } catch {
      if (e.request.mode === 'navigate') return cache.match('index.html');
      throw new Error('sem internet e sem cópia guardada');
    }
  })());
});
