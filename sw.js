// sw.js — deixa o app funcionando 100% sem internet.
// A CADA PUBLICAÇÃO: suba VERSAO (senão o celular continua com os arquivos antigos)
// e, se criou arquivo novo, acrescente em ARQUIVOS.

const VERSAO = 'v0.13.0';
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
  'js/icones.js',
  'js/ajuda.js',
  'js/pdf.js',
  'js/agenda.js',
  'js/lucro.js',
  'js/material.js',
  'js/pix.js',
  'js/qr.js',
  'js/documentos.js',
  'js/compartilhar.js',
  'js/exemplo.js',
  'js/obrigacoes.js',
  'js/lembretes.js',
  'js/backup.js',
  'js/financas.js',
  'js/clientes.js',
  'js/extenso.js',
  'js/fotos.js',
  'js/extra.js',
  'js/imagem.js',
  'js/zip.js',
  'js/exemplo-fotos.js',
  'js/gastar.js',
  'js/reserva.js',
  'js/graficos.js',
  'js/tema.js',
  'js/telas/inicio.js',
  'js/telas/mais.js',
  'js/telas/agenda.js',
  'js/telas/lucro.js',
  'js/telas/material.js',
  'js/telas/pix.js',
  'js/telas/clientes.js',
  'js/telas/recibo.js',
  'js/telas/fotos.js',
  'js/telas/extra.js',
  'js/telas/gastar.js',
  'js/telas/reserva.js',
  'js/telas/copia-fotos.js',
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
  'js/telas/obrigacoes.js',
  'js/telas/nota.js',
  'js/telas/guias.js',
  'js/telas/backup.js',
  'js/telas/virar-me.js',
  'js/telas/financas.js',
  'js/telas/contas.js',
  'js/telas/dividas.js',
  'js/telas/impostos.js',
  'js/telas/aprender.js',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png'
];

self.addEventListener('install', (e) => {
  // cache: 'reload' = sempre do servidor; senão o navegador pode misturar arquivo velho (guardado por 10 min) com novo
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS.map(a => new Request(a, { cache: 'reload' })))));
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

// ---------- Lembretes (fase 4) ----------
// O app grava em meta 'lembretes' a agenda: [{ id, titulo, prazo, avisarDe }].
// Aqui, de tempos em tempos (Chrome com o app instalado), vê o que está para vencer e mostra um aviso.

function lerBanco() {
  return new Promise((ok) => {
    const req = indexedDB.open('coelho');
    req.onsuccess = () => ok(req.result);
    req.onerror = () => ok(null);
  });
}
function resultado(r) {
  return new Promise((ok) => { r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); });
}

async function verLembretes() {
  const db = await lerBanco();
  if (!db) return;
  if (!db.objectStoreNames.contains('meta') || !db.objectStoreNames.contains('checklist')) { db.close(); return; }
  const tx = db.transaction(['meta', 'checklist'], 'readonly');
  const meta = await resultado(tx.objectStore('meta').get('lembretes'));
  const feitos = await resultado(tx.objectStore('checklist').getAllKeys());
  if (!meta || !meta.ativo || !Array.isArray(meta.agenda)) { db.close(); return; }
  const agora = new Date();
  const hoje = new Date(agora.getTime() - agora.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  if (meta.ultimoAviso === hoje) { db.close(); return; }
  const pendentes = meta.agenda.filter(a => !(feitos || []).includes(a.id) && a.avisarDe <= hoje);
  if (!pendentes.length) { db.close(); return; }
  const br = (iso) => iso.split('-').reverse().join('/');
  const primeiro = pendentes[0];
  const corpo = pendentes.length === 1
    ? `${primeiro.titulo}: ${primeiro.prazo < hoje ? 'venceu em' : 'até'} ${br(primeiro.prazo)}.`
    : `${pendentes.length} coisas para fazer. A primeira: ${primeiro.titulo} (${br(primeiro.prazo)}).`;
  await self.registration.showNotification('Obrigações do MEI', {
    body: corpo, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'obrigacoes', data: { url: './#/obrigacoes' }
  });
  const tx2 = db.transaction('meta', 'readwrite');
  tx2.objectStore('meta').put({ ...meta, ultimoAviso: hoje });
  await new Promise(ok => { tx2.oncomplete = ok; tx2.onerror = ok; });
  db.close();
}

self.addEventListener('periodicsync', (e) => {
  if (e.tag === 'lembretes') e.waitUntil(verLembretes());
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || './', self.registration.scope).href;
  e.waitUntil((async () => {
    const abertas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of abertas) { if ('focus' in c) { await c.navigate(url).catch(() => {}); return c.focus(); } }
    return self.clients.openWindow(url);
  })());
});
