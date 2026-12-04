const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');

const SERVER = path.join(__dirname, '..', 'server.js');

function portaLivre() {
  return new Promise(resolve => {
    const s = net.createServer().listen(0, () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
  });
}

// Sobe uma cópia do servidor com um arquivo de dados só para o teste.
async function subirServidor(dadosIniciais) {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'af-'));
  const arquivo = path.join(pasta, 'dados.json');
  if (dadosIniciais) fs.writeFileSync(arquivo, JSON.stringify(dadosIniciais));

  const porta = await portaLivre();
  const processo = spawn(process.execPath, [SERVER], {
    env: { ...process.env, PORT: String(porta), DATA_FILE: arquivo },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  await new Promise((resolve, reject) => {
    processo.stdout.on('data', texto => String(texto).includes('no ar') && resolve());
    processo.on('exit', codigo => reject(new Error(`servidor saiu com código ${codigo}`)));
  });

  const url = `http://localhost:${porta}`;
  return {
    url,
    arquivo,
    porta,
    lerDados: () => JSON.parse(fs.readFileSync(arquivo, 'utf8')),
    parar: () => {
      processo.removeAllListeners('exit');
      processo.kill();
      fs.rmSync(pasta, { recursive: true, force: true });
    },
    async chamar(metodo, caminho, corpo, token) {
      const resposta = await fetch(url + caminho, {
        method: metodo,
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: corpo ? JSON.stringify(corpo) : undefined,
      });
      return { status: resposta.status, json: await resposta.json().catch(() => null), resposta };
    },
  };
}

let s;
before(async () => { s = await subirServidor(); });
after(() => s.parar());

const maria = { nome: 'Maria Souza', telefone: '(79) 99999-0001', pin: '1234' };

test('cadastro cria a conta e já devolve a sessão', async () => {
  const { status, json } = await s.chamar('POST', '/auth/cadastrar', maria);
  assert.equal(status, 201);
  assert.equal(json.usuario.nome, 'Maria Souza');
  assert.ok(json.token);
});

test('o arquivo de dados não guarda o PIN nem o token em texto puro', async () => {
  const { json } = await s.chamar('POST', '/auth/cadastrar', { nome: 'Rita', telefone: '79999990010', pin: '4321' });
  const texto = fs.readFileSync(s.arquivo, 'utf8');
  assert.ok(!texto.includes('"4321"'));
  assert.ok(!texto.includes(json.token));
});

test('cadastro recusa dados ruins, com mensagem que dá para entender', async () => {
  for (const corpo of [
    { nome: '', telefone: '79999990002', pin: '1234' },
    { nome: 'Ana', telefone: '99999', pin: '1234' },
    { nome: 'Ana', telefone: '79999990002', pin: '12' },
    { nome: 'Ana', telefone: '79999990002', pin: 'abcd' },
  ]) {
    const { status, json } = await s.chamar('POST', '/auth/cadastrar', corpo);
    assert.equal(status, 400, JSON.stringify(corpo));
    assert.ok(json.erro.length > 10);
  }
});

test('o mesmo telefone não cadastra duas vezes, mesmo escrito de outro jeito', async () => {
  const { status } = await s.chamar('POST', '/auth/cadastrar', { ...maria, telefone: '+55 79 99999-0001' });
  assert.equal(status, 409);
});

test('login: PIN certo entra, PIN errado não', async () => {
  const bom = await s.chamar('POST', '/auth/entrar', { telefone: '79999990001', pin: '1234' });
  assert.equal(bom.status, 200);
  const ruim = await s.chamar('POST', '/auth/entrar', { telefone: '79999990001', pin: '0000' });
  assert.equal(ruim.status, 401);
  const inexistente = await s.chamar('POST', '/auth/entrar', { telefone: '79999990099', pin: '1234' });
  assert.equal(inexistente.status, 401);
  assert.equal(inexistente.json.erro, ruim.json.erro); // não revela quem tem cadastro
});

test('depois de 5 erros de PIN a conta espera, mesmo com o PIN certo', async () => {
  await s.chamar('POST', '/auth/cadastrar', { nome: 'Lia', telefone: '79999990003', pin: '1111' });
  for (let i = 0; i < 5; i++) {
    const { status } = await s.chamar('POST', '/auth/entrar', { telefone: '79999990003', pin: '9999' });
    assert.equal(status, 401);
  }
  const { status, json } = await s.chamar('POST', '/auth/entrar', { telefone: '79999990003', pin: '1111' });
  assert.equal(status, 429);
  assert.match(json.erro, /Espere \d+ minutos?/);
});

test('progresso exige login e guarda o passo de cada aula', async () => {
  assert.equal((await s.chamar('GET', '/progresso')).status, 401);

  const { json: { token } } = await s.chamar('POST', '/auth/cadastrar', { nome: 'Ivo', telefone: '79999990004', pin: '2222' });
  assert.equal((await s.chamar('POST', '/progresso', { aulaId: 'whatsapp-1', passo: 3 }, token)).status, 200);
  const { json } = await s.chamar('GET', '/progresso', null, token);
  assert.deepEqual(json, { 'whatsapp-1': { passo: 3, concluida: false } });
});

test('progresso recusa aula que não existe e passo fora da aula', async () => {
  const { json: { token } } = await s.chamar('POST', '/auth/cadastrar', { nome: 'Bia', telefone: '79999990005', pin: '3333' });
  assert.equal((await s.chamar('POST', '/progresso', { aulaId: 'nao-existe', passo: 0 }, token)).status, 404);
  assert.equal((await s.chamar('POST', '/progresso', { aulaId: 'whatsapp-1', passo: 99 }, token)).status, 400);
  assert.equal((await s.chamar('POST', '/progresso', { aulaId: 'whatsapp-1', passo: -1 }, token)).status, 400);
  assert.equal((await s.chamar('POST', '/progresso', { aulaId: 'whatsapp-1', passo: 'dois' }, token)).status, 400);
});

test('aula concluída continua concluída quando a pessoa volta para rever', async () => {
  const { json: { token } } = await s.chamar('POST', '/auth/cadastrar', { nome: 'Teo', telefone: '79999990006', pin: '4444' });
  const ultimo = (await s.chamar('GET', '/aulas')).json.find(a => a.id === 'whatsapp-1').totalPassos - 1;
  await s.chamar('POST', '/progresso', { aulaId: 'whatsapp-1', passo: ultimo, concluida: true }, token);
  await s.chamar('POST', '/progresso', { aulaId: 'whatsapp-1', passo: 2, concluida: false }, token);
  const { json } = await s.chamar('GET', '/progresso', null, token);
  assert.equal(json['whatsapp-1'].concluida, true);
  assert.equal(json['whatsapp-1'].passo, 2);
});

test('sair invalida a sessão', async () => {
  const { json: { token } } = await s.chamar('POST', '/auth/cadastrar', { nome: 'Gil', telefone: '79999990007', pin: '5555' });
  assert.equal((await s.chamar('GET', '/progresso', null, token)).status, 200);
  assert.equal((await s.chamar('POST', '/auth/sair', null, token)).status, 200);
  assert.equal((await s.chamar('GET', '/progresso', null, token)).status, 401);
});

test('sessões muito antigas são recusadas e removidas', async () => {
  const velho = await subirServidor({
    usuarios: [{ id: 'u1', nome: 'Antigo', telefone: '79999990008', pin: 'x:y' }],
    sessoes: [{ token: require('node:crypto').createHash('sha256').update('abc').digest('hex'), usuarioId: 'u1', criadaEm: Date.now() - 90 * 86400000 }],
    progresso: [],
  });
  try {
    assert.equal(velho.lerDados().sessoes.length, 0); // limpa ao iniciar
    assert.equal((await velho.chamar('GET', '/progresso', null, 'abc')).status, 401);
  } finally {
    velho.parar();
  }
});

test('lista e detalhe das aulas', async () => {
  const { json: lista } = await s.chamar('GET', '/aulas');
  assert.equal(lista.length, require('../../frontend/aulas.js').length);
  assert.ok(lista.every(a => a.titulo && a.resumo && a.totalPassos > 3));
  assert.equal((await s.chamar('GET', '/aulas/whatsapp-1')).json.passos.at(-1).tipo, 'fim');
  assert.equal((await s.chamar('GET', '/aulas/nao-existe')).status, 404);
});

test('o site é servido, mas nada fora da pasta frontend', async () => {
  const pagina = await fetch(s.url + '/');
  assert.equal(pagina.status, 200);
  assert.match(await pagina.text(), /Aprenda Fácil/);
  assert.match(pagina.headers.get('content-security-policy'), /default-src 'self'/);

  // fetch normaliza "../", então este pedido é montado à mão
  const status = caminho => new Promise((resolve, reject) => {
    http.get({ host: 'localhost', port: s.porta, path: caminho }, r => { r.resume(); resolve(r.statusCode); }).on('error', reject);
  });
  assert.equal(await status('/..%2fbackend%2fserver.js'), 404);
  assert.equal(await status('/%2e%2e/backend/db.js'), 404);
  assert.equal(await status('/images/whatsapp/.gitkeep'), 404);
  assert.equal(await status('/%E0%A4%A'), 400);
});

test('o navegador reaproveita arquivos que não mudaram (ETag)', async () => {
  const primeira = await fetch(s.url + '/styles.css');
  const etag = primeira.headers.get('etag');
  assert.ok(etag);
  const segunda = await fetch(s.url + '/styles.css', { headers: { 'If-None-Match': etag } });
  assert.equal(segunda.status, 304);
});

test('corpo que não é JSON dá erro claro, não derruba o servidor', async () => {
  const resposta = await fetch(s.url + '/auth/entrar', { method: 'POST', body: '{quebrado' });
  assert.equal(resposta.status, 400);
  assert.equal((await fetch(s.url + '/saude')).status, 200);
});
