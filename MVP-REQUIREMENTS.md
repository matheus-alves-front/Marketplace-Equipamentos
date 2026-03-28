# MVP-REQUIREMENTS.md
Marketplace de Locação de Equipamentos para Eventos (PRD ecomm) — Versão 1.0

## 0. Objetivo e Escopo do MVP

### Objetivo do produto
Criar um marketplace digital com **checkout interno** e **controle completo do fluxo de locação**, conectando **fornecedores de equipamentos para eventos** a **clientes** que desejam alugar, garantindo:
- Segurança financeira (pagamento intermediado / escrow)
- Organização por calendário (disponibilidade real)
- Clareza de status (linha do tempo do aluguel)
- Comunicação contextual (chat por aluguel)
- Intermediação confiável (taxa por transação)

### O que está explicitamente fora deste documento
- Deploy, infraestrutura, CI/CD, setup de banco, provisionamento de serviços
- Escolha específica de gateway de pagamento (a integração será detalhada no ARCHITECTURE.md)

### Princípios do MVP
- Um fluxo completo “do início ao fim” sem ambiguidades
- Sem overbooking (bloqueio provisório + expiração)
- Fornecedor só pode receber solicitações com perfil completo
- Chat só existe quando há pagamento confirmado
- Plataforma retém e libera valores ao fornecedor somente após finalização

---

## 1. Tipos de Usuário e Permissões

### 1.1 Visitante (não logado)
Pode:
- Navegar pelo marketplace
- Visualizar lista de equipamentos
- Aplicar filtros (datas, região, categoria, preço, operador)
- Ver preço e disponibilidade (apenas agregada/visual, sem dados sensíveis)
Não pode:
- Solicitar aluguel
- Acessar checkout
- Usar chat
- Ver informações sensíveis (documentos, contatos diretos, dados pessoais)

### 1.2 Cliente (User)
É:
- Pessoa física ou jurídica que deseja alugar equipamentos
Pode:
- Criar solicitações de aluguel (com datas)
- Acompanhar status do aluguel
- Realizar checkout após aprovação
- Usar chat após pagamento
- Ver histórico de aluguéis e valores pagos
- (MVP) Favoritar equipamentos (se implementado no PRD como dashboard do cliente)

### 1.3 Fornecedor (Company)
É:
- Pessoa física (CPF) ou jurídica (CNPJ) que oferece equipamentos para locação
Pode:
- Completar perfil da empresa
- Cadastrar/editar equipamentos (com fotos, preço, regras)
- Gerenciar calendário de disponibilidade (bloqueios e datas ocupadas)
- Receber solicitações e aprovar/recusar
- Ver dashboard operacional e financeiro
- Usar chat (por aluguel) após pagamento

### 1.4 Admin da Plataforma (escopo mínimo operacional)
Observação: o PRD não detalha Admin, porém o repositório proposto inclui `admin-frontend/`.
Para evitar lacunas operacionais, o MVP deve incluir um **Admin mínimo** para:
- Visualizar usuários, fornecedores, equipamentos e aluguéis
- Visualizar pagamentos e repasses (status do escrow)
- Gerenciar catálogo de categorias (se categorias forem geridas pela plataforma)
- (Opcional) Moderação básica de mídia/documentos no chat (bloqueio/remoção)
Tudo que for além disso deve ser marcado como “pós-MVP”.

---

## 2. Fluxo Mental do Produto (E2E)

1. Visitante entra no site
2. Navega pelos equipamentos disponíveis
3. Define filtros (datas, região, categoria, preço)
4. Escolhe um equipamento
5. Clica em “Solicitar aluguel”
6. Sistema solicita login ou cadastro
7. Usuário cria conta e escolhe perfil (Cliente ou Fornecedor)
8. Cliente envia solicitação com datas
9. Fornecedor recebe solicitação
10. Fornecedor aprova ou recusa
11. Se aprovado → sistema aguarda pagamento por prazo (ex.: 24h)
12. Cliente realiza checkout interno
13. Pagamento confirmado
14. Aluguel entra em status confirmado
15. Chat exclusivo é liberado
16. Evento acontece (aluguel “em andamento”)
17. Aluguel é finalizado
18. Valores são contabilizados (taxa plataforma / líquido fornecedor)
19. Histórico fica disponível (cliente e fornecedor)

