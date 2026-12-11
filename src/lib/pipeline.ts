// The auto-coordinator: the four automated steps agreed on the discovery call.
// 1 intake → 2 estimate request to Marcy → 3 client reply (with over-cap warning) → 4 forward to Tony.
import "server-only";
import { aiEstimateReply, aiFollowUp, aiIntake } from "./ai";
import { emailConfigured, fetchNewEmails, sendLiveEmail, serviceDeskAddress } from "./email";
import { addEmail, addEvent, findWorkOrder, getClient, getClients, nextIds, quietFlags, state } from "./store";
import { DEFAULT_CLIENT_ID } from "./seed";
import type { Channel, Client, WorkOrder } from "./types";

const AUTOMATION = "Dispatch Desk <automation@dispatchdesk.local>";
const MARCY = "Marcy Kowalski <marcy@company.local>";
const TONY = "Tony Russo <tony@company.local>";
const BOOT = new Date(Date.now() - 30 * 60_000); // only ingest mail from 30 min before boot onward

const desk = () => `Service Desk <${serviceDeskAddress()}>`;
const fmt = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

/** Send a client-facing email: really (SMTP) when the work order came in through the live inbox, otherwise simulated. */
async function sendToClient(wo: WorkOrder, subject: string, body: string, kind: "acknowledgment" | "client_estimate" | "client_confirmation" | "follow_up") {
  const live = wo.source === "live" && emailConfigured();
  let messageId: string | undefined;
  if (live) {
    const original = state().emails.find((e) => e.workOrderId === wo.id && e.kind === "client_request");
    messageId = await sendLiveEmail({ to: wo.requesterEmail, subject, text: body, inReplyTo: original?.messageId });
    state().sentMessageIds.add(messageId);
  }
  const channel: Channel = live ? "live" : "simulated";
  addEmail({
    workOrderId: wo.id,
    mailbox: "client",
    direction: "outbound",
    channel,
    from: desk(),
    to: `${wo.requesterName} <${wo.requesterEmail}>`,
    subject,
    body,
    sentAt: new Date().toISOString(),
    messageId,
    kind,
  });
  return { channel, messageId };
}

function requestEstimate(wo: WorkOrder, client: Client) {
  const over = wo.ai?.routingReason ?? "";
  addEmail({
    workOrderId: wo.id,
    mailbox: "marcy",
    direction: "inbound",
    channel: "simulated",
    from: AUTOMATION,
    to: MARCY,
    subject: `Estimate needed: ${wo.id} · ${client.short} #${wo.storeNumber} · ${wo.ai?.equipment ?? wo.ai?.summary ?? "repair"}`,
    body: `Hi Marcy,\n\n${client.name} store #${wo.storeNumber} (${wo.address || wo.city}) reports: ${wo.problem}\nUrgency: ${cap(wo.urgency)}.\n\n${client.name}'s not-to-exceed cap is ${fmt(wo.nteCap)}.\n\nReply with your estimate (amount plus a short note) and I'll send it to the client and forward the job to Tony.\n\nDispatch Desk`,
    sentAt: new Date().toISOString(),
    read: false,
    kind: "estimate_request",
  });
  addEvent(wo, { kind: "estimate_requested", title: "Estimate requested from Marcy", detail: over, channel: "simulated" });
}

