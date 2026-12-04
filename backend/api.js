// Regras da API: cadastro, login, aulas e progresso.
// O server.js só cuida de HTTP; aqui ficam as decisões.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { dados, salvar } = require('./db');
const { criarHashDoPin, pinConfere, HASH_FALSO } = require('./password');
const ia = require('./ia');

const ARQUIVO_DAS_AULAS = path.join(__dirname, '..', 'frontend', 'aulas.js');

const DIAS_DE_SESSAO = 60;
const SESSOES_POR_PESSOA = 5;
const ERROS_DE_PIN_PERMITIDOS = 5;
const BLOQUEIO_EM_MS = 10 * 60 * 1000;

class ErroHttp extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.status = status;
  }
}

const ok = corpo => ({ status: 200, corpo });
const criado = corpo => ({ status: 201, corpo });

/* Aulas ---------------------------------------------------------------- */

// O conteúdo mora em frontend/aulas.js (o mesmo arquivo que o navegador usa no modo de teste).
// Relemos quando o arquivo muda, para dar para ajustar texto e marcadores sem reiniciar o servidor.
let cacheDasAulas = { versao: 0, lista: [] };

function aulas() {
  try {
    const { mtimeMs } = fs.statSync(ARQUIVO_DAS_AULAS);
    if (mtimeMs !== cacheDasAulas.versao) {
      delete require.cache[require.resolve(ARQUIVO_DAS_AULAS)];
      cacheDasAulas = { versao: mtimeMs, lista: require(ARQUIVO_DAS_AULAS) };
    }
  } catch (erro) {
    console.error('Não consegui ler frontend/aulas.js:', erro.message);
    if (!cacheDasAulas.lista.length) throw erro;
    // senão segue com a última versão que funcionou
  }
  return cacheDasAulas.lista;
}

/* Telefone e erros de PIN ---------------------------------------------- */

function normalizarTelefone(valor) {
  // Aceita do jeito que a pessoa digita: com ou sem DDD, com +55, com 0 na frente, com espaço, parênteses ou traço.
  let numeros = String(valor ?? '').replace(/\D/g, '');
  if (numeros.length >= 12 && numeros.startsWith('55')) numeros = numeros.slice(2);
  numeros = numeros.replace(/^0+/, '');
  return numeros.length >= 8 && numeros.length <= 11 ? numeros : null;
}

// Telefone -> { erros, bloqueadoAte, quando }. Fica só na memória: reiniciar o servidor zera, e tudo bem.
const errosDePin = new Map();

function minutosDeEspera(telefone) {
  const registro = errosDePin.get(telefone);
  if (!registro || registro.bloqueadoAte <= Date.now()) return 0;
  return Math.ceil((registro.bloqueadoAte - Date.now()) / 60000);
}

function anotarErroDePin(telefone) {
  const agora = Date.now();
  let registro = errosDePin.get(telefone);
  if (!registro || (registro.bloqueadoAte && registro.bloqueadoAte <= agora)) {
    registro = { erros: 0, bloqueadoAte: 0, quando: agora };
  }
  registro.erros += 1;
  registro.quando = agora;
  if (registro.erros >= ERROS_DE_PIN_PERMITIDOS) {
    registro.bloqueadoAte = agora + BLOQUEIO_EM_MS;
    registro.erros = 0;
  }
  errosDePin.set(telefone, registro);
}

function limparErrosAntigos() {
  const umaHoraAtras = Date.now() - 60 * 60 * 1000;
  for (const [telefone, registro] of errosDePin) {
    if (registro.quando < umaHoraAtras && registro.bloqueadoAte < Date.now()) errosDePin.delete(telefone);
  }
}

/* Sessões -------------------------------------------------------------- */

// No arquivo guardamos só o hash do token: se o dados.json vazar, ninguém consegue usá-lo para entrar.
const hashDoToken = token => crypto.createHash('sha256').update(token).digest('hex');

function abrirSessao(usuarioId) {
  const token = crypto.randomBytes(32).toString('hex');
  dados.sessoes.push({ token: hashDoToken(token), usuarioId, criadaEm: Date.now() });

  // Mantém só as sessões mais recentes de cada pessoa (as mais antigas ficam no começo da lista).
  const dela = dados.sessoes.filter(s => s.usuarioId === usuarioId);
  const antigas = new Set(dela.slice(0, Math.max(0, dela.length - SESSOES_POR_PESSOA)));
  if (antigas.size) dados.sessoes = dados.sessoes.filter(s => !antigas.has(s));

  salvar();
  return token;
}

function usuarioDoToken(token) {
  const hash = hashDoToken(token);
  const sessao = dados.sessoes.find(s => s.token === hash);
  if (!sessao) return null;
  if (Date.now() - sessao.criadaEm > DIAS_DE_SESSAO * 86400000) {
    dados.sessoes = dados.sessoes.filter(s => s !== sessao);
    salvar();
    return null;
  }
  return sessao.usuarioId;
}

