"use client";
import type { ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChannelBadge } from "@/components/dd/badges";
import { stamp } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AiExtraction, WorkOrder } from "@/lib/types";
import { technicians } from "@/lib/seed";

const confidenceTone: Record<AiExtraction["confidence"], string> = {
  high: "text-success",
  medium: "text-warning",
  low: "text-danger",
};

export function AiCard({ wo }: { wo: WorkOrder }) {
  const ai = wo.ai;
  return (
    <Card size="sm" data-tour="ai">
      <CardHeader>
        <CardTitle>What Claude did</CardTitle>
      </CardHeader>
      <CardContent>
        {ai ? (
          <dl className="flex flex-col gap-2.5 text-[13px]">
            <Row label="Summary">{ai.summary}</Row>
            <Row label="Routing">
              <span className="font-medium">{ai.routing === "contracted" ? "Contracted price" : "Estimate from Marcy"}</span>
              {ai.routing === "contracted" && ai.matchedService ? (
                <span className="text-muted-foreground"> · {ai.matchedService}</span>
              ) : null}
            </Row>
            <Row label="Why">{ai.routingReason}</Row>
            <Row label="Confidence">
              <span className={cn("inline-flex items-center gap-1.5 text-[13px] font-medium capitalize before:size-1.5 before:rounded-full before:bg-current", confidenceTone[ai.confidence])}>
                {ai.confidence}
              </span>
            </Row>
            <div className="mt-1 grid grid-cols-2 gap-2.5 border-t pt-2.5">
              <Row label="Model">
                <span className="text-xs">{ai.model}</span>
              </Row>
              <Row label="Latency">
                <span className="font-mono tabular">{(ai.latencyMs / 1000).toFixed(1)} s</span>
              </Row>
              <Row label="Cost" className="col-span-2">
                {ai.costUsd !== undefined ? (
                  <>
                    <span className="font-mono tabular">${ai.costUsd.toFixed(4)}</span>
                    <span className="text-muted-foreground"> if run on the API</span>
                  </>
                ) : (
                  <span className="text-muted-foreground">Not reported</span>
                )}
              </Row>
            </div>
          </dl>
        ) : wo.processing ? (
          <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
            <LoaderCircle className="size-4 shrink-0 animate-spin text-primary" />
            {wo.processing}
          </p>
        ) : (
          <p className="text-[13px] text-muted-foreground">No extraction for this job. It was not run through Claude.</p>
        )}
      </CardContent>
    </Card>
  );
}

export function FieldDeskCard({ wo }: { wo: WorkOrder }) {
  const filed = wo.timeline.find((e) => e.kind === "filed_field_desk");
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>Field Desk</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-1.5 text-[13px]">
        <div className="flex items-center gap-2">
          <span className="font-mono font-medium">{wo.fieldDeskId}</span>
          <ChannelBadge channel="simulated" />
        </div>
        <p className="text-muted-foreground">
          {filed ? `Filed automatically ${stamp(filed.at)}` : wo.needsInfo ? "Record reserved; filed once the location is known" : "Filed automatically"}
        </p>
      </CardContent>
    </Card>
  );
}

/** Proof of service from the technician app (stretch S1). Shown once a job is dispatched. */
export function ProofCard({ wo }: { wo: WorkOrder }) {
  if (wo.lane !== "sent" && wo.lane !== "completed") return null;
  const p = wo.proof;
  const tech = technicians.find((t) => t.id === wo.techId);
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>Proof of service</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2.5 text-[13px]">
        {p ? (
          <>
            {(["before", "after"] as const).map((stage) => {
              const photos = p.photos.filter((x) => x.stage === stage);
              return (
                <div key={stage}>
                  <p className="text-xs text-muted-foreground capitalize">{stage}</p>
                  <div className="mt-1 grid grid-cols-3 gap-1.5">
                    {photos.map((ph) => (
                      <a key={ph.id} href={`/proof/${ph.id}`} target="_blank" rel="noreferrer" className="block aspect-square overflow-hidden rounded-md border bg-muted transition-transform duration-200 hover:scale-105">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={`/proof/${ph.id}`} alt={`${stage} photo`} className="size-full object-cover" />
                      </a>
                    ))}
                  </div>
                </div>
              );
            })}
            <Row label="Technician notes">{p.notes}</Row>
            <p className="text-xs text-muted-foreground">
              {p.techName} · {stamp(p.submittedAt)}
            </p>
          </>
        ) : wo.lane === "completed" ? (
          <p className="rounded-md bg-warning-soft px-2.5 py-2 text-warning">
            Closed without photos.
          </p>
        ) : (
          <p className="text-muted-foreground">
            {tech ? (
              <>
                Waiting on <span className="font-medium text-foreground">{tech.name}</span>{" "}
                <span className="font-mono">{tech.phone}</span>.{" "}
              </>
            ) : (
              "Waiting for Tony to assign a tech. "
            )}
            <a href={`/tech?wo=${wo.id}`} className="font-medium text-foreground underline underline-offset-2">
              Open in technician app
            </a>
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function Row({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  );
}
