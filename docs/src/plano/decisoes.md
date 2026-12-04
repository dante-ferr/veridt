# Decisões do plano

Decisões tomadas em 2026-12-04 para as três frentes. Seguem as ADRs; nenhuma delas é desviada. Nada aqui está implementado.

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

## Rotas

O gateway expõe capturas em `/v1/captures` e consultas em `/v1/records`.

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

Um único evento, `CaptureCompleted`, serve para vídeo e tela. O e-mail vai para o autor do registro, também em registro de organização, e leva o hash do manifesto. A frente B implementa o envio.
