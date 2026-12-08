# Roteiro

Trabalho ainda aberto. O comportamento entregue está em [Fluxos](fluxos.md) e as decisões/limitações em [Decisões](decisoes.md).

## 1. Limitações conhecidas das frentes entregues

- **Frente C ([Decisões](decisoes.md#25-limitações-da-frente-c)):** testes de integração de isolamento e concorrência, retenção e expurgo controlado (com perfil de administrador da plataforma), cofre externo de chaves e gatilho de só inclusão no livro-razão.
- **Frente A ([Decisões](decisoes.md#27-limitações-conhecidas-da-frente-a)):** durabilidade completa da ADR-006 (MinIO distribuído, cópia externa, backup agendado do banco e testes de restauração).

## 2. Pendências fora do escopo atual

- Meio de pagamento (PIX/Mercado Pago e webhooks) no REQ 06 e confirmação de pagamento por e-mail no REQ 07.
- Geração de relatório em PDF (REQ 14), pacote ZIP com evidências (REQ 15) e links temporários de download do object storage.
- Testes automatizados da interface (`web/`).

## Fora deste roteiro

A [evolução das ADRs](evolucao-adrs/index.md) registra o planejamento futuro para organizações e os limites de atendimento aprovados. Não acrescenta tarefas de implementação a este recorte.
