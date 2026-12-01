# ADR-014: Isolamento lógico em banco compartilhado entre organizações

- **Status:** Aceito para o planejamento local; não implementado
- **Data:** 01/12/2026
- **Decisores:** Desenvolvedor responsável pelo projeto
- **Apoio de IA:** Elaborado com apoio de IA a partir das decisões do desenvolvedor
- **Relacionamento:** Complementa a topologia da ADR-011 e os controles das ADR-001 e ADR-009; preserva o banco compartilhado. Não substitui essas ADRs integralmente.

## Contexto

As organizações exigem isolamento de dados. A nova demanda também pede banco exclusivo para instituições públicas e custo próximo do atual para usuários individuais e pequenos escritórios. O desenvolvedor escolheu manter banco compartilhado e não atender, nesta etapa, clientes que exijam exclusividade de banco.

## Requisitos e restrições relacionados

- [Nova demanda 3](../../novas-demandas.txt): isolamento, exclusividade de banco e baixo custo.
- ADR-011: service-based, PostgreSQL compartilhado e schema por serviço.
- ADR-009: cada serviço acessa somente o próprio schema.
- ADR-001: defesa em profundidade e controle de acesso.
- [ADR-013](ADR-013-titularidade-acervo-creditos.md): contextos pessoal e organizacional separados.

## Decisão

Manter PostgreSQL compartilhado entre organizações, com schema e credenciais por serviço. Acrescentar isolamento lógico dos dados organizacionais. Schema por serviço separa contextos de negócio; não separa, por si só, os clientes daquele serviço.

A demanda 3 exige que instituições públicas não dividam banco com outras organizações. A solução escolhida não satisfaz essa cláusula. O desenvolvedor confirmou que clientes que exijam banco exclusivo ficam fora desta etapa, com a exigência pendente de renegociação. Essa limitação não equivale ao aceite do cliente nem modifica o arquivo de demandas.

Aplicar as seguintes regras de isolamento:

- Consultas e escritas devem limitar o acesso ao contexto pessoal ou organizacional autorizado.
- Referências entre recursos não podem vincular dados de organizações diferentes por engano ou manipulação.
- Chaves de cache, tarefas e mensagens devem carregar ou resolver o contexto pertinente sem confiar apenas em um identificador fornecido pelo usuário.
- Arquivos, relatórios e links de download precisam da mesma fronteira de autorização que os metadados no banco.
- Logs, ferramentas administrativas, backups e recuperação não podem expor dados a outra organização.
- Cada serviço continua acessando apenas seu próprio schema; adicionar organizações não autoriza consultas diretas ao schema de outro serviço.

Não selecionar nesta revisão ORM adicional, esquema de tabelas ou mecanismo específico de proteção, como row-level security. Essas escolhas precisam respeitar os contratos e a estrutura aprovados quando a implementação for solicitada.

## Metas de verificação

| Item | Critério planejado |
| :--- | :--- |
| Troca de identificadores de organização ou recurso | Não permite acesso cruzado |
| Consultas, caches, eventos e downloads | Respeitam o contexto autorizado |
| Recuperação de dados de uma organização | Não sobrescreve nem expõe dados de outra |
| Acesso direto ao schema de outro serviço | Bloqueado pelas permissões de banco |

Definir os testes e medir custo e carga quando a implementação for autorizada. Esses critérios não representam verificações já executadas.

## Alternativas consideradas

| Alternativa | Motivo da rejeição nesta etapa |
| :--- | :--- |
| Banco dedicado para toda organização | Aumenta o custo fixo e a operação por cliente. |
| Topologia híbrida com bancos dedicados para instituições | Não foi a escolha aprovada; exigiria provisionamento, roteamento e migrações por modalidade. |
| Apenas schema por serviço, sem isolamento de clientes | Separa domínios, mas não impede acesso cruzado entre organizações do mesmo serviço. |

## Justificativa

O compartilhamento reaproveita a infraestrutura atual e evita um custo fixo de banco por pequeno cliente. O custo próximo do atual é um objetivo, não um resultado demonstrado: estimar e medir armazenamento, processamento, backup e operação antes de afirmar atendimento econômico.

## Trade-offs

| Ganha-se | Perde-se / custo |
| :--- | :--- |
| Reaproveitamento da infraestrutura atual | Não atende exigência de banco exclusivo. |
| Menor custo fixo por pequeno cliente | Banco e recursos comuns mantêm risco de falha compartilhada. |
| Menos modalidades para administrar | O isolamento depende de controles lógicos consistentes em todos os fluxos. |

## Consequências

**Positivas**
- Preserva service-based e as fronteiras por schema existentes.
- Evita introduzir operação de bancos por organização nesta etapa.

**Negativas / riscos**
- Uma falha de autorização pode afetar vários clientes, e falhas ou sobrecarga no banco podem atingir todos. Planejar testes negativos de isolamento e limites de capacidade por organização. Não prometer isolamento físico nem disponibilidade independente entre clientes.
- A limitação precisa ser comunicada ao cliente antes de assumir atendimento contratual à demanda 3.

Se banco exclusivo voltar ao escopo, uma nova decisão deverá tratar roteamento, provisionamento, migrações, backup e recuperação por modalidade; não basta alterar a conexão manualmente.
