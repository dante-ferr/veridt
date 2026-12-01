# ADR-016: Registro das limitações de acompanhamento e formalização da evolução arquitetural

- **Status:** Aceito como registro das limitações da revisão; formalizações pendentes
- **Data:** 01/12/2026
- **Decisores:** Desenvolvedor responsável pelo projeto
- **Apoio de IA:** Elaborado com apoio de IA a pedido do desenvolvedor, a partir do relato da equipe
- **Relacionamento:** Complementa as ADR-012 a ADR-015 e o mapa de impacto nas ADR-001 a ADR-011. Não substitui as decisões de produto aprovadas nem atesta revisão técnica integral.

## Contexto

As ADR-012 a ADR-015 foram elaboradas e modificadas com apoio do assistente de IA para registrar a evolução do planejamento da RottyWheels. A equipe relatou dificuldade para acompanhar e compreender integralmente todas as mudanças documentais produzidas pelo assistente, devido ao tempo disponível e à experiência ainda limitada com os temas arquiteturais envolvidos.

As escolhas centrais foram discutidas e aprovadas pelo desenvolvedor, mas isso não significa que a equipe tenha conseguido revisar em profundidade todos os impactos, justificativas e consequências registrados. A apresentação inicial do assistente também não deixou suficientemente clara a diferença entre documentar essas escolhas e concluir a formalização de todos os impactos arquiteturais.

Na conferência posterior, identificou-se que parte dos impactos transversais permanecia descrita apenas no [mapa de revisões](revisoes.md), ou distribuída de forma parcial entre as novas ADRs. A equipe não conseguiu realizar as formalizações complementares sugeridas. Este registro se refere à elaboração do planejamento, não à implementação de organizações, créditos compartilhados ou evidências no código.

## Requisitos e restrições relacionados

- Preservar o histórico das decisões e a transparência sobre o uso de IA.
- Diferenciar aprovação das escolhas centrais, revisão técnica integral e implementação.
- Não apresentar recomendações ou formalizações pendentes como trabalho concluído.
- Manter o modelo de ADR utilizado na referência da RottyWheels.
- Preservar o escopo de implementação vigente, limitado aos REQ 01 a REQ 05.

## Decisão

1. Registrar expressamente a dificuldade de acompanhamento relatada pela equipe e o caráter incompleto da revisão e formalização dos impactos arquiteturais.
2. Preservar as ADR-012 a ADR-015 e as escolhas aprovadas, sem tratar sua existência ou seu status local como evidência de compreensão e validação integral de todo o conteúdo pela equipe.
3. Reconhecer como pendentes as formalizações complementares apontadas abaixo. Esta ADR não as executa, não aprova novos mecanismos técnicos e não declara que as lacunas foram resolvidas.
4. Manter o mapa de revisões como instrumento de rastreabilidade, sem tratá-lo como substituto de decisões formalizadas nas ADRs.
5. Antes da implementação dos fluxos afetados, retomar os pontos aplicáveis com a equipe e separar o que está decidido, o que é recomendação e o que depende de nova decisão. Este registro não autoriza ampliar o escopo nem implementar automaticamente o texto produzido por IA.

### Formalizações que não foram concluídas

| Tema | Limitação registrada |
| :--- | :--- |
| Capacidade, disponibilidade e desempenho | Não foi concluída a formalização da distribuição de capacidade entre organizações, prevenção de monopolização e critérios de teste de carga desigual, relacionados às ADR-004, ADR-005 e ADR-010. |
| Contratos e processamento assíncrono | Há regras distribuídas sobre contexto organizacional e versionamento, mas falta consolidar a obrigação de validação nos consumidores de eventos e tarefas, relacionada à ADR-008. |
| Backup e recuperação | O isolamento foi registrado, mas falta explicitar a validação operacional do procedimento de restauração e sua relação com as garantias da ADR-006. |
| Retenção e ciclo de vida organizacional | Foi decidido não apagar o acervo ao remover um membro. Legitimidade de pedidos de exclusão, encerramento organizacional e demais regras de guarda não foram completamente definidos ou formalizados, em relação à ADR-007. |

Não se trata de ausência de todas as decisões: vínculo único, convites, papéis, separação de contextos, banco compartilhado e adiamento on-premises já estão registrados. A limitação está na profundidade da revisão e na cobertura dos impactos transversais.

## Metas de verificação

| Item | Critério documental |
| :--- | :--- |
| Índice das ADRs e decisões registradas | Referenciam esta limitação, sem anunciar planejamento integralmente revisado |
| Pendências de formalização | Permanecem identificadas até revisão e registro explícitos |
| Apoio de IA | Não é apresentado como substituto de revisão e decisão humanas |
| Implementação | Não é declarada concluída por causa da existência das ADRs |

Estes critérios não constituem auditoria do código nem testes das funcionalidades planejadas.

## Alternativas consideradas

| Alternativa | Motivo da rejeição |
| :--- | :--- |
| Apresentar o conjunto atual como planejamento totalmente revisado e formalizado | Não corresponde à dificuldade relatada nem às lacunas identificadas. |
| Preencher automaticamente as lacunas com novas decisões do assistente | Aumentaria o volume a acompanhar e poderia introduzir escolhas não compreendidas ou aprovadas pela equipe. |
| Apagar as ADRs produzidas com apoio de IA | Perderia o histórico e as decisões centrais efetivamente discutidas. |
| Registrar a limitação apenas na conversa | Não deixaria o contexto acessível aos próximos leitores e desenvolvedores. |

## Justificativa

O registro torna explícitos os limites do trabalho realizado sem atribuir ao conjunto documental uma maturidade que ele ainda não tem. A falta de tempo e a experiência limitada explicam a dificuldade de revisão relatada; não comprovam que todas as decisões estejam incorretas, mas impedem presumir validação integral apenas pela aprovação geral do planejamento.

Documentar a participação do assistente e as formalizações não realizadas permite que a evolução seja retomada com rastreabilidade, sem ocultar incertezas nem converter texto gerado em autorização automática de implementação.

## Trade-offs

| Ganha-se | Perde-se / custo |
| :--- | :--- |
| Transparência sobre acompanhamento e uso de IA | O conjunto precisa ser apresentado com ressalvas de cobertura e revisão. |
| Preservação do histórico e das escolhas centrais | Será necessário retomar a revisão dos pontos afetados. |
| Menor risco de implementar suposições como decisões | Alguns fluxos não podem ser considerados prontos para implementação apenas com os registros atuais. |

## Consequências

**Positivas**
- Leitores conseguem distinguir o que foi escolhido do que não foi integralmente revisado ou formalizado.
- A equipe mantém um registro explícito das limitações relatadas e da participação da IA.
- As pendências ficam disponíveis no repositório, sem depender da memória da conversa.

**Negativas / riscos**
- Os impactos transversais continuam parcialmente formalizados; esta ADR reconhece a limitação, mas não a corrige.
- Usar as ADRs anteriores sem considerar esta ressalva pode levar a decisões implícitas ou implementação de pressupostos não validados.
- A revisão futura demandará tempo e participação da equipe; não há prazo ou estimativa de esforço definido neste registro.
