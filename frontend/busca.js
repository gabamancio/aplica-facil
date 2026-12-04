// Descobre, mais ou menos, qual aula a pessoa quer, a partir do que ela falou ou escreveu.
// Não precisa acertar a palavra exata: "ligar", "ligação" e "telefonar" levam à mesma aula,
// e "zap" é o mesmo que WhatsApp. Funciona no navegador e no Node (para os testes).

const BUSCA = (() => {
  // Palavras que querem dizer a mesma coisa. Cada linha é um assunto.
  const ASSUNTOS = [
    ['ligar', 'ligacao', 'ligue', 'ligando', 'telefonar', 'telefone', 'chamada', 'chamar', 'discar'],
    ['video', 'videochamada', 'filmar', 'camera', 'rosto', 'cara', 'neta', 'neto', 'netinha', 'netinho', 'saudade', 'longe'],
    ['audio', 'gravar', 'gravacao', 'voz', 'microfone', 'falando', 'ouvir'],
    ['foto', 'fotos', 'fotografia', 'imagem', 'figura', 'retrato', 'galeria'],
    ['golpe', 'golpes', 'fraude', 'enganar', 'enganacao', 'seguranca', 'seguro', 'perigo', 'perigoso', 'cuidado', 'roubo', 'roubar', 'falso', 'falsa', 'virus', 'proteger', 'confiavel', 'confianca', 'senha', 'hacker', 'clonado'],
    ['mensagem', 'mensagens', 'escrever', 'enviar', 'mandar', 'texto', 'conversar', 'conversa', 'recado', 'digitar', 'falar'],
    ['instalar', 'baixar', 'download', 'baixa', 'obter', 'colocar', 'procurar app'],
    ['apagar', 'desinstalar', 'remover', 'tirar', 'excluir', 'deletar', 'liberar', 'espaco', 'memoria', 'cheio'],
    ['atualizar', 'atualizacao', 'atualizacoes', 'versao', 'velho', 'desatualizado'],
    ['amigo', 'amiga', 'amigos', 'parente', 'achar', 'encontrar', 'buscar', 'procurar', 'pessoa', 'adicionar', 'conhecido', 'familia'],
    ['comentar', 'comentario', 'opiniao', 'responder'],
    ['publicar', 'publicacao', 'postar', 'post', 'compartilhar', 'divulgar'],
    ['curtir', 'curtida', 'gostar', 'like', 'polegar', 'joinha'],
    ['messenger', 'mensager', 'mesenger'],
    ['abrir', 'comecar', 'iniciar', 'primeira', 'primeiro'],
  ];

  // Como as pessoas chamam cada aplicativo.
  const APPS = {
    whatsapp: ['whatsapp', 'whatsap', 'watsapp', 'watzap', 'whats', 'zap', 'zapzap', 'uatsapp', 'wpp', 'zapp'],
    facebook: ['facebook', 'face', 'feice', 'feicebook', 'fb', 'faicebook', 'feisbuque', 'messenger'],
    playstore: ['playstore', 'play', 'plei', 'loja', 'store', 'googleplay', 'estore', 'aplicativos', 'aplicativo', 'app', 'apps'],
  };

  // Palavras que não ajudam a achar nada.
  const SEM_VALOR = new Set(['eu', 'quero', 'queria', 'quer', 'aprender', 'como', 'fazer', 'faz', 'para', 'pra', 'pro', 'por', 'favor', 'uma', 'um', 'uns', 'umas', 'no', 'na', 'nos', 'nas', 'do', 'da', 'dos', 'das', 'em', 'de', 'pelo', 'pela', 'meu', 'minha', 'meus', 'minhas', 'ensinar', 'ensina', 'ensine', 'mostrar', 'mostra', 'mostre', 'preciso', 'saber', 'gostaria', 'usar', 'uso', 'que', 'com', 'ao', 'aos', 'se', 'o', 'a', 'os', 'as', 'e', 'ou', 'me', 'ajuda', 'ajudar', 'tutorial', 'tutoriais', 'aula', 'aulas', 'sobre', 'tem', 'tenho', 'posso', 'pode', 'poder', 'ver', 'dá', 'da', 'ta', 'tá', 'esta', 'estou', 'sei', 'nao', 'consigo', 'conseguir']);

  const limpar = texto => String(texto ?? '')
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Corta a ponta da palavra para "ligar", "ligando" e "ligue" ficarem parecidas, e tira o plural.
  const raiz = palavra => {
    const p = palavra.replace(/s$/, '');
    return p.length > 5 ? p.slice(0, 5) : p;
  };

  // Distância de edição: quantas letras mudam de uma palavra para outra. Perdoa um errinho da voz ou da digitação.
  function distancia(a, b) {
    const linha = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      let anterior = linha[0];
      linha[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const guardado = linha[j];
        linha[j] = Math.min(linha[j] + 1, linha[j - 1] + 1, anterior + (a[i - 1] === b[j - 1] ? 0 : 1));
        anterior = guardado;
      }
    }
    return linha[b.length];
  }

  const parecida = (a, b) => a === b || (a.length >= 5 && b.length >= 5 && distancia(a, b) <= 1);

  // Quais aplicativos a pessoa citou?
  function aplicativoCitado(palavras) {
    const juntas = palavras.join('');
    for (const [app, nomes] of Object.entries(APPS)) {
      // "aplicativo" e "app" sozinhos são genéricos demais: só valem para a Play Store se vierem com "play"/"loja".
      const fortes = nomes.filter(n => !['aplicativo', 'aplicativos', 'app', 'apps'].includes(n));
      if (palavras.some(p => fortes.some(n => parecida(p, n)))) return app;
      if (fortes.some(n => n.length >= 6 && juntas.includes(n))) return app;
    }
    return null;
  }

  function assuntosDaPergunta(palavras) {
    const achados = [];
    for (const grupo of ASSUNTOS) {
      const palavrasDoGrupo = grupo.filter(g => !g.includes(' '));
      if (palavras.some(p => palavrasDoGrupo.some(g => parecida(p, g) || (p.length >= 4 && raiz(p) === raiz(g))))) achados.push(grupo);
    }
    return achados;
  }

  // O texto de cada aula, separado por importância, já limpo.
  function textosDaAula(aula) {
    return {
      titulo: limpar(aula.titulo),
      resumo: limpar(aula.resumo),
      corpo: limpar((aula.passos || []).map(p => [p.titulo, p.texto, p.pergunta].filter(Boolean).join(' ')).join(' ')),
    };
  }

  const contem = (texto, palavra) => new RegExp(`(^| )${palavra.replace(/s$/, '')}`).test(texto);

  function buscar(fala, aulas) {
    const palavras = limpar(fala).split(' ').filter(p => p && !SEM_VALOR.has(p));
    const app = aplicativoCitado(palavras);
    const nomesDeApp = new Set(Object.values(APPS).flat());
    const assuntos = assuntosDaPergunta(palavras);
    const soltas = palavras.filter(p => p.length >= 3 && !nomesDeApp.has(p) && !assuntos.some(g => g.some(x => parecida(p, x) || raiz(p) === raiz(x))));

    const doApp = app ? aulas.filter(a => a.icone === app) : aulas;
    if (!assuntos.length && !soltas.length) {
      // Só disse o nome do aplicativo (ou nada que ajude): mostra as aulas dele.
      return { app, resultados: app ? doApp.map(aula => ({ aula, pontos: 1 })) : [], soApp: !!app };
    }

    const pontuadas = doApp.map(aula => {
      const t = textosDaAula(aula);
      let pontos = 0;
      for (const grupo of assuntos) {
        const palavrasDoGrupo = grupo.filter(g => !g.includes(' '));
        for (const g of palavrasDoGrupo) {
          if (contem(t.titulo, g)) { pontos += 6; break; }
        }
        for (const g of palavrasDoGrupo) {
          if (contem(t.resumo, g)) { pontos += 3; break; }
        }
        for (const g of palavrasDoGrupo) {
          if (contem(t.corpo, g)) { pontos += 1; break; }
        }
      }
      // A palavra exata que a pessoa disse vale mais do que um sinônimo dela.
      for (const p of palavras.filter(p => p.length >= 3 && !nomesDeApp.has(p))) {
        if (contem(t.titulo, p)) pontos += 4;
        else if (contem(t.resumo, p)) pontos += 2;
        else if (soltas.includes(p) && contem(t.corpo, p)) pontos += 1;
      }
      return { aula, pontos };
    }).filter(x => x.pontos > 0).sort((a, b) => b.pontos - a.pontos);

    // Só fica o que chega perto do melhor: evita uma lista longa de resultados fracos.
    const melhor = pontuadas[0]?.pontos || 0;
    const resultados = pontuadas.filter(x => x.pontos >= Math.max(3, melhor * 0.4)).slice(0, 4);
    return { app, resultados, soApp: false };
  }

  return { buscar, limpar };
})();

if (typeof module !== 'undefined') module.exports = BUSCA;
