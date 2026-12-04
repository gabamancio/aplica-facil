// A IA é testada contra um "Claude de mentira" que roda aqui mesmo: não gasta nada e não precisa de internet.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { ocultarDados } = require('../ia.js');

const SERVER = path.join(__dirname, '..', 'server.js');
const portaLivre = () => new Promise(r => { const s = net.createServer().listen(0, () => { const { port } = s.address(); s.close(() => r(port)); }); });

let falso, pedidos, respostaDoFalso;

before(async () => {
  pedidos = [];
  respostaDoFalso = () => '{"ids":[]}';
  falso = http.createServer((req, res) => {
    let corpo = '';
    req.on('data', c => (corpo += c));
    req.on('end', () => {
      pedidos.push({ cabecalhos: req.headers, corpo: JSON.parse(corpo) });
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify({ content: [{ type: 'text', text: respostaDoFalso() }] }));
    });
  });
  await new Promise(r => falso.listen(0, r));
});
after(() => falso.close());

async function servidor(ambiente) {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'af-ia-'));
  const porta = await portaLivre();
  const proc = spawn(process.execPath, [SERVER], {
    env: { ...process.env, PORT: String(porta), DATA_FILE: path.join(pasta, 'd.json'), ANTHROPIC_API_KEY: '', ...ambiente },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  await new Promise(r => proc.stdout.on('data', t => String(t).includes('no ar') && r()));
  const url = `http://localhost:${porta}`;
  const chamar = async (caminho, corpo, token) => {
    const r = await fetch(url + caminho, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(corpo) });
    return { status: r.status, json: await r.json().catch(() => null) };
  };
  const { json } = await chamar('/auth/cadastrar', { nome: 'Maria', telefone: '79999990001', pin: '1234' });
  return { chamar, token: json.token, parar: () => { proc.kill(); fs.rmSync(pasta, { recursive: true, force: true }); } };
}

const comIA = () => ({ ANTHROPIC_API_KEY: 'chave-de-teste', ANTHROPIC_BASE_URL: `http://localhost:${falso.address().port}` });

test('sem chave, a IA diz que não está ligada (e o app usa a busca por palavras)', async () => {
  const s = await servidor({});
  try {
    const r = await s.chamar('/ia/buscar', { fala: 'quero ligar no zap' }, s.token);
    assert.equal(r.status, 503);
  } finally { s.parar(); }
});

test('exige estar logado', async () => {
  const s = await servidor(comIA());
  try { assert.equal((await s.chamar('/ia/buscar', { fala: 'ligar' })).status, 401); } finally { s.parar(); }
});

test('buscar: devolve só ids de aulas que existem e manda a chave certa', async () => {
  const s = await servidor(comIA());
  try {
    pedidos.length = 0;
    respostaDoFalso = () => 'Claro! {"ids":["whatsapp-2","aula-inventada","whatsapp-2","whatsapp-3"]}';
    const r = await s.chamar('/ia/buscar', { fala: 'quero ver minha neta' }, s.token);
    assert.equal(r.status, 200);
    assert.deepEqual(r.json.ids, ['whatsapp-2', 'whatsapp-3']);
    assert.equal(pedidos[0].cabecalhos['x-api-key'], 'chave-de-teste');
    assert.match(pedidos[0].corpo.messages[0].content, /<pedido>quero ver minha neta<\/pedido>/);
  } finally { s.parar(); }
});

test('buscar: resposta sem sentido vira erro, não aula errada', async () => {
  const s = await servidor(comIA());
  try {
    respostaDoFalso = () => 'não sei responder';
    assert.equal((await s.chamar('/ia/buscar', { fala: 'ligar no zap' }, s.token)).status, 502);
  } finally { s.parar(); }
});

test('mensagem: números longos são escondidos antes de sair do servidor', async () => {
  const s = await servidor(comIA());
  try {
    pedidos.length = 0;
    respostaDoFalso = () => '{"veredito":"golpe","motivo":"Pede o código.","o_que_fazer":"Não passe."}';
    const r = await s.chamar('/ia/mensagem', { texto: 'Oi, meu CPF é 123.456.789-09 e o cartão 4111 1111 1111 1111. Me passa o código 482913' }, s.token);
    assert.equal(r.status, 200);
    assert.equal(r.json.veredito, 'golpe');
    const enviado = pedidos[0].corpo.messages[0].content;
    assert.ok(!enviado.includes('123.456') && !enviado.includes('4111'), enviado);
    assert.ok(enviado.includes('482913'), 'o código curto deve continuar, é o sinal do golpe');
  } finally { s.parar(); }
});

