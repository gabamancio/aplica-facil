const crypto = require('crypto');
const { promisify } = require('util');

const scrypt = promisify(crypto.scrypt);

async function criarHashDoPin(pin) {
  const sal = crypto.randomBytes(16).toString('hex');
  const hash = await scrypt(String(pin), sal, 64);
  return `${sal}:${hash.toString('hex')}`;
}

async function pinConfere(pin, guardado) {
  const [sal, hash] = String(guardado).split(':');
  if (!sal || !hash) return false;
  const esperado = Buffer.from(hash, 'hex');
  const tentativa = await scrypt(String(pin), sal, esperado.length);
  return crypto.timingSafeEqual(esperado, tentativa);
}

// Usado quando o telefone não tem cadastro: a conferência demora o mesmo tempo,
// então não dá para descobrir quem é cliente só medindo a resposta.
const HASH_FALSO = `${'0'.repeat(32)}:${crypto.scryptSync('falso', '0'.repeat(32), 64).toString('hex')}`;

module.exports = { criarHashDoPin, pinConfere, HASH_FALSO };
