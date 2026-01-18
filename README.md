# Tressette Online

Este é um projeto de um jogo de cartas Tressette implementado em Next.js e TypeScript. Ele permite que até quatro jogadores (em duas equipes) joguem uns contra os outros ou contra bots.

Para uma documentação técnica completa sobre a arquitetura, regras do jogo, estrutura da API e componentes do frontend, por favor, consulte o arquivo [DOCUMENTATION.md](DOCUMENTATION.md).

## Como Iniciar

1.  **Instale as dependências:**
    ```bash
    npm install
    ```

2.  **Inicie o servidor de desenvolvimento:**
    ```bash
    npm run dev
    ```

3.  Abra [http://localhost:3000](http://localhost:3000) no seu navegador para começar a jogar.

## Funcionalidades

- **Lobby de Jogo**: Crie ou junte-se a um lobby para jogar.
- **Multiplayer em Tempo Real**: Jogue com até 4 jogadores com atualizações de estado em tempo real usando Server-Sent Events (SSE).
- **Suporte a Bots**: Adicione bots para preencher os lugares vazios e jogar contra a IA.
- **Lógica de Jogo Completa**: Implementação completa das regras do Tressette, incluindo pontuação e turnos.
- **Baralhos customizáveis**: Escolha entre baralhos (padrão 139) e reorganize suas cartas arrastando para ordenar como quiser.
- **UI Interativa**: Uma interface de usuário clara e funcional para visualizar a mesa, sua mão e as informações do jogo.
- **Recomeçar e Sair**: Opções para reiniciar uma partida ou sair do lobby.
