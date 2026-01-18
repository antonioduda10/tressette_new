# Documentação do Projeto Tressette Online

## 1. Visão Geral

Este projeto é uma implementação web do clássico jogo de cartas Tressette, desenvolvido com Next.js, React e TypeScript. A aplicação permite que até quatro jogadores (humanos ou bots) participem de uma partida em tempo real, com gerenciamento de estado no servidor e comunicação via Server-Sent Events (SSE).

O foco foi criar uma arquitetura robusta, separando a lógica do jogo (motor), o estado do servidor (hub) e a interface do usuário (frontend), permitindo uma experiência fluida e reativa.

## 2. Tecnologias Utilizadas

- **Framework:** Next.js 15+ (com App Router)
- **Linguagem:** TypeScript
- **Estilização:** Tailwind CSS
- **Comunicação em Tempo Real:** Server-Sent Events (SSE)
- **Gerenciamento de Pacotes:** npm

## 3. Estrutura do Projeto

O código-fonte está organizado da seguinte forma:

```
/src
├── app/
│   ├── api/                    # Endpoints da API (backend)
│   │   └── lobby/[lobbyId]/
│   ├── globals.css             # Estilos globais
│   ├── layout.tsx              # Layout principal da aplicação
│   └── page.tsx                # Componente principal da página (UI do jogo)
│
├── components/                 # Componentes React reutilizáveis
│   ├── Card.tsx                # Renderização visual de uma carta
│   ├── Hand.tsx                # Renderização da mão de um jogador
│   ├── PlayerInfo.tsx          # Painel de informações de um jogador
│   └── Table.tsx               # Mesa de jogo onde as cartas são jogadas
│
└── lib/
    └── tressette/              # Lógica central e motor do jogo
        ├── bot.ts              # Inteligência Artificial para os bots
        ├── engine.ts           # Regras, ações e motor principal do jogo
        ├── hub.ts              # Gerenciador de estado das partidas (in-memory)
        ├── sse.ts              # Lógica para o stream de Server-Sent Events
        └── types.ts            # Definições de tipos e interfaces do jogo
```

## 4. Lógica do Jogo (`src/lib/tressette`)

O coração do jogo reside neste diretório, que é totalmente independente do framework.

### `types.ts`

Define todas as estruturas de dados essenciais:

- `Suit`: Naipes do baralho (`clubs`, `diamonds`, `hearts`, `spades`).
- `Rank`: Valores das cartas (`ace`, `2`, `3`, `4`, `5`, `6`, `7`, `jack`, `queen`, `king`).
- `Card`: Representa uma carta individual com `id`, `suit` e `rank`.
- `PlayerState`: Representa um jogador com `id`, `name` e um campo opcional `isBot`.
- `GameState`: O objeto central que descreve o estado completo de uma partida, incluindo jogadores, times, mãos, turno atual, placar e status (`waiting`, `playing`, `finished`).
- `rankOrder`: Array que define a força das cartas (de `3` a `4`).
- `rankPoints`: Mapeamento que define a pontuação de cada carta.

### `engine.ts`

Contém as funções puras que manipulam o `GameState`, aplicando as regras do Tressette.

- `createGame()`: Cria um novo estado de jogo vazio.
- `joinGame()`: Adiciona um jogador humano à partida.
- `addBot()`: Adiciona um jogador controlado por IA.
- `leaveGame()`: Remove um jogador (humano ou bot) da mesa, apenas se a partida não estiver em andamento.
- `startGame()`: Valida se há 4 jogadores, distribui as 10 cartas para cada um, define os times e inicia a partida.
- `legalMoves()`: Retorna a lista de cartas que um jogador pode jogar, com base no naipe da vaza atual e nas cartas em sua mão.
- `playCard()`: Valida e executa a jogada de um jogador, atualiza o estado da vaza e passa o turno. Se a vaza estiver completa, calcula o vencedor, distribui os pontos e inicia a próxima vaza.
- `trickWinner()`: Determina o vencedor de uma vaza com base na carta mais forte do naipe de saída.
- `addPoints()`: Calcula e adiciona os pontos de uma vaza ao placar do jogador e do time. A última vaza concede um ponto de bônus.

### `bot.ts`

Implementa a inteligência artificial para os jogadores controlados pelo computador.

- `chooseBotMove()`: Define a estratégia do bot:
  1. Se for o primeiro a jogar, joga uma carta de valor médio para sondar o jogo.
  2. Se a vaza já começou, tenta jogar a carta mais fraca possível que ainda vença a vaza.
  3. Se não puder vencer, descarta a carta mais fraca que tiver.
- `shouldBotPlay()`: Verifica se é o turno de um bot, sinalizando que uma jogada automática deve ser processada.

