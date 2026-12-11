// Tony's read-only dispatch card (F6): everything he needs to book a tech, taken from the work order.
import { OverCapBadge, UrgencyBadge } from "@/components/dd/badges";
import { money } from "@/lib/format";
import type { Client, WorkOrder } from "@/lib/types";

export function DispatchDetails({ wo, client }: { wo: WorkOrder; client?: Client }) {
  const location = [client ? `${client.name}${wo.storeNumber ? ` #${wo.storeNumber}` : ""}` : null, wo.address || wo.city]
    .filter(Boolean)
    .join(" · ");
  const contracted = wo.ai?.routing === "contracted";
  return (
    <section className="flex flex-col gap-2">
      <div className="rounded-lg border bg-card">
        <h3 className="border-b px-3 py-2 text-[13px] font-semibold">Dispatch details</h3>
        <dl className="grid grid-cols-[132px_1fr] gap-x-4 gap-y-2.5 px-3 py-3 text-[13px]">
          <dt className="text-muted-foreground">Location</dt>
          <dd>{location || "Location unknown"}</dd>

          <dt className="text-muted-foreground">Problem</dt>
          <dd className="leading-relaxed">{wo.problem}</dd>

          <dt className="text-muted-foreground">Urgency</dt>
          <dd>
            <UrgencyBadge urgency={wo.urgency} />
          </dd>

          <dt className="text-muted-foreground">{contracted ? "Price" : "Estimate"}</dt>
          <dd className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs">
              {wo.estimate !== undefined ? money(wo.estimate) : "Not priced yet"}
              {contracted && wo.estimate !== undefined ? " contracted" : ""}
            </span>
            <span className="text-xs text-muted-foreground">vs NTE cap</span>
            <span className="font-mono text-xs">{money(wo.nteCap)}</span>
            {wo.overCapBy ? <OverCapBadge by={wo.overCapBy} /> : null}
          </dd>
          {wo.estimateNote ? (
            <>
              <dt className="text-muted-foreground">Estimate note</dt>
              <dd className="leading-relaxed">{wo.estimateNote}</dd>
            </>
          ) : null}

          <dt className="text-muted-foreground">On-site contact</dt>
          <dd>
            {wo.requesterName}
            {wo.requesterEmail ? <span className="text-muted-foreground">, {wo.requesterEmail}</span> : null}
          </dd>
        </dl>
      </div>
      <p className="text-xs text-muted-foreground">Tony assigns the technician in Samsara: out of scope for this POC.</p>
    </section>
  );
}
