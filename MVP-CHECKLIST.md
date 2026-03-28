# MVP-CHECKLIST.md
Checklist de Implementação — Marketplace de Locação (Equipamentos para Eventos) — MVP 1.0

> Este checklist deriva diretamente do `MVP-REQUIREMENTS.md` e organiza as entregas por stack.
> Critério geral: um item só pode ser marcado como concluído quando houver:
> - comportamento implementado + validações + regras de negócio
> - tratamento de erros e estados
> - cobertura mínima de testes (onde fizer sentido)
> - pronto para rodar em ambiente local (setup infra fora do escopo)

---

## 1) Backend (NestJS + Prisma)

### 1.1 Base do projeto
- [x] Criar estrutura do backend (`app/backend`) com NestJS
- [x] Configurar `common/configs` com validação de env (schema)
- [x] Configurar `common/prisma` (PrismaModule + PrismaService)
- [x] Configurar `common/http` (ValidationPipe global, exception filter global, interceptors)
- [x] Configurar `common/auth` (JWT, guards, decorators `@CurrentUser`, `@Roles`)
- [x] Configurar logger estruturado + correlation-id (`common/observability`)
- [x] Criar padrão de resposta e erros (400/401/403/404/409/500) consistente

### 1.2 Modelagem de banco (Prisma schema)
> Implementar entidades e constraints mínimas para suportar o MVP.

- [x] `Account` (email único, hash de senha, status, timestamps)
- [x] `IdentityDocument` (cpfCnpj único global, personType PF/PJ, legalName)
- [x] `Profile` (role CLIENT/SUPPLIER, 1:1 com Account no MVP)
- [x] `SupplierCompany` (perfil fornecedor + completionStatus)
- [x] `EquipmentCategory` (name, slug, active)
- [x] `Equipment` (supplierCompanyId, categoryId, status, dailyPrice, requiresOperator, region)
- [x] `EquipmentMedia` (mínimo 3 fotos para publicar)
- [x] `AvailabilityBlock` (MANUAL_BLOCK / SYSTEM_HOLD / RENT_CONFIRMED, intervalo)
- [x] `RentalRequest` (datas, notas, status PENDING/APPROVED/REJECTED/EXPIRED/CANCELED, paymentDueAt)
- [x] `Rental` (status lifecycle, relação 1:1 com request no MVP)
- [x] `RentalStatusHistory` (audit de mudanças de status)
- [x] `Payment` (escrow: amountGross, fee, net, method CARD/PIX, status)
- [x] `Payout` (repasse: agendado/enviado/falhou)
- [x] `ChatThread` (1:1 com rental, status OPEN/ARCHIVED)
- [x] `ChatMessage` (TEXT/IMAGE/DOCUMENT, senderType)
- [x] `Favorites` (opcional no MVP; ativar se for entregar dashboard do cliente)

**Constraints e índices mínimos**
- [x] Unique: `Account.email`
- [x] Unique: `IdentityDocument.cpfCnpj`
- [x] Unique: `Profile.accountId`
- [x] Unique: `SupplierCompany.accountId` (separado ou via profile)
- [x] Unique: `ChatThread.rentalId`
- [x] Índices em: `Equipment.categoryId`, `Equipment.supplierCompanyId`, `RentalRequest.status`, `Rental.status`, `AvailabilityBlock.equipmentId`, `Payment.rentalId`
- [x] Validar regra: não permitir sobreposição confirmada no mesmo equipamento (via lógica no service + transação/lock)

### 1.3 Auth — Cadastro, login e perfil
- [x] Endpoint: **POST** `/auth/register` (PF/PJ, cpf/cnpj único, email único, senha)
- [x] Endpoint: **POST** `/auth/login` (JWT; web cookie HttpOnly ou bearer conforme arquitetura)
- [x] Endpoint: **GET** `/auth/me` (dados da conta + role)
- [x] Endpoint: **POST** `/profile/choose-role` (CLIENT ou SUPPLIER; no MVP 1 role ativa)
- [x] Guard de role para rotas de fornecedor e admin
- [x] Padronizar erros: email duplicado / cpfCnpj duplicado / credenciais inválidas

