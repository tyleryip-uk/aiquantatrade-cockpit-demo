import { Dashboard } from "@/components/Dashboard";
import { getSnapshot } from "@/lib/data";

// Always render fresh so heartbeats and live data are current.
export const dynamic = "force-dynamic";

export default async function Page() {
  const snapshot = await getSnapshot();
  return <Dashboard snapshot={snapshot} now={new Date()} />;
}
