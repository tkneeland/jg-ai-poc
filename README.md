# Dispatch Desk: an auto-coordinator for facilities maintenance

A proof of concept for Jahnel Group's AI division. In the discovery call, Ann-Marie played the owner of a self-performing facilities-maintenance company. Its coordinators retype every client email into Field Desk, chase estimates from Marcy, reply to clients and forward jobs to Tony by hand, and nobody notices when a job goes quiet for a week.

Dispatch Desk does those four coordinator steps automatically: **intake → estimate request → client reply (with an over-cap warning that never holds the job) → forward to Tony**. A board shows every job and flags the ones going quiet.

- Why it was built this way, and what comes next: [`WRITEUP.md`](./WRITEUP.md)
- Decisions and assumptions: [`docs/grill-decisions.md`](./docs/grill-decisions.md), [`docs/poc-notes.md`](./docs/poc-notes.md)

## Try it yourself (about 5 minutes)

You need **Node 20 or later** and **Claude Code, logged in** (`claude auth login`). Claude Code does all of the AI work, so there's no API key to set up.

> **About the AI in this demo.** A real product would call the **Claude API** from a server, billed per use (about half a cent per email with Haiku). For the demo, the app uses your own Claude Code login instead, so there's no API key to manage and no separately billed service. The swap is one file (`src/lib/ai.ts`) with the same prompts. Each job's **What Claude did** panel shows what that call would have cost on the API.

```bash
git clone https://github.com/tkneeland/jg-ai-poc.git
cd jg-ai-poc
npm install
npm run dev
```

Open **http://localhost:3000**, then:

1. **Take the tour.** It's offered at the bottom left on your first visit, and it's always in the profile menu (top right) under **Take the tour**. It's 8 short steps. It switches between the office, Marcy, Tony and the technician for you.
2. **Send a request in.** Email **service_desk.poc@gmx.com** from any account, describing a repair at a CVS, Target, Wawa, Giant or Sweetgreen store. Within about 20 seconds a card appears marked **Live**, and you get a real reply. Or use **Simulate client email** and pick a template.
3. **Be someone else.** The profile menu switches between **Office**, **Marcy** (estimates), **Tony** (dispatch) and **Luis Ortega** (a technician). The **Inbox** tab shows that person's mail, and Tony also gets a **Dispatch** board where he assigns technicians.
4. **On your phone.** Put your phone on the **same Wi-Fi** as your laptop. In the profile menu choose **Open on your phone** and scan the QR code with the camera. Every screen has a phone layout, and **Luis Ortega** is the technician's app. (If your Mac asks whether Node can accept incoming connections, choose Allow.)
5. **Start over** at any time: profile menu, then **Settings and connections**, then **Reset demo data**.

