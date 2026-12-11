// iOS navigation-push motion (like opening a Messages thread): the new screen slides in from the
// right edge over the old one, which drifts left by a third and dims. Back reverses it.
import type { Transition, Variants } from "motion/react";

export const PUSH: Transition = { type: "tween", duration: 0.42, ease: [0.32, 0.72, 0, 1] };

/** custom = direction: 1 push (going deeper), -1 pop (going back). */
export const pushVariants: Variants = {
  enter: (dir: number) => (dir >= 0 ? { x: "100%", zIndex: 2, filter: "brightness(1)" } : { x: "-30%", zIndex: 1, filter: "brightness(0.9)" }),
  // The deeper screen is always on top: the entering one on push, the leaving one on pop.
  center: (dir: number) => ({ x: 0, zIndex: dir >= 0 ? 2 : 1, filter: "brightness(1)" }),
  exit: (dir: number) => (dir >= 0 ? { x: "-30%", zIndex: 1, filter: "brightness(0.9)" } : { x: "100%", zIndex: 2, filter: "brightness(1)" }),
};

export const PUSH_SHADOW = "shadow-[-10px_0_30px_rgba(0,0,0,0.12)]";
