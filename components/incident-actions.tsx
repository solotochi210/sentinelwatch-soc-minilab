"use client";

import { useRouter } from "next/navigation";
import { INCIDENT_STATUSES, type IncidentStatus } from "@/lib/types";

export function IncidentActions({
  id,
  status,
}: {
  id: string;
  status: IncidentStatus;
}): React.ReactElement {
  const router = useRouter();

  async function onChange(next: IncidentStatus): Promise<void> {
    await fetch(`/api/incidents/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    router.refresh();
  }

  return (
    <label className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-mute">
      Status
      <select
        className="rounded-sm border border-line bg-raised px-2 py-1 text-ink"
        value={status}
        onChange={(e) => void onChange(e.target.value as IncidentStatus)}
      >
        {INCIDENT_STATUSES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
    </label>
  );
}