---

## 3. Cadastro e Autenticação

### 3.1 Cadastro Inicial (Conta Base)
Objetivo:
- Criar uma conta base para qualquer usuário (sem perfil final definido ainda).

Inputs obrigatórios:
- Tipo de pessoa: PF (CPF) ou PJ (CNPJ)
- Nome completo (PF) ou Razão social (PJ)
- Email
- Senha
- Confirmação de senha

Regras de negócio:
- CPF/CNPJ deve ser **único** no sistema
- Email deve ser **único**
- Senha com critérios mínimos (ex.: tamanho mínimo, complexidade; detalhar no ARCHITECTURE.md)
- Cadastro cria:
  - `Account` (conta base)
  - `PersonDocument` (CPF/CNPJ e tipo)
  - Não cria automaticamente perfil de Cliente ou Fornecedor sem a etapa 3.2

Experiência do usuário:
- Validações em tempo real (email inválido, senhas não conferem)
- Mensagens claras para duplicidade de CPF/CNPJ e email
- Pós-cadastro: direcionar para “Escolha de Perfil”

### 3.2 Escolha de Perfil (Role Selection)
Objetivo:
- Definir o papel principal no MVP.

Opções:
- “Quero alugar equipamentos” → Cliente
- “Quero oferecer equipamentos” → Fornecedor

Regras de negócio:
- No MVP: **apenas um perfil ativo** por conta
- Estrutura preparada para multi-perfil futuro (ex.: mesma conta poder ser cliente e fornecedor)

Experiência do usuário:
- Tela simples com duas opções, explicando o que muda
- Após escolher:
  - Cliente: vai para Home / Explorar
  - Fornecedor: vai para onboarding do Perfil da Empresa (se necessário)

---

## 4. Modelagem Conceitual de Dados (MVP)

> Este é um modelo conceitual (entidades/campos/relacionamentos). A modelagem física (tipos exatos, índices, constraints) será refinada no ARCHITECTURE.md.

### 4.1 Entidades Principais

#### Account
- id
- email (único)
- passwordHash
- status (ACTIVE, BLOCKED, DELETED)
- createdAt, updatedAt, lastLoginAt

#### IdentityDocument
- id
- accountId (único por account)
- personType (PF, PJ)
- cpfCnpj (único global)
- legalName (nome completo ou razão social)
- tradeName (opcional, para PJ)
- createdAt, updatedAt

#### Profile (MVP single-role)
- id
- accountId (único)
- role (CLIENT, SUPPLIER)
- createdAt, updatedAt

#### SupplierCompany (Perfil do Fornecedor)
- id
- accountId (1:1 com perfil SUPPLIER)
- companyName
- description
- serviceRegion (texto ou estrutura: cidade/UF/raio; detalhar no ARCHITECTURE.md)
- eventTypes (lista)
- operationalRules (retirada, entrega, montagem; texto estruturado)
- institutionalPhotos (lista de mídias)
- institutionalVideo (mídia opcional)
- profileCompletionStatus (INCOMPLETE, COMPLETE)
- createdAt, updatedAt

Regra:
- `profileCompletionStatus = COMPLETE` é obrigatório para receber solicitações.

#### EquipmentCategory
- id
- name
- slug
- active
- createdAt, updatedAt

#### Equipment
- id
- supplierCompanyId
- name
- categoryId
- technicalDescription
- dailyPrice
- requiresOperator (boolean)
- usageOrPickupRegion (texto/estrutura)
- status (ACTIVE, INACTIVE)
- minPhotosOk (derivado)
- createdAt, updatedAt

Regras:
- Deve ter no mínimo 3 fotos para ficar publicável
- Só aparece na busca se:
  - status = ACTIVE
  - perfil fornecedor COMPLETE
  - tiver disponibilidade real no intervalo solicitado

