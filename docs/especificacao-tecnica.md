# Documentação Técnica — Sintonia de Casais (Jogo Web Multiplayer)

## 1. Visão Geral do Produto

Aplicação web multiplayer em tempo real, **mobile-first**, executada diretamente no **navegador (browser)** sem necessidade de instalação em lojas de aplicativos. O objetivo é proporcionar uma experiência social rápida e universal (iOS, Android e Desktop) na qual grupos de amigos divididos em **casais** testam o quanto se conhecem respondendo perguntas simultâneas sobre si mesmos.

### Objetivos Principais
- **Zero fricção na entrada:** acesso via link, QR Code ou código curto de sala, sem criação de conta/login.
- **Sincronização em tempo real:** todos os celulares exibem a pergunta, o cronômetro, a revelação e o placar em sincronia.
- **Dinâmicas de rodada:**
  - `NORMAL`, `DOUBLE_POINTS`, `SPEED_ROUND`, `SPICY`, `CLIMAO` (capciosas), `SHOT_PENALTY` (shot ou prenda sem álcool), `ALL_IN`.
  - **Garantia de aparição:** quando `totalRounds >= quantidade de dinâmicas especiais ativas`, **100%** dos modos selecionados pelo Host aparecem obrigatoriamente na partida (sem descartar `SPICY`, `CLIMAO`, etc.).
- **Bônus de sequência equilibrado:** o ponto extra (`+1 pt`) é concedido **uma única vez a cada 3 acertos consecutivos** (`currentStreak % 3 === 0` → 3º, 6º, 9º acerto seguido). Errar zera o contador.
- **Revelação com debate e reações ao vivo:** o Host pode **Pausar/Continuar** a revelação para comentar respostas engraçadas ou polêmicas, e qualquer jogador pode enviar reações flutuantes (`😂 😱 🔥 💀 👏 🥃`).

---

## 2. Regras de Negócio e Mecânica Principal

### 2.1 Estrutura de Participantes
- **Sala (`Room`):** identificada por um código curto de 4 caracteres alfanuméricos sem caracteres ambíguos (`ABCDEFGHJKLMNPQRSTUVWXYZ23456789`), gerenciada por um **Host** (criador da sala).
- **Jogadores (`Player`):** entram informando apenas apelido e avatar/emoji.
- **Casais (`Couple`):** formados exatamente por **2 jogadores**.
  - Um jogador pode criar um casal (definindo o nome do casal ou usando a combinação automática `"Ana & Lucas"`) e o parceiro seleciona esse casal no lobby para entrar na vaga livre.
  - **Pré-requisito para início:** mínimo de **2 casais completos** (recomendado: 2 a 8 casais / 4 a 16 jogadores).

### 2.2 Lógica de Resposta e Validação de Acerto (Match)
A pergunta sempre se refere a um dos dois integrantes do casal (ex.: *"Quem do casal é mais dorminhoco?"*).

- **Interface no celular de cada jogador:** exibe dois botões grandes e claros:
  - **`Eu`** (representa o próprio jogador)
  - **`[Nome do Parceiro]`** (elimina ambiguidade de gênero)
- **Regra de validação no servidor (Normalização por ID):**
  - O cliente envia o `targetPlayerId` escolhido:
    - Se **A** toca em `"Eu"` → `targetPlayerId = A.id`
    - Se **A** toca em `"[Nome de B]"` → `targetPlayerId = B.id`
    - Se **B** toca em `"Eu"` → `targetPlayerId = B.id`
    - Se **B** toca em `"[Nome de A]"` → `targetPlayerId = A.id`
  - **Critério de Acerto (Match):** o casal pontua se, e somente se:
    1. Ambos os jogadores enviaram resposta dentro do tempo limite; **e**
    2. `votoA.targetPlayerId === votoB.targetPlayerId`.
  - **Critério de Erro:** respostas divergentes (ambos responderam `"Eu"` ou ambos apontaram o parceiro) **ou** um/ambos não responderam a tempo (`timeout`).

### 2.3 Fluxo de uma Rodada
1. **Anúncio da Rodada (`ROUND_INTRO` — ~2,5s):** indica o número da rodada e destaca a dinâmica especial ativa (ex.: *"RODADA PICANTE 🌶️"* ou *"VALENDO UM SHOT 🥃"*).
2. **Aposta Opcional (`WAGER` — 6s, apenas em `ALL_IN`):** exibe somente a categoria da pergunta e permite que o casal escolha entre **Apostar Dobro (+2 / -1)** ou **Ir Seguro (+1 / 0)**.
3. **Exibição da Pergunta + Tempo para Pensar (`ANSWERING` — padrão 30s, opções 8s/12s/15s/30s, ou 5s em `SPEED_ROUND`):**
   - A pergunta aparece simultaneamente em todas as telas.
   - Bloqueio inicial de **2 segundos** (tempo de leitura) antes de habilitar o toque nos botões.
   - A tela mostra indicadores discretos de quem já respondeu (sem revelar qual foi a escolha).
   - Se **todos os jogadores** responderem antes do tempo acabar, a rodada encerra imediatamente (buffer de 0,6s).
