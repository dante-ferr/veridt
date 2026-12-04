# Divisão e ordem do trabalho

Esta página mostra quem faz o quê, o que precisa existir antes de as três frentes trabalharem em paralelo e o que a equipe ainda precisa decidir.

## Frentes

Cada frente é um conjunto de tarefas de uma pessoa. Os pesos são uma estimativa de esforço relativo, não horas: uma tarefa de peso 6 deve dar cerca do dobro do trabalho de uma de peso 3. Eles incluem as obrigações das ADRs, que serão cumpridas como estão definidas. Ficam de fora só as partes ligadas aos requisitos fora do escopo (REQ 06, 07, 14 e 15). A lista não vem de uma auditoria completa: o que faltar entra aqui e os pesos são revistos.

| Pessoa | Frente | Total |
| :--- | :--- | :---: |
| A | Captura de tela e evidência | 28 |
| B | Vídeo e consulta dos registros | 28 |
| C | Organizações e créditos | 30 |

Os nomes de A, B e C ainda não foram atribuídos. Cada pessoa entrega o backend, a tela, os testes e a documentação da sua frente.

### A: captura de tela e evidência

| Tarefa | O que entregar | Peso |
| :--- | :--- | :---: |
| REQ 08, iniciar registro | O usuário informa o endereço do site e o título. O serviço de captura cria o registro, controla os estados, usa a reserva de créditos e enfileira a captura de tela. | 8 |
| Gerador de evidência | Worker de captura de tela, hashes, metadados técnicos, manifesto assinado e armazenamento imutável. O vídeo usa o mesmo gerador. | 8 |
| Isolamento da captura | Navegador novo por captura, em rede que bloqueia endereços internos. | 3 |
| REQ 11, concluir captura de tela | A captura termina, o manifesto é conferido e o registro fica concluído. | 3 |
| Durabilidade, ADR-006 | MinIO distribuído, cópia externa, backup do banco, verificação de integridade e testes de restauração. | 6 |

### B: vídeo e consulta dos registros

| Tarefa | O que entregar | Peso |
| :--- | :--- | :---: |
| Vídeo de navegação, REQ 08 e REQ 09 | Reservar um navegador, transmitir a navegação pelo gateway, gravar e concluir. | 10 |
| REQ 10 e REQ 11, e-mails | Aviso de conclusão de vídeo e de tela, com o hash do manifesto. | 2 |
| REQ 12, listar registros | Tela com título, início, fim, detalhes e status. | 3 |
| REQ 13, ver detalhes | Tela com identificador, título, início, fim, tipos e quantidade de imagens e vídeos e usuário responsável. | 3 |
| Cópia de leitura e auditoria | Serviço de registros atualizado por eventos e trilha de auditoria só de inclusão. | 4 |
| Monitoramento, ADR-005 | Verificações de saúde, reinício automático e alertas. | 3 |
| Testes de carga, ADR-010 | Cenários e metas de desempenho e capacidade. | 3 |

### C: organizações e créditos

| Tarefa | O que entregar | Peso |
| :--- | :--- | :---: |
| Demanda 1, usuários e papéis | Criar organização, convidar uma conta já cadastrada e aplicar os papéis admin, funcionário e consultor. Cada usuário pertence a no máximo uma organização. | 8 |
| Demanda 2, créditos e evidências compartilhados | Carteira e acervo da organização, separados dos pessoais. Os três papéis consultam o acervo; só admin e funcionário compram créditos e gravam pela organização. | 6 |
| Reserva de créditos | Livro-razão, reserva, consumo, devolução e expiração, para a carteira pessoal e a da organização. | 6 |
| Testes de isolamento | Acesso cruzado entre organizações e consumo simultâneo do mesmo saldo. | 3 |
| Retenção e expurgo, ADR-007 | Prazos de guarda e expurgo controlado, respeitando a ADR-013. | 5 |
| Cofre de chaves, ADR-001 e ADR-002 | Segredos e chave de assinatura fora dos workers e do banco. A usa no manifesto. | 2 |

As regras das organizações estão na [ADR-012](../evolucao-adrs/ADR-012-organizacoes-vinculos-autorizacao.md) e na [ADR-013](../evolucao-adrs/ADR-013-titularidade-acervo-creditos.md).

## O que as ADRs já determinam

Valem as ADR-001 a ADR-011 da RottyWheels, com as mudanças das [ADRs locais de evolução](../evolucao-adrs/index.md) (ADR-012 a ADR-016). Não são pontos a decidir de novo.