#### EquipmentMedia
- id
- equipmentId
- type (PHOTO, VIDEO)
- url / storageKey
- orderIndex
- createdAt

Regra:
- mínimo 3 entradas do tipo PHOTO

#### AvailabilityBlock (bloqueios manuais e operacionais)
- id
- equipmentId
- startDateTime
- endDateTime
- type (MANUAL_BLOCK, SYSTEM_HOLD, RENT_CONFIRMED)
- originId (ex.: requestId, rentId, opcional)
- createdAt

Uso:
- MANUAL_BLOCK: fornecedor bloqueia datas
- SYSTEM_HOLD: bloqueio provisório ao aprovar solicitação (com expiração)
- RENT_CONFIRMED: datas ocupadas por aluguel pago/confirmado

#### RentalRequest (Solicitação)
- id
- equipmentId
- clientAccountId
- supplierCompanyId (derivado do equipamento; materializar para performance)
- startDateTime
- endDateTime
- notes (opcional)
- status (PENDING, APPROVED, REJECTED, EXPIRED, CANCELED)
- rejectedReason (opcional)
- approvedAt (opcional)
- paymentDueAt (quando aprovado, define prazo ex.: +24h)
- createdAt, updatedAt

Regras:
- PENDING: criada pelo cliente
- APPROVED/REJECTED: ação do fornecedor
- Ao APPROVED:
  - criar AvailabilityBlock SYSTEM_HOLD no intervalo
  - setar paymentDueAt
- Se paymentDueAt expirar sem pagamento:
  - status → EXPIRED
  - remover SYSTEM_HOLD

#### Rental (Aluguel)
- id
- requestId (1:1)
- equipmentId
- clientAccountId
- supplierCompanyId
- startDateTime
- endDateTime
- status (AWAITING_APPROVAL, PAYMENT_PENDING, CONFIRMED, IN_PROGRESS, FINISHED, CANCELED, EXPIRED)
- priceBreakdown (ver seção financeira)
- createdAt, updatedAt
- statusHistory (ver abaixo)

Regra:
- O Rental pode nascer já com `AWAITING_APPROVAL` ao criar request, ou pode ser derivado do request. No MVP, recomenda-se 1:1 request → rental para simplificar status e histórico.

#### RentalStatusHistory
- id
- rentalId
- fromStatus
- toStatus
- actorType (CLIENT, SUPPLIER, SYSTEM, ADMIN)
- actorId (accountId/adminId opcional)
- note (opcional)
- createdAt

#### Payment (Escrow)
- id
- rentalId
- provider (abstract)
- method (CARD, PIX)
- amountGross
- platformFeeAmount
- amountNetSupplier
- currency
- status (INITIATED, PENDING, PAID, FAILED, REFUNDED, CHARGEDBACK)
- paidAt
- createdAt, updatedAt

Regras:
- Checkout só permitido quando request/rental estiver aprovado
- Chat só libera quando payment.status = PAID
- Repasse ao fornecedor só ocorre após FINISHED

#### Payout (Repasse ao Fornecedor)
- id
- supplierCompanyId
- rentalId
- amount
- status (SCHEDULED, SENT, FAILED)
- createdAt, updatedAt

#### ChatThread (um por aluguel)
- id
- rentalId (único)
- status (OPEN, ARCHIVED)
- createdAt, updatedAt

#### ChatMessage
- id
- threadId
- senderType (CLIENT, SUPPLIER, SYSTEM)
- senderAccountId
- type (TEXT, IMAGE, DOCUMENT)
- contentText (opcional)
- mediaUrl/storageKey (opcional)
- createdAt

Regras:
- Thread criada/liberada apenas após Payment = PAID
- Thread arquivada ao finalizar o aluguel

#### Favorites (opcional, se ativar dashboard do cliente)
- id
- clientAccountId
- equipmentId
- createdAt

---

## 5. Regras de Disponibilidade e Anti-Overbooking

### 5.1 Busca por disponibilidade
- Resultados devem exibir **apenas equipamentos realmente disponíveis** no intervalo solicitado.
- Disponibilidade deve considerar:
  - RENT_CONFIRMED (datas ocupadas)
  - SYSTEM_HOLD (bloqueio provisório)
  - MANUAL_BLOCK (bloqueios do fornecedor)
