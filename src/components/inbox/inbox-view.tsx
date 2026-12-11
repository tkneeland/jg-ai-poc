"use client";
// Outlook-style split inbox for Marcy (estimates, F5) and Tony (dispatch, F6). Simulated mailboxes (A3).
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useIsMobile } from "@/lib/use-mobile";
import { PUSH, PUSH_SHADOW } from "@/components/dd/push";
import { ArrowLeft } from "lucide-react";
import { markEmailRead } from "@/app/actions";
import { useSnapshot } from "@/lib/use-snapshot";
import { ago, money, parseAddress, stamp } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ClientMark, UrgencyBadge } from "@/components/dd/badges";
import type { Client, Email, Snapshot, WorkOrder } from "@/lib/types";
import { EstimateThread } from "./estimate-thread";
import { DispatchDetails } from "./dispatch-details";

import type { MailboxId as Mailbox } from "@/lib/role";

export function InboxView({ initial, mailbox, initialId }: { initial: Snapshot; mailbox: Mailbox; initialId?: string }) {
  const { snap } = useSnapshot(initial);

  // Replies Marcy sent show inside the request's thread, not as separate list rows.
  const messages = useMemo(
    () =>
      snap.emails
        .filter((e) => e.mailbox === mailbox && e.kind !== "estimate_reply")
        .sort((a, b) => Date.parse(b.sentAt) - Date.parse(a.sentAt)),
    [snap.emails, mailbox],
  );

  const [selectedId, setSelectedId] = useState<string | null>(() =>
    initialId && initial.emails.some((e) => e.id === initialId && e.mailbox === mailbox) ? initialId : null,
  );
  const [readIds, setReadIds] = useState<Set<string>>(() => new Set(selectedId ? [selectedId] : []));

  const markRead = (id: string) => {
    setReadIds((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
    void markEmailRead(id);
  };

  // A message preselected through ?m= counts as opened.
  const [preselected] = useState(selectedId);
  useEffect(() => {
    if (preselected) void markEmailRead(preselected);
  }, [preselected]);

  const select = (id: string) => {
    setSelectedId(id);
    markRead(id);
    const url = new URL(window.location.href);
    url.searchParams.set("m", id);
    window.history.replaceState(null, "", url);
  };

  const selected = messages.find((e) => e.id === selectedId) ?? null;
  const woFor = (e: Email) => (e.workOrderId ? snap.workOrders.find((w) => w.id === e.workOrderId) : undefined);
  const clientFor = (wo?: WorkOrder) => (wo ? snap.clients.find((c) => c.id === wo.clientId) : undefined);
  const isUnread = (e: Email) => e.read === false && !readIds.has(e.id);
  const unreadCount = messages.filter(isUnread).length;
  const mobile = useIsMobile();

  const pane = selected ? (
    <ReadingPane
      key={selected.id}
      onBack={() => {
        setSelectedId(null);
        const url = new URL(window.location.href);
        url.searchParams.delete("m");
        window.history.replaceState(null, "", url);
      }}
      email={selected}
      wo={woFor(selected)}
      client={clientFor(woFor(selected))}
      mailbox={mailbox}
      snap={snap}
    />
  ) : null;

  return (
    <div data-tour="inbox" className="relative flex min-h-0 flex-1 overflow-hidden">
      {/* Phone: the list stays underneath and the message pushes in over it (iOS-style). */}
      <motion.section
        className="flex w-full shrink-0 flex-col border-r bg-card max-md:absolute max-md:inset-0 md:w-[360px]"
        animate={mobile && selected ? { x: "-30%", filter: "brightness(0.9)" } : { x: 0, filter: "brightness(1)" }}
        transition={PUSH}
        aria-label="Messages"
      >
        <div className="flex h-10 shrink-0 items-center justify-between border-b px-4 text-[13px]">
          <span className="font-medium">Inbox</span>
          <span className="text-xs text-muted-foreground tabular">
            {messages.length} {messages.length === 1 ? "message" : "messages"}
            {unreadCount > 0 ? ` · ${unreadCount} unread` : ""}
          </span>
        </div>
        {messages.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 px-8 text-center">
            <p className="text-sm font-medium">No messages</p>
            <p className="text-[13px] text-muted-foreground">
              {mailbox === "marcy"
                ? "Estimate requests from the desk show up here."
                : mailbox === "tony"
                  ? "Jobs ready to dispatch show up here."
                  : "Client email shows up here."}
            </p>
          </div>
        ) : (
          <ul className="min-h-0 flex-1 overflow-y-auto">
            {messages.map((e, i) => (
              <MessageRow
                index={i}
                key={e.id}
                email={e}
                unread={isUnread(e)}
                selected={e.id === selectedId}
                onSelect={() => select(e.id)}
              />
            ))}
          </ul>
        )}
      </motion.section>

      {mobile ? (
        <AnimatePresence initial={false}>
          {pane ? (
            <motion.section
              key="pane"
              className={cn("absolute inset-0 z-10 flex flex-col overflow-y-auto bg-background", PUSH_SHADOW)}
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={PUSH}
              aria-label="Reading pane"
            >
              {pane}
            </motion.section>
          ) : null}
        </AnimatePresence>
      ) : (
      <section className="flex min-w-0 flex-1 flex-col overflow-y-auto" aria-label="Reading pane">
        {pane ?? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
            <p className="text-sm font-medium">No message selected</p>
            <p className="text-[13px] text-muted-foreground">
              {messages.length === 0 ? "Nothing to read yet." : "Pick a message from the list to read it."}
            </p>
          </div>
        )}
      </section>
      )}
    </div>
  );
}

