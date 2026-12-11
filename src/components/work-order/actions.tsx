"use client";
import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Calculator, CircleCheck, MailPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { markCompleted, sendFollowUp } from "@/app/actions";
import { stamp } from "@/lib/format";
import type { QuietFlag, WorkOrder } from "@/lib/types";

/** Shared follow-up trigger (F9). Used by the header and by the quiet / needs-info callouts. */
export function useFollowUp(wo: WorkOrder, onDone: () => unknown) {
  const [pending, setPending] = useState(false);
  async function run() {
    setPending(true);
    try {
      const r = await sendFollowUp(wo.id);
      if (r.ok) {
        toast.success(
          wo.needsInfo
            ? `Claude is drafting a request for the missing details to ${wo.requesterName}`
            : `Claude is drafting a follow-up to ${wo.requesterName}`,
        );
      } else {
        toast.error(r.error ?? "Couldn't send the follow-up");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't send the follow-up");
    } finally {
      setPending(false);
      await onDone();
    }
  }
  return { run, pending, disabled: pending || Boolean(wo.processing) };
}

export function FollowUpButton({
  wo,
  onDone,
  label,
  variant = "default",
  size = "default",
}: {
  wo: WorkOrder;
  onDone: () => unknown;
  label: string;
  variant?: "default" | "outline";
  size?: "default" | "sm";
}) {
  const f = useFollowUp(wo, onDone);
  return (
    <Button variant={variant} size={size} onClick={f.run} disabled={f.disabled}>
      <MailPlus data-icon="inline-start" />
      {f.pending ? "Sending…" : label}
    </Button>
  );
}

export function WorkOrderActions({
  wo,
  quiet,
  onDone,
  marcyEmailId,
}: {
  wo: WorkOrder;
  quiet?: QuietFlag;
  onDone: () => unknown;
  marcyEmailId?: string;
}) {
  const [completing, setCompleting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (wo.lane === "completed") {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-success">
        <CircleCheck className="size-4" />
        Completed{wo.completedAt ? ` ${stamp(wo.completedAt)}` : ""}
      </span>
    );
  }

  const canFollowUp = Boolean(quiet || wo.needsInfo);
  const canComplete = wo.lane === "sent";

  async function complete() {
    setCompleting(true);
    try {
      const r = await markCompleted(wo.id);
      if (r.ok) toast.success(`${wo.id} marked completed`);
      else toast.error(`Couldn't complete ${wo.id}`);
    } finally {
      setCompleting(false);
      setConfirmOpen(false);
      await onDone();
    }
  }

  return (
    <>
      {wo.lane === "needs_estimate" && marcyEmailId ? (
        <Button variant="outline" nativeButton={false} render={<Link href={`/inbox?box=marcy&m=${marcyEmailId}`} />}>
          <Calculator data-icon="inline-start" />
          Open in Marcy&apos;s inbox
        </Button>
      ) : null}
      {canFollowUp ? (
        <FollowUpButton wo={wo} onDone={onDone} label={wo.needsInfo && !quiet ? "Request details" : "Send follow-up"} />
      ) : null}
      {canComplete ? (
        <Button
          variant={canFollowUp ? "outline" : "default"}
          onClick={() => (wo.proof ? complete() : setConfirmOpen(true))}
          disabled={completing || Boolean(wo.processing)}
        >
          <CircleCheck data-icon="inline-start" />
          {completing ? "Completing…" : "Mark completed"}
        </Button>
      ) : null}
      <Dialog open={confirmOpen} onOpenChange={(o) => !completing && setConfirmOpen(o)}>
        <DialogContent showCloseButton={!completing}>
          <DialogHeader>
            <DialogTitle>Close without proof photos?</DialogTitle>
            <DialogDescription>
              No before and after photos are on file for {wo.id}. Clients have refused to pay without them.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" disabled={completing} />}>Cancel</DialogClose>
            <Button variant="destructive" onClick={complete} disabled={completing}>
              {completing ? "Closing…" : "Close anyway"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
