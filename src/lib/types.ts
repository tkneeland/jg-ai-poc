// Shared domain types for Dispatch Desk (the auto-coordinator POC).
// Owner: orchestrator. Workers import these; never redefine them.

export type Lane = "intake" | "needs_estimate" | "sent" | "completed";

export const LANES: { id: Lane; label: string }[] = [
  { id: "intake", label: "Intake" },
  { id: "needs_estimate", label: "Needs estimate" },
  { id: "sent", label: "Sent to Tony & client" },
  { id: "completed", label: "Completed" },
];

export type Urgency = "emergency" | "high" | "routine";

/** Live = really sent/received over the GMX mailbox. Simulated = in-app only. */
export type Channel = "live" | "simulated";

export interface PriceBookItem {
  service: string; // e.g. "Quarterly ice-machine flush"
  price: number; // contracted price, USD
}

export interface Client {
  id: string; // "cvs"
  name: string; // "CVS Pharmacy"
  short: string; // short display name, "CVS"
  color: string; // css color for the client mark
  logo?: string; // /logos/*, the brand's real icon
  logoBleed?: boolean; // icon already has its own square background
  nteCap: number; // not-to-exceed cap per work order, USD
  intakeChannel: "email" | "portal" | "field_desk";
  contactEmail: string; // where client mail normally comes from
  priceBook: PriceBookItem[];
}

export interface Email {
  id: string;
  workOrderId?: string;
  mailbox: "client" | "marcy" | "tony"; // which mailbox this belongs to
  direction: "inbound" | "outbound";
  channel: Channel;
  from: string;
  to: string;
  subject: string;
  body: string; // plain text
  sentAt: string; // ISO
  messageId?: string; // SMTP message id when live
  read?: boolean; // for Marcy/Tony inbox unread markers
  kind?:
    | "client_request"
    | "acknowledgment"
    | "estimate_request"
    | "estimate_reply"
    | "client_estimate"
    | "client_confirmation"
    | "dispatch"
    | "follow_up";
}

export type TimelineKind =
  | "received"
  | "ai_extracted"
  | "filed_field_desk"
  | "ack_sent"
  | "estimate_requested"
  | "estimate_received"
  | "client_email_sent"
  | "forwarded_tony"
  | "no_estimate_needed"
  | "follow_up_sent"
  | "completed"
  | "proof_submitted"
  | "invoiced"
  | "assigned"
  | "error";

export interface TimelineEvent {
  id: string;
  at: string; // ISO
  kind: TimelineKind;
  title: string; // "Acknowledgment sent to facilities@cvs.com"
  detail?: string;
  channel?: Channel; // when the event sent/received an email
  messageId?: string;
}

export interface AiExtraction {
  model: string; // "claude-haiku via Claude Code CLI"
  latencyMs: number;
  costUsd?: number; // API-equivalent cost reported by the CLI
  summary: string; // one-line problem summary
  equipment?: string;
  routing: "estimate" | "contracted";
  routingReason: string; // "Non-routine refrigeration repair; likely exceeds $2,000 cap"
  matchedService?: string; // price-book item when contracted
  confidence: "high" | "medium" | "low";
}

export interface WorkOrder {
  id: string; // "WO-1042"
  fieldDeskId: string; // "FD-88213" (simulated Field Desk record)
  clientId: string;
  storeNumber: string; // "4471"
  address: string; // "1210 Hamilton St, Allentown, PA 18102"
  city: string; // "Allentown, PA"
  requesterName: string;
  requesterEmail: string;
  subject: string;
  problem: string; // full problem description
  urgency: Urgency;
  lane: Lane;
  nteCap: number;
  estimate?: number; // from Marcy, or contracted price
  estimateNote?: string;
  overCapBy?: number; // estimate - cap when positive
  createdAt: string; // ISO
  lastActivityAt: string; // ISO; drives the going-quiet flag
  completedAt?: string;
  source: Channel; // live = came in through the real inbox
  ai?: AiExtraction;
  timeline: TimelineEvent[];
  processing?: string; // non-empty while an AI step runs: "Claude is reading the email…"
  /** Set when Claude could not get a required detail (e.g. store number). The job stays in Intake
   *  and the acknowledgment asks the client for it. */
  needsInfo?: string; // "Store number / location missing"
  /** Proof of service from the technician app (stretch S1). */
  proof?: Proof;
  /** Technician Tony assigned (A36). Unset while the job waits on Tony. */
  techId?: string;
  assignedAt?: string; // ISO
  /** Invoice and payment status, from QuickBooks in production; simulated here (A32). */
  invoice?: Invoice;
}

export interface Invoice {
  amount: number;
  sentAt: string; // ISO
  paidAt?: string; // ISO; unset while unpaid
}

export interface ProofPhoto {
  id: string; // served at /proof/<id>
  stage: "before" | "after";
  takenAt: string; // ISO
}

export interface Proof {
  techName: string;
  notes: string;
  photos: ProofPhoto[];
  submittedAt: string; // ISO
}

/** Derived, computed on read. */
export interface QuietFlag {
  days: number;
  reason: string; // "No client reply to the $3,950 estimate in 6 days"
}

export interface IntegrationStatus {
  email: {
    mode: Channel;
    address?: string;
    imapHost?: string;
    smtpHost?: string;
    lastPollAt?: string;
    lastPollResult?: string; // "2 new emails" / "No new mail" / error text
  };
  ai: {
    engine: string; // "Claude Code CLI"
    model: string; // "haiku"
    lastLatencyMs?: number;
    lastCostUsd?: number;
    calls: number;
    available: boolean;
  };
}

export interface Metrics {
  emailsReadThisWeek: number; // client emails Claude read in the last 7 days (requests + replies)
}

export interface Technician {
  id: string;
  name: string;
  phone: string; // fictional 555-01xx
  area: string; // home territory, e.g. "Philadelphia"
}

export interface Snapshot {
  workOrders: WorkOrder[];
  clients: Client[];
  technicians: Technician[];
  emails: Email[];
  quiet: Record<string, QuietFlag>; // workOrderId -> flag
  metrics: Metrics;
  integrations: IntegrationStatus;
  now: string;
}