function MessageRow({
  index,
  email,
  unread,
  selected,
  onSelect,
}: {
  index: number;
  email: Email;
  unread: boolean;
  selected: boolean;
  onSelect: () => void;
}) {
  const sender = parseAddress(email.from).name;
  const preview = email.body.replace(/\s+/g, " ").trim();
  return (
    <motion.li
      className="border-b"
      layout="position"
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index, 12) * 0.035, ease: [0.22, 1, 0.36, 1] }}
    >
      <button
        type="button"
        onClick={onSelect}
        aria-current={selected ? "true" : undefined}
        className={cn(
          "relative flex w-full flex-col gap-0.5 py-2.5 pr-4 pl-6 text-left outline-none transition-colors focus-visible:bg-muted",
          selected ? "bg-accent" : "hover:bg-muted/60",
        )}
      >
        {selected ? (
          <motion.span layoutId={`inbox-sel`} className="absolute inset-y-0 left-0 w-0.5 bg-primary" aria-hidden />
        ) : null}
        {unread ? (
          <span className="absolute top-[15px] left-2.5 size-2 rounded-full bg-primary" aria-label="Unread" />
        ) : null}
        <div className="flex items-baseline gap-2">
          <span className={cn("min-w-0 flex-1 truncate text-[13px]", unread ? "font-semibold" : "font-medium")}>
            {sender}
          </span>
          <span className={cn("shrink-0 text-xs tabular", unread ? "font-medium text-primary" : "text-muted-foreground")}>
            {ago(email.sentAt)}
          </span>
        </div>
        <div className={cn("truncate text-[13px]", unread ? "font-semibold text-foreground" : "text-foreground/90")}>
          {email.subject}
        </div>
        <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">{preview}</p>
      </button>
    </motion.li>
  );
}

function ReadingPane({
  email,
  wo,
  client,
  mailbox,
  snap,
  onBack,
}: {
  onBack: () => void;
  email: Email;
  wo?: WorkOrder;
  client?: Client;
  mailbox: Mailbox;
  snap: Snapshot;
}) {
  const from = parseAddress(email.from);
  const to = parseAddress(email.to);
  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto flex w-full max-w-[860px] flex-col gap-4 px-4 py-5 md:px-8 md:py-6"
    >
      <button
        type="button"
        onClick={onBack}
        className="-ml-1 flex items-center gap-1.5 self-start rounded-md px-1 py-1 text-sm text-muted-foreground hover:text-foreground md:hidden"
      >
        <ArrowLeft className="size-4" /> Inbox
      </button>
      <header className="flex flex-col gap-3 border-b pb-4">
        <h2 className="text-base font-semibold leading-snug">{email.subject}</h2>
        <div className="flex items-start gap-3">
          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-[11px] font-semibold text-secondary-foreground">
            DD
          </span>
          <div className="min-w-0 flex-1 text-[13px]">
            <div>
              <span className="font-medium">{from.name}</span>{" "}
              <span className="text-muted-foreground">&lt;{from.email}&gt;</span>
            </div>
            <div className="text-muted-foreground">
              To: {to.name} <span>&lt;{to.email}&gt;</span>
            </div>
          </div>
          <time className="shrink-0 text-xs text-muted-foreground tabular" dateTime={email.sentAt} title={ago(email.sentAt)}>
            {stamp(email.sentAt)}
          </time>
        </div>
      </header>

      {wo ? <JobContext wo={wo} client={client} /> : null}

      <div className="whitespace-pre-wrap text-sm leading-relaxed">{email.body}</div>

      {mailbox === "marcy" && email.kind === "estimate_request" && wo ? (
        <EstimateThread email={email} wo={wo} snap={snap} />
      ) : null}

      {mailbox === "tony" && wo ? <DispatchDetails wo={wo} client={client} /> : null}
    </motion.article>
  );
}

function JobContext({ wo, client }: { wo: WorkOrder; client?: Client }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border bg-card px-3 py-2.5 text-[13px]">
      <div className="flex min-w-0 items-center gap-2">
        {client ? <ClientMark client={client} size="sm" /> : null}
        <Link href={`/work-orders/${wo.id}`} className="font-mono text-xs font-medium text-primary hover:underline">
          {wo.id}
        </Link>
        <span className="truncate">
          {client?.name ?? wo.clientId}
          {wo.storeNumber ? ` #${wo.storeNumber}` : ""} · {wo.city}
        </span>
      </div>
      <dl className="ml-auto flex items-center gap-4">
        <div className="flex items-baseline gap-1.5">
          <dt className="text-xs text-muted-foreground">NTE cap</dt>
          <dd className="font-mono text-xs">{money(wo.nteCap)}</dd>
        </div>
        {wo.estimate !== undefined ? (
          <div className="flex items-baseline gap-1.5">
            <dt className="text-xs text-muted-foreground">Estimate</dt>
            <dd className={cn("font-mono text-xs", wo.overCapBy ? "text-danger" : undefined)}>{money(wo.estimate)}</dd>
          </div>
        ) : null}
        <UrgencyBadge urgency={wo.urgency} />
      </dl>
    </div>
  );
}
