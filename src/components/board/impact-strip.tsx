"use client";
// "Needs a human" bar: each item counts jobs a person should act on. Clicking one highlights those cards.
import { motion } from "motion/react";
import type { QuietFlag, Snapshot, WorkOrder } from "@/lib/types";
import { money } from "@/lib/format";
import { PAYMENT_TERMS_DAYS, isOverdue } from "@/lib/billing";
import { cn } from "@/lib/utils";
import { AnimatedNumber } from "@/components/dd/animated-number";

export type AttentionKey = "quiet" | "over_cap" | "needs_info" | "emergency" | "no_photos" | "unpaid";

type Tone = "warning" | "danger";

interface Item {
  key: AttentionKey;
  label: string;
  tone: Tone;
  match: (wo: WorkOrder, quiet: Record<string, QuietFlag>) => boolean;
}

export const ATTENTION: Item[] = [
  { key: "quiet", label: "Going quiet", tone: "warning", match: (w, q) => Boolean(q[w.id]) },
  {
    key: "over_cap",
    label: "Over cap, unapproved",
    tone: "danger",
    match: (w) => w.lane !== "completed" && (w.overCapBy ?? 0) > 0,
  },
  { key: "needs_info", label: "Needs info from client", tone: "warning", match: (w) => w.lane !== "completed" && Boolean(w.needsInfo) },
  { key: "emergency", label: "Emergencies open", tone: "danger", match: (w) => w.lane !== "completed" && w.urgency === "emergency" },
  { key: "no_photos", label: "Closed without photos", tone: "danger", match: (w) => w.lane === "completed" && !w.proof },
  { key: "unpaid", label: `Not paid after ${PAYMENT_TERMS_DAYS} days`, tone: "danger", match: (w) => isOverdue(w) },
];

export function matchesAttention(key: AttentionKey, wo: WorkOrder, quiet: Record<string, QuietFlag>) {
  return ATTENTION.find((i) => i.key === key)?.match(wo, quiet) ?? false;
}

const tone: Record<Tone, { text: string; bar: string; active: string }> = {
  warning: { text: "text-warning", bar: "bg-warning", active: "bg-warning-soft ring-warning/50" },
  danger: { text: "text-danger", bar: "bg-danger", active: "bg-danger-soft ring-danger/50" },
};

export function ImpactStrip({
  snap,
  active,
  onToggle,
}: {
  snap: Snapshot;
  active: AttentionKey | null;
  onToggle: (key: AttentionKey) => void;
}) {
  const rows = ATTENTION.map((item) => {
    const jobs = snap.workOrders.filter((w) => item.match(w, snap.quiet));
    return { item, jobs, count: jobs.length };
  });
  const total = new Set(rows.flatMap((r) => r.jobs.map((j) => j.id))).size;
  return (
    <section data-tour="attention" aria-label="Needs a human" className="shrink-0 px-4 pt-4 md:px-6 md:pt-5">
      <div className="mb-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="text-base font-semibold tracking-tight">Needs a human</h2>
        <span className="text-sm text-muted-foreground">
          {total === 0 ? (
            "All clear. Claude has everything else."
          ) : (
            <>
              <AnimatedNumber value={total} className="font-medium text-foreground tabular" /> {total === 1 ? "job" : "jobs"}
              {active ? " · click again to clear" : " · click a box to find them"}
            </>
          )}
        </span>
        <span className="ml-auto text-xs text-muted-foreground">
          Claude read <AnimatedNumber value={snap.metrics.emailsReadThisWeek} className="font-semibold text-foreground tabular" /> client
          emails this week, 0 retyped by hand
        </span>
      </div>
      <motion.div
        className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6"
        initial="hidden"
        animate="show"
        variants={{ show: { transition: { staggerChildren: 0.05 } } }}
      >
        {rows.map(({ item, jobs, count }) => {
          const on = active === item.key;
          const t = tone[item.tone];
          const over = item.key === "over_cap" ? jobs.reduce((s, w) => s + (w.overCapBy ?? 0), 0) : 0;
          const owed = item.key === "unpaid" ? jobs.reduce((s, w) => s + (w.invoice?.amount ?? 0), 0) : 0;
          return (
            <motion.button
              key={item.key}
              data-tour={`tile-${item.key}`}
              type="button"
              aria-pressed={on}
              disabled={count === 0 && !on}
              onClick={() => onToggle(item.key)}
              variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } }}
              whileHover={count ? { y: -2 } : undefined}
              whileTap={count ? { scale: 0.97 } : undefined}
              transition={{ type: "spring", stiffness: 420, damping: 30 }}
              className={cn(
                "relative flex min-w-0 flex-col items-start gap-1.5 overflow-hidden rounded-lg border bg-card px-3.5 py-3 text-left shadow-xs ring-1 ring-transparent outline-none transition-[background-color,box-shadow] duration-200",
                "hover:shadow-md focus-visible:ring-ring disabled:cursor-default disabled:bg-transparent disabled:shadow-none disabled:hover:shadow-none",
                on && cn(t.active, "shadow-md"),
              )}
            >
              {count ? <span className={cn("absolute inset-y-0 left-0 w-1", t.bar)} aria-hidden /> : null}
              <span className={cn("truncate text-xs font-medium", count ? "text-foreground/80" : "text-muted-foreground")}>{item.label}</span>
              <span className="flex items-baseline gap-2">
                <AnimatedNumber
                  value={count}
                  className={cn("text-3xl leading-none font-semibold tracking-tight tabular", count ? t.text : "text-muted-foreground/50")}
                />
                {over ? <span className={cn("text-sm font-medium tabular", t.text)}>+{money(over)}</span> : null}
                {owed ? <span className={cn("text-sm font-medium tabular", t.text)}>{money(owed)} owed</span> : null}
              </span>
            </motion.button>
          );
        })}
      </motion.div>
    </section>
  );
}