test('mensagem: veredito inventado vira "suspeita" e texto enorme é cortado', async () => {
  const s = await servidor(comIA());
  try {
    respostaDoFalso = () => `{"veredito":"seguro","motivo":"${'a'.repeat(2000)}","o_que_fazer":"ok"}`;
    const r = await s.chamar('/ia/mensagem', { texto: 'Parabéns, você ganhou um prêmio, clique aqui' }, s.token);
    assert.equal(r.json.veredito, 'suspeita');
    assert.ok(r.json.motivo.length <= 400);
  } finally { s.parar(); }
});

test('pedidos inválidos são recusados antes de gastar a IA', async () => {
  const s = await servidor(comIA());
  try {
    pedidos.length = 0;
    assert.equal((await s.chamar('/ia/buscar', { fala: '' }, s.token)).status, 400);
    assert.equal((await s.chamar('/ia/mensagem', { texto: 'oi' }, s.token)).status, 400);
    assert.equal((await s.chamar('/ia/mensagem', { texto: 'a'.repeat(2000) }, s.token)).status, 400);
    assert.equal(pedidos.length, 0);
  } finally { s.parar(); }
});

test('limite diário por pessoa', async () => {
  const s = await servidor({ ...comIA(), IA_LIMITE_DIA: '2' });
  try {
    respostaDoFalso = () => '{"ids":["whatsapp-2"]}';
    assert.equal((await s.chamar('/ia/buscar', { fala: 'ligar' }, s.token)).status, 200);
    assert.equal((await s.chamar('/ia/buscar', { fala: 'ligar' }, s.token)).status, 200);
    assert.equal((await s.chamar('/ia/buscar', { fala: 'ligar' }, s.token)).status, 429);
  } finally { s.parar(); }
});

test('ocultarDados', () => {
  assert.equal(ocultarDados('código 123456 e telefone 79 99999-1234'), 'código 123456 e telefone [número]');
});

test('dúvida: usa o texto do passo que está no servidor e não deixa a pergunta escapar do marcador', async () => {
  const s = await servidor(comIA());
  try {
    pedidos.length = 0;
    respostaDoFalso = () => 'O clipe é o desenho de um clipe de papel, igual ao que prende folhas.';
    const r = await s.chamar('/ia/duvida', { aulaId: 'whatsapp-5', passo: 1, pergunta: 'não achei o clipe' }, s.token);
    assert.equal(r.status, 200);
    assert.match(r.json.resposta, /clipe/);
    const enviado = pedidos[0].corpo.messages[0].content;
    assert.match(enviado, /Encoste no clipe/);
    assert.match(enviado, /<pedido>não achei o clipe<\/pedido>/);
    assert.equal((await s.chamar('/ia/duvida', { aulaId: 'nao-existe', passo: 0, pergunta: 'oi?' }, s.token)).status, 404);
    assert.equal((await s.chamar('/ia/duvida', { aulaId: 'whatsapp-5', passo: 99, pergunta: 'oi?' }, s.token)).status, 404);
  } finally { s.parar(); }
});

// Um JPEG mínimo: começa com FF D8 FF.
const FOTO = 'data:image/jpeg;base64,' + Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1]).toString('base64');

test('foto: manda a imagem como imagem, só aceita JPEG de verdade e conta por duas perguntas', async () => {
  const s = await servidor({ ...comIA(), IA_LIMITE_DIA: '4' });
  try {
    pedidos.length = 0;
    respostaDoFalso = () => 'Esta é a tela do WhatsApp. Encoste no botão verde.';
    const r = await s.chamar('/ia/foto', { imagem: FOTO, pergunta: 'como mando mensagem?' }, s.token);
    assert.equal(r.status, 200);
    const partes = pedidos[0].corpo.messages[0].content;
    assert.equal(partes[0].type, 'image');
    assert.equal(partes[0].source.media_type, 'image/jpeg');
    assert.match(partes[1].text, /<pedido>como mando mensagem\?<\/pedido>/);
    assert.equal((await s.chamar('/ia/foto', { imagem: 'data:image/png;base64,AAAA' }, s.token)).status, 400);
    assert.equal((await s.chamar('/ia/foto', { imagem: 'data:image/jpeg;base64,' + Buffer.from('isto nao é jpeg').toString('base64') }, s.token)).status, 400);
    assert.equal((await s.chamar('/ia/foto', { imagem: FOTO }, s.token)).status, 200);
    assert.equal((await s.chamar('/ia/foto', { imagem: FOTO }, s.token)).status, 429, 'duas fotos gastam as quatro perguntas do dia');
  } finally { s.parar(); }
});

test('foto grande demais é recusada', async () => {
  const s = await servidor(comIA());
  try {
    const enorme = 'data:image/jpeg;base64,' + '/9j/'.padEnd(2_100_000, 'A');
    assert.equal((await s.chamar('/ia/foto', { imagem: enorme }, s.token)).status, 413);
  } finally { s.parar(); }
});
