import { notFound } from "next/navigation";
import { snapshot } from "@/lib/store";
import { WorkOrderView } from "@/components/work-order/work-order-view";

export const dynamic = "force-dynamic";

export default async function WorkOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const snap = snapshot();
  if (!snap.workOrders.some((w) => w.id === id)) notFound();
  return <WorkOrderView initial={snap} id={id} />;
}
