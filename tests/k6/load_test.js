// Aplica Fácil - teste de carga e estresse, autenticacao real.
// Executar em servidor de TESTE com DATA_FILE isolado; nao usar contra producao.
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'http://127.0.0.1:3333';
const PIN = '741852';
const falhasLogin = new Rate('falhas_login');

export const options = {
  scenarios: {
    carga: {
      executor: 'ramping-vus', startVUs: 0, exec: 'login',
      stages: [{ duration: '10s', target: 10 }, { duration: '15s', target: 10 }, { duration: '10s', target: 50 }, { duration: '20s', target: 50 }, { duration: '10s', target: 0 }],
      gracefulRampDown: '5s',
      tags: { fase: 'carga_e_estresse' },
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.05'],
    falhas_login: ['rate<0.05'],
    http_req_duration: ['p(95)<2000'],
  },
};

export function setup() {
  // Unico usuario para medir o login. Identificador configuravel para execucoes repetidas.
  const phone = __ENV.TEST_PHONE || '79999009001';
  const cadastrado = http.post(`${BASE_URL}/auth/cadastrar`, JSON.stringify({ nome: 'Teste de Carga', telefone: phone, pin: PIN }), { headers: { 'Content-Type': 'application/json' } });
  if (cadastrado.status !== 201 && cadastrado.status !== 409) {
    throw new Error(`Preparacao falhou: HTTP ${cadastrado.status} ${cadastrado.body}`);
  }
  return { phone };
}

export function login({ phone }) {
  const res = http.post(`${BASE_URL}/auth/entrar`, JSON.stringify({ telefone: phone, pin: PIN }), {
    headers: { 'Content-Type': 'application/json' }, tags: { name: 'POST /auth/entrar' },
  });
  const passou = check(res, {
    'login retorna HTTP 200': r => r.status === 200,
    'login devolve token': r => { try { return !!r.json('token'); } catch { return false; } },
  });
  falhasLogin.add(!passou);
  sleep(1);
}

export function handleSummary(data) {
  return { 'relatorios/k6-carga-resumo.json': JSON.stringify(data, null, 2), stdout: '\nResultados de carga registrados em relatorios/k6-carga-resumo.json\n' };
}
