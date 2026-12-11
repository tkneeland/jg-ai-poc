import { PageHeader } from "@/components/shell/page-header";
import { SettingsView } from "@/components/settings/settings-view";
import { snapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

export default function SettingsPage() {
  const initial = snapshot();
  return (
    <>
      <PageHeader title="Settings" />
      <SettingsView initial={initial} />
    </>
  );
}
