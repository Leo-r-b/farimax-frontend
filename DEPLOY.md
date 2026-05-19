# Farimax — Guia de Deploy em Produção

## Arquitetura

```
[Vercel — Frontend]  ←→  [Railway — Backend + Socket.IO]
       (HTTPS)                     (WebSocket + REST API)
                                    ↕
                              [SQLite file — data/farimax.db]
```

O frontend é um SPA (React/Vite) servido pelo Vercel com HTTPS automático.
O backend é um servidor Express + Socket.IO que roda em instância persistente no Railway.

O HTTPS do Vercel resolve automaticamente o bloqueio de `AudioContext` do navegador —
o som funciona sem necessidade de modal de ativação.

---

## Passo 1 — Deploy do Backend (Railway)

### 1.1. Criar projeto no Railway

1. Acesse [railway.app](https://railway.app) e crie uma conta
2. Clique em **"New Project"** → **"Deploy from GitHub repo"**
3. Selecione o repositório e configure:
   - **Root Directory**: `apps/default/server`
   - **Build Command**: `npm run build`
   - **Start Command**: `npm start`

### 1.2. Configurar variáveis de ambiente

No Railway, vá em **Variables** e adicione:

```
CLIENT_ORIGIN=https://seu-app.vercel.app
```

Deixe `*` durante o primeiro deploy, depois troque pela URL real do Vercel.

### 1.3. Obter a URL do backend

Após o deploy, o Railway gera uma URL como:
`https://farimax-server-production.up.railway.app`

Anote esta URL — ela será usada no frontend.

### 1.4. Volume persistente (para o banco SQLite)

1. No Railway, vá em **Volumes** e crie um volume:
   - **Mount path**: `/app/data`
2. Isso garante que o banco `data/farimax.db` persiste entre deploys.

---

## Passo 2 — Deploy do Frontend (Vercel)

### 2.1. Configurar variáveis de ambiente

No Vercel, vá em **Settings → Environment Variables** e adicione:

| Variável | Valor |
|----------|-------|
| `VITE_API_URL` | `https://farimax-server-production.up.railway.app` |
| `VITE_SOCKET_URL` | `https://farimax-server-production.up.railway.app` |

### 2.2. Deploy

```bash
# Instalar Vercel CLI (se necessário)
npm i -g vercel

# Navegar para a pasta do frontend
cd apps/default

# Deploy de produção
vercel --prod
```

Ou conecte o repositório GitHub no painel do Vercel com:
- **Framework Preset**: Vite
- **Root Directory**: `apps/default`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`

### 2.3. Obter a URL do frontend

O Vercel gera: `https://farimax-controle-de-processos.vercel.app`

---

## Passo 3 — Atualizar CORS no Railway

Volte ao Railway e atualize a variável `CLIENT_ORIGIN`:

```
CLIENT_ORIGIN=https://farimax-controle-de-processos.vercel.app
```

Faça redeploy do backend no Railway para aplicar.

---

## Passo 4 — Testar Notificações e Áudio

Com HTTPS ativo no Vercel, o `AudioContext` não será mais bloqueado pelo navegador.
O fluxo de teste:

1. Abra `https://seu-app.vercel.app` no Notebook A (Portaria)
2. Abra `https://seu-app.vercel.app` no Notebook B (Balança)
3. No Notebook A, clique em "Ativar Sons e Notificações" (modal obrigatório)
4. No Notebook B, clique em "Ativar Sons e Notificações"
5. No Notebook A, registre um caminhão na Portaria
6. **Resultado esperado**: Notebook B deve tocar o som e mostrar notificação no sino

### Diagnóstico — Console do Navegador

Abra DevTools (F12) → Console e procure por:

```
[Socket] Connected: <id> → https://farimax-server-production.up.railway.app
[Socket] Joined sector room: balanca
[Socket] Received notification → truck_arrived Camião Registrado sector: portaria
[Audio] Playing sound: truck_arrived volume: 0.6
```

### Diagnóstico — Console do Servidor (Railway Logs)

Procure por:

```
[API] POST /api/lotes/ — prevStatus: undefined, newStatus: portaria
[Socket] Emitting notification → type=truck_arrived sector=portaria title="Camião Registrado"
[Socket] → sent truck_arrived to sector:balanca
[Socket] → broadcast notification:broadcast to all
```

---

## Estrutura de Arquivos Relevantes

```
apps/default/
├── .env.production          # VITE_API_URL e VITE_SOCKET_URL para Vercel
├── .env                     # Variáveis de desenvolvimento local
├── vercel.json              # Config do Vercel (SPA rewrite)
├── vite.config.ts           # Proxy para desenvolvimento local
├── deploy.sh                # Script automatizado de deploy
├── src/
│   ├── lib/
│   │   ├── api.ts           # URL dinâmica baseada em VITE_API_URL
│   │   ├── socket.ts         # URL dinâmica baseada em VITE_SOCKET_URL
│   │   ├── sounds.ts         # AudioContext com unlock obrigatório
│   │   └── notificationStore.ts  # Zustand state para sino/badge
│   └── App.tsx               # Modal de ativação de áudio + listeners
└── server/
    ├── railway.toml           # Config do Railway
    ├── .env.example           # Exemplo de variáveis de ambiente
    ├── src/
    │   ├── index.ts           # Express + Socket.IO + CORS dinâmico
    │   ├── socket.ts          # Emissão de eventos com logs
    │   └── routes/
    │       └── lotes.ts        # PATCH com _prevStatus para notificações
    └── package.json           # Scripts de build/start
```

---

## Variáveis de Ambiente Resumo

### Frontend (Vercel)
| Variável | Desenvolvimento | Produção |
|----------|----------------|----------|
| `VITE_API_URL` | vazio (usa proxy) | `https://farimax-server.railway.app` |
| `VITE_SOCKET_URL` | vazio (usa proxy) | `https://farimax-server.railway.app` |

### Backend (Railway)
| Variável | Desenvolvimento | Produção |
|----------|----------------|----------|
| `PORT` | `3001` | automático (Railway) |
| `HOST` | `0.0.0.0` | `0.0.0.0` |
| `CLIENT_ORIGIN` | `*` | `https://seu-app.vercel.app` |

---

## Solução de Problemas

### Som não toca
- Verifique se clicou em "Ativar Sons e Notificações" no modal
- No DevTools Console, procure por `[Audio]` para ver se o som foi chamado
- Em HTTP (desenvolvimento local), o navegador bloqueia sem interação do usuário
- Em HTTPS (Vercel), funciona automaticamente após o clique

### Notificações não chegam
- Verifique no Console se `[Socket] Connected` aparece
- Verifique se o backend está online: `https://seu-backend.railway.app/api/health`
- Verifique se `VITE_SOCKET_URL` aponta para o backend correto
- Verifique se `CLIENT_ORIGIN` no Railway inclui a URL do Vercel

### Dados não persistem
- No Railway, configure um **Volume** com mount path `/app/data`
- Sem volume, o SQLite será recriado a cada deploy