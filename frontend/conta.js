// Telas da conta: código de recuperação, esqueci o PIN, minha conta e privacidade, e mandar para a família.
// Usa as funções de app.js (h, mostrar, irPara...) só na hora de rodar, por isso pode ser carregado antes dele.

function telaDoCodigo(codigo, continuar) {
  const digitos = codigo.replace(/\D/g, '');
  return h('main', { class: 'pagina' },
    h('section', { class: 'cartao centro' },
      h('h1', {}, 'Anote este código'),
      h('p', { class: 'texto' }, 'Se um dia você esquecer o PIN, é com este código que você volta a entrar. Escreva num papel e guarde junto dos seus documentos.'),
      h('p', { class: 'codigo-grande', 'aria-label': `Código: ${digitos.split('').join(' ')}` }, codigo),
      h('p', { class: 'aviso' }, 'Ele aparece só desta vez. Não mostre para ninguém.'),
      botaoOuvir(`O seu código é: ${digitos.split('').join(', ')}. Repetindo: ${digitos.split('').join(', ')}.`),
      h('button', { type: 'button', class: 'botao botao-primario', onclick: continuar }, 'Já anotei no papel')));
}

function formatarCodigo(texto) {
  const n = texto.replace(/\D/g, '').slice(0, 8);
  return n.length > 4 ? `${n.slice(0, 4)}-${n.slice(4)}` : n;
}

function telaRecuperar() {
  const codigo = h('input', { id: 'codigo-recuperar', name: 'codigo', type: 'text', inputmode: 'numeric', autocomplete: 'one-time-code', placeholder: '1234-5678', maxlength: 9 });
  codigo.addEventListener('input', () => { codigo.value = formatarCodigo(codigo.value); });
  return h('main', { class: 'pagina' },
    h('div', { class: 'barra-de-ajustes' }, botaoDeLetra()),
    h('form', { class: 'cartao', novalidate: true, onsubmit: aoRecuperar },
      h('h1', {}, 'Esqueci o meu PIN'),
      h('p', { class: 'suave' }, 'Escreva o telefone, o código de recuperação que você anotou no papel quando se cadastrou, e escolha um PIN novo.'),
      campoDeTelefone('telefone-recuperar'),
      h('div', { class: 'campo' }, h('label', { for: 'codigo-recuperar' }, 'Código de recuperação (8 números)'), codigo),
      campoDePin('Escolha um PIN novo', 'pin-recuperar', 'new-password'),
      h('p', { class: 'erro', role: 'alert' }),
      h('button', { type: 'submit', class: 'botao botao-primario' }, 'Criar PIN novo'),
      h('p', { class: 'suave pequeno' }, 'Não tem o código? Peça ajuda a alguém da família ou faça um novo cadastro com outro telefone.'),
      h('button', { type: 'button', class: 'botao botao-texto', onclick: () => mostrar(telaEntrar()) }, 'Voltar')));
}

function aoRecuperar(evento) {
  return enviarFormulario(evento, 'Conferindo...', async campos => {
    const resposta = await chamar('POST', '/auth/recuperar', { telefone: campos.telefone.value, codigo: campos.codigo.value, novoPin: campos.pin.value });
    await abrirSessao(resposta);
  });
}

/* Mandar para a família ----------------------------------------------------- */

