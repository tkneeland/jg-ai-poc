"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { toast } from "sonner";
import { useSnapshot } from "@/lib/use-snapshot";
import { LANES, type Lane, type Snapshot, type WorkOrder } from "@/lib/types";
import { ImpactStrip, matchesAttention, type AttentionKey } from "./impact-strip";
import { WorkOrderCard } from "./work-order-card";
import { BOARD_REFRESH_EVENT, type BoardRefreshDetail } from "./events";

const EMPTY: Record<Lane, string> = {
  intake: "No new requests. Client email lands here first.",
  needs_estimate: "Nothing waiting on Marcy.",
  sent: "No jobs out with Tony right now.",
  completed: "No completed jobs yet.",
};

export function Board({ initial }: { initial: Snapshot }) {
  const { snap, refresh } = useSnapshot(initial);
  const router = useRouter();
  const seen = useRef<Set<string>>(new Set(initial.workOrders.map((w) => w.id)));
  const own = useRef<Set<string>>(new Set());
  const [focus, setFocus] = useState<AttentionKey | null>(null);
  // After first paint, new cards pop in instead of using the staggered page-load entrance.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSettled(true), 1500);
    return () => clearTimeout(t);
  }, []);

  // Header actions ask for an immediate refresh after they change data.
  useEffect(() => {
    const onRefresh = (e: Event) => {
      const id = (e as CustomEvent<BoardRefreshDetail>).detail?.ownWorkOrderId;
      if (id) own.current.add(id);
      void refresh().catch(() => {});
    };
    window.addEventListener(BOARD_REFRESH_EVENT, onRefresh);
    return () => window.removeEventListener(BOARD_REFRESH_EVENT, onRefresh);
  }, [refresh]);

  // Announce work orders that arrived after page load (live inbox, other tabs).
  useEffect(() => {
    for (const wo of snap.workOrders) {
      if (seen.current.has(wo.id)) continue;
      seen.current.add(wo.id);
      if (own.current.has(wo.id)) continue;
      const client = snap.clients.find((c) => c.id === wo.clientId);
      const where = [client?.short, wo.storeNumber ? `#${wo.storeNumber}` : null].filter(Boolean).join(" ");
      toast(`New work order ${wo.id}${where ? ` · ${where}` : ""}`, {
        action: { label: "Open", onClick: () => router.push(`/work-orders/${wo.id}`) },
      });
    }
  }, [snap.workOrders, snap.clients, router]);

  const byLane = useMemo(() => {
    const m: Record<Lane, WorkOrder[]> = { intake: [], needs_estimate: [], sent: [], completed: [] };
    for (const wo of snap.workOrders) m[wo.lane]?.push(wo);
    return m;
  }, [snap.workOrders]);

  const clientById = useMemo(() => new Map(snap.clients.map((c) => [c.id, c])), [snap.clients]);

  return (
    <div className="flex flex-col md:min-h-0 md:flex-1">
      <ImpactStrip snap={snap} active={focus} onToggle={(k) => setFocus((f) => (f === k ? null : k))} />
      <LayoutGroup>
        <div data-tour="lanes" className="grid snap-x snap-mandatory auto-cols-[86%] grid-flow-col gap-3 overflow-x-auto px-4 py-4 sm:auto-cols-[46%] md:min-h-0 md:flex-1 md:snap-none md:grid-flow-row md:grid-cols-[repeat(4,minmax(224px,1fr))] md:px-6">
          {LANES.map((lane, li) => {
            const items = byLane[lane.id];
            return (
              <motion.section
                key={lane.id}
                aria-labelledby={`lane-${lane.id}`}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.08 + li * 0.07, ease: [0.22, 1, 0.36, 1] }}
                className="flex snap-start flex-col rounded-xl border bg-muted/60 md:min-h-0"
              >
                <header className="flex h-10 shrink-0 items-center gap-2 border-b px-3">
                  <h2 id={`lane-${lane.id}`} className="text-sm font-semibold">
                    {lane.label}
                  </h2>
                  <motion.span
                    key={items.length}
                    initial={{ scale: 1.5, opacity: 0.4 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 500, damping: 22 }}
                    className="rounded-md bg-background px-1.5 py-0.5 text-xs font-medium text-muted-foreground tabular ring-1 ring-border"
                  >
                    {items.length}
                  </motion.span>
                </header>
                <div className="flex-1 space-y-2 p-2 md:min-h-0 md:overflow-y-auto">
                  <AnimatePresence mode="popLayout" initial={false}>
                    {items.length === 0 ? (
                      <motion.p
                        key="empty"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="px-2 py-6 text-center text-xs text-muted-foreground"
                      >
                        {EMPTY[lane.id]}
                      </motion.p>
                    ) : (
                      items.map((wo, i) => (
                        <motion.div
                          key={wo.id}
                          layout
                          layoutId={wo.id}
                          initial={settled ? { opacity: 0, scale: 0.92, y: -10 } : { opacity: 0, y: 14 }}
                          animate={{ opacity: 1, scale: focus && matchesAttention(focus, wo, snap.quiet) ? 1.02 : 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.94 }}
                          transition={{
                            layout: { type: "spring", stiffness: 380, damping: 34 },
                            default: { duration: 0.4, delay: settled ? 0 : 0.2 + li * 0.07 + i * 0.05, ease: [0.22, 1, 0.36, 1] },
                          }}
                        >
                          <WorkOrderCard
                            wo={wo}
                            client={clientById.get(wo.clientId)}
                            quiet={snap.quiet[wo.id]}
                            focus={focus ? (matchesAttention(focus, wo, snap.quiet) ? "on" : "off") : undefined}
                          />
                        </motion.div>
                      ))
                    )}
                  </AnimatePresence>
                </div>
              </motion.section>
            );
          })}
        </div>
      </LayoutGroup>
    </div>
  );
}
