"use client";
import { useState } from "react";
import { LoaderCircle, Mail } from "lucide-react";
import { toast } from "sonner";
import { simulateClientEmail } from "@/app/actions";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ChannelBadge } from "@/components/dd/badges";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { requestBoardRefresh } from "./events";

interface Draft {
  fromName: string;
  fromEmail: string;
  subject: string;
  body: string;
}

const TEMPLATES: { id: string; label: string; draft: Draft }[] = [
  {
    id: "cvs",
    label: "CVS · freezers down",
    draft: {
      fromName: "Dana Whitfield",
      fromEmail: "facilities.northeast@cvs-demo.com",
      subject: "URGENT: Store #6120 Bethlehem, PA – both freezer cases down",
      body: `Hi team,

Both reach-in freezer cases at store #6120 (2140 Stefko Blvd, Bethlehem, PA) stopped holding temperature overnight. They're reading 28°F and climbing, and we've moved what we could into the walk-in. Please get a tech out today.

If this turns out to be a compressor, it will likely run past our $2,000 NTE. Send me an estimate before going over the cap.

Thanks,
Dana Whitfield
Facilities Coordinator, CVS Northeast`,
    },
  },
  {
    id: "target",
    label: "Target · rooftop unit noise",
    draft: {
      fromName: "Marcus Bell",
      fromEmail: "fm-requests@target-demo.com",
      subject: "Store #2034 Exton, PA – rooftop unit grinding noise",
      body: `Hello,

RTU-3 above the softlines area at Target #2034 (Exton, PA) started making a loud grinding noise this morning. It's still cooling, but the noise is getting worse and the store team is worried about the blower motor.

Please schedule a tech to take a look this week and let us know what you find.

Thanks,
Marcus Bell
Facilities Management, Target East Region`,
    },
  },
  {
    id: "wawa",
    label: "Wawa · ice machine flush",
    draft: {
      fromName: "Priya Raman",
      fromEmail: "ops@wawa-demo.com",
      subject: "Quarterly ice machine flush – store #305",
      body: `Hi,

It's time for the quarterly ice machine flush and sanitize at Wawa #305 (Media, PA). Before 6am or after 2pm works best so we don't disrupt the morning rush.

Let me know which day you can get someone out.

Thanks,
Priya Raman
Operations, Wawa`,
    },
  },
];

const BLANK: Draft = { fromName: "", fromEmail: "", subject: "", body: "" };

export function SimulateEmailDialog() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(BLANK);
  const [template, setTemplate] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const set = (k: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setDraft((d) => ({ ...d, [k]: e.target.value }));

  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.fromEmail.trim());
  const ready = draft.fromName.trim() && emailOk && draft.subject.trim() && draft.body.trim();

  function onOpenChange(next: boolean) {
    if (sending) return;
    setOpen(next);
    if (!next) {
      setDraft(BLANK);
      setTemplate(null);
    }
  }

  async function onSend(e: React.FormEvent) {
    e.preventDefault();
    if (!ready || sending) return;
    setSending(true);
    try {
      const { workOrderId } = await simulateClientEmail({
        fromName: draft.fromName.trim(),
        fromEmail: draft.fromEmail.trim(),
        subject: draft.subject.trim(),
        body: draft.body.trim(),
      });
      toast("Claude is reading the email…", { description: `${workOrderId} added to Intake` });
      requestBoardRefresh({ ownWorkOrderId: workOrderId });
      setOpen(false);
      setDraft(BLANK);
      setTemplate(null);
    } catch (err) {
      toast.error("Couldn't send the simulated email", { description: err instanceof Error ? err.message : String(err) });
    } finally {
      setSending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={<Button data-tour="simulate" />}>
        <Mail aria-hidden />
        Simulate client email
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <form onSubmit={onSend} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Simulate client email</DialogTitle>
            <DialogDescription>
              Same Claude intake as the real inbox. Replies stay in the app.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Templates">
            {TEMPLATES.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={template === t.id}
                onClick={() => {
                  setTemplate(t.id);
                  setDraft(t.draft);
                }}
                className={cn(
                  "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  template === t.id
                    ? "border-primary bg-accent text-accent-foreground"
                    : "bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="sim-from-name">From name</Label>
              <Input id="sim-from-name" value={draft.fromName} onChange={set("fromName")} autoComplete="off" />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="sim-from-email">From email</Label>
              <Input
                id="sim-from-email"
                type="email"
                value={draft.fromEmail}
                onChange={set("fromEmail")}
                aria-invalid={draft.fromEmail.length > 0 && !emailOk}
                autoComplete="off"
              />
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="sim-subject">Subject</Label>
            <Input id="sim-subject" value={draft.subject} onChange={set("subject")} autoComplete="off" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="sim-body">Body</Label>
            <Textarea id="sim-body" value={draft.body} onChange={set("body")} className="max-h-72 min-h-40 text-sm" />
          </div>

          <DialogFooter className="items-center sm:justify-between">
            <ChannelBadge channel="simulated" />
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={sending}>
                Cancel
              </Button>
              <Button type="submit" disabled={!ready || sending}>
                {sending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
                {sending ? "Sending…" : "Send"}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
