# Divisão e ordem do trabalho

## Frentes

Os pesos são estimativa de esforço relativo, não horas.

| Pessoa | Frente | Tarefas (peso) | Total |
| :--- | :--- | :--- | :---: |
| A | Início do registro e captura de tela | REQ 08 iniciar registro (8); REQ 11 concluir captura de tela (5); REQ 11 confirmar captura por e-mail (1) | 14 |
| B | Vídeo e consulta dos registros | REQ 09 concluir gravação (6); REQ 10 confirmar gravação por e-mail (2); REQ 12 listar (3); REQ 13 ver detalhes (3) | 14 |
| C | Organizações | Demanda 1, usuários e papéis (8); demanda 2, créditos e evidências compartilhados (6) | 14 |

Os nomes de A, B e C ainda não foram atribuídos. Cada pessoa entrega backend, tela, testes e documentação da sua frente.

## Etapa 0: base comum

Integre na `master` antes de paralelizar:

- [x] Novo escopo no `AGENTS.md`.
- [ ] Modelo do registro, com contexto pessoal ou organizacional em cada registro e débito de crédito.
- [ ] Eventos entre serviços em `packages/events`.
- [x] Esqueleto dos serviços de captura e registros no Docker Compose.
- [ ] Rotas de captura e registros no gateway (depende do contrato HTTP).
- [ ] Base do e-mail de conclusão, usada pelos REQ 10 e 11.
- [ ] Responsável pelas decisões que afetam mais de uma frente.

## Decisões pendentes da etapa 0

Nenhuma está tomada. A equipe precisa fechar as quatro primeiras antes de paralelizar.

| Decisão | O que é | Por que importa | Pontos a responder |
| :--- | :--- | :--- | :--- |
| Modelo do registro | Os dados guardados de cada captura ou gravação: título, endereço, datas, status, tipo e titular. | Define a persistência usada por A, B e C. Mudar depois exige migração e retrabalho. | Quais estados existem? Como marcar o contexto pessoal ou organizacional e o autor? Qual serviço é dono de cada dado? |
| Rotas no gateway | Os endereços HTTP que a interface usa para iniciar, concluir, listar e detalhar. | São contrato público: tela e serviço dependem deles. | Quais caminhos, entradas, respostas e erros? Como a requisição informa o contexto, e como o serviço confere o vínculo? |
| Eventos entre serviços | As mensagens em `packages/events` que um serviço publica e outro consome, como a conclusão de uma captura. | Permitem integrar sem um serviço importar outro. | Quais eventos, com quais campos? Quem publica e quem consome? Como carregar o contexto? |
| E-mail de conclusão | O aviso dos REQ 10 e 11, enviado pela notificação a partir de um evento. | Evita duas implementações do mesmo envio. Depende da decisão sobre eventos. | Um evento para vídeo e tela ou um para cada? Para quem vai o e-mail em registro de organização? Quem implementa a base? |
| Responsável pelas decisões comuns | A pessoa que dá a palavra final no que afeta mais de uma frente. | Evita que cada frente siga um caminho diferente. | Quem será? |

## Dependências

- O REQ 09 depende do REQ 08. Enquanto isso, B pode fazer os REQ 12 e 13 com dados de teste.
- C pode fazer papéis, convites e carteira organizacional logo após a etapa 0. O compartilhamento de evidências depende de A e B.