- Um equipamento “disponível” significa:
  - não existe nenhum AvailabilityBlock que intersecte o intervalo solicitado

### 5.2 Bloqueio provisório ao aprovar solicitação
- Ao fornecedor aprovar uma solicitação:
  - criar `SYSTEM_HOLD` no intervalo
  - definir `paymentDueAt` (ex.: 24h)
- Enquanto SYSTEM_HOLD existir:
  - o equipamento não aparece disponível em buscas que intersectem o período

### 5.3 Expiração automática
- Um job/sistema deve:
  - identificar requests/rentals com `paymentDueAt` expirado e sem pagamento
  - mudar status para EXPIRED
  - remover SYSTEM_HOLD
- Experiência do usuário:
  - Cliente vê status “Expirado” e pode tentar novamente
  - Fornecedor vê status “Expirado” e o calendário é liberado automaticamente

---

## 6. Área do Fornecedor (Company)

### 6.1 Tela: Dashboard do Fornecedor
Objetivo:
- Visão operacional e financeira rápida.

Conteúdo mínimo:
- Total de equipamentos cadastrados
- Equipamentos alugados no mês (contagem de rentals CONFIRMED/IN_PROGRESS/FINISHED no mês)
- Faturamento bruto (soma amountGross pago no período)
- Faturamento líquido (soma amountNetSupplier)
- Taxa da plataforma (soma platformFeeAmount)
- Próximos aluguéis (linha do tempo dos próximos rentals CONFIRMED/IN_PROGRESS)
- Taxa média de ocupação (definição no MVP: dias ocupados / dias do período, por equipamento ou agregado)
- Solicitações pendentes (requests PENDING)

Regras de negócio:
- Valores sempre mostrar: bruto, taxa, líquido
- Atualização em tempo real (se houver websockets; detalhar no ARCHITECTURE.md) ou polling (fallback)

Experiência do usuário:
- Cards com números e tendências (sem complexidade excessiva)
- Lista/linha do tempo clicável para detalhe do aluguel

### 6.2 Tela: Perfil da Empresa
Objetivo:
- Construir confiança e clareza para o cliente.

Inputs obrigatórios:
- Nome da empresa
- Descrição
- Região de atendimento
- Tipos de eventos atendidos
- Regras operacionais (retirada, entrega, montagem)

Inputs opcionais:
- Fotos institucionais
- Vídeo institucional

Regras de negócio:
- Perfil incompleto bloqueia recebimento de solicitações:
  - Equipamentos podem ser cadastrados, mas não devem ser publicáveis/visíveis na busca se o perfil estiver INCOMPLETE

Experiência do usuário:
- Indicador de progresso “Perfil X% completo”
- Checklist do que falta para liberar solicitações

### 6.3 Gestão de Equipamentos

#### 6.3.1 Tela: Cadastro de Equipamento
Inputs obrigatórios:
- Nome do equipamento
- Categoria
- Descrição técnica
- Mínimo 3 fotos
- Valor da diária
- Calendário de disponibilidade (ao menos: bloqueios/manutenção)
- Região de uso ou retirada
- Necessita operador? (sim/não)

Inputs opcionais:
- Vídeo
- Valor por período (se suportado: ex.: semanal/mensal; no MVP pode ser “não implementado” caso não haja regra clara)
- Condições especiais

Regras de negócio:
- Equipamento só aparece na busca se:
  - estiver ACTIVE
  - tiver min 3 fotos
  - fornecedor com perfil COMPLETE
  - tiver disponibilidade no período buscado

Experiência do usuário:
- Upload de fotos com ordem e preview
- Aviso claro “faltam X fotos para publicar”
- Calendário visual para bloqueios manuais

#### 6.3.2 Edição e Remoção
Edição:
- Pode editar campos livres (nome, descrição, fotos, preço, regras)
Restrições:
- Não pode remover (deletar) se existir aluguel futuro confirmado para esse equipamento
  - Alternativa MVP: permitir “desativar” (status INACTIVE) para retirar da busca sem apagar histórico

