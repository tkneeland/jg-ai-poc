"use client";
// A deep link like /inbox?box=marcy switches the demo profile to match.
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { setRoleCookie } from "@/components/shell/top-nav";
import type { Role } from "@/lib/role";

export function RoleSync({ role }: { role: Role }) {
  const router = useRouter();
  useEffect(() => {
    setRoleCookie(role);
    router.refresh();
  }, [role, router]);
  return null;
}
