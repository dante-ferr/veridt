# Fluxos

Como o backend dos REQ 01 a REQ 05 se comporta agora. O enunciado continua no PDF de referência. A compra para antes do pagamento, como registrado em [Decisões](decisoes.md).

A borda é o gateway em `http://localhost:8080`. O Vite, em `web/vite.config.ts`, encaminha `/v1` para essa porta. Erros de API usam `{ "error": "...", "message": "..." }`. Mensagens de API estão em inglês. O texto do e-mail está em português.

## Identidade

Serviço em `services/identity`. A conta guarda o perfil `lawyer` ou `common_user`. Advogado exige OAB no formato UF e número. CPF e OAB ficam cifrados. O login exige e-mail confirmado.

| Método e caminho                 | Autenticação | Efeito                                                          |
| :------------------------------- | :----------- | :-------------------------------------------------------------- |
| `POST /v1/accounts`              | pública      | Cria a conta e publica `EmailConfirmationRequested`             |
| `POST /v1/accounts/confirmation` | pública      | Confirma o e-mail com o token de uso único                      |
| `POST /v1/sessions`              | pública      | Entra, devolve o access token e grava o refresh token no cookie |
| `POST /v1/sessions/refresh`      | cookie       | Renova o access token                                           |
| `POST /v1/sessions/logout`       | cookie       | Revoga o refresh token e limpa o cookie                         |
| `POST /v1/password-recoveries`   | pública      | Publica `PasswordResetRequested` se a conta existir             |
| `POST /v1/password-resets`       | pública      | Troca a senha e revoga as sessões                               |
| `GET /v1/me`                     | Bearer       | Devolve id, nome, e-mail e perfil                               |
| `GET /v1/keys/jwks`              | pública      | Chave pública do access token                                   |

O access token dura 15 minutos e vai no corpo da resposta, como `{ accessToken, expiresAt }`. O refresh token dura 7 dias e só existe no cookie `veridt_refresh` (`HttpOnly`, `SameSite=Strict`, `Path=/v1/sessions`, `Secure` salvo com `COOKIE_SECURE=false`). Sem cookie válido, o refresh responde 401 e limpa o cookie. O logout não exige Bearer, para funcionar com o access token já vencido. O gateway repassa `Cookie` e `Set-Cookie`. Cinco senhas erradas bloqueiam a conta por 15 minutos. O token de confirmação dura 24 horas. O token de redefinição dura 30 minutos.

A notificação em `services/notification` consome a exchange `veridt.events` e envia o e-mail. Os links apontam para `PUBLIC_WEB_ORIGIN` (`http://localhost:5173` na composição local), nos caminhos `/confirm` e `/reset-password`. A interface tem as duas rotas.

### Organizações

Também na Identidade. Cada conta pertence a no máximo uma organização (`memberships.account_id` único), com o papel `admin`, `employee` ou `consultant` (ADR-012). Todas as rotas exigem Bearer.

| Método e caminho | Quem | Efeito |
| :--- | :--- | :--- |
| `POST /v1/organizations` | Quem não tem organização | Cria e torna o criador admin |
| `GET /v1/organizations/me` | Membro | `{ id, name, role }`; 404 `not_member` sem organização |
| `GET /v1/organizations/me/members` | Admin | Membros com nome, e-mail, papel e data |
| `PATCH /v1/organizations/me/members/:accountId` | Admin | Muda o papel |
| `DELETE /v1/organizations/me/members/:accountId` | Admin, ou a própria pessoa para sair | Remove o vínculo |
| `GET /v1/organizations/me/invites` | Admin | Convites pendentes |
| `POST /v1/organizations/me/invites` | Admin | Convida `{ email, role }`; e-mail sem conta → 404 `account_not_found` |
| `POST /v1/organizations/me/invites/:id/resend` | Admin | Novo token e mais 7 dias; o link anterior para de funcionar |
| `DELETE /v1/organizations/me/invites/:id` | Admin | Cancela |
| `GET /v1/invites/preview?token=` | Conta convidada | Organização, papel e validade, sem aceitar |
| `POST /v1/invites/accept` | Conta convidada | Cria o vínculo com o papel do convite |

