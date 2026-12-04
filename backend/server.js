// Servidor do Aprenda Fácil: entrega o site (pasta frontend) e a API no mesmo endereço.
// Não usa nenhum pacote de fora, só o que já vem com o Node (22.13 ou mais novo).
require('./env');

const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const { rotas, ErroHttp, usuarioDoToken, limparSessoesVencidas } = require('./api');

const PORTA = Number(process.env.PORT) || 3333;
const PASTA_DO_SITE = path.join(__dirname, '..', 'frontend');
const LIMITE_DO_CORPO = 100 * 1024;

// O app não usa cookies (o login vai no cabeçalho Authorization), então liberar qualquer origem
// não expõe ninguém. Para aceitar só o seu site, defina FRONTEND_ORIGIN no .env.
const ORIGEM_PERMITIDA = process.env.FRONTEND_ORIGIN || '*';

const POLITICA_DE_CONTEUDO = "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'";

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function responderJson(res, status, objeto) {
  const texto = JSON.stringify(objeto);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(texto),
    'Cache-Control': 'no-store',
  });
  res.end(texto);
}

function responderTexto(res, status, texto) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(texto);
}

function lerCorpo(req, limite = LIMITE_DO_CORPO) {
  return new Promise((resolve, reject) => {
    const partes = [];
    let tamanho = 0;
    let grande = false;

    req.on('data', parte => {
      tamanho += parte.length;
      if (tamanho > limite) grande = true;
      else partes.push(parte);
    });
    req.on('end', () => {
      if (grande) return reject(new ErroHttp(413, 'Pedido grande demais.'));
      if (!partes.length) return resolve({});
      try {
        const json = JSON.parse(Buffer.concat(partes).toString('utf8'));
        resolve(json && typeof json === 'object' && !Array.isArray(json) ? json : {});
      } catch {
        reject(new ErroHttp(400, 'Pedido inválido.'));
      }
    });
    req.on('error', reject);
  });
}

function acharRota(metodo, caminho) {
  for (const rota of rotas) {
    if (rota.metodo !== metodo) continue;
    if (typeof rota.caminho === 'string') {
      if (rota.caminho === caminho) return { rota, params: [] };
    } else {
      const achou = rota.caminho.exec(caminho);
      if (achou) return { rota, params: achou.slice(1) };
    }
  }
  return null;
}

async function executarRota({ rota, params }, req, res) {
  let token = null;
  let usuarioId = null;

  if (rota.exigeLogin) {
    const cabecalho = req.headers.authorization || '';
    token = cabecalho.startsWith('Bearer ') ? cabecalho.slice(7) : null;
    usuarioId = token ? usuarioDoToken(token) : null;
    if (!usuarioId) throw new ErroHttp(401, 'Sua sessão terminou. Entre de novo.');
  }

  const corpo = req.method === 'POST' ? await lerCorpo(req, rota.limite) : {};
  const { status, corpo: resposta } = await rota.tratar({ corpo, params, token, usuarioId });
  responderJson(res, status, resposta);
}

const jaCompactados = new Map(); // etag -> gzip. O etag muda quando o arquivo muda, então não fica velho.
function compactado(etag, conteudo) {
  let gz = jaCompactados.get(etag);
  if (!gz) {
    gz = zlib.gzipSync(conteudo, { level: 9 });
    if (jaCompactados.size > 200) jaCompactados.clear();
    jaCompactados.set(etag, gz);
  }
  return gz;
}

function servirArquivo(caminhoDaUrl, req, res) {
  if (caminhoDaUrl.endsWith('/')) caminhoDaUrl += 'index.html';

  const arquivo = path.join(PASTA_DO_SITE, caminhoDaUrl);
  const dentroDoSite = arquivo.startsWith(PASTA_DO_SITE + path.sep);
  const escondido = caminhoDaUrl.split('/').some(parte => parte.startsWith('.'));
  if (!dentroDoSite || escondido) return responderTexto(res, 404, 'Não encontrado');

  fs.stat(arquivo, (erroStat, info) => {
    if (erroStat || !info.isFile()) return responderTexto(res, 404, 'Não encontrado');

    const etag = `W/"${info.size}-${Math.round(info.mtimeMs)}"`;
    if (req.headers['if-none-match'] === etag) {
      res.writeHead(304, { ETag: etag });
      return res.end();
    }

    fs.readFile(arquivo, (erroLeitura, conteudo) => {
      if (erroLeitura) return responderTexto(res, 404, 'Não encontrado');
      const tipo = TIPOS[path.extname(arquivo).toLowerCase()] || 'application/octet-stream';
      // Texto (html, js, css, json, svg) viaja compactado: o site fica bem mais leve no 3G. Imagens já são compactadas.
      const compactar = /^(text\/|application\/(javascript|json))|svg/.test(tipo) && conteudo.length > 1024 && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
      const corpo = compactar ? compactado(etag, conteudo) : conteudo;
      res.writeHead(200, {
        'Content-Type': tipo,
        'Content-Length': corpo.length,
        'Cache-Control': 'no-cache', // o navegador confere o ETag; troca de imagem aparece na hora
        ETag: etag,
        Vary: 'Accept-Encoding',
        ...(compactar ? { 'Content-Encoding': 'gzip' } : {}),
      });
      res.end(req.method === 'HEAD' ? undefined : corpo);
    });
  });
}

const servidor = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Security-Policy', POLITICA_DE_CONTEUDO);
  res.setHeader('Access-Control-Allow-Origin', ORIGEM_PERMITIDA);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (ORIGEM_PERMITIDA !== '*') res.setHeader('Vary', 'Origin');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }

  let caminho;
  try {
    caminho = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    return responderJson(res, 400, { erro: 'Endereço inválido.' });
  }

  try {
    const achada = acharRota(req.method, caminho);
    if (achada) return await executarRota(achada, req, res);
    if (req.method === 'GET' || req.method === 'HEAD') return servirArquivo(caminho, req, res);
    responderJson(res, 404, { erro: 'Não encontrado.' });
  } catch (erro) {
    if (erro instanceof ErroHttp) return responderJson(res, erro.status, { erro: erro.message });
    console.error(erro);
    responderJson(res, 500, { erro: 'Algo deu errado do nosso lado. Tente de novo daqui a pouco.' });
  }
});

servidor.on('error', erro => {
  if (erro.code === 'EADDRINUSE') {
    console.error(`A porta ${PORTA} já está sendo usada por outro programa.`);
    console.error('Feche o outro programa, ou crie um arquivo .env na pasta backend com a linha PORT=3334.');
  } else {
    console.error(erro);
  }
  process.exit(1);
});

function enderecoNaRede() {
  for (const interfaces of Object.values(os.networkInterfaces())) {
    for (const i of interfaces || []) {
      if (i.family === 'IPv4' && !i.internal) return i.address;
    }
  }
  return null;
}

servidor.listen(PORTA, () => {
  console.log(`Aprenda Fácil no ar: http://localhost:${PORTA}`);
  const naRede = enderecoNaRede();
  if (naRede) console.log(`Para testar no celular (mesmo Wi-Fi): http://${naRede}:${PORTA}`);
});

limparSessoesVencidas();
setInterval(limparSessoesVencidas, 6 * 60 * 60 * 1000).unref();
