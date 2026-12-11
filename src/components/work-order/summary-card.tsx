"use client";
import type { ReactNode } from "react";
import { CircleAlert, Clock, LoaderCircle, TriangleAlert } from "lucide-react";
import { Card } from "@/components/ui/card";
import { ChannelBadge, ClientMark, UrgencyBadge } from "@/components/dd/badges";
import { ago, money, stamp } from "@/lib/format";
import { cn } from "@/lib/utils";
import { PAYMENT_TERMS_DAYS, isOverdue, unpaidDays } from "@/lib/billing";
import { LANES, type Client, type Lane, type QuietFlag, type WorkOrder } from "@/lib/types";
import { FollowUpButton } from "./actions";

const laneText: Record<Lane, string> = {
  intake: "text-foreground",
  needs_estimate: "text-accent-foreground",
  sent: "text-accent-foreground",
  completed: "text-success",
};

export function LaneStatus({ lane }: { lane: Lane }) {
  const label = LANES.find((l) => l.id === lane)?.label ?? lane;
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs font-semibold", laneText[lane])}>
      <span className="size-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}

export function SummaryCard({
  wo,
  client,
  quiet,
  onDone,
}: {
  wo: WorkOrder;
  client?: Client;
  quiet?: QuietFlag;
  onDone: () => unknown;
}) {
  const open = wo.lane !== "completed";
  const over = (wo.overCapBy ?? 0) > 0;

  return (
    <Card size="sm" className="gap-0 py-0">
      <div className="flex flex-col gap-2 px-3 pt-3 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <LaneStatus lane={wo.lane} />
          <UrgencyBadge urgency={wo.urgency} />
          <ChannelBadge channel={wo.source} label={wo.source === "live" ? "Live · came in via GMX" : "Simulated intake"} />
          <span className="w-full text-xs text-muted-foreground sm:ml-auto sm:w-auto">
            Opened {stamp(wo.createdAt)} · last activity {ago(wo.lastActivityAt)}
          </span>
        </div>
        <h2 className="text-base font-semibold leading-snug">{wo.subject}</h2>
        <p className="text-[13px] leading-relaxed text-foreground/85">{wo.problem}</p>

        {wo.processing ? (
          <div className="flex items-center gap-2 rounded-md border bg-muted/60 px-2.5 py-2 text-[13px]">
            <LoaderCircle className="size-4 shrink-0 animate-spin text-primary" />
            <span>{wo.processing}</span>
          </div>
        ) : null}

        {over && wo.estimate !== undefined ? (
          <Callout tone="danger" icon={<CircleAlert className="size-4" />}>
            Estimate <Amount>{money(wo.estimate)}</Amount> is <Amount>{money(wo.overCapBy)}</Amount> over the{" "}
            <Amount>{money(wo.nteCap)}</Amount> not-to-exceed. Client was warned in the estimate email; technician dispatched anyway.
          </Callout>
        ) : null}

        {quiet && open ? (
          <Callout
            tone="warning"
            icon={<Clock className="size-4" />}
            action={<FollowUpButton wo={wo} onDone={onDone} label="Send follow-up" variant="outline" size="sm" />}
          >
            {quiet.reason}.
          </Callout>
        ) : null}

        {wo.needsInfo && open ? (
          <Callout
            tone="warning"
            icon={<TriangleAlert className="size-4" />}
            action={<FollowUpButton wo={wo} onDone={onDone} label="Request details" variant="outline" size="sm" />}
          >
            {wo.needsInfo}. The job stays in Intake until the client replies.
          </Callout>
        ) : null}
      </div>

      <dl className="grid grid-cols-2 border-t text-[13px] sm:grid-cols-3">
        <Field label="Client">
          <span className="flex items-center gap-2">
            {client ? <ClientMark client={client} size="sm" /> : null}
            <span className="truncate">{client?.name ?? wo.clientId}</span>
          </span>
        </Field>
        <Field label="Store">
          {wo.storeNumber ? <span className="font-mono tabular">#{wo.storeNumber}</span> : <Missing>Not provided</Missing>}
        </Field>
        <Field label="Requester" last>
          <span className="block truncate">{wo.requesterName}</span>
          <span className="block truncate text-xs text-muted-foreground">{wo.requesterEmail}</span>
        </Field>
        <Field label="Address" top className="col-span-2">
          {wo.address ? <span>{wo.address}</span> : <Missing>Not provided</Missing>}
        </Field>
        <Field label="Equipment" top last>
          {wo.ai?.equipment ? <span>{wo.ai.equipment}</span> : <Missing>Not identified</Missing>}
        </Field>
      </dl>

      <div className="grid grid-cols-2 border-t text-[13px] sm:grid-cols-3">
        <Field label="NTE cap">
          <span className="font-mono text-base tabular">{money(wo.nteCap)}</span>
        </Field>
        <Field label={wo.ai?.routing === "contracted" ? "Contracted price" : "Estimate"}>
          {wo.estimate !== undefined ? (
            <span className={cn("font-mono text-base tabular", over && "text-danger")}>{money(wo.estimate)}</span>
          ) : (
            <Missing>{wo.lane === "needs_estimate" ? "Waiting on Marcy" : "Not estimated yet"}</Missing>
          )}
        </Field>
        <Field label="Against cap" last>
          {wo.estimate === undefined ? (
            <Missing>—</Missing>
          ) : over ? (
            <span className="font-mono text-base text-danger tabular">+{money(wo.overCapBy)} over</span>
          ) : (
            <span className="font-mono text-base tabular">{money(wo.nteCap - wo.estimate)} under</span>
          )}
        </Field>
        {wo.estimateNote ? (
          <p className="col-span-2 border-t px-3 sm:col-span-3 py-2 text-[13px] text-muted-foreground">{wo.estimateNote}</p>
        ) : null}
      </div>

      {wo.invoice ? (
        <div className="grid grid-cols-2 border-t text-[13px] sm:grid-cols-3">
          <Field label="Invoice">
            <span className="font-mono text-base tabular">{money(wo.invoice.amount)}</span>
          </Field>
          <Field label="Sent">
            <span suppressHydrationWarning>{stamp(wo.invoice.sentAt)}</span>
          </Field>
          <Field label="Payment" last>
            {wo.invoice.paidAt ? (
              <span className="text-success" suppressHydrationWarning>
                Paid {stamp(wo.invoice.paidAt)}
              </span>
            ) : isOverdue(wo) ? (
              <span className="font-medium text-danger" suppressHydrationWarning>
                Not paid · {unpaidDays(wo)} days
              </span>
            ) : (
              <span className="text-muted-foreground" suppressHydrationWarning>
                Due in {Math.max(0, PAYMENT_TERMS_DAYS - unpaidDays(wo))} days
              </span>
            )}
          </Field>
          <p className="col-span-2 border-t px-3 py-2 text-xs text-muted-foreground sm:col-span-3">
            From QuickBooks (simulated). Today Marcy tracks this in a spreadsheet.
          </p>
        </div>
      ) : null}
    </Card>
  );
}

function Field({
  label,
  children,
  last,
  top,
  className,
}: {
  label: string;
  children: ReactNode;
  last?: boolean;
  top?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0 border-b px-3 py-2 sm:border-b-0", !last && "sm:border-r", top && "sm:border-t", className)}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  );
}

function Missing({ children }: { children: ReactNode }) {
  return <span className="text-muted-foreground">{children}</span>;
}

function Amount({ children }: { children: ReactNode }) {
  return <span className="font-mono font-medium tabular">{children}</span>;
}

function Callout({
  tone,
  icon,
  action,
  children,
}: {
  tone: "danger" | "warning";
  icon: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] sm:flex-nowrap",
        tone === "danger" ? "bg-danger-soft" : "bg-warning-soft",
      )}
    >
      <span className={cn("shrink-0", tone === "danger" ? "text-danger" : "text-warning")}>{icon}</span>
      <p className="flex-1 text-foreground">{children}</p>
      {action}
    </div>
  );
}
