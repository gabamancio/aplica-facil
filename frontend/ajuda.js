// Ajuda inteligente na tela: "Não entendi" em cada passo e a foto da tela do celular.
// Só aparece quando o servidor tem a chave da IA (iaLigada). Se falhar, a pessoa vê uma frase clara e a aula continua.

const MENSAGENS_DA_IA = {
  429: 'Você já usou a ajuda inteligente várias vezes hoje. Volte amanhã, ou peça a alguém da família.',
  503: 'A ajuda inteligente não está disponível agora. Tente mais tarde, ou peça a alguém da família.',
};
const mensagemDaIA = erro => MENSAGENS_DA_IA[erro.status] || 'Não consegui ajudar agora. Tente de novo daqui a pouco, ou peça a alguém da família.';

const podeUsarIA = () => iaLigada && !modoLocal && !semInternet;

const caixaDaResposta = texto => h('div', { class: 'resposta-ia' },
  h('p', { class: 'texto' }, texto),
  botaoOuvir(texto),
  h('p', { class: 'suave pequeno' }, 'Esta resposta vem de uma inteligência artificial e pode errar. Na dúvida, pergunte a alguém da família.'));

// "Não entendi": explica o passo de outro jeito.
function ajudaDoPasso(aulaId, numeroDoPasso) {
  if (!podeUsarIA()) return null;
  const aviso = h('p', { class: 'busca-aviso', role: 'status', 'aria-live': 'polite' });
  const resultado = h('div', { 'aria-live': 'polite' });
  const duvida = h('input', { type: 'text', id: 'duvida-texto', maxlength: 300, autocomplete: 'off', placeholder: 'Ex: não achei o botão' });

  const enviar = h('button', { type: 'submit', class: 'botao botao-primario botao-pequeno' }, 'Perguntar');

  const form = h('form', { class: 'ajuda-form', hidden: true, onsubmit: async e => {
    e.preventDefault();
    if (duvida.value.trim().length < 2) { aviso.textContent = 'Escreva sua dúvida.'; return; }
    enviar.disabled = true;
    aviso.textContent = 'Estou pensando…';
    resultado.replaceChildren();
    try {
      const { resposta } = await perguntarIA('/ia/duvida', { aulaId, passo: numeroDoPasso, pergunta: duvida.value.trim() });
      aviso.textContent = '';
      resultado.replaceChildren(caixaDaResposta(resposta));
    } catch (erro) {
      aviso.textContent = mensagemDaIA(erro);
    }
    enviar.disabled = false;
  } },
    h('label', { for: 'duvida-texto', class: 'busca-rotulo' }, 'Qual é a sua dúvida?'),
    h('div', { class: 'campo-linha' }, duvida),
    h('div', { class: 'ajuda-botoes' }, enviar),
    aviso, resultado);

  const abrir = h('button', { type: 'button', class: 'botao botao-texto', 'aria-expanded': 'false' }, 'Não entendi');
  abrir.addEventListener('click', () => {
    form.hidden = !form.hidden;
    abrir.setAttribute('aria-expanded', String(!form.hidden));
    if (!form.hidden) duvida.focus();
  });
  return h('div', { class: 'ajuda-ia' }, abrir, form);
}

/* Foto da tela ------------------------------------------------------------- */

// Reduz a foto antes de enviar: foto de celular tem vários MB, e a IA enxerga bem uma de 1280 pontos.
async function fotoParaJpeg(arquivo) {
  const imagem = await createImageBitmap(arquivo);
  for (const [lado, qualidade] of [[1280, 0.8], [1024, 0.7], [800, 0.6]]) {
    const escala = Math.min(1, lado / Math.max(imagem.width, imagem.height));
    const tela = document.createElement('canvas');
    tela.width = Math.round(imagem.width * escala);
    tela.height = Math.round(imagem.height * escala);
    tela.getContext('2d').drawImage(imagem, 0, 0, tela.width, tela.height);
    const jpeg = tela.toDataURL('image/jpeg', qualidade);
    if (jpeg.length < 1_400_000) return jpeg;
  }
  throw new Error('foto grande demais');
}

function telaDaFoto() {
  const aviso = h('p', { class: 'busca-aviso', role: 'status', 'aria-live': 'polite' });
  const resultado = h('div', { 'aria-live': 'polite' });
  const desejo = h('input', { type: 'text', id: 'foto-desejo', maxlength: 200, autocomplete: 'off', placeholder: 'Ex: mandar mensagem' });

  const arquivo = h('input', { type: 'file', accept: 'image/*', capture: 'environment', class: 'so-leitor', id: 'foto-arquivo' });

  arquivo.addEventListener('change', async () => {
    const escolhido = arquivo.files[0];
    arquivo.value = '';
    if (!escolhido) return;
    resultado.replaceChildren();
    aviso.textContent = 'Estou olhando a foto…';
    try {
      const imagem = await fotoParaJpeg(escolhido);
      const { resposta } = await perguntarIA('/ia/foto', { imagem, pergunta: desejo.value.trim() });
      aviso.textContent = '';
      resultado.replaceChildren(caixaDaResposta(resposta));
      resultado.scrollIntoView({ block: 'start' });
    } catch (erro) {
      aviso.textContent = erro.status ? mensagemDaIA(erro) : 'Não consegui usar essa foto. Tente tirar outra, bem de frente para a tela.';
    }
  });

  return h('main', { class: 'pagina' },
    h('header', { class: 'inicio-topo' }, botaoInicio(), h('div', { class: 'ajustes' }, botaoDeLetra())),
    h('div', { class: 'titulo-do-app' }, icone('camera'), h('h1', {}, 'Estou perdido no celular')),
    h('p', { class: 'texto' }, 'Tire uma foto da tela que você não entendeu. Eu digo onde encostar.'),
    h('p', { class: 'aviso' }, 'A foto é enviada a uma inteligência artificial e não fica guardada. Não fotografe senhas, cartões nem dados do banco.'),
    h('div', { class: 'campo' }, h('label', { for: 'foto-desejo' }, 'O que você quer fazer? (se quiser, conte)'), h('div', { class: 'campo-linha' }, desejo)),
    h('label', { class: 'botao botao-primario botao-camera', for: 'foto-arquivo' }, 'Tirar foto da tela', arquivo),
    aviso, resultado);
}

function cartaoDaFoto() {
  if (!podeUsarIA()) return null;
  return h('button', { type: 'button', class: 'app-cartao cartao-foto', onclick: () => irPara({ tipo: 'foto' }) },
    icone('camera'),
    h('span', { class: 'info' }, h('strong', {}, 'Estou perdido no celular'), h('small', {}, 'Tire uma foto da tela e eu explico.')),
    icone('seta', 'icone-app seta'));
}
