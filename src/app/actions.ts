"use server";
// Server actions: the only interface screens use to read and change data.
// Long AI steps run in the background; screens poll getSnapshot() (useSnapshot hook) to watch cards move.
import { revalidatePath } from "next/cache";
import { findWorkOrder, resetState, snapshot, state, addEvent } from "@/lib/store";
import { checkInboxNow, ingestEmail, processEstimateReply, sendFollowUpFor } from "@/lib/pipeline";
import type { Snapshot } from "@/lib/types";
import { technicians } from "@/lib/seed";

export async function getSnapshot(): Promise<Snapshot> {
  return snapshot();
}

/** Poll the real GMX inbox (live mode). Returns quickly; new work orders appear in Intake and process in the background. */
export async function checkInbox(): Promise<{ newCount: number; workOrderIds: string[]; message: string }> {
  const r = await checkInboxNow();
  revalidatePath("/", "layout");
  return r;
}

/** Simulated client email (F3). Creates the work order immediately (lane "intake", processing set) and runs Claude in the background. */
export async function simulateClientEmail(input: {
  fromName: string;
  fromEmail: string;
  subject: string;
  body: string;
}): Promise<{ workOrderId: string }> {
  const id = ingestEmail({ ...input, channel: "simulated" });
  revalidatePath("/", "layout");
  return { workOrderId: id };
}

/** Marcy replies to an "Estimate needed" email (F5). Runs Claude in the background; the card moves to "sent" when done. */
export async function submitEstimateReply(emailId: string, replyText: string): Promise<{ ok: boolean; workOrderId?: string; error?: string }> {
  const r = processEstimateReply(emailId, replyText);
  revalidatePath("/", "layout");
  return r;
}

/** Going-quiet follow-up, or a nudge for missing details (F9). Background; clears the flag when sent. */
export async function sendFollowUp(workOrderId: string): Promise<{ ok: boolean; error?: string }> {
  const r = sendFollowUpFor(workOrderId);
  revalidatePath("/", "layout");
  return r;
}

/** Tony assigns (or reassigns) a technician to a dispatched job (A36). */
export async function assignTech(workOrderId: string, techId: string): Promise<{ ok: boolean }> {
  const wo = findWorkOrder(workOrderId);
  const tech = technicians.find((t) => t.id === techId);
  if (!wo || !tech || wo.lane !== "sent") return { ok: false };
  const re = Boolean(wo.techId);
  wo.techId = tech.id;
  wo.assignedAt = new Date().toISOString();
  addEvent(wo, { kind: "assigned", title: `Tony ${re ? "reassigned" : "assigned"} ${tech.name}`, detail: tech.phone });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function markCompleted(workOrderId: string): Promise<{ ok: boolean }> {
  const wo = findWorkOrder(workOrderId);
  if (!wo) return { ok: false };
  wo.lane = "completed";
  wo.completedAt = new Date().toISOString();
  addEvent(wo, { kind: "completed", title: "Marked completed" });
  invoiceOnClose(wo);
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Technician app (stretch S1): attach before/after photos and notes, then close the job. */
export async function submitProof(
  workOrderId: string,
  input: { techName: string; notes: string; photos: { stage: "before" | "after"; dataUrl: string }[] },
): Promise<{ ok: boolean; error?: string }> {
  const wo = findWorkOrder(workOrderId);
  if (!wo) return { ok: false, error: "Work order not found" };
  const before = input.photos.filter((p) => p.stage === "before").length;
  const after = input.photos.filter((p) => p.stage === "after").length;
  if (!before || !after) return { ok: false, error: "Add at least one before and one after photo" };
  if (!input.notes.trim()) return { ok: false, error: "Add a note on the work done" };
  const now = new Date().toISOString();
  const photos = input.photos.map((p, i) => {
    const m = /^data:(image\/[a-z+]+);base64,(.+)$/.exec(p.dataUrl);
    const id = `${wo.id}-${Date.now().toString(36)}-${i}`;
    if (m) state().photos.set(id, { mime: m[1], data: Buffer.from(m[2], "base64") });
    return { id, stage: p.stage, takenAt: now };
  });
  wo.proof = { techName: input.techName, notes: input.notes.trim(), photos, submittedAt: now };
  addEvent(wo, {
    kind: "proof_submitted",
    title: `Proof of service from ${input.techName}`,
    detail: `${before} before · ${after} after · "${input.notes.trim().slice(0, 90)}${input.notes.trim().length > 90 ? "…" : ""}"`,
  });
  wo.lane = "completed";
  wo.completedAt = now;
  addEvent(wo, { kind: "completed", title: "Completed with proof of service" });
  invoiceOnClose(wo);
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Simulated QuickBooks: the invoice goes out when the job closes, on net-30 terms (A32). */
function invoiceOnClose(wo: NonNullable<ReturnType<typeof findWorkOrder>>) {
  const amount = wo.estimate ?? 0;
  wo.invoice = { amount, sentAt: new Date().toISOString() };
  addEvent(wo, { kind: "invoiced", title: `Invoice sent from QuickBooks · ${usd(amount)}`, detail: "Simulated · net 30" });
}

const usd = (n: number) => `$${n.toLocaleString("en-US")}`;

export async function markEmailRead(emailId: string): Promise<void> {
  const e = state().emails.find((x) => x.id === emailId);
  if (e) e.read = true;
}

export async function resetDemo(): Promise<void> {
  resetState();
  revalidatePath("/", "layout");
}
