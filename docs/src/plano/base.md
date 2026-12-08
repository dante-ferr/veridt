# Base para trabalhar em paralelo

O que já existe no repositório. As frentes A, B e C estão implementadas no escopo desta entrega (com as limitações registradas em [Decisões](../decisoes.md), itens 25 e 27). Captura de tela (REQ 08 e REQ 11), vídeo de navegação com gravação `.webm` (REQ 08 e REQ 09), selagem de manifesto Ed25519 no MinIO imutável (`SealEvidence`), lista e detalhes (REQ 12 e REQ 13) e e-mails de conclusão (REQ 10 e REQ 11) funcionam ponta a ponta.

## Preparar o ambiente

Os esquemas `capture` e `records` só são criados quando o volume do Postgres é novo. Quem já subiu o projeto antes precisa recriá-lo, o que **apaga os dados locais**:

```bash
docker compose down -v
```

```bash
npm install
```

```bash
make dev
```

## Como testar

1. Rode `make test` para os testes automatizados.
2. Suba o projeto com `make dev` (ou, depois de um `git pull`, `docker compose up -d --build`) e abra `http://localhost:5173`. A migração de créditos trocou `balance_cache`, então os saldos locais foram zerados.
3. Crie uma conta, confirme pelo Mailpit (`http://localhost:8025`) e entre.
4. Abra **Organizações** e crie uma organização.

O esperado nas rotas: sem login, 401; `GET /v1/keys/manifest` sem login, 200 (JWKS Ed25519); `/v1/records` com login, 200; `/v1/records/:id` inexistente, 404; `POST /v1/captures` com captura de tela, 201 (`queued`); `POST /v1/captures` com vídeo, 201 (`in_progress`). `/v1/organizations/me` responde `{ id, name, role }` para membro e 404 `not_member` para quem não tem organização. O `X-Org-Id` é validado de verdade pela Identidade: organização da qual a conta não faz parte, 403 `not_member`; Identidade fora do ar, 503 `unavailable`.

## Testar a lista de registros

Para encher a lista sem capturar: com o projeto no ar e uma conta confirmada, publique cinco registros de teste e abra **Registros**:

```bash
make test-records EMAIL=voce@exemplo.com
```

Cada execução acrescenta outros cinco e envia o e-mail de conclusão de um deles, visível no Mailpit. O script `scripts/publish-test-records.mjs` é só de desenvolvimento.

## Testar a navegação ao vivo

Em **Novo registro**, escolha o vídeo, informe um endereço público e um título. A sessão abre na hora, com **Cancelar** e **Concluir gravação**. São dois navegadores: até duas sessões ao mesmo tempo.

## O que está pronto

| Parte | Onde | Estado |
| :--- | :--- | :--- |
| Eventos | `packages/events/src/records.ts` | Esquemas definidos; captura e workers publicam eventos de tela e vídeo |
| Captura | `services/capture` | Início, acompanhamento, conclusão, cancelamento, falha, selagem Ed25519 (`SealEvidence`), chave pública (`/v1/keys/manifest`) e expiração periódica (`ExpireStaleRecords`) |
| Workers | `services/capture-screenshot-worker` e `services/capture-video-worker` | Captura de tela isolada (rede `screenshot`) e vídeo ao vivo com gravação `.webm`, ambos enviando ao MinIO com credencial write-only `capture_worker` |
| Armazenamento | `infra/minio/init-minio.sh` | MinIO single-node (`pgsty/minio`) com bucket `veridt-evidence` em Object Lock `GOVERNANCE` |
| Registros | `services/records` | Cópia de leitura atualizada por eventos com lista e detalhes (REQ 12 e 13) |
| Gateway | `gateway/src/routes.ts` | Rotas de captura, registros, organizações e `GET /v1/keys/manifest`; repassa `X-Org-Id` |
| Organizações | `services/identity` | Prontas: papéis, convites, vínculo e auditoria ([Fluxos](../fluxos.md#organizações)) |
| Créditos | `services/payments` | Prontos: compra, saldo, reserva, consumo e devolução ([Fluxos](../fluxos.md#créditos)) |
| Interface | `web/src/pages` | Organizações, créditos, novo registro (captura de tela e vídeo), sessão ao vivo com selagem, lista e detalhes |

## Substitutos temporários

Nenhum. `HttpMembership` (captura e registros) e `HttpCreditReservation` (captura) substituíram os fakes em 2026-12-07; as variáveis `FAKE_ORGANIZATION_*` não existem mais. Captura e registros consultam o vínculo na Identidade a cada requisição, e a captura reserva crédito nos Créditos antes de começar.

Os serviços conferem o vínculo, não o papel. A conferência do papel em cada ação é de quem implementar a ação (frentes A e B). O que as duas frentes precisam fazer está em [Avisos da frente C](avisos-frente-c.md).

## Por onde começar

| Frente | Primeiros passos |
| :---: | :--- |
| A | Casos de uso e repositório em `services/capture`; fila, worker e armazenamento no Compose; tela `new-record-page.tsx` |
| B | Consumir os eventos em `services/records`; telas de lista e detalhes; WebSocket no gateway para o vídeo |
| C | Concluída. Veja os [avisos](avisos-frente-c.md) |

Trabalhe em uma branch por entrega pequena. Ao mudar um contrato (evento, rota ou porta), avise as outras frentes e atualize [Decisões do plano](decisoes.md).

## Ainda por combinar, quando chegar a vez

| Ponto | Entre |
| :--- | :---: |
| Nada pendente entre as frentes neste momento | — |