Experiência do usuário:
- Ao tentar remover com aluguel futuro: mostrar mensagem e sugerir desativar

### 6.4 Tela: Solicitações de Aluguel (Fornecedor)
Listagem por solicitação:
- Equipamento
- Datas
- Cliente (exibir nome/razão social de forma limitada; sem contato direto)
- Valor total estimado
- Status atual

Status possíveis (request):
- PENDING
- APPROVED
- REJECTED
- EXPIRED
- CANCELED (se cliente cancelar antes de pagar; ver política)

Ações:
- Aprovar
- Recusar (motivo opcional)

Regras:
- Ao aprovar:
  - criar bloqueio SYSTEM_HOLD
  - iniciar prazo de pagamento (ex.: 24h)
  - status → APPROVED
- Se não pagar até o prazo:
  - status → EXPIRED
  - liberar calendário automaticamente

Experiência do usuário:
- Aprovação com confirmação (modal)
- Recusa com campo “motivo” opcional
- Indicador de tempo restante de pagamento (para requests approved/pending payment)

---

## 7. Área do Cliente (User)

### 7.1 Tela: Home / Explorar
Conteúdo:
- Lista de equipamentos (cards)
- Cada card deve exibir:
  - Foto principal
  - Nome
  - Preço (diária)
  - Indicador de disponibilidade (ex.: “Disponível nas datas selecionadas”)
  - (Opcional) Tag “Com operador” quando aplicável

Regras:
- Sem datas no filtro: pode mostrar equipamentos ACTIVE e perfil COMPLETE, porém disponibilidade “não garantida” até selecionar datas
- Com datas selecionadas: listar apenas os disponíveis no intervalo

### 7.2 Filtros de Busca
Filtros:
- Categoria
- Preço (range)
- Datas (início e fim)
- Região
- Com operador / sem operador

Regra:
- Resultados só exibem equipamentos realmente disponíveis (com datas preenchidas)

Experiência do usuário:
- UI de filtro simples e rápida (aplicar/limpar)
- Caso o usuário selecione datas inválidas (fim antes do início): bloquear e mostrar erro

### 7.3 Tela: Detalhe do Equipamento
Conteúdo:
- Galeria de fotos (e vídeo se houver)
- Descrição completa
- Calendário visual (ocupado / disponível / bloqueado)
- Preço (diária) e cálculo estimado conforme datas
- Regras do fornecedor (retirada/entrega/montagem/condições especiais)
- Botão: “Solicitar aluguel”

Regras:
- Botão “Solicitar aluguel”:
  - Se não logado: redirecionar para login/cadastro e retornar para este contexto
  - Se logado mas não for CLIENT (fornecedor): bloquear no MVP (ou orientar trocar perfil, se multi-perfil futuro)

### 7.4 Tela: Solicitação de Aluguel (Cliente)
Inputs obrigatórios:
- Data inicial
- Data final
Input opcional:
- Observações

Resultado:
- Cria request/rental com status “Aguardando aprovação”
- Tela de confirmação com:
  - resumo do equipamento
  - datas
  - status atual
  - explicação do próximo passo (fornecedor precisa aprovar)

Regras:
- Não permitir datas que intersectem bloqueios existentes
- Se houve corrida (equipamento ficou indisponível entre a visualização e o envio):
  - retornar erro de disponibilidade e sugerir novas datas

---

## 8. Checkout e Pagamento (Escrow)

### 8.1 Tela: Checkout
Acesso:
- Somente após aprovação do fornecedor (request APPROVED / rental PAYMENT_PENDING)

Conteúdo:
- Resumo do aluguel
- Datas
- Valor do equipamento
- Taxa da plataforma
- Valor total
- Forma de pagamento:
  - Cartão
  - Pix

Regras de negócio:
- Pagamento interno (processo dentro do produto)
- Plataforma atua como escrow:
  - pagamento é retido
  - fornecedor só recebe após finalização do aluguel
