// Mostra o que as pessoas estão fazendo no app, sem nenhum nome ou telefone:
//   node relatorio.js            (lê backend/dados.json)
//   node relatorio.js outro.json
// Serve para decidir que aula criar ou melhorar.
const fs = require('node:fs');
const path = require('node:path');

const arquivo = process.argv[2] || process.env.DATA_FILE || path.join(__dirname, 'dados.json');
const dados = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
const aulas = require('../frontend/aulas.js');

const pessoas = dados.usuarios.length;
console.log(`\nPessoas cadastradas: ${pessoas}\n`);

console.log('Aulas (quantas pessoas começaram, terminaram e onde costumam parar):');
for (const aula of aulas) {
  const registros = dados.progresso.filter(p => p.aulaId === aula.id);
  const terminaram = registros.filter(p => p.concluida).length;
  const paradas = registros.filter(p => !p.concluida).map(p => p.passo + 1);
  const ondeParam = paradas.length ? `a maioria parou no passo ${moda(paradas)} de ${aula.passos.length - 1}` : '';
  console.log(`  ${aula.titulo.padEnd(52)} começaram ${String(registros.length).padStart(3)} | terminaram ${String(terminaram).padStart(3)} ${ondeParam ? '| ' + ondeParam : ''}`);
}

const buscas = dados.buscas || [];
const naoAchadas = contar(buscas.filter(b => !b.achou).map(b => b.texto.toLowerCase()));
console.log(`\nO que as pessoas buscaram e NÃO acharam (${naoAchadas.length ? 'candidatas a aula nova' : 'nada por enquanto'}):`);
for (const [texto, n] of naoAchadas.slice(0, 15)) console.log(`  ${String(n).padStart(3)}x  ${texto}`);

const achadas = contar(buscas.filter(b => b.achou).map(b => b.texto.toLowerCase()));
if (achadas.length) {
  console.log('\nBuscas mais comuns que a IA ajudou a resolver:');
  for (const [texto, n] of achadas.slice(0, 10)) console.log(`  ${String(n).padStart(3)}x  ${texto}`);
}
console.log('');

function contar(lista) {
  const contagem = new Map();
  for (const item of lista) contagem.set(item, (contagem.get(item) || 0) + 1);
  return [...contagem.entries()].sort((a, b) => b[1] - a[1]);
}

function moda(numeros) {
  return contar(numeros.map(String))[0][0];
}