### 1.4 Catálogo — Categorias (mínimo)
- [x] CRUD mínimo de categorias (pode ser apenas Admin):
  - [x] **GET** `/categories`
  - [x] **POST** `/categories` (admin)
  - [x] **PATCH** `/categories/:id` (admin)
  - [x] **DELETE**/desativar `/categories/:id` (admin, preferir `active=false`)
- [x] Garantir `slug` consistente e único

### 1.5 Fornecedor — Perfil da empresa
- [x] Endpoint: **GET** `/supplier/profile` (dados atuais)
- [x] Endpoint: **PUT** `/supplier/profile` (atualizar campos obrigatórios/opcionais)
- [x] Regras:
  - [x] Calcular/atualizar `profileCompletionStatus`
  - [x] Bloquear recebimento de solicitações se `INCOMPLETE`
- [x] Validações: campos obrigatórios, limites de tamanho (descrição, regras)

### 1.6 Fornecedor — Equipamentos
- [x] Endpoint: **POST** `/supplier/equipments` (criar equipamento)
- [x] Endpoint: **GET** `/supplier/equipments` (listar do fornecedor)
- [x] Endpoint: **GET** `/supplier/equipments/:id`
- [x] Endpoint: **PATCH** `/supplier/equipments/:id` (editar)
- [x] Endpoint: **DELETE** `/supplier/equipments/:id` (remover ou desativar)
- [x] Regras:
  - [x] Não permitir remover se existir aluguel futuro CONFIRMED/IN_PROGRESS
  - [x] Publicação/visibilidade exige:
    - [x] Equipment.status = ACTIVE
    - [x] Perfil fornecedor COMPLETE
    - [x] Mínimo 3 fotos
- [x] Upload de mídia:
  - [x] Endpoint: **POST** `/supplier/equipments/:id/media` (foto/vídeo)
  - [x] Endpoint: **DELETE** `/supplier/equipments/:id/media/:mediaId`
  - [x] Persistir `storageKey/url` no banco

### 1.7 Disponibilidade — Bloqueios e consistência
- [x] Endpoint: **POST** `/supplier/equipments/:id/availability-blocks` (MANUAL_BLOCK)
- [x] Endpoint: **GET** `/supplier/equipments/:id/availability-blocks`
- [x] Endpoint: **DELETE** `/supplier/availability-blocks/:blockId` (somente MANUAL_BLOCK)
- [x] Implementar função central: `isEquipmentAvailable(equipmentId, start, end)` (considera todos blocks)
- [x] Garantir que a busca e a criação de request usem a mesma regra de disponibilidade

### 1.8 Marketplace — Busca pública (visitante/cliente)
- [x] Endpoint: **GET** `/marketplace/equipments` com filtros:
  - [x] categoryId
  - [x] priceMin/priceMax
  - [x] startDate/endDate
  - [x] region
  - [x] requiresOperator (true/false)
- [x] Regra:
  - [x] Se start/end informados: retornar somente equipamentos realmente disponíveis
  - [x] Se não informados: retornar equipamentos ACTIVE e fornecedor COMPLETE (sem garantia de disponibilidade)
- [x] Endpoint: **GET** `/marketplace/equipments/:id` (detalhe + galeria + regras + calendário visual)
- [x] Endpoint: **GET** `/marketplace/equipments/:id/calendar` (intervalo e blocks normalizados p/ UI)

### 1.9 Cliente — Solicitação de aluguel (RentalRequest)
- [x] Endpoint: **POST** `/rentals/requests` (cria request com status PENDING)
  - [x] valida datas e disponibilidade
  - [x] salva notes (opcional)
- [x] Endpoint: **GET** `/rentals/requests/me` (cliente lista)
- [x] Endpoint: **GET** `/rentals/requests/:id` (detalhe)
- [x] Tratamento de corrida:
  - [x] se indisponível ao enviar, retornar erro “indisponível” (409) com mensagem clara

### 1.10 Fornecedor — Aprovar/recusar solicitações
- [x] Endpoint: **GET** `/supplier/rentals/requests` (listar PENDING/APPROVED etc.)
- [x] Endpoint: **POST** `/supplier/rentals/requests/:id/approve`
  - [x] cria `SYSTEM_HOLD` no intervalo (transação)
  - [x] define `paymentDueAt` (ex.: now + 24h)
  - [x] muda status request -> APPROVED e rental -> PAYMENT_PENDING
  - [x] registra history
