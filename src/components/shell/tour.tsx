"use client";
// Guided tour (A33): a spotlight walks through the demo, switching profile and page as it goes.
// Opt-in: a small first-visit prompt, or "Take the tour" in the profile menu. Step survives the
// page reloads that profile switches cause (sessionStorage).
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ROLE_COOKIE, parseRole, type Role } from "@/lib/role";
import { setRoleCookie } from "./top-nav";

type Step = { role: Role; path: string; target: string; title: string; body: string };

const STEPS: Step[] = [
  {
    role: "office",
    path: "/",
    target: "lanes",
    title: "Every request becomes a card",
    body: "Client emails turn into work orders on their own. Claude moves each one through these lanes.",
  },
  {
    role: "office",
    path: "/",
    target: "attention",
    title: "Jobs that need a person",
    body: "Claude handles the rest. Click a box to find them.",
  },
  {
    role: "office",
    path: "/",
    target: "simulate",
    title: "Try it",
    body: "Send a test request here. Claude reads it the same way it reads real email.",
  },
  {
    role: "office",
    path: "/work-orders/WO-1041",
    target: "ai",
    title: "Claude shows its work",
    body: "What it read, where it sent the job and why. About half a cent per email.",
  },
  {
    role: "office",
    path: "/work-orders/WO-1041",
    target: "profile",
    title: "See it as anyone",
    body: "Switch between the office, Marcy, Tony and a technician.",
  },
  {
    role: "marcy",
    path: "/inbox?box=marcy&m=m-1043-marcy",
    target: "inbox",
    title: "Marcy's estimate requests",
    body: "She replies in plain words. Claude reads the amount, warns the client if it's over cap, and dispatches anyway.",
  },
  {
    role: "tony",
    path: "/dispatch",
    target: "dispatch",
    title: "Tony assigns a tech",
    body: "Jobs from the desk land here and in his email. Pick a tech and the job goes to their phone.",
  },
  {
    role: "tech",
    path: "/tech",
    target: "phone",
    title: "The technician's phone",
    body: "A job can't be closed without before and after photos.",
  },
];

const STEP_KEY = "dd_tour_step";
const SEEN_KEY = "dd_tour_seen";
const PAD = 6;

type Rect = { top: number; left: number; width: number; height: number };

function cookieRole(): Role {
  const m = document.cookie.match(new RegExp(`(?:^|; )${ROLE_COOKIE}=([^;]*)`));
  return parseRole(m?.[1]);
}

/** First matching element that is actually on screen (the tech shell renders two profile buttons). */
function findTarget(id: string): HTMLElement | null {
  const all = document.querySelectorAll<HTMLElement>(`[data-tour="${id}"]`);
  for (const el of all) if (el.getClientRects().length && el.offsetWidth > 0) return el;
  return null;
}

// With the live inbox connected, the "Try it" step can point at the real address.
const LIVE_TRY_IT = "Send a test request here, or email service_desk.poc@gmx.com for real.";

