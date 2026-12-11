# Grill decisions

Decisions that shape the POC, with the reasoning, so Tommy can explain each to Ann-Marie. Requirements themselves come from the discovery call.

## Rounds 1–2 (2026-12-09)

### 1. AI runs on the Claude Code CLI, not the Claude API
- **Decision:** the app calls the locally installed Claude Code CLI (`claude -p ...`), using the demo machine's Claude login, for every AI step: reading incoming client emails, extracting the work order, drafting replies. No rule-based fallback.
- **Why:** no API key or credentials to manage in a POC, and no metered API bill during the client's evaluation. Cost to the customer stays at zero until they decide to go to production.
- **Production path:** swap the CLI call for the Claude API (pay-per-token; a cheap model handles each email for a fraction of a cent). Keep all AI calls behind one module so that swap is a one-file change.
- **Tell Ann-Marie:** the demo uses Tommy's Claude login; production would use the API. Running it yourself requires Claude Code installed and logged in.

### 2. Real email via a dedicated Gmail test account
- **Decision:** a throwaway Gmail account is the client-facing inbox. The app reads incoming mail (IMAP) and sends replies (SMTP) using an app password stored in `.env.local` (gitignored, never committed).
- **Why not Tommy's Jahnel Group email:** company credentials in a demo app, risk of real outbound mail, and likely IT-policy issues, all for a fictional client.
- **Production path:** the client is a Microsoft shop, so production connects to their Microsoft 365 / Outlook via Microsoft Graph.
- **Demo:** Ann-Marie emails the test address as "CVS" and watches the auto-coordinator intake it, flag it and reply.

### 3. Other integrations are realistic mocks
- Field Desk (work-order system), client portals and the hand-off to Tony (dispatcher) are simulated in-app with realistic screens. The write-up explains the real integration path for each.

### 4. Delivery: live walkthrough + self-serve README
- Tommy demos live over a call. The README also gives a one-command quickstart, seeded demo data and a click-by-click demo script, so Ann-Marie can run it alone ("ship me what you can").

### 5. Scope: auto-coordinator first
- **Build:** the coordinator's four activities agreed on the call: intake, quoting (estimate requests to Marcy), client reply with an over-cap warning that never holds up the job, and forwarding to Tony. Plus a board view of work orders moving through lanes.
- **Stretch, if time and usage allow:** a phone-sized technician screen for proof-of-service photos and notes (the cause of the ~$60k rejected invoices).
- **Roadmap only, not built:** billing hold and invoicing (Marcy), client-portal connectors, Tony's work with technicians.

### 6. Write-up written overnight, reviewed by Tommy
- `WRITEUP.md`: what it does, the problem it solves, the decisions above, and where it goes next ("sell yourself"). Tommy reviews it in the morning.
