import { LogExplorer, LogsHeading } from "@/components/log-explorer";
import { getSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

export default function LogsPage(): React.ReactElement {
  const events = getSnapshot().events;
  return (
    <div className="space-y-4">
      <LogsHeading />
      <LogExplorer events={events} />
    </div>
  );
}
