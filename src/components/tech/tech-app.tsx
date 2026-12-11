"use client";
// Technician proof-of-service app (stretch S1), shown inside a phone frame.
import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { ArrowLeft, Camera, Check, ChevronRight, CircleCheck, MapPin, Phone, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ClientMark, UrgencyBadge } from "@/components/dd/badges";
import { PUSH, PUSH_SHADOW, pushVariants } from "@/components/dd/push";
import { useSnapshot } from "@/lib/use-snapshot";
import { submitProof } from "@/app/actions";
import { cn } from "@/lib/utils";
import type { Client, Snapshot, WorkOrder } from "@/lib/types";

const TECH = "Luis Ortega";
const TECH_ID = "luis";
const urgencyRank = { emergency: 0, high: 1, routine: 2 } as const;

type Shot = { stage: "before" | "after"; dataUrl: string };

export function TechApp({ initial, initialId, profile }: { initial: Snapshot; initialId?: string; profile?: React.ReactNode }) {
  const { snap, refresh } = useSnapshot(initial, 4000);
  const [openId, setOpenIdRaw] = useState<string | undefined>(initialId);
  const [doneId, setDoneIdRaw] = useState<string | undefined>();
  const [calling, setCalling] = useState<{ name: string; number: string } | null>(null);
  const [dir, setDir] = useState(1); // 1 = push (deeper), -1 = pop (back)
  const setOpenId = (id: string | undefined) => {
    setDir(id ? 1 : -1);
    setOpenIdRaw(id);
  };
  const setDoneId = (id: string | undefined) => {
    setDir(id ? 1 : -1);
    setDoneIdRaw(id);
  };
  const jobs = snap.workOrders
    .filter((w) => w.lane === "sent" && w.techId === TECH_ID) // jobs Tony assigned to Luis (A36)
    .sort((a, b) => urgencyRank[a.urgency] - urgencyRank[b.urgency] || Date.parse(a.createdAt) - Date.parse(b.createdAt));
  const clientOf = (w: WorkOrder) => snap.clients.find((c) => c.id === w.clientId);
  const open = snap.workOrders.find((w) => w.id === openId);
  const done = snap.workOrders.find((w) => w.id === doneId);

  return (
    <div data-tour="phone" className="flex h-svh w-full shrink-0 flex-col overflow-hidden bg-background sm:h-[min(812px,calc(100svh-4rem))] sm:w-[390px] sm:rounded-[2.75rem] sm:border-[11px] sm:border-neutral-900 sm:shadow-2xl">
      <div className="hidden h-9 shrink-0 items-center justify-between bg-background px-7 pt-1 text-xs font-semibold sm:flex">
        <span className="tabular">7:42</span>
        <span className="h-5 w-24 rounded-full bg-neutral-900" aria-hidden />
        <span className="flex items-center gap-1" aria-hidden>
          <span className="flex items-end gap-px">
            {[4, 6, 8, 10].map((h) => (
              <span key={h} className="w-[3px] rounded-sm bg-foreground" style={{ height: h }} />
            ))}
          </span>
          <span className="ml-1 h-2.5 w-5 rounded-[3px] border border-foreground/60 p-px">
            <span className="block h-full w-3/4 rounded-[1px] bg-foreground" />
          </span>
        </span>
      </div>
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <AnimatePresence initial={false} custom={dir}>
          {done ? (
            <Screen key={`done-${done.id}`} dir={dir}>
              <Done wo={done} onBack={() => setDoneId(undefined)} />
            </Screen>
          ) : open && open.lane === "sent" ? (
            <Screen key={`job-${open.id}`} dir={dir}>
              <JobView
                wo={open}
                client={clientOf(open)}
                onBack={() => setOpenId(undefined)}
                onCall={setCalling}
                onSubmitted={async () => {
                  setOpenId(undefined);
                  setDoneId(open.id);
                  await refresh();
                }}
              />
            </Screen>
          ) : (
            <Screen key="list" dir={dir}>
              <JobList jobs={jobs} clientOf={clientOf} onOpen={setOpenId} profile={profile} />
            </Screen>
          )}
        </AnimatePresence>
        <CallSheet contact={calling} onClose={() => setCalling(null)} />
      </div>
    </div>
  );
}

