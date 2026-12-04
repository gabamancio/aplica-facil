// Telas e fluxo do app.
// As telas são montadas com elementos do DOM (função h), nunca colando texto digitado em HTML:
// um nome com < ou > aparece como texto e pronto.

const estado = {
  aulas: [],
  progresso: {},   // aulaId -> { passo, concluida }
  aula: null,      // aula aberta, com todos os passos
  passo: 0,
  ordem: [],       // ordem (embaralhada) das opções da pergunta atual
  resposta: null,  // { indice, certa }, depois que a pessoa responde
  recado: '',      // aviso na tela de entrada, por exemplo "Sua sessão terminou"
  favoritos: [], // por aparelho, não altera os dados do colega
  vista: { tipo: 'inicio' }, // onde a pessoa está: início, lista de um aplicativo ou resultado de busca
};

const raiz = document.getElementById('app');

// Avisa que a sessão acabou no meio de uma ação e que a tela de login já foi mostrada.
class SessaoEncerrada extends Error {}

/* Utilidades ----------------------------------------------------------- */

function h(tag, props = {}, ...filhos) {
  const el = document.createElement(tag);
  for (const [nome, valor] of Object.entries(props)) {
    if (valor == null || valor === false) continue;
    if (nome.startsWith('on')) el.addEventListener(nome.slice(2), valor);
    else if (nome === 'style') Object.assign(el.style, valor);
    else el.setAttribute(nome, valor === true ? '' : valor);
  }
  el.append(...filhos.flat().filter(f => f != null && f !== false));
  return el;
}

const classes = (...nomes) => nomes.filter(Boolean).join(' ');

function embaralhar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function formatarTelefone(texto) {
  let numeros = texto.replace(/\D/g, '');
  if (numeros.length > 11 && numeros.startsWith('55')) numeros = numeros.slice(2); // colou com +55
  numeros = numeros.replace(/^0+/, '').slice(0, 11);
  if (numeros.length <= 2) return numeros;
  const resto = numeros.slice(2);
  const corte = resto.length > 8 ? 5 : 4; // celular tem 9 dígitos, fixo tem 8
  const final = resto.length > corte ? '-' + resto.slice(corte) : '';
  return `(${numeros.slice(0, 2)}) ${resto.slice(0, corte)}${final}`;
}

function mostrar(tela, { rolar = true } = {}) {
  calar();
  raiz.replaceChildren(tela);
  if (!rolar) return; // ao responder uma pergunta a tela se refaz no mesmo lugar

  window.scrollTo(0, 0);
  // Sem isto o foco volta para o início da página a cada tela, e quem usa teclado ou leitor de tela se perde.
  const titulo = tela.querySelector('h1, h2');
  if (titulo) {
    titulo.tabIndex = -1;
    titulo.focus({ preventScroll: true });
  }
}

/* Tamanho da letra e leitura em voz alta -------------------------------- */

const TAMANHOS_DE_LETRA = [1, 1.15, 1.3];
let tamanhoDaLetra = Math.min(Number(lerDoNavegador('af_letra')) || 0, TAMANHOS_DE_LETRA.length - 1);

function aplicarTamanhoDaLetra() {
  document.documentElement.style.setProperty('--escala', TAMANHOS_DE_LETRA[tamanhoDaLetra]);
}

function botaoDeLetra() {
  return h('button', {
    type: 'button',
    class: 'botao botao-contorno botao-pequeno',
    'aria-label': 'Mudar o tamanho da letra',
    title: 'Mudar o tamanho da letra',
    onclick: () => {
      tamanhoDaLetra = (tamanhoDaLetra + 1) % TAMANHOS_DE_LETRA.length;
      guardarNoNavegador('af_letra', tamanhoDaLetra);
      aplicarTamanhoDaLetra();
    },
  }, 'Aa');
}

const temVoz = 'speechSynthesis' in window;

function calar() {
  if (temVoz) speechSynthesis.cancel();
}

// Prefere uma voz em português do Brasil, se o aparelho tiver; senão, qualquer voz em português.
function vozEmPortugues() {
  const vozes = speechSynthesis.getVoices();
  const igual = v => v.lang.replace('_', '-').toLowerCase();
  return vozes.find(v => igual(v) === 'pt-br') || vozes.find(v => igual(v).startsWith('pt'));
}

function botaoOuvir(texto) {
  if (!temVoz) return null;
  const botao = h('button', { type: 'button', class: 'botao botao-texto' });
  const desenhar = falando => botao.replaceChildren(
    icone(falando ? 'parar' : 'ouvir', 'icone-botao'),
    falando ? 'Parar' : 'Ouvir em voz alta',
  );
  desenhar(false);
  botao.addEventListener('click', () => {
    if (speechSynthesis.speaking) {
      calar();
      desenhar(false);
      return;
    }
    const fala = new SpeechSynthesisUtterance(texto);
    fala.lang = 'pt-BR';
    fala.voice = vozEmPortugues() || null;
    fala.rate = 0.9;
    fala.onend = fala.onerror = () => desenhar(false);
    speechSynthesis.speak(fala);
    desenhar(true);
  });
  return botao;
}

/* Formulários ---------------------------------------------------------- */

function campo(rotulo, atributos) {
  return h('div', { class: 'campo' }, h('label', { for: atributos.id }, rotulo), h('input', atributos));
}

