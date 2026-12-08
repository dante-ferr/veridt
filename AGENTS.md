# Veridt

This file is the project plan. Agents and developers follow it until the developer changes it. The book in `docs/` records the method. If they disagree on method, the most recent and explicit one wins; when in doubt, ask. The developer's original request is kept verbatim in [pedido-original.md](docs/src/plano/pedido-original.md).

## Current state

- REQ 01–05 are implemented: backend plus screens in `web/` (Vite, React, TypeScript, Tailwind, shadcn/ui).
- Scope was expanded on 2026-12-03 ([final work plan](docs/src/plano/index.md)). `services/records` consumes record events and serves list and details (REQ 12, 13); `services/notification` sends the completion e-mail (REQ 10, 11); Prometheus and Alertmanager watch the stack (`infra/monitoring/`). `services/capture-video-worker` streams a live browser (no recording); `services/capture` starts, concludes, cancels and fails video records (concluding has no evidence and is development only), and answers 501 for screenshots; see [plano/base.md](docs/src/plano/base.md) for the shared base.
- Work is split into three fronts ([divisao.md](docs/src/plano/divisao.md)). Before implementing any new requirement, read [plano/decisoes.md](docs/src/plano/decisoes.md): record model, `X-Org-Id`, membership lookup, credit reservation, routes, events, video protocol, organization rules, and known limitations. Front C (organizations, memberships, invites, credit ledger and reservation) is implemented; its known limitations are in [decisoes.md](docs/src/decisoes.md), item 25, and what fronts A and B must do is in [avisos-frente-c.md](docs/src/plano/avisos-frente-c.md). Of fronts A and B, only the video lifecycle, record list, details and completion e-mail are implemented so far.
- Organization closure is out of this delivery.

## Scope

Implement only when the developer asks, and only:

- REQ 01: register user (lawyer and common user; companies come later, decision D1).
- REQ 02: recover password.
- REQ 03 and 04: sign in and sign out.
- REQ 05: buy credits (choose package, enter billing data, credit the balance; order stays `billing_recorded`).
- REQ 08–13, including both items numbered REQ 11.
- Additional demands 1 and 2 in [novas-demandas.txt](docs/novas-demandas.txt).

Out of scope until explicitly requested: REQ 06, 07, 14, 15 and demands 3 and 4. In particular, no PIX, Mercado Pago, webhook, or checkout before REQ 06. Requirement titles are in the [roadmap](docs/src/roadmap.md).

## Authority