// iOS navigation push: each screen is a full layer; see components/dd/push.ts.
function Screen({ dir, children }: { dir: number; children: React.ReactNode }) {
  return (
    <motion.div
      custom={dir}
      variants={pushVariants}
      initial="enter"
      animate="center"
      exit="exit"
      transition={PUSH}
      className={cn("absolute inset-0 overflow-y-auto bg-background", PUSH_SHADOW)}
    >
      {children}
    </motion.div>
  );
}

function JobList({
  jobs,
  clientOf,
  onOpen,
  profile,
}: {
  jobs: WorkOrder[];
  clientOf: (w: WorkOrder) => Client | undefined;
  onOpen: (id: string) => void;
  profile?: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-start justify-between gap-3 border-b px-4 pt-4 pb-3">
        <div>
          <p className="text-xs text-muted-foreground">Good morning, {TECH.split(" ")[0]}</p>
          <h2 className="text-lg font-semibold">
            Today&apos;s jobs <span className="text-muted-foreground tabular">{jobs.length}</span>
          </h2>
        </div>
        {profile}
      </div>
      {jobs.length === 0 ? (
        <p className="px-4 py-10 text-center text-sm text-muted-foreground">No jobs assigned to you right now.</p>
      ) : (
        <ul className="divide-y">
          {jobs.map((w) => {
            const c = clientOf(w);
            return (
              <li key={w.id}>
                <button onClick={() => onOpen(w.id)} className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-muted/60">
                  {c ? <ClientMark client={c} /> : null}
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium">
                        {c?.name ?? w.clientId} {w.storeNumber ? `#${w.storeNumber}` : ""}
                      </span>
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">{w.address || w.city}</span>
                    <span className="mt-1 line-clamp-2 text-[13px] leading-snug">{w.ai?.summary ?? w.subject}</span>
                    <span className="mt-1.5 flex items-center gap-2">
                      <UrgencyBadge urgency={w.urgency} />
                      <span className="font-mono text-[11px] text-muted-foreground">{w.id}</span>
                    </span>
                  </span>
                  <ChevronRight className="mt-2 size-4 shrink-0 text-muted-foreground" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function JobView({
  wo,
  client,
  onBack,
  onSubmitted,
  onCall,
}: {
  wo: WorkOrder;
  client?: Client;
  onBack: () => void;
  onSubmitted: () => Promise<void>;
  onCall: (c: { name: string; number: string }) => void;
}) {
  const [shots, setShots] = useState<Shot[]>([]);
  const [notes, setNotes] = useState("");
  const [sending, setSending] = useState(false);
  const before = shots.filter((s) => s.stage === "before");
  const after = shots.filter((s) => s.stage === "after");
  const ready = before.length > 0 && after.length > 0 && notes.trim().length > 0;

  async function add(stage: Shot["stage"], files: FileList | null) {
    if (!files) return;
    const urls = await Promise.all(Array.from(files).slice(0, 4).map(shrink));
    setShots((s) => [...s, ...urls.map((dataUrl) => ({ stage, dataUrl }))]);
  }

  async function submit() {
    setSending(true);
    try {
      const r = await submitProof(wo.id, { techName: TECH, notes, photos: shots });
      if (r.ok) await onSubmitted();
      else toast.error(r.error ?? "Couldn't close the job");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't close the job");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="pb-4">
      <div className="sticky top-0 z-10 flex items-center gap-2 border-b bg-background/95 px-2 py-2 backdrop-blur">
        <Button variant="ghost" size="icon-sm" onClick={onBack} aria-label="Back to jobs">
          <ArrowLeft />
        </Button>
        <span className="font-mono text-xs text-muted-foreground">{wo.id}</span>
        <UrgencyBadge urgency={wo.urgency} className="ml-auto mr-2" />
      </div>

      <div className="px-4 pt-3">
        <div className="flex items-center gap-2.5">
          {client ? <ClientMark client={client} size="sm" /> : null}
          <h2 className="text-base font-semibold">
            {client?.name ?? wo.clientId} {wo.storeNumber ? `#${wo.storeNumber}` : ""}
          </h2>
        </div>
        <p className="mt-2 text-sm leading-snug">{wo.problem}</p>
        <dl className="mt-3 space-y-1.5 text-[13px]">
          <div className="flex gap-2">
            <MapPin className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
            <span>{wo.address || wo.city || "Address pending"}</span>
          </div>
          <button
            onClick={() => onCall({ name: wo.requesterName, number: demoNumber(wo.id) })}
            className="-mx-1.5 flex gap-2 rounded-md px-1.5 py-0.5 text-left active:bg-muted"
          >
            <Phone className="mt-0.5 size-3.5 shrink-0 text-primary" />
            <span>
              <span className="font-medium text-primary">{wo.requesterName}</span>{" "}
              <span className="text-muted-foreground">· on-site contact</span>
            </span>
          </button>
        </dl>
        {wo.estimateNote ? (
          <p className="mt-3 rounded-md bg-muted px-3 py-2 text-xs leading-relaxed text-muted-foreground">
            <span className="font-medium text-foreground">Scope:</span> {wo.estimateNote}
          </p>
        ) : null}
      </div>

      <PhotoSection title="Before" stage="before" shots={before} onAdd={add} onRemove={(u) => setShots((s) => s.filter((x) => x.dataUrl !== u))} />
      <PhotoSection title="After" stage="after" shots={after} onAdd={add} onRemove={(u) => setShots((s) => s.filter((x) => x.dataUrl !== u))} />

      <div className="px-4 pt-4">
        <label htmlFor="tech-notes" className="text-sm font-medium">
          Work done
        </label>
        <Textarea
          id="tech-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="e.g. Replaced start capacitor and contactor, recharged R-404A. Cooler at 36°F on departure."
          className="mt-1.5 min-h-24 text-sm"
        />
      </div>

      <div className="px-4 pt-4">
        <ul className="mb-3 space-y-1 text-xs">
          <Req ok={before.length > 0}>At least one before photo</Req>
          <Req ok={after.length > 0}>At least one after photo</Req>
          <Req ok={notes.trim().length > 0}>A note on the work done</Req>
        </ul>
        <Button className="h-11 w-full text-sm" disabled={!ready || sending} onClick={submit}>
          <CircleCheck data-icon="inline-start" />
          {sending ? "Closing job…" : "Complete job"}
        </Button>
      </div>
    </div>
  );
}

function PhotoSection({
  title,
  stage,
  shots,
  onAdd,
  onRemove,
}: {
  title: string;
  stage: Shot["stage"];
  shots: Shot[];
  onAdd: (stage: Shot["stage"], files: FileList | null) => void;
  onRemove: (dataUrl: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="px-4 pt-4">
      <p className="text-sm font-medium">
        {title} photos <span className="text-muted-foreground tabular">{shots.length}</span>
      </p>
      <div className="mt-1.5 grid grid-cols-3 gap-2">
        {shots.map((s) => (
          <motion.div
            key={s.dataUrl.slice(-40)}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 420, damping: 24 }}
            className="relative aspect-square overflow-hidden rounded-md border bg-muted"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.dataUrl} alt={`${title} photo`} className="size-full object-cover" />
            <button
              onClick={() => onRemove(s.dataUrl)}
              aria-label="Remove photo"
              className="absolute top-1 right-1 rounded-full bg-black/55 p-0.5 text-white"
            >
              <X className="size-3" />
            </button>
          </motion.div>
        ))}
        <button
          onClick={() => input.current?.click()}
          className="flex aspect-square flex-col items-center justify-center gap-1 rounded-md border border-dashed text-xs text-muted-foreground hover:bg-muted/60"
        >
          <Camera className="size-5" />
          Add
        </button>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        capture="environment"
        multiple
        className="hidden"
        aria-label={`Add ${title.toLowerCase()} photo`}
        onChange={(e) => {
          onAdd(stage, e.target.files);
          e.target.value = "";
        }}
      />
    </div>
  );
}

function Req({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li className={cn("flex items-center gap-1.5", ok ? "text-success" : "text-muted-foreground")}>
      {ok ? <Check className="size-3.5" /> : <span className="mx-1 size-1.5 rounded-full bg-current" />}
      {children}
    </li>
  );
}

function Done({ wo, onBack }: { wo: WorkOrder; onBack: () => void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center px-8 text-center">
      <motion.span
        initial={{ scale: 0, rotate: -40 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 14, delay: 0.1 }}
        className="relative flex size-14 items-center justify-center rounded-full bg-success-soft text-success"
      >
        <motion.span
          className="absolute inset-0 rounded-full ring-2 ring-success"
          initial={{ scale: 1, opacity: 0.7 }}
          animate={{ scale: 1.8, opacity: 0 }}
          transition={{ duration: 0.9, delay: 0.35, ease: "easeOut" }}
        />
        <Check className="size-7" />
      </motion.span>
      <h2 className="mt-3 text-lg font-semibold">Job closed</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {wo.id} is complete. {wo.proof?.photos.length ?? 0} photos and your notes are on the work order, ready for billing.
      </p>
      <Button variant="outline" className="mt-5" onClick={onBack}>
        Back to jobs
      </Button>
    </div>
  );
}

/** Fictional 555-01xx number (the range reserved for fiction), stable per job. */
function demoNumber(id: string) {
  const n = [...id].reduce((a, c) => a + c.charCodeAt(0), 0) % 100;
  return `(610) 555-01${String(n).padStart(2, "0")}`;
}

/** iOS-style call sheet. Simulated: nothing is dialed (no tel: link) so a demo never rings anyone. */
function CallSheet({ contact, onClose }: { contact: { name: string; number: string } | null; onClose: () => void }) {
  return (
    <AnimatePresence>
      {contact ? (
        <motion.div key="call" className="absolute inset-0 z-20 flex flex-col justify-end p-2" initial="hide" animate="show" exit="hide">
          <motion.button
            aria-label="Cancel"
            onClick={onClose}
            className="absolute inset-0 bg-black/30"
            variants={{ hide: { opacity: 0 }, show: { opacity: 1 } }}
            transition={{ duration: 0.2 }}
          />
          <motion.div
            className="relative space-y-2"
            variants={{ hide: { y: "110%" }, show: { y: 0 } }}
            transition={{ type: "spring", stiffness: 420, damping: 38 }}
          >
            <div className="overflow-hidden rounded-2xl bg-background/95 text-center backdrop-blur">
              <p className="px-4 pt-3 pb-2 text-xs text-muted-foreground">
                {contact.name} · on-site contact
                <span className="block text-[11px]">Simulated: no real call is placed</span>
              </p>
              <button
                className="w-full border-t py-3.5 text-[17px] text-primary active:bg-muted"
                onClick={() => {
                  toast(`Simulated call to ${contact.name}`, { description: "Demo only. Nobody was dialed." });
                  onClose();
                }}
              >
                Call {contact.number}
              </button>
            </div>
            <button onClick={onClose} className="w-full rounded-2xl bg-background py-3.5 text-[17px] font-semibold text-primary active:bg-muted">
              Cancel
            </button>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

/** Downscale a photo to a ~1024px JPEG so it fits comfortably in a server action. */
function shrink(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, 1024 / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.75));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Couldn't read that photo"));
    };
    img.src = url;
  });
}
