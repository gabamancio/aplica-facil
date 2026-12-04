// Conversa com o servidor e guarda a sessão da pessoa.

// Deixe vazio quando o site e o servidor estão no mesmo endereço (o normal).
// Se o site ficar num lugar e o servidor em outro, escreva aqui o endereço do servidor.
const ENDERECO_DO_SERVIDOR = '';

let servidor = '';
let modoLocal = false;
let iaLigada = false;      // o servidor avisa em /saude se tem a chave da IA
let semInternet = false;   // abriu sem conexão: usa as aulas guardadas no aparelho
const sessao = { token: null, usuario: null };

class ErroDeApi extends Error {
  constructor(mensagem, status) {
    super(mensagem);
    this.status = status;
  }
}

/* Armazenamento do navegador (pode estar bloqueado em aba anônima, por isso o try) */

function lerDoNavegador(chave) {
  try { return localStorage.getItem(chave); } catch { return null; }
}
function guardarNoNavegador(chave, valor) {
  try {
    if (valor == null) localStorage.removeItem(chave);
    else localStorage.setItem(chave, valor);
  } catch { /* sem armazenamento: o app funciona, só não lembra da sessão */ }
}

function lerSessaoGuardada() {
  const token = lerDoNavegador('af_token');
  try {
    const usuario = JSON.parse(lerDoNavegador('af_usuario'));
    if (token && usuario) {
      Object.assign(sessao, { token, usuario });
      return true;
    }
  } catch { /* guardado errado: ignora e pede login */ }
  return false;
}

function guardarSessao({ token, usuario }) {
  Object.assign(sessao, { token, usuario });
  guardarNoNavegador('af_token', token);
  guardarNoNavegador('af_usuario', JSON.stringify(usuario));
}

function apagarSessao() {
  Object.assign(sessao, { token: null, usuario: null });
  guardarNoNavegador('af_token', null);
  guardarNoNavegador('af_usuario', null);
}

/* Conexão */

function rodandoNoComputador() {
  return location.protocol === 'file:' || ['localhost', '127.0.0.1', ''].includes(location.hostname);
}

async function conectar() {
  const candidatos = new Set([ENDERECO_DO_SERVIDOR]);
  if (rodandoNoComputador()) candidatos.add('http://localhost:3333'); // para quando o site foi aberto sem o servidor
  for (const endereco of candidatos) {
    try {
      const resposta = await fetch(endereco + '/saude', { cache: 'no-store' });
      const saude = await resposta.json();
      if (saude.ok) {
        servidor = endereco;
        iaLigada = saude.ia === true;
        return true;
      }
    } catch { /* tenta o próximo */ }
  }
  return false;
}

async function chamar(metodo, caminho, corpo) {
  if (modoLocal) return chamarLocal(metodo, caminho, corpo);
  if (semInternet) { const offline = lerSemInternet(metodo, caminho, corpo); if (offline) return offline; }

  let resposta;
  try {
    resposta = await fetch(servidor + caminho, {
      method: metodo,
      headers: {
        'Content-Type': 'application/json',
        ...(sessao.token ? { Authorization: 'Bearer ' + sessao.token } : {}),
      },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
  } catch {
    const offline = lerSemInternet(metodo, caminho, corpo);
    if (offline) return offline;
    throw new ErroDeApi('Não consegui falar com o servidor. Veja se a internet está funcionando e tente de novo.', 0);
  }

  const json = await resposta.json().catch(() => ({}));
  if (resposta.ok && metodo === 'GET' && caminho === '/progresso') guardarNoNavegador('af_progresso', JSON.stringify(json));
  if (!resposta.ok) throw new ErroDeApi(json.erro || 'Não deu certo. Tente de novo.', resposta.status);
  return json;
}

/* Sem internet -------------------------------------------------------------
   As aulas já estão no aparelho (aulas.js fica guardado pelo service worker), então dá para estudar mesmo sem sinal.
   O progresso feito sem internet espera aqui e é enviado quando a conexão volta. */

let enviandoPendentes = false;

function lerSemInternet(metodo, caminho, corpo) {
  if (typeof AULAS === 'undefined' || enviandoPendentes) return null; // ao reenviar, falha de verdade tem que aparecer como falha
  if (metodo === 'GET' && caminho === '/aulas') {
    return Promise.resolve(AULAS.map(a => ({ id: a.id, icone: a.icone, titulo: a.titulo, resumo: a.resumo, duracao: a.duracao, totalPassos: a.passos.length })));
  }
  const aula = metodo === 'GET' && /^\/aulas\/([\w-]+)$/.exec(caminho);
  if (aula) {
    const achada = AULAS.find(a => a.id === aula[1]);
    return achada ? Promise.resolve(achada) : null;
  }
  if (metodo === 'GET' && caminho === '/progresso') {
    try { return Promise.resolve(JSON.parse(lerDoNavegador('af_progresso')) || {}); } catch { return Promise.resolve({}); }
  }
  if (metodo === 'POST' && caminho === '/progresso') {
    try {
      const pendentes = JSON.parse(lerDoNavegador('af_pendentes')) || {};
      const antes = pendentes[corpo.aulaId];
      pendentes[corpo.aulaId] = { passo: corpo.passo, concluida: Boolean(antes?.concluida || corpo.concluida) };
      guardarNoNavegador('af_pendentes', JSON.stringify(pendentes));
    } catch { /* sem armazenamento: perde só este progresso */ }
    return Promise.resolve({ ok: true, offline: true });
  }
  return null;
}

async function enviarProgressoPendente() {
  let pendentes;
  try { pendentes = JSON.parse(lerDoNavegador('af_pendentes')); } catch { return; }
  if (!pendentes || modoLocal) return;
  enviandoPendentes = true;
  for (const [aulaId, p] of Object.entries(pendentes)) {
    try {
      await chamar('POST', '/progresso', { aulaId, passo: p.passo, concluida: p.concluida });
      delete pendentes[aulaId];
    } catch (erro) {
      if (erro.status !== 0) delete pendentes[aulaId]; // o servidor recusou (aula que não existe mais): não adianta insistir
    }
  }
  enviandoPendentes = false;
  guardarNoNavegador('af_pendentes', Object.keys(pendentes).length ? JSON.stringify(pendentes) : null);
}

/* Ajuda inteligente: sempre opcional. Se falhar (sem internet, sem chave no servidor, limite do dia), quem chamou segue com o plano B. */

async function perguntarIA(caminho, corpo) {
  if (modoLocal || !sessao.token) throw new ErroDeApi('Sem ajuda inteligente no modo de teste.', 503);
  const limite = new Promise((_, recusar) => setTimeout(() => recusar(new ErroDeApi('Demorou demais.', 0)), 14000));
  return Promise.race([chamar('POST', caminho, corpo), limite]);
}

/* Modo de teste: sem servidor, tudo fica salvo só neste navegador.
   Serve para mostrar o app funcionando; o PIN fica guardado sem proteção, então não use com gente de verdade. */

function carregarAulasLocais() {
  if (typeof AULAS !== 'undefined') return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'aulas.js';
    script.onload = resolve;
    script.onerror = () => reject(new ErroDeApi('Não consegui carregar as aulas.', 0));
    document.head.append(script);
  });
}

