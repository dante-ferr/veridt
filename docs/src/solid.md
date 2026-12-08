# SOLID

O código deve seguir SOLID. Este capítulo separa sugestão de decisão. Sugestão não autoriza a abstração. Quando a alternativa mudar módulos, portas ou hierarquia, o desenvolvedor escolhe e a escolha entra na seção de decisões.

As decisões abaixo foram tomadas em 2026-11-11, quando o backend foi pedido. Elas seguem a opção mais simples de cada sugestão.

## Sugestões

Registradas em 2026-11-11. São o ponto de partida da conversa, não a estrutura obrigatória além das camadas já exigidas pela arquitetura.

| Princípio | Sugestão | Por que perguntar |
| :--- | :--- | :--- |
| Responsabilidade única | Um caso de uso por tipo: cadastrar, entrar, sair, recuperar senha, comprar créditos. | O limite de cada tipo muda arquivos e testes. |
| Aberto/fechado | Tratar advogado e usuário comum como variação explícita, para a empresa (decisão D1) entrar depois sem reescrever o cadastro. | É uma hierarquia ou uma estratégia. Dá para começar com um campo de perfil e extrair a variação só quando o segundo comportamento divergir. |
| Substituição | Qualquer perfil autenticável entra e sai pelo mesmo contrato de sessão. | Vale a pena só se a variação de perfil existir como tipos separados. |
| Segregação de interface | Portas separadas para conta, sessão e envio de e-mail. | Três portas pequenas versus uma porta de infraestrutura. |
| Inversão de dependência | Domínio sem framework. Prisma, NestJS e o cliente de e-mail ficam na infraestrutura. | A arquitetura de referência já pede isso. A forma da porta (uma ou várias) é a parte a confirmar. |

## O que não vira pergunta

Nome de função, arquivo de teste espelhando um caso de uso já aceito, e a direção das dependências entre as quatro camadas. Essa direção já está decidida pelo plano de arquitetura.

## Decisões

### Backend

| Princípio | Decisão | Onde |
| :--- | :--- | :--- |
| Responsabilidade única | Um caso de uso por ação: cadastrar, confirmar e-mail, entrar, renovar sessão, sair, pedir recuperação, redefinir senha, ler a conta, listar pacotes, gravar pedido, listar pedidos, ler um pedido e ler o saldo. | `services/identity/src/application/use-cases.ts`, `services/payments/src/application/use-cases.ts` |
| Aberto/fechado | Advogado e usuário comum são o campo `profile` (`lawyer` ou `common_user`). Não há hierarquia de tipos. A empresa continua fora. | `services/identity/src/application/identity-store.ts` |
| Substituição | Os dois perfis entram e saem pelo mesmo contrato de sessão. | `POST /v1/sessions` e `POST /v1/sessions/logout` |
| Segregação de interface | Uma porta por serviço: `IdentityStore` e `CreditStore`. Conta, sessão e e-mail não viraram portas separadas. | `services/identity/src/application/identity-store.ts`, `services/payments/src/application/credit-store.ts` |
| Inversão de dependência | O domínio não importa NestJS nem Prisma. Prisma, JWT, Argon2 e SMTP ficam na infraestrutura. | pastas `domain/` e `infrastructure/` de cada serviço |

### Base das frentes

Captura e registros dependem de `MembershipPort`, e captura também de `CreditReservationPort`, para as frentes avançarem com substitutos (inversão de dependência). A porta de persistência fica para quem implementar cada serviço. Em registros ela é uma só, `RecordStore`, como nos demais serviços. A consulta à Identidade fica atrás de `AuthorDirectory` (registros) e `ContactDirectory` (notificação). No worker de vídeo, a sessão depende de `RemoteBrowser` e `AuditPublisher`; ele não usa NestJS. Na captura há um caso de uso por ação, sobre `CaptureStore`, `VideoBrowsers` e `AddressPolicy`.

### Backend da frente C

Decidido em 2026-12-07 pelo desenvolvedor. Vale para o código novo de organizações, convites, livro-razão e reserva. Os casos de uso antigos continuam em `use-cases.ts`; só `RecordCreditOrder` e `GetCreditBalance`, que mudam com o livro-razão, vão para arquivos próprios.

