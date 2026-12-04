// Confere se falas comuns levam à aula certa. Se você mudar títulos ou textos das aulas, rode:  node --test
const { test } = require('node:test');
const assert = require('node:assert/strict');
const BUSCA = require('../../frontend/busca.js');
const aulas = require('../../frontend/aulas.js');

const primeira = fala => BUSCA.buscar(fala, aulas).resultados[0]?.aula.id;
const ids = fala => BUSCA.buscar(fala, aulas).resultados.map(r => r.aula.id);

const CASOS = [
  ['quero ligar para o meu filho no zap', 'whatsapp-2'],
  ['como faço ligação pelo whatsapp', 'whatsapp-2'],
  ['quero ver o rosto da minha neta', 'whatsapp-3'],
  ['chamada de vídeo', 'whatsapp-3'],
  ['mandar mensagem de voz', 'whatsapp-4'],
  ['gravar áudio', 'whatsapp-4'],
  ['mandar foto no zap', 'whatsapp-5'],
  ['como envio uma imagem', 'whatsapp-5'],
  ['postar foto no face', 'facebook-5'],
  ['quero publicar no facebook', 'facebook-5'],
  ['achar um parente no face', 'facebook-2'],
  ['curtir foto', 'facebook-1'],
  ['comentar', 'facebook-4'],
  ['conversar pelo messenger', 'facebook-3'],
  ['como instalar um aplicativo', 'playstore-1'],
  ['baixar aplicativo na loja', 'playstore-1'],
  ['apagar aplicativo que não uso', 'playstore-2'],
  ['atualizar os aplicativos', 'playstore-3'],
  ['como saber se o app é confiável', 'playstore-4'],
];

for (const [fala, esperada] of CASOS) {
  test(`"${fala}" leva a ${esperada}`, () => assert.equal(primeira(fala), esperada, `resultados: ${ids(fala)}`));
}

test('só o nome do aplicativo mostra todas as aulas dele', () => {
  for (const [fala, app] of [['zap', 'whatsapp'], ['face', 'facebook'], ['play store', 'playstore'], ['watzap', 'whatsapp']]) {
    const r = BUSCA.buscar(fala, aulas);
    assert.equal(r.app, app, fala);
    assert.equal(r.soApp, true);
    assert.equal(r.resultados.length, aulas.filter(a => a.icone === app).length);
  }
});

test('golpe acha as aulas de segurança dos dois aplicativos', () => {
  const r = ids('quero me proteger de golpe');
  assert.ok(r.includes('whatsapp-6') && r.includes('facebook-6'), r.join());
});

test('o aplicativo citado limita o resultado', () => {
  assert.ok(ids('golpe no zap').every(id => id.startsWith('whatsapp')));
});

test('erro pequeno de voz ou de digitação é perdoado', () => {
  assert.equal(primeira('quero atualisar os aplicativos'), 'playstore-3');
  assert.equal(primeira('ligasao no zap'), 'whatsapp-2');
});

test('frase sem sentido não devolve aula nenhuma', () => {
  assert.deepEqual(ids('xyzxyz qwerty'), []);
  assert.deepEqual(ids(''), []);
});

test('"mandar mensagem" sem dizer o aplicativo mostra o WhatsApp e o Messenger', () => {
  const r = ids('quero mandar mensagem');
  assert.ok(r.includes('whatsapp-1') && r.includes('facebook-3'), r.join());
});
