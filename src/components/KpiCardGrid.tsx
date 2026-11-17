import React from "react";

export interface KpiCardProps {
  label: string;
  value: React.ReactNode;
  tone?: string;
  target?: string;
  tooltipText?: string;
}

function resolveToneColor(tone?: string): string | undefined {
  if (!tone || tone === "text-[var(--text-primary)]") {
    return "var(--text-primary)";
  }
  if (
    tone === "finance-emerald" ||
    tone === "emerald" ||
    tone === "save" ||
    tone === "text-[var(--save)]" ||
    tone === "text-[var(--accent-save)]" ||
    tone === "text-emerald-600" ||
    tone === "text-emerald-700"
  ) {
    return "var(--accent-save)";
  }
  if (
    tone === "finance-rose" ||
    tone === "rose" ||
    tone === "danger" ||
    tone === "text-[var(--danger)]" ||
    tone === "text-rose-600" ||
    tone === "text-rose-700"
  ) {
    return "var(--danger)";
  }
  if (
    tone === "gold" ||
    tone === "accent-gold" ||
    tone === "text-[var(--accent-gold)]"
  ) {
    return "var(--accent-gold)";
  }
  if (
    tone === "finance-neutral" ||
    tone === "neutral" ||
    tone === "text-[var(--text-muted)]"
  ) {
    return "var(--text-muted)";
  }
  return undefined;
}

export function KpiCardGrid({ cards }: { cards: Array<KpiCardProps> }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((c, i) => (
        <div
          key={`${c.label}-${i}`}
          className="min-w-0 p-4 flex flex-col relative overflow-hidden glass-panel"
          style={{ borderRadius: "var(--radius)" }}
        >
          {c.tooltipText ? (
            <p
              title={c.tooltipText}
              className="truncate text-xs cursor-help underline decoration-dotted underline-offset-4"
              style={{ color: "var(--text-muted)" }}
            >
              {c.label}
            </p>
          ) : (
            <p
              className="truncate text-xs"
              style={{ color: "var(--text-muted)" }}
            >
              {c.label}
            </p>
          )}

          <div
            className={`truncate text-lg sm:text-xl font-bold mt-1 ${c.tone || ""}`}
            style={{ color: resolveToneColor(c.tone) }}
          >
            {c.value}
          </div>

          {c.target && (
            <p
              className="truncate text-[10px] sm:text-xs mt-2 font-medium"
              style={{ color: "var(--text-secondary)" }}
            >
              {c.target}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
