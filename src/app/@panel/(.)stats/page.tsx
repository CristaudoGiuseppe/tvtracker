import type { Metadata } from "next";
import { Panel } from "@/components/panel";
import { Stats } from "@/components/stats";

export const metadata: Metadata = { title: "Statistiche" };
export const dynamic = "force-dynamic";

/** Opened from a link: slides over the page you are on. */
export default function StatsPanel() {
  return (
    <Panel path="/stats" title="Statistiche">
      <Stats />
    </Panel>
  );
}
