# Base para trabalhar em paralelo

O que já existe no repositório e por onde cada frente começa. A frente C (organizações e créditos) está pronta; veja os [avisos para as frentes A e B](avisos-frente-c.md). Dos requisitos das frentes A e B, a lista e os detalhes de registros (REQ 12 e 13) e o e-mail de conclusão (REQ 10 e 11) funcionam. A captura já inicia, conclui e cancela vídeos, ainda sem gravar arquivo.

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

O esperado nas rotas: sem login, 401; `/v1/records` com login, 200; `/v1/records/:id` inexistente, 404; `/v1/captures` com captura de tela, 501. `/v1/organizations/me` responde `{ id, name, role }` para membro e 404 `not_member` para quem não tem organização. O `X-Org-Id` é validado de verdade pela Identidade: organização da qual a conta não faz parte, 403 `not_member`; Identidade fora do ar, 503 `unavailable`.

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
| Eventos | `packages/events/src/records.ts` | Esquemas definidos; a captura publica os de vídeo |
| Captura | `services/capture` | Início, conclusão, cancelamento e falha do vídeo; captura de tela responde 501 |
| Registros | `services/records` | Cópia de leitura atualizada por eventos com lista e detalhes (REQ 12 e 13) |
| Gateway | `gateway/src/routes.ts` | Rotas de captura, registros e organizações; repassa `X-Org-Id` |
| Organizações | `services/identity` | Prontas: papéis, convites, vínculo e auditoria ([Fluxos](../fluxos.md#organizações)) |
| Créditos | `services/payments` | Prontos: compra, saldo, reserva, consumo e devolução ([Fluxos](../fluxos.md#créditos)) |
| Interface | `web/src/pages` | Organizações, créditos, lista, detalhes e vídeo ao vivo; `organization-context-store` envia `X-Org-Id` |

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
