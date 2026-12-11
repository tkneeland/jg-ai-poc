"use client";
// Tony's dispatch board (A36). New jobs from the desk, jobs out with a tech, completed jobs.
// Tony assigns a technician here; the job then shows up in that tech's phone app.
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { toast } from "sonner";
import { ChevronDown } from "lucide-react";
import { assignTech } from "@/app/actions";
import { useSnapshot } from "@/lib/use-snapshot";
import { ago } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Client, Snapshot, Technician, WorkOrder } from "@/lib/types";
import { ClientMark, ProofBadge, UrgencyBadge } from "@/components/dd/badges";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type Col = "new" | "out" | "done";
const COLS: { id: Col; title: string; empty: string }[] = [
  { id: "new", title: "New from the desk", empty: "Nothing waiting for a tech." },
  { id: "out", title: "Out with a tech", empty: "No jobs out right now." },
  { id: "done", title: "Completed", empty: "Nothing completed yet." },
];
const urgencyRank = { emergency: 0, high: 1, routine: 2 } as const;
const stripe = { emergency: "bg-danger", high: "bg-warning", routine: "" } as const;

function colOf(w: WorkOrder): Col | null {
  if (w.lane === "completed") return "done";
  if (w.lane !== "sent") return null;
  return w.techId ? "out" : "new";
}

