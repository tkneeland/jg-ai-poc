import { cookies } from "next/headers";
import { RoleSync } from "@/components/inbox/role-sync";
import { ROLE_COOKIE, parseRole } from "@/lib/role";

export const dynamic = "force-dynamic";

// The technician app is a profile (A27): this route switches to it, and the root layout then shows only the phone.
export default async function Page() {
  const role = parseRole((await cookies()).get(ROLE_COOKIE)?.value);
  return role === "tech" ? null : <RoleSync role="tech" />;
}