| Source | Decides |
| :--- | :--- |
| [ESA_Trabalho](https://github.com/RottyWheels/ESA_Trabalho.git) | Architecture and product statement (`veridit-req.pdf`). |
| This file | Scope, language, consultation, SOLID, sketch usage. |
| `docs/` | Method chosen in this repository. |
| Code | Follows the method. On divergence, fix the code, or update the book if the method changed on purpose. |

Never copy files, diagrams, screens, or the PDF from the reference repository; link to it. Read there:

- [veridit-req.pdf](https://github.com/RottyWheels/ESA_Trabalho/blob/main/veridit-req.pdf), [README.md](https://github.com/RottyWheels/ESA_Trabalho/blob/main/README.md)
- All reference [ADRs](https://github.com/RottyWheels/ESA_Trabalho/tree/main/docs/adr); most relevant: [001](https://github.com/RottyWheels/ESA_Trabalho/blob/main/docs/adr/ADR-001-seguranca.md), [003](https://github.com/RottyWheels/ESA_Trabalho/blob/main/docs/adr/ADR-003-confiabilidade-transacional-pagamentos.md), [008](https://github.com/RottyWheels/ESA_Trabalho/blob/main/docs/adr/ADR-008-interoperabilidade.md), [009](https://github.com/RottyWheels/ESA_Trabalho/blob/main/docs/adr/ADR-009-extensibilidade-manutenibilidade.md), [011](https://github.com/RottyWheels/ESA_Trabalho/blob/main/docs/adr/ADR-011-estilo-arquitetural-service-based.md)
- [componentes.md](https://github.com/RottyWheels/ESA_Trabalho/blob/main/docs/componentes.md), [pacotes.puml](https://github.com/RottyWheels/ESA_Trabalho/blob/main/docs/diagramas/pacotes.puml)
- [tecnologias.md](https://github.com/RottyWheels/ESA_Trabalho/blob/main/docs/tecnologias.md) is only a proposal. The adopted stack is in [decisoes.md](docs/src/decisoes.md); confirm any new language or framework with the developer.

## Architecture

Do not change or drop anything defined by the ADRs: reference ADR-001–011, as partially replaced by local [ADR-012–016](docs/src/evolucao-adrs/index.md). No ADR may be created or edited: there are no more classroom sessions. If code cannot follow an ADR, ask the developer.

Service-based: web UI, gateway, and one service per context, each with `api`, `application`, `domain`, and `infrastructure` layers. No service imports another. Folder names map to the reference layers; see the [architecture map](docs/src/arquitetura.md).

## veridt-sketch

Reuse it, carefully, to save context: `/home/dante/Code/projects/veridt-sketch`, or a sibling `../veridt-sketch`. If absent, follow the reference architecture only and record that in the book.

- Read and adapt; never copy blindly or copy the whole tree.
- Its ADR-001/002/003 numbering is not the PDF's REQ numbering.
- Capture, worker, records, Playwright, and evidence storage may be adapted for REQ 08–13, consulting the developer.
- Rewrite identifiers in English. Do not propagate its internal name `veridit` or Portuguese states without a recorded decision.

## Language

- English: code, identifiers, comments, API error messages, commits, and this file.
- Portuguese: `docs/`, `README.md`, and user-visible UI text (until the developer says otherwise).

## Web UI

- Forms: `react-hook-form` + `zod` (`@hookform/resolvers/zod`). Schema beside the file that owns the form, the one calling `useForm` (`<name>-schema.ts`): a page or a component. Components never import from `pages/`. Validation messages in Portuguese.
- Global state: `zustand`, only for state shared across screens; do not install before needed.
- Pages in `web/src/pages/` with `export default` on the declaration. Components use named exports.
- Components: SRP; OCP by composition (shadcn style); ISP: props only for what is used, via `Pick<>` of the domain type.
- API: axios functions and hand-written types in `web/src/services/`, consumed only by TanStack Query hooks in `web/src/hooks/<domain>/` (`useGet…` reads, `use<Action>` writes). Cache keys with `@lukemorales/query-key-factory`, merged in `web/src/lib/query-keys.ts`. API errors go through `web/src/lib/api-error.ts`. See [decisoes.md](docs/src/decisoes.md), item 18.

## Comments

Comment only what the code cannot explain: a workaround, a non-obvious business rule, an external constraint. No origin notes ("ported from sketch") and no restating names or types.

## Documentation

Read `agents/skills/project-docs-book/SKILL.md` before creating or editing `docs/`. Keep the book lean: decisions, current method, map, and roadmap, as the application evolves. Record technical points useful to developers and agents. Preview: `make docs-serve` (`http://localhost:3000`).

## Decisions and SOLID

- Follow SOLID strictly.
- Ask the developer before any important decision: stack, requirement boundary, new service, public contract, persistence, authentication, or a SOLID split that changes structure.
- Decide trivial, local matters yourself; do not over-ask.
- Record SOLID suggestions and decisions in [solid.md](docs/src/solid.md). A suggestion is not a decision.
- Open items are listed in [decisoes.md](docs/src/decisoes.md). Do not write application code that depends on an unanswered one.

## Subagents

Delegate reading, searching, summarizing, and other simple tasks to subagents, preferably cheaper models. The main agent integrates results and keeps scope. Never delegate a decision that belongs to the developer.