function campoDeTelefone(id) {
  const entrada = h('input', {
    id, name: 'telefone', type: 'tel', inputmode: 'numeric', autocomplete: 'tel-national',
    placeholder: '(79) 99999-9999', maxlength: 15,
  });
  entrada.addEventListener('input', () => { entrada.value = formatarTelefone(entrada.value); });
  return h('div', { class: 'campo' }, h('label', { for: id }, 'Telefone, com DDD'), entrada);
}

function campoDePin(rotulo, id, autocomplete) {
  const entrada = h('input', { id, name: 'pin', type: 'password', inputmode: 'numeric', autocomplete, maxlength: 6 });
  const alternar = h('button', { type: 'button', class: 'botao botao-contorno botao-pequeno' }, 'Mostrar');
  alternar.addEventListener('click', () => {
    const escondendo = entrada.type === 'text';
    entrada.type = escondendo ? 'password' : 'text';
    alternar.textContent = escondendo ? 'Mostrar' : 'Esconder';
  });
  return h('div', { class: 'campo' }, h('label', { for: id }, rotulo), h('div', { class: 'campo-linha' }, entrada, alternar));
}

// Cuida do que todo formulário precisa: não enviar duas vezes, mostrar o erro no lugar
// (sem apagar o que a pessoa digitou) e voltar o botão ao normal se algo falhar.
async function enviarFormulario(evento, textoOcupado, acao) {
  evento.preventDefault();
  const form = evento.currentTarget;
  const botao = form.querySelector('button[type=submit]');
  const erro = form.querySelector('.erro');
  const textoOriginal = botao.textContent;

  erro.textContent = '';
  botao.disabled = true;
  botao.textContent = textoOcupado;
  try {
    await acao(form.elements);
  } catch (falha) {
    if (falha instanceof SessaoEncerrada) return;
    erro.textContent = falha.message;
    botao.disabled = false;
    botao.textContent = textoOriginal;
  }
}

/* Sessão e carregamento ------------------------------------------------ */

async function pedir(metodo, caminho, corpo) {
  try {
    return await chamar(metodo, caminho, corpo);
  } catch (erro) {
    if (erro.status === 401 && sessao.token) {
      sair('Sua sessão terminou. Entre de novo.');
      throw new SessaoEncerrada();
    }
    throw erro;
  }
}

function sair(aviso = '') {
  if (sessao.token && !modoLocal) chamar('POST', '/auth/sair').catch(() => {});
  apagarSessao();
  esquecerAulaNoHistorico();
  Object.assign(estado, { aulas: [], progresso: {}, aula: null, vista: { tipo: 'inicio' }, recado: aviso });
  mostrar(telaEntrar());
}

function tratarFalha(erro) {
  if (erro instanceof SessaoEncerrada) return;
  mostrar(telaSemConexao(erro));
}

async function irParaInicio() {
  mostrar(telaCarregando());
  if (!semInternet) await enviarProgressoPendente();
  try {
    [estado.aulas, estado.progresso] = await Promise.all([pedir('GET', '/aulas'), pedir('GET', '/progresso')]);
  } catch (erro) {
    return tratarFalha(erro);
  }
  estado.vista = { tipo: 'inicio' };
  mostrar(telaInicio());
}

async function abrirSessao(resposta) {
  guardarSessao(resposta);
  estado.recado = '';
  // Quem acabou de se cadastrar (ou de trocar o PIN) recebe um código de recuperação, que aparece uma vez só.
  if (resposta.codigoDeRecuperacao) return mostrar(telaDoCodigo(resposta.codigoDeRecuperacao, () => irParaInicio()));
  await irParaInicio();
}

/* Telas: carregando, erro, entrar, cadastro ---------------------------- */

function telaCarregando() {
  return h('main', { class: 'pagina' },
    h('div', { class: 'cartao carregando', role: 'status' },
      h('div', { class: 'girando' }),
      h('p', { class: 'suave' }, 'Carregando...')));
}

function telaSemConexao(erro) {
  return h('main', { class: 'pagina' },
    h('section', { class: 'cartao centro' },
      h('h2', {}, 'Sem conexão'),
      h('p', { class: 'texto' }, erro?.message || 'Não consegui falar com o servidor. Veja se a internet está funcionando.'),
      h('button', { type: 'button', class: 'botao botao-primario', onclick: () => iniciar() }, 'Tentar de novo')));
}

const avisoDoModoLocal = () => modoLocal
  ? h('p', { class: 'aviso' }, 'Modo de teste: o cadastro e o progresso ficam salvos só neste navegador.')
  : null;

function telaEntrar() {
  return h('main', { class: 'pagina' },
    h('div', { class: 'barra-de-ajustes' }, botaoDeLetra()),
    h('form', { class: 'cartao centro', novalidate: true, onsubmit: aoEntrar },
      icone('logo', 'icone-app logo'),
      h('h1', {}, 'Aprenda Fácil'),
      h('p', { class: 'suave' }, 'Entre com o seu telefone e o seu PIN.'),
      estado.recado ? h('p', { class: 'aviso' }, estado.recado) : null,
      avisoDoModoLocal(),
      campoDeTelefone('telefone-entrar'),
      campoDePin('Seu PIN', 'pin-entrar', 'current-password'),
      h('p', { class: 'erro', role: 'alert' }),
      h('button', { type: 'submit', class: 'botao botao-primario' }, 'Entrar'),
      h('button', { type: 'button', class: 'botao botao-texto', onclick: () => mostrar(telaCadastro()) }, 'Ainda não tenho cadastro'),
      modoLocal ? null : h('button', { type: 'button', class: 'botao botao-texto', onclick: () => mostrar(telaRecuperar()) }, 'Esqueci o meu PIN')));
}

