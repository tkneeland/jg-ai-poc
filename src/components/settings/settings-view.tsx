"use client";
import type { ReactNode } from "react";
import { useSnapshot } from "@/lib/use-snapshot";
import type { Snapshot } from "@/lib/types";
import { Connections } from "./connections";
import { ClientsTable } from "./clients-table";
import { ResetDemo } from "./reset-demo";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

export function SettingsView({ initial }: { initial: Snapshot }) {
  const { snap, refresh } = useSnapshot(initial);
  return (
    <div className="stagger flex w-full max-w-6xl flex-col gap-8 px-4 py-6 md:px-6">
      <Section title="Connections">
        <Connections integrations={snap.integrations} />
      </Section>
      <Section title="Clients & not-to-exceed caps">
        <ClientsTable clients={snap.clients} />
      </Section>
      <Section title="Demo">
        <ResetDemo onReset={refresh} />
      </Section>
    </div>
  );
}
