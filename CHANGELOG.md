# Changelog

## 0.2.0

- Cada desafio pode dizer quando o Círculo **perde** (`perdeQuando`), ao lado de quando vence.
- Cada etapa mostra o que conta como **sucesso** e como **falha** (`sucesso`, `falha`), na lista do desafio e na janela da etapa.
- **Regras da cena** à vista dos jogadores, resumidas e com a página do livro: influência social, gambits, Defend Other, combate, anima, qualidades sociais e imaterial. O desafio e a etapa escolhem as regras em `regras`, e aceitam regras próprias da cena (`{ titulo, texto }`).
- Toda etapa com rolagem social mostra sozinha as regras de influência social. A janela da etapa abre as regras dela e deixa as outras regras da cena à mão, fechadas.

## 0.1.3

- Dados do Dice So Nice no tema Kult: sistema "Reta Final (Kult)" e conjunto de cores com d10 preto, aresta e filete cor de sangue e números em osso na fonte IM Fell English SC. Fica como padrão para quem não escolheu outro dado nas configurações do Dice So Nice.

## 0.1.2

- O título das janelas de desafio e de etapa aparece de novo. O tema claro do núcleo o deixava quase preto.
- Os botões de rolar crescem com o texto e não cortam mais o nome da rolagem.
- A barra de progresso da etapa mostra o rótulo inteiro, com texto escuro sobre o papel.
- O estado "Pendente" das etapas tem contraste AA.
- Os botões de ícone dos painéis têm de fato 26×26 px.

## 0.1.1

- Acessibilidade e legibilidade pela WCAG 2.2 (nível AA):
  - Textos e ícones com contraste de pelo menos 4,5:1. O vermelho-sangue sobre fundo escuro virou brasa, e o verde e o vermelho sobre o papel ficaram mais escuros.
  - Foco visível em todos os controles. Tudo funciona pelo teclado, inclusive restaurar o painel minimizado.
  - Controles com área mínima de 24×24 px. Letras miúdas ficaram maiores.
  - Botões só de ícone têm nome para leitores de tela. Abas, estados e seleções anunciam o estado atual.
  - Desafios e etapas concluídos não ficam mais translúcidos.
  - Respeita "reduzir movimento" e o modo de alto contraste do sistema.
- O tema Kult usa brasa nos destaques da interface do Foundry e mostra o foco do teclado.
- Os títulos das janelas de desafio e etapa voltam a aparecer, e os títulos de seção têm o tamanho certo.
- Os nomes longos de contadores não quebram mais a barra no painel.
- NPCs criados pelo Essence Antagonist Forge contam como inimigos em qualquer pasta, salvo nas pastas de aliados.
- Corrige um erro ao abrir pela primeira vez a janela de um desafio ou de uma etapa.

## 0.1.0

- Painel do Círculo, com abas para os semideuses atuais, os ascendidos e os possíveis inimigos: vida, motes, anima, Power, Will, defesas, Resolve, pools e grupo de batalha. O mestre revela inimigos aos jogadores e move semideuses para os ascendidos.
- Painel da Reta Final, com os desafios do mundo. Cada desafio e cada etapa abrem na sua própria janela, com contadores, marcos, perigos ligados às fichas, níveis de vitória e histórico.
- Rolagens das etapas abrem o rolador do sistema Exalted Essence e devolvem os sucessos à etapa: dificuldade ou Resolve, faixas de resultado, progresso, contadores e cartão no chat.
- Editor, importação e exportação dos desafios em JSON.
- Tema Kult para a interface do Foundry e para as janelas do módulo.
