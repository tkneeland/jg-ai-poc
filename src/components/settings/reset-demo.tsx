"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { resetDemo } from "@/app/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function ResetDemo({ onReset }: { onReset: () => Promise<unknown> }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const confirm = () =>
    startTransition(async () => {
      try {
        await resetDemo();
        await onReset();
        setOpen(false);
        toast.success("Demo data reset");
        router.refresh();
      } catch {
        toast.error("Could not reset demo data");
      }
    });

  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border bg-card px-4 py-3 text-sm">
      <p className="text-muted-foreground">Put the demo data back to the start.</p>
      <Dialog open={open} onOpenChange={(o) => !pending && setOpen(o)}>
        <DialogTrigger render={<Button variant="outline" />}>Reset demo data</DialogTrigger>
        <DialogContent showCloseButton={!pending}>
          <DialogHeader>
            <DialogTitle>Reset demo data?</DialogTitle>
            <DialogDescription>
              Real emails already sent stay sent.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" disabled={pending} />}>Cancel</DialogClose>
            <Button variant="destructive" onClick={confirm} disabled={pending}>
              {pending ? "Resetting…" : "Reset demo data"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