function aoEntrar(evento) {
  return enviarFormulario(evento, 'Entrando...', async campos => {
    const resposta = await chamar('POST', '/auth/entrar', { telefone: campos.telefone.value, pin: campos.pin.value });
    await abrirSessao(resposta);
  });
}

function telaCadastro() {
  return h('main', { class: 'pagina' },
    h('div', { class: 'barra-de-ajustes' }, botaoDeLetra()),
    h('form', { class: 'cartao', novalidate: true, onsubmit: aoCadastrar },
      h('h1', {}, 'Criar meu cadastro'),
      h('p', { class: 'suave' }, 'É rápido. O PIN é a sua senha, então anote num papel para não esquecer.'),
      avisoDoModoLocal(),
      campo('Seu nome', { id: 'nome', name: 'nome', type: 'text', autocomplete: 'name', maxlength: 60 }),
      campoDeTelefone('telefone-cadastro'),
      campoDePin('Escolha um PIN de 4 números', 'pin-cadastro', 'new-password'),
      h('p', { class: 'erro', role: 'alert' }),
      h('button', { type: 'submit', class: 'botao botao-primario' }, 'Criar meu cadastro'),
      h('button', { type: 'button', class: 'botao botao-texto', onclick: () => mostrar(telaEntrar()) }, 'Já tenho cadastro')));
}

function aoCadastrar(evento) {
  return enviarFormulario(evento, 'Criando...', async campos => {
    const resposta = await chamar('POST', '/auth/cadastrar', {
      nome: campos.nome.value, telefone: campos.telefone.value, pin: campos.pin.value,
    });
    await abrirSessao(resposta);
  });
}

/* Funcionalidades AV2: busca textual já existente na V6, favoritos e revisão. */
function chaveFavoritos() { return 'af-favoritos-' + (sessao?.usuario?.id || 'visitante'); }
function carregarFavoritos() {
  try { estado.favoritos = JSON.parse(localStorage.getItem(chaveFavoritos()) || '[]'); }
  catch { estado.favoritos = []; }
}
function alternarFavoritoDaAula(id) {
  estado.favoritos = NovidadesAV2.alternarFavorito(estado.favoritos, id);
  localStorage.setItem(chaveFavoritos(), JSON.stringify(estado.favoritos));
  mostrar(telaDaVista());
}
function telaFavoritos() {
  const aulas = estado.aulas.filter(a => estado.favoritos.includes(a.id));
  return h('main', { class: 'pagina' },
    h('header', { class: 'inicio-topo' }, botaoInicio(), h('h1', {}, 'Minhas aulas favoritas')),
    h('p', { class: 'suave' }, aulas.length ? 'Aulas que você guardou para voltar depois.' : 'Você ainda não marcou nenhuma aula favorita.'),
    h('div', { class: 'lista-aulas' }, aulas.map(cartaoDaAula)));
}
function telaRevisao() {
  const completas = AULAS.filter(a => estado.progresso[a.id]?.concluida);
  const perguntas = NovidadesAV2.perguntasParaRevisao(completas).slice(0, 10);
  const raizRevisao = h('main', { class: 'pagina' },
    h('header', { class: 'inicio-topo' }, botaoInicio(), h('h1', {}, 'Revisão rápida')));
  if (!perguntas.length) {
    raizRevisao.append(h('p', { class: 'texto' }, 'Conclua uma aula primeiro para liberar perguntas de revisão.'));
    return raizRevisao;
  }
  let posicao = 0, acertos = 0;
  const conteudo = h('section', { class: 'cartao' }); raizRevisao.append(conteudo);
  function proxima() {
    conteudo.replaceChildren();
    if (posicao >= perguntas.length) {
      conteudo.append(h('h2', {}, 'Revisão concluída'), h('p', { class: 'texto' }, `Você acertou ${acertos} de ${perguntas.length} perguntas (${NovidadesAV2.percentual(acertos, perguntas.length)}%).`),
        h('button', { class: 'botao botao-primario', type: 'button', onclick: () => irPara({tipo:'inicio'}) }, 'Voltar ao início'));
      return;
    }
    const atual = perguntas[posicao];
    conteudo.append(h('h2', {}, `Pergunta ${posicao+1} de ${perguntas.length}`), h('p', {class:'texto'}, atual.pergunta));
    atual.opcoes.forEach(opcao => conteudo.append(h('button', { class: 'botao botao-contorno', type: 'button', onclick: () => {
      if (opcao.certa) acertos++;
      posicao++; proxima();
    } }, opcao.texto)));
  }
  proxima(); return raizRevisao;
}

/* Tela inicial --------------------------------------------------------- */

