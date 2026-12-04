# Divisão e ordem do trabalho

Esta página mostra quem faz o quê, o que precisa existir antes de as três frentes trabalharem em paralelo e o que a equipe ainda precisa decidir.

## Frentes

Cada frente é um conjunto de tarefas de uma pessoa. Os pesos são uma estimativa de esforço relativo, não horas: uma tarefa de peso 6 deve dar cerca do dobro do trabalho de uma de peso 3. As três frentes somam 14.

| Pessoa | Frente | Total |
| :--- | :--- | :---: |
| A | Início do registro e captura de tela | 14 |
| B | Vídeo e consulta dos registros | 14 |
| C | Organizações | 14 |

Os nomes de A, B e C ainda não foram atribuídos. Cada pessoa entrega o backend, a tela, os testes e a documentação da sua frente.

O peso igual não significa risco igual. A frente C parece a mais arriscada: não foi vista no `veridt-sketch` uma base para organizações, e uma falha de isolamento pode passar despercebida.

### A: início do registro e captura de tela

| Tarefa | O que entregar | Peso |
| :--- | :--- | :---: |
| REQ 08, iniciar registro | O usuário informa o endereço do site e o título e começa a capturar uma tela ou um vídeo de navegação. | 8 |
| REQ 11, concluir captura de tela | A captura da tela termina e o registro fica concluído. | 5 |
| REQ 11, confirmar captura por e-mail | O usuário recebe um e-mail avisando que a captura terminou. | 1 |

O REQ 08 pesa mais porque monta o caminho que as outras tarefas de registro usam. O PDF numera dois requisitos como REQ 11, por isso o número se repete.

### B: vídeo e consulta dos registros

| Tarefa | O que entregar | Peso |
| :--- | :--- | :---: |
| REQ 09, concluir gravação | O usuário encerra a gravação do vídeo de navegação. | 6 |
| REQ 10, confirmar gravação por e-mail | O usuário recebe um e-mail avisando que a gravação terminou. | 2 |
| REQ 12, listar registros | Uma tela com os registros do usuário: título, início, fim, detalhes e status. | 3 |
| REQ 13, ver detalhes | Uma tela com um registro: identificador, título, início, fim, tipos e quantidade de imagens e vídeos e usuário responsável. | 3 |

### C: organizações

| Tarefa | O que entregar | Peso |
| :--- | :--- | :---: |
| Demanda 1, usuários e papéis | Criar organização, convidar uma conta já cadastrada e aplicar os papéis admin, funcionário e consultor. Cada usuário pertence a no máximo uma organização. | 8 |
| Demanda 2, créditos e evidências compartilhados | Carteira de créditos e acervo da organização, separados dos pessoais. Os três papéis consultam o acervo; só admin e funcionário compram créditos e gravam pela organização. | 6 |

As regras completas estão na [ADR-012](../evolucao-adrs/ADR-012-organizacoes-vinculos-autorizacao.md) e na [ADR-013](../evolucao-adrs/ADR-013-titularidade-acervo-creditos.md).

## Etapa 0: base comum

É o que as três frentes compartilham. Fazer isso primeiro, e integrar na `master`, evita que cada pessoa crie a sua versão.

| Item | Situação | O que significa |
| :--- | :--- | :--- |
| Novo escopo no `AGENTS.md` | Feito | O arquivo de plano já permite os REQ 08 a 13 e as demandas 1 e 2. |
| Esqueleto dos serviços | Feito | `services/capture` e `services/records` sobem no Docker Compose e respondem só `GET /v1/health`. Não têm banco, fila nem regra de negócio. |
| Modelo do registro | Pendente de decisão | Os dados que cada registro e cada débito de crédito guardam. |
| Eventos entre serviços | Pendente de decisão | As mensagens em `packages/events`. |
| Rotas no gateway | Pendente de decisão | Sem elas, a interface não alcança os serviços novos. |
| E-mail de conclusão | Pendente de decisão | A base do envio usado pelos REQ 10 e 11. |
| Responsável pelas decisões comuns | Pendente de decisão | Quem decide o que afeta mais de uma frente. |

## Decisões pendentes

Nenhuma está tomada. Feche as quatro primeiras antes de começar o trabalho em paralelo.

### 1. Modelo do registro

**O que é:** a definição dos dados de cada captura ou gravação, como título, endereço do site, datas de início e fim, status, tipo (tela ou vídeo) e titular.

**Por que importa:** as três frentes leem ou gravam esses dados. Mudar o modelo depois exige migrar o banco e ajustar o código de todos.

**A responder:**

- Por quais estados um registro passa, do início até a conclusão ou a falha?
- Como marcar se o registro é pessoal ou da organização, e quem foi o autor?
- Qual serviço é dono de cada dado, entre captura, registros e créditos?

### 2. Rotas no gateway

**O que é:** os endereços HTTP que a interface chama para iniciar, concluir, listar e detalhar registros.

**Por que importa:** são um contrato entre a tela e o serviço. Com ele fechado, uma pessoa faz a tela enquanto outra faz o backend.

**A responder:**

- Quais são os caminhos, os dados de entrada, as respostas e os erros?
- Como a requisição informa se a ação é pessoal ou da organização?
- Como o serviço confirma que o usuário pertence à organização e tem o papel necessário?

### 3. Eventos entre serviços

**O que é:** as mensagens que um serviço publica e outro consome pela fila. Por exemplo, o serviço de captura avisa que terminou, e o de registros atualiza a listagem.

**Por que importa:** nenhum serviço importa o código de outro. Os eventos são a forma de integrar o que acontece depois de uma ação.

**A responder:**

- Quais eventos existem e quais campos cada um leva?
- Quem publica e quem consome cada um?
- Como o evento informa o titular e a organização?

### 4. E-mail de conclusão

**O que é:** o aviso dos REQ 10 e 11, enviado pelo serviço de notificação quando recebe um evento de conclusão.

**Por que importa:** o envio é quase igual para vídeo e tela, mas está nas frentes A e B. Sem combinar, podem surgir duas implementações. Esta decisão depende da decisão sobre eventos.

**A responder:**

- Há um evento para vídeo e tela ou um para cada?
- Em um registro de organização, quem recebe o e-mail?
- Quem implementa a base que as duas frentes usam?

### 5. Responsável pelas decisões comuns

**O que é:** a pessoa que dá a palavra final quando uma escolha afeta mais de uma frente.

**Por que importa:** evita que cada frente siga um caminho diferente ou fique parada esperando consenso.

**A responder:** quem será?

## Dependências

Uma dependência é algo que precisa estar pronto antes de outra tarefa poder ser concluída.

| Quem espera | O que espera | O que dá para fazer enquanto isso |
| :--- | :--- | :--- |
| B, no REQ 09 | O início do registro (REQ 08), de A | Fazer os REQ 12 e 13 com dados de teste. |
| C, no compartilhamento de evidências | Os registros prontos, de A e B | Fazer papéis, convites e carteira da organização, depois da etapa 0. |
| A e B, nos e-mails | A base do e-mail de conclusão | Fazer a captura e a gravação sem o aviso. |
