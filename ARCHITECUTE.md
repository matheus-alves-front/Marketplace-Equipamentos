## Arquitetura Padrão – Apps (Web + Mobile) com NestJS + Prisma + Next.js

Este documento descreve uma arquitetura **genérica, modular e reaproveitável** para aplicações que compartilham um mesmo padrão de organização, visando escalabilidade, consistência e fácil manutenção. O objetivo é servir como “blueprint” para múltiplos apps, evitando acoplamento a módulos/funcionalidades específicas de um projeto.

## Visão Geral

### Princípios

- **Modularidade por domínio/feature**: cada feature é um módulo isolado.
- **Separação de responsabilidades**:
  - Controller: interface HTTP (validação/DTO, roteamento).
  - Service: regras de negócio e orquestração.
  - Repository: acesso a dados (Prisma/DB) e integrações persistentes.
- **Camada `common/`** para infraestrutura e utilidades compartilhadas.
- **MVP pragmático**: monólito bem organizado, pronto para crescer sem “overengineering”.
- **Extensível**: suporte opcional a realtime, jobs, filas, pagamentos, etc., sem contaminar o core.

## Backend

### Stack recomendada

- **NestJS** (API)
- **Prisma** (ORM)
- **PostgreSQL** (banco de dados)
- **Storage S3-compatible** (ex.: Supabase Storage, AWS S3, MinIO) para arquivos

### Estrutura de pastas (backend)

src/
 ├─ main.ts
 ├─ app.module.ts
 ├─ common/
 │   ├─ prisma/            # PrismaModule + PrismaService + helpers
 │   ├─ auth/              # guards, strategies, decorators (roles, user)
 │   ├─ configs/           # config module, env schema, providers globais
 │   ├─ storage/           # client S3/Supabase + abstrações de upload/download
 │   ├─ mail/              # provider + templates + fila opcional
 │   ├─ http/              # interceptors, filters, pipes, middlewares
 │   ├─ observability/     # logger, tracing, métricas
 │   ├─ utils/             # utilitários comuns
 │   └─ types/             # tipos compartilhados
 └─ modules/
     ├─ <feature-a>/
     │   ├─ controllers/
     │   ├─ services/
     │   ├─ repository/
     │   ├─ dtos/
     │   ├─ entities/       # opcional (quando fizer sentido fora do Prisma)
     │   ├─ events/         # opcional (domain events, listeners)
     │   └─ gateways/       # opcional (websocket por feature)
     ├─ <feature-b>/
     │   └─ ...
     └─ <feature-n>/
         └─ ...

### Fluxo padrão por módulo

- **Controller**
    - Recebe requests
    - Valida DTOs (`class-validator`)
    - Chama **Service**
- **Service**
    - Centraliza regras de negócio
    - Orquestra chamadas a repositórios e integrações
    - Emite eventos quando necessário
- **Repository**
    - Encapsula Prisma (queries, transações, locks, paginação)
    - Evita espalhar `prisma.*` pelo código

> Regras de ouro:
> 
> - Controller “fino”.
> - Service “dono” do caso de uso.
> - Repository “dono” do banco.

---

## Considerações Técnicas (Backend)

### Validação e tipagem

- `class-validator` + `class-transformer` nos DTOs.
- Pipes globais no Nest (`ValidationPipe`) com `whitelist` e `transform`.

### Autenticação e autorização

- Autenticação via **JWT**.
- Web: preferir **cookies HttpOnly** (mais seguro contra XSS).
- Mobile: **Bearer token**.
- Autorização via **Guards** + decorator de roles/permissões.
- Multi-tenant (se aplicável): impor `tenantId` em todas as queries sensíveis.

### Banco de dados

- `schema.prisma` centralizado.
- Migrações versionadas.
- Transações para operações multi-etapa.
- Índices e constraints revisados nos endpoints críticos.

### Arquivos (Storage)

