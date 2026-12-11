"use client";
import { useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Calculator,
  Camera,
  CircleCheck,
  ClipboardList,
  Forward,
  Inbox,
  ListChecks,
  LoaderCircle,
  MailPlus,
  Receipt,
  ReceiptText,
  Reply,
  ScanText,
  Send,
  TriangleAlert,
  Truck,
  UserRoundCheck,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChannelBadge } from "@/components/dd/badges";
import { parseAddress, stamp } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Email, TimelineKind, WorkOrder } from "@/lib/types";

const kindIcon: Record<TimelineKind, LucideIcon> = {
  received: Inbox,
  ai_extracted: ScanText,
  filed_field_desk: ClipboardList,
  ack_sent: Reply,
  estimate_requested: Calculator,
  estimate_received: Receipt,
  client_email_sent: Send,
  forwarded_tony: Truck,
  no_estimate_needed: ListChecks,
  follow_up_sent: MailPlus,
  completed: CircleCheck,
  proof_submitted: Camera,
  invoiced: ReceiptText,
  assigned: UserRoundCheck,
  error: TriangleAlert,
};

export function ActivityTabs({ wo, emails }: { wo: WorkOrder; emails: Email[] }) {
  return (
    <Card size="sm" className="gap-0 py-0">
      <Tabs defaultValue="timeline" className="gap-0">
        <div className="border-b px-3 pt-2 pb-[5px]">
          <TabsList variant="line">
            <TabsTrigger value="timeline">
              Timeline <Count n={wo.timeline.length} />
            </TabsTrigger>
            <TabsTrigger value="emails">
              Emails <Count n={emails.length} />
            </TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="timeline" className="px-3 py-3">
          <Timeline wo={wo} />
        </TabsContent>
        <TabsContent value="emails" className="px-3 py-3">
          <EmailList emails={emails} />
        </TabsContent>
      </Tabs>
    </Card>
  );
}

function Count({ n }: { n: number }) {
  return <span className="font-mono text-xs text-muted-foreground tabular">{n}</span>;
}

function Timeline({ wo }: { wo: WorkOrder }) {
  const events = [...wo.timeline].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  if (!events.length && !wo.processing) {
    return <p className="text-[13px] text-muted-foreground">Nothing has happened on this job yet.</p>;
  }
  return (
    <ol className="flex flex-col">
      {events.map((e, i) => {
        const Icon = kindIcon[e.kind] ?? Forward;
        const isLast = i === events.length - 1 && !wo.processing;
        return (
          <li key={e.id} className="relative flex gap-3 pb-3 last:pb-0">
            {!isLast ? <span className="absolute top-7 bottom-0 left-[13px] w-px bg-border" aria-hidden /> : null}
            <span
              className={cn(
                "relative flex size-7 shrink-0 items-center justify-center rounded-full border bg-card",
                e.kind === "error" && "border-danger/30 bg-danger-soft text-danger",
                e.kind === "completed" && "border-success/30 bg-success-soft text-success",
                e.kind !== "error" && e.kind !== "completed" && "text-muted-foreground",
              )}
            >
              <Icon className="size-3.5" />
            </span>
            <div className="min-w-0 flex-1 pt-1">
              <div className="flex items-start gap-2">
                <p className={cn("flex-1 text-[13px] font-medium", e.kind === "error" && "text-danger")}>{e.title}</p>
                {e.channel ? <ChannelBadge channel={e.channel} /> : null}
                <time className="shrink-0 text-xs text-muted-foreground tabular" dateTime={e.at}>
                  {stamp(e.at)}
                </time>
              </div>
              {e.detail ? <p className="mt-0.5 text-[13px] text-muted-foreground">{e.detail}</p> : null}
              {e.messageId ? <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">{e.messageId}</p> : null}
            </div>
          </li>
        );
      })}
      {wo.processing ? (
        <li className="flex gap-3">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-primary/30 bg-accent text-primary">
            <LoaderCircle className="size-3.5 animate-spin" />
          </span>
          <p className="pt-1 text-[13px] text-foreground">{wo.processing}</p>
        </li>
      ) : null}
    </ol>
  );
}

function mailboxLabel(e: Email) {
  if (e.mailbox === "client") return "Client";
  const who = e.mailbox === "marcy" ? "Marcy" : "Tony";
  return e.direction === "inbound" ? `To ${who}` : `From ${who}`;
}

function EmailList({ emails }: { emails: Email[] }) {
  if (!emails.length) {
    return <p className="text-[13px] text-muted-foreground">No emails on this job yet.</p>;
  }
  return (
    <div className="flex flex-col gap-3">
      {emails.map((e) => (
        <EmailMessage key={e.id} email={e} />
      ))}
    </div>
  );
}

const LONG_LINES = 9;
const LONG_CHARS = 600;

function EmailMessage({ email: e }: { email: Email }) {
  const long = e.body.split("\n").length > LONG_LINES || e.body.length > LONG_CHARS;
  const [expanded, setExpanded] = useState(false);
  const from = parseAddress(e.from);
  const to = parseAddress(e.to);
  return (
    <article className="rounded-lg border">
      <header className="flex flex-col gap-1 border-b bg-muted/40 px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="truncate text-[13px] font-medium">{from.name}</span>
          <span className="truncate text-xs text-muted-foreground">{from.email}</span>
          <span className="ml-auto flex shrink-0 items-center gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">{mailboxLabel(e)}</span>
            <ChannelBadge channel={e.channel} />
            <time className="text-xs text-muted-foreground tabular" dateTime={e.sentAt}>
              {stamp(e.sentAt)}
            </time>
          </span>
        </div>
        <div className="truncate text-xs text-muted-foreground">
          To {to.name}
          {to.email !== to.name ? ` <${to.email}>` : ""}
        </div>
        <div className="text-[13px] font-medium">{e.subject}</div>
      </header>
      <div className="px-3 py-2.5">
        <p className={cn("text-[13px] leading-relaxed whitespace-pre-wrap", long && !expanded && "line-clamp-6")}>{e.body}</p>
        {long ? (
          <button
            type="button"
            onClick={() => setExpanded((x) => !x)}
            className="mt-1.5 text-xs font-medium text-primary hover:underline"
          >
            {expanded ? "Show less" : "Show full email"}
          </button>
        ) : null}
        {e.messageId ? <p className="mt-2 truncate font-mono text-[11px] text-muted-foreground">{e.messageId}</p> : null}
      </div>
    </article>
  );
}
