# Suite de testes - Aplica Facil

**ATENCAO: executar somente em ambiente local/controlado, com dados ficticios.** O teste de carga realiza varios logins e escritas. Nunca execute em um servico de producao ou com dados reais.

## Dependencias
- Node.js >= 18 (backend e testes unitarios/integracao HTTP existentes).
- k6 (testes de carga e de fluxo completo com metricas de desempenho).
- Windows: scripts/iniciar-windows.bat e scripts/testar-windows.bat.

## Execucao manual e reproducao na apresentacao

No terminal 1, na raiz do projeto (Windows PowerShell):

```powershell
$env:DATA_FILE = "$PWD\backend\dados-teste.json"
node backend/server.js
```

No terminal 2, na raiz:

```powershell
cd backend
node --test
cd ..
k6 run tests/k6/teste_integracao.js
k6 run tests/k6/load_test.js
```

Os JSONs com os dados dos cenarios k6 ficam em `relatorios/`, no diretorio em que o comando foi executado. Os nomes sao `k6-integracao-resumo.json` e `k6-carga-resumo.json`.

- `teste_integracao.js`: 1 VU, 1 iteracao, cadastro (201), login (200), cadastro duplicado (409 **esperado**), listagem de aulas, registro e leitura do progresso e logout.
- `load_test.js`: escala progressivamente ate 50 VUs no login; registra `http_req_duration` (media/P95), `http_reqs`, falhas, checks e vazao. 50 VUs nao sao 50 requisicoes totais.
- O bloqueio de PIN e evitado usando PIN correto. A conta criada por `setup()` eh para testes.
- Os thresholds sao criterios sugeridos para a demonstracao, nao garantias de capacidade de producao.

**Sem k6 instalado:** execute `node --test` para validar as funcionalidades, mas nao declare que os testes k6 foram executados. Os numeros obtidos em outra ferramenta nao devem ser rotulados como k6.

**Sobre armazenamento:** a versao original usa arquivo JSON e escrita sincrona. Os testes medem esse backend, nao FastAPI/SQLite. A persistencia em arquivo e aceitavel para prototipo, mas exige evolucao antes de uso com usuarios reais.
