// Plano B do detector de golpe: roda no próprio aparelho, sem internet e sem IA.
// Procura os sinais mais comuns. É mais simples (e mais desconfiado) do que a análise da IA.

const GOLPE = (() => {
  const SINAIS = [
    { peso: 3, motivo: 'pede um código ou uma senha', regra: /c[oó]digo|senha|token|verifica[cç][aã]o/i },
    { peso: 3, motivo: 'pede dinheiro ou Pix', regra: /\bpix\b|dep[oó]sito|transfer[eê]n|empr[eé]stimo|pagar|pague|boleto|dinheiro|\bpaga\b/i },
    { peso: 3, motivo: 'diz que mudou de número', regra: /(troquei|mudei|novo|outro) .{0,12}(n[uú]mero|whats|zap)|n[uú]mero novo/i },
    { peso: 2, motivo: 'fala de prêmio ou herança', regra: /ganhou|pr[eê]mio|sorteio|heran[cç]a|brinde|promo[cç][aã]o/i },
    { peso: 2, motivo: 'tem pressa ou ameaça', regra: /urgente|agora mesmo|hoje|[uú]ltimo aviso|bloquead|cancelad|suspens|evitar|multa|perder/i },
    { peso: 2, motivo: 'tem um link', regra: /https?:\/\/|www\.|bit\.ly|\.com\b|clique|acesse/i },
    { peso: 2, motivo: 'pede dados do cartão ou da conta', regra: /cart[aã]o|cvv|ag[eê]ncia|conta banc|cpf/i },
    { peso: 1, motivo: 'diz ser de banco ou do governo', regra: /banco|nubank|caixa|inss|receita federal|correios|detran/i },
  ];

  function avaliar(texto) {
    const t = String(texto ?? '');
    const achados = SINAIS.filter(s => s.regra.test(t));
    const pontos = achados.reduce((soma, s) => soma + s.peso, 0);
    const motivos = achados.map(s => s.motivo);
    const lista = motivos.length > 1 ? `${motivos.slice(0, -1).join(', ')} e ${motivos.at(-1)}` : motivos[0];

    if (pontos >= 4) {
      return { veredito: 'golpe', motivo: `Esta mensagem ${lista}. Golpistas costumam fazer isso.`, oQueFazer: 'Não responda, não encoste em link e não passe código nem senha. Mostre para alguém da família.' };
    }
    if (pontos >= 1) {
      return { veredito: 'suspeita', motivo: `Esta mensagem ${lista}. Pode ser golpe.`, oQueFazer: 'Antes de fazer qualquer coisa, ligue para a pessoa ou para o banco, usando um número que você já tinha.' };
    }
    return { veredito: 'parece_normal', motivo: 'Não achei sinais comuns de golpe nesta mensagem.', oQueFazer: 'Mesmo assim, se ela pedir dinheiro ou dados, ligue para a pessoa e confirme antes.' };
  }

  return { avaliar };
})();

if (typeof module !== 'undefined') module.exports = GOLPE;
