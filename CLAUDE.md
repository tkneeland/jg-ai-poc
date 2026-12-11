# Context for Claude

- This is an interview test: Ann-Marie (boss of JG's AI division) played a fake prospective client. Tommy ran discovery; the deliverable is a proof of concept returned to her.
- Source of truth for requirements: what was agreed on the discovery call, as captured in `docs/grill-decisions.md`. Don't invent client requirements.
- Optimize for what impresses a Jahnel Group AI lead: tight fit to the stated client pain, a working demo, clear writeup.

## Role-play cast (fictional client)
- **Ann-Marie**: plays the owner of a self-performing facilities-maintenance company (clients: CVS, pharmacies, coffee chains, grocers; wins work via national RFPs).
- **Tony**: the client's dispatcher. Assigns techs, approves parts, gets texted by techs. NOT a mishearing of "Tommy" (only the opening "Hey, Tony" is).
- **Marcy**: billing, 25 years. Hand-writes invoices in QuickBooks, tracks billing holds in Excel, chases AR every morning.
- **Coordinators**: own each job; manually enter requests into "Field Desk" (work-order system) and reply to clients via Outlook or client portals.
- Agreed POC scope: automate the coordinator's four activities (intake, quoting, client response, forwarding to Tony). Tony's work with techs stays as it is; the POC adds an optional Dispatch board he can use if he's interested.

## Agent skills

### Issue tracker

GitHub Issues on tkneeland/jg-ai-poc, via `gh`. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels (needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.

<!-- atlas-v3:guidance:start -->
## Workspace framing

Atlas workspace: **jg-ai-poc**. Confirmed repositories:

- `jg-ai-poc` at `.`; base `main`; source host `github`.

When isolation or parallel delivery benefits from worktrees, they live beneath
`.claude/worktrees/<work-package>/<repository-id>/`. The frontier
orchestrator chooses direct checkout, worker worktrees, and an optional
integration worktree from the dependency, concurrency, file-ownership, and
shared-state risks. Never place worktrees beneath `.atlas/`. Each affected
repository keeps its own base SHA, branch, verification result, and pull request.

## Repository framing

**jg-ai-poc** — Proof of concept for a Jahnel Group AI-division test: an 'auto-coordinator' for a fictional facilities-maintenance client (role-played by Ann-Marie) that automates the coordinator's intake, quoting, client response, and forwarding of work orders to the dispatcher.

### Structure

- `docs/agents/` — Agent guidance for tracker, triage, domain, and Atlas workflow

### Repository-specific rules

- Ground every requirement in what was agreed on the discovery call; do not invent client requirements.
- Tony is the role-play client's dispatcher, not a mishearing of Tommy.
- Tony's existing way of working with technicians stays intact; the Dispatch board is an optional extra, never required.

## Atlas repository workflow

Use the lightest route that fits:

- Small, clear change: `/implement <description-or-spec>` then verify.
- Normal feature: `/grill-with-docs` → optional prototype → `/to-spec` → optional `/to-tickets` → `/atlas-red-team` when required → optional `/atlas-plan <ticket-epic-or-spec>` → `/atlas-implement`.
- Huge or unclear effort: `/wayfinder`, then rejoin at the spec route.
- Existing ticket, epic, or stable spec: optional `/atlas-plan <work-package>` → `/atlas-implement <work-package>`.
- Demo or proof of concept from call notes or a rough spec: `/atlas-poc <input>`. It is review-free and autonomous, and not a route for production work.

Run `/atlas-plan` and `/atlas-implement` using the most capable approved
frontier-grade model available. These commands reserve frontier capacity for
planning, orchestration, review, and final verification; implementation
delegates tightly specified or mechanical work to the least expensive capable
worker model.

Managed work uses `/atlas-implement <ticket-or-epic-or-spec>`. A frontier
orchestrator chooses the execution structure and delegates bounded deliverables
when useful. It uses the least expensive capable worker model per delegation;
tight, mechanical packets favor cheaper models, while final review and
verification judgment stay with the frontier orchestrator. Implementation
workers read and follow the supported Matt Pocock implementation skill source
while deferring its final review step. Size alone is never a reason to stop.

## Repository policy and contract model

`CLAUDE.md` is the agent entry point and cross-cutting policy router. Team-owned
documents under `docs/agents/` are authoritative for their named scope. Within
a document that classifies entries, the classification determines authority;
recommendations and repository facts do not silently become mandatory policy.
Tickets and specs remain stable work-package contracts. Planning resolves the
applicable repository policy and facts into technical plans and execution
packets. Generic skills provide reusable mechanics and do not override
repository policy.

Setup initializes `docs/agents/*`; the team owns those files afterward. A setup
rerun refreshes only the managed sections Atlas itself last wrote, preserves any
section the team has edited, and reports every preserved edit in `plan` and
`verify` output.

- Before any tracker read, write, comment, claim, or transition, read and follow
  `docs/agents/issue-tracker.md`.
- Before creating, classifying, prioritizing, or decomposing tickets, read and
  follow `docs/agents/triage-labels.md`.
- Before clarifying, researching, prototyping, specifying, decomposing,
  technically planning, or red-team reviewing proposed work, read and follow
  `docs/agents/planning.md`. This includes `/grill-with-docs`, Wayfinder,
  planning prototypes, `/to-spec`, `/to-tickets`, and `/atlas-plan`.
- During planning, read `docs/agents/domain.md` when the work introduces or
  changes domain concepts and resolve conflicting terminology in the plan.
- Before writing acceptance criteria, Definition of Done, fixtures, or
  verification steps, read `docs/agents/testing.md`.
- During planning, read `docs/agents/tooling.md` when work depends on a detected
  capability and resolve the applicable tool into the execution plan.

Execution workers receive resolved decisions, exact verification commands, and
the evidence location in their task packet. Do not make execution workers
reread planning, tracker, triage, domain, testing, or tooling guidance.

## Atlas planning contract

- Invoking `/atlas-implement` approves the fixed work-package contract and any
  existing technical plan. When the contract is content-complete but no plan
  exists, the frontier orchestrator derives the execution plan without inventing
  missing product or architectural decisions.
- `/atlas-plan` is optional. Read `docs/agents/issue-tracker.md` for the
  project's configured readiness, availability, claim, transition, and
  writeback policy; do not infer those rules here.
<!-- atlas-v3:guidance:end -->