function limparSessoesVencidas() {
  const limite = Date.now() - DIAS_DE_SESSAO * 86400000;
  const antes = dados.sessoes.length;
  dados.sessoes = dados.sessoes.filter(s => s.criadaEm >= limite);
  if (dados.sessoes.length !== antes) salvar();
  limparErrosAntigos();
}

/* Rotas ---------------------------------------------------------------- */

async function cadastrar({ corpo }) {
  const nome = String(corpo.nome ?? '').trim().replace(/\s+/g, ' ');
  const telefone = normalizarTelefone(corpo.telefone);
  const pin = String(corpo.pin ?? '');

  if (nome.length < 2 || nome.length > 60) throw new ErroHttp(400, 'Escreva o seu nome.');
  if (!telefone) throw new ErroHttp(400, 'Confira o telefone. Ele precisa do DDD, por exemplo: (79) 99999-9999.');
  if (!/^\d{4,6}$/.test(pin)) throw new ErroHttp(400, 'O PIN precisa ter de 4 a 6 números.');
  if (dados.usuarios.some(u => u.telefone === telefone)) {
    throw new ErroHttp(409, 'Esse telefone já tem cadastro. Volte e entre com o seu PIN.');
  }

  const codigoDeRecuperacao = novoCodigoDeRecuperacao();
  const usuario = { id: crypto.randomUUID(), nome, telefone, pin: await criarHashDoPin(pin), recuperacao: await criarHashDoPin(soDigitos(codigoDeRecuperacao)) };
  dados.usuarios.push(usuario);
  salvar();
  return criado({ token: abrirSessao(usuario.id), usuario: { id: usuario.id, nome }, codigoDeRecuperacao });
}

/* Recuperar o PIN --------------------------------------------------------
   Sem SMS e sem e-mail: no cadastro a pessoa recebe um código de 8 números para anotar no papel.
   Com o telefone e esse código ela cria um PIN novo. O código vale uma vez; ao usá-lo nasce outro. */

const soDigitos = texto => String(texto ?? '').replace(/\D/g, '');

function novoCodigoDeRecuperacao() {
  const n = String(crypto.randomInt(0, 100_000_000)).padStart(8, '0');
  return `${n.slice(0, 4)}-${n.slice(4)}`;
}

function conferirEspera(chave) {
  const espera = minutosDeEspera(chave);
  if (espera) throw new ErroHttp(429, `Foram muitos erros seguidos. Espere ${espera} ${espera === 1 ? 'minuto' : 'minutos'} e tente de novo.`);
}

async function recuperarPin({ corpo }) {
  const telefone = normalizarTelefone(corpo.telefone);
  const codigo = soDigitos(corpo.codigo);
  const novoPin = String(corpo.novoPin ?? '');
  if (!telefone) throw new ErroHttp(400, 'Confira o telefone. Ele precisa do DDD, por exemplo: (79) 99999-9999.');
  if (codigo.length !== 8) throw new ErroHttp(400, 'O código de recuperação tem 8 números, como 1234-5678.');
  if (!/^\d{4,6}$/.test(novoPin)) throw new ErroHttp(400, 'O PIN novo precisa ter de 4 a 6 números.');

  const chave = 'rec:' + telefone;
  conferirEspera(chave);
  const usuario = dados.usuarios.find(u => u.telefone === telefone);
  const confere = await pinConfere(codigo, usuario?.recuperacao || HASH_FALSO);
  if (!usuario || !confere) {
    anotarErroDePin(chave);
    throw new ErroHttp(401, 'Telefone ou código incorretos.');
  }

  errosDePin.delete(chave);
  errosDePin.delete(telefone);
  const codigoDeRecuperacao = novoCodigoDeRecuperacao();
  usuario.pin = await criarHashDoPin(novoPin);
  usuario.recuperacao = await criarHashDoPin(soDigitos(codigoDeRecuperacao));
  dados.sessoes = dados.sessoes.filter(s => s.usuarioId !== usuario.id); // quem estava logado com o PIN velho sai
  salvar();
  return ok({ token: abrirSessao(usuario.id), usuario: { id: usuario.id, nome: usuario.nome }, codigoDeRecuperacao });
}

// Quem se cadastrou antes desta função (ou perdeu o papel) pede um código novo, confirmando com o PIN.
async function gerarNovoCodigo({ corpo, usuarioId }) {
  const usuario = await conferirPinDoUsuario(usuarioId, corpo.pin);
  const codigoDeRecuperacao = novoCodigoDeRecuperacao();
  usuario.recuperacao = await criarHashDoPin(soDigitos(codigoDeRecuperacao));
  salvar();
  return ok({ codigoDeRecuperacao });
}

