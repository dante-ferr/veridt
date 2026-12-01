# ADR-012: Organizações, vínculo único e autorização por papel

- **Status:** Aceito para o planejamento local; não implementado
- **Data:** 01/12/2026
- **Decisores:** Desenvolvedor responsável pelo projeto
- **Apoio de IA:** Elaborado com apoio de IA a partir das decisões do desenvolvedor
- **Relacionamento:** Substitui parcialmente a autorização exclusivamente por dono da ADR-001 e o modelo de empresa como perfil da ADR-009. Não altera os arquivos nem o status das ADRs externas.

## Contexto

O Veridit passará a atender organizações com vários membros, preservando o uso individual. Tratar empresa apenas como perfil cadastral, como previsto na ADR-009, não representa vínculos e permissões organizacionais. O desenvolvedor definiu login comum, acesso por uma aba de organizações e participação em no máximo uma organização por usuário.

## Requisitos e restrições relacionados

- [Novas demandas 1 e 2](../../novas-demandas.txt): múltiplos membros, papéis e recursos compartilhados.
- REQ 01 a REQ 04: preservar a identidade e o fluxo normal de autenticação.
- Papéis organizacionais: **admin**, **funcionário** e **consultor**.
- Convite enviado ao e-mail de uma conta já cadastrada.
- Preservar service-based e as camadas existentes, sem criar serviço nesta revisão.
- Esta ADR não autoriza código nem amplia o recorte implementado REQ 01 a REQ 05.

## Decisão

1. Separar usuário, organização e vínculo. Advogado e usuário comum continuam sendo características cadastrais; o papel organizacional pertence ao vínculo.
2. O usuário faz login normalmente na plataforma. Na área autenticada, acessa a aba **Organizações** para criar uma organização ou acessar aquela à qual já pertence. Não haverá login separado da organização.
3. Cada usuário pode pertencer a **no máximo uma organização por vez**, sem perder sua conta e seu contexto pessoal. Criar uma organização também está sujeito a esse limite. O criador assume o papel de admin inicial.
4. A admissão de outro membro ocorre por convite enviado ao e-mail de uma conta já cadastrada. Não haverá ingresso aberto, ingresso por conhecer o identificador da organização nem criação automática de conta pelo convite. O convite deve ser aceito pelo titular autenticado da conta destinatária.
5. Validar o limite de um vínculo também na criação e no aceite de convites, inclusive sob concorrência. Receber convite não autoriza um segundo vínculo nem transfere o usuário automaticamente.
6. Adotar os seguintes papéis fixos, sem editor de permissões personalizadas:

   | Ação no contexto organizacional | admin | funcionário | consultor |
   | :--- | :---: | :---: | :---: |
   | Gerenciar membros, convites e papéis | Sim | Não | Não |
   | Comprar créditos para a organização | Sim | Sim | Não |
   | Gravar evidências usando a carteira da organização | Sim | Sim | Não |
   | Consultar e baixar evidências do acervo comum | Sim | Sim | Sim |

7. Os papéis organizacionais não restringem as funções da conta pessoal. Um consultor pode produzir evidências pessoais pelas regras desse contexto, mas não gravar pela organização.
8. Admin da organização não é administrador da plataforma e não recebe acesso a outras organizações ou poder irrestrito de expurgo.
9. Validar contexto, vínculo e permissão nos serviços responsáveis, downloads e fluxos assíncronos. Não confiar somente na interface, no Gateway ou em um identificador enviado pelo cliente.
10. Rótulos do produto e desta documentação ficam em português. Identificadores futuros de código ficam em inglês: `admin`, `employee` e `consultant`.

## Metas de verificação

| Item | Critério planejado |
| :--- | :--- |
| Usuário vinculado simultaneamente a duas organizações | Nenhum, inclusive em tentativas concorrentes |
| Convite para e-mail sem conta cadastrada | Rejeitado, sem criar conta automaticamente |
| Aceite por outra conta ou acesso sem vínculo | Rejeitado |
| Compra e gravação organizacional por consultor | Rejeitadas |
| Consulta do acervo por qualquer dos três papéis | Permitida dentro da própria organização |
| Acesso pessoal de um consultor | Não limitado pelo papel organizacional |

São critérios para testes futuros, não resultados de testes já executados.

## Alternativas consideradas

| Alternativa | Motivo da rejeição |
| :--- | :--- |
| Empresa como perfil cadastral | Não representa membros, convites e papéis de uma organização. |
| Usuário em várias organizações | Contraria o limite definido pelo desenvolvedor. |
| Login separado por organização | Duplica identidade e contraria o fluxo aprovado. |
| Convite para qualquer e-mail com cadastro automático | O ingresso exige conta previamente cadastrada. |
| Papéis configuráveis | Acrescenta complexidade sem necessidade aprovada. |

## Justificativa

Vínculo único reduz a complexidade de navegação e autorização. A conta pessoal continua sendo a identidade de entrada e pode atuar em dois contextos sem duplicar cadastro. Convites para contas existentes permitem associar o vínculo a uma identidade autenticada. Os três papéis representam as permissões pedidas sem confundir profissão e autorização.

## Trade-offs

| Ganha-se | Perde-se / custo |
| :--- | :--- |
| Login único e navegação explícita pela aba Organizações | A interface precisa distinguir contexto pessoal e organizacional. |
| Modelo simples de vínculo e papéis | Não atende participação simultânea em vários escritórios. |
| Ingresso controlado pelo admin | O convidado precisa cadastrar a conta antes de receber o convite. |
| Permissões consistentes | Exige validação de vínculo nos serviços e nos trabalhos assíncronos. |

## Consequências

**Positivas**
- Preserva autenticação e uso individual.
- Define quem compra, grava e consulta sem papéis ambíguos.
- Substitui os rótulos anteriores executor e leitor por funcionário e consultor.

**Negativas / riscos**
- Mudanças de vínculo exigem revogação efetiva de acesso; mecanismo e prazo precisam ser fechados antes da implementação afetada.
- Expiração e reenvio de convite, saída do último admin e transição para outra organização exigem regras antes dos respectivos fluxos. Não permitir que esses casos contornem o limite de um vínculo.
- Esta ADR não define endpoints, claims, tabelas ou novas portas SOLID. Mudanças estruturais continuam sujeitas à aprovação.
