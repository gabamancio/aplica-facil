const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { servidor } = require('./_servidor.js');

let s;
before(async () => { s = await servidor(); });
after(() => s.parar());

test('o cadastro entrega um código de recuperação de 8 números, e o arquivo guarda só o hash', async () => {
  const u = await s.cadastrar();
  assert.match(u.codigoDeRecuperacao, /^\d{4}-\d{4}$/);
  const guardado = JSON.stringify(s.lerDados());
  assert.ok(!guardado.includes(u.codigoDeRecuperacao.replace('-', '')));
});

test('recuperar o PIN: troca o PIN, derruba as sessões velhas e gasta o código', async () => {
  const u = await s.cadastrar();
  const r = await s.chamar('/auth/recuperar', { telefone: u.telefone, codigo: u.codigoDeRecuperacao, novoPin: '9876' });
  assert.equal(r.status, 200);
  assert.notEqual(r.json.codigoDeRecuperacao, u.codigoDeRecuperacao);
  assert.equal((await s.chamar('/progresso', null, u.token, 'GET')).status, 401, 'sessão antiga deve cair');
  assert.equal((await s.chamar('/auth/entrar', { telefone: u.telefone, pin: '1234' })).status, 401);
  assert.equal((await s.chamar('/auth/entrar', { telefone: u.telefone, pin: '9876' })).status, 200);
  assert.equal((await s.chamar('/auth/recuperar', { telefone: u.telefone, codigo: u.codigoDeRecuperacao, novoPin: '1111' })).status, 401, 'código velho não vale');
});

test('recuperar aceita o código com ou sem traço e com espaços', async () => {
  const u = await s.cadastrar();
  const solto = u.codigoDeRecuperacao.replace('-', ' ');
  assert.equal((await s.chamar('/auth/recuperar', { telefone: `(${u.telefone.slice(0, 2)}) ${u.telefone.slice(2)}`, codigo: solto, novoPin: '4321' })).status, 200);
});

test('recuperar: código errado bloqueia depois de 5 erros, até com o código certo', async () => {
  const u = await s.cadastrar();
  for (let i = 0; i < 5; i++) assert.equal((await s.chamar('/auth/recuperar', { telefone: u.telefone, codigo: '00000000', novoPin: '1234' })).status, 401);
  const r = await s.chamar('/auth/recuperar', { telefone: u.telefone, codigo: u.codigoDeRecuperacao, novoPin: '1234' });
  assert.equal(r.status, 429);
});

test('telefone sem cadastro recebe a mesma resposta que código errado', async () => {
  const r = await s.chamar('/auth/recuperar', { telefone: '79988887777', codigo: '12345678', novoPin: '1234' });
  assert.equal(r.status, 401);
  assert.equal(r.json.erro, 'Telefone ou código incorretos.');
});

test('novo código: exige o PIN e invalida o anterior', async () => {
  const u = await s.cadastrar();
  assert.equal((await s.chamar('/auth/novo-codigo', { pin: '0000' }, u.token)).status, 403);
  const r = await s.chamar('/auth/novo-codigo', { pin: '1234' }, u.token);
  assert.equal(r.status, 200);
  assert.equal((await s.chamar('/auth/recuperar', { telefone: u.telefone, codigo: u.codigoDeRecuperacao, novoPin: '1234' })).status, 401);
  assert.equal((await s.chamar('/auth/recuperar', { telefone: u.telefone, codigo: r.json.codigoDeRecuperacao, novoPin: '1234' })).status, 200);
});

test('apagar a conta leva cadastro, sessão e progresso', async () => {
  const u = await s.cadastrar();
  await s.chamar('/progresso', { aulaId: 'whatsapp-1', passo: 2 }, u.token);
  assert.equal((await s.chamar('/auth/apagar', { pin: '0000' }, u.token)).status, 403);
  assert.equal((await s.chamar('/progresso', null, u.token, 'GET')).status, 200, 'PIN errado não derruba a sessão');
  assert.equal((await s.chamar('/auth/apagar', { pin: '1234' }, u.token)).status, 200);
  const d = s.lerDados();
  assert.ok(!d.usuarios.some(x => x.id === u.usuario.id));
  assert.ok(!d.progresso.some(x => x.usuarioId === u.usuario.id));
  assert.equal((await s.chamar('/auth/entrar', { telefone: u.telefone, pin: '1234' })).status, 401);
});

test('registro de buscas: guarda a frase sem números longos e limita o tamanho', async () => {
  const u = await s.cadastrar();
  assert.equal((await s.chamar('/buscas', { texto: 'quero pagar conta 12345678901234 no zap', achou: false }, u.token)).status, 200);
  await s.chamar('/buscas', { texto: 'a'.repeat(500), achou: true }, u.token);
  const buscas = s.lerDados().buscas;
  assert.ok(buscas.some(b => b.texto === 'quero pagar conta [número] no zap' && b.achou === false));
  assert.ok(buscas.every(b => b.texto.length <= 120));
  assert.equal((await s.chamar('/buscas', { texto: '' }, u.token)).status, 400);
});
