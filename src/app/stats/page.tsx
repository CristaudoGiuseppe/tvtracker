import type { Metadata } from "next";
import { Panel } from "@/components/panel";
import { Stats } from "@/components/stats";
import WatchPage from "../page";

export const metadata: Metadata = { title: "Statistiche" };
export const dynamic = "force-dynamic";

/** Opened from its address: the same panel, over Guarda. */
export default function StatsPage() {
  return (
    <>
      <WatchPage />
      <Panel path="/stats" title="Statistiche" direct>
        <Stats />
      </Panel>
    </>
  );
}
