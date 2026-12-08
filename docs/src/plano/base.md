# Base para trabalhar em paralelo

O que já existe no repositório e por onde cada frente começa. A frente C (organizações e créditos) está pronta; veja os [avisos para as frentes A e B](avisos-frente-c.md).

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
2. Suba o projeto com `make dev` (ou, depois de um `git pull`, `docker compose up -d --build`). A migração de créditos trocou `balance_cache`, então os saldos locais foram zerados.
3. Abra `http://localhost:5173`, crie uma conta, confirme pelo Mailpit (`http://localhost:8025`) e entre.
4. Abra **Organizações** e crie uma organização. **Novo registro** e os detalhes ainda são vazios.

O esperado nas rotas: sem login, 401; `/v1/records` e `/v1/captures` com login, 501. `/v1/organizations/me` responde `{ id, name, role }` para membro e 404 `not_member` para quem não tem organização. O `X-Org-Id` é validado de verdade pela Identidade: organização da qual a conta não faz parte, 403 `not_member`; Identidade fora do ar, 503 `unavailable`.

## O que está pronto

| Parte | Onde | Estado |
| :--- | :--- | :--- |
| Eventos | `packages/events/src/records.ts` | Esquemas definidos; ninguém publica |
| Captura | `services/capture` | Estados do registro, tabela, rotas com autenticação que respondem 501 |
| Registros | `services/records` | Tabela de leitura e rotas com autenticação que respondem 501 |
| Gateway | `gateway/src/routes.ts` | Rotas de captura, registros e organizações; repassa `X-Org-Id` |
| Organizações | `services/identity` | Prontas: papéis, convites, vínculo e auditoria ([Fluxos](../fluxos.md#organizações)) |
| Créditos | `services/payments` | Prontos: compra, saldo, reserva, consumo e devolução ([Fluxos](../fluxos.md#créditos)) |
| Interface | `web/src/pages` | Organizações e créditos prontos; telas de detalhes, vídeo e novo registro vazias; `organization-context-store` envia `X-Org-Id` |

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
| Como a notificação obtém o e-mail do autor, que o evento não leva | B |