A organização nunca fica sem admin: mudar papel ou remover trava a linha da organização e responde 409 `last_admin` quando sobraria zero admin. Convite inválido, expirado, cancelado ou usado responde 404 `invite_expired`; convite de outra conta, 403 `invite_wrong_account`; aceitar tendo organização, 409 `already_in_organization`.

O convite publica `OrganizationInviteRequested` pela outbox, e a notificação envia o e-mail com o link `/invites/accept?token=…`. As ações de organização, convite e membro publicam `AuditEventRecorded` sem dados pessoais.

Rota interna, fora do gateway: `GET /internal/v1/organizations/:organizationId/members/:accountId`, com `x-service-token` e o Bearer do usuário, responde `{ role }` ou 404 `not_member`. Captura e registros a chamam pelo `HttpMembership` (timeout de 2 s e disjuntor opossum).

## Créditos

Serviço em `services/payments`. O pedido não abre cobrança. Ao gravar o faturamento, o serviço lança `+N` no livro-razão (`ledger_entries`, só de inclusão) e soma o mesmo valor em `wallet_balances`, na mesma transação. Carteiras são identificadas por titular (`owner_type` `account` ou `organization`, e `owner_id`).

Com o cabeçalho `X-Org-Id`, compra, saldo e pedidos usam a carteira da organização. O serviço consulta o papel na Identidade (rota interna de vínculo, timeout de 2 s e disjuntor): só admin e funcionário usam essa carteira (tabela em `domain/wallet-access.ts`). Consultor recebe 403 `forbidden`, quem não é membro 403 `not_member`, e Identidade fora do ar 503 `unavailable`. Sem o cabeçalho, nada é consultado na Identidade. A compra pela organização copia o nome do comprador para o pedido (`buyerName`, buscado na Identidade antes da transação); a compra pessoal guarda `buyerName` nulo. Pedido de outro titular responde 404.

| Método e caminho            | Autenticação | Efeito                                                                         |
| :-------------------------- | :----------- | :----------------------------------------------------------------------------- |
| `GET /v1/credit-packages`   | Bearer       | Lista os pacotes ativos                                                        |
| `GET /v1/credits/balance`   | Bearer       | Devolve `{ available }` da carteira do titular (conta ou organização)          |
| `POST /v1/credit-orders`    | Bearer       | Grava pacote e faturamento (`billing_recorded`) e credita o saldo              |
| `GET /v1/credit-orders`     | Bearer       | Lista os pedidos da conta                                                      |
| `GET /v1/credit-orders/:id` | Bearer       | Lê um pedido da conta                                                          |

O corpo de `POST /v1/credit-orders` leva `packageId` e `billing` (`fullName`, `email`, `phone`, `cpf`, `postalCode`, `street`, `number`, `complement`, `district`, `city`, `state`). Não há campo de meio de pagamento.

Pacotes iniciais, gravados na subida do serviço:

| Código     | Nome    | Créditos | Centavos por crédito | Total em centavos |
| :--------- | :------ | :------- | :------------------- | :---------------- |
| `basic`    | Básico  | 10       | 500                  | 5000              |
| `standard` | Médio   | 30       | 400                  | 12000             |
| `premium`  | Premium | 100      | 300                  | 30000             |

### Reserva de créditos

Rota interna, fora do gateway, chamada pela captura (`kind` é `screenshot` ou `navigation_video`):

| Método e caminho | Autenticação | Efeito |
| :--- | :--- | :--- |
| `POST /internal/v1/credit-reservations` | `x-service-token` e Bearer do usuário | Reserva 1 crédito para `{ recordId, kind }` |

Respostas: 201 `{ recordId, status: "reserved" }` na reserva nova; 200 com o estado atual quando a reserva do mesmo `recordId` já existe; 409 `insufficient_balance`; com `X-Org-Id`, a reserva usa a carteira da organização para admin e funcionário, 403 `forbidden` para consultor, 403 `not_member` para quem não é membro e 503 se a Identidade não responder; 401 sem credencial de serviço ou sem token válido. A baixa no saldo é um `UPDATE` condicionado a `available >= 1`, então reservas simultâneas nunca deixam o saldo negativo, e o mesmo `recordId` reserva uma vez só.

