# CalleIA — Documentação Técnica

## Índice

1. [Visão Geral](#visão-geral)
2. [Arquitetura de Sistema](#arquitetura-de-sistema)
3. [Modelo de Dados](#modelo-de-dados)
4. [Fluxos de Negócio](#fluxos-de-negócio)
5. [Autenticação e Autorização](#autenticação-e-autorização)
6. [Sistema de Planos](#sistema-de-planos)
7. [Integração WhatsApp (Baileys)](#integração-whatsapp-baileys)
8. [Integração IA (Gemini)](#integração-ia-gemini)
9. [Integração Stripe](#integração-stripe)
10. [Infraestrutura AWS](#infraestrutura-aws)
11. [Variáveis de Ambiente](#variáveis-de-ambiente)
12. [Decisões de Design](#decisões-de-design)

---

## Visão Geral

CalleIA é uma plataforma SaaS que permite empresas e profissionais criarem chatbots para WhatsApp sem necessidade de programação. Os bots podem:

- Responder automaticamente por palavras-chave ou regex
- Usar IA (Google Gemini 1.5 Flash) para conversas naturais
- Ter personalidade e regras customizadas (planos Medium/Pro)
- Executar fluxos visuais de automação (plano Pro)

---

## Arquitetura de Sistema

```
┌─────────────────────────────────────────────────────────────────┐
│                          Cliente (Browser)                       │
└────────────────────────────┬────────────────────────────────────┘
                             │ HTTPS
┌────────────────────────────▼────────────────────────────────────┐
│              AWS ALB (Application Load Balancer)                 │
└──────────────┬─────────────────────────────┬────────────────────┘
               │ :3000                        │ :3001
┌──────────────▼──────────────┐  ┌───────────▼──────────────────┐
│     Next.js (BFF + UI)      │  │      bot-service (Express)    │
│    ECS Fargate (2 tasks)    │  │     ECS Fargate (1 task)      │
│                             │  │                               │
│  • API Routes (auth, bots,  │  │  • WhatsApp Sessions          │
│    billing, webhooks)       │  │  • Baileys WebSocket          │
│  • Server Components        │  │  • AI message handling        │
│  • NextAuth JWT             │  │  • Auto-response engine       │
└──────────────┬──────────────┘  └───────────┬──────────────────┘
               │                             │
               └──────────┬──────────────────┘
                          │
        ┌─────────────────┼──────────────────────┐
        │                 │                      │
┌───────▼──────┐  ┌───────▼──────┐  ┌───────────▼─────────┐
│  AWS RDS     │  │  ElastiCache  │  │   AWS S3             │
│  PostgreSQL  │  │  Redis        │  │   WhatsApp sessions  │
│  (db.t3.sm)  │  │  (cache.t3)   │  │   (backup)           │
└──────────────┘  └──────────────┘  └─────────────────────┘
```

### Por que BFF (Backend for Frontend)?

O Next.js funciona como BFF — suas API Routes são o único ponto de entrada para o frontend. Isso:

1. **Centraliza a autenticação** — todas as chamadas passam pelo NextAuth
2. **Controla autorização por plano** — a lógica de limites fica no servidor, não no cliente
3. **Reduz surface de ataque** — o bot-service nunca é exposto diretamente ao browser
4. **Facilita evolução** — posso trocar o bot-service por gRPC, filas, etc., sem mudar o frontend

### Por que microserviço separado para bots?

O bot-service precisa:
- Manter **conexões WebSocket persistentes** com servidores WhatsApp
- Armazenar **sessões** em disco (arquivos de autenticação do Baileys)
- Processar **eventos em tempo real** de mensagens

Isso é incompatível com o modelo de deploy do Next.js (serverless/stateless). Logo, separamos em um serviço com estado próprio.

---

## Modelo de Dados

### Entidades principais

```
User (1) ──── (N) Bot (1) ──── (N) AutoResponse
                    │
                    ├── (N) Flow (plano Pro)
                    └── (N) Conversation (1) ──── (N) Message
```

### User
Armazena dados do usuário e informações de assinatura Stripe.
- `plan`: enum FREE | BASIC | MEDIUM | PRO
- `stripeCustomerId`: ID do customer no Stripe
- `stripeSubscriptionId`: ID da assinatura ativa

### Bot
Representa um bot vinculado a um número de WhatsApp.
- `phoneNumber`: número que será conectado via WhatsApp
- `status`: estado da conexão (INACTIVE → CONNECTING → QR_PENDING → ACTIVE)
- `aiEnabled`: ativa o chatbot Gemini para mensagens sem resposta automática
- `aiPersonality`: prompt de sistema da IA (plano Medium+)
- `aiRules`: JSON de regras adicionais (plano Medium+)

### AutoResponse
Respostas configuradas manualmente.
- `trigger`: texto ou regex que dispara a resposta
- `isRegex`: se `true`, o trigger é interpretado como expressão regular
- `priority`: respostas com maior prioridade são testadas primeiro

### Conversation + Message
Historial de conversas para dar **contexto ao Gemini**. As últimas 20 mensagens são enviadas como `history` no SDK do Gemini para manter coerência na conversa.

---

## Fluxos de Negócio

### Registro e Login

```
Usuário → /register
  ├── Email/Senha: POST /api/auth/register → bcrypt hash → DB → signIn
  └── Google: signIn("google") → NextAuth → PrismaAdapter → DB

Token JWT contém: { userId, plan }
Renovado automaticamente a cada request pelo NextAuth
```

### Criar e conectar um Bot

```
1. Usuário preenche formulário → POST /api/bots
   └── Verifica: canCreateBot(plan, currentCount)
   └── Cria registro no DB com status INACTIVE

2. Usuário clica "Conectar WhatsApp" → POST /api/bots/:id/start
   └── BFF chama: POST bot-service/bots/start (secret header)
   └── bot-service inicia sessão Baileys, emite QR

3. Cliente faz polling: GET /api/bots/:id/status
   └── BFF consulta: GET bot-service/bots/:id/status
   └── Retorna { status, qr } → UI exibe QR Code

4. Usuário escaneia → WhatsApp conecta → status = ACTIVE
```

### Processamento de Mensagem

```
WhatsApp → Baileys socket event "messages.upsert"
  └── handleIncomingMessage(botId, msg)
      │
      ├── 1. Busca AutoResponses do bot (ordenadas por priority)
      │      └── Testa cada trigger (string ou regex)
      │      └── Se match: envia resposta configurada → FIM
      │
      └── 2. Se aiEnabled e sem match de auto-response:
             └── Busca/cria Conversation no banco
             └── Salva mensagem do usuário (role: USER)
             └── Monta history (últimas 20 mensagens)
             └── aiService.chat(personality, rules, temp, history, body)
             └── Salva resposta IA (role: ASSISTANT)
             └── Envia resposta pelo WhatsApp
```

### Assinatura (Stripe)

```
1. POST /api/billing/checkout → cria Stripe Checkout Session
2. Redireciona para Stripe Checkout
3. Stripe confirma pagamento → chama POST /api/webhooks/stripe
   └── evento: checkout.session.completed
   └── Lê priceId → mapeia para PlanType
   └── Atualiza User.plan no banco
4. Sessão JWT é renovada na próxima requisição com novo plano
```

---

## Autenticação e Autorização

### Fluxo JWT

```
Login (Google ou Credentials)
  → NextAuth cria JWT: { userId, plan, email, name }
  → Cookie httpOnly com o token (30 dias)

Requisição autenticada:
  → Middleware valida JWT
  → getServerSession() em Server Components e API Routes
  → session.user.{ id, plan, email, name, image }
```

### Autorização por plano

Toda API Route que cria recursos verifica os limites do plano:

```typescript
const limits = getPlanLimits(user.plan)
if (!canCreateBot(plan, currentCount)) return 403
```

O middleware Next.js protege todas as rotas `/dashboard/*`, `/bots/*`, `/billing/*`.

### Comunicação interna BFF ↔ bot-service

Usa um shared secret (`BOT_SERVICE_SECRET`) em header `x-service-secret`. O bot-service nunca é exposto ao público — o ALB roteia apenas para o Next.js.

---

## Sistema de Planos

### Limites por plano

```typescript
FREE:   { maxBots: 0,  maxResponses: 0,   aiEnabled: false }
BASIC:  { maxBots: 1,  maxResponses: 50,  aiEnabled: true,  customAI: false }
MEDIUM: { maxBots: 5,  maxResponses: 200, aiEnabled: true,  customAI: true  }
PRO:    { maxBots: -1, maxResponses: -1,  aiEnabled: true,  customAI: true,  customFlows: true }
```

`-1` significa ilimitado. A verificação `maxBots === -1 || count < maxBots` é feita antes de qualquer criação.

---

## Integração WhatsApp (Baileys)

[Baileys](https://github.com/WhiskeySockets/Baileys) é uma biblioteca Node.js que reimplementa o protocolo WhatsApp Web.

### Gerenciamento de sessões

Cada bot tem sua sessão armazenada em `sessions/{botId}/`. Ao reiniciar o bot-service, as sessões já autenticadas são restauradas automaticamente via `useMultiFileAuthState`.

Em produção, os arquivos de sessão são persistidos num volume ECS montado em S3 (ou EFS).

### Reconexão automática

O handler de `connection.update` verifica o `statusCode` de desconexão:
- `loggedOut` (401): usuário saiu manualmente → não reconecta
- Outros: problemas de rede → reconecta automaticamente

### Limites e termos de uso

Baileys funciona como um cliente web do WhatsApp. Use com responsabilidade — mensagens em massa ou spam podem resultar em banimento do número. Para uso empresarial de alto volume, considere a [WhatsApp Business API oficial](https://business.whatsapp.com/products/business-platform).

---

## Integração IA (Gemini)

### Modelo utilizado

`gemini-1.5-flash` — o modelo mais rápido e barato do Google, ideal para respostas de chatbot onde latência importa.

### Estrutura do chat

```
System prompt (buildSystemPrompt):
  └── Instruções base de comportamento
  └── personality (se plano Medium+)
  └── rules (se plano Medium+)

History (últimas 20 mensagens da Conversation):
  └── Mantém contexto da conversa
  └── Evita respostas fora de contexto

User message → Gemini → response → WhatsApp
```

### Custo estimado

Gemini 1.5 Flash custa ~$0.075/1M tokens de input e $0.30/1M de output.
Uma conversa média de WhatsApp (20 mensagens de ~50 tokens cada) = ~$0.0003/conversa.

---

## Integração Stripe

### Webhook handling

O endpoint `/api/webhooks/stripe` processa:

| Evento | Ação |
|--------|------|
| `checkout.session.completed` | Atualiza `user.plan` após primeira assinatura |
| `invoice.payment_succeeded` | Renova o período de cobrança |
| `customer.subscription.deleted` | Downgrade para FREE |

### Criação de preços no Stripe

Crie 3 preços recorrentes mensais no dashboard Stripe e copie os `price_...` IDs para o `.env`.

---

## Infraestrutura AWS

### Serviços utilizados

| Serviço | Uso |
|---------|-----|
| ECS Fargate | Executa containers sem gerenciar servidores |
| ECR | Registry das imagens Docker |
| RDS PostgreSQL | Banco principal (Multi-AZ em prod) |
| ElastiCache Redis | Cache e rate limiting |
| S3 | Backup de sessões WhatsApp |
| Secrets Manager | Armazena variáveis sensíveis |
| ALB | Load balancing e SSL termination |
| CloudWatch | Logs e métricas |
| Route 53 | DNS |
| ACM | Certificados SSL |

### Sizing inicial

```
Web:          0.5 vCPU, 1 GB RAM, 2 tasks (auto-scaling)
Bot Service:  0.5 vCPU, 1 GB RAM, 1 task (stateful)
RDS:          db.t3.small (2 vCPU, 2GB)
ElastiCache:  cache.t3.micro
```

O bot-service roda em **1 task** porque é stateful (sessões em memória). Para alta disponibilidade, usar Redis para compartilhar estado entre instâncias seria a evolução natural.

---

## Variáveis de Ambiente

| Variável | Obrigatória | Descrição |
|----------|:-----------:|-----------|
| `DATABASE_URL` | ✅ | PostgreSQL connection string |
| `NEXTAUTH_SECRET` | ✅ | JWT signing secret (min 32 chars) |
| `NEXTAUTH_URL` | ✅ | URL pública do app |
| `GOOGLE_CLIENT_ID` | ✅ | OAuth Google |
| `GOOGLE_CLIENT_SECRET` | ✅ | OAuth Google |
| `GEMINI_API_KEY` | ✅ | Google AI Studio |
| `STRIPE_SECRET_KEY` | ✅ | Stripe backend |
| `STRIPE_WEBHOOK_SECRET` | ✅ | Validação de webhooks |
| `STRIPE_BASIC_PRICE_ID` | ✅ | Price ID plano Basic |
| `STRIPE_MEDIUM_PRICE_ID` | ✅ | Price ID plano Medium |
| `STRIPE_PRO_PRICE_ID` | ✅ | Price ID plano Pro |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | ✅ | Stripe frontend |
| `BOT_SERVICE_URL` | ✅ | URL do bot-service |
| `BOT_SERVICE_SECRET` | ✅ | Shared secret BFF ↔ bot-service |
| `REDIS_URL` | ❌ | Redis (fallback: sem cache) |
| `AWS_S3_BUCKET` | ❌ | Bucket para sessões |

---

## Decisões de Design

### Monolito modular vs microserviços completos

Escolhemos **monolito modular** (Next.js) com **1 microserviço especializado** (bot-service).

Microserviços completos (user-service, billing-service, etc.) seriam prematuros: adicionam latência de rede, complexidade operacional e overhead de deploy sem ganho real para o volume inicial.

A separação do bot-service é justificada por necessidades técnicas concretas (estado persistente, WebSocket), não por princípio.

### JWT vs Sessions no banco

Usamos JWT puro (sem armazenar sessions no banco) para:
- Não precisar de Redis para autenticação
- Escalar stateless o Next.js facilmente

Trade-off: revogar tokens antes da expiração é complexo. Para isso, implementar uma blocklist em Redis é a evolução recomendada.

### Baileys vs WhatsApp Business API

Baileys foi escolhido por custo zero e facilidade de setup. Para produção com alto volume, migrar para a API oficial do WhatsApp Business é recomendado — mas é pago (por mensagem) e tem aprovação de templates.

### Gemini Flash vs GPT-4

Gemini 1.5 Flash é ~10x mais barato que GPT-4 com latência similar para textos curtos (respostas de WhatsApp). Para um MVP e plano básico, é a escolha ideal de custo-benefício.