4. **Revelação Rápida — Um por Um (`REVEAL_SEQUENCE` — ~2,2s por casal):**
   - Exibe cada casal sequencialmente em cards animados (primeiro os que acertaram, depois os que erraram/pagam prenda).
   - Cada card mostra: nome do casal, o que cada um respondeu (*"Ana disse: Lucas | Lucas disse: Eu"*), resultado (**MATCH / NÃO BATEU**), pontos ganhos/perdidos e, se aplicável, a prenda/shot da rodada.
   - Botão **"Pular → Ranking"** exclusivo do Host.
5. **Ranking Total (`LEADERBOARD` — ~5,5s ou avanço manual do Host):**
   - Placar geral ordenado por pontuação total, exibindo variação da rodada (`+2`, `-1`, `0`), posição atual e indicador de sequência (*streak*).
   - **Critérios de desempate:** (1) maior sequência máxima de acertos; (2) menor tempo médio de resposta nas rodadas acertadas.
6. **Fim de Jogo (`GAME_OVER`):**
   - Pódio com Top 3 casais + prêmios divertidos automáticos (*Casal Telepático*, *Mais Rápidos no Gatilho*, *Campeões do Shot/Prenda*, *Reis da Sequência*).

---

## 3. Dinâmicas de Rodadas Especiais (Modificadores)

| Código | Nome | Regra / Efeito | Configurável pelo Host? |
| :--- | :--- | :--- | :--- |
| `NORMAL` | Rodada Padrão | Acerto = `+1 pt`. Erro = `0 pt`. | Sempre ativo |
| `DOUBLE_POINTS` | Vale o Dobro | Acerto = `+2 pts`. Erro = `0 pt`. | Sim |
| `SPEED_ROUND` | Relâmpago ⚡ | Tempo de resposta reduzido (`5s`). Acerto = `+2 pts`. | Sim |
| `SPICY` | Rodada Picante 🌶️ | Pergunta do baralho `+18 / Picante`. Acerto = `+1 pt`. | Sim (`enableSpicy`) |
| `SHOT_PENALTY` | Valendo um Shot 🥃 | Casais que **errarem** (ou derem timeout) pagam a prenda/shot. Acerto = `+1 pt`. | Sim (`enableDrinksMode` alterna shot vs prenda sem álcool) |
| `ALL_IN` | Aposta de Risco 🎲 | Antes da pergunta (só categoria), casal aposta dobrado: acerto `+2 pts`, erro `-1 pt` (mínimo `0`). | Sim |
| `STREAK_BONUS` | Em Chamas 🔥 *(Passivo)* | A partir de 3 acertos consecutivos, `+1 pt` bônus extra a cada novo acerto até errar. | Sim (`enableStreakBonus`) |

### Algoritmo de Distribuição de Rodadas
- **Rodadas 1–2:** sempre `NORMAL` quando `totalRounds >= 4` (se `<= 3`, apenas rodada 1 é `NORMAL`).
- **Rodadas intermediárias:** intercala `NORMAL` com modificadores habilitados sem repetir o mesmo modificador em duas rodadas seguidas.
- **Última rodada:** prioriza modificador de alto impacto (`DOUBLE_POINTS`, `ALL_IN` ou `SHOT_PENALTY`).

---

## 4. Arquitetura Técnica

### 4.1 Modelo Cliente-Servidor Autoritativo
- O **servidor é a única fonte de verdade** para estado da sala, cronômetros, pontuação e validação de votos.
- **Anti-Peek:** durante `ANSWERING`, o servidor nunca envia o voto de nenhum jogador no broadcast. Apenas `votedPlayerIds` é compartilhado (e `myVotedTargetId` individual para o próprio jogador).

### 4.2 Máquina de Estados da Sala (FSM)

```mermaid
stateDiagram-v2
    [*] --> LOBBY
    LOBBY --> ROUND_INTRO : "Host inicia (>= 2 casais)"
    ROUND_INTRO --> WAGER : "Modificador ALL_IN"
    ROUND_INTRO --> ANSWERING : "Demais modificadores"
    WAGER --> ANSWERING : "Timer (6s) ou todos definiram"
    ANSWERING --> REVEAL_SEQUENCE : "Timer expira ou todos votaram"
    REVEAL_SEQUENCE --> LEADERBOARD : "Fim da fila ou Host pula"
    LEADERBOARD --> ROUND_INTRO : "Há próxima rodada"
    LEADERBOARD --> GAME_OVER : "Última rodada concluída"
    GAME_OVER --> LOBBY : "Jogar novamente (mesma sala)"
```

### 4.3 Stack Tecnológica
- **Frontend (Web App Mobile-First):** React 19 + TypeScript + Vite + Tailwind CSS v4 + Framer Motion + Lucide Icons + `qrcode` + Socket.IO Client + Web Audio API procedural.
- **Backend (Realtime Server):** Node.js + TypeScript + Express + Socket.IO.
- **Banco de Perguntas:** 170 perguntas originais em PT-BR (`DAILY_LIFE`, `FUNNY`, `ROMANCE`, `CLIMAO`, `FUTURO`, `SOCIAL`, `SPICY`) + listas de prendas com e sem álcool.
- **Contratos Compartilhados:** `shared/types.ts`.

