# Decisões do plano

Decisões tomadas em 2026-12-04 para as três frentes. Seguem as ADRs, salvo as limitações da frente C citadas abaixo. A frente C (organizações e créditos) está implementada. Das frentes A e B, estão implementados a lista, os detalhes (`GET /v1/records` e `/v1/records/:id`), o ciclo do vídeo e o e-mail de conclusão.

## ADRs

Nada do que as ADRs definem será mudado nem deixado de fora, exceto as limitações da frente C registradas em [Decisões](../decisoes.md#25-limitações-da-frente-c): cofre de chaves, expurgo e retenção, perfil de administrador da plataforma, testes de integração de isolamento e gatilho de só inclusão no livro-razão. Isso vale para as da RottyWheels, com as substituições já feitas pelas ADRs locais 012 a 016. Partes ligadas a requisitos fora do escopo esperam esses requisitos.

## Modelo do registro

| Campo | Conteúdo |
| :--- | :--- |
| `id` | Identificador gerado pelo sistema |
| `title`, `url` | Título e endereço do site |
| `kind` | `screenshot` ou `navigation_video` |
| `status` | Um dos estados abaixo |
| `startedAt`, `finishedAt` | Datas do servidor, em UTC |
| `authorId` | Conta pessoal que fez o registro |
| `organizationId` | Organização titular; vazio em registro pessoal |

Os estados são os da ADR-002:

| Código | Na tela | Observação |
| :--- | :--- | :--- |
| `queued` | Na fila | Só captura de tela |
| `in_progress` | Em andamento ("Gravando" no vídeo) | O vídeo começa aqui |
| `completed` | Concluído | |
| `failed` | Falhou | |
| `cancelled` | Cancelado | O usuário desistiu |

## Organização

A pessoa mantém uma só conta e um só login. A "subconta" é o vínculo entre essa conta e a organização, com um papel. O ingresso é por convite aceito pelo titular, como define a [ADR-012](../evolucao-adrs/ADR-012-organizacoes-vinculos-autorizacao.md).

## Contexto da requisição

Toda requisição leva o access token do usuário. Para agir pela organização, leva também o cabeçalho `X-Org-Id`. Sem o cabeçalho, a ação é pessoal.

O servidor valida o token, o `X-Org-Id` e se o usuário pertence mesmo àquela organização. Confere também se o papel permite a ação, como define a [ADR-012](../evolucao-adrs/ADR-012-organizacoes-vinculos-autorizacao.md). Se alguma conferência falhar, a requisição é recusada, sem cair no contexto pessoal.

O gateway precisa repassar `X-Org-Id`: hoje `gateway/src/main.ts` só repassa `content-type`, `authorization` e `cookie`.

## Consulta do vínculo

A Identidade é a dona de organizações, vínculos e papéis. Nas requisições com `X-Org-Id`, captura, registros e créditos perguntam a ela, sem guardar cópia e sem levar o vínculo no access token.

A chamada usa credencial do serviço e repassa o token do usuário (ADR-001), com timeout e disjuntor (ADR-005). Sem resposta, a ação pela organização é recusada. Ações pessoais não fazem essa consulta e continuam funcionando.

Assim, a saída de um membro vale na requisição seguinte. O custo é que as ações pela organização dependem da Identidade.

**Limitação:** as ADR-003 e ADR-005 listam as chamadas síncronas e não incluem esta. Não haverá nova sessão em sala para atualizá-las.

## Reserva de créditos

Cada registro custa **1 crédito**, seja captura de tela ou vídeo. O documento de requisitos não define o custo, e a ADR-003 pede que essa regra seja validada com o cliente.

O contrato da chamada síncrona entre captura e créditos:

| Ponto | Regra |
| :--- | :--- |
| Entrada | Identificador do registro e `kind`. O usuário vem do token e a organização, do `X-Org-Id` |
| Resposta | Reserva feita, saldo insuficiente, sem permissão ou serviço indisponível |
| Repetição | O mesmo registro devolve a reserva já existente |
| Quantidade | Calculada por créditos, nunca informada pela captura |

Consumo, devolução, livro-razão e expiração seguem a ADR-003 e a ADR-005. A frente C implementa o serviço; a frente A pode usar uma reserva falsa com o mesmo contrato até ele ficar pronto.

## Rotas

O gateway expõe capturas em `/v1/captures` e consultas em `/v1/records`.

| Rota | O que faz | Frente |
| :--- | :--- | :---: |
| `POST /v1/captures` | Recebe `title`, `url` e `kind`; responde com `id` e `status` sem esperar a captura (REQ 08) | A, B |
| `GET /v1/captures/:id` | Consulta o estado de um registro em andamento | A, B |
| `POST /v1/captures/:id/conclude` | Encerra a gravação de vídeo (REQ 09); a captura de tela termina sozinha | B |
| `POST /v1/captures/:id/cancel` | Cancela e devolve o crédito | A, B |
| `GET /v1/records` | Lista paginada, do mais recente para o mais antigo: título, início, fim, detalhes e estado (REQ 12) | B |
| `GET /v1/records/:id` | Acrescenta identificador, tipos, número de imagens e vídeos e usuário responsável (REQ 13) | B |

A lista aceita `page` (padrão 1) e `pageSize` (padrão 20, máximo 100) e responde `items`, `total`, `page` e `pageSize`. Cada item tem `id`, `title`, `status`, `startedAt` e `finishedAt`.

Os detalhes respondem `id`, `title`, `url`, `kind`, `status`, `startedAt`, `finishedAt`, `authorName` (nulo se a Identidade não responder), `manifestHash` (nulo antes da conclusão), `imageCount` e `videoCount`. Cada registro tem um só tipo: um registro concluído conta um arquivo do seu tipo, e os demais contam zero.

A lista, os detalhes e o e-mail de conclusão seguem os layouts 04, 08 e 15 de [`docs/telas`](https://github.com/RottyWheels/ESA_Trabalho/tree/main/docs/telas). Ficou de fora o que depende de outra frente ou de outro requisito: arquivos capturados, identificador `REG-AAAA-N`, início no e-mail, validade da assinatura, busca, filtro e downloads.

Nenhum evento avisa que uma captura de tela saiu da fila. Na cópia de leitura ela fica `queued` até terminar; é um ponto a combinar com a frente A.

Todas levam o access token e, pela organização, o `X-Org-Id`. Os erros usam o formato atual, `error` e `message`:

| HTTP | Quando |
| :---: | :--- |
| 400 | Dados inválidos ou endereço bloqueado |
| 401 | Sem login válido |
| 403 | Sem vínculo ou sem papel para a ação |
| 404 | Registro inexistente ou de outro titular, para não revelar que existe |
| 409 | Saldo insuficiente ou ação incompatível com o estado |
| 503 | Créditos, Identidade ou navegador de vídeo indisponível |

## Vídeo ao vivo

| Ponto | Regra |
| :--- | :--- |
| Conexão | WebSocket em `/v1/captures/:id/session`, passando pelo gateway |
| Autenticação | O access token vai na primeira mensagem, nunca no endereço. A organização vem do registro, sem `X-Org-Id` |
| Servidor envia | Imagens JPEG da tela e o endereço atual |
| Usuário envia | Clique, tecla, rolagem, navegar, voltar e recarregar |
| Conferência | Token, titular do registro, vínculo e estado `in_progress` |
| Queda da conexão | O registro falha e o crédito volta (ADR-005) |
| Auditoria de teclas | Registra que houve digitação, sem o conteúdo (ADR-007) |

**Interpretação:** registrar que houve digitação, sem o conteúdo, é tratado como cumprimento da auditoria de ações da ADR-002.

### O que já existe do vídeo

`services/capture-video-worker` abre um navegador, transmite a tela (screencast do Chromium) e recebe os comandos. O gateway repassa o WebSocket depois de validar o token, e o worker valida de novo e confere o dono. A tela segue o layout 07.

| Ponto | Como está |
| :--- | :--- |
| Início | A captura pede um navegador ao worker pela fila, reserva o crédito e cria o registro |
| Pool (ADR-004) | Dois workers no Compose (`VIDEO_WORKERS` muda o número), já iniciados. É o limite de sessões simultâneas; sem um livre, o início responde 503 |
| Uso único | Uma sessão por worker; ao terminar, o processo sai e o contêiner reinicia com `/tmp` limpo |
| Sessão no pool | O gateway tenta cada endereço do nome `capture-video-worker`; só o worker que tem o registro aceita a conexão |
| Limite | 15 minutos por sessão |
| Auditoria | `clicked`, `typed`, `scrolled`, `navigated` (sem a consulta do endereço), `went_back` e `reloaded` |
| Ponteiro | Movimento, botão apertado e solto são repassados (hover, cursor, seleção por arrasto, clique duplo). O movimento não entra na auditoria |
| Fim da sessão | O navegador é descartado. Queda, tempo esgotado ou falha do navegador: o worker publica `CaptureErrored` e o registro falha |
| Gravação | Não grava arquivo; depende do gerador de evidência |
| Áudio | Não há: o screencast envia só imagens, e o `recordVideo` do Playwright também não grava som. O PDF e a arquitetura de referência não citam áudio |

**Limitações antes da entrega:** o bloqueio de endereços internos é feito por requisição e não cobre redirecionamentos nem troca de DNS; a rede separada ainda alcança gateway, Identidade e RabbitMQ, com a credencial geral da fila. O isolamento completo da ADR-001 é da frente A. Os workers também alcançam uns aos outros nessa rede.

### Captura e worker

O worker só aceita de fora a transmissão (ADR-001), então a captura fala com ele pelo RabbitMQ. São mensagens internas, fora do catálogo de eventos.

| Mensagem | Caminho | Regra |
| :--- | :--- | :--- |
| Pedido de navegador | Fila `capture.video.allocate`, com resposta direta | Expira em 8 s. O worker responde `accepted` e depois `opened` ou `failed`, com espera de até 30 s |
| Fechamento | Troca `veridt.video`, chave = id do registro | `concluded` ou `cancelled` |
| `CaptureErrored` | Troca de eventos, fila `capture.errored` | `disconnected`, `expired` ou `browser_failed` |

| Situação | Resposta de `POST /v1/captures` |
| :--- | :--- |
| Vídeo iniciado | 201 com `id` e `status` |
| Endereço privado ou inválido | 400 `blocked_address` ou `invalid_request` |
| Consultor da organização | 403 |
| Sem saldo | 409 `insufficient_balance` |
| Sem navegador livre ou reserva fora | 503 |
| Captura de tela | 501 (frente A) |

Concluir e cancelar valem só para o autor, no mesmo contexto: 204, 404 ou 409 `not_in_progress`. Vídeo `in_progress` há mais de 20 minutos é dado como falho (ADR-005). Os eventos saem por outbox.

**Concluir sem evidência:** só com `CONCLUDE_WITHOUT_EVIDENCE=true` (ligado no Compose local, para desenvolvimento). Não há arquivo: o hash do manifesto são 64 zeros, e a cópia de leitura e o e-mail o mostram assim. Isso **não pode ser entregue**; sai quando o gerador de evidência existir.

**Limitações:** a reserva de crédito é a falsa, que não devolve nada; a regra de endereço público está repetida na captura e no worker, porque serviços não se importam.

## Contratos das APIs

OpenAPI escrito à mão ao lado de cada serviço (ADR-008): `services/capture/openapi.yaml` e `services/records/openapi.yaml`. Quem muda uma rota muda o contrato junto. Os demais serviços ainda não têm contrato, e não há teste automático que compare contrato e código.

## Testes de carga

k6 em contêiner, decidido pelo desenvolvedor em 2026-12-05. Com o projeto no ar, `make load-test` cria uma conta descartável com 20 registros e roda os cenários de `tests/load/`.

| Cenário (ADR-010) | p95 em 2026-12-05 | Meta |
| :--- | :--- | :--- |
| Login, 100 usuários | 24 ms | 1 s |
| Listagem, 100 usuários | 4 ms | 1 s |
| Detalhes, 100 usuários | 5 ms | 1 s |
| Início de vídeo, um por vez, 10 vezes | 172 ms | 1 s |

Medido na máquina de desenvolvimento, com uma instância de cada serviço, poucos registros e um site leve. Não vale como medida de produção. Relatório, zip e captura de tela não existem ainda.

**Achados:**

- O worker de vídeo fica pelo menos 11 s no ar antes de sair: o Docker dobra a espera de quem vive menos de 10 s, e sessões curtas atrasavam cada vez mais a volta. Depois de uma sessão curta, o navegador usado demora até cerca de 13 s para voltar.
- O login leva cerca de 20 ms; a ADR-010 pede o hash de senha calibrado para 250 a 500 ms. É da Identidade e não foi alterado.
- O limite de tentativas do gateway usa o `X-Forwarded-For` enviado pelo cliente, então pode ser contornado. O teste de carga se aproveita disso. É da base comum e não foi alterado.

## Monitoramento

Prometheus e Alertmanager, decidido pelo desenvolvedor em 2026-12-05. O Blackbox Exporter, do mesmo projeto, consulta os endereços de saúde.

| Ponto (ADR-005) | Como está |
| :--- | :--- |
| Vida e prontidão | `/v1/health` em todos. `/v1/health/ready` (banco e fila) em captura, registros e notificação; identidade e créditos ainda não têm |
| Reinício | `restart: unless-stopped` em todos os contêineres do Compose |
| Alertas | Endereço fora do ar, métricas ausentes, mais de 5% de erro 5xx, mensagens mortas, fila acima de 50 e nenhum navegador de vídeo |
| Taxa de erro | Contada no gateway, por serviço, na porta 9100, que não é publicada |
| Filas | Métricas do próprio RabbitMQ |
| Onde ver | Prometheus em `http://localhost:9090/alerts` e Alertmanager em `http://localhost:9093`, só na máquina local |

Os arquivos ficam em `infra/monitoring/`. Os limites são iniciais.

**Limitações:** nenhum alerta é enviado a e-mail ou chat; o worker de vídeo não é consultado, para não abrir outra entrada nele (ADR-001), e é acompanhado pelo consumidor da fila; faltam duas instâncias de gateway e identidade, limites de CPU e memória, o atraso da cópia externa e o relógio dos workers.

## Rotas de organizações

Ficam na Identidade. O `me` vale porque cada pessoa tem no máximo uma organização.

| Rota | O que faz | Quem |
| :--- | :--- | :--- |
| `POST /v1/organizations` | Cria a organização | Quem não tem vínculo |
| `GET /v1/organizations/me` | Mostra a organização e o papel | Membro |
| `GET /v1/organizations/me/members` | Lista os membros | Admin |
| `PATCH /v1/organizations/me/members/:id` | Muda o papel | Admin |
| `DELETE /v1/organizations/me/members/:id` | Remove um membro ou sai | Admin ou a própria pessoa |
| `POST /v1/organizations/me/invites` | Convida ou reenvia | Admin |
| `DELETE /v1/organizations/me/invites/:id` | Cancela o convite | Admin |
| `POST /v1/invites/accept` | Aceita o convite | Destinatário logado |

## Ciclo de vida da organização

| Ponto | Regra |
| :--- | :--- |
| Validade do convite | 7 dias |
| Reenvio | O novo convite invalida o anterior e vale mais 7 dias. O admin pode cancelar um convite |
| Convite a quem já tem organização | O aceite é recusado até a pessoa sair da atual |
| Último admin | A organização não fica sem admin: antes de sair ou mudar o próprio papel, ele promove outro membro |
| Troca de organização | Sair da atual e depois aceitar o novo convite. Nada é transferido |
| Registro em andamento de quem saiu | Termina e fica no acervo da organização; a pessoa não o acessa mais |

### Encerramento

O encerramento de organização fica **fora desta entrega**, para simplificar. As novas demandas não o pedem, e a ADR-013 só exige definir as regras antes de o fluxo existir.

O expurgo da ADR-007 continua valendo, inclusive para as evidências de organização ao fim do prazo de retenção.

### Expurgo antecipado

Um **admin** pede, em nome da organização, o expurgo antecipado de uma evidência dela. O pedido não basta: seguem valendo a aprovação de duas pessoas e o registro na auditoria da ADR-007. A regra ainda pede a validação jurídica citada na ADR-013.

**Limitação:** as formalizações que a [ADR-016](../evolucao-adrs/ADR-016-limitacoes-acompanhamento-formalizacao.md) lista como não concluídas continuam assim, porque não haverá nova sessão em sala.

## Eventos

Os nomes ficam em inglês, como os eventos de identidade, e correspondem ao catálogo da ADR-008. O envelope é o já usado em `packages/events`: `type`, `version`, `id`, `occurredAt` e `data`.

| ADR-008 | Código |
| :--- | :--- |
| `RegistroCriado` | `RecordCreated` |
| `CapturaConcluida` | `CaptureCompleted` |
| `CapturaFalhou` | `CaptureFailed` |
| `CapturaCancelada` | `CaptureCancelled` |
| `CapturaExecutada` | `CaptureExecuted` |
| `CapturaComErro` | `CaptureErrored` |
| `EventoAuditoria` | `AuditEventRecorded` |

Os eventos sobre um registro levam `recordId`, `authorId` e `organizationId`.

## E-mail de conclusão

Um único evento, `CaptureCompleted`, serve para vídeo e tela. O e-mail vai para o autor do registro, também em registro de organização, e leva o hash do manifesto. A notificação consome o evento na fila `notification.capture`; falhas são repetidas com espera crescente por cerca de 13 minutos e depois vão para `notification.capture.dlq`.

## Trilha de auditoria

Registros grava em `audit_entries` os eventos `EventoAuditoria` (`AuditEventRecorded`) e uma entrada para cada início (`record_started`), conclusão (`record_completed`), falha (`record_failed`) e cancelamento (`record_cancelled`). Quem publica não precisa repetir esses quatro em um `AuditEventRecorded`. Nos eventos de registro, o rastreio é o identificador do evento.

A tabela recusa `UPDATE`, `DELETE` e `TRUNCATE` por gatilho. **Limitação:** o usuário de banco de registros é dono da tabela e poderia remover o gatilho. O expurgo por prazo da ADR-007 ainda precisa de um caminho controlado para apagar.

## Nome e e-mail do autor

Decidido em 2026-12-05. Os eventos não levam nome nem e-mail, e o access token também não. Quem precisa consulta `GET /v1/internal/accounts/:id/contact` na Identidade, com timeout e disjuntor:

| Serviço | Usa para | Sem resposta |
| :--- | :--- | :--- |
| Registros | Usuário responsável (REQ 13) | Os detalhes mostram "—" |
| Notificação | Endereço do e-mail de conclusão | A mensagem tenta de novo |

Cada chamador tem a própria credencial (`RECORDS_SERVICE_TOKEN`, `NOTIFICATION_SERVICE_TOKEN`), aceita só nessa rota (ADR-001, item 15). `IDENTITY_SERVICE_TOKEN` continua valendo só para os dados de relatório. O nome mostrado é o atual, não o da época do registro.

**Limitação:** a chamada da notificação à Identidade não está entre as que as ADR-001 e ADR-005 listam.
