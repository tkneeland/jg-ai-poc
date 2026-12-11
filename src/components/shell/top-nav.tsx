"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  ChevronDown,
  Compass,
  Menu,
  Settings2,
  Smartphone,
} from "lucide-react";
import { PhoneDialog } from "./phone-dialog";
import { cn } from "@/lib/utils";
import { getSnapshot } from "@/app/actions";
import type { IntegrationStatus, Snapshot } from "@/lib/types";
import { ROLES, ROLE_COOKIE, type Role } from "@/lib/role";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const unreadFor = (s: Pick<Snapshot, "emails">, role: Role) =>
  s.emails.filter((e) => e.mailbox === ROLES[role].mailbox && e.read === false)
    .length;

export function setRoleCookie(role: Role) {
  document.cookie = `${ROLE_COOKIE}=${role}; path=/; max-age=31536000; samesite=lax`;
}

/** Unread counts per profile, polled so the nav and profile menu stay current. */
export function useUnread(initial: Record<Role, number>) {
  const path = usePathname();
  const [unread, setUnread] = useState(initial);
  useEffect(() => {
    let alive = true;
    const tick = async () => {
      const s = await getSnapshot();
      if (!alive) return;
      setUnread({
        office: unreadFor(s, "office"),
        marcy: unreadFor(s, "marcy"),
        tony: unreadFor(s, "tony"),
        tech: 0,
      });
    };
    void tick();
    const t = setInterval(tick, 3000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [path]);
  return unread;
}

export function TopNav({
  role,
  integrations,
  initialUnread,
  phoneUrl,
}: {
  role: Role;
  integrations: IntegrationStatus;
  initialUnread: Record<Role, number>;
  phoneUrl: string | null;
}) {
  const path = usePathname();
  const unread = useUnread(initialUnread);
  const [menuOpen, setMenuOpen] = useState(false);

  const nav = [
    {
      href: "/",
      label: "Work orders",
      active: path === "/" || path.startsWith("/work-orders"),
    },
    {
      href: "/inbox",
      label: "Inbox",
      count: unread[role],
      active: path.startsWith("/inbox"),
    },
    // Tony's own board: assign techs, see what's out and what's done (A36).
    ...(role === "tony" ? [{ href: "/dispatch", label: "Dispatch", count: 0, active: path.startsWith("/dispatch") }] : []),
  ];

  return (
    <header className="sticky top-0 z-40 shrink-0 bg-sidebar text-sidebar-foreground">
      <div className="flex h-14 items-center gap-2 px-4 md:gap-6 md:px-6">
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger
            className="-ml-1 inline-flex size-9 items-center justify-center rounded-md outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring md:hidden"
            aria-label="Open navigation"
          >
            <Menu className="size-5" />
          </SheetTrigger>
          <SheetContent
            side="left"
            className="w-72 gap-0 bg-sidebar p-0 text-sidebar-foreground"
          >
            <SheetTitle className="flex h-14 items-center px-5 text-sm font-semibold text-sidebar-accent-foreground">
              Dispatch Desk
            </SheetTitle>
            <nav className="flex flex-col gap-1 px-3">
              {[
                ...nav,
                {
                  href: "/settings",
                  label: "Settings",
                  active: path.startsWith("/settings"),
                  count: 0,
                },
              ].map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    "flex h-11 items-center rounded-md px-3 text-[15px]",
                    n.active
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : "text-sidebar-foreground/80",
                  )}
                >
                  <span className="flex-1">{n.label}</span>
                  {n.count ? <Count n={n.count} /> : null}
                </Link>
              ))}
            </nav>
          </SheetContent>
        </Sheet>

        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          <Logo />
          <span className="text-[15px] font-semibold tracking-tight text-sidebar-accent-foreground">
            Dispatch Desk
          </span>
        </Link>

        <nav
          className="hidden h-full items-stretch gap-1 md:flex"
          aria-label="Main"
        >
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={n.active ? "page" : undefined}
              className={cn(
                "relative flex items-center gap-2 px-3 text-sm outline-none transition-colors duration-200 focus-visible:text-sidebar-accent-foreground",
                n.active
                  ? "text-sidebar-accent-foreground"
                  : "text-sidebar-foreground/65 hover:text-sidebar-accent-foreground",
              )}
            >
              {n.label}
              {n.count ? <Count n={n.count} /> : null}
              {n.active ? (
                <motion.span
                  layoutId="nav-underline"
                  className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-sidebar-primary"
                  transition={{ type: "spring", stiffness: 500, damping: 38 }}
                />
              ) : null}
            </Link>
          ))}
        </nav>

        <ProfileMenu
          role={role}
          integrations={integrations}
          unread={unread}
          phoneUrl={phoneUrl}
          className="ml-auto"
        />
      </div>
    </header>
  );
}

