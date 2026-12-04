// Conteúdo das aulas. É aqui que se muda texto, ordem dos passos, perguntas e posição dos marcadores.
//
// Cada passo tem um "tipo":
//   explicacao  título + texto, e opcionalmente uma imagem
//   pergunta    uma pergunta com opções; exatamente uma tem "certa: true"
//   fim         a tela de parabéns (sempre o último passo)
//
// Uma imagem é um print de tela guardado em frontend/images/:
//   imagem: { arquivo: 'whatsapp/02-conversas.jpg', descricao: 'o que aparece no print', marcador: { x: 50, y: 40, texto: 'Toque aqui' } }
// x e y são a posição do círculo em porcentagem da imagem (0,0 é o canto de cima à esquerda).
// Se o arquivo ainda não existir, o app mostra o ícone do aplicativo no lugar. Pode ir adicionando aos poucos.
// O passo a passo completo está em docs/COMO-ADICIONAR-IMAGENS.md.
//
// Nas perguntas, o marcador fica na opção certa: ele aparece quando a pessoa responde.

const AULAS = [
  {
    id: 'whatsapp-1',
    icone: 'whatsapp',
    titulo: 'Mandar uma mensagem no WhatsApp',
    resumo: 'Escrever e enviar uma mensagem para alguém da família.',
    duracao: '5 minutos',
    passos: [
      {
        tipo: 'explicacao',
        titulo: 'Vamos mandar uma mensagem',
        texto: 'Nesta aula você vai escrever uma mensagem para alguém da família. Não tem como estragar o celular: se errar, é só tentar de novo. Pode ir devagar.',
      },
      {
        tipo: 'explicacao',
        titulo: 'Procure o ícone verde',
        texto: 'O WhatsApp é um quadrado verde, com um telefone dentro de um balão de conversa. Encoste nele uma vez para abrir. O número vermelho em cima são as mensagens que você ainda não leu.',
        imagem: {
          arquivo: 'whatsapp/01-procurar.jpg',
          descricao: 'Celular com a busca aberta e o ícone verde do WhatsApp aparecendo',
          marcador: { x: 15, y: 49, texto: 'O WhatsApp' },
        },
      },
      {
        tipo: 'pergunta',
        pergunta: 'Qual é o WhatsApp?',
        imagem: { arquivo: 'whatsapp/01-procurar.jpg', descricao: 'Celular com a busca aberta e um aplicativo aparecendo' },
        opcoes: [
          { texto: 'O quadrado verde, com um telefone no balão', certa: true, marcador: { x: 15, y: 49, texto: 'Este' } },
          { texto: 'O quadrado azul, com um “f” branco' },
          { texto: 'O triângulo colorido' },
        ],
      },
      {
        tipo: 'explicacao',
        titulo: 'Escolha com quem conversar',
        texto: 'Vai aparecer a lista das suas conversas, com o nome de cada pessoa. Encoste no nome de quem vai receber a sua mensagem. (Neste print os nomes ficaram borrados para proteger a privacidade de quem aparece.)',
        imagem: {
          arquivo: 'whatsapp/02-conversas.jpg',
          descricao: 'Lista de conversas do WhatsApp, com os nomes borrados',
          marcador: { x: 40, y: 50, texto: 'Toque no nome' },
        },
      },
      {
        tipo: 'explicacao',
        titulo: 'Escreva a mensagem',
        texto: 'Embaixo da tela tem uma faixa onde está escrito “Mensagem”. Encoste nela e o teclado aparece. Aí é só digitar o que você quer dizer.',
        imagem: {
          arquivo: 'whatsapp/03-escrever.jpg',
          descricao: 'Conversa aberta, com a faixa “Mensagem” embaixo e o teclado',
          marcador: { x: 30, y: 62, texto: 'Toque aqui para escrever' },
        },
      },
      {
        tipo: 'explicacao',
        titulo: 'Envie',
        texto: 'Quando terminar, encoste no botão verde e redondo, com uma setinha branca, no canto direito. Pronto, a mensagem foi.',
        imagem: {
          arquivo: 'whatsapp/04-enviar.jpg',
          descricao: 'Mensagem “Boa noite” escrita, com o botão verde de enviar à direita',
          marcador: { x: 91, y: 62, texto: 'Toque para enviar' },
        },
      },
      {
        tipo: 'pergunta',
        pergunta: 'Em qual botão você encosta para enviar a mensagem?',
        imagem: { arquivo: 'whatsapp/04-enviar.jpg', descricao: 'Conversa com a mensagem escrita, pronta para enviar' },
        opcoes: [
          { texto: 'No botão verde e redondo, com a setinha', certa: true, marcador: { x: 91, y: 62, texto: 'Este' } },
          { texto: 'Na seta de voltar, no alto da tela' },
          { texto: 'No clipe de papel, ao lado da mensagem' },
        ],
      },
      {
        tipo: 'explicacao',
        titulo: 'Mensagem enviada',
        texto: 'Quando a pessoa ler, aparecem dois risquinhos azuis ao lado da sua mensagem. Se ainda estiverem cinza, ela ainda não viu.',
      },
      { tipo: 'fim' },
    ],
  },

  {
    id: 'whatsapp-2',
    icone: 'whatsapp',
    titulo: 'Ligar para alguém pelo WhatsApp',
    resumo: 'Fazer uma chamada de voz, sem gastar o crédito do celular.',
    duracao: '4 minutos',
    passos: [
      {
        tipo: 'explicacao',
        titulo: 'Ligar sem gastar crédito',
        texto: 'O WhatsApp também faz ligação, como um telefone. Ela usa a internet do celular (o Wi-Fi de casa, de preferência), então não gasta o crédito de ligação. A outra pessoa também precisa ter WhatsApp.',
      },
      {
        tipo: 'explicacao',
        titulo: 'Abra a conversa',
        texto: 'Abra o WhatsApp e encoste no nome da pessoa para quem você quer ligar, na lista de conversas. Você vai ver a conversa dela, como na aula anterior.',
        imagem: {
          arquivo: 'whatsapp/02-conversas.jpg',
          descricao: 'Lista de conversas do WhatsApp, com os nomes borrados',
          marcador: { x: 40, y: 50, texto: 'Toque no nome' },
        },
      },
      {
        tipo: 'explicacao',
        titulo: 'Encoste no telefone',
        texto: 'No alto da tela, do lado direito, tem um desenho de telefone. Encoste nele uma vez. Se o celular perguntar se pode usar o microfone, encoste em “Permitir”. Sem o microfone a pessoa não vai ouvir você.',
        imagem: {
          arquivo: 'whatsapp/03-escrever.jpg',
          descricao: 'Conversa aberta, com a câmera de vídeo e o telefone no alto à direita',
          marcador: { x: 83.6, y: 7.2, texto: 'Toque no telefone' },
        },
      },
      {
        tipo: 'pergunta',
        pergunta: 'Qual é o desenho que faz uma ligação de voz?',
        imagem: { arquivo: 'whatsapp/03-escrever.jpg', descricao: 'Conversa aberta, com os botões no alto da tela' },
        opcoes: [
          { texto: 'O telefone, no alto à direita', certa: true, marcador: { x: 83.6, y: 7.2, texto: 'Este' } },
          { texto: 'A setinha, no alto à esquerda' },
          { texto: 'O microfone verde, embaixo' },
        ],
      },
      {
        tipo: 'explicacao',
        titulo: 'Espere atender',
        texto: 'Vai aparecer “Chamando”. Aguarde a pessoa atender e fale normalmente. Se for no ouvido, é como no telefone comum. Para ouvir no viva-voz, procure o botão com um alto-falante na tela da chamada.',
      },
      {
        tipo: 'explicacao',
        titulo: 'Para terminar',
        texto: 'Encoste no botão vermelho, redondo, que fica embaixo na tela. A ligação termina na hora. Se ninguém atender, a pessoa vê que você ligou e pode retornar depois.',
      },
      {
        tipo: 'pergunta',
        pergunta: 'A ligação pelo WhatsApp gasta o crédito do celular?',
        opcoes: [
          { texto: 'Não, ela usa a internet (de preferência o Wi-Fi)', certa: true },
          { texto: 'Sim, igual à ligação comum' },
        ],
      },
      { tipo: 'fim' },
    ],
  },

  {
    id: 'whatsapp-3',
    icone: 'whatsapp',
    titulo: 'Chamada de vídeo: ver quem você ama',
    resumo: 'Conversar vendo o rosto da outra pessoa, como numa visita.',
    duracao: '5 minutos',
    passos: [
      {
        tipo: 'explicacao',
        titulo: 'Conversar olhando o rosto',
        texto: 'Na chamada de vídeo você vê a pessoa e ela vê você. É ótimo para matar a saudade dos netos e dos filhos que moram longe. O melhor é estar no Wi-Fi, porque vídeo usa bastante internet.',
      },
      {
        tipo: 'explicacao',
        titulo: 'Encoste na câmera',
        texto: 'Abra a conversa da pessoa. No alto da tela, ao lado do telefone, tem um desenho de câmera de filmar. Encoste nele. Se o celular pedir licença para usar a câmera e o microfone, encoste em “Permitir”.',
        imagem: {
          arquivo: 'whatsapp/03-escrever.jpg',
          descricao: 'Conversa aberta, com a câmera de vídeo e o telefone no alto à direita',
          marcador: { x: 71.4, y: 7.2, texto: 'Toque na câmera' },
        },
      },
      {
        tipo: 'pergunta',
        pergunta: 'Qual botão começa uma chamada de vídeo?',
        imagem: { arquivo: 'whatsapp/03-escrever.jpg', descricao: 'Conversa aberta, com os botões no alto da tela' },
        opcoes: [
          { texto: 'A câmera de filmar, no alto', certa: true, marcador: { x: 71.4, y: 7.2, texto: 'Este' } },
          { texto: 'O clipe de papel, embaixo' },
          { texto: 'Os três pontinhos, no canto' },
        ],
      },
      {
        tipo: 'explicacao',
        titulo: 'Segure o celular com jeito',
        texto: 'Deixe o celular na altura do rosto, com a luz da janela ou da lâmpada à sua frente, e não atrás de você, para a outra pessoa não ver só uma sombra. Se der, apoie o celular em algum lugar firme, como encostado num copo ou numa pilha de livros.',
      },
      {
        tipo: 'explicacao',
        titulo: 'Os botões durante a chamada',
        texto: 'Na tela da chamada aparecem botões redondos. O do microfone corta o seu som (fica mudo). O da câmera apaga a sua imagem. O de duas setinhas troca para a câmera de trás, para você mostrar o que está à sua volta, como o jardim. E o vermelho termina a chamada.',
      },
      {
        tipo: 'pergunta',
        pergunta: 'Qual botão termina a chamada?',
        opcoes: [
          { texto: 'O vermelho', certa: true },
          { texto: 'O do microfone' },
          { texto: 'O das duas setinhas' },
        ],
      },
      { tipo: 'fim' },
    ],
  },

  {
    id: 'whatsapp-4',
    icone: 'whatsapp',
    titulo: 'Gravar e mandar um áudio',
    resumo: 'Falar em vez de digitar: a mensagem vai com a sua voz.',
    duracao: '4 minutos',
    passos: [
      {
        tipo: 'explicacao',
        titulo: 'Falar é mais fácil que digitar',
        texto: 'Se escrever com o teclado cansa, grave um áudio: você fala e a mensagem segue com a sua voz. A pessoa encosta e escuta quando puder.',
      },
      {
        tipo: 'explicacao',
        titulo: 'Segure o microfone verde',
        texto: 'Na conversa, quando a faixa de escrever está vazia, o botão verde e redondo à direita tem um microfone. Ponha o dedo nele e SEGURE, sem soltar, enquanto você fala.',
        imagem: {
          arquivo: 'whatsapp/03-escrever.jpg',
          descricao: 'Conversa aberta, com o botão verde do microfone à direita da faixa de escrever',
          marcador: { x: 91, y: 62, texto: 'Segure aqui e fale' },
        },
      },
      {
        tipo: 'pergunta',
        pergunta: 'Para gravar o áudio, o que se faz com o botão do microfone?',
        imagem: { arquivo: 'whatsapp/03-escrever.jpg', descricao: 'Conversa aberta, pronta para escrever' },
        opcoes: [
          { texto: 'Segura o dedo nele enquanto fala', certa: true, marcador: { x: 91, y: 62, texto: 'Este' } },
          { texto: 'Encosta rapidinho e solta' },
        ],
      },
      {
        tipo: 'explicacao',
        titulo: 'Solte para enviar',
        texto: 'Fale perto do celular, sem pressa. Quando terminar, tire o dedo da tela: o áudio é enviado na hora. Se você se arrepender no meio, ainda com o dedo na tela, arraste para a esquerda, até aparecer a lixeira, e solte. O áudio é apagado e não vai para ninguém.',
      },
      {
        tipo: 'explicacao',
        titulo: 'Áudio muito longo',
        texto: 'Se vai falar bastante, não precisa ficar segurando: ainda com o dedo na tela, deslize para cima até aparecer um cadeado e solte. A gravação continua sozinha. Quando terminar, encoste na setinha de enviar.',
      },
      {
        tipo: 'explicacao',
        titulo: 'Ouvir um áudio que chegou',
        texto: 'Um áudio recebido aparece com um triângulo, o botão de tocar. Encoste nele para ouvir. Se estiver num lugar com gente, encoste o celular no ouvido, como numa ligação, para ouvir mais baixo.',
      },
      { tipo: 'fim' },
    ],
  },

  {
    id: 'whatsapp-5',
    icone: 'whatsapp',
    titulo: 'Mandar uma foto',
    resumo: 'Enviar uma foto que você já tirou, ou tirar uma na hora.',
    duracao: '5 minutos',
    passos: [
      {
        tipo: 'explicacao',
        titulo: 'Compartilhe o que você viu',
        texto: 'Uma flor do jardim, o almoço de domingo, o neto na festa: dá para mandar a foto na hora, ou uma que já está guardada no celular.',
      },
      {
        tipo: 'explicacao',
        titulo: 'Encoste no clipe',
        texto: 'Abra a conversa. Na faixa de escrever, do lado direito, tem um desenho de clipe de papel. Encoste nele: abre um quadro com várias opções.',
        imagem: {
          arquivo: 'whatsapp/03-escrever.jpg',
          descricao: 'Conversa aberta, com o clipe de papel dentro da faixa de escrever',
          marcador: { x: 69, y: 62, texto: 'Toque no clipe' },
        },
      },
      {
        tipo: 'pergunta',
        pergunta: 'Qual desenho abre as opções para enviar uma foto?',
        imagem: { arquivo: 'whatsapp/03-escrever.jpg', descricao: 'Conversa aberta, pronta para escrever' },
        opcoes: [
          { texto: 'O clipe de papel', certa: true, marcador: { x: 69, y: 62, texto: 'Este' } },
          { texto: 'O telefone, no alto' },
          { texto: 'A setinha de voltar' },
        ],
      },
      {
        tipo: 'explicacao',
        titulo: 'Escolha de onde vem a foto',
        texto: 'No quadro, encoste em “Galeria” para escolher uma foto que já está no celular. Se o celular pedir licença para ver as fotos, encoste em “Permitir”. Se preferir tirar uma agora, use “Câmera”, ou o desenho de câmera ao lado da faixa de escrever.',
      },
      {
        tipo: 'explicacao',
        titulo: 'Escolha e envie',
        texto: 'Encoste na foto que você quer. Ela abre grande, e você pode escrever uma frase embaixo, se quiser. Depois é só encostar no botão verde e redondo, com a setinha, como na primeira aula.',
      },
      {
        tipo: 'explicacao',
        titulo: 'Antes de enviar, olhe bem',
        texto: 'Confira se a foto é a certa e se não aparece nada que você não queira mostrar, como documentos, cartões ou a tela com senha. Depois de enviada, a pessoa já pode ter visto.',
      },
      { tipo: 'fim' },
    ],
  },

  {
    id: 'whatsapp-6',
    icone: 'whatsapp',
    titulo: 'Cuidado com golpes no WhatsApp',
    resumo: 'Como reconhecer as mentiras mais comuns e não perder dinheiro.',
    duracao: '6 minutos',
    passos: [
      {
        tipo: 'explicacao',
        titulo: 'Existe gente mal-intencionada',
        texto: 'Infelizmente, tem golpistas que mandam mensagem no WhatsApp para enganar. Eles contam com a pressa e com o susto. Esta aula mostra os golpes mais comuns. Quase todos pedem a mesma coisa: dinheiro ou um código.',
      },
      {
        tipo: 'explicacao',
        titulo: 'O código que chega por mensagem',
        texto: 'Às vezes chega por SMS um código de 6 números do WhatsApp. NUNCA passe esse código para ninguém, nem para um amigo, nem para alguém que diga ser do WhatsApp. Quem tem o código pode roubar a sua conta e se passar por você.',
      },
      {
        tipo: 'pergunta',
        pergunta: 'Alguém pede o código de 6 números que chegou no seu celular. O que você faz?',
        opcoes: [
          { texto: 'Não passo para ninguém, em nenhuma hipótese', certa: true },
          { texto: 'Passo, se a pessoa disser que é urgente' },
          { texto: 'Passo, se for alguém da família' },
        ],
      },
      {
        tipo: 'explicacao',
        titulo: '“Oi, mãe, troquei de número”',
        texto: 'Um golpe muito comum: chega mensagem de um número desconhecido, com a foto de um filho ou parente, dizendo que trocou de número e logo pedindo dinheiro, geralmente com pressa. Antes de qualquer coisa, ligue para o número antigo do seu filho, ou ligue para outro parente, e confirme. Se não for ele, não faça nada.',
      },
      {
        tipo: 'pergunta',
        pergunta: 'Um número novo diz ser seu filho e pede dinheiro com urgência. O que fazer?',
        opcoes: [
          { texto: 'Ligar para o número antigo dele, ou para outro parente, e confirmar', certa: true },
          { texto: 'Fazer o pagamento rápido para não deixar ele esperando' },
          { texto: 'Mandar o número do meu cartão para ele resolver' },
        ],
      },
      {
        tipo: 'explicacao',
        titulo: 'Links e prêmios',
        texto: 'Desconfie de mensagem que diz que você ganhou um prêmio, que o banco bloqueou a sua conta ou que existe uma promoção imperdível, principalmente se pedir para encostar num link. Banco de verdade não pede senha por mensagem. Na dúvida, não encoste no link: ligue para o número que está no seu cartão.',
      },
      {
        tipo: 'explicacao',
        titulo: 'Uma proteção a mais',
        texto: 'O WhatsApp tem a “confirmação em duas etapas”: um PIN de 6 números que só você sabe. Para ligar, abra o WhatsApp, encoste nos três pontinhos, depois em “Configurações”, em “Conta” e em “Confirmação em duas etapas”. Peça para alguém de confiança ajudar na primeira vez, e nunca conte o PIN para ninguém.',
      },
      {
        tipo: 'explicacao',
        titulo: 'A regra de ouro',
        texto: 'Se algo pede pressa, dinheiro, senha ou código, pare. Respire e converse com alguém da família antes de fazer qualquer coisa. Ninguém perde nada esperando uns minutos para confirmar.',
      },
      { tipo: 'fim' },
    ],
  },

  {
    id: 'facebook-1',
    icone: 'facebook',
    titulo: 'Ver e curtir fotos no Facebook',
    resumo: 'Olhar as fotos da família e curtir as que você gostar.',
    duracao: '5 minutos',
    passos: [
      {
        tipo: 'explicacao',
        titulo: 'As fotos da família',
        texto: 'No Facebook, parentes e amigos colocam fotos e recados. Nesta aula você vai aprender a olhar essas fotos e a mostrar que gostou.',
      },
      {
        tipo: 'explicacao',
        titulo: 'Abra o Facebook',
        texto: 'Procure o quadrado azul com um “f” branco e encoste nele uma vez.',
        imagem: {
          arquivo: 'facebook/01-procurar.jpg',
          descricao: 'Celular com a busca aberta e o ícone azul do Facebook aparecendo',
          marcador: { x: 15, y: 49, texto: 'O Facebook' },
        },
      },
      {
        tipo: 'explicacao',
        titulo: 'A tela principal',
        texto: 'A primeira tela mostra as novidades de quem você segue. Para ver mais, ponha o dedo no meio da tela e arraste para cima, devagar. É como virar as páginas de um álbum. (Neste print as fotos ficaram borradas para proteger quem aparece.)',
        imagem: {
          arquivo: 'facebook/02-novidades.jpg',
          descricao: 'Tela principal do Facebook, com as fotos borradas',
          marcador: { x: 50, y: 70, texto: 'Arraste para cima' },
        },
      },
      {
        tipo: 'pergunta',
        pergunta: 'Como se faz para ver mais fotos?',
        opcoes: [
          { texto: 'Arrastar o dedo para cima na tela', certa: true },
          { texto: 'Sacudir o celular' },
          { texto: 'Apertar o botão de ligar' },
        ],
      },
      {
        tipo: 'explicacao',
        titulo: 'Veja a foto maior',
        texto: 'Se uma foto chamar a sua atenção, encoste nela uma vez. Ela abre em tamanho grande.',
        imagem: {
          arquivo: 'facebook/02-novidades.jpg',
          descricao: 'Tela principal do Facebook, com uma publicação para tocar',
          marcador: { x: 50, y: 78, texto: 'Toque na foto' },
        },
      },
      {
        tipo: 'explicacao',
        titulo: 'Curta a foto',
        texto: 'Gostou? Embaixo tem um polegar para cima, ao lado de um número. Encoste nele e a pessoa vai saber que você gostou.',
        imagem: {
          arquivo: 'facebook/03-curtir.jpg',
          descricao: 'Publicação aberta, com o polegar de curtir no canto de baixo à esquerda',
          marcador: { x: 8, y: 92, texto: 'Toque para curtir' },
        },
      },
      {
        tipo: 'pergunta',
        pergunta: 'Em qual botão se encosta para curtir?',
        imagem: { arquivo: 'facebook/03-curtir.jpg', descricao: 'Publicação aberta, com os botões embaixo' },
        opcoes: [
          { texto: 'No polegar para cima', certa: true, marcador: { x: 8, y: 92, texto: 'Este' } },
          { texto: 'No balão de conversa, ao lado' },
          { texto: 'No X, no alto da tela' },
        ],
      },
      { tipo: 'fim' },
    ],
  },

  {
    id: 'facebook-2',
    icone: 'facebook',
    titulo: 'Achar um amigo ou parente',
    resumo: 'Procurar uma pessoa pelo nome e pedir amizade.',
    duracao: '5 minutos',
    passos: [
      {
        tipo: 'explicacao',
        titulo: 'Reencontrar quem você conhece',
        texto: 'No Facebook dá para achar parentes, amigos antigos e colegas pelo nome. Quando vocês são amigos, as fotos e os recados de um aparecem para o outro.',
      },
      {
        tipo: 'explicacao',
        titulo: 'Encoste na lupa',
        texto: 'No alto da tela tem uma lupa. Encoste nela. O teclado aparece para você escrever.',
        imagem: {
          arquivo: 'facebook/02-novidades.jpg',
          descricao: 'Tela principal do Facebook, com a lupa de busca no alto',
          marcador: { x: 82, y: 6.5, texto: 'Toque na lupa' },
        },
      },
      {
        tipo: 'pergunta',
        pergunta: 'Qual desenho se usa para procurar uma pessoa?',
        imagem: { arquivo: 'facebook/02-novidades.jpg', descricao: 'Tela principal do Facebook, com os botões no alto' },
        opcoes: [
          { texto: 'A lupa', certa: true, marcador: { x: 82, y: 6.5, texto: 'Esta' } },
          { texto: 'A casinha' },
          { texto: 'O sininho' },
        ],
      },
      {
        tipo: 'explicacao',
        titulo: 'Escreva o nome',
        texto: 'Escreva o nome da pessoa, de preferência o nome e o sobrenome, e encoste na lupa do teclado. Aparece uma lista. Olhe a foto e a cidade para ter certeza de que é a pessoa certa: existem muitas com o mesmo nome.',
      },
      {
        tipo: 'explicacao',
        titulo: 'Peça amizade',
        texto: 'Encoste no nome da pessoa certa para abrir o perfil dela. Se aparecer o botão azul “Adicionar amigo”, encoste nele. Quando ela aceitar, vocês passam a ser amigos. Pode demorar um dia ou mais, é normal.',
      },
      {
        tipo: 'explicacao',
        titulo: 'E quando alguém pede a SUA amizade',
        texto: 'Se alguém pedir para ser seu amigo, aceite só quem você realmente conhece. Pedido de desconhecido, principalmente de perfil com poucas fotos, pode ser golpe. Na dúvida, não aceite.',
      },
      { tipo: 'fim' },
    ],
  },

  {
    id: 'facebook-3',
    icone: 'facebook',
    titulo: 'Conversar com alguém pelo Messenger',
    resumo: 'Mandar mensagens para os seus amigos do Facebook.',
    duracao: '4 minutos',
    passos: [
      {
        tipo: 'explicacao',
        titulo: 'O Messenger',
        texto: 'O Messenger é a parte do Facebook para conversar por mensagem, parecido com o WhatsApp. Dá para escrever, mandar fotos e fazer ligações com os seus amigos do Facebook.',
      },
      {
        tipo: 'explicacao',
        titulo: 'Encoste no balãozinho',
        texto: 'No alto da tela do Facebook, do lado direito, tem um desenho de balão de conversa com um raiozinho. Encoste nele.',
        imagem: {
          arquivo: 'facebook/02-novidades.jpg',
          descricao: 'Tela principal do Facebook, com o botão do Messenger no canto de cima à direita',
          marcador: { x: 94, y: 6.5, texto: 'Toque aqui' },
        },
      },
      {
        tipo: 'explicacao',
        titulo: 'Se pedir um aplicativo',
        texto: 'Em alguns celulares o Facebook pede para instalar o aplicativo “Messenger”, que é gratuito. Se pedir, faça como na aula da Play Store: procure “Messenger”, confira que a empresa é a Meta Platforms e encoste em “Instalar”.',
      },
      {
        tipo: 'explicacao',
        titulo: 'Escolha a pessoa e escreva',
        texto: 'Vai aparecer a lista das suas conversas. Encoste no nome de quem você quer falar, escreva na faixa de baixo e encoste na setinha para enviar. É igualzinho ao WhatsApp.',
      },
      {
        tipo: 'pergunta',
        pergunta: 'Para que serve o Messenger?',
        opcoes: [
          { texto: 'Para conversar por mensagem com amigos do Facebook', certa: true },
          { texto: 'Para ver as fotos da família' },
          { texto: 'Para instalar aplicativos' },
        ],
      },
      { tipo: 'fim' },
    ],
  },

  {
    id: 'facebook-4',
    icone: 'facebook',
    titulo: 'Comentar numa foto',
    resumo: 'Escrever um recado embaixo da foto de alguém.',
    duracao: '4 minutos',
    passos: [
      {
        tipo: 'explicacao',
        titulo: 'Deixe um recado',
        texto: 'Curtir é bom, mas um recado carinhoso é melhor ainda. Comentar é escrever embaixo da foto ou da publicação, e todos os amigos da pessoa podem ler.',
      },
      {
        tipo: 'explicacao',
        titulo: 'Encoste no balãozinho',
        texto: 'Embaixo da publicação, ao lado do polegar de curtir, tem um desenho de balão de conversa com um número. Encoste nele.',
        imagem: {
          arquivo: 'facebook/03-curtir.jpg',
          descricao: 'Publicação aberta, com o balão de comentários ao lado do polegar',
          marcador: { x: 31, y: 92, texto: 'Toque para comentar' },
        },
      },
      {
        tipo: 'pergunta',
        pergunta: 'Qual desenho abre a área de comentários?',
        imagem: { arquivo: 'facebook/03-curtir.jpg', descricao: 'Publicação aberta, com os botões embaixo' },
        opcoes: [
          { texto: 'O balão de conversa', certa: true, marcador: { x: 31, y: 92, texto: 'Este' } },
          { texto: 'A seta que sai para a direita' },
          { texto: 'O X, no alto da tela' },
        ],
      },
      {
        tipo: 'explicacao',
        titulo: 'Escreva e envie',
        texto: 'Encoste na faixa que diz algo como “Escreva um comentário”, digite a sua mensagem e encoste na setinha ao lado para publicar. Pronto: seu recado aparece embaixo da foto.',
      },
      {
        tipo: 'explicacao',
        titulo: 'Pense antes de escrever',
        texto: 'O que você escreve num comentário pode ser lido por muita gente. Não coloque telefone, endereço nem dados do banco. Se escreveu algo errado, encoste e segure no seu comentário: aparece a opção de apagar.',
      },
      { tipo: 'fim' },
    ],
  },

  {
    id: 'facebook-5',
    icone: 'facebook',
    titulo: 'Publicar uma foto no seu Facebook',
    resumo: 'Compartilhar uma foto ou um recado com os seus amigos.',
    duracao: '5 minutos',
    passos: [
      {
        tipo: 'explicacao',
        titulo: 'A sua vez de mostrar',
        texto: 'Publicar é colocar uma foto ou um recado no seu perfil, para os seus amigos verem. Quem for seu amigo vai poder curtir e comentar.',
      },
      {
        tipo: 'explicacao',
        titulo: 'Encoste no sinal de mais',
        texto: 'No alto da tela tem um quadradinho com um sinal de “+”. Encoste nele. Pode aparecer uma lista com “Publicação”, “Story” e outras opções: escolha “Publicação”.',
        imagem: {
          arquivo: 'facebook/02-novidades.jpg',
          descricao: 'Tela principal do Facebook, com o botão de mais no alto',
          marcador: { x: 70, y: 6.5, texto: 'Toque no “+”' },
        },
      },
      {
        tipo: 'pergunta',
        pergunta: 'Qual botão começa uma nova publicação?',
        imagem: { arquivo: 'facebook/02-novidades.jpg', descricao: 'Tela principal do Facebook, com os botões no alto' },
        opcoes: [
          { texto: 'O quadradinho com o sinal de “+”', certa: true, marcador: { x: 70, y: 6.5, texto: 'Este' } },
          { texto: 'O sininho' },
          { texto: 'A casinha' },
        ],
      },
      {
        tipo: 'explicacao',
        titulo: 'Escreva e escolha a foto',
        texto: 'Escreva o que quiser, por exemplo “Bom dia a todos!”. Para juntar uma foto, encoste no desenho de fotos ou em “Foto” e escolha uma da sua galeria, como no WhatsApp. Se o celular pedir licença para ver as fotos, encoste em “Permitir”.',
      },
      {
        tipo: 'explicacao',
        titulo: 'Confira quem vai ver',
        texto: 'Perto do seu nome aparece quem pode ver a publicação: “Amigos” ou “Público”. Em “Público”, qualquer pessoa vê, até quem você não conhece. Para a família, deixe em “Amigos”. Depois, encoste em “Publicar”.',
      },
      {
        tipo: 'pergunta',
        pergunta: 'Quem vê a publicação quando está marcado “Amigos”?',
        opcoes: [
          { texto: 'Só os meus amigos do Facebook', certa: true },
          { texto: 'Qualquer pessoa da internet' },
        ],
      },
      { tipo: 'fim' },
    ],
  },

  {
    id: 'facebook-6',
    icone: 'facebook',
    titulo: 'Cuidado com golpes no Facebook',
    resumo: 'Perfis falsos, ofertas boas demais e como se proteger.',
    duracao: '5 minutos',
    passos: [
      {
        tipo: 'explicacao',
        titulo: 'Nem tudo é o que parece',
        texto: 'No Facebook também existem golpes. Quase sempre o golpista usa uma foto bonita, uma história triste ou uma oferta boa demais para chamar a sua atenção. Veja como se proteger.',
      },
      {
        tipo: 'explicacao',
        titulo: 'Perfil falso de parente',
        texto: 'Golpistas copiam a foto de uma pessoa, criam outro perfil e pedem amizade a quem a conhece. Depois pedem dinheiro emprestado. Se você já é amigo da pessoa e chega um segundo pedido igual, desconfie: ligue para ela e pergunte se abriu outra conta.',
      },
      {
        tipo: 'pergunta',
        pergunta: 'Chegou um pedido de amizade de um parente que você já tem como amigo. O que fazer?',
        opcoes: [
          { texto: 'Ligar para ele e perguntar, antes de aceitar', certa: true },
          { texto: 'Aceitar logo, é parente' },
        ],
      },
      {
        tipo: 'explicacao',
        titulo: 'Ofertas boas demais',
        texto: 'Anúncio de aparelho caríssimo por preço baixíssimo, de prêmio ou de “ganhe dinheiro de casa” costuma ser golpe. Pagar adiantado para receber algo depois é um sinal de alerta. Compre só de lojas que você conhece.',
      },
      {
        tipo: 'explicacao',
        titulo: 'Nunca dê a senha',
        texto: 'O Facebook nunca pede a sua senha por mensagem. Se chegar um aviso dizendo que a sua conta será apagada, e pedindo que você entre num link e coloque a senha, é falso. Apague a mensagem.',
      },
      {
        tipo: 'pergunta',
        pergunta: 'Uma mensagem diz que sua conta será apagada se você não entrar num link e digitar sua senha. O que fazer?',
        opcoes: [
          { texto: 'Ignorar e apagar a mensagem', certa: true },
          { texto: 'Entrar no link e digitar a senha' },
        ],
      },
      {
        tipo: 'explicacao',
        titulo: 'Se algo parecer estranho',
        texto: 'Pare e converse com alguém da família. Se você acha que alguém entrou na sua conta, peça ajuda para trocar a senha. Segurança é mais importante do que a pressa.',
      },
      { tipo: 'fim' },
    ],
  },

  {
    id: 'playstore-1',
    icone: 'playstore',
    titulo: 'Instalar um aplicativo na Play Store',
    resumo: 'Procurar e baixar um aplicativo novo, como o Facebook, no seu celular Android.',
    duracao: '6 minutos',
    passos: [
      {
        tipo: 'explicacao',
        titulo: 'A loja de aplicativos',
        texto: 'A Play Store é a loja de aplicativos do celular Android. É por ela que se instala um aplicativo novo. A maioria é de graça, e quando algum for pago o preço aparece no botão, antes de você comprar. Nesta aula vamos instalar o Facebook, como exemplo.',
      },
      {
        tipo: 'explicacao',
        titulo: 'Abra a Play Store',
        texto: 'Procure o ícone com um triângulo colorido, nas cores azul, verde, amarelo e vermelho. Encoste nele uma vez.',
        imagem: {
          arquivo: 'playstore/01-procurar.jpg',
          descricao: 'Celular com a busca aberta e o ícone colorido da Play Store aparecendo',
          marcador: { x: 15, y: 49, texto: 'A Play Store' },
        },
      },
      {
        tipo: 'explicacao',
        titulo: 'A tela da loja',
        texto: 'Esta é a loja. Embaixo tem cinco botões. Para procurar um aplicativo, encoste em “Pesquisa”, a lupa.',
        imagem: {
          arquivo: 'playstore/02-loja.jpg',
          descricao: 'Tela inicial da Play Store, com os botões Jogos, Apps, Pesquisa, Livros e Você embaixo',
          marcador: { x: 50, y: 91, texto: 'Toque em Pesquisa' },
        },
      },
      {
        tipo: 'explicacao',
        titulo: 'Procure pelo nome',
        texto: 'No alto da tela tem uma faixa de busca. Encoste nela e escreva o nome do aplicativo que você quer. Nós vamos escrever “Facebook”.',
        imagem: {
          arquivo: 'playstore/03-busca.jpg',
          descricao: 'Tela de pesquisa da Play Store, com a faixa de busca no alto',
          marcador: { x: 43, y: 7, texto: 'Toque aqui para procurar' },
        },
      },
      {
        tipo: 'pergunta',
        pergunta: 'Onde se encosta para procurar um aplicativo?',
        imagem: { arquivo: 'playstore/03-busca.jpg', descricao: 'Tela de pesquisa da Play Store' },
        opcoes: [
          { texto: 'Na faixa de busca, no alto da tela', certa: true, marcador: { x: 43, y: 7, texto: 'Este' } },
          { texto: 'No botão de ligar do celular' },
          { texto: 'Na lista de jogos, no meio da tela' },
        ],
      },
      {
        tipo: 'explicacao',
        titulo: 'Escolha o certo',
        texto: 'Vão aparecer os resultados. Escolha o que tem exatamente o nome que você digitou, e confira a empresa embaixo: o Facebook é da “Meta Platforms”. Cuidado: alguns aplicativos copiam o nome dos famosos. Se o nome estiver um pouco diferente, não instale.',
        imagem: {
          arquivo: 'playstore/04-resultados.jpg',
          descricao: 'Resultado da busca por Facebook, com o aplicativo da Meta Platforms no alto',
          marcador: { x: 30, y: 14, texto: 'Toque no Facebook' },
        },
      },
      {
        tipo: 'explicacao',
        titulo: 'Instale',
        texto: 'Na página do aplicativo, encoste no botão azul “Instalar”. Uma barrinha vai encher enquanto o aplicativo baixa. Pode demorar um pouco, isso é normal.',
        imagem: {
          arquivo: 'playstore/05-instalar.jpg',
          descricao: 'Página do Facebook na Play Store, com o botão Instalar',
          marcador: { x: 50, y: 33, texto: 'Toque em Instalar' },
        },
      },
      {
        tipo: 'pergunta',
        pergunta: 'Para baixar o aplicativo, em qual botão se encosta?',
        imagem: { arquivo: 'playstore/05-instalar.jpg', descricao: 'Página do Facebook na Play Store' },
        opcoes: [
          { texto: 'No botão azul “Instalar”', certa: true, marcador: { x: 50, y: 33, texto: 'Este' } },
          { texto: 'Na seta de voltar, no alto da tela' },
          { texto: 'Nas fotos de exemplo, no meio da tela' },
        ],
      },
      {
        tipo: 'explicacao',
        titulo: 'Abra e use',
        texto: 'Quando terminar de baixar, o botão “Instalar” vira “Abrir”. Encoste nele para usar o aplicativo. O ícone também aparece na tela do celular.',
        imagem: {
          arquivo: 'playstore/06-abrir.jpg',
          descricao: 'Facebook instalado, com os botões Desinstalar e Abrir',
          marcador: { x: 73, y: 24, texto: 'Toque em Abrir' },
        },
      },
      { tipo: 'fim' },
    ],
  },

  {
    id: 'playstore-2',
    icone: 'playstore',
    titulo: 'Apagar um aplicativo que você não usa',
    resumo: 'Liberar espaço no celular tirando o que não precisa.',
    duracao: '4 minutos',
    passos: [
      {
        tipo: 'explicacao',
        titulo: 'Por que apagar?',
        texto: 'Cada aplicativo ocupa um pedaço da memória do celular. Se a memória enche, o celular fica lento e não deixa instalar nem tirar fotos. Apagar um aplicativo que você não usa não apaga nada importante: dá para instalar de novo quando quiser.',
      },
      {
        tipo: 'explicacao',
        titulo: 'Procure o aplicativo na loja',
        texto: 'Abra a Play Store, encoste em “Pesquisa” e escreva o nome do aplicativo que quer apagar, como você aprendeu na aula de instalar. Encoste no nome dele na lista.',
        imagem: {
          arquivo: 'playstore/04-resultados.jpg',
          descricao: 'Resultado da busca por Facebook, com o aplicativo no alto da lista',
          marcador: { x: 30, y: 14, texto: 'Toque no nome' },
        },
      },
      {
        tipo: 'explicacao',
        titulo: 'Encoste em Desinstalar',
        texto: 'Se o aplicativo já estiver no celular, aparecem dois botões: “Desinstalar” e “Abrir”. Encoste em “Desinstalar” e confirme em “OK” (ou “Desinstalar”) quando o celular perguntar.',
        imagem: {
          arquivo: 'playstore/06-abrir.jpg',
          descricao: 'Aplicativo instalado, com os botões Desinstalar e Abrir',
          marcador: { x: 27, y: 24, texto: 'Toque em Desinstalar' },
        },
      },
      {
        tipo: 'pergunta',
        pergunta: 'Qual botão tira o aplicativo do celular?',
        imagem: { arquivo: 'playstore/06-abrir.jpg', descricao: 'Aplicativo instalado, com dois botões' },
        opcoes: [
          { texto: 'O “Desinstalar”', certa: true, marcador: { x: 27, y: 24, texto: 'Este' } },
          { texto: 'O “Abrir”' },
        ],
      },
      {
        tipo: 'explicacao',
        titulo: 'Cuidado com o que apagar',
        texto: 'Não apague aplicativos que vieram com o celular e que você não conhece, nem os que o seu banco ou a sua família pediram para você ter. Na dúvida, pergunte a alguém antes. Os seus dados do WhatsApp e do Facebook ficam guardados na conta, mas não deixe de ter ajuda para isso.',
      },
      { tipo: 'fim' },
    ],
  },

  {
    id: 'playstore-3',
    icone: 'playstore',
    titulo: 'Atualizar os aplicativos',
    resumo: 'Manter tudo funcionando e mais seguro.',
    duracao: '4 minutos',
    passos: [
      {
        tipo: 'explicacao',
        titulo: 'Por que atualizar?',
        texto: 'De tempos em tempos, os aplicativos ganham versões novas que corrigem erros e deixam o uso mais seguro. Quando um aplicativo para de funcionar direito, muitas vezes é só falta de atualização.',
      },
      {
        tipo: 'explicacao',
        titulo: 'Abra a Play Store',
        texto: 'Abra a Play Store. No alto da tela, do lado direito, tem uma bolinha com a sua foto ou uma letra. Encoste nela para abrir o seu menu.',
        imagem: {
          arquivo: 'playstore/02-loja.jpg',
          descricao: 'Tela inicial da Play Store, com o círculo da sua conta no canto de cima à direita',
          marcador: { x: 91, y: 7, texto: 'Toque na sua conta' },
        },
      },
      {
        tipo: 'explicacao',
        titulo: 'Gerenciar apps',
        texto: 'No menu, encoste em “Gerenciar apps e dispositivos”. Na tela que abrir, se houver atualizações, aparece algo como “Atualizações disponíveis”, com um botão “Atualizar tudo”. Encoste nele.',
      },
      {
        tipo: 'explicacao',
        titulo: 'Use o Wi-Fi',
        texto: 'Atualizar muitos aplicativos de uma vez gasta bastante internet. Faça isso em casa, com o Wi-Fi ligado, para não gastar os dados do plano. Pode deixar o celular carregando enquanto atualiza.',
      },
      {
        tipo: 'pergunta',
        pergunta: 'Qual é o melhor lugar para atualizar vários aplicativos?',
        opcoes: [
          { texto: 'Em casa, no Wi-Fi', certa: true },
          { texto: 'Na rua, usando os dados do plano' },
        ],
      },
      { tipo: 'fim' },
    ],
  },

  {
    id: 'playstore-4',
    icone: 'playstore',
    titulo: 'Como saber se um aplicativo é confiável',
    resumo: 'Os sinais que ajudam a não instalar um aplicativo falso.',
    duracao: '5 minutos',
    passos: [
      {
        tipo: 'explicacao',
        titulo: 'Nem todo aplicativo presta',
        texto: 'Na Play Store há milhões de aplicativos. A maioria é boa, mas alguns são cópias falsas, feitos para roubar dados ou cobrar dinheiro. Antes de instalar, olhe alguns sinais.',
      },
      {
        tipo: 'explicacao',
        titulo: 'Quem fez o aplicativo?',
        texto: 'Logo embaixo do nome fica o nome da empresa. O Facebook, por exemplo, é da “Meta Platforms, Inc.”. Se o nome for muito diferente do que você espera, como um nome estranho de pessoa, desconfie.',
        imagem: {
          arquivo: 'playstore/05-instalar.jpg',
          descricao: 'Página do Facebook, mostrando o nome da empresa embaixo do nome do aplicativo',
          marcador: { x: 47, y: 16.5, texto: 'Confira a empresa' },
        },
      },
      {
        tipo: 'pergunta',
        pergunta: 'Onde se vê quem fez o aplicativo?',
        imagem: { arquivo: 'playstore/05-instalar.jpg', descricao: 'Página de um aplicativo na Play Store' },
        opcoes: [
          { texto: 'Embaixo do nome do aplicativo', certa: true, marcador: { x: 47, y: 16.5, texto: 'Aqui' } },
          { texto: 'No botão azul “Instalar”' },
          { texto: 'Nas fotos de exemplo' },
        ],
      },
      {
        tipo: 'explicacao',
        titulo: 'Avaliações e quantidade de baixados',
        texto: 'Abaixo do nome aparece uma nota com estrela e o número de pessoas que avaliaram. Aplicativos conhecidos têm muitas avaliações e milhões de pessoas que já baixaram. Um aplicativo com poucas avaliações e nome parecido com o de um famoso merece cuidado.',
      },
      {
        tipo: 'explicacao',
        titulo: 'Cuidado com o que ele pede',
        texto: 'Depois de instalar, o aplicativo pode pedir licença para usar a câmera, o microfone, os contatos ou a localização. Pense: isso faz sentido para o que ele faz? Uma lanterna não precisa dos seus contatos. Se não faz sentido, encoste em “Não permitir”.',
      },
      {
        tipo: 'explicacao',
        titulo: 'Nunca instale por link de mensagem',
        texto: 'Se alguém mandar um link por WhatsApp ou SMS dizendo “instale este aplicativo”, não instale. Procure o aplicativo sempre pela Play Store, pelo nome, como aprendeu. O banco também só indica aplicativos pela loja oficial.',
      },
      {
        tipo: 'pergunta',
        pergunta: 'Alguém manda um link pelo WhatsApp dizendo para instalar um aplicativo. O que fazer?',
        opcoes: [
          { texto: 'Não instalar por esse link, procurar pelo nome na Play Store', certa: true },
          { texto: 'Instalar logo, para ver o que é' },
        ],
      },
      { tipo: 'fim' },
    ],
  },
];

// No Node, o servidor e os testes leem este arquivo com require; no navegador, ele só define AULAS.
if (typeof module !== 'undefined') module.exports = AULAS;
