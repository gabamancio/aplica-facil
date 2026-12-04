// AV2 - ESTRESSE SEPARADO da carga. Executar SOMENTE em localhost/ambiente de testes.
// Nao indica automaticamente limite de producao: registrar os resultados reais.
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';
const BASE_URL = __ENV.BASE_URL || 'http://127.0.0.1:3333';
const PIN = '741852';
const falhas = new Rate('falhas_login_estresse');
export const options = {
  scenarios: {
    estresse: {
      executor: 'ramping-vus', startVUs: 0, exec: 'login',
      stages: [
        { duration: '10s', target: 25 },
        { duration: '15s', target: 50 },
        { duration: '15s', target: 100 },
        { duration: '15s', target: 150 },
        { duration: '10s', target: 0 },
      ], gracefulRampDown: '5s',
      tags: { fase: 'estresse_separado_av2' },
    },
  },
  thresholds: { http_req_failed: ['rate<0.05'], falhas_login_estresse: ['rate<0.05'], http_req_duration: ['p(95)<2000'] },
};
export function setup() {
  const phone = __ENV.TEST_PHONE_STRESS || '79999009002';
  const r = http.post(`${BASE_URL}/auth/cadastrar`, JSON.stringify({ nome: 'Estresse AV2', telefone: phone, pin: PIN }),
    { headers: { 'Content-Type': 'application/json' } });
  if (r.status !== 201 && r.status !== 409) throw new Error(`Preparação falhou: ${r.status}`);
  return { phone };
}
export function login({ phone }) {
  const r = http.post(`${BASE_URL}/auth/entrar`, JSON.stringify({ telefone: phone, pin: PIN }),
    { headers: { 'Content-Type': 'application/json' }, tags: { name: 'POST /auth/entrar - stress' } });
  const ok = check(r, { 'login HTTP 200': r => r.status === 200,
    'token presente': r => { try { return !!r.json('token'); } catch { return false; } } });
  falhas.add(!ok);
  sleep(1);
}
export function handleSummary(data) {
  return { 'relatorios/k6-estresse-resumo.json': JSON.stringify(data, null, 2),
    stdout: '\nEstresse AV2: resultados salvos em relatorios/k6-estresse-resumo.json\n' };
}
