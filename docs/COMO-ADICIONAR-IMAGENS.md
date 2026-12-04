# Como colocar os prints de tela nas aulas

Enquanto um print não existe, o app mostra o ícone do aplicativo no lugar. Então dá para ir
colocando aos poucos, um passo de cada vez, sem quebrar nada.

## 1. Tirar os prints

Use um celular de teste, ou uma conta sua que não tenha conversas de verdade.
**Não deixe aparecer nome, foto ou telefone de ninguém** no print: ele vai ficar público no app.
Se não der para evitar, borre ou cubra a parte antes de salvar (nos prints que já estão no app, nomes, conversas e fotos de outras pessoas foram borrados).

Dica: tire o print com a tela como a pessoa vai ver. Se na aula o passo é "procure o ícone verde",
o print tem que mostrar a tela inicial com o ícone verde à vista.

## 2. Salvar com o nome certo

Em `frontend/aulas.js`, cada passo com imagem tem uma linha assim:

```js
imagem: { arquivo: 'whatsapp/02-conversas.jpg', descricao: '...', marcador: { x: 50, y: 40, texto: 'Toque aqui' } }
```

Salve o print em `frontend/images/whatsapp/` com o nome `02-conversas.jpg`. O que vem antes da barra é
a pasta (`whatsapp`, `facebook` ou `playstore`); o que vem depois é o nome do arquivo.

- Formatos: `.png`, `.jpg` ou `.webp`.
- Largura entre 720 e 1080 pixels é o suficiente. Imagem maior só deixa o app mais lento
  no celular de quem tem pouca internet. Tente deixar cada uma abaixo de uns 300 KB.
- A `descricao` é o que o leitor de tela fala para quem não enxerga bem. Escreva o que o print mostra.

## 3. Descobrir onde fica o círculo vermelho

O círculo mostra onde a pessoa deve encostar. A posição é em porcentagem da imagem: `x: 0` é a
borda esquerda, `x: 100` a direita; `y: 0` é o topo, `y: 100` é embaixo.

Para não ficar chutando, abra o arquivo `ferramentas/posicionar-marcador.html` no navegador
(dois cliques nele), escolha o print e **clique em cima do botão ou ícone**. A página mostra
o `x` e o `y` prontos para copiar para o `aulas.js`.

## 4. Perguntas

Numa pergunta, o círculo não vai no passo e sim na **opção certa**:

```js
{ texto: 'O quadrado verde, com um telefone no balão', certa: true, marcador: { x: 50, y: 50, texto: 'Este' } }
```

Ele aparece (em verde) quando a pessoa responde, mostrando onde era o certo.
Se a pessoa errar, o app já mostra esse mesmo círculo e a opção certa fica destacada com marca-texto.

## 5. Conferir

Salve o `aulas.js`, atualize a página no navegador e veja o passo. Depois rode, na pasta `backend`:

```bash
node --test
```

Os testes avisam se faltou `descricao`, se algum `x` ou `y` passou de 100, se uma pergunta ficou
sem resposta certa e coisas assim. Eles não reclamam de print que ainda não existe.

Se você mudou só o texto ou o marcador, não precisa reiniciar o servidor: ele relê o `aulas.js`
quando o arquivo muda.