- [x] Endpoint: **POST** `/supplier/rentals/requests/:id/reject`
  - [x] status request -> REJECTED (motivo opcional)
  - [x] registra history
- [x] Garantir que só o fornecedor dono do equipamento pode aprovar/recusar

### 1.11 Expiração automática (anti-overbooking)
- [x] Implementar job/scheduler:
  - [x] encontra requests APPROVED/PAYMENT_PENDING com `paymentDueAt < now` e sem payment PAID
  - [x] marca request/rental como EXPIRED
  - [x] remove `SYSTEM_HOLD`
  - [x] registra status history
- [x] Endpoint/rota admin (opcional) para disparar “run expiration” manualmente (apenas desenvolvimento)

### 1.12 Checkout e pagamentos (escrow)
> O gateway específico pode ser adapter. O MVP exige estados e persistência.

- [x] Endpoint: **GET** `/checkout/:rentalId` (somente PAYMENT_PENDING)
  - [x] retorna breakdown: gross, fee, total, método disponível
- [x] Endpoint: **POST** `/payments/initiate` (rentalId + method CARD/PIX)
  - [x] cria Payment INITIATED/PENDING
  - [x] retorna instruções (ex.: pix payload) conforme adapter
- [x] Endpoint: **POST** `/payments/confirm` (simulação/dev) ou webhook handler (prod)
  - [x] marca payment como PAID
  - [x] rental -> CONFIRMED
  - [x] converte SYSTEM_HOLD -> RENT_CONFIRMED (ou remove e cria confirmado)
  - [x] registra status history
  - [x] cria ChatThread OPEN
- [x] Regras:
  - [x] Checkout apenas após aprovação
  - [x] Chat apenas após payment PAID
  - [x] Payment ligado 1:1 ao rental (ou 1:N com “último válido” — definir e implementar)

### 1.13 Lifecycle do aluguel (IN_PROGRESS / FINISHED)
- [x] Implementar transição CONFIRMED -> IN_PROGRESS:
  - [x] opção: job que marca IN_PROGRESS quando `startDateTime <= now`
  - [x] registrar status history
- [x] Implementar finalização:
  - [x] Endpoint fornecedor: **POST** `/supplier/rentals/:id/finish`
  - [x] rental -> FINISHED
  - [x] arquivar ChatThread
  - [x] registrar status history
  - [x] agendar Payout (SCHEDULED)
- [x] Implementar regra de liberação financeira:
  - [x] Payout somente após FINISHED
  - [x] “pendente” no dashboard quando PAID e não FINISHED

### 1.14 Chat (por aluguel)
- [x] Endpoint: **GET** `/chat/threads/:rentalId` (somente participantes e payment PAID)
- [x] Endpoint: **GET** `/chat/threads/:threadId/messages` (paginação)
- [x] Endpoint: **POST** `/chat/threads/:threadId/messages` (TEXT/IMAGE/DOCUMENT)
- [x] Upload para mensagens com mídia:
  - [x] storageKey/url + tipo + tamanho
- [x] Regras:
  - [x] um chat por aluguel
  - [x] após FINISHED: thread arquivada, mensagens somente leitura
- [x] (Opcional) Bloqueio de contatos:
  - [x] heurística simples para telefone/email
  - [x] retornar erro com mensagem de bloqueio

### 1.15 Dashboards (Fornecedor e Cliente)
- [x] Endpoint: **GET** `/supplier/dashboard`
  - [x] total equipamentos
  - [x] alugados no mês
  - [x] faturamento bruto/fee/líquido
  - [x] próximos aluguéis (timeline)
  - [x] taxa ocupação (definição do MVP implementada)
  - [x] pendências (requests PENDING)
- [x] Endpoint: **GET** `/supplier/finance`
  - [x] ganhos por período (filtro)
  - [x] mais alugados
  - [x] valores pendentes (escrow)
  - [x] histórico
- [x] Endpoint: **GET** `/client/dashboard`
  - [x] histórico de aluguéis + status + valores pagos
  - [x] favoritos (se habilitado)

