// Deixa o app instalável e faz a "casca" abrir mesmo com a internet fraca.
// Para os arquivos do site, tenta a rede primeiro (uma versão nova aparece na hora) e usa a cópia guardada se falhar.
// A API nunca é guardada: cadastro, aulas e progresso têm que ir sempre ao servidor.
const VERSAO = 'af-v6-integrada-1';

// Se um destes arquivos não existir, o service worker nem instala. O teste site.test.js confere isso.
const BASICO = ['./', 'index.html', 'styles.css', 'icons.js', 'api.js', 'app.js', 'aulas.js', 'busca.js', 'golpe.js', 'ajuda.js', 'conta.js', 'novidades.js', 'manifest.json', 'icons/icon-192.png'];

const ehApi = caminho =>
  caminho === '/saude' || caminho === '/aulas' || caminho === '/progresso' ||
  caminho.startsWith('/auth/') || caminho.startsWith('/ia/') || caminho.startsWith('/aulas/'); // "/aulas.js" é arquivo do site, não entra aqui

self.addEventListener('install', evento => {
  evento.waitUntil(caches.open(VERSAO).then(cache => cache.addAll(BASICO)));
  self.skipWaiting();
});

self.addEventListener('activate', evento => {
  evento.waitUntil(
    caches.keys()
      .then(nomes => Promise.all(nomes.filter(nome => nome !== VERSAO).map(nome => caches.delete(nome))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', evento => {
  const { request } = evento;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || ehApi(url.pathname)) return;

  evento.respondWith(
    fetch(request)
      .then(resposta => {
        if (resposta.ok) {
          const copia = resposta.clone();
          caches.open(VERSAO).then(cache => cache.put(request, copia));
        }
        return resposta;
      })
      .catch(async () => (await caches.match(request)) || new Response('Sem conexão', { status: 503 })),
  );
});