async function conferirPinDoUsuario(usuarioId, pin) {
  const usuario = dados.usuarios.find(u => u.id === usuarioId);
  if (!usuario) throw new ErroHttp(401, 'Sua sessão terminou. Entre de novo.');
  conferirEspera(usuario.telefone);
  if (!pin || !(await pinConfere(String(pin), usuario.pin))) {
    anotarErroDePin(usuario.telefone);
    throw new ErroHttp(403, 'PIN incorreto.'); // 403 e não 401: o 401 significa "sessão acabou" e faria o app mandar a pessoa sair
  }
  return usuario;
}

// Direito de ir embora: apaga o cadastro, as sessões e o progresso, de verdade.
async function apagarConta({ corpo, usuarioId }) {
  const usuario = await conferirPinDoUsuario(usuarioId, corpo.pin);
  dados.usuarios = dados.usuarios.filter(u => u !== usuario);
  dados.sessoes = dados.sessoes.filter(s => s.usuarioId !== usuarioId);
  dados.progresso = dados.progresso.filter(p => p.usuarioId !== usuarioId);
  salvar();
  return ok({ ok: true });
}

// Frases que as pessoas buscaram, sem nome e sem número, para a gente saber que aula falta.
function registrarBusca({ corpo }) {
  const texto = ia.ocultarDados(String(corpo.texto ?? '')).replace(/\s+/g, ' ').trim().slice(0, 120);
  if (texto.length < 2) throw new ErroHttp(400, 'Busca vazia.');
  dados.buscas.push({ texto, achou: corpo.achou === true, dia: new Date().toISOString().slice(0, 10) });
  if (dados.buscas.length > 1000) dados.buscas.splice(0, dados.buscas.length - 1000);
  salvar();
  return ok({ ok: true });
}

async function entrar({ corpo }) {
  const telefone = normalizarTelefone(corpo.telefone);
  const pin = String(corpo.pin ?? '');
  if (!telefone) throw new ErroHttp(400, 'Confira o telefone. Ele precisa do DDD, por exemplo: (79) 99999-9999.');
  if (!pin) throw new ErroHttp(400, 'Escreva o seu PIN.');

  const espera = minutosDeEspera(telefone);
  if (espera) {
    throw new ErroHttp(429, `Foram muitos erros seguidos. Espere ${espera} ${espera === 1 ? 'minuto' : 'minutos'} e tente de novo.`);
  }

  const usuario = dados.usuarios.find(u => u.telefone === telefone);
  const confere = await pinConfere(pin, usuario ? usuario.pin : HASH_FALSO);
  if (!usuario || !confere) {
    anotarErroDePin(telefone);
    throw new ErroHttp(401, 'Telefone ou PIN incorretos.');
  }

  errosDePin.delete(telefone);
  return ok({ token: abrirSessao(usuario.id), usuario: { id: usuario.id, nome: usuario.nome } });
}

function sair({ token }) {
  const hash = hashDoToken(token);
  dados.sessoes = dados.sessoes.filter(s => s.token !== hash);
  salvar();
  return ok({ ok: true });
}

function listarAulas() {
  return ok(aulas().map(a => ({
    id: a.id,
    icone: a.icone,
    titulo: a.titulo,
    resumo: a.resumo,
    duracao: a.duracao,
    totalPassos: a.passos.length,
  })));
}

function detalheDaAula({ params }) {
  const aula = aulas().find(a => a.id === params[0]);
  if (!aula) throw new ErroHttp(404, 'Aula não encontrada.');
  return ok(aula);
}

function lerProgresso({ usuarioId }) {
  const resultado = {};
  for (const p of dados.progresso) {
    if (p.usuarioId === usuarioId) resultado[p.aulaId] = { passo: p.passo, concluida: p.concluida };
  }
  return ok(resultado);
}

function salvarProgresso({ corpo, usuarioId }) {
  const aula = aulas().find(a => a.id === corpo.aulaId);
  if (!aula) throw new ErroHttp(404, 'Aula não encontrada.');

  const passo = Number(corpo.passo);
  if (!Number.isInteger(passo) || passo < 0 || passo >= aula.passos.length) {
    throw new ErroHttp(400, 'Passo inválido.');
  }

  let registro = dados.progresso.find(p => p.usuarioId === usuarioId && p.aulaId === aula.id);
  if (!registro) {
    registro = { usuarioId, aulaId: aula.id, passo: 0, concluida: false };
    dados.progresso.push(registro);
  }
  registro.passo = passo;
  // Quem já terminou a aula continua com ela concluída, mesmo se voltar para rever.
  registro.concluida = registro.concluida || corpo.concluida === true;
  salvar();
  return ok({ ok: true });
}

/* Inteligência artificial ------------------------------------------------ */

