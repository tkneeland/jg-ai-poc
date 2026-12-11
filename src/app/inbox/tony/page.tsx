import { redirect } from "next/navigation";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { m } = await searchParams;
  redirect(`/inbox?box=tony${typeof m === "string" ? `&m=${m}` : ""}`);
}
