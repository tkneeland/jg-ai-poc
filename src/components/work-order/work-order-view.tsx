"use client";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shell/page-header";
import { ClientMark } from "@/components/dd/badges";
import { useSnapshot } from "@/lib/use-snapshot";
import type { Snapshot } from "@/lib/types";
import { WorkOrderActions } from "./actions";
import { SummaryCard } from "./summary-card";
import { AiCard, FieldDeskCard, ProofCard } from "./ai-card";
import { ActivityTabs } from "./activity-tabs";

export function WorkOrderView({ initial, id }: { initial: Snapshot; id: string }) {
  const { snap, refresh } = useSnapshot(initial);
  const wo = snap.workOrders.find((w) => w.id === id);

  if (!wo) {
    return (
      <>
        <PageHeader title={id} />
        <div className="px-6 py-8 text-sm">
          <p className="text-muted-foreground">This work order no longer exists. The demo data was probably reset.</p>
          <BackLink />
        </div>
      </>
    );
  }

  const client = snap.clients.find((c) => c.id === wo.clientId);
  const quiet = snap.quiet[wo.id];
  const emails = snap.emails
    .filter((e) => e.workOrderId === wo.id)
    .sort((a, b) => Date.parse(a.sentAt) - Date.parse(b.sentAt));

  return (
    <>
      <PageHeader
        title={wo.id}
        meta={
          <>
            {client ? <ClientMark client={client} size="sm" /> : null}
            <span className="text-foreground">{client?.name ?? wo.clientId}</span>
            <span className="font-mono tabular">{wo.storeNumber ? `#${wo.storeNumber}` : "Store unknown"}</span>
          </>
        }
        actions={
          <WorkOrderActions
            wo={wo}
            quiet={quiet}
            onDone={refresh}
            marcyEmailId={emails.filter((e) => e.mailbox === "marcy" && e.kind === "estimate_request").at(-1)?.id}
          />
        }
      />
      <div className="px-4 pt-3 pb-10 md:px-6">
        <BackLink />
        <div className="mt-3 grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="stagger flex min-w-0 flex-col gap-4">
            <SummaryCard wo={wo} client={client} quiet={quiet} onDone={refresh} />
            <ActivityTabs wo={wo} emails={emails} />
          </div>
          <div className="stagger flex min-w-0 flex-col gap-4">
            <ProofCard wo={wo} />
            <AiCard wo={wo} />
            <FieldDeskCard wo={wo} />
          </div>
        </div>
      </div>
    </>
  );
}

function BackLink() {
  return (
    <Link href="/" className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground">
      <ArrowLeft className="size-3.5" />
      Work orders
    </Link>
  );
}
