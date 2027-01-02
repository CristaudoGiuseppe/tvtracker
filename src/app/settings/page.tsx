import type { Metadata } from "next";
import { Panel } from "@/components/panel";
import { Settings } from "@/components/settings";
import WatchPage from "../page";

export const metadata: Metadata = { title: "Impostazioni" };
export const dynamic = "force-dynamic";

/** Opened from its address: the same panel, over Guarda. */
export default function SettingsPage() {
  return (
    <>
      <WatchPage />
      <Panel path="/settings" title="Impostazioni" direct>
        <Settings />
      </Panel>
    </>
  );
}