### 1.16 Admin (mínimo operacional)
- [x] Guard/role ADMIN (mesmo que seja hardcoded no MVP)
- [x] Endpoint: **GET** `/admin/accounts` (filtros básicos)
- [x] Endpoint: **GET** `/admin/suppliers`
- [x] Endpoint: **GET** `/admin/equipments`
- [x] Endpoint: **GET** `/admin/rentals` + `/admin/requests`
- [x] Endpoint: **GET** `/admin/payments` + `/admin/payouts`
- [x] Ações mínimas:
  - [x] ativar/desativar categoria
  - [x] ativar/desativar equipamento (moderação)
  - [x] (opcional) bloquear conta

### 1.17 Qualidade e testes mínimos
- [x] Testes unitários de services críticos:
  - [x] disponibilidade e overbooking (SYSTEM_HOLD / RENT_CONFIRMED)
  - [x] aprovação e expiração
  - [x] confirmação de pagamento e criação de chat
- [x] Testes de integração (mínimo):
  - [x] fluxo: request -> approve -> pay -> chat -> finish
- [x] Seed (opcional dev):
  - [x] categorias, 1 fornecedor, 1 cliente, equipamentos com mídia, alguns blocks

---

## 2) Frontend Web (Next.js)

### 2.1 Base do projeto
- [x] Criar `app/frontend` com Next.js (App Router) + TS
- [x] Configurar design system (shadcn/ui) e estrutura `modules/` + `shared/`
- [x] Configurar HTTP client (`shared/lib/http`) + interceptors de erro
- [x] Configurar React Query (provider + keys padronizadas)

### 2.2 Auth e perfil
- [x] Páginas:
  - [x] `/login`
  - [x] `/register`
  - [x] `/choose-role`
- [x] Fluxo:
  - [x] cadastro PF/PJ com validações
  - [x] login e persistência (cookie ou bearer conforme arquitetura)
  - [x] escolher role e redirecionar corretamente
- [x] Guard de rotas (layout/middleware):
  - [x] cliente x fornecedor x admin (quando aplicável)

### 2.3 Marketplace (visitante/cliente)
- [x] Home/Explorar:
  - [x] lista de equipamentos (cards)
  - [x] exibir foto principal, nome, diária, tags (com operador)
- [x] Filtros:
  - [x] categoria
  - [x] faixa de preço
  - [x] datas (início/fim)
  - [x] região
  - [x] operador sim/não
- [x] Regras de UX:
  - [x] com datas: lista só disponíveis
  - [x] sem datas: lista geral (sem prometer disponibilidade)
- [x] Tela de detalhe:
  - [x] galeria + descrição + regras do fornecedor
  - [x] calendário visual (consome endpoint calendar)
  - [x] CTA “Solicitar aluguel”

### 2.4 Solicitação de aluguel (cliente)
- [x] Tela “Solicitar aluguel”:
  - [x] selecionar datas
  - [x] campo observações (opcional)
  - [x] enviar request
- [x] Tela de status da solicitação/aluguel:
  - [x] estado “Aguardando aprovação”
  - [x] mostrar próximos passos e timeline

### 2.5 Checkout (cliente)
- [x] Bloquear acesso ao checkout se não estiver PAYMENT_PENDING
- [x] Tela de checkout:
  - [x] resumo, datas, valores (gross/fee/total)
  - [x] escolher método (CARD/PIX)
  - [x] estado “pagamento em processamento” (principalmente PIX)
- [x] Após confirmação:
  - [x] status “Pago — Confirmado”
  - [x] liberar acesso ao chat do aluguel

### 2.6 Chat (cliente e fornecedor)
- [x] Tela de chat por aluguel:
  - [x] listar mensagens (paginação/infinite scroll)
  - [x] enviar texto
  - [x] upload imagem
  - [x] upload documento
- [x] Regras de UX:
  - [x] chat indisponível antes de pagar (mostrar motivo)
  - [x] após finalização: somente leitura + indicador “Arquivado”

### 2.7 Área do fornecedor (no mesmo frontend ou separado)
> Se o produto usar um frontend único para cliente + fornecedor.

- [x] Dashboard fornecedor:
  - [x] cards: total equipamentos, alugados mês, bruto/fee/líquido, pendências
  - [x] timeline próximos aluguéis
