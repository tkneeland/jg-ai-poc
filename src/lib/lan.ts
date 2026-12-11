import "server-only";
import { networkInterfaces } from "node:os";

/** This computer's address on the local Wi-Fi, for opening the dev server from a phone. Null when offline. */
export function lanUrl(host: string | null): string | null {
  const port = host?.split(":")[1] ?? "3000";
  const all = Object.entries(networkInterfaces()).flatMap(([name, list]) =>
    (list ?? []).filter((n) => n.family === "IPv4" && !n.internal).map((n) => ({ name, address: n.address })),
  );
  const isPrivate = (a: string) => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a);
  const pick = all.find((n) => /^(en|wl|eth)/.test(n.name) && isPrivate(n.address)) ?? all.find((n) => isPrivate(n.address));
  return pick ? `http://${pick.address}:${port}` : null;
}
