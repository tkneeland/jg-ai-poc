"use client";
// Technician profile: the whole screen is the phone app (A27). Profile switcher floats beside the
// phone on desktop and sits in the app header on a real phone.
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import type { IntegrationStatus, Snapshot } from "@/lib/types";
import type { Role } from "@/lib/role";
import { TechApp } from "@/components/tech/tech-app";
import { ProfileMenu, useUnread } from "./top-nav";

type Props = { snap: Snapshot; integrations: IntegrationStatus; initialUnread: Record<Role, number>; phoneUrl: string | null };

export function TechShell(props: Props) {
  return (
    <Suspense>
      <Shell {...props} />
    </Suspense>
  );
}

function Shell({ snap, integrations, initialUnread, phoneUrl }: Props) {
  const wo = useSearchParams().get("wo") ?? undefined;
  const unread = useUnread(initialUnread);
  return (
    <div className="relative flex h-svh items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_top,var(--color-muted),var(--color-background)_70%)]">
      <div className="absolute top-4 right-5 hidden sm:block">
        <ProfileMenu role="tech" integrations={integrations} unread={unread} phoneUrl={phoneUrl} tone="light" />
      </div>
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 28 }}
        className="w-full sm:w-auto"
      >
        <TechApp
          initial={snap}
          initialId={wo}
          profile={
            <span className="sm:hidden">
              <ProfileMenu role="tech" integrations={integrations} unread={unread} phoneUrl={phoneUrl} tone="light" compact />
            </span>
          }
        />
      </motion.div>
    </div>
  );
}
