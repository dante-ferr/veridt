# Mapa da arquitetura

Mapa do que o código obedece. A autoridade do desenho é o repositório [ESA_Trabalho](https://github.com/RottyWheels/ESA_Trabalho.git), em especial a ADR-011, a ADR-009 e `docs/diagramas/pacotes.puml`.

## Estilo

Seis serviços de domínio no plano completo, com gateway, PostgreSQL (schema e usuário por serviço), fila e armazenamento de objetos. Cada serviço se implanta à parte. Nenhum serviço importa o código de outro. Integração por API ou por evento.

Dentro de cada serviço, a dependência aponta para o domínio:

| Pasta neste repositório | Nome no plano de referência | Função |
| :--- | :--- | :--- |
| `api` | `api` | Controladores, validação, contrato HTTP |
| `application` | `aplicacao` | Casos de uso |
| `domain` | `dominio` | Entidades, regras e portas |
| `infrastructure` | `infraestrutura` | Banco, fila e adaptadores |

## Recorte deste projeto

O mono-repo tem só o necessário aos REQ 01 a 05:

| Pasta | Contexto de referência | Requisitos |
| :--- | :--- | :--- |
| `web` | Interface web | Telas do escopo |
| `gateway` | API Gateway | Borda autenticada |
| `services/identity` | Identidade | REQ 01 a REQ 04 |
| `services/notification` | Notificação | E-mail de confirmação de cadastro e de recuperação de senha |
| `services/payments` | Créditos e pagamentos | REQ 05, até a fronteira registrada em [Decisões](decisoes.md) |

Frente C (organizações e créditos), implementada:

| Peça | Onde vive |
| :--- | :--- |
| Organizações, vínculos, papéis e convites | `services/identity` |
| Livro-razão (`ledger_entries`), saldos (`wallet_balances`, por conta ou organização) e reservas | `services/payments` |
| Rota interna de vínculo (Identidade) e de reserva (`POST /internal/v1/credit-reservations`, em pagamentos) | Só entre serviços, fora do gateway |
| Adaptadores de vínculo (`HttpMembership`, `HttpMembershipDirectory`), com timeout e disjuntor | `services/capture`, `services/records` e `services/payments` |

Consumo e devolução de créditos saem dos eventos de captura. Regras em [Decisões](decisoes.md), itens 24 e 25.

`services/records` consome os eventos de registro (fila `records.views`) e responde a lista e os detalhes (REQ 12 e 13) e grava a trilha de auditoria. `services/capture-video-worker` roda o navegador do vídeo ao vivo, sem acesso ao banco. `services/capture` cuida do ciclo do vídeo (iniciar, concluir, cancelar, falhar); a captura de tela responde 501. Veja a [base](plano/base.md). O Prometheus acompanha endereços, filas e erros (veja [Decisões do plano](plano/decisoes.md)). Relatórios (REQ 14 e 15) ficam fora.

## O que dá para executar hoje

1. `make up` sobe Postgres, RabbitMQ, Mailpit, identidade, notificação, créditos, os esqueletos de captura e registros e o gateway em `http://localhost:8080`.
2. `make web-dev` abre o Vite em `http://localhost:5173`. O Vite encaminha `/v1` para o gateway. Esse comando é o ambiente de desenvolvimento da interface. O build estático (`vite build`) é produção. A leitura fica em [Decisões](decisoes.md), item 19.
3. `make test` roda os testes dos pacotes e dos serviços.
4. `make docs-serve` publica este livro em `http://localhost:3000`.

O comportamento HTTP está em [Fluxos](fluxos.md). Mailpit mostra os e-mails em `http://localhost:8025`.

## Uso do veridt-sketch

Checkout conhecido: `/home/dante/Code/projects/veridt-sketch`. Não entre como submódulo nem como cópia de árvore.

| No sketch | Uso aqui |
| :--- | :--- |
| `services/identity` | Base cautelosa dos REQ 01 a 04 |
| `services/notification` | E-mail dos fluxos de identidade |
| `services/payments` | Catálogo, pedido e faturamento, sem avançar o pagamento se a fronteira continuar a sugestão atual |
| `gateway`, `packages/auth`, páginas de conta e créditos em `web` | Borda e interface desses fluxos |
| `services/capture`, `services/capture-worker`, `services/records`, `packages/evidence` | Referência para os REQ 08 a 13; nada foi portado ainda. Relatórios e zips ficam fora. |

O sketch chama de ADR-002 a captura de evidências. No PDF, isso está depois do REQ 05. Trate o sketch como código de referência, não como mapa de requisitos.
