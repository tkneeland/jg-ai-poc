import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { lanUrl } from "@/lib/lan";
import { IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { TopNav } from "@/components/shell/top-nav";
import { TechShell } from "@/components/shell/tech-shell";
import { Tour } from "@/components/shell/tour";
import { Toaster } from "@/components/ui/sonner";
import { snapshot } from "@/lib/store";
import { ROLES, ROLE_COOKIE, parseRole, type Role } from "@/lib/role";

const plexSans = IBM_Plex_Sans({ variable: "--font-plex-sans", subsets: ["latin"], weight: ["400", "500", "600"] });
const plexMono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: "Dispatch Desk · Auto-coordinator",
  description: "Automates coordinator intake, estimates, client replies and dispatch hand-off.",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const snap = snapshot();
  const role = parseRole((await cookies()).get(ROLE_COOKIE)?.value);
  const unread = (r: Role) => snap.emails.filter((e) => e.mailbox === ROLES[r].mailbox && e.read === false).length;
  const phoneUrl = lanUrl((await headers()).get("host"));
  const initialUnread = { office: unread("office"), marcy: unread("marcy"), tony: unread("tony"), tech: 0 };
  return (
    <html lang="en" className={`${plexSans.variable} ${plexMono.variable} h-full antialiased`}>
      <body className="flex h-svh flex-col overflow-hidden bg-background">
        {role === "tech" ? (
          <TechShell snap={snap} integrations={snap.integrations} initialUnread={initialUnread} phoneUrl={phoneUrl} />
        ) : (
          <>
            <TopNav role={role} integrations={snap.integrations} initialUnread={initialUnread} phoneUrl={phoneUrl} />
            <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto">{children}</main>
          </>
        )}
        <Tour liveEmail={snap.integrations.email.mode === "live"} />
        <Toaster position="bottom-right" />
      </body>
    </html>
  );
}
