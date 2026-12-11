# Dispatch Desk: write-up

*For Ann-Marie. Tommy Kneeland, Jahnel Group AI division test.*

## The problem

The coordinators own every job from intake to close, and they spend their day in Outlook and Field Desk. Each client request gets retyped by hand. Estimates have to be chased from Marcy. Every client needs a reply, and every job has to be forwarded to Tony. The bottleneck you named: **nobody notices when a job goes quiet for a week**, because the coordinators are buried in email.

The cost is people. Coordinators leave because the work isn't worth $20 an hour to them, and you asked for the math: nine or ten coordinators at $20 an hour. You also said what you want to see: that I understood the problem and solved it, not that I wired up every system.

We agreed the POC would automate the coordinator's four activities. I also added a simple board where Tony can assign technicians, so a job can be followed all the way to the tech's phone. The Dispatch board is an optional idea, there if Tony wants it. If he'd rather keep working the way he does now, nothing changes for him: the dispatch email still lands in his inbox.

## What it does

Dispatch Desk reads the shared service inbox and runs the coordinator's four steps with no one in the loop:

1. **Intake.** A client email arrives. Claude reads it and pulls out the client, store, address, equipment, problem and urgency. The job is filed (Field Desk is simulated) and the client gets an acknowledgment within seconds. If the store is missing, Claude asks for it, and re-reads the job when the client replies.
2. **Quoting.** Claude checks the request against that client's contracted price book and not-to-exceed cap. A contracted service within the cap skips straight ahead. Anything else goes to Marcy as a clean estimate request. Marcy replies in plain English ("budget 2,650 for capacitor, contactor and recharge") and Claude pulls the number out.
3. **Client reply.** The client gets the estimate. If it's over the cap, the email says so and asks for approval of the difference, **but the job is never held up**. The tech goes out anyway.
4. **Forward to Tony.** Tony gets one structured dispatch email per job: location, problem, urgency, estimate vs cap, and the on-site contact.

Tony assigns each job to a technician from his **Dispatch** board, which shows every tech's phone number. When the job is done, the **technician app** won't let the tech close it without before and after photos and a note. The only way to close a job without photos is a deliberate office override: it asks for confirmation first, and the board then flags the job **No photos**. The board also flags any invoice still unpaid after 30 days.

On top of that, **the board** shows every open job by stage. Across the top, a **Needs a human** bar counts only what someone should act on (going quiet, over cap and unapproved, missing info, open emergencies, jobs closed without photos, invoices not paid after 30 days), and clicking a count highlights those jobs. It flags any job with no activity for 5 days ("Quiet 6d · no client reply to the $3,950 estimate"), and Claude drafts the follow-up in one click. Nothing goes quiet without someone seeing it.

Every step is on the job's timeline. Each AI decision shows its reasoning ("not a contracted service; likely exceeds the $2,000 cap"), its latency and its cost, so a coordinator can trust it or overrule it.

## What's real

- **Email is real.** Send a request to `service_desk.poc@gmx.com` and you'll get a real, threaded reply, then a real estimate email once Marcy answers.
- **The AI is real.** Claude Haiku reads every email and writes every client-facing message. Nothing is scripted or rule-based.
- **Simulated, and labelled as such:** Field Desk, and Marcy's and Tony's inboxes, which are in-app Outlook-style views.

## Decisions, and why

| Decision | Why |
|---|---|
| **AI runs through the Claude Code CLI, not the API** | No API key to manage and no metered bill while you evaluate it. The CLI reports what each call would cost on the API: about **$0.004–0.005 per email**, or roughly 1.5¢ for a whole job (three calls). Production swaps one file (`src/lib/ai.ts`) for the Claude API with the same prompts. |
| **Haiku, not a bigger model** | Reading a maintenance email and drafting a reply is a small, well-scoped task. Haiku does it in 6–12 seconds for a fraction of a cent. Spend scales with volume, so the cheapest model that gets it right wins. |
| **A dedicated test inbox (GMX), not a company account** | There's a real inbox you can email, without putting company credentials in a demo app. (Gmail's phone verification failed during setup, so GMX it was.) Production connects to your Microsoft 365 through Graph, since you're a Microsoft shop. |
| **Claude writes to people; templates write to systems** | Client emails need judgment and tone, so Claude drafts them. Marcy's estimate request and Tony's dispatch are data hand-offs, so they're templated from the extracted fields: consistent, instant and free. |
| **Over cap warns, never blocks** | Straight from the call. Holding a job for approval is how stores end up waiting. |
| **Everything shows its reasoning** | Coordinators have to trust it before they stop double-checking it. The "What Claude did" panel shows the routing decision and why, on every job. |
| **No database** | It's a POC. An in-memory store with seeded data keeps setup to `npm install && npm run dev`. |

## The ROI, roughly

From the call: 9–10 coordinators at $20 an hour, which comes to **about $375k–$415k a year** in coordinator payroll.

The POC assumes 12 minutes of manual work per intake (retype into Field Desk, acknowledge, chase the estimate, forward to Tony), plus 4 minutes per follow-up. If automation absorbs even a third of coordinator time, that's **about $125k–$140k a year**, against AI costs of a cent or two per job. The bigger win is the one you named: a coordinator leaving doesn't stall the work, and nothing goes quiet.

These are illustrative numbers built on your figures. Real job volume would pin them down.

## Where it goes next

1. **Technician proof-of-service app (preview built).** The POC has a phone-sized screen where a tech can't close a job without before and after photos and a note, and the proof lands on the work order. That's the fix for the **~$60,000 in rejected invoices**. Next: a real mobile app or PWA with offline support, or Field Desk's own mobile app if it can enforce the photos.
2. **Billing hold and Marcy's invoicing.** The first piece is in: the board flags completed jobs not paid after 30 days (payment status is simulated QuickBooks data). Next, those jobs go to a billing-hold queue instead of an Excel sheet, with invoices drafted from Marcy's templates.
3. **Microsoft 365 / Graph.** The real shared mailbox, plus Marcy's and Tony's real inboxes.
4. **Portal connectors.** CVS and Target tickets come in through their portals (e.g. ServiceChannel); pull those in alongside email.
5. **Field Desk integration.** Its API if it has one, otherwise RPA.

## How I built it

I ran discovery with you, wrote up what we agreed, then grilled my own assumptions before building (`docs/grill-decisions.md`). Every requirement traces back to something from the call. Assumptions I had to make are logged in `docs/poc-notes.md`. The build used Claude Code with Jahnel Group's Atlas workflow: parallel agents for each screen, then me integrating the pieces and driving every flow end to end in a real browser, including real emails in and out.