function situacaoDaAula(aula) {
  const passos = aula.totalPassos - 1; // a última tela (parabéns) não conta como passo
  const salvo = estado.progresso[aula.id];
  if (salvo?.concluida) return { texto: 'Concluída. Toque para rever.', porcentagem: 100, feita: true };
  if (salvo && salvo.passo > 0) {
    return {
      texto: `Você parou no passo ${Math.min(salvo.passo + 1, passos)} de ${passos}.`,
      porcentagem: Math.round((salvo.passo / passos) * 100),
    };
  }
  return { texto: `Leva uns ${aula.duracao}.`, porcentagem: 0 };
}

function cartaoDaAula(aula) {
  const situacao = situacaoDaAula(aula);
  return h('div', { class: 'linha-aula' },
    h('button', { type: 'button', class: 'aula-item', onclick: () => abrirAula(aula.id) },
      icone(aula.icone),
      h('span', { class: 'info' },
        h('strong', {}, aula.titulo),
        h('small', {}, aula.resumo),
        h('small', { class: situacao.feita ? 'feita' : '' }, situacao.texto),
        h('span', { class: 'barra', 'aria-hidden': 'true' }, h('span', { style: { width: situacao.porcentagem + '%' } }))),
      icone('seta', 'icone-app seta')),
    h('button', { type: 'button', class: 'botao-favorito', 'aria-pressed': estado.favoritos.includes(aula.id) ? 'true' : 'false',
      'aria-label': estado.favoritos.includes(aula.id) ? `Remover ${aula.titulo} dos favoritos` : `Favoritar ${aula.titulo}`,
      onclick: () => alternarFavoritoDaAula(aula.id) }, estado.favoritos.includes(aula.id) ? '★' : '☆'));
}

function topo(titulo, subtitulo) {
  return h('header', { class: 'inicio-topo' },
    h('div', {}, titulo, subtitulo),
    h('div', { class: 'ajustes' },
      botaoDeLetra(),
      h('button', { type: 'button', class: 'botao botao-contorno botao-pequeno', onclick: () => sair() }, 'Sair')));
}

function telaInicio() {
  carregarFavoritos();
  const primeiroNome = sessao.usuario.nome.split(' ')[0];
  return h('main', { class: 'pagina' },
    topo(h('h1', {}, `Olá, ${primeiroNome}`), h('p', { class: 'suave' }, 'O que você quer aprender?')),
    avisoDoModoLocal(),
    caixaDeBusca(),
    h('div', { class: 'acoes' },
      h('button', { type: 'button', class: 'botao botao-contorno botao-pequeno', onclick: () => irPara({ tipo: 'favoritos' }) }, '★ Favoritos'),
      h('button', { type: 'button', class: 'botao botao-contorno botao-pequeno', onclick: () => irPara({ tipo: 'revisao' }) }, 'Revisão rápida')),
    h('div', { class: 'apps' }, APPS.map(cartaoDoApp)),
    cartaoDoGolpe(),
    cartaoDaFoto(),
    h('button', { type: 'button', class: 'botao botao-texto rodape-da-casa', onclick: () => irPara({ tipo: 'conta' }) }, 'Minha conta e privacidade'));
}

const APPS = ['whatsapp', 'facebook', 'playstore'];
const NOMES_DOS_APPS = { whatsapp: 'WhatsApp', facebook: 'Facebook', playstore: 'Play Store' };
const aulasDoApp = app => estado.aulas.filter(a => a.icone === app);

function cartaoDoApp(app) {
  const doApp = aulasDoApp(app);
  const feitas = doApp.filter(a => estado.progresso[a.id]?.concluida).length;
  return h('button', { type: 'button', class: 'app-cartao', onclick: () => irPara({ tipo: 'app', app }) },
    icone(app),
    h('span', { class: 'info' },
      h('strong', {}, NOMES_DOS_APPS[app]),
      h('small', {}, `${doApp.length} tutoriais`),
      h('small', { class: feitas === doApp.length && feitas ? 'feita' : '' }, feitas ? `${feitas} já feitos` : 'Toque para ver')),
    icone('seta', 'icone-app seta'));
}

function cartaoDoGolpe() {
  return h('button', { type: 'button', class: 'app-cartao cartao-golpe', onclick: () => irPara({ tipo: 'golpe' }) },
    icone('alerta'),
    h('span', { class: 'info' },
      h('strong', {}, 'Recebi uma mensagem estranha'),
      h('small', {}, 'Será que é golpe? Eu ajudo a conferir.')),
    icone('seta', 'icone-app seta'));
}

function botaoInicio() {
  return h('button', { type: 'button', class: 'botao botao-contorno botao-pequeno', onclick: () => irPara({ tipo: 'inicio' }) },
    icone('voltar', 'icone-botao'), 'Início');
}

function telaDoApp(app) {
  return h('main', { class: 'pagina' },
    h('header', { class: 'inicio-topo' }, botaoInicio(), h('div', { class: 'ajustes' }, botaoDeLetra())),
    h('div', { class: 'titulo-do-app' }, icone(app), h('h1', {}, NOMES_DOS_APPS[app])),
    h('p', { class: 'suave' }, 'Escolha o que você quer aprender.'),
    h('div', { class: 'lista-aulas' }, aulasDoApp(app).map(cartaoDaAula)));
}