| Assunto | Regra | Frente | Origem |
| :--- | :--- | :---: | :--- |
| Dono do registro | A captura cria o registro, muda seu estado e guarda o manifesto. Registros mantém uma cópia somente de leitura, atualizada por eventos. | A, B | [ADR-009](https://github.com/RottyWheels/ESA_Trabalho/blob/main/docs/adr/ADR-009-extensibilidade-manutenibilidade.md) |
| Estados | Na fila (só captura de tela), em andamento, concluído, falhou e cancelado. Captura interrompida não é refeita. | A, B | [ADR-002](https://github.com/RottyWheels/ESA_Trabalho/blob/main/docs/adr/ADR-002-integridade-auditabilidade-evidencias.md) |
| Créditos do registro | Reserva síncrona no início; consumo ou devolução por evento, com outbox e sem repetição. Reservas presas expiram. | C, A | [ADR-003](https://github.com/RottyWheels/ESA_Trabalho/blob/main/docs/adr/ADR-003-confiabilidade-transacional-pagamentos.md), [ADR-005](https://github.com/RottyWheels/ESA_Trabalho/blob/main/docs/adr/ADR-005-disponibilidade-tolerancia-falhas.md) |
| Evidência | Captura no servidor, hash SHA-256, manifesto com metadados técnicos, assinatura, hora do servidor em UTC e armazenamento imutável. | A, B | [ADR-002](https://github.com/RottyWheels/ESA_Trabalho/blob/main/docs/adr/ADR-002-integridade-auditabilidade-evidencias.md) |
| Execução | Fila para captura de tela; reserva de um navegador para vídeo, transmitido pelo proxy do gateway. | A, B | [ADR-004](https://github.com/RottyWheels/ESA_Trabalho/blob/main/docs/adr/ADR-004-escalabilidade-elasticidade-captura.md) |
| Isolamento da captura | Navegador novo por captura, em rede que bloqueia endereços internos. | A, B | [ADR-001](https://github.com/RottyWheels/ESA_Trabalho/blob/main/docs/adr/ADR-001-seguranca.md) |
| Autorização | Gateway e serviços validam o token e o acesso ao recurso. Nas organizações, valem vínculo e papel. | Todas | [ADR-001](https://github.com/RottyWheels/ESA_Trabalho/blob/main/docs/adr/ADR-001-seguranca.md), [ADR-012](../evolucao-adrs/ADR-012-organizacoes-vinculos-autorizacao.md) |
| Eventos | Há um catálogo com produtor e consumidores. Cada mensagem leva tipo, versão, identificador e data. Evento novo entra no catálogo antes do uso. | Todas | [ADR-008](https://github.com/RottyWheels/ESA_Trabalho/blob/main/docs/adr/ADR-008-interoperabilidade.md) |
| E-mail de conclusão | Sai do evento de captura concluída, para vídeo e tela, com o hash do manifesto. | B | [ADR-002](https://github.com/RottyWheels/ESA_Trabalho/blob/main/docs/adr/ADR-002-integridade-auditabilidade-evidencias.md), [ADR-008](https://github.com/RottyWheels/ESA_Trabalho/blob/main/docs/adr/ADR-008-interoperabilidade.md) |
| Auditoria | Os serviços publicam eventos de auditoria; Registros grava em tabela só de inclusão. | Todas | [ADR-002](https://github.com/RottyWheels/ESA_Trabalho/blob/main/docs/adr/ADR-002-integridade-auditabilidade-evidencias.md) |
| Contexto organizacional | Carteiras e acervos separados, autor registrado e contexto validado também em eventos e tarefas. Banco compartilhado com isolamento lógico. | C | [ADR-013](../evolucao-adrs/ADR-013-titularidade-acervo-creditos.md), [ADR-014](../evolucao-adrs/ADR-014-isolamento-banco-compartilhado.md) |

## Etapa 0: base comum

É o que as três frentes compartilham. Fazer isso primeiro, e integrar na `master`, evita que cada pessoa crie a sua versão.

| Item | Situação | O que significa |
| :--- | :--- | :--- |
| Novo escopo no `AGENTS.md` | Feito | O arquivo de plano já permite os REQ 08 a 13 e as demandas 1 e 2. |
| Esqueleto dos serviços | Feito | `services/capture` e `services/records` sobem no Docker Compose e respondem só `GET /v1/health`. |
| Modelo do registro | Decidido, a implementar | Campos e estados do registro. |
| Eventos entre serviços | Decidido, a implementar | Nomes e campos comuns em `packages/events`. |
| Rotas no gateway | Decidido, a implementar | Operações de captura e registros. |
| E-mail de conclusão | Decidido, a implementar | Envio usado pelos REQ 10 e 11. |
| Responsável pelas decisões comuns | Pendente | Quem decide o que afeta mais de uma frente. |

## Decisões pendentes

O que já foi decidido está em [Decisões do plano](decisoes.md). As abaixo são da equipe, porque afetam a segurança ou a integração entre as frentes.

| Decisão | O que responder | Quando |
| :--- | :--- | :--- |
| Protocolo do vídeo ao vivo e rotas de organizações | Como o navegador remoto é transmitido, e quais caminhos servem organizações e convites? | Antes dos fluxos afetados |
| Encerramento e expurgo na organização | O que acontece com evidências, saldo e faturamento no encerramento, quem pode pedir expurgo, e as pendências da [ADR-016](../evolucao-adrs/ADR-016-limitacoes-acompanhamento-formalizacao.md) | Antes dos fluxos afetados |
| Responsável pelas decisões comuns | Quem dá a palavra final? | Antes do trabalho em paralelo |

## Dependências

Uma dependência é algo que precisa estar pronto antes de outra tarefa poder ser concluída.

| Quem espera | O que espera | O que dá para fazer enquanto isso |
| :--- | :--- | :--- |
| A, no REQ 08 | A reserva de créditos, de C | Usar uma reserva falsa que siga o contrato combinado. C entrega a reserva pessoal antes das organizações. |
| B, no vídeo | O início do registro e o gerador de evidência, de A | Fazer a transmissão do navegador, os REQ 12 e 13 com dados de teste e a auditoria. |
| B, no e-mail de tela | O evento de captura concluída, de A | Enviar a partir de um evento de teste. |
| C, no acervo compartilhado | Os registros prontos, de A e B | Fazer papéis, convites, carteiras e reserva, depois da etapa 0. |
