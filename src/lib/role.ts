// Demo "signed in as" profile. Switching it changes what the Inbox tab shows (A22).
// The technician profile swaps the whole app for the phone app (A27).
export type Role = "office" | "marcy" | "tony" | "tech";
export type MailboxId = "client" | "marcy" | "tony";

export const ROLE_COOKIE = "dd_role";

export const ROLES: Record<Role, { name: string; title: string; initials: string; mailbox: MailboxId | null; inbox: string }> = {
  office: { name: "Office", title: "Service desk", initials: "SD", mailbox: "client", inbox: "Service desk inbox" },
  marcy: { name: "Marcy", title: "Billing · estimates", initials: "MA", mailbox: "marcy", inbox: "Marcy's inbox" },
  tony: { name: "Tony", title: "Dispatch", initials: "TO", mailbox: "tony", inbox: "Tony's inbox" },
  tech: { name: "Luis Ortega", title: "Technician · phone app", initials: "LO", mailbox: null, inbox: "" },
};

export function parseRole(v: string | undefined | null): Role {
  return v === "marcy" || v === "tony" || v === "tech" ? v : "office";
}

export function roleForMailbox(m: string | undefined | null): Role | null {
  return m === "marcy" ? "marcy" : m === "tony" ? "tony" : m === "client" ? "office" : null;
}
