// Confere que o site não aponta para arquivo que não existe. Um sw.js ou manifest.json faltando
// não quebra a tela: só some o "instalar no celular" e aparece um erro discreto no console.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const SITE = path.join(__dirname, '..', '..', 'frontend');
const existe = relativo => fs.existsSync(path.join(SITE, relativo));
const ler = relativo => fs.readFileSync(path.join(SITE, relativo), 'utf8');

// Largura e altura de um PNG ficam sempre nos mesmos bytes do começo do arquivo.
function tamanhoDoPng(relativo) {
  const bytes = fs.readFileSync(path.join(SITE, relativo));
  return `${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`;
}

test('tudo o que o index.html carrega existe', () => {
  const locais = [...ler('index.html').matchAll(/(?:href|src)="([^"#]+)"/g)]
    .map(achado => achado[1])
    .filter(endereco => !/^(https?:)?\/\//.test(endereco));
  assert.ok(locais.length >= 5, 'não achei os arquivos do index.html');
  for (const arquivo of locais) {
    assert.ok(existe(arquivo), `index.html aponta para "${arquivo}", que não existe em frontend/`);
  }
});

test('o manifesto do app está certo e os ícones têm o tamanho que ele promete', () => {
  const manifesto = JSON.parse(ler('manifest.json'));
  assert.ok(manifesto.name && manifesto.start_url);
  const tamanhos = manifesto.icons.map(icone => icone.sizes);
  assert.ok(tamanhos.includes('192x192') && tamanhos.includes('512x512'), 'o app instalável precisa dos ícones 192 e 512');
  for (const icone of manifesto.icons) {
    assert.ok(existe(icone.src), `o manifesto aponta para "${icone.src}", que não existe`);
    assert.equal(tamanhoDoPng(icone.src), icone.sizes, `${icone.src} não tem o tamanho ${icone.sizes}`);
  }
});

test('o service worker existe e só guarda arquivos que existem', () => {
  assert.ok(existe('sw.js'), 'o app.js registra o sw.js, mas ele não existe');
  const lista = ler('sw.js').match(/const BASICO = \[([^\]]*)\]/);
  assert.ok(lista, 'não achei a lista BASICO no sw.js');
  const arquivos = [...lista[1].matchAll(/'([^']+)'/g)].map(achado => achado[1]);
  for (const arquivo of arquivos.filter(a => a !== './')) {
    assert.ok(existe(arquivo), `o sw.js guarda "${arquivo}", que não existe: o service worker não instalaria`);
  }
});

test('a cor do tema é a mesma no HTML e no manifesto', () => {
  const noHtml = ler('index.html').match(/name="theme-color" content="(#\w+)"/)?.[1];
  assert.equal(noHtml, JSON.parse(ler('manifest.json')).theme_color);
});

test('o servidor compacta texto (gzip) e não mexe em imagem', async () => {
  const s = await require('./_servidor.js').servidor();
  try {
    const js = await fetch(s.url + '/aulas.js', { headers: { 'Accept-Encoding': 'gzip' } });
    assert.equal(js.headers.get('content-encoding'), 'gzip');
    const texto = await js.text();
    assert.match(texto, /const AULAS/);
    const sem = await fetch(s.url + '/aulas.js', { headers: { 'Accept-Encoding': 'identity' } });
    assert.equal(sem.headers.get('content-encoding'), null);
    const img = await fetch(s.url + '/images/whatsapp/01-procurar.jpg', { headers: { 'Accept-Encoding': 'gzip' } });
    assert.equal(img.headers.get('content-encoding'), null);
  } finally { s.parar(); }
});

test('o relatório roda e não mostra nome nem telefone', async () => {
  const { execFileSync } = require('node:child_process');
  const s = await require('./_servidor.js').servidor();
  try {
    const u = await s.cadastrar({ nome: 'Dona Esmeralda' });
    await s.chamar('/progresso', { aulaId: 'whatsapp-1', passo: 3 }, u.token);
    await s.chamar('/buscas', { texto: 'quero pagar boleto', achou: false }, u.token);
    const saida = execFileSync(process.execPath, [path.join(__dirname, '..', 'relatorio.js'), process.env.DATA_FILE || s.arquivo], { encoding: 'utf8', env: { ...process.env, DATA_FILE: s.arquivo } });
    assert.match(saida, /Pessoas cadastradas: 1/);
    assert.match(saida, /quero pagar boleto/);
    assert.ok(!saida.includes('Esmeralda') && !saida.includes(u.telefone));
  } finally { s.parar(); }
});
