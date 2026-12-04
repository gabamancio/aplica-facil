// Funcionalidades da AV2: funções testáveis isoladamente, sem dependências.
(function (root, factory) {
  const funcoes = factory();
  if (typeof module === 'object' && module.exports) module.exports = funcoes;
  else root.NovidadesAV2 = funcoes;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function normalizar(valor) {
    return String(valor ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }
  function buscarAulas(aulas, termo) {
    const consulta = normalizar(termo);
    if (!consulta) return [...aulas];
    return aulas.filter(aula => normalizar(`${aula.titulo} ${aula.resumo}`).includes(consulta));
  }
  function alternarFavorito(favoritos, id) {
    const atual = new Set(Array.isArray(favoritos) ? favoritos : []);
    if (atual.has(id)) atual.delete(id);
    else atual.add(id);
    return [...atual];
  }
  function perguntasParaRevisao(aulasDetalhadas) {
    return aulasDetalhadas.flatMap(aula => (aula.passos || [])
      .filter(passo => passo.tipo === 'pergunta' && Array.isArray(passo.opcoes) && passo.opcoes.some(opcao => opcao.certa))
      .map(passo => ({ aulaId: aula.id, tituloAula: aula.titulo, pergunta: passo.pergunta,
        opcoes: passo.opcoes.map(opcao => ({ texto: opcao.texto, certa: Boolean(opcao.certa) })) })));
  }
  function percentual(acertos, total) { return total ? Math.round(acertos / total * 100) : 0; }
  return { normalizar, buscarAulas, alternarFavorito, perguntasParaRevisao, percentual };
});
