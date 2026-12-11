"use client";
import { useEffect, useRef } from "react";
import { checkInbox } from "@/app/actions";
import type { Channel } from "@/lib/types";
import { SimulateEmailDialog } from "./simulate-email-dialog";
import { requestBoardRefresh } from "./events";

const AUTO_POLL_MS = 10_000;

export function BoardActions({ emailMode }: { emailMode: Channel }) {
  const live = emailMode === "live";
  const busy = useRef(false);

  // Live mode: poll the real inbox in the background (no manual button; it confused people). Silent unless new mail (the board announces new cards).
  useEffect(() => {
    if (!live) return;
    const t = setInterval(async () => {
      if (busy.current) return;
      busy.current = true;
      try {
        const r = await checkInbox();
        if (r.newCount > 0) requestBoardRefresh();
      } catch {
        // Background poll stays quiet; Settings surfaces connection errors.
      } finally {
        busy.current = false;
      }
    }, AUTO_POLL_MS);
    return () => clearInterval(t);
  }, [live]);

  return (
    <>
      <SimulateEmailDialog />
    </>
  );
}