The demo inbox is a throwaway account made only for this POC. Its settings are in `.env` so live email works straight after cloning. Only one copy of the app should run at a time, or both would answer each email. The full click-by-click script is under [Demo script](#demo-script-about-10-minutes).

## Quickstart

```bash
npm install
npm run dev
```

Open http://localhost:3000. The app starts with seeded demo data, and Settings has a reset button.

**Requirements**

- **Node 20 or later.**
- **Claude Code**, installed and logged in (`claude auth login`). Every AI step calls the local `claude` CLI with the Haiku model. There's no API key, and no rule-based fallback. If `claude` isn't available, the AI engine shows as Unavailable in Settings.
- **Live email** works out of the box: the demo inbox settings are committed in `.env`. To use a different inbox, create `.env.local` (not committed), which overrides `.env`, with:

  ```
  EMAIL_USER=service_desk.poc@gmx.com
  EMAIL_PASSWORD='...'
  EMAIL_IMAP_HOST=imap.gmx.com
  EMAIL_SMTP_HOST=mail.gmx.com
  ```

  Wrap the password in single quotes if it contains `#`, quotes or backslashes. With no `.env` or `.env.local` the app runs fully simulated: use **Simulate client email** to feed it requests.

## What's live and what's simulated

| Piece | In this POC | Production path |
|---|---|---|
| Client email (in and out) | **Live**: a real GMX inbox over IMAP/SMTP | Microsoft 365 via Microsoft Graph (they're a Microsoft shop) |
| AI (reading, routing, writing) | **Live**: Claude Haiku via the local Claude Code CLI | Claude API, same prompts, one-module swap (`src/lib/ai.ts`) |
| Field Desk | Simulated: an FD number is assigned and shown on each job | Field Desk API, or RPA if it has none |
| Marcy's and Tony's mailboxes | Simulated: in-app Outlook-style inboxes | Their own Microsoft 365 mailboxes |
| Technician app | Simulated: a phone preview in the browser; photos stay in memory | A native or PWA tech app, or Field Desk's mobile app if it can enforce photos |
| Client portals (CVS, Target) | Not built: portal clients arrive as email | Portal connectors (e.g. ServiceChannel) |

Everything in the UI is labelled **Live** (teal dot) or **Simulated** (dashed outline). A client email is only sent for real when the request came in for real.

## Demo script (about 10 minutes)

Run **Settings → Reset demo data** first.

**1. The board (what a coordinator's day looks like).** Open **Work orders**.
- The four lanes: Intake, Needs estimate, Sent to Tony & client, Completed.
- The **Needs a human** bar across the top lists only what a person should act on: going quiet, over cap and unapproved, needs info from the client, emergencies open, and jobs closed without photos. **Click any of them** and the matching cards light up while the rest fade. Click again to clear.
- Click **Going quiet**: **WO-1036 (Target)** lights up, 6 days with no reply to an over-cap estimate. This is the goes-quiet-for-a-week problem from the call, now impossible to miss.
- Click **Needs info from client**: **WO-1044 (Wawa)**, where the client never said which store.
- Click **Closed without photos**: two older jobs closed from the office with no proof photos. Chase those before billing (see step 9).
- On the right: how many client emails Claude read this week, and that none were retyped into Field Desk.

**2. A client emails in (live).** From any email account, send this to **service_desk.poc@gmx.com**:

> **Subject:** Walk-in cooler warm at CVS store #3307 Easton
> The walk-in cooler at CVS store #3307 (25 Centre Square, Easton, PA 18042) is reading 47F and the compressor keeps short cycling. Can you get someone out today? (Dana, CVS Northeast Facilities)

Don't click anything. The board checks the inbox every 10 seconds, so within about 20 seconds:
- A new card appears in **Needs estimate**, marked **Live**.
- The sender gets a real acknowledgment, threaded as a reply, with `[WO-####]` in the subject.
- Open the card. **What Claude did** shows the summary, the routing decision and *why* (not in CVS's price book, so it goes to Marcy), plus latency and what the call would cost on the API (about half a cent).
- The timeline shows each step, live ones with their real message ids.

No email account handy? Use **Simulate client email** and pick a template; it runs the same pipeline.

**3. Marcy gives an estimate.** Click **Open in Marcy's inbox** on the work order, or switch the profile menu (top right) to **Marcy** and open **Inbox**. Marcy and Tony's inboxes stand in for their Outlook; in the real product they keep using Outlook and never open this app.
- The estimate request is already there, with the job, the address and the cap.
- Reply the way Marcy would, in plain words. Try a figure over the $2,000 cap, e.g. *"Short cycling usually means a bad start capacitor or low charge. Budget 2,650 for capacitor, contactor and recharge."*
- Send it. Claude pulls the amount out, and the job moves to **Sent to Tony & client** with **Over cap +$650**.

**4. Over cap never holds the job.** Open the job again.
- The red callout: the estimate is $650 over the not-to-exceed; the client was warned and the tech dispatched anyway.
- **Emails** tab: the client estimate email (real, if the request came in live) asks for approval of the difference. Check your mail client.

**5. Tony assigns a tech.** Switch the profile to **Tony**.
- **Inbox**: one clean dispatch email with location, problem, urgency, estimate vs cap and the on-site contact.
- **Dispatch**: his board, with **New from the desk**, **Out with a tech** and **Completed**. Every job shows the tech's name and phone number. On **Wawa #212**, click **Assign tech** and pick **Luis Ortega** (each tech shows their area and how many jobs they have open). The card moves to **Out with a tech** and the job appears on Luis's phone.
- Say it plainly: The Dispatch board is an optional idea, there if Tony wants it. If he'd rather keep working the way he does now, nothing changes for him: the dispatch email still lands in his inbox.

**6. A contracted job skips Marcy.** **Simulate client email → Wawa · ice machine flush → Send.** It's a contracted service at $500, within the $1,500 cap, so it goes straight to client confirmation and Tony with no estimate step.

**7. Missing info.** Email the service desk without saying which store (e.g. "Our ice machine stopped making ice, can someone come out? Sam, Wawa"). Claude replies asking for the store. Reply to that email with the store number and address: Claude re-reads the job and moves it on.

**8. Going quiet.** Open **WO-1036 (Target)** and click **Send follow-up**. Claude drafts a polite nudge about the $3,950 estimate, and the quiet flag clears.

**9. The technician closes the job with proof.** Switch the profile (top right) to **Luis Ortega**, one of Tony's technicians. The screen becomes just his phone app. (A work order's **Open in technician app** link does the same.) The story to tell: a grocer rejected four months of invoices, almost $60,000, because proof-of-service photos were missing.
- Pick one of his jobs (Tony assigned them; the Wawa job is there if you assigned it in step 5). Add a **before** photo and an **after** photo (any image file) and a note on the work done.
- **Complete job** stays disabled until all three are there. That's the fix for the ~$60k of invoices rejected for missing proof-of-service photos.
- Switch the profile back to **Office**: on the board the job is in **Completed** with **Photos on file**. Older jobs closed from the office show **No photos**, and the work order shows the photos and the tech's notes.
- (The office can still **Mark completed** from a work order. With no photos on file it first asks **Close without proof photos?**, and if closed anyway the job is flagged **No photos**.)

**9b. Done but not paid.** The **Not paid after 30 days** box finds **WO-1031 (Giant)**: closed 38 days ago without photos, and the $1,180 invoice is still unpaid. That's the $60k story on one card. Say the next step out loud: this is where billing hold plugs in, replacing Marcy's spreadsheet. Payment status is simulated QuickBooks data.

**10. Phone.** Every screen works on a phone: narrow the browser or use device mode. The lanes swipe sideways, opening a message or a job slides in like an iPhone app, and Luis's profile is the phone app full screen.

**11. Settings** (profile menu, top right). The connections (live vs simulated, with the production path for each), the clients' caps and contracted price books, and the reset button.

## How it works

- `src/lib/pipeline.ts`: the coordinator steps (intake, estimate request, estimate reply, follow-up, inbox polling).
- `src/lib/ai.ts`: every Claude call, each with a JSON contract. Swap this file for the Claude API in production.
- `src/lib/email.ts`: IMAP polling and SMTP sending.
- `src/lib/store.ts` and `src/lib/seed.ts`: an in-memory store with seeded clients and jobs. It resets on server restart.
- Next.js 16 App Router with server actions, shadcn/ui and Tailwind 4.

<!-- atlas-v3:readme:start -->
## Atlas

This repo uses Atlas, a Claude Code plugin that acts as a shared path for AI-assisted development — generated, customizable policies, guidelines, and guardrails that keep agent-driven work safe and consistent without locking teams into one rigid workflow. Read [`docs/atlas-operators-guide.md`](./docs/atlas-operators-guide.md) for how to work in this repo, in plain language, and the **Atlas** section in [`CLAUDE.md`](./CLAUDE.md) for the policy the agents follow.

Everything Atlas generated here — hooks, the `CLAUDE.md` section, `docs/agents/` — is a **base recommendation**, not fixed policy. Adapt it to this project's actual needs and processes.
<!-- atlas-v3:readme:end -->
