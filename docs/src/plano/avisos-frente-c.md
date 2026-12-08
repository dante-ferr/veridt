# Avisos da frente C

A frente C (organizações e créditos) está pronta e testada. Os substitutos `FakeMembership` e `FakeCreditReservation` saíram: captura e registros falam com a Identidade e com os Créditos de verdade. Esta página lista o que a frente A e a frente B precisam fazer. Os contratos completos estão em [Fluxos](../fluxos.md).

## Para as duas

- [ ] Rode `git pull` e depois `docker compose up -d --build`. A migração de créditos trocou `balance_cache`; os saldos locais foram zerados.
- [ ] Pare de usar `FAKE_ORGANIZATION_*`: as variáveis não existem mais. Para agir como organização, crie uma em **Organizações** (ou `POST /v1/organizations`) e envie o id no `X-Org-Id`. Veja [Organizações](../fluxos.md#organizações).
- [ ] Trate o vínculo como real: não membro dá 403 `not_member`; Identidade fora do ar dá 503 `unavailable` (a porta lança `MembershipUnavailable`). Nunca volte ao contexto pessoal quando o vínculo falhar.
- [ ] Confira o **papel** em cada ação, porque os serviços só confirmam o vínculo (o adaptador devolve o papel). Admin e funcionário gravam evidência e compram créditos pela organização; consultor só consulta a coleção (ADR-012 e ADR-013).

## Frente A (captura e evidência)

- [ ] A reserva já é real. `HttpCreditReservation` chama `POST /internal/v1/credit-reservations` com `x-service-token` (`PAYMENTS_SERVICE_TOKEN`), o Bearer do usuário e, se houver, `x-org-id`. Resultados: `reserved`, `insufficient_balance` (409), `forbidden` (403, inclusive consultor e não membro) e `unavailable` (qualquer outra coisa, timeout de 2 s, disjuntor aberto ou reserva do mesmo registro já encerrada). Veja [Reserva de créditos](../fluxos.md#reserva-de-créditos).
- [ ] Sem os Créditos no ar, a captura não começa (ADR-005): responda como indisponível, sem registrar a captura.
- [ ] Publique `CaptureCompleted`, `CaptureFailed` e `CaptureCancelled` na exchange `veridt.events`, com `recordId`, `authorId` e `organizationId`. Os Créditos consomem a reserva no primeiro e devolvem a reserva no segundo e no terceiro, uma vez só, e publicam `CreditReturned`. Sem esses eventos, o crédito fica reservado para sempre.
- [ ] Implemente a expiração periódica de registros e reservas presos (ADR-005). Os Créditos não têm tarefa de expiração: a captura detecta o registro preso e publica `CaptureFailed`.
- [ ] Não há cofre de chaves: a entrega do OpenBao foi descartada, então não existe porta nem cofre para a chave que assina o manifesto. Combine outra abordagem com o desenvolvedor ou registre como limitação (ADR-001, item 12; ADR-002, item 6).

## Frente B (vídeo e consultas de registros)

- [ ] A Identidade publica `AuditEventRecorded` (`actorId`, `organizationId`, `recordId: null`, `action`, `traceId`, `detail` sem dados pessoais) para ações de organização: `organization.created`, `invite.accepted`, `member.role_changed`, `member.removed`. Guarde esses eventos na trilha de auditoria só de inclusão (ADR-002).
- [ ] Consulta na organização: admin, funcionário e consultor leem a coleção. Use o papel devolvido pelo `HttpMembership` em `services/records`.
- [ ] A rota de contato da Identidade aceita as credenciais da notificação e dos registros e também a credencial geral da Identidade, que os Créditos usam para o nome do comprador. Não remova essa última.