function telaDaBusca(texto, idsDaIA = null) {
  const ids = idsDaIA || BUSCA.buscar(texto, AULAS).resultados.map(r => r.aula.id);
  const achadas = ids.map(id => estado.aulas.find(a => a.id === id)).filter(Boolean);
  return h('main', { class: 'pagina' },
    h('header', { class: 'inicio-topo' }, botaoInicio(), h('div', { class: 'ajustes' }, botaoDeLetra())),
    h('h1', { class: 'titulo-busca' }, achadas.length ? 'Acho que é isto:' : 'Não entendi bem.'),
    h('p', { class: 'suave' }, `Você pediu: “${texto}”`),
    achadas.length
      ? h('div', { class: 'lista-aulas' }, achadas.map(cartaoDaAula))
      : h('p', { class: 'texto' }, 'Tente escrever de outro jeito, por exemplo “ligar no zap” ou “instalar aplicativo”. Ou escolha um aplicativo abaixo.'),
    caixaDeBusca({ compacta: true }),
    h('p', { class: 'suave ou-escolha' }, achadas.length ? 'Não é isso? Escolha pelo aplicativo:' : 'Escolha pelo aplicativo:'),
    h('div', { class: 'apps' }, APPS.map(cartaoDoApp)));
}

function telaDaVista() {
  const v = estado.vista;
  if (v.tipo === 'favoritos') return telaFavoritos();
  if (v.tipo === 'revisao') return telaRevisao();
  if (v.tipo === 'app') return telaDoApp(v.app);
  if (v.tipo === 'busca') return telaDaBusca(v.texto, v.ids);
  if (v.tipo === 'golpe') return telaDoGolpe();
  if (v.tipo === 'foto') return telaDaFoto();
  if (v.tipo === 'conta') return telaDaConta();
  return telaInicio();
}

/* Busca apenas por texto: reconhecimento de fala removido a pedido da equipe. */

// A busca por palavras responde na hora e não custa nada. Só quando ela não tem certeza chamamos a IA.
const PONTOS_PARA_CONFIAR = 8;

async function buscarPor(texto, aviso) {
  const pedido = texto.trim();
  const { app, soApp, resultados } = BUSCA.buscar(pedido, AULAS);
  if (soApp) return irPara({ tipo: 'app', app });
  if ((resultados[0]?.pontos || 0) >= PONTOS_PARA_CONFIAR || !pedido) return irPara({ tipo: 'busca', texto: pedido });

  // Guardamos (sem nome) o que as pessoas pediram e não foi fácil achar: é a lista das próximas aulas a criar.
  const registrar = achou => { if (!modoLocal && !semInternet) chamar('POST', '/buscas', { texto: pedido, achou }).catch(() => {}); };
  if (!podeUsarIA()) {
    registrar(resultados.length > 0);
    return irPara({ tipo: 'busca', texto: pedido });
  }

  aviso.textContent = 'Estou pensando…';
  try {
    const { ids } = await perguntarIA('/ia/buscar', { fala: pedido });
    registrar(ids.length > 0);
    if (!aviso.isConnected) return; // a pessoa já saiu desta tela
    if (ids.length) return irPara({ tipo: 'busca', texto: pedido, ids });
  } catch { registrar(resultados.length > 0); /* sem IA: vale o resultado da busca por palavras */ }
  if (aviso.isConnected) irPara({ tipo: 'busca', texto: pedido });
}

function caixaDeBusca({ compacta = false } = {}) {
  const aviso = h('p', { class: 'busca-aviso', role: 'status', 'aria-live': 'polite' });
  const campo = h('input', { type: 'text', id: compacta ? 'busca-texto-2' : 'busca-texto', enterkeyhint: 'search', autocomplete: 'off', placeholder: 'Ex: ligar no zap', 'aria-label': 'Escreva o que você quer aprender' });
  const formulario = h('form', { class: 'busca-escrever', onsubmit: e => {
    e.preventDefault();
    if (!campo.value.trim()) { aviso.textContent = 'Escreva o que você quer aprender.'; campo.focus(); return; }
    buscarPor(campo.value, aviso);
  } },
    h('label', { for: campo.id, class: 'busca-rotulo' }, 'Escreva aqui:'),
    h('div', { class: 'campo-linha' }, campo, h('button', { type: 'submit', class: 'botao botao-contorno botao-pequeno' }, 'Buscar')));

  return h('section', { class: classes('busca', compacta && 'busca-compacta'), 'aria-label': 'Buscar uma aula' }, aviso, formulario);
}

/* Será que é golpe? ---------------------------------------------------------- */

const VEREDITOS = {
  golpe: { titulo: 'Cuidado: parece golpe', classe: 'golpe' },
  suspeita: { titulo: 'Desconfie: pode ser golpe', classe: 'suspeita' },
  parece_normal: { titulo: 'Não achei sinal de golpe', classe: 'normal' },
};

