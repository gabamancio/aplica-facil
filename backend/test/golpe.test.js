const { test } = require('node:test');
const assert = require('node:assert/strict');
const GOLPE = require('../../frontend/golpe.js');

const v = texto => GOLPE.avaliar(texto).veredito;

test('golpes conhecidos são reconhecidos', () => {
  assert.equal(v('Oi mãe, troquei de número. Pode me fazer um Pix urgente? Depois te explico'), 'golpe');
  assert.equal(v('Seu WhatsApp será bloqueado hoje. Informe o código de verificação que chegou por SMS'), 'golpe');
  assert.equal(v('Parabéns, você ganhou um prêmio! Clique aqui: http://premio-facil.com'), 'golpe');
});

test('sinais fracos viram suspeita, não golpe', () => {
  assert.equal(v('O banco mandou um aviso, passa aí na agência'), 'suspeita');
});

test('conversa normal passa, mas sempre com aviso de confirmar', () => {
  const r = GOLPE.avaliar('Oi vó, vou chegar mais cedo no almoço de domingo. Beijos!');
  assert.equal(r.veredito, 'parece_normal');
  assert.match(r.oQueFazer, /confirme/);
});

test('texto vazio não quebra', () => {
  assert.equal(v(''), 'parece_normal');
  assert.equal(v(undefined), 'parece_normal');
});
