import { Eyebrow, MitreTag, Panel, SeverityBadge } from "@/components/ui";
import { RULE_LIBRARY, serializeRule } from "@/lib/pipeline";

export const dynamic = "force-dynamic";

export default function RulesPage(): React.ReactElement {
  const rules = RULE_LIBRARY.map(serializeRule);

  return (
    <div className="space-y-4">
      <div>
        <Eyebrow>Detection engineering</Eyebrow>
        <h1 className="mt-1 text-2xl font-medium">Rule library</h1>
        <p className="mt-1 max-w-2xl text-sm text-mute">
          Single source of truth in <code className="text-accent">lib/pipeline.ts</code>. Every
          rule cites a real MITRE ATT&CK technique. Correlation (brute force, spray, kill chain)
          runs after these per-event matchers.
        </p>
      </div>
      <div className="grid gap-3">
        {rules.map((rule) => (
          <Panel key={rule.id}>
            <div className="flex flex-wrap items-center gap-2">
              <SeverityBadge severity={rule.severity} />
              <h2 className="text-base">{rule.name}</h2>
              <span className="font-mono text-[11px] text-mute">{rule.id}</span>
            </div>
            <p className="mt-2 text-sm text-mute">{rule.description}</p>
            <p className="mt-2 font-mono text-[11px] text-mute">{rule.logic}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {rule.mitre.map((m) => (
                <a
                  key={m.id}
                  href={`https://attack.mitre.org/techniques/${m.id.replace(".", "/")}/`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2"
                >
                  <MitreTag id={m.id} />
                  <span className="text-xs text-mute">
                    {m.name} · {m.tactic}
                  </span>
                </a>
              ))}
            </div>
          </Panel>
        ))}
      </div>
    </div>
  );
}
