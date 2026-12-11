import { cookies } from "next/headers";
import { snapshot } from "@/lib/store";
import { PageHeader } from "@/components/shell/page-header";
import { RoleSync } from "@/components/inbox/role-sync";
import { DispatchBoard } from "@/components/dispatch/dispatch-board";
import { ROLE_COOKIE, parseRole } from "@/lib/role";

export const dynamic = "force-dynamic";

// Tony's dispatch board (A36): jobs the desk sent him, who's on them, and what's done.
export default async function Page() {
  const role = parseRole((await cookies()).get(ROLE_COOKIE)?.value);
  return (
    <div className="flex flex-col md:h-full md:min-h-0">
      {role !== "tony" ? <RoleSync role="tony" /> : null}
      <PageHeader title="Dispatch" />
      <DispatchBoard initial={snapshot()} />
    </div>
  );
}
