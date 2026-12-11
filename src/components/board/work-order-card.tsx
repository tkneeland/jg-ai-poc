"use client";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { LoaderCircle } from "lucide-react";
import type { Client, QuietFlag, WorkOrder } from "@/lib/types";
import { ago, money } from "@/lib/format";
import { isOverdue, unpaidDays } from "@/lib/billing";
import { ChannelBadge, ClientMark, ProofBadge, UrgencyBadge } from "@/components/dd/badges";

const UNKNOWN_CLIENT: Client = {
  id: "unknown",
  name: "Unmatched sender",
  short: "?",
  color: "var(--neutral)",
  nteCap: 0,
  intakeChannel: "email",
  contactEmail: "",
  priceBook: [],
};

// Urgency reads from the card's left edge; routine jobs get none. Completed jobs: see `edge` below.
const stripe = { emergency: "bg-danger", high: "bg-warning", routine: "" } as const;

export function WorkOrderCard({
  wo,
  client,
  quiet,
  focus,
}: {
  wo: WorkOrder;
  client?: Client;
  quiet?: QuietFlag;
  focus?: "on" | "off"; // set while a "Needs a human" filter is active
}) {
  const c = client ?? UNKNOWN_CLIENT;
  const location = [wo.storeNumber ? `#${wo.storeNumber}` : null, wo.city || null].filter(Boolean).join(" · ");
  const overBy = wo.overCapBy ?? 0;
  const summary = wo.ai?.summary ?? wo.subject;
  // Once completed, urgency is history. What's left to flag: no proof photos, or not paid past terms.
  const done = wo.lane === "completed";
  const overdue = isOverdue(wo);
  const edge = done ? (wo.proof && !overdue ? "" : "bg-danger") : stripe[wo.urgency];
  return (
    <Link
      href={`/work-orders/${wo.id}`}
      className={cn(
        "relative block overflow-hidden rounded-lg border bg-card p-3 text-card-foreground shadow-xs transition-[opacity,box-shadow,border-color,transform] duration-300 outline-none",
        "hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-md focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40",
        wo.processing && "working border-primary/40",
        focus === "on" && "border-primary shadow-lg ring-2 ring-primary/50",
        focus === "off" && "opacity-30 saturate-50 hover:opacity-80",
      )}
    >
      {edge ? <span className={cn("absolute inset-y-0 left-0 w-[3px]", edge)} aria-hidden /> : null}
      <div className="flex items-start gap-2.5">
        <ClientMark client={c} size="sm" />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <span className="truncate text-sm font-medium">{c.name}</span>
            <time
              dateTime={wo.lastActivityAt || wo.createdAt}
              suppressHydrationWarning
              className="ml-auto shrink-0 text-xs text-muted-foreground tabular"
            >
              {ago(wo.lastActivityAt || wo.createdAt)}
            </time>
          </div>
          <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
            <span className="truncate">{location || "Location pending"}</span>
            {wo.source === "live" ? <ChannelBadge channel="live" label="Live" className="ml-auto" /> : null}
          </div>
        </div>
      </div>

      <p className="mt-2 line-clamp-2 text-sm leading-snug" title={summary}>
        {summary}
      </p>

      <dl className="mt-2.5 flex items-center gap-3 text-xs text-muted-foreground tabular">
        <div className="flex gap-1">
          <dt>Cap</dt>
          <dd className="text-foreground">{money(wo.nteCap)}</dd>
        </div>
        <div className="flex gap-1">
          <dt>Est.</dt>
          <dd className={overBy > 0 ? "font-medium text-danger" : "text-foreground"}>
            {money(wo.estimate)}
            {overBy > 0 ? <span className="ml-1">(+{money(overBy)})</span> : null}
          </dd>
        </div>
        <span className="ml-auto shrink-0 whitespace-nowrap font-mono text-[11px]">{wo.id}</span>
      </dl>

      {done || wo.urgency !== "routine" ? (
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
          {done ? <ProofBadge has={Boolean(wo.proof)} /> : <UrgencyBadge urgency={wo.urgency} />}
          {overdue ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-danger">
              <span className="size-1.5 rounded-full bg-current" aria-hidden />
              Not paid · {unpaidDays(wo)} days
            </span>
          ) : null}
        </div>
      ) : null}

      {quiet || wo.needsInfo ? (
        <div className="mt-2 space-y-1 border-t pt-2 text-xs leading-snug text-warning">
          {quiet ? <p>{quiet.reason}</p> : null}
          {wo.needsInfo ? <p>{wo.needsInfo}</p> : null}
        </div>
      ) : null}

      {wo.processing ? (
        <div className="mt-2 flex items-center gap-1.5 border-t pt-2 text-xs text-muted-foreground" role="status">
          <LoaderCircle className="size-3.5 shrink-0 animate-spin text-primary" aria-hidden />
          <span className="truncate">{wo.processing}</span>
        </div>
      ) : null}
    </Link>
  );
}
