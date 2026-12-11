"use client";
// Marcy's side of an "Estimate needed" email (F5): her reply in the thread, the composer, and the outcome.
import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { CheckIcon, Loader2Icon } from "lucide-react";
import { submitEstimateReply } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { money, parseAddress, stamp } from "@/lib/format";
import type { Email, Snapshot, WorkOrder } from "@/lib/types";

/** Two realistic replies for the seeded jobs; a cap-based pair for anything else. */
function exampleReplies(wo: WorkOrder): string[] {
  const known: Record<string, string[]> = {
    "WO-1041": [
      "Two compressors, about $4,800 parts and labor. Both cases need them, they're original to the store.",
      "Condenser fan motors on both cases plus a refrigerant top-off, $1,850 total.",
    ],
    "WO-1043": [
      "New door gasket and latch assembly, $640 parts and labor.",
      "Gasket, hinge and strike plate all need replacing, about $1,450 with the after-hours trip.",
    ],
  };
  if (known[wo.id]) return known[wo.id];
  const what = wo.ai?.equipment ?? "the repair";
  const under = Math.round((wo.nteCap * 0.7) / 10) * 10;
  const over = Math.round((wo.nteCap * 1.6) / 50) * 50;
  return [
    `Should be a straightforward fix on ${what}, ${money(under)} parts and labor.`,
    `${what.charAt(0).toUpperCase()}${what.slice(1)} needs major parts, about ${money(over)} all in.`,
  ];
}

export function EstimateThread({ email, wo, snap }: { email: Email; wo: WorkOrder; snap: Snapshot }) {
  const [text, setText] = useState("");
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const replies = snap.emails
    .filter((e) => e.kind === "estimate_reply" && e.workOrderId === wo.id)
    .sort((a, b) => Date.parse(a.sentAt) - Date.parse(b.sentAt));

  const handled = wo.lane !== "needs_estimate";
  const working = !handled && (Boolean(wo.processing) || sending || submitted !== null);

  const send = async () => {
    const body = text.trim();
    if (!body) return;
    setSending(true);
    setSubmitted(body);
    toast("Claude is reading Marcy's reply…");
    try {
      const r = await submitEstimateReply(email.id, body);
      if (!r.ok) {
        setSubmitted(null);
        toast.error(r.error ? `Reply not processed: ${r.error}` : "Reply not processed");
      } else {
        setText("");
      }
    } catch {
      setSubmitted(null);
      toast.error("Reply not processed: the server didn't respond");
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="flex flex-col gap-3 border-t pt-4">
      {replies.map((r) => (
        <SentReply key={r.id} from={parseAddress(r.from).name} at={r.sentAt} body={r.body} />
      ))}
      {replies.length === 0 && submitted && !handled ? (
        <SentReply from="Marcy Kowalski" body={submitted} />
      ) : null}

      {handled ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-success-soft px-3 py-2.5 text-[13px] text-success">
          <CheckIcon className="size-4 shrink-0" />
          <span className="font-medium">
            Replied · {wo.estimate !== undefined ? `${money(wo.estimate)} estimate` : "Estimate"} sent to client and
            forwarded to Tony
          </span>
          <Link href={`/work-orders/${wo.id}`} className="ml-auto font-medium underline-offset-4 hover:underline">
            Open {wo.id}
          </Link>
        </div>
      ) : working ? (
        <div className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2.5 text-[13px]">
          <Loader2Icon className="size-4 shrink-0 animate-spin text-primary" />
          <span>{wo.processing || "Claude is reading Marcy's reply…"}</span>
          <span className="ml-auto text-xs text-muted-foreground">
            Pulling the amount, drafting the client estimate and Tony&apos;s dispatch
          </span>
        </div>
      ) : (
        <div className="flex flex-col gap-2 rounded-lg border bg-card p-3">
          <label htmlFor={`reply-${email.id}`} className="text-[13px] font-medium">
            Reply to Dispatch Desk
          </label>
          <Textarea
            id={`reply-${email.id}`}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) void send();
            }}
            placeholder="e.g. Two compressors, about $4,800 parts and labor"
            rows={3}
            className="min-h-20 bg-background text-sm"
          />
          <div className="flex flex-wrap gap-1.5">
            {exampleReplies(wo).map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setText(ex)}
                className="max-w-full truncate rounded-md border border-dashed border-input px-2 py-1 text-left text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:bg-accent hover:text-accent-foreground"
                title={ex}
              >
                {ex}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-xs text-muted-foreground">
              Write it like a normal email. Claude pulls out the amount.
            </span>
            <Button onClick={() => void send()} disabled={!text.trim() || sending}>
              Send reply
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}

function SentReply({ from, at, body }: { from: string; at?: string; body: string }) {
  return (
    <div className="rounded-lg border-l-2 border-primary/40 bg-muted/60 px-3 py-2.5">
      <div className="mb-1 flex items-baseline gap-2 text-[13px]">
        <span className="font-medium">{from}</span>
        <span className="text-xs text-muted-foreground">replied</span>
        {at ? <time className="ml-auto text-xs text-muted-foreground tabular">{stamp(at)}</time> : null}
      </div>
      <p className="whitespace-pre-wrap text-sm leading-relaxed">{body}</p>
    </div>
  );
}
