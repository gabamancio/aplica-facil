const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');

test('SQLite permanece após reinício e preserva o cadastro migrado', () => {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'af-sql-'));
  const dados = path.join(pasta, 'dados.json');
  const arquivo = { usuarios: [{ id: 'abc', nome: 'Teste', telefone: '79999999999', pin: 'hash' }], sessoes: [], progresso: [], buscas: [] };
  fs.writeFileSync(dados, JSON.stringify(arquivo));
  const codigo = `const m = require(${JSON.stringify(path.join(__dirname, '..', 'db.js'))}); if(m.dados.usuarios.length!==1)process.exit(2); m.dados.usuarios[0].nome='Persistiu'; m.salvar();`;
  const env = { ...process.env, DATA_FILE: dados };
  const primeira = spawnSync(process.execPath, ['-e', codigo], { env, encoding: 'utf8' });
  assert.equal(primeira.status, 0, primeira.stderr);
  const segunda = spawnSync(process.execPath, ['-e', `const m=require(${JSON.stringify(path.join(__dirname, '..', 'db.js'))}); console.log(m.dados.usuarios[0].nome);`], { env, encoding: 'utf8' });
  assert.equal(segunda.status, 0, segunda.stderr);
  assert.match(segunda.stdout, /Persistiu/);
  assert.ok(fs.existsSync(path.join(pasta, 'dados.sqlite')));
  fs.rmSync(pasta, { recursive: true, force: true });
});

test('regressão: reconhecimento de fala não aparece em app nem ajuda', () => {
  const frontal = fs.readFileSync(path.join(__dirname, '../../frontend/app.js'), 'utf8');
  const ajuda = fs.readFileSync(path.join(__dirname, '../../frontend/ajuda.js'), 'utf8');
  assert.doesNotMatch(frontal + ajuda, /SpeechRecognition|webkitSpeechRecognition|botaoFalarNoCampo/);
  assert.match(frontal, /function caixaDeBusca/);
  assert.match(frontal, /function telaRevisao/);
});