async function compartilhar(texto) {
  const endereco = location.origin.startsWith('http') ? location.origin : '';
  const mensagem = endereco ? `${texto} ${endereco}` : texto;
  if (navigator.share) {
    try { await navigator.share({ text: mensagem }); return; } catch (erro) { if (erro.name === 'AbortError') return; }
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(mensagem)}`, '_blank', 'noopener');
}

const botaoContarParaFamilia = texto => h('button', { type: 'button', class: 'botao botao-texto', onclick: () => compartilhar(texto) }, 'Contar para a família');

/* Minha conta e privacidade -------------------------------------------------- */

function telaDaConta() {
  const aviso = h('p', { class: 'busca-aviso', role: 'status', 'aria-live': 'polite' });
  const pin = h('input', { id: 'conta-pin', type: 'password', inputmode: 'numeric', maxlength: 6, autocomplete: 'current-password', 'aria-label': 'O seu PIN' });
  const confirmar = h('div', { class: 'conta-confirmar', hidden: true });
  let acao = null;

  const pedirPin = (qual, texto, rotuloDoBotao) => {
    acao = qual;
    aviso.textContent = '';
    confirmar.hidden = false;
    confirmar.querySelector('p').textContent = texto;
    confirmar.querySelector('button[type=submit]').textContent = rotuloDoBotao;
    pin.value = '';
    pin.focus();
  };

  const formulario = h('form', { class: 'conta-form', novalidate: true, onsubmit: async e => {
    e.preventDefault();
    if (!/^\d{4,6}$/.test(pin.value)) { aviso.textContent = 'Escreva o seu PIN, de 4 a 6 números.'; pin.focus(); return; }
    try {
      if (acao === 'codigo') {
        const { codigoDeRecuperacao } = await pedir('POST', '/auth/novo-codigo', { pin: pin.value });
        mostrar(telaDoCodigo(codigoDeRecuperacao, () => irPara({ tipo: 'inicio' })));
      } else {
        await pedir('POST', '/auth/apagar', { pin: pin.value });
        sair('Sua conta foi apagada.');
      }
    } catch (falha) {
      if (falha instanceof SessaoEncerrada) return;
      aviso.textContent = falha.message;
    }
  } },
    h('p', { class: 'texto' }),
    h('label', { for: 'conta-pin', class: 'busca-rotulo' }, 'Seu PIN:'),
    h('div', { class: 'campo-linha' }, pin),
    h('button', { type: 'submit', class: 'botao botao-primario' }));
  confirmar.append(formulario);

  const doServidor = !modoLocal && !semInternet;
  return h('main', { class: 'pagina' },
    h('header', { class: 'inicio-topo' }, botaoInicio(), h('div', { class: 'ajustes' }, botaoDeLetra())),
    h('h1', { class: 'titulo-busca' }, 'Minha conta'),
    h('p', { class: 'texto' }, `${sessao.usuario.nome}`),
    doServidor ? h('div', { class: 'acoes' },
      h('button', { type: 'button', class: 'botao botao-contorno', onclick: () => pedirPin('codigo', 'Para ver um código novo, escreva o seu PIN. O código antigo deixa de valer.', 'Gerar código novo') }, 'Gerar um código de recuperação novo'),
      h('button', { type: 'button', class: 'botao botao-contorno', onclick: () => compartilhar('Estou aprendendo a usar o celular com o Aprenda Fácil, que tem aulas passo a passo. Que tal você também?') }, 'Convidar alguém para aprender'),
      h('button', { type: 'button', class: 'botao botao-erro-contorno', onclick: () => pedirPin('apagar', 'Isto apaga o seu cadastro e todo o seu progresso, e não dá para desfazer. Para confirmar, escreva o seu PIN.', 'Sim, apagar tudo') }, 'Apagar a minha conta')) : null,
    aviso,
    confirmar,
    h('section', { class: 'privacidade' },
      h('h2', {}, 'O que fazemos com os seus dados'),
      h('p', { class: 'texto' }, modoLocal
        ? 'Você está no modo de teste: tudo fica guardado só neste aparelho e nada vai para a internet.'
        : 'Guardamos o seu nome, o seu telefone, o seu PIN (de um jeito que nem nós conseguimos ler) e até onde você chegou em cada aula. Só isso.'),
      h('p', { class: 'texto' }, 'Não vendemos nem passamos os seus dados para ninguém.'),
      h('h2', {}, 'A inteligência artificial'),
      h('p', { class: 'texto' }, 'Quando você usa “Não entendi”, a foto da tela ou o verificador de golpes, o que você escreveu ou fotografou é enviado a uma inteligência artificial para ela responder. Números longos (de documento, cartão e telefone) são escondidos antes. As fotos não ficam guardadas. Não escreva nem fotografe senhas ou dados do banco.'),
      h('p', { class: 'texto' }, 'As frases que as pessoas buscam ficam guardadas sem nome, só para sabermos que aula criar.'),
      h('p', { class: 'texto' }, 'Você pode apagar tudo quando quiser, no botão “Apagar a minha conta”.')));
}
