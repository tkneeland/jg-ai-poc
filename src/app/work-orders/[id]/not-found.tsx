import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shell/page-header";

export default function WorkOrderNotFound() {
  return (
    <>
      <PageHeader title="Work order not found" />
      <div className="px-6 py-8 text-sm">
        <p className="text-muted-foreground">This work order doesn&apos;t exist. It may have been cleared when the demo was reset.</p>
        <Link href="/" className="mt-3 inline-flex items-center gap-1.5 font-medium text-primary hover:underline">
          <ArrowLeft className="size-4" />
          Back to the board
        </Link>
      </div>
    </>
  );
}
