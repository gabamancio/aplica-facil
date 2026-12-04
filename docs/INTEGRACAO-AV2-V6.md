# Integração V6 + AV2 — Aplica Fácil

Base: arquivo `aaplica-facil-app-v6(1).zip` do colega. Nada da V6 foi descartado: recursos de IA, ajuda, golpes, conta, recuperação de PIN, aulas e imagens preservados.

## Alterações
- Removido reconhecimento de voz em busca e formulários de ajuda. O botão de leitura em voz alta foi mantido para acessibilidade.
- Armazenamento principal em **SQLite**, através do `node:sqlite` nativo do Node.js 22.13+; banco padrão: `backend/aplica-facil.sqlite`, criado automaticamente. Arquivos JSON existentes (`backend/dados.json`) são migrados na primeira inicialização para um banco vazio. Guarde backup antes de atualizar.
- Busca textual inteligente original da V6 mantida; incorporados favoritos locais por usuário e revisão rápida de perguntas das aulas concluídas, com módulo testável `frontend/novidades.js`.
- Recuperados scripts k6 de carga, integração e estresse, e suíte AV2 de regressão.

## Executar no Windows / VS Code
Terminal 1: `node backend/server.js` (http://localhost:3333)
Terminal 2: `node --test backend/test/*.test.js` (ou `cd backend; npm test`)
Terminal 2: `k6 run tests/k6/teste_integracao.js`; `k6 run tests/k6/load_test.js`; `k6 run tests/k6/teste_estresse.js`.

**Resultados de k6 anteriores NÃO são desta V6 integrada.** Execute novamente e conserve os três JSON gerados em `relatorios/` antes de fechar o relatório final.

## Observações
Favoritos são armazenados localmente no navegador para cada usuário, não sincronizados entre dispositivos. A mudança para SQLite mantém os fluxos públicos da API e exige Node.js 22.13+.

## Validação realizada neste pacote
- 94/94 testes Node.js aprovados no ambiente de desenvolvimento, incluindo regressão e persistência entre reinicializações no SQLite.
- Scripts k6 presentes; **não houve execução k6 neste pacote**. Os resultados JSON da AV2 antiga não comprovam a V6 integrada.
- SQLite usa tabelas para `usuarios`, `sessoes`, `progresso` e `buscas`, com dados JSON por registro; é persistência em SQLite, mas ainda não é um modelo relacional normalizado.
- Se houver `backend/dados.json`, **faça uma cópia antes de iniciar**. A importação automática ocorre quando o banco SQLite está vazio.
- O Node.js 22 pode mostrar um aviso `ExperimentalWarning` para `node:sqlite`; isso não indica falha no teste.
