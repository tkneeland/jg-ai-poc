// The ONLY place the app talks to an LLM (grill decision 1).
// Demo: shells out to the local Claude Code CLI (`claude -p`), which runs on the demo machine's Claude login.
// Production: replace `runClaude` with a Claude API call; prompts and JSON contracts stay the same.
import "server-only";
import { spawn } from "node:child_process";
import os from "node:os";
import { state } from "./store";
import type { Client, Urgency, WorkOrder } from "./types";

const MODEL = "haiku";

interface ClaudeResult<T> {
  data: T;
  latencyMs: number;
  costUsd?: number;
}

function runClaude<T>(prompt: string, timeoutMs = 120_000): Promise<ClaudeResult<T>> {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    // Run from a neutral directory so no project instructions are loaded into the call.
    const child = spawn("claude", ["-p", prompt, "--model", MODEL, "--output-format", "json"], {
      cwd: os.tmpdir(),
      env: process.env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let out = "";
    let err = "";
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new Error("Claude CLI timed out"));
    }, timeoutMs);
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("error", (e) => {
      clearTimeout(timer);
      state().integrations.ai.available = false;
      reject(new Error(`Could not start the Claude CLI (${e.message}). Is Claude Code installed and logged in?`));
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      const latencyMs = Date.now() - started;
      try {
        const outer = JSON.parse(out);
        if (outer.is_error) throw new Error(String(outer.result ?? "Claude returned an error"));
        const text: string = String(outer.result ?? "");
        const json = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
        const data = JSON.parse(json) as T;
        const ai = state().integrations.ai;
        ai.calls += 1;
        ai.lastLatencyMs = latencyMs;
        ai.lastCostUsd = typeof outer.total_cost_usd === "number" ? outer.total_cost_usd : undefined;
        ai.available = true;
        resolve({ data, latencyMs, costUsd: ai.lastCostUsd });
      } catch (e) {
        reject(new Error(`Claude CLI failed (exit ${code}): ${(e as Error).message} ${err.slice(0, 200)}`));
      }
    });
  });
}

const ROLE = `You are the automated service coordinator ("Service Desk") for a self-performing commercial facilities-maintenance company in Pennsylvania (refrigeration, HVAC, electrical, kitchen equipment; 24/7; serves national chains across seven states). Write like a competent, friendly human coordinator: short, specific, no fluff, no emoji, no markdown. Sign client emails "Service Desk". Never promise a price you were not given.`;

export interface IntakeResult {
  clientId: string;
  storeNumber: string | null;
  address: string | null;
  city: string | null;
  requesterName: string;
  problem: string;
  summary: string;
  equipment: string | null;
  urgency: Urgency;
  routing: "estimate" | "contracted";
  routingReason: string;
  matchedService: string | null;
  contractedPrice: number | null;
  missingInfo: string | null;
  confidence: "high" | "medium" | "low";
  replySubject: string;
  replyBody: string;
}