### `hub.ts`

Atua como um gerenciador de estado centralizado e em memória para todas as partidas ativas.

- **`LobbyHub` (classe):**
  - `games`: Um `Map` que armazena o `GameState` de cada lobby (partida).
  - `listeners`: Um `Map` que gerencia as inscrições (subscriptions) de clientes para cada lobby, permitindo a notificação em tempo real.
  - `notify()`: Envia o estado atualizado do jogo para todos os clientes inscritos no lobby. Após notificar, dispara `processBotTurns`.
  - `processBotTurns()`: Um método assíncrono que verifica se é a vez de um bot. Se for, ele aguarda um curto período (para simular "pensamento"), escolhe a jogada e a executa, notificando todos novamente.
  - Métodos públicos (`join`, `leave`, `start`, `play`, `addBot`, `reset`) que recebem as ações da API, as delegam para o `engine` e notificam os clientes.

### `sse.ts`

Gerencia a conexão de streaming com o cliente.

- `streamLobby()`: Cria uma `ReadableStream` que se inscreve no `LobbyHub`. Quando o hub notifica uma mudança, o `sse.ts` formata o dado e o envia para o cliente via SSE, garantindo que a UI esteja sempre sincronizada.

## 5. API (Backend)

Os endpoints da API, localizados em `src/app/api/lobby/[lobbyId]`, são a ponte entre o frontend e o `LobbyHub`.

- `POST /join`: Adiciona um jogador humano.
- `POST /leave`: Remove um jogador da mesa.
- `POST /addbot`: Adiciona um bot à mesa.
- `POST /start`: Inicia a partida.
- `POST /play`: Executa uma jogada de carta.
- `POST /reset`: Reinicia a mesa para um novo jogo.
- `GET /state`: Obtém o estado atual do jogo (usado para sincronização manual).
- `GET /stream`: Abre uma conexão SSE para receber atualizações em tempo real.

## 6. Frontend

A interface do usuário é construída com React e componentes estilizados com Tailwind CSS.

- **`page.tsx`:**
  - Gerencia o estado local da UI (`player`, `state`, `error`, etc.).
  - Usa `useEffect` para se conectar ao endpoint `/stream` e receber atualizações do `GameState`, renderizando a tela novamente a cada mudança.
  - Contém as funções (`handleJoin`, `handlePlay`, etc.) que fazem `fetch` para os endpoints da API para disparar ações.
  - Renderiza a tela de login ou a mesa de jogo, dependendo se o usuário já entrou na partida.

- **Componentes (`/src/components`):**
  - `Card.tsx`: Um componente sofisticado que renderiza uma carta de baralho com design realista, incluindo naipes, números, figuras (Rei, Dama, Valete) e pips (os símbolos de naipe no corpo da carta) distribuídos corretamente.
  - `Hand.tsx`: Exibe as cartas na mão do jogador, destacando as que são permitidas para a jogada atual.
  - `Table.tsx`: Mostra as cartas jogadas na vaza atual no centro da tela.
  - `PlayerInfo.tsx`: Exibe o nome, time, placar e status de cada jogador, indicando com um ícone (🤖) se é um bot.

## 7. Regras do Tressette (Versão Implementada)

- **Jogadores:** 4, divididos em duas duplas (Time A e Time B).
- **Baralho:** 40 cartas, removendo 8, 9 e 10 de um baralho padrão.
- **Ordem de Força:** 3, 2, Ás, Rei, Dama, Valete, 7, 6, 5, 4.
- **Distribuição:** 10 cartas para cada jogador.
- **Objetivo:** Fazer mais pontos que a dupla adversária.
- **Pontuação:**
  - Ás, 2 e 3: 1 ponto cada.
  - Rei, Dama e Valete: 1/3 de ponto cada.
  - Última vaza: 1 ponto de bônus para quem a vencer.
- **Jogabilidade:**
  - O primeiro jogador de uma vaza define o naipe.
  - Os demais jogadores devem seguir o naipe, se tiverem cartas dele.
  - Se um jogador não tiver o naipe, pode jogar qualquer carta.
  - Vence a vaza quem jogar a carta mais forte do naipe de saída.
  - O vencedor da vaza começa a próxima.

## 8. Como Executar o Projeto

1.  **Instalar dependências:**
    ```bash
    npm install
    ```

2.  **Executar em modo de desenvolvimento:**
    ```bash
    npm run dev
    ```
    A aplicação estará disponível em `http://localhost:3000`.

3.  **Compilar para produção:**
    ```bash
    npm run build
    ```

4.  **Iniciar o servidor de produção:**
    ```bash
    npm run start
    ```