| Princípio | Regra |
| :--- | :--- |
| Responsabilidade única (SRP) | Cada caso de uso novo fica num arquivo, com um único método `execute`. Portas, adaptadores, controllers, consumidores de evento e regras de domínio também têm uma responsabilidade por arquivo. |
| Aberto/fechado (OCP) | Permissões por papel numa tabela de dados no domínio; efeitos dos eventos consumidos num mapa de tratadores. Papel ou evento novo entra como dado ou tratador, sem mudar o fluxo. |
| Substituição (LSP) | Toda implementação de uma porta (Prisma, HTTP com opossum ou fake) honra o mesmo contrato: mesmos tipos e mesmo comportamento em erro, como `null` para quem não é membro. |
| Segregação de interface (ISP) | Uma porta por agregado (`OrganizationRepository`, `MembershipRepository`, `InviteRepository`, `WalletRepository`, `LedgerRepository`, `ReservationRepository`, `MembershipDirectory`, `AccountDirectory`), e cada caso de uso injeta só as que usa. Métodos e `execute` recebem um objeto só com os campos usados, nunca o token inteiro, o request ou a entidade completa, e devolvem tipos próprios. |
| Inversão de dependência (DIP) | Casos de uso dependem só das portas, classes abstratas em `application/`. Prisma, HTTP, RabbitMQ e opossum ficam em `infrastructure/`, ligados no `app.module.ts` pelo container do Nest. |

### Backend e interface da frente A

Decidido em 2026-12-08 pelo desenvolvedor para armazenamento imutável, selagem de evidências, captura de tela, gravação de vídeo e expiração periódica:

| Princípio | Regra aplicada |
| :--- | :--- |
| Responsabilidade única (SRP) | Um caso de uso por operação: `SealEvidence`, `StartScreenshot`, `GetCapture`, `BeginScreenshot`, `CompleteCapture`, `ExpireStaleRecords` (`services/capture`), `ProcessScreenshotJob` (`services/capture-screenshot-worker`) e `FinalizeVideoEvidence` (`services/capture-video-worker`). Na interface, `ScreenshotProgressCard` cuida apenas da exibição e ações do acompanhamento de captura de tela. |
| Aberto/fechado (OCP) | `SealEvidence` e `CompleteCapture` tratam `screenshot` e `navigation_video` pelo mesmo pipeline de conferência de hash, manifesto canônico e assinatura Ed25519, sem bifurcar a selagem por tipo. |
| Substituição (LSP) | Adaptadores reais (`S3EvidenceStorage`, `Ed25519ManifestSigner`, `PrismaEvidenceRepository`, `RabbitScreenshotQueue`, `S3VideoUploader`) e fakes em memória usados nos testes Vitest respeitam exatamente os mesmos contratos e resultados tipados. |
| Segregação de interface (ISP) | Portas pequenas e focadas em `application/`: `EvidenceStorage`, `ManifestSigner`, `EvidenceRepository`, `ScreenshotQueue`, `VideoFileUploader`, `CaptureExecutedPublisher`, `CaptureCoordinator`, `PageCapturer` e `ArtifactUploader`. Na interface, `ScreenshotProgressCard` recebe `Pick<CaptureStatus, ...>` em vez do tipo completo. |
| Inversão de dependência (DIP) | Domínio puro em `evidence-manifest.ts` e `url-policy.ts` sem NestJS, Prisma, Playwright ou SDK S3; todos os adaptadores ficam em `infrastructure/` e são injetados na composição (`app.module.ts` ou `main.ts`). |

### Interface web

Decidido em 2026-11-11 pelo desenvolvedor.

| Princípio | Como se aplica em `web/` |
| :--- | :--- |
| Responsabilidade única (SRP) | Cada componente faz uma coisa: `Field` junta rótulo, campo, dica e erro; `OrderSummary` mostra o resumo do pedido; `SummaryLine` mostra uma linha. A página orquestra dados, formulário e navegação, e os serviços em `services/` falam com a API. |
| Aberto/fechado (OCP) | Componentes por composição, no padrão do shadcn (`Card` com filhos, `asChild` para trocar o elemento, `className` e variantes `cva`). Uma tela nova monta peças existentes sem alterar o componente. |
| Segregação de interface (ISP) | Componentes recebem só os dados que usam, tipados com `Pick<>` do tipo de domínio, em vez do objeto inteiro. Exemplo: `PackageCard` e `OrderSummary` recebem os campos do pacote, não o `CreditPackage`. |