export function DispatchBoard({ initial }: { initial: Snapshot }) {
  const { snap, refresh } = useSnapshot(initial, 3000);
  const [busy, setBusy] = useState<string | null>(null);
  const clientOf = (w: WorkOrder) => snap.clients.find((c) => c.id === w.clientId);
  const techOf = (w: WorkOrder) => snap.technicians.find((t) => t.id === w.techId);
  const load = (t: Technician) => snap.workOrders.filter((w) => w.lane === "sent" && w.techId === t.id).length;

  async function assign(w: WorkOrder, t: Technician) {
    setBusy(w.id);
    try {
      const r = await assignTech(w.id, t.id);
      if (!r.ok) throw new Error("Couldn't assign");
      toast.success(`${w.id} assigned to ${t.name}`);
      await refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't assign");
    } finally {
      setBusy(null);
    }
  }

  const byCol = (c: Col) =>
    snap.workOrders
      .filter((w) => colOf(w) === c)
      .sort((a, b) =>
        c === "done"
          ? Date.parse(b.completedAt ?? b.lastActivityAt) - Date.parse(a.completedAt ?? a.lastActivityAt)
          : urgencyRank[a.urgency] - urgencyRank[b.urgency] || Date.parse(a.createdAt) - Date.parse(b.createdAt),
      );

  return (
    <LayoutGroup>
      <div
        data-tour="dispatch"
        className="grid snap-x snap-mandatory auto-cols-[86%] grid-flow-col gap-3 overflow-x-auto px-4 py-4 sm:auto-cols-[46%] md:min-h-0 md:flex-1 md:snap-none md:grid-flow-row md:grid-cols-3 md:px-6"
      >
        {COLS.map((col, ci) => {
          const jobs = byCol(col.id);
          return (
            <motion.section
              key={col.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: ci * 0.06, type: "spring", stiffness: 300, damping: 30 }}
              className="flex min-h-0 snap-start flex-col rounded-xl border bg-muted/40"
              aria-label={col.title}
            >
              <header className="flex items-center gap-2 border-b px-3 py-2.5">
                <h2 className="text-sm font-semibold">{col.title}</h2>
                <span className="rounded-md border bg-background px-1.5 text-xs text-muted-foreground tabular">{jobs.length}</span>
              </header>
              <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-2">
                {jobs.length === 0 ? <p className="px-2 py-6 text-center text-sm text-muted-foreground">{col.empty}</p> : null}
                <AnimatePresence mode="popLayout" initial={false}>
                  {jobs.map((w) => (
                    <motion.div
                      key={w.id}
                      layout
                      layoutId={`dispatch-${w.id}`}
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={{ type: "spring", stiffness: 380, damping: 34 }}
                    >
                      <JobCard
                        wo={w}
                        client={clientOf(w)}
                        tech={techOf(w)}
                        techs={snap.technicians}
                        load={load}
                        busy={busy === w.id}
                        onAssign={(t) => assign(w, t)}
                      />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </motion.section>
          );
        })}
      </div>
    </LayoutGroup>
  );
}

function JobCard({
  wo,
  client,
  tech,
  techs,
  load,
  busy,
  onAssign,
}: {
  wo: WorkOrder;
  client?: Client;
  tech?: Technician;
  techs: Technician[];
  load: (t: Technician) => number;
  busy: boolean;
  onAssign: (t: Technician) => void;
}) {
  const done = wo.lane === "completed";
  const edge = done ? (wo.proof ? "" : "bg-danger") : stripe[wo.urgency];
  return (
    <div className="relative overflow-hidden rounded-lg border bg-card p-3 shadow-xs">
      {edge ? <span className={cn("absolute inset-y-0 left-0 w-[3px]", edge)} aria-hidden /> : null}
      <Link href={`/work-orders/${wo.id}`} className="block rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <div className="flex items-start gap-2.5">
          {client ? <ClientMark client={client} size="sm" /> : null}
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2">
              <span className="truncate text-sm font-medium">
                {client?.name ?? wo.clientId} {wo.storeNumber ? `#${wo.storeNumber}` : ""}
              </span>
              <span className="ml-auto shrink-0 font-mono text-[11px] text-muted-foreground">{wo.id}</span>
            </div>
            <p className="truncate text-xs text-muted-foreground">{wo.address || wo.city}</p>
          </div>
        </div>
        <p className="mt-2 line-clamp-2 text-sm leading-snug">{wo.ai?.summary ?? wo.subject}</p>
      </Link>

      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
        {done ? <ProofBadge has={Boolean(wo.proof)} /> : <UrgencyBadge urgency={wo.urgency} />}
        <span className="text-xs text-muted-foreground" suppressHydrationWarning>
          {done ? `closed ${ago(wo.completedAt ?? wo.lastActivityAt)}` : tech ? `assigned ${ago(wo.assignedAt ?? wo.lastActivityAt)}` : `sent ${ago(wo.lastActivityAt)}`}
        </span>
      </div>

      <div className="mt-2.5 flex items-center gap-2 border-t pt-2.5">
        {tech ? (
          <div className="min-w-0 flex-1 text-xs leading-tight">
            <p className="truncate font-medium">{tech.name}</p>
            <p className="font-mono text-muted-foreground tabular">{tech.phone}</p>
          </div>
        ) : (
          <p className="flex-1 text-xs text-muted-foreground">No tech yet</p>
        )}
        {done ? null : (
          <DropdownMenu>
            <DropdownMenuTrigger
              disabled={busy}
              className={cn(
                "inline-flex h-8 shrink-0 items-center gap-1 rounded-md px-2.5 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
                tech ? "border hover:bg-muted" : "bg-primary text-primary-foreground hover:bg-primary/90",
              )}
            >
              {busy ? "Assigning…" : tech ? "Reassign" : "Assign tech"}
              <ChevronDown className="size-3.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64 p-1.5">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="px-2 pt-1 pb-1 text-xs text-muted-foreground">Technicians</DropdownMenuLabel>
                {techs.map((t) => (
                  <DropdownMenuItem key={t.id} className="items-start gap-2 py-1.5" disabled={t.id === wo.techId} onClick={() => onAssign(t)}>
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block font-medium">{t.name}</span>
                      <span className="block text-xs text-muted-foreground">
                        {t.area} · <span className="font-mono">{t.phone}</span>
                      </span>
                    </span>
                    <span className="text-xs text-muted-foreground tabular">{load(t)} open</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </div>
  );
}