// Se a IA não está ligada, falhou ou a pessoa passou do limite, devolvemos erro e o app segue com a busca por palavras.
function prepararIA(usuarioId, peso = 1) {
  if (!ia.disponivel()) throw new ErroHttp(503, 'A ajuda inteligente não está ligada.');
  if (!ia.gastarUmaPergunta(usuarioId, peso)) throw new ErroHttp(429, 'Você já usou a ajuda inteligente várias vezes hoje. Volte amanhã.');
}

async function iaBuscar({ corpo, usuarioId }) {
  const fala = typeof corpo.fala === 'string' ? corpo.fala.trim() : '';
  if (fala.length < 2 || fala.length > 300) throw new ErroHttp(400, 'Diga o que você quer aprender.');
  prepararIA(usuarioId);
  try {
    return ok({ ids: await ia.escolherAulas(fala, aulas()) });
  } catch (erro) {
    console.error('IA (buscar):', erro.message);
    throw new ErroHttp(502, 'Não consegui pensar agora.');
  }
}

async function iaMensagem({ corpo, usuarioId }) {
  const texto = typeof corpo.texto === 'string' ? corpo.texto.trim() : '';
  if (texto.length < 8 || texto.length > 1500) throw new ErroHttp(400, 'Cole a mensagem inteira que você recebeu.');
  prepararIA(usuarioId);
  try {
    return ok(await ia.analisarMensagem(texto));
  } catch (erro) {
    console.error('IA (mensagem):', erro.message);
    throw new ErroHttp(502, 'Não consegui olhar a mensagem agora.');
  }
}

async function iaDuvida({ corpo, usuarioId }) {
  const aula = aulas().find(x => x.id === corpo.aulaId);
  const passo = aula?.passos[Number(corpo.passo)];
  if (!passo || passo.tipo === 'fim') throw new ErroHttp(404, 'Passo não encontrado.');
  const pergunta = typeof corpo.pergunta === 'string' ? corpo.pergunta.trim() : '';
  if (pergunta.length < 2 || pergunta.length > 300) throw new ErroHttp(400, 'Escreva ou fale a sua dúvida.');
  prepararIA(usuarioId);
  try {
    return ok({ resposta: await ia.tirarDuvida(aula, passo, pergunta) });
  } catch (erro) {
    console.error('IA (dúvida):', erro.message);
    throw new ErroHttp(502, 'Não consegui pensar agora.');
  }
}

async function iaFoto({ corpo, usuarioId }) {
  const foto = ia.fotoValida(corpo.imagem);
  if (!foto) throw new ErroHttp(400, 'Não consegui ler essa foto. Tente tirar outra.');
  prepararIA(usuarioId, 2); // foto custa mais, então conta por duas perguntas
  try {
    return ok({ resposta: await ia.ajudaPorFoto(foto, String(corpo.pergunta ?? '').trim()) });
  } catch (erro) {
    console.error('IA (foto):', erro.message);
    throw new ErroHttp(502, 'Não consegui olhar a foto agora.');
  }
}

const rotas = [
  { metodo: 'GET', caminho: '/saude', tratar: () => ok({ ok: true, ia: ia.disponivel() }) },
  { metodo: 'POST', caminho: '/auth/cadastrar', tratar: cadastrar },
  { metodo: 'POST', caminho: '/auth/entrar', tratar: entrar },
  { metodo: 'POST', caminho: '/auth/sair', exigeLogin: true, tratar: sair },
  { metodo: 'POST', caminho: '/auth/recuperar', tratar: recuperarPin },
  { metodo: 'POST', caminho: '/auth/novo-codigo', exigeLogin: true, tratar: gerarNovoCodigo },
  { metodo: 'POST', caminho: '/auth/apagar', exigeLogin: true, tratar: apagarConta },
  { metodo: 'POST', caminho: '/buscas', exigeLogin: true, tratar: registrarBusca },
  { metodo: 'GET', caminho: '/aulas', tratar: listarAulas },
  { metodo: 'GET', caminho: /^\/aulas\/([\w-]+)$/, tratar: detalheDaAula },
  { metodo: 'GET', caminho: '/progresso', exigeLogin: true, tratar: lerProgresso },
  { metodo: 'POST', caminho: '/progresso', exigeLogin: true, tratar: salvarProgresso },
  { metodo: 'POST', caminho: '/ia/buscar', exigeLogin: true, tratar: iaBuscar },
  { metodo: 'POST', caminho: '/ia/mensagem', exigeLogin: true, tratar: iaMensagem },
  { metodo: 'POST', caminho: '/ia/duvida', exigeLogin: true, tratar: iaDuvida },
  { metodo: 'POST', caminho: '/ia/foto', exigeLogin: true, limite: 2 * 1024 * 1024, tratar: iaFoto },
];

module.exports = { rotas, ErroHttp, usuarioDoToken, limparSessoesVencidas };
