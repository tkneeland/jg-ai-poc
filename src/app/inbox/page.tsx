import { cookies } from "next/headers";
import { snapshot } from "@/lib/store";
import { PageHeader } from "@/components/shell/page-header";
import { ChannelBadge } from "@/components/dd/badges";
import { InboxView } from "@/components/inbox/inbox-view";
import { RoleSync } from "@/components/inbox/role-sync";
import { ROLES, ROLE_COOKIE, parseRole, roleForMailbox } from "@/lib/role";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { m, box } = await searchParams;
  const cookieRole = parseRole((await cookies()).get(ROLE_COOKIE)?.value);
  const role = roleForMailbox(typeof box === "string" ? box : null) ?? (cookieRole === "tech" ? "office" : cookieRole);
  const { inbox } = ROLES[role];
  const mailbox = ROLES[role].mailbox ?? "client";
  const snap = snapshot();
  const live = mailbox === "client" && snap.integrations.email.mode === "live";
  return (
    <div className="flex h-full min-h-0 flex-col">
      {role !== cookieRole ? <RoleSync role={role} /> : null}
      <PageHeader
        title={inbox}
        meta={
          <ChannelBadge
            channel={live ? "live" : "simulated"}
            label={live ? `Live · ${snap.integrations.email.address}` : "Simulated Outlook mailbox"}
          />
        }
      />
      <InboxView key={mailbox} initial={snap} mailbox={mailbox} initialId={typeof m === "string" ? m : undefined} />
    </div>
  );
}
