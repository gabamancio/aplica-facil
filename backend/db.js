// Banco SQLite: transações atômicas e migração automática do legado JSON.
// Node.js >= 22.13 (node:sqlite nativo, sem instalar pacote npm).
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const legado = process.env.DATA_FILE || path.join(__dirname, 'dados.json');
const arquivoSqlite = process.env.SQLITE_FILE || (process.env.DATA_FILE ? legado.replace(/\.json$/i, '') + '.sqlite' : path.join(__dirname, 'aplica-facil.sqlite'));
const colecoes = ['usuarios', 'sessoes', 'progresso', 'buscas'];
fs.mkdirSync(path.dirname(arquivoSqlite), { recursive: true });
const banco = new DatabaseSync(arquivoSqlite);
banco.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON');
for (const tabela of colecoes) banco.exec(`CREATE TABLE IF NOT EXISTS ${tabela} (posicao INTEGER PRIMARY KEY, documento TEXT NOT NULL)`);
const lerTabela = tabela => banco.prepare(`SELECT documento FROM ${tabela} ORDER BY posicao`).all().map(l => JSON.parse(l.documento));
const dados = Object.fromEntries(colecoes.map(t => [t, lerTabela(t)]));
const vazio = () => colecoes.every(t => dados[t].length === 0);
let migrado = false;
if (vazio() && fs.existsSync(legado)) {
  const entrada = JSON.parse(fs.readFileSync(legado, 'utf8'));
  for (const tabela of colecoes) if (Array.isArray(entrada[tabela])) dados[tabela] = entrada[tabela];
  migrado = true;
}
const insert = Object.fromEntries(colecoes.map(t => [t, banco.prepare(`INSERT INTO ${t} (posicao, documento) VALUES (?, ?)`)]));
function salvar() {
  banco.exec('BEGIN IMMEDIATE');
  try {
    for (const tabela of colecoes) {
      banco.exec(`DELETE FROM ${tabela}`);
      dados[tabela].forEach((item, i) => insert[tabela].run(i, JSON.stringify(item)));
    }
    banco.exec('COMMIT');
  } catch (erro) { banco.exec('ROLLBACK'); throw erro; }
  // Espelho compatível só para testes antigos que usam DATA_FILE e leem um JSON.
  if (process.env.DATA_FILE && /\.json$/i.test(legado)) {
    const tmp = legado + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(dados));
    fs.renameSync(tmp, legado);
  }
}
if (migrado) salvar();
module.exports = { dados, salvar, arquivoSqlite };