- Upload via client S3-compatible (bucket por app/ambiente).
- Persistir apenas metadados/URLs (ou chaves) no banco.
- Políticas de acesso (ACL) alinhadas ao modelo de permissão (usuário/tenant).

### Integrações externas

- Cada integração deve ser encapsulada em `common/<integration>/` com uma interface clara.
- Evitar dependência direta de SDKs externos espalhados nos módulos.
- Exemplo: IA, pagamentos, e-mail, analytics, etc.

### HTTPS e segurança

- HTTPS obrigatório em produção.
- Rate limiting e proteção básica (headers, CORS, etc.).
- Sanitização de logs (não logar segredos/tokens/PII).

---

## Frontend Web

### Stack recomendada

- **Next.js (App Router)** + TypeScript
- **Shadcn/UI** (base de componentes)
- **React Query** para cache e sincronização de dados (ou equivalente)
- Context API/Zustand para estado local/global leve

### Estrutura de pastas (frontend)

```
src/
 ├─ app/
 │   ├─ layout.tsx
 │   ├─ page.tsx
 │   └─ (routes)/
 │       ├─ <route-a>/
 │       └─ <route-b>/
 ├─ modules/
 │   ├─ <feature-a>/
 │   │   ├─ components/
 │   │   ├─ hooks/
 │   │   ├─ services/      # client http, adapters, endpoints
 │   │   ├─ schemas/       # zod schemas (opcional)
 │   │   ├─ state/         # context/zustand (se necessário)
 │   │   └─ utils/
 │   ├─ <feature-b>/
 │   └─ <feature-n>/
 └─ shared/
     ├─ components/
     ├─ hooks/
     ├─ lib/               # http client, helpers globais
     ├─ styles/
     └─ utils/

```

### Autenticação

- Preferência: **cookies HttpOnly** com refresh/rotation quando necessário.
- Alternativa: NextAuth, desde que esteja alinhado ao backend.
- Frontend não deve “conhecer” detalhes internos do token além do necessário.

---

## Mobile (Opcional)

### Stack recomendada

- **React Native + Expo**
- Organização modular semelhante ao web (`src/modules/...`)
- Reaproveitar hooks, validações e modelos quando fizer sentido (monorepo ajuda)

### Autenticação

- Bearer token.
- Estratégia de refresh clara (ou sessões curtas com re-login).
- Storage seguro (SecureStore/Keychain/Keystore).

---

## Serviços Compartilhados e Cross-Cutting Concerns

### Integrações “plugáveis”

Sugestão de padronização em `common/`:

- `common/mail` (SendGrid, SES, etc.)
- `common/storage` (S3/Supabase)
- `common/payments` (Stripe, etc.) – futuro
- `common/ai` (LLM provider) – opcional
- `common/queue` (BullMQ/SQS) – opcional

### Realtime (opcional)

- Socket.IO apenas onde agregar valor (painel, status, eventos).
- Gateways por feature: `modules/<feature>/gateways/`.

### Jobs e filas (opcional)

- Processamentos longos devem ir para fila.
- Módulos expõem “handlers” e `common/queue` fornece a infra.

---

## Observabilidade

### Backend

- Logger estruturado (pino/winston) com correlation-id.
- Interceptors para logging de requests e performance.
- Métricas básicas (latência, erros, throughput) via endpoint de health/metrics se aplicável.

### Frontend

- Analytics (GA/segment/etc.) para eventos relevantes.
- Monitoramento de erros (Sentry) é recomendado.

---

## Diretrizes Gerais

- Controllers são finos; Services concentram a lógica.
- Repositories isolam banco e queries complexas.
- `common/` guarda infraestrutura e componentes transversais.
- Padrão consistente de nomes: `controllers`, `services`, `repository`, `dtos`.
- Evitar “pasta genérica” no root do frontend: preferir `modules/` + `shared/`.
- Recursos opcionais (realtime, pagamentos, IA, filas) entram como **adapters** em `common/`, sem poluir módulos.

---