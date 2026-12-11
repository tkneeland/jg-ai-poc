import { snapshot } from "@/lib/store";
import { PageHeader } from "@/components/shell/page-header";
import { Board } from "@/components/board/board";
import { BoardActions } from "@/components/board/board-actions";

export const dynamic = "force-dynamic";

export default function WorkOrdersPage() {
  const snap = snapshot();
  return (
    <div className="flex flex-col md:h-full md:min-h-0">
      <PageHeader title="Work orders" actions={<BoardActions emailMode={snap.integrations.email.mode} />} />
      <Board initial={snap} />
    </div>
  );
}
