// Page title row: title left, primary actions right. Wraps on small screens.
import type { ReactNode } from "react";

export function PageHeader({ title, meta, actions }: { title: string; meta?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="z-20 flex min-h-14 shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b bg-background/95 px-4 py-2.5 backdrop-blur md:sticky md:top-0 md:px-6">
      <h1 className="text-lg font-semibold tracking-tight md:text-xl">{title}</h1>
      {meta ? <div className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">{meta}</div> : null}
      {actions ? <div className="flex w-full flex-wrap items-center gap-2 sm:ml-auto sm:w-auto">{actions}</div> : null}
    </header>
  );
}
