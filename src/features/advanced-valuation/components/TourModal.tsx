"use client";

import React from "react";
import {
  useT,
  useStockStore,
} from "@/features/advanced-valuation/store/useStockStore";
import { GlassPanel } from "./ui/GlassPanel";
import { PillButton } from "./ui/PillButton";

/** Guided Tour welcome modal: FEATURES.md §9 */
export const TourModal: React.FC = () => {
  const t = useT();
  const showTour = useStockStore((s: any) => s.showTour);
  const setShowTour = useStockStore((s: any) => s.setShowTour);

  if (!showTour) return null;

  const steps = [t("tourSearch"), t("tourAssumptions"), t("tourValue")];

  const begin = () => {
    setShowTour(false);
    // Scroll the user through the flow starting at search
    document.querySelector('[data-tour="search"]')?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("welcomeTitle")}
      className="fixed inset-0 z-[2000] flex items-center justify-center p-4"
      style={{ background: "rgba(0, 0, 0, 0.6)", backdropFilter: "blur(4px)" }}
    >
      <GlassPanel className="p-8 w-full max-w-lg animate-fade-in-up">
        <h2 style={{ fontSize: "1.4rem", color: "var(--accent-make)" }}>
          {t("welcomeTitle")}
        </h2>
        <p
          style={{
            color: "var(--text-secondary)",
            marginBlockStart: "0.75rem",
          }}
        >
          {t("welcomeDesc")}
        </p>

        <ol
          className="mt-5 space-y-3"
          style={{ listStyle: "none", padding: 0 }}
        >
          {steps.map((step, i) => (
            <li key={i} className="flex items-center gap-3">
              <span
                className="fin flex items-center justify-center"
                style={{
                  width: "1.8rem",
                  height: "1.8rem",
                  borderRadius: "var(--md-sys-shape-corner-full)",
                  background:
                    "color-mix(in srgb, var(--accent-make) 15%, transparent)",
                  color: "var(--accent-make)",
                  fontWeight: 700,
                  flexShrink: 0,
                }}
              >
                {i + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>

        <div className="flex flex-col-reverse sm:flex-row gap-3 mt-7 justify-end">
          <PillButton variant="secondary" onClick={() => setShowTour(false)}>
            {t("skipTour")}
          </PillButton>
          <PillButton variant="primary" onClick={begin}>
            {t("beginTour")}
          </PillButton>
        </div>
      </GlassPanel>
    </div>
  );
};
