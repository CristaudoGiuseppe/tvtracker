import type { Metadata } from "next";
import { Panel } from "@/components/panel";
import { Settings } from "@/components/settings";

export const metadata: Metadata = { title: "Impostazioni" };
export const dynamic = "force-dynamic";

/** Opened from a link: slides over the page you are on. */
export default function SettingsPanel() {
  return (
    <Panel path="/settings" title="Impostazioni">
      <Settings />
    </Panel>
  );
}
