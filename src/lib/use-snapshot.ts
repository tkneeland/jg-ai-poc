"use client";
// Client hook: polls the server snapshot so cards move live while Claude works in the background.
import { useCallback, useEffect, useRef, useState } from "react";
import { getSnapshot } from "@/app/actions";
import type { Snapshot } from "./types";

export function useSnapshot(initial: Snapshot, intervalMs = 2500) {
  const [snap, setSnap] = useState<Snapshot>(initial);
  const alive = useRef(true);
  const refresh = useCallback(async () => {
    const s = await getSnapshot();
    if (alive.current) setSnap(s);
    return s;
  }, []);
  useEffect(() => {
    alive.current = true;
    const t = setInterval(refresh, intervalMs);
    return () => {
      alive.current = false;
      clearInterval(t);
    };
  }, [refresh, intervalMs]);
  return { snap, refresh };
}
