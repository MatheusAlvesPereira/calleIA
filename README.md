# CalleIA — Automação WhatsApp com IA

Plataforma SaaS para criação e gerenciamento de chatbots inteligentes para WhatsApp, com suporte a respostas automáticas, IA via Gemini e fluxos customizados.

---

## Arquitetura

```
calleai/
├── apps/
│   ├── web/              # Next.js 15 — Frontend + BFF (API Routes)
│   └── bot-service/      # Express — Microserviço WhatsApp (Baileys)
├── packages/
│   ├── database/         # Prisma ORM + Schema PostgreSQL
│   └── types/            # Tipos TypeScript compartilhados
├── infrastructure/
│   └── ecs/              # AWS ECS task definitions
├── .github/
│   └── workflows/        # CI (ci.yml) + Deploy AWS (deploy.yml)
└── docker-compose.yml    # Dev local
```

### Decisão de arquitetura: Monolito Modular + Microserviço dedicado

- **Next.js (BFF)**: Serve o frontend e expõe API Routes que atuam como Backend for Frontend — centralizam auth, autorização por plano e chamadas ao bot-service.
- **bot-service**: Microserviço separado pois precisa de conexões persistentes com o WhatsApp (WebSocket) e não deve compartilhar o ciclo de vida da aplicação web.
- Esta divisão permite escalar o bot-service independentemente e isola o estado das sessões WhatsApp.

---

## Planos

| Recurso                  | Basic (R$29/mês) | Medium (R$79/mês) | Pro (R$199/mês) |
|--------------------------|:---:|:---:|:---:|
| Bots WhatsApp            | 1   | 5   | Ilimitado |
| Respostas automáticas    | 50  | 200 | Ilimitado |
| IA Chatbot (Gemini Flash)| ✅  | ✅  | ✅ |
| IA personalizada         | ❌  | ✅  | ✅ |
| Fluxos customizados      | ❌  | ❌  | ✅ |
| Integrações (webhook)    | ❌  | ❌  | ✅ |

---

## Stack Tecnológica

| Camada | Tecnologia |
|--------|------------|
| Frontend | Next.js 15, React 19, Tailwind CSS |
| BFF / API | Next.js API Routes |
| Bot Engine | Express + Baileys (@whiskeysockets) |
| IA | Google Gemini 1.5 Flash |
| Banco de dados | PostgreSQL (AWS RDS) via Prisma |
| Cache / Filas | Redis (AWS ElastiCache) |
| Auth | NextAuth.js v4 (Google OAuth + JWT) |
| Pagamentos | Stripe (Subscriptions) |
| Infra | AWS ECS Fargate, ECR, RDS, ElastiCache, S3 |
| Containers | Docker + Docker Compose |
| Monorepo | Turborepo |
| Testes | Jest + Testing Library |
| CI/CD | GitHub Actions |

---

## Pré-requisitos

- Node.js >= 20
- Docker e Docker Compose
- Conta Google Cloud (OAuth)
- Conta Stripe
- Chave de API Gemini (Google AI Studio)

---

## Configuração local

### 1. Clone e instale dependências

```bash
git clone https://github.com/seu-usuario/calleai.git
cd calleai
npm install
```

### 2. Configure variáveis de ambiente

```bash
cp .env.example .env
```

Preencha o `.env` com suas credenciais:

```env
# Google OAuth — console.cloud.google.com
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...

# Gemini — aistudio.google.com
GEMINI_API_KEY=...

# Stripe — dashboard.stripe.com
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_BASIC_PRICE_ID=price_...
STRIPE_MEDIUM_PRICE_ID=price_...
STRIPE_PRO_PRICE_ID=price_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...

# NextAuth
NEXTAUTH_SECRET=gere-com-openssl-rand-base64-32
NEXTAUTH_URL=http://localhost:3000

# Serviço interno
BOT_SERVICE_SECRET=qualquer-string-segura
```

### 3. Inicie os containers

```bash
# Sobe PostgreSQL + Redis
docker compose up postgres redis -d

# Aplica o schema no banco
npm run db:push

# Inicia tudo em modo dev
npm run dev
```

- Web: http://localhost:3000
- Bot Service: http://localhost:3001
- Prisma Studio: `npm run db:studio`

### 4. Configure o webhook do Stripe (dev)

```bash
# Instale o Stripe CLI
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

---

## Testes

```bash
# Todos os testes
npm run test

# Com coverage
npm run test:coverage

# Watch mode (web)
cd apps/web && npm run test:watch
```

---

## Build para produção

```bash
# Build de todas as apps
npm run build

# Build das imagens Docker
docker build -f apps/web/Dockerfile -t calleai/web .
docker build -f apps/bot-service/Dockerfile -t calleai/bot-service .
```

---

## Deploy AWS

### Infraestrutura necessária

1. **ECR** — dois repositórios: `calleai/web` e `calleai/bot-service`
2. **RDS** — PostgreSQL 16, instância `db.t3.micro` (mínimo)
3. **ElastiCache** — Redis, instância `cache.t3.micro`
4. **ECS Fargate** — cluster `calleai-cluster`
5. **Secrets Manager** — secrets conforme `infrastructure/ecs/web-task-definition.json`
6. **ALB** — Application Load Balancer apontando para os serviços ECS

### Secrets no GitHub Actions

Configure em **Settings → Secrets**:

```
AWS_ACCESS_KEY_ID
AWS_SECRET_ACCESS_KEY
SUBNET_ID
SECURITY_GROUP_ID
SLACK_WEBHOOK (opcional)
```

### Deploy manual

```bash
# Push para main dispara o workflow automaticamente
git push origin main
```

---

## Fluxo CI/CD

```
PR → ci.yml
  ├── Lint & Type Check
  ├── Testes (com banco real via GitHub Actions services)
  └── Build Docker (validação)

Push main → deploy.yml
  ├── Build & Push imagens para ECR
  ├── Migração do banco (ECS task one-off)
  ├── Deploy web → ECS (rolling update)
  └── Deploy bot-service → ECS (rolling update)
```

---

## Estrutura das API Routes (BFF)

```
POST /api/auth/register          — Cadastro email/senha
GET  /api/auth/[...nextauth]     — NextAuth (Google OAuth + JWT)

GET  /api/bots                   — Lista bots do usuário
POST /api/bots                   — Cria bot (verifica limite do plano)
GET  /api/bots/:id               — Detalhe do bot
PATCH /api/bots/:id              — Atualiza configurações
DELETE /api/bots/:id             — Remove bot

GET  /api/bots/:id/responses     — Lista respostas automáticas
POST /api/bots/:id/responses     — Adiciona resposta (verifica limite)
POST /api/bots/:id/start         — Inicia conexão WhatsApp
POST /api/bots/:id/stop          — Desconecta bot
GET  /api/bots/:id/status        — Status atual + QR code

POST /api/billing/checkout       — Cria sessão Stripe Checkout
POST /api/billing/portal         — Abre Stripe Billing Portal
POST /api/webhooks/stripe        — Webhook Stripe (atualiza plano)
```

---

## Licença

MIT