---

## 5. Protocolo de Comunicação (WebSocket)

### Cliente → Servidor (`C2S`)
| Evento | Payload | Descrição |
| :--- | :--- | :--- |
| `room:create` | `{ playerName, avatar, config? }` | Cria sala, retorna `roomCode` e `sessionToken`. |
| `room:join` | `{ roomCode, playerName, avatar, sessionToken? }` | Entra na sala ou reconecta sessão existente. |
| `couple:create` | `{ coupleName? }` | Cria novo casal e associa o jogador. |
| `couple:join` | `{ coupleId }` | Entra na segunda vaga de um casal existente. |
| `couple:leave` | `{}` | Sai do casal atual (apenas no `LOBBY`). |
| `room:updateConfig` | `{ config: Partial<RoomConfig> }` | Host altera regras/modificadores no `LOBBY`. |
| `bot:addPartner` | `{ coupleId }` | Host adiciona parceiro bot para teste rápido. |
| `bot:addCouple` | `{}` | Host adiciona um casal bot completo (até 3 casais bot). |
| `bot:removeCouple` | `{ coupleId }` | Host remove um casal bot no `LOBBY`. |
| `game:start` | `{}` | Host inicia partida (`>= 2` casais completos). |
| `round:setWager` | `{ wager: boolean }` | Define aposta na fase `WAGER` (`ALL_IN`). |
| `round:submitVote` | `{ targetPlayerId }` | Envia escolha na fase `ANSWERING` (trava primeiro voto). |
| `round:nextPhase` | `{}` | Host pula `REVEAL_SEQUENCE` ou avança `LEADERBOARD`. |
| `round:togglePause` | `{}` | Host pausa ou retoma a `REVEAL_SEQUENCE` para debate. |
| `room:reaction` | `{ emoji }` | Envia reação ao vivo (`😂 😱 🔥 💀 👏 🥃`) com cooldown de 350ms. |
| `game:endEarly` | `{ destination?: 'podium' \| 'lobby' }` | Host encerra a partida antes do fim, indo para o pódio ou voltando ao `LOBBY`. |
| `game:restart` | `{}` | Host volta ao `LOBBY` mantendo os casais. |

### Servidor → Cliente (`S2C`)
| Evento | Payload | Descrição |
| :--- | :--- | :--- |
| `session:created` | `{ roomCode, playerId, sessionToken, serverTimeNow }` | Confirma identidade para persistência/reconexão. |
| `room:stateSync` | `{ room, serverTimeNow }` | Snapshot público completo e sanitizado para sincronização. |
| `error:notification` | `{ code, message }` | Erros de validação e alertas amigáveis. |

> **Nota de Sincronização de Relógio:** O cliente calcula `clockOffset = serverTimeNow - Date.now()` a cada atualização do servidor e usa `Date.now() + clockOffset` para cronômetros e animações de revelação.

---

## 6. Requisitos de UX/UI para Browser Mobile

1. **Viewport Seguro:** `min-h-[100dvh]` contra cortes pelas barras do Safari (iOS) e Chrome (Android).
2. **Prevenção de Gestos Acidentais:** `overscroll-behavior: none`, `touch-action: manipulation` e `user-select: none` nos botões de jogo.
3. **Ergonomia (Thumb Zone):** botões **`Eu`** e **`[Parceiro]`** posicionados na metade inferior da tela com altura mínima generosa (`>= 84px`).
4. **Manter Tela Ligada:** Screen Wake Lock API (`navigator.wakeLock`) durante a partida.
5. **Privacidade Local:** estado neutro após clicar (*"Resposta trancada ✓"*) para evitar espiada do parceiro sentado ao lado.
6. **Feedback Sensorial:** vibração leve (`navigator.vibrate`) quando disponível + efeitos sonoros sintéticos (Web Audio API) com botão de mudo.
7. **Compartilhamento Rápido:** código grande, cópia de link (`navigator.share` / clipboard) e QR Code usando o IP LAN do servidor.

---

## 7. Casos de Borda e Resiliência

- **Reconexão:** `sessionToken` salvo em `sessionStorage` (permite testar múltiplas abas independentes no mesmo PC e sobrevive a refresh da página). Reconexão disparada também em `visibilitychange`.
- **Timeout:** jogador que não votar até o final do timer conta como `null`, resultando em erro para o casal sem travar os demais.
- **Saída/Desconexão do Host:** se permanecer desconectado por 15 segundos (ou sair), promove automaticamente o próximo jogador humano conectado.
- **Não repetição de perguntas:** `Set<string>` de `usedQuestionIds` por sala, reciclando apenas quando todo o pool elegível se esgotar.
- **Limpeza (GC):** salas inativas ou sem humanos conectados por mais de 30 minutos são removidas da memória.
