// Aplica Fácil - fluxo real de cadastro > login > tentativa duplicada > progresso > logout.
import http from 'k6/http';
import { check } from 'k6';
import { Rate } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'http://127.0.0.1:3333';
const falhasFluxo = new Rate('falhas_fluxo');
export const options = {
  vus: 1, iterations: 1,
  thresholds: { falhas_fluxo: ['rate==0'], checks: ['rate==1'] },
};
const headers = { 'Content-Type': 'application/json' };

export default function () {
  // Identificador novo a cada execucao sem utilizar numero pessoal de verdade.
  const numero = String(Math.floor(Math.random() * 90000000 + 10000000));
  const telefone = `79${numero}`;
  const cadastro = { nome: 'Pessoa Teste E2E', telefone, pin: '1357' };

  const criar = http.post(`${BASE_URL}/auth/cadastrar`, JSON.stringify(cadastro), { headers, tags: { name: 'cadastro' } });
  const okCriacao = check(criar, { 'cadastro HTTP 201': r => r.status === 201 });
  const entrar = http.post(`${BASE_URL}/auth/entrar`, JSON.stringify({ telefone, pin: cadastro.pin }), { headers, tags: { name: 'login' } });
  const okLogin = check(entrar, { 'login HTTP 200': r => r.status === 200, 'token valido': r => !!r.json('token') });
  const duplicar = http.post(`${BASE_URL}/auth/cadastrar`, JSON.stringify(cadastro), {
    headers, tags: { name: 'duplicidade', expected_response: 'true' },
    responseCallback: http.expectedStatuses(409),
  });
  const okDuplicado = check(duplicar, { 'duplicidade recusada HTTP 409': r => r.status === 409 });

  // Testa tambem a ligacao entre autenticacao, aulas e persistencia do progresso.
  const token = entrar.status === 200 ? entrar.json('token') : '';
  const autorizacao = { ...headers, Authorization: `Bearer ${token}` };
  const listar = http.get(`${BASE_URL}/aulas`, { headers: autorizacao });
  const okAulas = check(listar, { 'aulas carregadas': r => r.status === 200 && Array.isArray(r.json()) && r.json().length >= 1 });
  const progresso = http.post(`${BASE_URL}/progresso`, JSON.stringify({ aulaId: 'whatsapp-1', passo: 0 }), { headers: autorizacao });
  const okProgresso = check(progresso, { 'progresso salvo': r => r.status === 200 });
  const leitura = http.get(`${BASE_URL}/progresso`, { headers: autorizacao });
  const okLeitura = check(leitura, { 'progresso consultado': r => r.status === 200 && !!r.json()['whatsapp-1'] });
  const sair = http.post(`${BASE_URL}/auth/sair`, '{}', { headers: autorizacao });
  const okSair = check(sair, { 'logout HTTP 200': r => r.status === 200 });
  falhasFluxo.add(!(okCriacao && okLogin && okDuplicado && okAulas && okProgresso && okLeitura && okSair));
}

export function handleSummary(data) {
  return { 'relatorios/k6-integracao-resumo.json': JSON.stringify(data, null, 2), stdout: '\nResultados E2E registrados em relatorios/k6-integracao-resumo.json\n' };
}
