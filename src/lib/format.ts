import { formatDistanceToNowStrict, format } from "date-fns";

export const money = (n?: number) => (n === undefined ? "—" : `$${Math.round(n).toLocaleString("en-US")}`);

export const ago = (iso: string) => {
  const d = Date.now() - Date.parse(iso);
  if (d < 60_000) return "just now";
  return `${formatDistanceToNowStrict(new Date(iso))} ago`;
};

export const stamp = (iso: string) => format(new Date(iso), "MMM d, h:mm a");

/** "Dana Whitfield <dana@x.com>" → { name, email } */
export function parseAddress(s: string) {
  const m = s.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/);
  return m ? { name: m[1].trim() || m[2], email: m[2] } : { name: s, email: s };
}
