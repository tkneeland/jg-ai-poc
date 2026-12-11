// In-memory server store (docs/poc-notes.md A9). Server-only. Survives hot reloads via globalThis.
import "server-only";
import { buildSeed, clients, technicians } from "./seed";
import type { Email, IntegrationStatus, Metrics, QuietFlag, Snapshot, TimelineEvent, WorkOrder } from "./types";

interface State {
  workOrders: WorkOrder[];
  emails: Email[];
  nextWo: number;
  nextFd: number;
  integrations: IntegrationStatus;
  seenMessageIds: Set<string>; // IMAP message ids already ingested
  sentMessageIds: Set<string>; // SMTP message ids we sent (never ingest our own mail)
  photos: Map<string, { mime: string; data: Buffer }>; // proof-of-service photos, kept out of the polled snapshot
}

const g = globalThis as unknown as { __dispatchDesk?: State };

function emailConfigured() {
  const e = process.env;
  return Boolean(e.EMAIL_USER && e.EMAIL_PASSWORD && e.EMAIL_IMAP_HOST && e.EMAIL_SMTP_HOST);
}

function fresh(): State {
  const seed = buildSeed();
  return {
    workOrders: seed.workOrders,
    emails: seed.emails,
    nextWo: 1045,
    nextFd: 88215,
    seenMessageIds: g.__dispatchDesk?.seenMessageIds ?? new Set(),
    sentMessageIds: g.__dispatchDesk?.sentMessageIds ?? new Set(),
    photos: new Map(),
    integrations: {
      email: emailConfigured()
        ? {
            mode: "live",
            address: process.env.EMAIL_USER,
            imapHost: process.env.EMAIL_IMAP_HOST,
            smtpHost: process.env.EMAIL_SMTP_HOST,
          }
        : { mode: "simulated" },
      ai: { engine: "Claude Code CLI", model: "haiku", calls: 0, available: true },
    },
  };
}

export function state(): State {
  if (!g.__dispatchDesk) g.__dispatchDesk = fresh();
  return g.__dispatchDesk;
}

export function resetState() {
  const keepIntegrations = g.__dispatchDesk?.integrations;
  g.__dispatchDesk = fresh();
  if (keepIntegrations) {
    g.__dispatchDesk.integrations.ai = { ...keepIntegrations.ai };
    g.__dispatchDesk.integrations.email.lastPollAt = keepIntegrations.email.lastPollAt;
    g.__dispatchDesk.integrations.email.lastPollResult = keepIntegrations.email.lastPollResult;
  }
}

export const getClients = () => clients;
export const getClient = (id: string) => clients.find((c) => c.id === id) ?? clients[0];

export function nextIds() {
  const s = state();
  return { id: `WO-${s.nextWo++}`, fieldDeskId: `FD-${s.nextFd++}` };
}

let evt = 0;
export function addEvent(wo: WorkOrder, e: Omit<TimelineEvent, "id" | "at"> & { at?: string }) {
  const at = e.at ?? new Date().toISOString();
  wo.timeline.push({ ...e, id: `ev-${Date.now()}-${evt++}`, at });
  wo.lastActivityAt = at;
}

let em = 0;
export function addEmail(e: Omit<Email, "id">): Email {
  const email = { ...e, id: `m-${Date.now()}-${em++}` };
  state().emails.push(email);
  return email;
}

export function findWorkOrder(id: string) {
  return state().workOrders.find((w) => w.id === id);
}

const QUIET_DAYS = 5; // notes A7

export function quietFlags(now = Date.now()): Record<string, QuietFlag> {
  const out: Record<string, QuietFlag> = {};
  for (const w of state().workOrders) {
    if (w.lane === "completed" || w.processing) continue;
    const days = Math.floor((now - Date.parse(w.lastActivityAt)) / 86_400_000);
    if (days < QUIET_DAYS) continue;
    let reason = `No activity in ${days} days`;
    if (w.lane === "sent" && w.estimate)
      reason = `No client reply to the $${w.estimate.toLocaleString()} estimate in ${days} days`;
    else if (w.lane === "needs_estimate") reason = `Waiting on Marcy's estimate for ${days} days`;
    else if (w.lane === "intake") reason = `Waiting on client details for ${days} days`;
    out[w.id] = { days, reason };
  }
  return out;
}

function metrics(now: number): Metrics {
  const weekAgo = now - 7 * 86_400_000;
  const emailsReadThisWeek = state()
    .workOrders.flatMap((w) => w.timeline)
    .filter((e) => e.kind === "received" && Date.parse(e.at) >= weekAgo).length;
  return { emailsReadThisWeek };
}

export function snapshot(): Snapshot {
  const s = state();
  const now = Date.now();
  const quiet = quietFlags(now);
  return structuredClone({
    workOrders: [...s.workOrders].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
    clients,
    technicians,
    emails: [...s.emails].sort((a, b) => Date.parse(b.sentAt) - Date.parse(a.sentAt)),
    quiet,
    metrics: metrics(now),
    integrations: s.integrations,
    now: new Date(now).toISOString(),
  });
}