function forwardToTony(wo: WorkOrder, client: Client) {
  const priceLine = wo.ai?.routing === "contracted" && wo.estimate !== undefined
    ? `Price: ${fmt(wo.estimate)} contracted (NTE cap ${fmt(wo.nteCap)})`
    : `Estimate: ${fmt(wo.estimate ?? 0)} (NTE cap ${fmt(wo.nteCap)}${wo.overCapBy ? `, over by ${fmt(wo.overCapBy)}; client notified` : ""})`;
  addEmail({
    workOrderId: wo.id,
    mailbox: "tony",
    direction: "inbound",
    channel: "simulated",
    from: AUTOMATION,
    to: TONY,
    subject: `Dispatch: ${wo.id} · ${client.short} #${wo.storeNumber} ${wo.city.split(",")[0]} · ${wo.ai?.summary ?? wo.subject}`,
    body: `Tony,\n\nNew job ready to dispatch.\n\nClient: ${client.name} #${wo.storeNumber}\nLocation: ${wo.address || wo.city}\nProblem: ${wo.problem}\nUrgency: ${cap(wo.urgency)}\n${priceLine}\nOn-site contact: ${wo.requesterName}, ${wo.requesterEmail}\n\nDispatch Desk`,
    sentAt: new Date().toISOString(),
    read: false,
    kind: "dispatch",
  });
  addEvent(wo, { kind: "forwarded_tony", title: "Forwarded to Tony for dispatch", channel: "simulated" });
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function fail(wo: WorkOrder, err: unknown) {
  const msg = (err as Error).message ?? String(err);
  wo.processing = undefined;
  addEvent(wo, { kind: "error", title: "Automation stopped. Needs a person", detail: msg.slice(0, 240) });
  if (wo.lane === "intake") wo.needsInfo = "Automation error: review this email manually";
}

/** Step 1: intake. Creates the work order immediately, then Claude reads the email in the background. Returns the WO id. */
export function ingestEmail(input: { fromName: string; fromEmail: string; subject: string; body: string; channel: Channel; messageId?: string }): string {
  const { id, fieldDeskId } = nextIds();
  const domain = input.fromEmail.split("@")[1]?.toLowerCase() ?? "";
  const guess = getClients().find((c) => c.contactEmail.split("@")[1] === domain) ?? getClient(DEFAULT_CLIENT_ID);
  const now = new Date().toISOString();
  const wo: WorkOrder = {
    id,
    fieldDeskId,
    clientId: guess.id,
    storeNumber: "",
    address: "",
    city: "Reading email…",
    requesterName: input.fromName,
    requesterEmail: input.fromEmail,
    subject: input.subject,
    problem: input.body.slice(0, 400),
    urgency: "routine",
    lane: "intake",
    nteCap: guess.nteCap,
    createdAt: now,
    lastActivityAt: now,
    source: input.channel,
    timeline: [],
    processing: "Claude is reading the email…",
  };
  state().workOrders.push(wo);
  addEmail({
    workOrderId: id,
    mailbox: "client",
    direction: "inbound",
    channel: input.channel,
    from: `${input.fromName} <${input.fromEmail}>`,
    to: desk(),
    subject: input.subject,
    body: input.body,
    sentAt: now,
    messageId: input.messageId,
    kind: "client_request",
  });
  addEvent(wo, { kind: "received", title: `Email received from ${input.fromEmail}`, channel: input.channel, messageId: input.messageId, at: now });
  void runIntake(wo, input);
  return id;
}

async function runIntake(wo: WorkOrder, input: { fromName: string; fromEmail: string; subject: string; body: string }) {
  try {
    const { data: r, latencyMs, costUsd } = await aiIntake({ woId: wo.id, ...input, clients: getClients() });
    const client = getClients().find((c) => c.id === r.clientId) ?? getClient(wo.clientId);
    Object.assign(wo, {
      clientId: client.id,
      nteCap: client.nteCap,
      storeNumber: r.storeNumber ?? "",
      address: r.address ?? "",
      city: r.city ?? (r.address ? r.address.split(",").slice(-2).join(",").trim() : "Location unknown"),
      requesterName: r.requesterName || wo.requesterName,
      problem: r.problem || wo.problem,
      urgency: r.urgency ?? "routine",
      needsInfo: r.missingInfo ?? undefined,
    });
    wo.ai = {
      model: "claude-haiku via Claude Code CLI",
      latencyMs,
      costUsd,
      summary: r.summary,
      equipment: r.equipment ?? undefined,
      routing: r.routing === "contracted" ? "contracted" : "estimate",
      routingReason: r.routingReason,
      matchedService: r.matchedService ?? undefined,
      confidence: r.confidence ?? "medium",
    };
    addEvent(wo, {
      kind: "ai_extracted",
      title: "Claude extracted the work order",
      detail: [wo.storeNumber ? `Store #${wo.storeNumber}` : "No store number", r.equipment, r.urgency].filter(Boolean).join(" · "),
    });
    if (!wo.timeline.some((e) => e.kind === "filed_field_desk"))
      addEvent(wo, { kind: "filed_field_desk", title: `Filed in Field Desk as ${wo.fieldDeskId}`, channel: "simulated" });

    wo.processing = "Sending acknowledgment…";
    if (wo.needsInfo) {
      const sent = await sendToClient(wo, r.replySubject, r.replyBody, "acknowledgment");
      addEvent(wo, { kind: "ack_sent", title: `Acknowledgment sent to ${wo.requesterName}, asking which store`, channel: sent.channel, messageId: sent.messageId });
    } else if (wo.ai.routing === "contracted" && r.contractedPrice != null && r.contractedPrice <= client.nteCap) {
      wo.estimate = r.contractedPrice;
      wo.estimateNote = `Contracted price: ${r.matchedService}`;
      addEvent(wo, { kind: "no_estimate_needed", title: "No estimate needed", detail: `Contracted price ${fmt(r.contractedPrice)} within ${fmt(client.nteCap)} cap` });
      const sent = await sendToClient(wo, r.replySubject, r.replyBody, "client_confirmation");
      addEvent(wo, { kind: "client_email_sent", title: `Confirmation sent to ${wo.requesterName}`, channel: sent.channel, messageId: sent.messageId });
      forwardToTony(wo, client);
      wo.lane = "sent";
    } else {
      wo.ai.routing = "estimate";
      const sent = await sendToClient(wo, r.replySubject, r.replyBody, "acknowledgment");
      addEvent(wo, { kind: "ack_sent", title: `Acknowledgment sent to ${wo.requesterName}`, channel: sent.channel, messageId: sent.messageId });
      requestEstimate(wo, client);
      wo.lane = "needs_estimate";
    }
    wo.processing = undefined;
  } catch (e) {
    fail(wo, e);
  }
}

/** A client replied to one of our emails ([WO-####] in the subject). Attach it; if we were waiting on details, re-read. */
function attachClientReply(wo: WorkOrder, m: { fromName: string; fromEmail: string; subject: string; body: string; messageId: string }) {
  addEmail({
    workOrderId: wo.id,
    mailbox: "client",
    direction: "inbound",
    channel: "live",
    from: `${m.fromName} <${m.fromEmail}>`,
    to: desk(),
    subject: m.subject,
    body: m.body,
    sentAt: new Date().toISOString(),
    messageId: m.messageId,
    kind: "client_request",
  });
  addEvent(wo, { kind: "received", title: `Client replied: ${m.fromEmail}`, channel: "live", messageId: m.messageId });
  if (wo.needsInfo && wo.lane === "intake") {
    wo.processing = "Claude is reading the client's reply…";
    wo.needsInfo = undefined;
    const original = state().emails.find((e) => e.workOrderId === wo.id && e.kind === "client_request");
    void runIntake(wo, {
      fromName: m.fromName,
      fromEmail: m.fromEmail,
      subject: wo.subject,
      body: `${original?.body ?? wo.problem}\n\nFollow-up from the client:\n${m.body}`,
    });
  }
}

export async function checkInboxNow(): Promise<{ newCount: number; workOrderIds: string[]; message: string }> {
  const s = state();
  if (!emailConfigured()) return { newCount: 0, workOrderIds: [], message: "Client email is simulated. Add credentials to .env.local to go live." };
  try {
    const mails = await fetchNewEmails(BOOT, s.sentMessageIds);
    const ids: string[] = [];
    for (const m of mails) {
      if (s.seenMessageIds.has(m.messageId)) continue;
      s.seenMessageIds.add(m.messageId);
      const ref = m.subject.match(/\[(WO-\d+)\]/)?.[1];
      const existing = ref ? findWorkOrder(ref) : undefined;
      if (existing) {
        attachClientReply(existing, m);
        ids.push(existing.id);
      } else {
        ids.push(ingestEmail({ ...m, channel: "live" }));
      }
    }
    const message = mails.length ? `${mails.length} new email${mails.length > 1 ? "s" : ""} from the live inbox` : "No new mail";
    s.integrations.email.lastPollAt = new Date().toISOString();
    s.integrations.email.lastPollResult = message;
    return { newCount: ids.length, workOrderIds: ids, message };
  } catch (e) {
    const err = e as Error & { responseText?: string; serverResponseCode?: string };
    console.error("[inbox] check failed", err.message, err.responseText ?? "", err.serverResponseCode ?? "", err.stack?.split("\n").slice(0, 4).join(" | "));
    const message = `Inbox check failed: ${err.responseText || err.message}`;
    s.integrations.email.lastPollAt = new Date().toISOString();
    s.integrations.email.lastPollResult = message;
    return { newCount: 0, workOrderIds: [], message };
  }
}

/** Steps 2→3→4: Marcy's reply becomes the client estimate (with over-cap warning) and Tony's dispatch. */
export function processEstimateReply(emailId: string, replyText: string): { ok: boolean; workOrderId?: string; error?: string } {
  const req = state().emails.find((e) => e.id === emailId);
  const wo = req?.workOrderId ? findWorkOrder(req.workOrderId) : undefined;
  if (!req || !wo) return { ok: false, error: "Estimate request not found" };
  if (wo.lane !== "needs_estimate") return { ok: false, error: `${wo.id} already has an estimate` };
  if (!replyText.trim()) return { ok: false, error: "Write an estimate first" };
  req.read = true;
  addEmail({
    workOrderId: wo.id,
    mailbox: "marcy",
    direction: "outbound",
    channel: "simulated",
    from: MARCY,
    to: AUTOMATION,
    subject: `Re: ${req.subject}`,
    body: replyText.trim(),
    sentAt: new Date().toISOString(),
    read: true,
    kind: "estimate_reply",
  });
  wo.processing = "Claude is reading Marcy's reply…";
  void (async () => {
    try {
      const client = getClient(wo.clientId);
      const { data } = await aiEstimateReply({ wo, client, replyText });
      const amount = Number(data.amount);
      if (!Number.isFinite(amount) || amount <= 0) throw new Error("Couldn't find a dollar amount in Marcy's reply");
      wo.estimate = amount;
      wo.estimateNote = data.note;
      wo.overCapBy = amount > wo.nteCap ? amount - wo.nteCap : undefined;
      addEvent(wo, {
        kind: "estimate_received",
        title: `Marcy estimated ${fmt(amount)}`,
        detail: wo.overCapBy ? `Over the ${fmt(wo.nteCap)} cap by ${fmt(wo.overCapBy)}` : `Within the ${fmt(wo.nteCap)} cap`,
      });
      wo.processing = "Sending estimate to the client…";
      const sent = await sendToClient(wo, data.clientSubject, data.clientBody, "client_estimate");
      addEvent(wo, {
        kind: "client_email_sent",
        title: wo.overCapBy ? `Estimate + over-cap warning sent to ${wo.requesterName}` : `Estimate + confirmation sent to ${wo.requesterName}`,
        channel: sent.channel,
        messageId: sent.messageId,
      });
      forwardToTony(wo, client);
      wo.lane = "sent";
      wo.processing = undefined;
    } catch (e) {
      fail(wo, e);
    }
  })();
  return { ok: true, workOrderId: wo.id };
}

/** Going-quiet follow-up, or a nudge for missing details. */
export function sendFollowUpFor(workOrderId: string): { ok: boolean; error?: string } {
  const wo = findWorkOrder(workOrderId);
  if (!wo) return { ok: false, error: "Work order not found" };
  if (wo.processing) return { ok: false, error: "Already working on this job" };
  const flag = quietFlags()[wo.id];
  const reason = wo.needsInfo ? `We still need the store number or address (${wo.needsInfo})` : flag?.reason ?? "Checking in on this job";
  wo.processing = "Claude is drafting a follow-up…";
  void (async () => {
    try {
      const { data } = await aiFollowUp({ wo, client: getClient(wo.clientId), reason });
      const sent = await sendToClient(wo, data.subject, data.body, "follow_up");
      addEvent(wo, { kind: "follow_up_sent", title: `Follow-up sent to ${wo.requesterName}`, detail: reason, channel: sent.channel, messageId: sent.messageId });
      wo.processing = undefined;
    } catch (e) {
      fail(wo, e);
    }
  })();
  return { ok: true };
}
