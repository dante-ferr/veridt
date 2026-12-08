# Decisões registradas

Registro do que a equipe fechou. O texto normativo dos requisitos continua em [veridit-req.pdf](https://github.com/RottyWheels/ESA_Trabalho/blob/main/veridit-req.pdf). Se este capítulo divergir do PDF, vale o PDF para o problema e este capítulo para o recorte de trabalho.

## 1. Implementação pedida

Em 2026-11-11 o desenvolvedor pediu o backend dos REQ 01 a REQ 05 (`feat/back`) e as telas desses requisitos (`feat/front`). As duas branches foram unidas em `merge/front-back`. O código de aplicação existe a partir daí. As sugestões que bloqueavam a primeira linha foram adotadas neste capítulo.

## 2. Escopo REQ 01 a REQ 05

O backend cobre cadastrar usuário, recuperar senha, entrar, sair e comprar créditos até o faturamento. Os requisitos seguintes ficam fora até pedido explícito. Títulos desses requisitos estão no [roteiro](roadmap.md).

## 3. Arquitetura de referência, sem cópia

A arquitetura vigente é a do repositório [ESA_Trabalho](https://github.com/RottyWheels/ESA_Trabalho.git): estilo service-based, mono-repo, um serviço por contexto, camadas de API, aplicação, domínio e infraestrutura. Nenhum arquivo daquele repositório entra neste.

## 4. Sketch como fonte cautelosa

`veridt-sketch` foi a matéria-prima dos fluxos de identidade e do catálogo de créditos. A numeração ADR do sketch não corresponde à numeração REQ do PDF. Captura, worker, registros e evidências não entraram. O mapa está em [Mapa da arquitetura](arquitetura.md).

## 5. Idioma

Código em inglês. Este livro e o `README.md` em português. Rótulos visíveis do produto em português.

## 6. Consulta e SOLID

Decisão importante passa pelo desenvolvedor. Detalhe trivial não vira pergunta. O capítulo [SOLID](solid.md) guarda a estrutura adotada com o pedido de implementação.

## 7. Documentação enxuta

O livro registra método, decisão, mapa e roteiro no momento em que o trabalho muda. A skill usada está em `agents/skills/project-docs-book/`.

## 8. Stack

Fechada em 2026-11-11, com o pedido de implementação e a sugestão já registrada:

| Peça         | Escolha                                    |
| :----------- | :----------------------------------------- |
| Linguagem    | TypeScript                                 |
| Interface    | React com Vite (detalhe no item 12)        |
| Gateway      | Fastify                                    |
| Serviços     | NestJS                                     |
| Persistência | Prisma e PostgreSQL, um schema por serviço |
| Fila         | RabbitMQ, só para o e-mail de identidade   |
| E-mail local | Mailpit                                    |

## 9. Fronteira do REQ 05

A compra grava o pacote escolhido e o faturamento. O estado do pedido fica `billing_recorded` e os créditos do pacote entram no saldo (`balance_cache`). Não há cobrança, provedor, webhook, PIX nem checkout. Esses meios começam no REQ 06, que continua fora do escopo.

Atualizado em 2026-11-16: o saldo passa a ser creditado neste recorte, porque o PDF trata “comprar créditos” no REQ 05 e isola no REQ 06 o meio de pagamento.

## 10. Confirmação de e-mail

O cadastro persiste a conta e publica `EmailConfirmationRequested`. O login responde `email_not_confirmed` até `POST /v1/accounts/confirmation`. O plano de arquitetura já previa esse passo, e o sketch faz o mesmo. A recuperação de senha publica `PasswordResetRequested`.

## 11. Nomes dos eventos

Os eventos deste recorte usam identificadores em inglês:

| Evento                       | Quando                                                      |
| :--------------------------- | :---------------------------------------------------------- |
| `EmailConfirmationRequested` | Depois de um cadastro válido                                |
| `PasswordResetRequested`     | Depois de um pedido de recuperação para uma conta existente |

A exchange é `veridt.events`. O emissor do JWT é `veridt-identity` e a audiência é `veridt`.

## 12. Stack da interface web

Decidido em 2026-11-11. A interface web (C01) fica em `web/`, como workspace npm do mono-repo:

- React com Vite e TypeScript, gerando uma SPA estática.
- Tailwind CSS v4, pelo plugin `@tailwindcss/vite`.
- shadcn/ui sobre Radix (estilo `radix-nova`), com ícones Lucide. Os componentes ficam em `web/src/components/ui/` e o alias `@` aponta para `web/src/`.

O visual segue as telas do Figma do repositório de referência. A paleta e as fontes (IBM Plex Sans e Mono) vêm de `web/src/styles/tokens.css` do sketch e ficam em `web/src/index.css`. As variáveis do shadcn apontam para essa paleta, e as cores da marca também viram utilitários do Tailwind (`bg-seal`, `text-ink-muted`, `border-line` etc.).

## 13. Rotas

Decidido em 2026-11-11. As rotas usam `react-router` e ficam em `web/src/app/router.tsx`: `/` e `/login` levam ao login, `/register` ao cadastro, `/forgot-password` e `/reset-password?token=` cobrem a recuperação de senha, e `/records` é uma tela vazia que serve só de destino depois do login. Listar registros (REQ 12) continua fora do escopo. As telas de login, cadastro e recuperação de senha estão prontas, mas as funções de `web/src/services/auth.ts` ainda são stubs que lançam erro. A ligação com a API de [Fluxos](fluxos.md) é o próximo passo.

## 14. Formulários e estado global

Decidido em 2026-11-11. Formulários usam `react-hook-form` com validação por schema `zod`. Estado global usa `zustand`, adotado só quando alguma tela precisar dele.

## 15. Tela de cadastro

Decidido em 2026-11-11. O formulário pede tipo de conta (advogado ou usuário comum), nome, e-mail, CPF (com dígitos verificadores), OAB no formato `UF 000000` só para advogado, senha com no mínimo 8 caracteres e aceite dos termos.

## 16. Área logada e comprar créditos

Decidido em 2026-11-11. As telas logadas usam `AppLayout` (`web/src/components/layout/`), com o header do sketch: marca, links Registros, Novo registro, Créditos e Minha conta, saldo, nome e Sair. Registros, Novo registro e Minha conta são telas vazias por enquanto e ficam fora do escopo. O header é estático (nome fixo, saldo 0, Sair volta ao login) até a integração com o backend.

A tela `/credits` (REQ 05, passo 1) lista os pacotes de `web/src/services/credits.ts`, fixos no código como no enunciado, e mostra o histórico de compras com pedidos simulados. O pacote escolhido fica numa store `zustand` (`web/src/stores/credit-purchase-store.ts`), persistida no `sessionStorage`, para a tela de faturamento usar.

A tela `/credits/billing` (passo 2) pede comprador e endereço com as mesmas regras do `POST /v1/credit-orders`. Quando o envio dá certo, a seleção é limpa, o saldo do header atualiza e a tela volta para `/credits`. O passo 3, pagamento, aparece nos passos mas é o REQ 06.

## 17. Sessão com refresh token em cookie

Decidido em 2026-11-12. O refresh token sai do corpo das respostas e vai para um cookie `HttpOnly`, fora do alcance de JavaScript. O access token fica em memória na interface, numa store `zustand`. O logout passou a ser rota pública no gateway e revoga a sessão pelo cookie, sem depender do access token. O refresh token não é trocado a cada uso; a rotação fica para depois. Detalhe em [Fluxos](fluxos.md).

## 18. Integração da interface com a API

Decidido em 2026-11-12. A interface chama a API com `axios` (`web/src/lib/http.ts`, base `/v1`) e guarda as respostas com TanStack Query. Cada chamada tem um hook em `web/src/hooks/<domínio>/`: `useGet…` para leitura (`useQuery`) e `use<Ação>` para escrita (`useMutation`), como `useSignIn`, `useRegister` e `useBuyCredits`. As chaves de cache usam `@lukemorales/query-key-factory`: cada domínio declara as suas em `hooks/<domínio>/keys.ts` e `web/src/lib/query-keys.ts` junta tudo em `queryKeys`. Os tipos da API são escritos à mão em `web/src/services/`.

O access token fica na store `zustand` de sessão, só em memória. Um interceptor do axios põe o Bearer e, numa resposta 401, faz um único refresh pelo cookie (compartilhado entre requisições simultâneas) e repete a requisição. Se o refresh falhar, a sessão é limpa.

A guarda de rotas usa o `middleware` do React Router (`web/src/app/middleware/`): `requireSession` nas telas logadas e `redirectIfAuthenticated` em entrar, cadastrar e recuperar senha. Ao abrir o app, o middleware tenta o refresh uma vez para restaurar a sessão. É proteção de experiência; quem protege os dados é o gateway.

Os erros da API são traduzidos pelo código (`web/src/lib/api-error.ts`) e vão para o campo do formulário quando há um campo correspondente. O header lê o saldo em `GET /v1/credits/balance` e invalida o cache depois de uma compra. No histórico de compras, a coluna Forma mostra "—" e o estado `billing_recorded` aparece como "FATURAMENTO · Registrado".

## 19. Ambiente da interface

Decidido em 2026-11-16. A interface lê o ambiente em `web/src/lib/environment.ts`. `make web-dev` (`vite`) é desenvolvimento. O pacote de `vite build` é produção, porque o Vite grava `import.meta.env.PROD` no build. `appEnvironment` vale `"development"` ou `"production"`, e `isDevelopment` é o atalho para o primeiro.

Na tela de faturamento, o botão **Preencher automaticamente** aparece só em desenvolvimento. Ele grava dados de demonstração que passam na validação do pedido. O botão não muda a API.

## 20. Diretrizes para as novas demandas

Registrado em 2026-12-01 para a revisão do planejamento, a partir de [novas demandas](../novas-demandas.txt). Não descreve funcionalidades implementadas nem amplia o escopo REQ 01 a REQ 05.

- **Banco compartilhado:** aprovado entre organizações. Clientes que exijam banco exclusivo ficam fora desta etapa, com a exigência pendente de renegociação. A escolha não satisfaz a cláusula de banco separado da demanda 3 nem representa aceite dessa limitação pelo cliente.
- **Acervo comum da organização:** aprovado para o planejamento. Todos os membros com permissão de consulta poderão consultar e baixar as evidências da organização. Não haverá restrição interna por equipe ou processo nesta etapa. Isso não autoriza acesso entre organizações nem altera as regras de expurgo.
- **Organizações e ingresso:** login normal na plataforma e acesso pela aba Organizações. O usuário pode criar uma organização ou acessar a sua; só pode pertencer a uma por vez. O ingresso de outro membro ocorre por convite ao e-mail de conta já cadastrada. Detalhe na [ADR-012](evolucao-adrs/ADR-012-organizacoes-vinculos-autorizacao.md).
- **Papéis e contextos:** admin, funcionário e consultor consultam o acervo comum; admin e funcionário compram créditos e gravam evidências organizacionais. Evidências pessoais permanecem na conta pessoal, e as organizacionais permanecem na organização. O papel organizacional não restringe as funções pessoais. Detalhe na [ADR-013](evolucao-adrs/ADR-013-titularidade-acervo-creditos.md).

As decisões estão formalizadas nas novas [ADR-012 a ADR-015](evolucao-adrs/index.md), no modelo das ADRs da RottyWheels. Elas preservam o estilo service-based e não autorizam novos serviços ou implementação dos requisitos posteriores.

### Instalação própria: adiada nesta evolução

O desenvolvedor confirmou o adiamento da demanda 4, de execução na infraestrutura da instituição e operação pela TI local. Esta evolução mantém apenas o ambiente operado pelo Veridit, evitando assumir garantias probatórias equivalentes em instalações independentes sem um modelo de confiança validado. Não é exclusão definitiva da possibilidade técnica. A justificativa e as condições de retomada estão na [ADR-015](evolucao-adrs/ADR-015-adiamento-on-premises.md).

O adiamento decorre da complexidade técnica, operacional e de validação jurídica, não de uma alegação de impossibilidade ou de invalidade de toda evidência produzida fora do Veridit. Instituições que exijam operação própria não serão atendidas nesta evolução. A demanda original permanece registrada, e o adiamento precisa ser comunicado e negociado com o cliente.

## 21. Limitações da revisão das ADRs

A equipe relatou falta de tempo e experiência para acompanhar integralmente as mudanças documentais produzidas pelo assistente de IA nas ADRs de evolução. As formalizações complementares sugeridas não foram concluídas. A [ADR-016](evolucao-adrs/ADR-016-limitacoes-acompanhamento-formalizacao.md) registra essa limitação sem revogar as escolhas centrais ou apresentar o planejamento como integralmente revisado. Não houve implementação dessas funcionalidades por esta revisão documental.

## 22. Ampliação do escopo

Decidido em 2026-12-03. Entram no escopo os REQ 08 a 13 (incluindo os dois itens numerados como REQ 11) e as demandas 1 e 2. Substitui o limite dos itens 2 e 20. REQ 06, 07, 14 e 15 e as demandas 3 e 4 continuam fora. A divisão está no [plano](plano/divisao.md).

## 23. Telas de organizações

Decidido em 2026-12-07 e ligado à API em 2026-12-08. As telas da frente C (`/organization`, `/invites/accept` com confirmação por botão, seletor de contexto Pessoal/Organização no header e créditos por contexto) chamam a Identidade e Créditos: `web/src/services/organizations.ts` usa as rotas de [Fluxos](fluxos.md#organizações), sem enviar `X-Org-Id` porque elas valem para a conta; os créditos da organização usam as mesmas funções de `web/src/services/credits.ts`, com o `X-Org-Id` do contexto. Os dados simulados e o cartão de desenvolvimento foram removidos. A saída de um membro aparece na interface na próxima busca dos dados da organização, que ficam em cache por até 30 s.

## 24. Frente C: organizações e créditos

Implementada em 2026-12-07 e 2026-12-08 (demandas 1 e 2 e reserva de créditos). O comportamento está em [Fluxos](fluxos.md) e o mapa em [Mapa da arquitetura](arquitetura.md). Decisões do desenvolvedor, além das já registradas no [plano](plano/decisoes.md):

- **Organização:** só tem nome. Cada conta pertence a no máximo uma.
- **Convite:** o admin escolhe o papel no convite. Convite a e-mail sem conta responde 404 `account_not_found`. O aceite é só pelo link do e-mail, com tela de pré-visualização e botão de confirmar. Reenviar invalida o convite anterior.
- **Contexto:** seletor global Pessoal/Organização no header. A compra para a organização usa o mesmo formulário de faturamento.
- **Carteira da organização:** saldo e histórico só para admin e funcionário. Consultor recebe 403 `forbidden`. O nome do comprador é copiado para o pedido (`buyerName`).
- **Saldos antigos:** sem migração; o banco local foi reiniciado.
- **Consumo e devolução:** só por evento (`CaptureCompleted` consome; `CaptureFailed` e `CaptureCancelled` devolvem uma vez à carteira original). A detecção de reservas presas (expiração) fica com a frente A (ADR-005); créditos não tem job de expiração.
- **Rotas internas:** reserva em `POST /internal/v1/credit-reservations` (idempotente por `recordId`) e consulta de vínculo na Identidade, usada por captura, registros e pagamentos.
- **Disjuntor:** `opossum`, com timeout de 2 s. Não membro recebe 403 `not_member`; Identidade fora do ar, 503 `unavailable`.
- **Retenção:** 5 anos, configurável. É só um valor registrado; nada o aplica (item 25).

## 25. Limitações da frente C

Itens que as ADRs pedem e esta entrega não cumpre. São decisões do desenvolvedor, não esquecimentos.

| Limitação | ADR afetada | Situação |
| :--- | :--- | :--- |
| Cofre de chaves. Uma entrega com OpenBao foi feita e descartada. As credenciais dos serviços ficam em variáveis de ambiente e não há cofre para a chave de assinatura do manifesto. | ADR-001 (item 12), ADR-002 (item 6) | A frente A precisa resolver a assinatura de outra forma ou registrar a limitação. |
| Expurgo controlado e job de retenção. | ADR-007 (itens 5 e 6), ADR-013 | Fora desta entrega. |
| Perfil de administrador da plataforma, que aprovaria expurgos. Não existe. | ADR-009 (área administrativa) | Sem o perfil, o expurgo não tem quem aprove. |
| Testes de integração de isolamento e concorrência, metas de verificação das ADR-012, 013 e 014. Foram verificados à mão no Docker. | ADR-012, ADR-013, ADR-014 | Há testes unitários (`npx vitest run --root <dir>`); falta automatizar a integração. |
| O livro-razão só de inclusão é garantido apenas pelo código, sem gatilho no banco. | ADR-003 | Limitação aceita. |

## 26. Frente A: captura de tela, evidência imutável e vídeo gravado

Implementada em 2026-12-08 (REQ 08 a REQ 11, selagem unificada de evidências e expiração periódica de registros presos). O comportamento está em [Fluxos](fluxos.md#captura-e-evidências) e o mapa em [Mapa da arquitetura](arquitetura.md).

- **Armazenamento imutável (WORM):** MinIO single-node no Compose (`pgsty/minio:RELEASE.2026-08-04T00-00-00Z` + `pgsty/mc:RELEASE.2026-12-07T07-00-00Z`, adotado como espelho comunitário após a remoção das imagens públicas oficiais da MinIO no Docker Hub e a restrição de pulls anônimos no Quay). O serviço `minio-init` cria de forma idempotente o bucket `veridt-evidence` com Object Lock em modo `GOVERNANCE` (retenção padrão configurável de `1825` dias) e duas credenciais de privilégio mínimo: `capture_api` (leitura/escrita sem exclusão nem bypass) e `capture_worker` (somente escrita: `s3:PutObject` e `s3:AbortMultipartUpload`).
- **Assinatura Ed25519 sem cofre externo:** o par de chaves assimétrico Ed25519 do manifesto é gerado e persistido no volume exclusivo `capture-secrets:/var/lib/veridt` (mesmo padrão da Identidade), nunca acessível aos workers nem salvo no banco. A chave pública é exposta em JWKS na rota pública `GET /v1/keys/manifest`.
- **Selagem unificada (`SealEvidence`):** usada tanto pela captura de tela quanto pelo vídeo de navegação ao consumir `CaptureExecuted`. O servidor recalcula o SHA-256 em stream diretamente no MinIO, gera o manifesto JSON canônico (`sorted-keys-json-utf8-v1`) com `authorId`, `organizationId`, timestamps UTC do servidor e metadados técnicos, assina os bytes canônicos com Ed25519, grava `records/<recordId>/manifest.json` no bucket imutável e persiste `EvidenceArtifact` e `EvidenceManifest` no PostgreSQL. O hash provisório de zeros e a flag `CONCLUDE_WITHOUT_EVIDENCE` foram removidos.
- **Isolamento do worker de captura de tela:** `services/capture-screenshot-worker` roda com Playwright em container sem privilégios (`USER pwuser`, `tmpfs: [/tmp]`, `shm_size: 512mb`) na rede Docker dedicada `screenshot`, conectada apenas a `rabbitmq` e `minio`, sem acesso a banco ou demais serviços (ADR-001 item 13). Valida URL inicial, redirecionamentos e IP conectado contra endereços privados/loopback/link-local/metadados/IPv4-mapped IPv6.
- **Gravação de vídeo:** `services/capture-video-worker` grava `.webm` via Playwright em `/tmp`, calcula SHA-256 em stream, envia para `records/<recordId>/video.webm` com `capture_worker` e publica `CaptureExecuted` ao receber conclusão; em cancelamento ou falha, descarta os temporários sem enviar evidência.
- **Expiração periódica (ADR-005):** `ExpireStaleRecords` em `services/capture` detecta registros presos acima dos TTLs configuráveis (`5 min` em `queued`, `10 min` em `screenshot in_progress`, `60 min` em `video in_progress`), marca como `failed` e publica `CaptureFailed` via outbox para que `payments` devolva o crédito reservado.

## 27. Limitações conhecidas da frente A

| Limitação | ADR afetada | Situação |
| :--- | :--- | :--- |
| Chave de assinatura Ed25519 em volume local do serviço `capture`, sem cofre externo (mesma decisão da frente C). | ADR-001 (item 12), ADR-002 (item 6) | Limitação aceita nesta entrega. |
| MinIO single-node (espelho `pgsty/minio`) sem replicação distribuída, cópia externa, backup agendado do banco ou testes automatizados de restauração. | ADR-006 | Fora desta entrega. |
| Relatório em PDF (REQ 14), arquivo ZIP (REQ 15) e links temporários de download do storage. | ADR-001 (item 14), ADR-002 (item 10) | Fora do escopo até REQ 14 e REQ 15. |

## O que ainda está aberto

| Item em aberto                                                                                      | Quando se resolve                        |
| :-------------------------------------------------------------------------------------------------- | :--------------------------------------- |
| Validação jurídica do expurgo na organização. | Antes de atendimento contratual |
| Meio de pagamento (PIX, Mercado Pago, webhook). O saldo já é creditado no faturamento deste recorte. | Quando o REQ 06 entrar no escopo         |
| Cada fatiamento SOLID que mude módulos, portas ou hierarquia além do que está em [SOLID](solid.md). | No momento em que a alternativa aparecer |
| Aceite do cliente para o não atendimento a banco exclusivo e para o adiamento da demanda 4. O recorte já foi aprovado pelo desenvolvedor. | Antes de assumir atendimento contratual às novas demandas |
| Impactos transversais da ADR-016 ficam sem formalização: não haverá nova sessão em sala. | Limitação conhecida |