function telaDoGolpe() {
  const campoTexto = h('textarea', { id: 'golpe-texto', rows: 6, maxlength: 1500, placeholder: 'Cole aqui a mensagem que você recebeu', 'aria-label': 'Mensagem que você recebeu' });
  const resultado = h('div', { class: 'golpe-resultado', role: 'status', 'aria-live': 'polite' });
  const verificar = h('button', { type: 'submit', class: 'botao botao-primario' }, 'Verificar a mensagem');

  const mostrarResultado = (r, simples) => {
    const v = VEREDITOS[r.veredito] || VEREDITOS.suspeita;
    resultado.replaceChildren(h('div', { class: `golpe-caixa ${v.classe}` },
      h('h2', {}, v.titulo),
      h('p', {}, r.motivo),
      h('p', {}, h('strong', {}, 'O que fazer: '), r.oQueFazer),
      botaoOuvir(`${v.titulo}. ${r.motivo} O que fazer: ${r.oQueFazer}`),
      r.veredito !== 'parece_normal'
        ? h('button', { type: 'button', class: 'botao botao-contorno', onclick: () => abrirAula('whatsapp-6') }, 'Aprender a me proteger de golpes')
        : null),
      h('p', { class: 'suave pequeno' }, simples
        ? 'Esta é uma análise simples feita no seu celular. Na dúvida, mostre a mensagem para alguém da família.'
        : 'Isto é uma ajuda, não uma certeza. Na dúvida, não faça nada e pergunte a alguém da família.'));
    resultado.scrollIntoView({ block: 'start' });
  };

  const formulario = h('form', { class: 'golpe-form', onsubmit: async e => {
    e.preventDefault();
    const texto = campoTexto.value.trim();
    if (texto.length < 8) { resultado.replaceChildren(h('p', { class: 'busca-aviso' }, 'Cole a mensagem inteira que você recebeu.')); campoTexto.focus(); return; }
    verificar.disabled = true;
    resultado.replaceChildren(h('p', { class: 'busca-aviso' }, 'Estou olhando a mensagem…'));
    try {
      mostrarResultado(await perguntarIA('/ia/mensagem', { texto }), false);
    } catch {
      mostrarResultado(GOLPE.avaliar(texto), true);
    }
    verificar.disabled = false;
  } },
    h('label', { for: 'golpe-texto', class: 'busca-rotulo' }, 'Mensagem recebida:'), campoTexto, verificar);

  return h('main', { class: 'pagina' },
    h('header', { class: 'inicio-topo' }, botaoInicio(), h('div', { class: 'ajustes' }, botaoDeLetra())),
    h('div', { class: 'titulo-do-app' }, icone('alerta'), h('h1', {}, 'Será que é golpe?')),
    h('p', { class: 'texto' }, 'Copie a mensagem estranha que você recebeu e cole aqui. Eu digo se parece golpe.'),
    h('p', { class: 'aviso' }, 'O texto vai para uma inteligência artificial analisar. Não cole senhas nem números de cartão.'),
    formulario,
    resultado);
}

/* Navegação entre início, aplicativo e busca ------------------------------ */

function irPara(vista) {
  estado.vista = vista;
  if (vista.tipo === 'inicio') {
    if (history.state?.vista) history.back(); // o popstate abaixo mostra o início
    else mostrar(telaInicio());
    return;
  }
  if (history.state?.vista) history.replaceState({ vista: true }, '');
  else history.pushState({ vista: true }, '');
  mostrar(telaDaVista());
}

function voltarParaAulas() {
  estado.aula = null;
  mostrar(telaDaVista()); // volta para onde a pessoa estava: a lista do aplicativo ou o resultado da busca
}

/* O botão "voltar" do celular -------------------------------------------
   Uma aula aberta ganha uma entrada no histórico do navegador. Assim "voltar" fecha a aula e leva
   para a lista, em vez de jogar a pessoa para fora do app (que é o que acontece em um app de uma tela só). */

function registrarAulaNoHistorico() {
  if (history.state?.aula) history.replaceState({ aula: true }, ''); // "próxima aula": não empilha outra
  else history.pushState({ aula: true }, '');
}

function esquecerAulaNoHistorico() {
  if (history.state?.aula || history.state?.vista) history.replaceState(null, '');
}

// Os botões da tela passam por aqui para o histórico e a tela ficarem sempre de acordo.
function fecharAula() {
  if (history.state?.aula) history.back(); // o popstate abaixo troca a tela
  else voltarParaAulas();
}

window.addEventListener('popstate', () => {
  if (estado.aula) return voltarParaAulas();
  if (!sessao.token || history.state?.vista) return;
  estado.vista = { tipo: 'inicio' }; // voltou da lista de um aplicativo (ou da busca) para o início
  mostrar(telaInicio());
});

/* Aula ----------------------------------------------------------------- */

async function abrirAula(id) {
  mostrar(telaCarregando());
  try {
    estado.aula = await pedir('GET', `/aulas/${id}`);
  } catch (erro) {
    return tratarFalha(erro);
  }
  registrarAulaNoHistorico();
  const salvo = estado.progresso[id];
  const continuar = salvo && !salvo.concluida && salvo.passo < estado.aula.passos.length - 1;
  irParaPasso(continuar ? salvo.passo : 0);
}

function irParaPasso(numero) {
  const passo = estado.aula.passos[numero];
  estado.passo = numero;
  estado.resposta = null;
  if (passo.tipo === 'pergunta') estado.ordem = embaralhar(passo.opcoes.map((_, i) => i));
  guardarPasso(passo.tipo === 'fim');
  mostrar(telaDaAula());
}

function guardarPasso(concluida) {
  const { aula, passo } = estado;
  const antes = estado.progresso[aula.id];
  estado.progresso[aula.id] = { passo, concluida: Boolean(antes?.concluida || concluida) };
  // Se a internet falhar agora não faz mal: o próximo passo manda a posição de novo.
  pedir('POST', '/progresso', { aulaId: aula.id, passo, concluida }).catch(() => {});
}

