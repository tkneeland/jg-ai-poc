"use client";
import { ClientMark } from "@/components/dd/badges";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { money } from "@/lib/format";
import type { Client } from "@/lib/types";

const INTAKE: Record<Client["intakeChannel"], string> = {
  email: "Email",
  portal: "Portal",
  field_desk: "Field Desk",
};

export function ClientsTable({ clients }: { clients: Client[] }) {
  return (
    <div className="rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="pl-4">Client</TableHead>
            <TableHead>Intake</TableHead>
            <TableHead className="text-right">NTE cap</TableHead>
            <TableHead>Contracted services</TableHead>
            <TableHead className="pr-4">Contact</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {clients.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={5} className="py-6 text-center text-muted-foreground">
                No clients configured.
              </TableCell>
            </TableRow>
          ) : (
            clients.map((c) => (
              <TableRow key={c.id} className="align-top">
                <TableCell className="pl-4 align-top">
                  <div className="flex items-center gap-2.5">
                    <ClientMark client={c} size="sm" />
                    <span className="font-medium">{c.name}</span>
                  </div>
                </TableCell>
                <TableCell className="align-top pt-3">{INTAKE[c.intakeChannel]}</TableCell>
                <TableCell className="tabular align-top pt-3 text-right">{money(c.nteCap)}</TableCell>
                <TableCell className="align-top pt-3 whitespace-normal">
                  {c.priceBook.length === 0 ? (
                    <span className="text-muted-foreground">None, every job needs an estimate</span>
                  ) : (
                    <ul className="flex flex-col gap-0.5">
                      {c.priceBook.map((p) => (
                        <li key={p.service}>
                          {p.service} <span className="text-muted-foreground">·</span>{" "}
                          <span className="tabular">{money(p.price)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </TableCell>
                <TableCell className="pr-4 align-top pt-3 font-mono text-xs text-muted-foreground">{c.contactEmail}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