Consumo e devolução vêm dos eventos da captura, na fila `payments.capture-events` (com `payments.capture-events.dlq`): `CaptureCompleted` consome a reserva; `CaptureFailed` e `CaptureCancelled` devolvem o crédito para a carteira original e publicam `CreditReturned` pela outbox. Só reservas em `reserved` mudam de estado, então eventos repetidos ou atrasados não têm efeito. Detectar reserva presa é da captura (ADR-005); o serviço de créditos não tem tarefa de expiração.

A captura chama essa rota pelo `HttpCreditReservation` (`services/capture/src/infrastructure`), com timeout de 2 s e disjuntor (opossum). Falha, disjuntor aberto ou reserva já encerrada viram `unavailable`.

## Captura e evidências

Serviços em `services/capture`, `services/capture-screenshot-worker`, `services/capture-video-worker` e `services/records`. O contrato completo está em `services/capture/openapi.yaml` e `services/records/openapi.yaml`.

| Método e caminho | Autenticação | Efeito |
| :--- | :--- | :--- |
| `POST /v1/captures` | Bearer (+ `X-Org-Id` opcional) | Inicia `screenshot` (`queued`) ou `navigation_video` (`in_progress`) após validar URL/DNS e reservar 1 crédito |
| `GET /v1/captures/:id` | Bearer (+ `X-Org-Id` opcional) | Consulta o estado atual de uma captura (`queued`, `in_progress`, `completed`, `failed`, `cancelled`) |
| `POST /v1/captures/:id/conclude` | Bearer (+ `X-Org-Id` opcional) | Encerra a gravação de vídeo e dispara finalização do `.webm`, upload e selagem assíncrona do manifesto (`204`) |
| `POST /v1/captures/:id/cancel` | Bearer (+ `X-Org-Id` opcional) | Cancela captura em `queued` ou `in_progress` e publica `CaptureCancelled` para devolver o crédito (`204`) |
| `GET /v1/keys/manifest` | pública | Chave pública Ed25519 (JWKS) para verificação externa dos manifestos assinados |
| `GET /v1/records` | Bearer (+ `X-Org-Id` opcional) | Lista paginada dos registros do contexto atual (REQ 12) |
| `GET /v1/records/:id` | Bearer (+ `X-Org-Id` opcional) | Detalhes do registro com `manifestHash`, `imageCount`, `videoCount` e `authorName` (REQ 13) |

No contexto organizacional (`X-Org-Id`), `admin` e `employee` podem iniciar, concluir e cancelar capturas; `consultant` pode apenas consultar (`GET /v1/captures/:id`, `GET /v1/records`, `GET /v1/records/:id`) e recebe `403 forbidden` em ações de escrita.

Ao concluir uma captura (tela ou vídeo), o worker envia o artefato ao bucket imutável `veridt-evidence` (`records/<id>/screenshot.png` ou `records/<id>/video.webm`) usando a credencial write-only `capture_worker` e publica `CaptureExecuted`. O `services/capture` recalcula o SHA-256 em stream no MinIO, gera o manifesto JSON canônico com metadados técnicos e hora UTC do servidor, assina com Ed25519, grava `records/<id>/manifest.json` no bucket e publica `CaptureCompleted` via outbox (consumindo o crédito em `payments`, atualizando `records` e enviando o e-mail de conclusão em `notification`). Registros presos além do TTL são encerrados por `ExpireStaleRecords` com `CaptureFailed`, devolvendo o crédito.

## O que este recorte não faz

Não há webhook, PIX nem checkout (REQ 06 e REQ 07): o gateway responde 404 para esses caminhos, e o pedido para em `billing_recorded`. Também ficam fora relatório PDF (REQ 14), arquivo ZIP (REQ 15), links temporários de download do storage e as limitações registradas em [Decisões](decisoes.md), itens 25 e 27.