function telaDaAula() {
  const { aula, passo: numero } = estado;
  const passo = aula.passos[numero];
  if (passo.tipo === 'fim') return telaFinal(aula);

  const total = aula.passos.length - 1;
  const { conteudo, rodape } = passo.tipo === 'pergunta' ? partesDaPergunta(passo, aula) : partesDaExplicacao(passo, aula);
  return h('main', { class: classes('pagina', rodape && 'com-rodape') }, topoDaAula(numero, total), conteudo, rodape);
}

function topoDaAula(numero, total) {
  return h('header', { class: 'aula-cabecalho' },
    h('div', { class: 'aula-topo' },
      h('button', { type: 'button', class: 'botao botao-contorno botao-pequeno', onclick: fecharAula },
        icone('voltar', 'icone-botao'), 'Aulas'),
      botaoDeLetra()),
    h('div', { class: 'aula-progresso' },
      h('p', {}, `Passo ${numero + 1} de ${total}`),
      h('div', {
        class: 'barra', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': total, 'aria-valuenow': numero + 1,
      }, h('span', { style: { width: `${((numero + 1) / total) * 100}%` } }))));
}

const botaoVoltarUmPasso = () => h('button', {
  type: 'button',
  class: 'botao botao-contorno',
  onclick: () => irParaPasso(estado.passo - 1),
}, icone('voltar', 'icone-botao'), 'Voltar');

function partesDaExplicacao(passo, aula) {
  const conteudo = h('section', { class: 'cartao' },
    visual(passo.imagem, aula.icone, passo.imagem?.marcador),
    h('h2', {}, passo.titulo),
    h('p', { class: 'texto' }, passo.texto),
    botaoOuvir(`${passo.titulo}. ${passo.texto}`),
    ajudaDoPasso(aula.id, estado.passo));

  const rodape = h('div', { class: 'rodape' },
    h('div', { class: 'rodape-conteudo' },
      h('div', { class: 'rodape-linha' },
        estado.passo > 0 ? botaoVoltarUmPasso() : null,
        h('button', { type: 'button', class: 'botao botao-primario', onclick: () => irParaPasso(estado.passo + 1) }, 'Continuar'))));

  return { conteudo, rodape };
}

function partesDaPergunta(passo, aula) {
  const certa = passo.opcoes.findIndex(o => o.certa);
  const resposta = estado.resposta;

  const opcoes = estado.ordem.map(i => h('button', {
    type: 'button',
    class: classes(
      'opcao',
      resposta?.indice === i && (resposta.certa ? 'opcao-certa' : 'opcao-errada'),
      resposta && !resposta.certa && i === certa && 'opcao-dica',
    ),
    disabled: Boolean(resposta),
    onclick: () => responder(i),
  }, passo.opcoes[i].texto));

  const leitura = `${passo.pergunta} As respostas são: ${estado.ordem.map(i => passo.opcoes[i].texto).join('. ')}.`;

  const conteudo = h('section', { class: 'cartao' },
    h('h2', {}, passo.pergunta),
    visual(passo.imagem, aula.icone, resposta ? passo.opcoes[certa].marcador : null, 'certo'),
    h('div', { class: 'opcoes' }, opcoes),
    resposta ? null : h('div', { class: 'acoes-lado' }, estado.passo > 0 ? botaoVoltarUmPasso() : null, botaoOuvir(leitura)),
    resposta ? null : ajudaDoPasso(aula.id, estado.passo));

  const rodape = resposta && h('div', { class: classes('rodape', resposta.certa ? 'certo' : 'errado'), role: 'status' },
    h('div', { class: 'rodape-conteudo' },
      h('p', { class: 'recado' }, resposta.certa ? 'Isso mesmo! Muito bem.' : 'Não foi essa, mas tudo bem. A resposta certa ficou marcada.'),
      resposta.certa
        ? h('button', { type: 'button', class: 'botao botao-primario', onclick: () => irParaPasso(estado.passo + 1) }, 'Continuar')
        : h('button', { type: 'button', class: 'botao botao-erro', onclick: tentarDeNovo }, 'Tentar de novo')));

  return { conteudo, rodape };
}

function responder(indice) {
  const passo = estado.aula.passos[estado.passo];
  estado.resposta = { indice, certa: Boolean(passo.opcoes[indice].certa) };
  mostrar(telaDaAula(), { rolar: false });
  // A imagem mostra onde era o certo. Com a faixa de baixo ocupando boa parte da tela (principalmente
  // com letra grande), só o topo da imagem fica garantidamente à vista, então ela sobe para o topo.
  document.querySelector('.imagem-passo, .ilustracao')?.scrollIntoView({ block: 'start' });
  // A tela foi refeita, então o foco do teclado foi embora: leva para o botão que vem agora.
  document.querySelector('.rodape .botao')?.focus({ preventScroll: true });
}

function tentarDeNovo() {
  estado.resposta = null;
  mostrar(telaDaAula(), { rolar: false });
  document.querySelector('.opcao')?.focus({ preventScroll: true });
}

/* Imagem do passo ------------------------------------------------------ */

const ilustracao = app => h('div', { class: 'ilustracao' }, icone(app));

