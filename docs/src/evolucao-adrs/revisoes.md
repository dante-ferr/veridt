# Mapa das revisões das ADRs

Este mapa auxiliar relaciona as novas [ADR-012 a ADR-015](index.md) às ADRs originais, sem modificar arquivos ou status externos. Nem todos os impactos abaixo foram integralmente formalizados nas novas ADRs. A [ADR-016](ADR-016-limitacoes-acompanhamento-formalizacao.md) registra a dificuldade de acompanhamento pela equipe e as formalizações não concluídas; este mapa não as substitui.

## Substituições parciais

| ADR original | Trecho afetado | Revisão necessária | O que preservar |
| :--- | :--- | :--- | :--- |
| [ADR-001 — Segurança](https://github.com/RottyWheels/ESA_Trabalho/blob/main/docs/adr/ADR-001-seguranca.md) | Contexto de acesso exclusivo aos próprios registros e itens 4 e 14 da decisão | Aplicar a [ADR-012](ADR-012-organizacoes-vinculos-autorizacao.md): contexto, vínculo único e papéis admin, funcionário e consultor. Downloads e serviços validam o recurso; conta pessoal continua privada conforme a ADR-013. | Autenticação, validação de tokens nos serviços, proteção de senhas e segredos, isolamento dos workers e links temporários. |
| [ADR-009 — Extensibilidade](https://github.com/RottyWheels/ESA_Trabalho/blob/main/docs/adr/ADR-009-extensibilidade-manutenibilidade.md) | Item 1 e meta que limita inclusão de empresa à Identidade e à interface | Aplicar ADR-012/013: organização não é perfil cadastral. Login normal, aba Organizações e ingresso por convite ao e-mail de conta cadastrada; no máximo uma organização por usuário. Admin organizacional não é administrador global. | Camadas, portas e adaptadores, comunicação por contratos e proibição de acesso ao schema de outro serviço. |

## Complementos e ajustes

| ADR original | Revisão necessária |
| :--- | :--- |
| [ADR-002 — Integridade e auditabilidade](https://github.com/RottyWheels/ESA_Trabalho/blob/main/docs/adr/ADR-002-integridade-auditabilidade-evidencias.md) | Identificar autor e organização titular nos dados pertinentes, com esquema versionado, sem reescrever manifestos antigos. Auditar ações no contexto organizacional. Manter captura no ambiente operado pelo Veridit; não prometer equivalência on-premises. Ver [ADR-013](ADR-013-titularidade-acervo-creditos.md) e [ADR-015](ADR-015-adiamento-on-premises.md). |
| [ADR-003 — Pagamentos e créditos](https://github.com/RottyWheels/ESA_Trabalho/blob/main/docs/adr/ADR-003-confiabilidade-transacional-pagamentos.md) | Aplicar a ADR-013: carteiras separadas, admin e funcionário compram e gravam; consultor apenas consulta no contexto organizacional. Identificar autor e carteira, escopar idempotência e controlar concorrência. Preservar livro-razão, reserva, devolução e outbox no planejamento completo, sem implementar pagamentos nesta revisão. |
| [ADR-004 — Escalabilidade da captura](https://github.com/RottyWheels/ESA_Trabalho/blob/main/docs/adr/ADR-004-escalabilidade-elasticidade-captura.md) | Prever limites por organização e distribuição de capacidade que evite monopolização por um cliente. Medir custo e carga antes de fixar valores. Preservar separação API/workers e escala seletiva; não tornar autoscaling obrigatório. |
| [ADR-005 — Disponibilidade](https://github.com/RottyWheels/ESA_Trabalho/blob/main/docs/adr/ADR-005-disponibilidade-tolerancia-falhas.md) | Incluir falhas de autorização e sobrecarga de um cliente nos cenários de teste. Declarar que infraestrutura compartilhada mantém riscos comuns de indisponibilidade. Não assumir operação ou SLA em instalações próprias. |
| [ADR-006 — Durabilidade](https://github.com/RottyWheels/ESA_Trabalho/blob/main/docs/adr/ADR-006-durabilidade-recuperacao-evidencias.md) | Proteger arquivos e cópias por organização. Planejar recuperação sem sobrescrever ou expor dados de outros clientes e testar o procedimento. Preservar verificação de integridade e metas existentes até revisão baseada em medidas. |
| [ADR-007 — LGPD](https://github.com/RottyWheels/ESA_Trabalho/blob/main/docs/adr/ADR-007-conformidade-lgpd.md) | Separar encerramento pessoal, saída de membro e encerramento organizacional. A saída ou exclusão de um membro não aciona expurgo automático do acervo comum. Retenção, legitimidade do pedido e obrigações de guarda exigem política validada juridicamente. |
| [ADR-008 — Interoperabilidade](https://github.com/RottyWheels/ESA_Trabalho/blob/main/docs/adr/ADR-008-interoperabilidade.md) | Versionar contratos afetados e transportar contexto organizacional em comandos, eventos, auditoria e tarefas pertinentes. Validar esse contexto no consumidor. Não introduzir integrações on-premises nem federação de identidade sem decisão específica. |
| [ADR-010 — Desempenho](https://github.com/RottyWheels/ESA_Trabalho/blob/main/docs/adr/ADR-010-desempenho.md) | Adaptar índices e consultas ao acervo organizacional; separar caches por contexto e testar carga desigual entre organizações. Preservar paginação e processamento assíncrono. Medir antes de alterar metas. |
| [ADR-011 — Service-based](https://github.com/RottyWheels/ESA_Trabalho/blob/main/docs/adr/ADR-011-estilo-arquitetural-service-based.md) | Preservar banco PostgreSQL compartilhado e schema por serviço. Acrescentar isolamento lógico entre organizações, limite de atendimento e responsabilidade de operação do Veridit. Não adotar a topologia híbrida inicialmente sugerida. Execução local com Compose não representa oferta on-premises suportada. |

## Critérios para concluir a revisão formal

- Relacionar cada mudança à nova demanda e à decisão local correspondente.
- Incluir cenários de vínculo único, convites, compra e gravação por papel, e privacidade entre conta pessoal e organização, conforme ADR-012/013.
- Explicitar o não atendimento à exigência de banco exclusivo e o adiamento da demanda 4, sem alterar silenciosamente o enunciado do cliente.
- Atualizar mapa de componentes, diagramas, contratos e cenários de teste junto das ADRs afetadas, quando essa revisão for autorizada na fonte.
- Manter detalhes ainda não decididos como pendências para a implementação correspondente, sem criar novos serviços ou contratos públicos por suposição.
