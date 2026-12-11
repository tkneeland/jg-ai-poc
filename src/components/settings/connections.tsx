"use client";
import type { ReactNode } from "react";
import { ChannelBadge } from "@/components/dd/badges";
import { ago } from "@/lib/format";
import type { IntegrationStatus } from "@/lib/types";

function ConnectionCard({
  name,
  status,
  purpose,
  production,
  children,
}: {
  name: string;
  status: ReactNode;
  purpose: ReactNode;
  production: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col rounded-lg border bg-card text-sm">
      <div className="flex items-center justify-between gap-3 px-4 pt-3.5">
        <h3 className="font-medium">{name}</h3>
        {status}
      </div>
      <div className="flex flex-1 flex-col gap-3 px-4 py-3">
        <p className="text-muted-foreground">{purpose}</p>
        {children}
      </div>
      <div className="border-t px-4 py-2.5 text-xs text-muted-foreground">
        <span className="font-medium text-foreground">Production:</span> {production}
      </div>
    </div>
  );
}

function Fields({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-xs">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-muted-foreground">{k}</dt>
          <dd className="min-w-0 truncate">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

const mono = "font-mono text-[11px]";
const ENV_VARS = ["EMAIL_USER", "EMAIL_PASSWORD", "EMAIL_IMAP_HOST", "EMAIL_SMTP_HOST"];

function EmailCard({ email }: { email: IntegrationStatus["email"] }) {
  const live = email.mode === "live";
  return (
    <ConnectionCard
      name="Client email"
      status={<ChannelBadge channel={email.mode} />}
      purpose={
        live
          ? "Reads client requests and sends real replies."
          : "Requests come from Simulate client email. Replies stay in-app."
      }
      production="Microsoft 365 via Microsoft Graph"
    >
      {live ? (
        <Fields
          rows={[
            ["Address", <span key="a" className={mono}>{email.address ?? "—"}</span>],
            ["IMAP", <span key="i" className={mono}>{email.imapHost ?? "—"}</span>],
            ["SMTP", <span key="s" className={mono}>{email.smtpHost ?? "—"}</span>],
            [
              "Last poll",
              email.lastPollAt ? (
                <span key="p" suppressHydrationWarning>
                  {ago(email.lastPollAt)}
                  {email.lastPollResult ? <span className="text-muted-foreground"> · {email.lastPollResult}</span> : null}
                </span>
              ) : (
                <span key="p" className="text-muted-foreground">Not polled yet</span>
              ),
            ],
          ]}
        />
      ) : (
        <div className="text-xs text-muted-foreground">
          <p>
            To go live, set these in <span className={mono}>.env.local</span> and restart the app:
          </p>
          <ul className="mt-1.5 flex flex-wrap gap-1.5">
            {ENV_VARS.map((v) => (
              <li key={v} className={`rounded border bg-muted px-1.5 py-0.5 text-foreground ${mono}`}>
                {v}
              </li>
            ))}
          </ul>
        </div>
      )}
    </ConnectionCard>
  );
}

function AiCard({ ai }: { ai: IntegrationStatus["ai"] }) {
  return (
    <ConnectionCard
      name="AI engine"
      status={
        ai.available ? (
          <ChannelBadge channel="live" label="Live · local CLI" />
        ) : (
          <span className="text-xs font-medium text-danger">Unavailable</span>
        )
      }
      purpose="Reads every email and drafts every reply."
      production="Claude API (pay per use), same prompts, one-module swap"
    >
      <Fields
        rows={[
          ["Engine", `${ai.engine} · ${ai.model}`],
          ["Calls made", <span key="c" className="tabular">{ai.calls}</span>],
          [
            "Last latency",
            <span key="l" className="tabular">
              {ai.lastLatencyMs !== undefined ? `${(ai.lastLatencyMs / 1000).toFixed(1)}s` : "—"}
            </span>,
          ],
          [
            "Last cost",
            <span key="k" className="tabular">
              {ai.lastCostUsd !== undefined ? `$${ai.lastCostUsd.toFixed(4)} API-equivalent` : "—"}
            </span>,
          ],
        ]}
      />
      {!ai.available ? (
        <p className="text-xs text-danger">The claude CLI isn&apos;t responding. Install it and sign in.</p>
      ) : null}
    </ConnectionCard>
  );
}

export function Connections({ integrations }: { integrations: IntegrationStatus }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      <EmailCard email={integrations.email} />
      <AiCard ai={integrations.ai} />
      <ConnectionCard
        name="Field Desk"
        status={<ChannelBadge channel="simulated" />}
        purpose="Each work order gets an FD number."
        production="Field Desk API or RPA once access is confirmed"
      />
      <ConnectionCard
        name="Marcy's mailbox"
        status={<ChannelBadge channel="simulated" />}
        purpose="Estimate requests. Claude reads her reply."
        production="Marcy's Microsoft 365 mailbox"
      />
      <ConnectionCard
        name="Tony's mailbox"
        status={<ChannelBadge channel="simulated" />}
        purpose="One dispatch email per job."
        production="Tony's Microsoft 365 mailbox"
      />
    </div>
  );
}