// Mostra o print de tela do passo. Se o arquivo ainda não existe, mostra o ícone do aplicativo.
// O círculo é vermelho ("toque aqui", nas explicações) ou verde ("era este", depois de responder uma pergunta).
function visual(imagem, app, marcador = null, tom = 'caneta') {
  if (!imagem) return ilustracao(app);

  let observador = null;
  const img = h('img', { src: `images/${imagem.arquivo}`, alt: imagem.descricao || '' });
  const figura = h('div', { class: 'imagem-passo' }, img);
  img.addEventListener('error', () => {
    observador?.disconnect();
    figura.replaceWith(ilustracao(app));
  });

  // O círculo só pode ser posicionado quando a imagem já tem tamanho: carregada e dentro da página.
  // (Medir antes disso dá largura 0, e o círculo cai no canto errado.) O observador avisa nesse momento
  // e também se a largura mudar depois, por exemplo quando o celular é girado.
  if (marcador) {
    let larguraAnterior = 0;
    observador = new ResizeObserver(() => {
      if (!img.clientWidth || img.clientWidth === larguraAnterior) return;
      larguraAnterior = img.clientWidth;
      figura.querySelector('.marcador')?.remove();
      colocarMarcador(figura, img, marcador, tom);
    });
    observador.observe(img);
  }

  return figura;
}

// O círculo acompanha a largura da imagem (num print estreito, um círculo de tamanho fixo ocuparia
// metade dela) e, perto da borda, é empurrado para dentro para não ser cortado. Isso importa porque
// o botão de enviar e o de voltar ficam justamente nos cantos da tela.
function colocarMarcador(figura, img, { x, y, texto }, tom) {
  const largura = img.clientWidth;
  const altura = img.clientHeight;
  const anel = Math.max(44, Math.min(88, largura * 0.28));
  const px = Math.min(Math.max((x / 100) * largura, anel / 2), largura - anel / 2);
  const py = Math.min(Math.max((y / 100) * altura, anel * 0.35), altura - anel * 0.35);

  const rotulo = texto ? h('span', { class: 'marcador-rotulo' }, texto) : null;
  const marcador = h('div', {
    class: classes('marcador', `tom-${tom}`, py < altura * 0.8 ? 'rotulo-abaixo' : 'rotulo-acima'),
    style: { left: `${(px / largura) * 100}%`, top: `${(py / altura) * 100}%` },
    'aria-hidden': 'true', // a instrução já está no texto do passo
  }, icone('anel', 'marcador-anel'), rotulo);
  marcador.style.setProperty('--anel', `${anel}px`);
  figura.append(marcador);

  if (rotulo) {
    // O rótulo fica centralizado no círculo, mas sem passar das bordas da imagem.
    // Só dá para medir depois de estar na página, por isso vem depois do append.
    rotulo.style.maxWidth = `${largura - 8}px`;
    const ideal = px - rotulo.offsetWidth / 2;
    const esquerda = Math.max(4, Math.min(ideal, largura - rotulo.offsetWidth - 4));
    rotulo.style.left = `${esquerda - px}px`;
  }
}

/* Fim da aula ---------------------------------------------------------- */

function proximaAula(aula) {
  const posicao = estado.aulas.findIndex(a => a.id === aula.id);
  return estado.aulas.slice(posicao + 1).find(a => !estado.progresso[a.id]?.concluida) || null;
}

function telaFinal(aula) {
  const proxima = proximaAula(aula);
  return h('main', { class: 'pagina' },
    h('section', { class: 'cartao centro' },
      icone('certo', 'icone-app selo'),
      h('h2', {}, 'Aula concluída'),
      h('p', { class: 'texto' }, `Você terminou “${aula.titulo}”. Parabéns!`),
      h('div', { class: 'acoes' },
        proxima ? h('button', { type: 'button', class: 'botao botao-primario', onclick: () => abrirAula(proxima.id) }, `Próxima aula: ${proxima.titulo}`) : null,
        h('button', { type: 'button', class: classes('botao', proxima ? 'botao-contorno' : 'botao-primario'), onclick: fecharAula }, 'Voltar para as aulas'),
        h('button', { type: 'button', class: 'botao botao-texto', onclick: () => irParaPasso(0) }, 'Fazer esta aula de novo'),
        botaoContarParaFamilia(`Terminei a aula “${aula.titulo}” no Aprenda Fácil!`))));
}

/* Início --------------------------------------------------------------- */

async function iniciar() {
  aplicarTamanhoDaLetra();
  esquecerAulaNoHistorico(); // depois de atualizar a página, a aula não está mais aberta
  mostrar(telaCarregando());

  if (!(await conectar())) {
    // Sem internet, mas a pessoa já tinha entrado antes: deixa estudar com as aulas guardadas no aparelho.
    if (lerSessaoGuardada() && typeof AULAS !== 'undefined' && !rodandoNoComputador()) {
      semInternet = true;
      return irParaInicio();
    }
    if (!rodandoNoComputador()) return mostrar(telaSemConexao());
    try {
      await ativarModoLocal();
    } catch (erro) {
      return mostrar(telaSemConexao(erro));
    }
  }
  if (lerSessaoGuardada()) { carregarFavoritos(); return irParaInicio(); }
  mostrar(telaEntrar());
}

window.addEventListener('pagehide', calar);

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

iniciar();
