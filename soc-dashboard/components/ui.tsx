import type { IncidentStatus, Severity } from "@/lib/types";

export function Panel({
  children,
  className = "",
  padded = true,
}: {
  children: React.ReactNode;
  className?: string;
  padded?: boolean;
}): React.ReactElement {
  return (
    <section
      className={`corner-frame rounded-sm border border-line bg-panel ${padded ? "p-4" : ""} ${className}`}
    >
      {children}
    </section>
  );
}

export function Eyebrow({ children }: { children: React.ReactNode }): React.ReactElement {
  return (
    <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-mute">{children}</p>
  );
}

export function SeverityBadge({ severity }: { severity: Severity }): React.ReactElement {
  const styles: Record<Severity, string> = {
    critical: "border-crit/40 bg-crit/10 text-crit",
    high: "border-warn/40 bg-warn/10 text-warn",
    medium: "border-info/40 bg-info/10 text-info",
    low: "border-line bg-raised text-mute",
    info: "border-line bg-raised text-accent",
  };
  return (
    <span
      className={`inline-flex items-center rounded-sm border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${styles[severity]}`}
    >
      {severity}
    </span>
  );
}

export function StatusBadge({ status }: { status: IncidentStatus }): React.ReactElement {
  const styles: Record<IncidentStatus, string> = {
    open: "text-crit",
    investigating: "text-warn",
    contained: "text-info",
    resolved: "text-nominal",
  };
  return (
    <span className={`font-mono text-[11px] uppercase tracking-wider ${styles[status]}`}>
      {status}
    </span>
  );
}

export function MitreTag({ id }: { id: string }): React.ReactElement {
  return (
    <span className="inline-flex rounded-sm border border-accent/20 bg-accent/5 px-1.5 py-0.5 font-mono text-[10px] text-accent">
      {id}
    </span>
  );
}

export function Kpi({
  label,
  value,
  hint,
  tone = "ink",
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: "ink" | "crit" | "warn" | "nominal" | "accent";
}): React.ReactElement {
  const color = {
    ink: "text-ink",
    crit: "text-crit",
    warn: "text-warn",
    nominal: "text-nominal",
    accent: "text-accent",
  }[tone];
  return (
    <Panel>
      <Eyebrow>{label}</Eyebrow>
      <p className={`mt-2 font-mono text-3xl ${color}`}>{value}</p>
      {hint ? <p className="mt-1 text-xs text-mute">{hint}</p> : null}
    </Panel>
  );
}

export function EmptyState({
  title,
  body,
}: {
  title: string;
  body: string;
}): React.ReactElement {
  return (
    <div className="px-3 py-10 text-center">
      <p className="font-mono text-xs uppercase tracking-[0.18em] text-mute">{title}</p>
      <p className="mt-2 text-sm text-mute">{body}</p>
    </div>
  );
}
