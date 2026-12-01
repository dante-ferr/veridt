# ADRs de evolução arquitetural

Esta seção registra novas ADRs para a evolução do planejamento da [RottyWheels](https://github.com/RottyWheels/ESA_Trabalho/tree/main/docs/adr), diante das [novas demandas](../../novas-demandas.txt) e das escolhas confirmadas pelo desenvolvedor em 2026-12-01. Segue o modelo original: contexto, requisitos e restrições, decisão, metas de verificação, alternativas, justificativa, trade-offs e consequências. Não copia nem altera as ADRs externas e não descreve funcionalidades já implementadas.

As decisões locais estão no [item 20 de Decisões registradas](../decisoes.md#20-diretrizes-para-as-novas-demandas). O [mapa da arquitetura](../arquitetura.md) continua descrevendo o sistema existente. A implementação permanece limitada aos REQ 01 a REQ 05 até novo pedido.

## Recorte aprovado

- Manter service-based, as camadas atuais e as fronteiras existentes, sem criar serviços nesta revisão.
- Acrescentar organizações e papéis fixos admin, funcionário e consultor, com no máximo uma organização por usuário. Manter login normal e entrada pela aba Organizações; admissão por convite ao e-mail de conta já cadastrada.
- Prever carteira organizacional e acervo comum: membros com permissão de consulta acessam as evidências da organização, sem subdivisão por equipe ou processo nesta etapa.
- Compartilhar o banco entre organizações, com isolamento lógico. Clientes que exijam banco exclusivo ficam fora desta etapa. O requisito original de exclusividade não foi satisfeito nem removido da demanda.
- Adiar a demanda 4. Esta evolução contempla apenas operação pelo Veridit, sem compromisso de distribuição e suporte on-premises.

## Índice das ADRs

| ADR | Decisão e relacionamento |
| :--- | :--- |
| [ADR-012 — Organizações, vínculo único e autorização](ADR-012-organizacoes-vinculos-autorizacao.md) | Substitui parcialmente autorização por dono e empresa como perfil das ADR-001 e ADR-009 |
| [ADR-013 — Titularidade, acervo e créditos](ADR-013-titularidade-acervo-creditos.md) | Separa conta pessoal e organização; complementa ADR-002/003/009 e substitui parcialmente premissas individuais das ADR-001/007 |
| [ADR-014 — Isolamento em banco compartilhado](ADR-014-isolamento-banco-compartilhado.md) | Complementa ADR-001/009/011 e explicita o limite de atendimento |
| [ADR-015 — Adiamento on-premises](ADR-015-adiamento-on-premises.md) | Complementa ADR-002/008/011; adia a demanda 4 com justificativa e condições de retomada |
| [ADR-016 — Limitações de acompanhamento e formalização](ADR-016-limitacoes-acompanhamento-formalizacao.md) | Registra a dificuldade relatada pela equipe e as formalizações complementares não concluídas |

As escolhas centrais foram aceitas pelo desenvolvedor para o planejamento local, mas isso não representa revisão técnica integral de todo o conteúdo. A [ADR-016](ADR-016-limitacoes-acompanhamento-formalizacao.md) registra as limitações de acompanhamento e as formalizações pendentes. O [mapa de impacto nas ADR-001 a ADR-011](revisoes.md) é auxiliar de rastreabilidade, não uma ADR adicional; parte dos impactos ainda está formalizada apenas parcialmente nas ADRs.

## Tratamento dos registros

A numeração local continua após a ADR-011 da referência, sem reservar números no repositório externo. A ADR-015 registra uma decisão de escopo arquitetural, não uma solução técnica on-premises. As antigas propostas de topologia híbrida e distribuição própria não são adotadas neste recorte.

Preservar o histórico das ADRs aceitas. As novas ADRs identificam os trechos complementados ou substituídos parcialmente, sem declarar uma ADR inteira obsoleta quando suas demais regras continuam válidas. A aprovação local não altera o status dos documentos da RottyWheels nem comprova aceite dessas limitações pelo cliente.