async function ativarModoLocal() {
  await carregarAulasLocais();
  modoLocal = true;
}

function bancoLocal() {
  try {
    const banco = JSON.parse(lerDoNavegador('af_banco'));
    if (banco && banco.usuarios) return banco;
  } catch { /* começa de novo */ }
  return { usuarios: [], progresso: {} };
}

function chamarLocal(metodo, caminho, corpo = {}) {
  const banco = bancoLocal();
  const salvar = () => guardarNoNavegador('af_banco', JSON.stringify(banco));
  const soNumeros = t => {
    let n = String(t ?? '').replace(/\D/g, '');
    if (n.length >= 12 && n.startsWith('55')) n = n.slice(2);
    return n.replace(/^0+/, '');
  };
  const falha = (mensagem, status = 400) => Promise.reject(new ErroDeApi(mensagem, status));

  if (caminho === '/auth/cadastrar') {
    const nome = String(corpo.nome ?? '').trim();
    const telefone = soNumeros(corpo.telefone);
    if (nome.length < 2) return falha('Escreva o seu nome.');
    if (telefone.length < 8 || telefone.length > 11) return falha('Confira o telefone. Ele precisa do DDD, por exemplo: (79) 99999-9999.');
    if (!/^\d{4,6}$/.test(corpo.pin)) return falha('O PIN precisa ter de 4 a 6 números.');
    if (banco.usuarios.some(u => u.telefone === telefone)) return falha('Esse telefone já tem cadastro. Volte e entre com o seu PIN.', 409);
    const usuario = { id: 'local-' + Date.now(), nome, telefone, pin: corpo.pin };
    banco.usuarios.push(usuario);
    salvar();
    return Promise.resolve({ token: usuario.id, usuario: { id: usuario.id, nome } });
  }

  if (caminho === '/auth/entrar') {
    const usuario = banco.usuarios.find(u => u.telefone === soNumeros(corpo.telefone));
    if (!usuario || usuario.pin !== String(corpo.pin)) return falha('Telefone ou PIN incorretos.', 401);
    return Promise.resolve({ token: usuario.id, usuario: { id: usuario.id, nome: usuario.nome } });
  }

  if (caminho === '/auth/sair') return Promise.resolve({ ok: true });

  if (caminho === '/aulas') {
    return Promise.resolve(AULAS.map(a => ({
      id: a.id, icone: a.icone, titulo: a.titulo, resumo: a.resumo, duracao: a.duracao, totalPassos: a.passos.length,
    })));
  }

  if (caminho.startsWith('/aulas/')) {
    const aula = AULAS.find(a => a.id === caminho.slice('/aulas/'.length));
    return aula ? Promise.resolve(aula) : falha('Aula não encontrada.', 404);
  }

  if (caminho === '/progresso') {
    const dele = banco.progresso[sessao.usuario.id] ||= {};
    if (metodo === 'POST') {
      const antes = dele[corpo.aulaId];
      dele[corpo.aulaId] = { passo: corpo.passo, concluida: Boolean(antes?.concluida || corpo.concluida) };
      salvar();
      return Promise.resolve({ ok: true });
    }
    return Promise.resolve(dele);
  }

  return falha('Não encontrado.', 404);
}