- [x] Perfil da empresa:
  - [x] formulário completo + status de completude
  - [x] bloquear ações e exibir checklist do que falta
- [x] Equipamentos:
  - [x] lista
  - [x] criar/editar
  - [x] upload de mídia (mínimo 3 fotos)
  - [x] ativar/desativar
- [x] Disponibilidade:
  - [x] calendário de bloqueios manuais
  - [x] criar/remover MANUAL_BLOCK
- [x] Solicitações:
  - [x] lista requests PENDING
  - [x] aprovar/recusar (motivo opcional)
  - [x] exibir tempo restante para pagamento quando aprovado

### 2.8 Histórico e financeiro
- [x] Cliente:
  - [x] histórico aluguéis (status + valores pagos)
  - [x] favoritos (se habilitado)
- [x] Fornecedor:
  - [x] ganhos por período
  - [x] pendências (escrow)
  - [x] histórico

### 2.9 Qualidade
- [x] Loading/empty/error states para todas as telas críticas
- [x] Mensagens claras para conflitos (409 indisponível, expiração)
- [x] Validações de datas e formatos em UI
- [x] Acessibilidade básica (labels, focus, navegação)

---

## 3) Admin Frontend (Next.js)

### 3.1 Base
- [x] Criar `app/frontend-admin` com Next.js + TS
- [x] Autenticação/guard ADMIN (mínimo)
- [x] Layout com navegação e tabelas

### 3.2 Telas mínimas operacionais
- [x] Contas:
  - [x] listar/filtrar accounts
  - [x] ver detalhes (role, status)
  - [x] (opcional) bloquear/desbloquear
- [x] Fornecedores:
  - [x] listar/filtrar
  - [x] status de completude
- [x] Equipamentos:
  - [x] listar/filtrar
  - [x] ativar/desativar (moderação)
- [x] Categorias:
  - [x] criar
  - [x] listar/filtrar (inclui inativas)
  - [x] ativar/desativar
- [x] Solicitações e aluguéis:
  - [x] listar/filtrar por status
  - [x] ver timeline/status history (somente leitura)
- [x] Pagamentos e repasses:
  - [x] listar payments/payouts
  - [x] status e valores (gross/fee/net)

---

## 4) Mobile (Opcional — React Native + Expo)

> Marque esta seção apenas se o MVP incluir mobile.

### 4.1 Base
- [ ] Criar `app/mobile` com Expo + TS
- [ ] Estrutura modular `modules/` + `shared/`
- [ ] HTTP client + gerenciamento de sessão (Bearer)
- [ ] Storage seguro para token (SecureStore)

### 4.2 Fluxos mínimos
- [ ] Login/cadastro/choose-role
- [ ] Explorar + filtros + detalhe
- [ ] Solicitação de aluguel
- [ ] Checkout (PIX/CARD conforme suportado)
- [ ] Chat do aluguel
- [ ] Histórico do cliente
- [ ] (Se fornecedor no mobile) dashboard + aprovar/recusar + equipamentos (opcional)

---

## 5) Critérios finais de “MVP pronto”
- [ ] Fluxo completo E2E funcionando:
  - [ ] visitante explora -> cliente solicita -> fornecedor aprova -> cliente paga -> chat -> finalizar -> histórico
- [ ] Anti-overbooking garantido:
  - [ ] SYSTEM_HOLD ao aprovar
  - [ ] expiração automática libera datas
  - [ ] busca respeita bloqueios
- [ ] Chat somente após pagamento e arquivado após finalização
- [ ] Financeiro consistente (gross/fee/net) e “pendente” (escrow) antes da finalização
- [ ] Admin mínimo operacional disponível
- [ ] Tratamento de erros e estados de UI concluído
- [ ] Testes mínimos dos services críticos implementados

---

## 6) Melhorias de UI (pós-fases)
- [x] Navegação em sidebar no Web (`app/frontend`)
- [x] Dashboard Admin com métricas globais
- [x] Financeiro do fornecedor com filtros por período + top equipamentos
- [x] Tema claro/escuro (Web + Admin)
- [x] Exibir e facilitar upload de fotos (3+) no equipamento do fornecedor

---
Fim do checklist.