- Em caso de falha de pagamento:
  - manter status PAYMENT_PENDING até expiração do prazo
- Após pagamento confirmado:
  - payment.status → PAID
  - rental.status → CONFIRMED
  - criar AvailabilityBlock RENT_CONFIRMED
  - remover SYSTEM_HOLD (ou converter para RENT_CONFIRMED)
  - liberar chat

Experiência do usuário:
- Exibir claramente:
  - total
  - taxa da plataforma
  - política de cancelamento (se aplicável no MVP)
- Tela de “pagamento em processamento” (especialmente para Pix)
- Confirmação final com status “Pago — Confirmado”

### 8.2 Estados do Aluguel (Rental Status)
Estados mínimos (conforme PRD):
- Solicitação enviada (AWAITING_APPROVAL)
- Aguardando aprovação (AWAITING_APPROVAL)
- Aprovado – pagamento pendente (PAYMENT_PENDING)
- Pago – confirmado (CONFIRMED)
- Em andamento (IN_PROGRESS)
- Finalizado (FINISHED)
- Cancelado (CANCELED)
- Expirado (EXPIRED)

Regras de transição (MVP):
- AWAITING_APPROVAL → PAYMENT_PENDING: fornecedor aprova
- PAYMENT_PENDING → CONFIRMED: pagamento confirmado
- PAYMENT_PENDING → EXPIRED: prazo expirou sem pagamento
- CONFIRMED → IN_PROGRESS: quando iniciar o período (automático por data/hora) ou ação manual do fornecedor/admin (definir no ARCHITECTURE.md)
- IN_PROGRESS → FINISHED: ação manual (fornecedor confirma finalização) e/ou automático ao passar do endDateTime (definir regra)
- CONFIRMED → CANCELED: cancelamento antes do início (política; ver seção 11)

---

## 9. Chat do Aluguel (Comunicação Contextual)

### 9.1 Tela: Chat Vinculado ao Aluguel
Objetivo:
- Comunicação segura e contextual entre cliente e fornecedor.

Funcionalidades:
- Envio de texto
- Envio de imagens
- Envio de documentos

Regras de negócio:
- Chat só libera após pagamento confirmado (payment PAID)
- Um chat por aluguel (ChatThread 1:1 com Rental)
- Chat arquivado após finalização (status ARCHIVED)
- Bloqueio de compartilhamento de contatos:
  - No MVP, pode ser implementado como moderação simples (regex/heurística) ou como regra pós-MVP; se for MVP, deve haver mensagens de bloqueio claras

Experiência do usuário:
- Cabeçalho do chat exibindo:
  - nome do equipamento
  - datas do aluguel
  - status do aluguel
- Upload com preview e tamanho máximo (limites técnicos no ARCHITECTURE.md)
- Ao finalizar, chat permanece visível como histórico, porém somente leitura

---

## 10. Dashboards Financeiros

### 10.1 Fornecedor (Financeiro)
Conteúdo:
- Ganhos por período (bruto / taxa / líquido)
- Equipamentos mais alugados
- Taxas pagas
- Valores pendentes (pagos em escrow, aguardando finalização)
- Histórico de aluguéis (lista filtrável)

Regras:
- “Pendente” significa:
  - payment PAID e rental não FINISHED
- “Disponível para repasse” significa:
  - rental FINISHED e payout agendado/enviado

### 10.2 Cliente (Financeiro / Histórico)
Conteúdo:
- Histórico de aluguéis
- Status de cada aluguel
- Valores pagos
- Favoritos (se implementado no MVP)

Regras:
- Valores exibidos sempre como total pago
- Para cada aluguel, exibir recibo/identificador da transação (sem expor dados sensíveis de pagamento)

---

## 11. Políticas e Casos Críticos (MVP)

### 11.1 Overbooking
Risco:
- Dois clientes tentando o mesmo período.
Solução MVP:
- Bloqueio provisório (SYSTEM_HOLD) ao aprovar
- Expiração automática libera datas se não houver pagamento

Critério de aceite:
- Não pode existir dois rentals CONFIRMED/IN_PROGRESS/FINISHED para o mesmo equipamento com períodos sobrepostos.