/** Avatar + "view the demo as" switcher. Dark tone sits on the nav bar; light tone floats on a page. */
export function ProfileMenu({
  role,
  integrations,
  unread,
  tone = "dark",
  compact = false,
  className,
  phoneUrl = null,
}: {
  role: Role;
  integrations: IntegrationStatus;
  unread: Record<Role, number>;
  phoneUrl?: string | null;
  tone?: "dark" | "light";
  compact?: boolean;
  className?: string;
}) {
  const path = usePathname();
  const router = useRouter();
  const light = tone === "light";
  const me = ROLES[role];
  const live = integrations.email.mode === "live";

  function switchRole(next: Role, to?: string) {
    if (next === role) return;
    setRoleCookie(next);
    // The technician profile is the phone app on its own; leaving it lands on the board.
    const dest =
      to ??
      (next === "tech"
        ? "/tech"
        : (role === "tech" && path.startsWith("/tech")) || (role === "tony" && path.startsWith("/dispatch"))
          ? "/"
          : path.startsWith("/inbox")
            ? "/inbox"
            : null);
    if (dest) router.push(dest);
    router.refresh();
  }

  const [phoneOpen, setPhoneOpen] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          data-tour="profile"
          className={cn(
            "flex items-center gap-2.5 rounded-full py-1 pr-2 pl-1 outline-none transition-colors focus-visible:ring-2",
            light
              ? "hover:bg-black/5 focus-visible:ring-ring data-popup-open:bg-black/5"
              : "hover:bg-sidebar-accent focus-visible:ring-sidebar-ring data-popup-open:bg-sidebar-accent",
            compact && "pr-1",
            className,
          )}
          aria-label={`Signed in as ${me.name}. Switch profile`}
        >
          <motion.span
            key={role}
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 420, damping: 22 }}
            className="relative flex size-8 items-center justify-center rounded-full bg-sidebar-primary text-[11px] font-semibold text-sidebar-primary-foreground"
          >
            {me.initials}
            <span
              className={cn(
                "absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full ring-2",
                light ? "ring-background" : "ring-sidebar",
                live ? "bg-emerald-400" : "bg-sidebar-foreground/40",
              )}
              aria-hidden
            />
          </motion.span>
          <span
            className={cn(
              "hidden text-left leading-tight",
              !compact && "sm:block",
            )}
          >
            <span
              className={cn(
                "block text-sm font-medium",
                light ? "text-foreground" : "text-sidebar-accent-foreground",
              )}
            >
              {me.name}
            </span>
            <span
              className={cn(
                "block text-[11px]",
                light ? "text-muted-foreground" : "text-sidebar-foreground/60",
              )}
            >
              {me.title}
            </span>
          </span>
          <ChevronDown
            className={cn(
              "hidden size-4",
              light ? "text-muted-foreground" : "text-sidebar-foreground/60",
              !compact && "sm:block",
            )}
          />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={8} className="w-72 p-1.5">
          <DropdownMenuGroup>
            <DropdownMenuLabel className="px-2 pt-1.5 pb-1 text-xs text-muted-foreground">
              View the demo as
            </DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={role}
              onValueChange={(v) => switchRole(v as Role)}
            >
              {(Object.keys(ROLES) as Role[]).map((r) => (
                <DropdownMenuRadioItem
                  key={r}
                  value={r}
                  className="gap-2.5 py-1.5"
                >
                  <span className="flex size-7 items-center justify-center rounded-full bg-secondary text-[10px] font-semibold text-secondary-foreground">
                    {ROLES[r].initials}
                  </span>
                  <span className="flex-1 leading-tight">
                    <span className="block font-medium">{ROLES[r].name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {ROLES[r].title}
                    </span>
                  </span>
                  {unread[r] ? (
                    <span className="text-xs font-medium text-primary tabular">
                      {unread[r]} new
                    </span>
                  ) : null}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="gap-2.5 px-2 py-1.5"
            onClick={() => window.dispatchEvent(new Event("dd:tour"))}
          >
            <Compass />
            Take the tour
          </DropdownMenuItem>
          <DropdownMenuItem
            className="gap-2.5 px-2 py-1.5"
            onClick={() => setPhoneOpen(true)}
          >
            <Smartphone />
            Open on your phone
          </DropdownMenuItem>
          <DropdownMenuItem
            className="gap-2.5 px-2 py-1.5"
            render={<Link href="/settings" />}
            onClick={() => role === "tech" && switchRole("office", "/settings")}
          >
            <Settings2 />
            Settings and connections
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <PhoneDialog
        url={phoneUrl}
        open={phoneOpen}
        onOpenChange={setPhoneOpen}
      />
    </>
  );
}

function Count({ n }: { n: number }) {
  return (
    <motion.span
      key={n}
      initial={{ scale: 0.4, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 520, damping: 20 }}
      className="min-w-5 rounded-full bg-sidebar-primary px-1.5 text-center text-[11px] leading-5 font-semibold text-sidebar-primary-foreground tabular"
    >
      {n}
    </motion.span>
  );
}

function Logo() {
  return (
    <span className="flex size-7 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
      <svg
        viewBox="0 0 20 20"
        className="size-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden
      >
        <path d="M3 6h14M3 10h9M3 14h5" strokeLinecap="round" />
        <circle cx="15" cy="14" r="2.5" />
      </svg>
    </span>
  );
}
