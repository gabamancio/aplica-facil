# Versão unificada V6 + AV2

Leia **docs/INTEGRACAO-AV2-V6.md** para banco SQLite, mudanças e testes.

# Aprenda Fácil

Dezesseis aulas passo a passo, com prints de tela e perguntas, para quem nunca usou aplicativo: WhatsApp,
Facebook e Play Store. Abre no navegador do computador ou do celular e pode ser instalado na tela
inicial do celular, sem passar pela loja.

## Para rodar

Precisa só do [Node.js](https://nodejs.org) 18 ou mais novo. Não existe `npm install`: o projeto
não usa nenhum pacote de fora.

```bash
cd backend
node server.js
```

Abra http://localhost:3333. O terminal também mostra um endereço para abrir no celular, se ele
estiver no mesmo Wi-Fi do computador.

## Mudar as aulas

Todo o conteúdo (textos, ordem dos passos, perguntas, posição dos círculos) fica em
`frontend/aulas.js`. O servidor relê o arquivo quando ele muda, então não precisa reiniciar.
Para colocar os prints de tela de verdade, siga `docs/COMO-ADICIONAR-IMAGENS.md`.

Depois de editar, rode `node --test` na pasta `backend`: os testes avisam de erro de digitação
no conteúdo antes que a pessoa veja uma tela quebrada.

## Como está organizado

```
backend/
  server.js     HTTP: entrega o site e chama as rotas
  api.js        as regras: cadastro, entrar, aulas, progresso, bloqueio por erros de PIN
  db.js         guarda tudo em dados.json
  password.js   proteção do PIN (scrypt)
  test/         testes (node --test)
frontend/
  index.html, styles.css
  app.js        telas e fluxo da aula
  api.js        conversa com o servidor e guarda a sessão
  aulas.js      o conteúdo das aulas
  ajuda.js      "Não entendi" e foto da tela (IA)
  conta.js      código de recuperação, esqueci o PIN, minha conta e privacidade
  golpe.js      plano B do detector de golpe (roda no aparelho, sem internet)
  busca.js      entende o que a pessoa falou ou escreveu e acha a aula (zap = WhatsApp, ligação = ligar...)
  icons.js      ícones em SVG
  sw.js, manifest.json   instalar no celular
docs/           guia para colocar as imagens
ferramentas/    página para descobrir a posição do círculo clicando no print
```

## Publicar

Como o servidor entrega o site e a API juntos, basta um serviço Node (Render, Railway, uma VPS):
comando de início `node backend/server.js`. A variável `PORT` é respeitada.

Os cadastros ficam em `backend/dados.json`, então o serviço precisa de um **disco que não seja
apagado** a cada reinício. Em plano gratuito sem disco, todo mundo perderia o cadastro. Se o site
ficar num endereço e o servidor em outro, veja os comentários de `frontend/api.js` e de `backend/.env.example`.

## O que ainda não tem

- **Banco de dados de verdade.** O arquivo JSON aguenta centenas de pessoas. Para milhares, vale
  trocar; tudo está concentrado em `backend/db.js`.
- **Voz gravada.** O botão "Ouvir em voz alta" usa a voz do próprio celular, que varia de aparelho
  para aparelho.

Os ícones de WhatsApp, Facebook e Play Store dentro do app imitam a cor e o formato de cada um,
mas não são os logotipos oficiais, que pertencem à Meta e ao Google.

## Buscar por voz

O botão "Falar o que eu quero" usa o reconhecimento de voz do navegador (funciona no Chrome do Android
e no do computador, com internet, e só em `https` ou em `localhost`). Em aparelhos sem esse recurso, o
campo para escrever faz o mesmo trabalho. Para a busca entender uma palavra nova, acrescente-a ao
grupo certo em `frontend/busca.js` e uma frase de exemplo em `backend/test/busca.test.js`.

## Ajuda inteligente (opcional)

Duas coisas usam a IA (Claude), sempre pelo servidor:

1. **Busca por voz/escrita:** a busca por palavras responde na hora. Só quando ela não tem certeza o
   servidor pergunta à IA qual das aulas que já existem combina. A IA nunca inventa aula.
2. **"Recebi uma mensagem estranha":** a IA diz, em palavras simples, se a mensagem parece golpe.

Para ligar, crie `backend/.env` a partir do `.env.example` e preencha `ANTHROPIC_API_KEY`.
Sem a chave nada quebra: a busca usa as palavras e o detector usa `frontend/golpe.js`, no aparelho.
Cuidados já embutidos: a chave nunca vai para o site; só entra quem fez login; limite de 30 perguntas
por pessoa por dia (`IA_LIMITE_DIA`); números longos (CPF, cartão, telefone) são trocados por
"[número]" antes de sair do servidor; a resposta da IA é validada (só ids de aulas reais, só três
vereditos possíveis). Os testes usam um "Claude de mentira" local (`backend/test/ia.test.js`).

### Também usam a IA (v5)

3. **"Não entendi"** em cada passo: explica de outro jeito. O servidor usa o texto do passo que está
   no próprio arquivo de aulas, não o que o navegador mandar.
4. **"Estou perdido no celular":** a pessoa fotografa a tela e a IA diz onde encostar. A foto é
   reduzida no aparelho, só passa de JPEG verdadeiro, não é guardada e conta como 2 perguntas.

Os dois botões só aparecem quando o servidor tem a chave da IA.

## Conta, recuperação e privacidade

- No cadastro a pessoa recebe um **código de recuperação** de 8 números, uma única vez, para anotar no
  papel. Com o telefone e o código ela cria um PIN novo ("Esqueci o meu PIN"). O servidor guarda só o
  hash do código, como faz com o PIN. Depois de usar, nasce um código novo.
- Quem se cadastrou antes pode gerar um código em "Minha conta e privacidade", confirmando o PIN.
- "Apagar a minha conta" remove cadastro, sessões e progresso de verdade.
- A tela de privacidade explica, em linguagem simples, o que é guardado e o que vai para a IA.
  Revise o texto com a sua realidade (LGPD) antes de publicar.

## Sem internet

O app abre sem internet para quem já entrou antes. As aulas e as imagens já vistas ficam no aparelho, e
o progresso feito sem sinal é enviado quando a conexão volta.

## O que as pessoas buscam

`node backend/relatorio.js` mostra, sem nomes nem telefones, quantas pessoas começaram e terminaram
cada aula, onde costumam parar, e as buscas que não acharam aula: a lista das próximas aulas a criar.

## Desempenho

O servidor compacta (gzip) html, js, css e json, e o site guarda no aparelho o que já foi baixado.
