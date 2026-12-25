# Sintonia de Casais 💕

Jogo web multiplayer em tempo real (mobile-first) para casais testarem o quanto se conhecem, rodando direto no **navegador** sem instalação de app.

## Funcionalidades
- Salas por código curto, link direto ou **QR Code** (com detecção automática do IP da rede Wi-Fi local).
- Pareamento rápido de casais no Lobby (`Eu` vs `[Nome do Parceiro]`, validado por ID no servidor).
- Revelação rápida **um casal por vez** com **Pausar/Continuar para debate**, **Reações ao vivo** (`😂 😱 🔥 💀 👏 🥃`) e **ranking total** com animações.
- **Modificadores de rodada (100% garantidos na partida):** Padrão, Vale o Dobro, Relâmpago (5s), **Picante (+18)**, **Climão 😬 (capciosas)**, Valendo um Shot (ou Prenda sem álcool), Aposta de Risco (All-In) e Bônus de Sequência (a cada 3 acertos seguidos: 3º, 6º, 9º...).
- **170 perguntas originais** em Português distribuídas em **7 temas selecionáveis**: Cotidiano, Engraçadas, Romance, Climão, Dinheiro & Futuro, Rolê & Amigos e Picante (+18).
- Botão **Encerrar** para o Host finalizar a partida antes (indo para o Pódio ou voltando ao Lobby).
- **Modo Teste Rápido** com casais bot para testar a partida inteira sozinho em 1 única aba.
- Layout dinâmico ajustado a `100dvh`, reconexão automática, anti-peek de votos, Wake Lock, sons procedurais (Web Audio API) e vibração mobile.

## Documentação Técnica
Veja a especificação completa em [docs/especificacao-tecnica.md](docs/especificacao-tecnica.md).

## Como Executar Localmente

### Pré-requisitos
- Node.js 18+

### Instalação, Build e Execução
```bash
npm run install:all
npm run build
npm start
```
Acesse `http://localhost:3001` no navegador.

### Testes Automatizados
```bash
npm test
```

## Como Hospedar e Jogar Online com Amigos

### Opção 1: Render (Grátis, sem cartão — recomendado)
O projeto já inclui o arquivo [render.yaml](render.yaml) pronto para deploy em 1 instância (compatível com Socket.IO):
1. Suba a pasta `sintonia-casais` para um repositório no **GitHub**.
2. Acesse [render.com](https://render.com), crie uma conta gratuita e clique em **New → Blueprint** (ou **Web Service** conectando o repositório).
3. O Render lerá automaticamente o `render.yaml`, executará `npm run install:all && npm run build` e subirá com `npm start` usando `healthCheckPath: /api/health`.
4. Compartilhe o link HTTPS gerado (ex.: `https://sintonia-casais.onrender.com`) com seus amigos!

> **Atenção ao plano gratuito:** o Render hiberna após **15 minutos** sem acessos. Na primeira vez que abrirem o link depois de um tempo parado, o servidor leva cerca de **30–50 segundos** para acordar. Para manter acordado durante a festa, basta já ter alguém com a aba aberta (ou configurar um ping gratuito no UptimeRobot em `/api/health`).

### Opção 2: Railway (Deploy mais fluido, sem hibernação)
1. Suba o projeto no GitHub e conecte em [railway.app](https://railway.app).
2. Configure:
   - **Build Command:** `npm run install:all && npm run build`
   - **Start Command:** `npm start`
3. O Railway define a variável `PORT` automaticamente e mantém o container WebSocket rodando sem *cold start*. *(Costuma oferecer trial/plano inicial com verificação de conta).*

### Opção 3: Cloudflare Tunnel (Instantâneo direto do seu PC — sem deploy!)
Ideal para jogar **hoje mesmo** com amigos fora do seu Wi-Fi sem criar conta em nuvem:
1. Deixe o jogo rodando localmente (`npm start` na porta `3001`).
2. Em outro terminal, execute (com o `cloudflared` instalado):
   ```bash
   cloudflared tunnel --url http://localhost:3001
   ```
3. Ele exibirá uma URL HTTPS temporária (`https://...trycloudflare.com`). Basta enviar para os amigos (funciona direto no 4G/5G/Wi-Fi). Quando fechar o terminal, o link encerra.
