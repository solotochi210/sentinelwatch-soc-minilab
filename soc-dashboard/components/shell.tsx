"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";

const NAV = [
  { href: "/", label: "Overview" },
  { href: "/alerts", label: "Alerts" },
  { href: "/incidents", label: "Incidents" },
  { href: "/logs", label: "Logs" },
  { href: "/rules", label: "Rules" },
  { href: "/pipeline", label: "Pipeline" },
];

export function Shell({
  children,
  mode,
  counts,
}: {
  children: React.ReactNode;
  mode: "demo" | "hybrid" | "live";
  counts: { alerts: number; incidents: number };
}): React.ReactElement {
  const pathname = usePathname();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);

  async function simulate(action: "replay" | "reset"): Promise<void> {
    setMsg(null);
    const res = await fetch("/api/simulate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action }),
    });
    if (!res.ok) {
      setMsg("simulate failed");
      return;
    }
    start(() => router.refresh());
  }

  const modeLabel =
    mode === "demo" ? "DEMO FEED" : mode === "hybrid" ? "HYBRID" : "LIVE FEED";
  const modeColor =
    mode === "live" ? "text-nominal" : mode === "hybrid" ? "text-warn" : "text-accent";

  return (
    <div className="grid-bg min-h-screen">
      <div className="scanline fixed inset-0 z-0 opacity-40" />
      <div className="relative z-10 mx-auto flex min-h-screen max-w-[1440px]">
        <aside className="hidden w-56 shrink-0 border-r border-line bg-void/80 p-4 md:block">
          <Link href="/" className="block">
            <p className="font-mono text-[11px] tracking-[0.28em] text-accent">SENTINELWATCH</p>
            <p className="mt-1 text-sm text-ink">SOC Mini-Lab</p>
          </Link>
          <nav className="mt-8 flex flex-col gap-1">
            {NAV.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-sm px-2 py-1.5 font-mono text-xs tracking-wide ${
                    active
                      ? "bg-raised text-accent"
                      : "text-mute hover:bg-raised hover:text-ink"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-8 space-y-2 border-t border-line pt-4">
            <button
              type="button"
              onClick={() => void simulate("replay")}
              className="w-full rounded-sm border border-accent/30 bg-accent/10 px-2 py-1.5 font-mono text-[11px] uppercase tracking-wider text-accent hover:bg-accent/20"
            >
              {pending ? "Running…" : "Replay campaign"}
            </button>
            <button
              type="button"
              onClick={() => void simulate("reset")}
              className="w-full rounded-sm border border-line px-2 py-1.5 font-mono text-[11px] uppercase tracking-wider text-mute hover:text-ink"
            >
              Reset demo
            </button>
            {msg ? <p className="text-[11px] text-crit">{msg}</p> : null}
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-void/90 px-4 py-3">
            <div className="flex items-center gap-3 md:hidden">
              <p className="font-mono text-[11px] tracking-[0.28em] text-accent">SENTINELWATCH</p>
            </div>
            <div className="flex flex-wrap items-center gap-4 font-mono text-[11px] uppercase tracking-wider">
              <span className={modeColor}>{modeLabel}</span>
              <span className="text-mute">alerts {counts.alerts}</span>
              <span className="text-mute">open inc {counts.incidents}</span>
            </div>
            <nav className="flex flex-wrap gap-2 md:hidden">
              {NAV.map((item) => (
                <Link key={item.href} href={item.href} className="font-mono text-[11px] text-mute">
                  {item.label}
                </Link>
              ))}
            </nav>
          </header>
          <main className="flex-1 px-4 py-5 md:px-6">{children}</main>
          <footer className="border-t border-line px-4 py-2 font-mono text-[10px] uppercase tracking-wider text-mute">
            Detection pipeline · MITRE-mapped rules · demo store is in-memory (resets on serverless cold start)
          </footer>
        </div>
      </div>
    </div>
  );
}
