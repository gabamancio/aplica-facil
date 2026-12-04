// Confere se frontend/aulas.js está bem formado. Rode depois de editar o conteúdo:  node --test
const { test } = require('node:test');
const assert = require('node:assert/strict');
const aulas = require('../../frontend/aulas.js');

const dentroDaImagem = n => typeof n === 'number' && n >= 0 && n <= 100;

function conferirImagem(imagem, onde) {
  assert.match(imagem.arquivo, /^[\w-]+\/[\w-]+\.(png|jpe?g|webp)$/i, `${onde}: "arquivo" deve ser pasta/nome.png`);
  assert.ok(imagem.descricao, `${onde}: falta a "descricao" da imagem (ela é lida por quem usa leitor de tela)`);
  if (imagem.marcador) conferirMarcador(imagem.marcador, onde);
}

function conferirMarcador(marcador, onde) {
  assert.ok(dentroDaImagem(marcador.x) && dentroDaImagem(marcador.y), `${onde}: marcador x e y devem ficar entre 0 e 100`);
}

test('os ids das aulas são únicos', () => {
  const ids = aulas.map(a => a.id);
  assert.equal(new Set(ids).size, ids.length);
});

for (const aula of aulas) {
  test(`aula "${aula.id}" está bem formada`, () => {
    assert.ok(aula.titulo && aula.resumo && aula.duracao);
    assert.ok(['whatsapp', 'facebook', 'playstore'].includes(aula.icone), `ícone desconhecido: ${aula.icone}`);

    const ultimo = aula.passos.at(-1);
    assert.equal(ultimo.tipo, 'fim', 'o último passo deve ser { tipo: "fim" }');
    assert.equal(aula.passos.filter(p => p.tipo === 'fim').length, 1, 'só o último passo pode ser "fim"');

    aula.passos.forEach((passo, i) => {
      const onde = `${aula.id}, passo ${i + 1}`;
      if (passo.tipo === 'explicacao') {
        assert.ok(passo.titulo && passo.texto, `${onde}: falta título ou texto`);
      } else if (passo.tipo === 'pergunta') {
        assert.ok(passo.pergunta, `${onde}: falta a pergunta`);
        assert.ok(passo.opcoes.length >= 2, `${onde}: precisa de pelo menos 2 opções`);
        assert.equal(passo.opcoes.filter(o => o.certa).length, 1, `${onde}: exatamente uma opção deve ter certa: true`);
        passo.opcoes.forEach(o => assert.ok(o.texto, `${onde}: opção sem texto`));
        const certa = passo.opcoes.find(o => o.certa);
        if (certa.marcador) conferirMarcador(certa.marcador, onde);
        if (passo.imagem) conferirImagem(passo.imagem, onde);
      } else {
        assert.equal(passo.tipo, 'fim', `${onde}: tipo desconhecido "${passo.tipo}"`);
      }
      if (passo.tipo === 'explicacao' && passo.imagem) conferirImagem(passo.imagem, onde);
    });
  });
}
