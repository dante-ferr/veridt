# ADR-013: Titularidade separada, acervo comum e carteira organizacional

- **Status:** Aceito para o planejamento local; não implementado
- **Data:** 01/12/2026
- **Decisores:** Desenvolvedor responsável pelo projeto
- **Apoio de IA:** Elaborado com apoio de IA a partir das decisões do desenvolvedor
- **Relacionamento:** Complementa as ADR-002 e ADR-003 e substitui parcialmente as premissas exclusivamente individuais de acesso e encerramento das ADR-001 e ADR-007. Complementa a ADR-009 e depende da ADR-012 local.

## Contexto

O mesmo usuário poderá produzir evidências pessoais e evidências pela organização. Compartilhar o acervo não deve misturar esses contextos ou transformar a autoria da captura em titularidade pessoal do registro organizacional. Créditos também precisam de identificação do titular e do responsável pela movimentação.

## Requisitos e restrições relacionados

- [Nova demanda 2](../../novas-demandas.txt): créditos e evidências compartilhados.
- [ADR-012](ADR-012-organizacoes-vinculos-autorizacao.md): vínculo único e papéis admin, funcionário e consultor.
- REQ 05: compra de créditos; REQ 06 em diante continuam fora da implementação atual.
- ADR-002: manifesto, autoria, assinatura e auditoria.
- ADR-003: consistência das movimentações e do saldo.
- ADR-007: retenção, encerramento e expurgo.

## Decisão

1. Manter contextos pessoal e organizacional separados. Antes de iniciar uma captura ou compra, a interface deve tornar explícito em qual contexto a operação ocorre.
2. Evidências produzidas na conta pessoal permanecem no acervo pessoal, com acesso pelas regras individuais. Pertencer a uma organização não expõe essas evidências aos colegas ou ao admin.
3. Evidências produzidas no contexto da organização pertencem ao acervo da organização. Registrar também o usuário autor, sem transformar o registro em propriedade pessoal dele.
4. Todos os três papéis consultam e baixam o acervo comum da própria organização. Somente admin e funcionário podem gravar evidências organizacionais.
5. Manter carteira pessoal e carteira organizacional separadas. Admin e funcionário podem comprar créditos para a organização; consultor não pode. O crédito adquirido no contexto organizacional pertence à carteira da organização, não à carteira pessoal do comprador.
6. Capturas organizacionais usam a carteira organizacional; capturas pessoais usam a carteira pessoal. Não incluir transferências nem mistura automática de saldos ou evidências entre contextos.
7. Identificar titular, usuário responsável e contexto em cada operação pertinente. Preservar no planejamento as garantias de livro-razão, idempotência e reserva; a concorrência entre membros não pode permitir consumo duplicado do mesmo saldo. Devoluções alcançam a carteira da operação original.
8. A saída de um membro não apaga a autoria nem transfere ou exclui as evidências da organização. O mesmo vale para o encerramento de sua conta pessoal: não aplicar automaticamente o expurgo individual da ADR-007 ao acervo comum.
9. Ser admin não autoriza expurgo irrestrito. Retenção e exclusão permanecem sujeitas a política de guarda e validação jurídica.
10. Preservar manifestos antigos; não reescrever documentos já assinados para introduzir organização. Versionar os contratos afetados conforme a ADR-008.

No código atual, o REQ 05 credita saldo ao gravar faturamento, com pedido `billing_recorded`. Esta ADR não implementa pagamentos, captura, reserva ou livro-razão completo. Ver [fronteira do REQ 05](../decisoes.md#9-fronteira-do-req-05).

## Metas de verificação

| Item | Critério planejado |
| :--- | :--- |
| Consulta de evidência pessoal por outro membro ou admin | Rejeitada |
| Consulta organizacional por admin, funcionário ou consultor | Permitida dentro da organização |
| Compra ou gravação organizacional por consultor | Rejeitada |
| Compra organizacional por admin ou funcionário | Credita apenas a carteira organizacional |
| Captura ou devolução | Afeta somente a carteira do contexto original |
| Remoção do autor | Não exclui o registro nem perde a autoria |
| Consumo concorrente ou operação repetida | Não gera gasto ou devolução em duplicidade |

São critérios futuros, não resultados medidos.

## Alternativas consideradas

| Alternativa | Motivo da rejeição |
| :--- | :--- |
| Unificar acervo e saldo pessoais com os organizacionais | Contraria a separação de titularidade definida pelo desenvolvedor. |
| Evidência organizacional pertencer ao autor | Permite confundir saída do membro com retirada do acervo institucional. |
| Somente admin comprar créditos | O desenvolvedor autorizou também funcionário. |
| Restringir acervo por equipe ou processo | O recorte aprovado é de acervo comum. |
| Transferências entre contextos | Introduz regras financeiras e de titularidade não solicitadas. |

## Justificativa

A separação permite que a pessoa continue usando sua conta independentemente da organização. O acervo comum reduz a complexidade de compartilhamento interno. A carteira organizacional sustenta o uso coletivo sem tornar o comprador ou o executor proprietário pessoal do saldo e das evidências.

## Trade-offs

| Ganha-se | Perde-se / custo |
| :--- | :--- |
| Privacidade do acervo pessoal e continuidade do institucional | Todas as operações precisam de contexto explícito e validado. |
| Compra por admin e funcionário | Mais membros podem iniciar compras; é necessário auditar a ação. |
| Acervo comum simples de consultar | Não atende sigilo entre equipes ou processos. |
| Saldo coletivo auditável | Exige controle de concorrência por carteira. |

## Consequências

**Positivas**
- O contexto define a titularidade sem apagar a autoria.
- O admin não obtém acesso ao acervo pessoal de membros.
- Créditos e devoluções permanecem vinculados à carteira correta.

**Negativas / riscos**
- Erros de contexto podem causar exposição ou consumo na carteira errada; exigem testes nos serviços, eventos e downloads.
- Encerramento organizacional, destino de saldo remanescente, dados de faturamento e efeitos de estorno precisam ser definidos antes dos respectivos fluxos.
- Não há alteração automática do comportamento implementado nem autorização para migrar dados existentes.
