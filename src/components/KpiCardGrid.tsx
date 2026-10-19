import React from "react";

export interface KpiCardProps {
  label: string;
  value: React.ReactNode;
  tone?: string;
  target?: string;
  tooltipText?: string;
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
            style={{
              color:
                c.tone === "finance-emerald" || c.tone === "save"
                  ? "var(--accent-save)"
                  : c.tone === "finance-rose" ||
                      c.tone === "danger" ||
                      c.tone === "rose"
                    ? "var(--danger)"
                    : c.tone === "gold" || c.tone === "accent-gold"
                      ? "var(--accent-gold)"
                      : c.tone === "finance-neutral"
                        ? "var(--text-muted)"
                        : "var(--text-primary)",
            }}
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
