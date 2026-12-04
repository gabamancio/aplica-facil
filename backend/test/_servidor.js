// Ajuda dos testes: sobe uma cópia do servidor com dados próprios. (Não tem testes aqui dentro.)
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');

const SERVER = path.join(__dirname, '..', 'server.js');
const portaLivre = () => new Promise(r => { const s = net.createServer().listen(0, () => { const { port } = s.address(); s.close(() => r(port)); }); });

async function servidor(ambiente = {}) {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'af-t-'));
  const arquivo = path.join(pasta, 'd.json');
  const porta = await portaLivre();
  const proc = spawn(process.execPath, [SERVER], {
    env: { ...process.env, PORT: String(porta), DATA_FILE: arquivo, ANTHROPIC_API_KEY: '', ...ambiente },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  await new Promise(r => proc.stdout.on('data', t => String(t).includes('no ar') && r()));
  const url = `http://localhost:${porta}`;
  const chamar = async (caminho, corpo, token, metodo = 'POST') => {
    const r = await fetch(url + caminho, { method: metodo, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: metodo === 'GET' ? undefined : JSON.stringify(corpo ?? {}) });
    return { status: r.status, json: await r.json().catch(() => null), resposta: r };
  };
  let n = 0;
  const cadastrar = async (extra = {}) => {
    n += 1;
    const r = await chamar('/auth/cadastrar', { nome: 'Maria', telefone: `7999999${String(1000 + n)}`, pin: '1234', ...extra });
    return { ...r.json, telefone: `7999999${String(1000 + n)}` };
  };
  return { url, arquivo, chamar, cadastrar, lerDados: () => JSON.parse(fs.readFileSync(arquivo, 'utf8')), parar: () => { proc.kill(); fs.rmSync(pasta, { recursive: true, force: true }); } };
}

module.exports = { servidor };
