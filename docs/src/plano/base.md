# Base para trabalhar em paralelo

O que já existe no repositório e por onde cada frente começa. Dos requisitos novos, a lista e os detalhes de registros (REQ 12 e 13) e o e-mail de conclusão (REQ 10 e 11) funcionam. A captura já inicia, conclui e cancela vídeos, ainda sem gravar arquivo.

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
2. Suba o projeto com `make dev` e abra `http://localhost:5173`.
3. Crie uma conta, confirme pelo Mailpit (`http://localhost:8025`) e entre.
4. O menu mostra **Organizações**. Essa tela ainda é vazia.

Sem funcionalidade nova, o esperado nas rotas é: sem login, 401; `/v1/records` com login, 200; `/v1/records/:id` inexistente, 404; `/v1/captures` com captura de tela, 501; com um `X-Org-Id` que não é o substituto, 403; `/v1/organizations/me`, 404.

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
| Interface | `web/src/pages` | Telas vazias de organizações; `organization-context-store` envia `X-Org-Id` |

As rotas de organizações já passam pelo gateway, mas a Identidade ainda responde 404.

## Substitutos temporários

| Porta | Substituto | Quem faz o real |
| :--- | :--- | :---: |
| `MembershipPort` (captura e registros) | `FakeMembership` | C |
| `CreditReservationPort` (captura) | `FakeCreditReservation`, sempre reserva | C |

Os substitutos servem só para desenvolvimento e não podem ir para a entrega. Para agir como organização, defina um identificador e um papel (`admin`, `employee` ou `consultant`) antes de subir:

```bash
FAKE_ORGANIZATION_ID=demo FAKE_ORGANIZATION_ROLE=employee make up
```

Os serviços conferem o vínculo. A conferência do papel em cada ação ainda precisa ser feita por quem implementar a ação.

## Por onde começar

| Frente | Primeiros passos |
| :---: | :--- |
| A | Casos de uso e repositório em `services/capture`; fila, worker e armazenamento no Compose; tela `new-record-page.tsx` |
| B | Consumir os eventos em `services/records`; telas de lista e detalhes; WebSocket no gateway para o vídeo |
| C | Organizações, convites e consulta do vínculo em `services/identity`; reserva e livro-razão em `services/payments`; `organization-page.tsx` |

Trabalhe em uma branch por entrega pequena. Ao mudar um contrato (evento, rota ou porta), avise as outras frentes e atualize [Decisões do plano](decisoes.md).

## Ainda por combinar, quando chegar a vez

| Ponto | Entre |
| :--- | :---: |
| Caminho da consulta de vínculo na Identidade | C e A, B |
| Caminho HTTP da reserva de créditos | C e A |
