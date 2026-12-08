# Roteiro

Trabalho ainda aberto. O comportamento que já vale está em [Fluxos](fluxos.md).

## 1. Telas do escopo

As telas existem em `web/` e estão integradas à API descrita em [Fluxos](fluxos.md):

- REQ 01: cadastrar advogado e usuário comum, com confirmação de e-mail (`/confirm`).
- REQ 02: recuperar senha (pedir link e definir nova senha).
- REQ 03 e REQ 04: entrar e sair, com a sessão restaurada pelo cookie ao recarregar a página.
- REQ 05: comprar créditos (passo 1, pacote) e faturamento (passo 2), com o pedido gravado como `billing_recorded`, saldo creditado e listado no histórico. O meio de pagamento (passo 3) é o REQ 06 e fica fora.

## 2. Frente C: organizações e créditos

As demandas 1 e 2 e a reserva de créditos estão implementadas, com telas na API real (2026-12-08). Falta, e está registrado como limitação em [Decisões](decisoes.md#25-limitações-da-frente-c):

- Testes de integração de isolamento e concorrência.
- Retenção e expurgo controlado, com o perfil de administrador da plataforma.
- Cofre de chaves.
- Gatilho de só inclusão no livro-razão.

## 3. Pendências

- Meio de pagamento (PIX/Mercado Pago) no REQ 06.
- Testes automatizados da interface.

## Fora deste roteiro

A [evolução das ADRs](evolucao-adrs/index.md) registra o planejamento futuro para organizações e os limites de atendimento aprovados. Não acrescenta tarefas de implementação a este recorte.

Estes títulos existem no PDF e não entram no trabalho até pedido explícito: efetuar pagamento de créditos, confirmar pagamento por e-mail, iniciar registro de conteúdo, concluir gravação, confirmar gravação por e-mail, concluir captura de tela, confirmar captura por e-mail, listar registros, ver detalhes, gerar relatório, gerar arquivo zip.