### 11.2 Cancelamento de última hora
PRD sugere:
- Política configurável por equipamento

No MVP, definir claramente uma regra mínima:
- Opção A (MVP simples): cancelamento permitido apenas enquanto PAYMENT_PENDING (antes de pagar). Após pagar, cancelamento vira “pós-MVP” (exige estorno/fluxo de disputa).
- Opção B (MVP intermediário): permitir cancelamento pós-pagamento com uma política fixa (ex.: taxa não reembolsável) — exige fluxo de refund.

Recomendação para evitar ambiguidades no MVP:
- Implementar Opção A no MVP e registrar “pós-MVP” para estorno e disputa.

### 11.3 Comunicação fora da plataforma
Risco:
- Perda de controle e compliance.
Solução:
- Chat interno
- (Opcional MVP) bloqueio/aviso ao detectar telefone/email

### 11.4 Expectativa errada do cliente
Solução MVP:
- Descrição técnica obrigatória
- Mínimo 3 fotos
- Regras do fornecedor visíveis no detalhe

### 11.5 Conflito jurídico / contrato digital
Solução:
- “Contrato digital automático no checkout” explicitamente como futuro.
No MVP:
- Exibir termo simples no checkout (aceite) e registrar consentimento (campo boolean + timestamp).

---

## 12. Telas do MVP (Resumo de UX)

### Público (frontend)
- Login
- Cadastro
- Escolha de perfil
- Home / Explorar
- Busca com filtros
- Detalhe do equipamento
- Solicitação de aluguel
- Status do aluguel (timeline)
- Checkout
- Chat do aluguel
- Perfil do usuário
- Histórico (cliente)

### Fornecedor (frontend / área logada)
- Dashboard fornecedor
- Perfil da empresa (onboarding + edição)
- Lista de equipamentos
- Cadastro/edição de equipamento
- Calendário/bloqueios
- Solicitações (aprovar/recusar)
- Aluguéis (confirmados/em andamento/finalizados)
- Financeiro fornecedor
- Chat

### Admin (admin-frontend) — mínimo operacional
- Listagem de contas (cliente/fornecedor)
- Listagem de equipamentos e status (active/inactive)
- Listagem de requests/rentals + status
- Listagem de pagamentos/payouts
- Gestão de categorias (se aplicável)

---

## 13. Critérios de Aceite (MVP)

### 13.1 Fluxo completo E2E
- Um visitante consegue navegar, filtrar e selecionar equipamento
- Um cliente consegue solicitar aluguel, aguardar aprovação, pagar, conversar e finalizar
- Um fornecedor consegue cadastrar equipamento, aprovar, acompanhar e finalizar

### 13.2 Disponibilidade consistente
- A busca nunca retorna equipamento indisponível para o intervalo selecionado
- Aprovação cria bloqueio provisório e impede overbooking
- Expiração remove bloqueio e libera datas

### 13.3 Segurança do fluxo financeiro
- Checkout só aparece após aprovação
- Chat só aparece após pagamento confirmado
- Pagamento fica retido até finalização do aluguel (regra de negócio)

### 13.4 Estados e histórico
- Mudanças de status são registradas no histórico
- Telas exibem status atual e próximos passos com clareza

---

## 14. Assunções e Pontos em Aberto (para alinhar no ARCHITECTURE.md)
(Estes itens não bloqueiam este documento, mas devem ser fechados antes de implementação.)

1. Definição exata do “prazo de pagamento” (24h no PRD como exemplo)
2. Regra exata para transição CONFIRMED → IN_PROGRESS e IN_PROGRESS → FINISHED (automática por data vs ação manual)
3. Política de cancelamento e necessidade (ou não) de refund no MVP
4. Definição técnica de “região” (cidade/UF, raio, CEP, geolocalização)
5. Se “valor por período” (além da diária) será MVP ou pós-MVP
6. Escopo real do Admin (mínimo operacional vs completo)
7. Regras de moderação/bloqueio de contatos no chat (MVP ou pós-MVP)

---
Fim do documento.
