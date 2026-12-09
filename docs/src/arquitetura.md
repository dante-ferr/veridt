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

| Pasta | Contexto de referência | Responsabilidade atual |
| :--- | :--- | :--- |
| `web` | Interface web | Login, cadastro, recuperação de senha, organizações, créditos, novo registro (tela e vídeo), sessão ao vivo, lista e detalhes |
| `gateway` | API Gateway | Borda autenticada, proxy HTTP/WebSocket, repasse de `X-Org-Id` e rotas públicas (`/v1/keys/jwks`, `/v1/keys/manifest`) |
| `services/identity` | Identidade | REQ 01 a REQ 04, organizações, vínculos, papéis e convites |
| `services/notification` | Notificação | E-mails de cadastro, recuperação de senha, convites e conclusão de captura (REQ 10 e REQ 11) |
| `services/payments` | Créditos e pagamentos | REQ 05, carteiras pessoal/organizacional, livro-razão e reserva/consumo/devolução de créditos |
| `services/capture` | Captura | REQ 08, REQ 09 e REQ 11: ciclo de captura de tela e vídeo, reserva de créditos, selagem de manifesto Ed25519 (`SealEvidence`), chave pública (`/v1/keys/manifest`) e expiração periódica (`ExpireStaleRecords`) |
| `services/capture-screenshot-worker` | Worker de captura de tela | Playwright em rede isolada (`screenshot`, acesso só a `rabbitmq` e `minio`), proteção anti-SSRF/redirecionamentos e upload write-only (`capture_worker`) |
| `services/capture-video-worker` | Worker de vídeo | Pool de navegadores limpos de uso único com transmissão WebSocket, gravação `.webm` em `/tmp` e upload write-only (`capture_worker`) |
| `services/records` | Registros e relatórios | REQ 12 e REQ 13: cópia de leitura atualizada por eventos e trilha de auditoria só de inclusão |
| `infra/minio` | Armazenamento imutável | Inicialização idempotente do MinIO single-node (`veridt-evidence` com Object Lock `GOVERNANCE` e usuários de privilégio mínimo) |

Consumo e devolução de créditos saem dos eventos de captura. Regras e limitações em [Decisões](decisoes.md), itens 24 a 27.

O Prometheus acompanha endereços, filas e erros (veja [Decisões do plano](plano/decisoes.md)). Relatórios e ZIP (REQ 14 e 15) ficam fora.

## O que dá para executar hoje

1. `make up` sobe Postgres, RabbitMQ, MinIO (`minio` + `minio-init`), Mailpit, identidade, notificação, créditos, captura, workers de vídeo e captura de tela, registros, monitoramento e o gateway (duas instâncias) e o site, servido pelo nginx em `http://localhost:8080`.
2. `make web-dev` abre o Vite em `http://localhost:5173`. O Vite encaminha `/v1` para o gateway. Esse comando é o ambiente de desenvolvimento da interface. O build estático (`vite build`) é produção. A leitura fica em [Decisões](decisoes.md), item 19.
3. `make test` roda os testes dos pacotes e dos serviços.
4. `make docs-serve` publica este livro em `http://localhost:3000`.

O comportamento HTTP está em [Fluxos](fluxos.md). Mailpit mostra os e-mails em `http://localhost:8025` e o console do MinIO abre em `http://localhost:9001`.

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
