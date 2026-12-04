// Lê o arquivo .env (se existir) e joga os valores em process.env.
// Precisa ser o primeiro require do server.js, porque os outros arquivos leem o ambiente ao carregar.
const fs = require('fs');
const path = require('path');

try {
  const texto = fs.readFileSync(path.join(__dirname, '.env'), 'utf8');
  for (const linha of texto.split(/\r?\n/)) {
    const achou = linha.match(/^\s*(\w+)\s*=\s*(.*?)\s*$/);
    if (!achou) continue; // linha vazia ou comentário
    const [, nome, valor] = achou;
    if (!(nome in process.env)) process.env[nome] = valor.replace(/^(['"])(.*)\1$/, '$2');
  }
} catch (erro) {
  if (erro.code !== 'ENOENT') throw erro;
}
