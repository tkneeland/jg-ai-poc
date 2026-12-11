// Shared display atoms (orchestrator-owned). Use these instead of re-inventing status styling.
import { cn } from "@/lib/utils";
import type { Channel, Client, Urgency } from "@/lib/types";
import { money } from "@/lib/format";

// Status reads as a coloured dot plus plain text: no filled pills (design feedback, A23).
const tag = "inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap";
const Dot = ({ className }: { className?: string }) => <span className={cn("size-1.5 shrink-0 rounded-full bg-current", className)} aria-hidden />;

/** Live (really sent over GMX) vs Simulated (in-app only). Required next to every email/integration action. */
export function ChannelBadge({ channel, className, label }: { channel: Channel; className?: string; label?: string }) {
  return channel === "live" ? (
    <span className={cn(tag, "text-accent-foreground", className)}>
      <span className="relative flex size-1.5">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-live opacity-60" />
        <span className="relative inline-flex size-1.5 rounded-full bg-live" />
      </span>
      {label ?? "Live · GMX"}
    </span>
  ) : (
    <span className={cn(tag, "font-normal text-muted-foreground", className)}>
      <span className="size-1.5 shrink-0 rounded-full border border-muted-foreground/60" aria-hidden />
      {label ?? "Simulated"}
    </span>
  );
}

export function UrgencyBadge({ urgency, className }: { urgency: Urgency; className?: string }) {
  const map = { emergency: "text-danger", high: "text-warning", routine: "text-muted-foreground" } as const;
  const label = { emergency: "Emergency", high: "High", routine: "Routine" }[urgency];
  return (
    <span className={cn(tag, map[urgency], className)}>
      <Dot />
      {label}
    </span>
  );
}

export function OverCapBadge({ by, className }: { by: number; className?: string }) {
  return (
    <span className={cn(tag, "text-danger tabular", className)}>
      <Dot />
      Over cap +{money(by)}
    </span>
  );
}

export function QuietBadge({ days, className }: { days: number; className?: string }) {
  return (
    <span className={cn(tag, "text-warning", className)}>
      <Dot />
      Quiet {days}d
    </span>
  );
}

export function ProofBadge({ has, className }: { has: boolean; className?: string }) {
  return (
    <span className={cn(tag, has ? "text-success" : "text-danger", className)}>
      <Dot />
      {has ? "Photos on file" : "No photos"}
    </span>
  );
}

export function NeedsInfoBadge({ className }: { className?: string }) {
  return (
    <span className={cn(tag, "text-warning", className)}>
      <Dot />
      Needs info
    </span>
  );
}

/** Square client mark: the brand's real icon, or initials in the client's color. */
export function ClientMark({ client, size = "md" }: { client: Client; size?: "sm" | "md" | "lg" }) {
  const s = { sm: "size-6 text-[10px]", md: "size-8 text-[11px]", lg: "size-10 text-xs" }[size];
  if (client.logo) {
    return (
      <span
        className={cn("inline-flex shrink-0 items-center justify-center overflow-hidden rounded-md bg-white ring-1 ring-black/10", s)}
        aria-hidden
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={client.logo} alt="" className={client.logoBleed ? "size-full object-cover" : "size-[78%] object-contain"} />
      </span>
    );
  }
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center rounded-md font-semibold tracking-wide text-white", s)}
      style={{ backgroundColor: client.color }}
      aria-hidden
    >
      {client.short}
    </span>
  );
}
