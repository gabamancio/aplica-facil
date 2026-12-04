// AV2 - novos comportamentos e regressão: executáveis com node --test.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buscarAulas, alternarFavorito, perguntasParaRevisao, percentual } = require('../../frontend/novidades');
const aulas = require('../../frontend/aulas');

test('AV2 busca: encontra pelo título sem depender de acentos ou maiúsculas', () => {
  assert.ok(buscarAulas(aulas, 'whatsapp').length >= 1);
  assert.ok(buscarAulas(aulas, 'MENSAGEM').some(a => a.id === 'whatsapp-1'));
  assert.deepEqual(buscarAulas(aulas, ''), aulas);
  assert.deepEqual(buscarAulas(aulas, 'zzzzz'), []);
});
test('AV2 favoritos: adiciona, remove e evita duplicidade', () => {
  const marcado = alternarFavorito([], 'whatsapp-1');
  assert.deepEqual(marcado, ['whatsapp-1']);
  assert.deepEqual(alternarFavorito(marcado, 'whatsapp-1'), []);
  assert.deepEqual(alternarFavorito(['facebook-1'], 'whatsapp-1'), ['facebook-1', 'whatsapp-1']);
});
test('AV2 revisão: extrai apenas perguntas com resposta correta', () => {
  const perguntas = perguntasParaRevisao(aulas);
  assert.ok(perguntas.length >= 3);
  assert.ok(perguntas.every(p => p.opcoes.some(o => o.certa)));
  assert.ok(perguntas.every(p => p.aulaId && p.tituloAula && p.pergunta));
  assert.deepEqual(perguntasParaRevisao([]), []);
});
test('AV2 revisão: percentuais corretos e total zero protegido', () => {
  assert.equal(percentual(3, 5), 60);
  assert.equal(percentual(0, 0), 0);
  assert.equal(percentual(5, 5), 100);
});
test('Regressão: as aulas originais mantêm sequência e tela final', () => {
  assert.ok(aulas.length >= 3);
  for (const aula of aulas) {
    assert.ok(aula.passos.length >= 2);
    assert.equal(aula.passos.at(-1).tipo, 'fim');
  }
});