export function Tour({ liveEmail = false }: { liveEmail?: boolean }) {
  const router = useRouter();
  const path = usePathname();
  const [step, setStep] = useState<number | null>(() => {
    if (typeof window === "undefined") return null;
    const v = sessionStorage.getItem(STEP_KEY);
    return v === null ? null : Number(v);
  });
  const [rect, setRect] = useState<Rect | "none" | null>(null);
  const [prompt, setPrompt] = useState(false);
  const navigatedFor = useRef<number | null>(null);

  const go = useCallback((n: number | null) => {
    setRect(null);
    navigatedFor.current = null;
    if (n === null || n < 0 || n >= STEPS.length) {
      sessionStorage.removeItem(STEP_KEY);
      setStep(null);
      return;
    }
    sessionStorage.setItem(STEP_KEY, String(n));
    setStep(n);
  }, []);

  // Finishing the tour lands back on the board as the office.
  const finish = useCallback(() => {
    go(null);
    setRoleCookie("office");
    router.push("/");
    router.refresh();
  }, [go, router]);

  // Start from the profile menu.
  useEffect(() => {
    const start = () => {
      localStorage.setItem(SEEN_KEY, "1");
      setPrompt(false);
      go(0);
    };
    window.addEventListener("dd:tour", start);
    return () => window.removeEventListener("dd:tour", start);
  }, [go]);

  // First visit: offer the tour once, quietly.
  useEffect(() => {
    const t = setTimeout(() => {
      if (!localStorage.getItem(SEEN_KEY) && sessionStorage.getItem(STEP_KEY) === null) setPrompt(true);
    }, 1400);
    return () => clearTimeout(t);
  }, []);

  // Get to the step's profile and page, then follow its target on screen.
  useEffect(() => {
    if (step === null) return;
    const s = STEPS[step];
    const wantPath = s.path.split("?")[0];
    if (navigatedFor.current !== step && (cookieRole() !== s.role || path !== wantPath || s.path.includes("?"))) {
      navigatedFor.current = step;
      setRoleCookie(s.role);
      router.push(s.path);
      router.refresh();
    }
    navigatedFor.current = step;

    let scrolled = false;
    let waited = 0;
    const t = setInterval(() => {
      const el = findTarget(s.target);
      if (!el) {
        waited += 150;
        if (waited > 6000) setRect((r) => r ?? "none");
        return;
      }
      if (!scrolled) {
        scrolled = true;
        el.scrollIntoView({ block: "center", behavior: "smooth" });
      }
      const b = el.getBoundingClientRect();
      setRect((r) =>
        r && r !== "none" && Math.abs(r.top - b.top) < 1 && Math.abs(r.left - b.left) < 1 && Math.abs(r.width - b.width) < 1 && Math.abs(r.height - b.height) < 1
          ? r
          : { top: b.top, left: b.left, width: b.width, height: b.height },
      );
    }, 150);
    return () => clearInterval(t);
  }, [step, path, router]);

  // Keyboard: arrows to move, Escape to leave.
  useEffect(() => {
    if (step === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") go(null);
      else if (e.key === "ArrowRight") {
        if (step + 1 >= STEPS.length) finish();
        else go(step + 1);
      }
      else if (e.key === "ArrowLeft" && step > 0) go(step - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, go, finish]);

  const base = step === null ? null : STEPS[step];
  const s = base && liveEmail && base.target === "simulate" ? { ...base, body: LIVE_TRY_IT } : base;
  const last = step === STEPS.length - 1;

  return (
    <>
      <AnimatePresence>
        {prompt && step === null ? (
          <motion.div
            key="prompt"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            className="fixed bottom-4 left-4 z-[70] flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-xl border bg-popover py-2.5 pr-2 pl-4 text-sm text-popover-foreground shadow-lg"
          >
            <span>New here? A two-minute tour.</span>
            <Button
              size="sm"
              onClick={() => {
                localStorage.setItem(SEEN_KEY, "1");
                setPrompt(false);
                go(0);
              }}
            >
              Start
            </Button>
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label="Dismiss"
              onClick={() => {
                localStorage.setItem(SEEN_KEY, "1");
                setPrompt(false);
              }}
            >
              <X />
            </Button>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {s && rect ? <Spotlight key="tour" rect={rect} step={step!} s={s} last={last} go={go} finish={finish} /> : null}
      </AnimatePresence>
    </>
  );
}

function Spotlight({
  rect,
  step,
  s,
  last,
  go,
  finish,
}: {
  rect: Rect | "none";
  step: number;
  s: Step;
  last: boolean;
  go: (n: number | null) => void;
  finish: () => void;
}) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const w = Math.min(340, vw - 24);
  const hole =
    rect === "none"
      ? { top: vh / 2, left: vw / 2, width: 0, height: 0 }
      : { top: rect.top - PAD, left: rect.left - PAD, width: rect.width + PAD * 2, height: rect.height + PAD * 2 };

  // Card below the target if it fits, above if not, then beside it, else pinned to the bottom of the screen.
  let pos: React.CSSProperties;
  const left = Math.max(12, Math.min(vw - w - 12, hole.left + hole.width / 2 - w / 2));
  if (rect === "none") pos = { top: vh / 2 - 80, left: (vw - w) / 2 };
  else if (vh - (hole.top + hole.height) > 210) pos = { top: hole.top + hole.height + 12, left };
  else if (hole.top > 210) pos = { bottom: vh - hole.top + 12, left };
  else if (vw - (hole.left + hole.width) > w + 32) pos = { top: Math.max(12, hole.top + hole.height / 2 - 80), left: hole.left + hole.width + 20 };
  else if (hole.left > w + 32) pos = { top: Math.max(12, hole.top + hole.height / 2 - 80), left: hole.left - w - 20 };
  else pos = { bottom: 20, left: (vw - w) / 2 };

  return (
    <motion.div className="pointer-events-none fixed inset-0 z-[70]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div
        className="absolute rounded-xl ring-2 ring-white/80"
        style={{ boxShadow: "0 0 0 9999px rgb(12 12 16 / 0.55)" }}
        initial={false}
        animate={hole}
        transition={{ type: "spring", stiffness: 260, damping: 32 }}
      />
      <motion.div
        key={step}
        role="dialog"
        aria-label={s.title}
        className="pointer-events-auto absolute rounded-xl border bg-popover p-4 text-popover-foreground shadow-2xl"
        style={{ ...pos, width: w }}
        initial={{ opacity: 0, y: 8, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 380, damping: 30 }}
      >
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium text-muted-foreground tabular">
              {step + 1} of {STEPS.length}
            </p>
            <h3 className="mt-0.5 text-[15px] font-semibold">{s.title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
          </div>
          <Button size="icon-sm" variant="ghost" className="-mt-1 -mr-1" aria-label="End tour" onClick={() => go(null)}>
            <X />
          </Button>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <div className="flex flex-1 gap-1" aria-hidden>
            {STEPS.map((_, i) => (
              <span key={i} className={i === step ? "h-1.5 w-4 rounded-full bg-primary transition-all" : "size-1.5 rounded-full bg-muted-foreground/30 transition-all"} />
            ))}
          </div>
          {step > 0 ? (
            <Button size="sm" variant="ghost" onClick={() => go(step - 1)}>
              Back
            </Button>
          ) : null}
          <Button size="sm" onClick={() => (last ? finish() : go(step + 1))}>
            {last ? "Done" : "Next"}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}
