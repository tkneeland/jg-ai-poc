// Real email over IMAP/SMTP (grill decision 2). Credentials come from .env.local and never leave the server.
import "server-only";
import nodemailer from "nodemailer";
import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";

export const emailConfigured = () => {
  const e = process.env;
  return Boolean(e.EMAIL_USER && e.EMAIL_PASSWORD && e.EMAIL_IMAP_HOST && e.EMAIL_SMTP_HOST);
};

export const serviceDeskAddress = () => process.env.EMAIL_USER ?? "service_desk.poc@gmx.com";

let transporter: ReturnType<typeof nodemailer.createTransport> | null = null;
function smtp() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_SMTP_HOST,
      port: Number(process.env.EMAIL_SMTP_PORT ?? 587),
      secure: false,
      requireTLS: true,
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASSWORD },
    });
  }
  return transporter;
}

export async function sendLiveEmail(opts: { to: string; subject: string; text: string; inReplyTo?: string }): Promise<string> {
  const info = await smtp().sendMail({
    from: `Service Desk <${serviceDeskAddress()}>`,
    to: opts.to,
    subject: opts.subject,
    text: opts.text,
    ...(opts.inReplyTo ? { inReplyTo: opts.inReplyTo, references: opts.inReplyTo } : {}),
  });
  return info.messageId;
}

export interface InboundEmail {
  messageId: string;
  fromName: string;
  fromEmail: string;
  subject: string;
  body: string;
  date: Date;
}

/** Fetch unread mail received since `since`, mark it read. Skips messages this app sent itself (by Message-ID). */
export async function fetchNewEmails(since: Date, sentByUs: Set<string>): Promise<InboundEmail[]> {
  const client = new ImapFlow({
    host: process.env.EMAIL_IMAP_HOST!,
    port: Number(process.env.EMAIL_IMAP_PORT ?? 993),
    secure: true,
    auth: { user: process.env.EMAIL_USER!, pass: process.env.EMAIL_PASSWORD! },
    logger: false,
  });
  await client.connect();
  const out: InboundEmail[] = [];
  const lock = await client.getMailboxLock("INBOX");
  try {
    const uids = (await client.search({ seen: false, since }, { uid: true })) || [];
    for (const uid of uids) {
      const msg = await client.fetchOne(String(uid), { source: true }, { uid: true });
      if (!msg || !msg.source) continue;
      const parsed = await simpleParser(msg.source);
      const from = parsed.from?.value?.[0];
      const fromEmail = (from?.address ?? "").toLowerCase();
      await client.messageFlagsAdd(String(uid), ["\\Seen"], { uid: true });
      if (!fromEmail || (parsed.messageId && sentByUs.has(parsed.messageId))) continue;
      out.push({
        messageId: parsed.messageId ?? `uid-${uid}`,
        fromName: from?.name || fromEmail.split("@")[0],
        fromEmail,
        subject: parsed.subject ?? "(no subject)",
        body: stripQuoted((parsed.text ?? "").trim()),
        date: parsed.date ?? new Date(),
      });
    }
  } finally {
    lock.release();
    await client.logout();
  }
  return out;
}

/** Drop quoted reply history ("On ... wrote:" / "> " lines) so Claude reads only the new message. */
function stripQuoted(text: string) {
  const lines = text.split(/\r?\n/);
  const cut = lines.findIndex((l) => /^On .+wrote:$/.test(l.trim()) || /^-----Original Message-----/.test(l.trim()) || /^From: .+/.test(l.trim()));
  const kept = (cut > 0 ? lines.slice(0, cut) : lines).filter((l) => !l.startsWith(">"));
  return kept.join("\n").trim();
}