export function aiIntake(input: { woId: string; fromName: string; fromEmail: string; subject: string; body: string; clients: Client[] }) {
  const clients = input.clients.map((c) => ({
    id: c.id,
    name: c.name,
    emailDomain: c.contactEmail.split("@")[1],
    nteCap: c.nteCap,
    contractedServices: c.priceBook,
  }));
  const prompt = `${ROLE}

A new client email arrived. Turn it into a work order and draft the reply.

Known clients (match by sender domain, company name, signature or store context; if nothing matches, pick the most plausible client and set confidence "low"):
${JSON.stringify(clients)}

Rules:
- routing "contracted" ONLY if the request clearly matches one of that client's contractedServices AND its price is within that client's nteCap. Otherwise routing "estimate" (non-routine or unknown cost: the estimator Marcy must quote it).
- urgency: "emergency" if equipment is down, product/food safety or comfort at risk, or the client says urgent/today; "high" if degraded but working; else "routine".
- missingInfo: if there is no store number AND no street address, set it to "Store number / location missing"; otherwise null.
- The reply goes to the requester right now, from Service Desk, and must reference work order ${input.woId}.
  - If missingInfo: acknowledge, then ask specifically for the store number or address.
  - Else if routing "contracted": confirm the job is scheduled at the contracted price (state the service name and price) and mention any timing preference they gave.
  - Else: acknowledge receipt, say a technician is being lined up and an estimate will follow shortly. Do not mention internal staff names.
- replySubject: "Re: <original subject> [${input.woId}]".
- summary: max 60 chars, the problem only (no client name, no store number), e.g. "Two reach-in freezer cases not holding temp (28°F)".
- address: the full street address including city, state and ZIP when given (e.g. "2140 Stefko Blvd, Bethlehem, PA"); city: "City, ST".
- equipment: the equipment only, short (e.g. "Reach-in freezer cases (2)"), no store number.
- problem: 1-3 sentences in plain language, written for a dispatcher.

Email:
From: ${input.fromName} <${input.fromEmail}>
Subject: ${input.subject}

${input.body}

Respond with ONLY a JSON object with exactly these keys: clientId, storeNumber, address, city, requesterName, problem, summary, equipment, urgency, routing, routingReason, matchedService, contractedPrice, missingInfo, confidence, replySubject, replyBody.`;
  return runClaude<IntakeResult>(prompt);
}

export interface EstimateResult {
  amount: number;
  note: string;
  clientSubject: string;
  clientBody: string;
}

export function aiEstimateReply(input: { wo: WorkOrder; client: Client; replyText: string }) {
  const { wo, client } = input;
  const prompt = `${ROLE}

Marcy, the company's estimator, replied to an internal estimate request for work order ${wo.id}. Extract her estimate, then draft the email that goes to the client.

Work order: ${client.name} store #${wo.storeNumber || "?"}, ${wo.address || wo.city}. Problem: ${wo.problem}. Requester: ${wo.requesterName}. Client not-to-exceed (NTE) cap: $${wo.nteCap}.

Marcy's reply:
"""${input.replyText}"""

Rules:
- amount: her total estimate in USD as a number (if she gives a range, use the upper bound).
- note: one short line describing what the estimate covers, from her reply.
- The client email confirms the work is going ahead and a technician is being dispatched, and states the estimate and what it covers.
- If amount > ${wo.nteCap}: clearly but politely say it exceeds their $${wo.nteCap} not-to-exceed by the exact overage, that the technician is being dispatched anyway so they are not left waiting, and ask them to reply with approval or a PO for the difference. Never say the job is on hold.
- clientSubject: "Estimate for ${wo.id} · <short problem> at store #${wo.storeNumber || "?"}" and append " (exceeds NTE)" if over cap.

Respond with ONLY a JSON object with exactly these keys: amount, note, clientSubject, clientBody.`;
  return runClaude<EstimateResult>(prompt);
}

export interface FollowUpResult {
  subject: string;
  body: string;
}

export function aiFollowUp(input: { wo: WorkOrder; client: Client; reason: string }) {
  const { wo, client } = input;
  const prompt = `${ROLE}

Draft a short follow-up email to the client for work order ${wo.id}.
Client: ${client.name}, requester ${wo.requesterName}. Store #${wo.storeNumber || "unknown"}. Problem: ${wo.problem}.
${wo.estimate ? `Estimate sent: $${wo.estimate} (NTE cap $${wo.nteCap}${wo.overCapBy ? `, over by $${wo.overCapBy}` : ""}).` : ""}
Why we are following up: ${input.reason}.
If the store location is missing, ask for the store number or address. If an over-cap estimate is unanswered, politely ask for approval or a PO so the invoice is not held up. Keep it to 3-5 sentences.

Respond with ONLY a JSON object with exactly these keys: subject, body.`;
  return runClaude<FollowUpResult>(prompt);
}
