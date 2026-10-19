"use client";

/**
 * Feature 3: Improved Guided Tour: 9-step spotlight overlay
 * Uses box-shadow technique to create a rectangular "cutout" spotlight.
 * Tooltip positioned near the target element with accent-make pulsing border.
 */

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  useStockStore,
  useT,
} from "@/features/advanced-valuation/store/useStockStore";
import { GlassPanel } from "./ui/GlassPanel";
import { useFinanceData } from "@/shared/lib/context/FinanceContext";

interface TourStep {
  target: string; // data-tour attribute value
  titleKey: string;
  descKey: string;
}

const STEPS: TourStep[] = [
  {
    target: "search",
    titleKey: "tour.step1.title",
    descKey: "tour.step1.desc",
  },
  {
    target: "kpi-price",
    titleKey: "tour.step2.title",
    descKey: "tour.step2.desc",
  },
  {
    target: "kpi-value",
    titleKey: "tour.step3.title",
    descKey: "tour.step3.desc",
  },
  {
    target: "kpi-upside",
    titleKey: "tour.step4.title",
    descKey: "tour.step4.desc",
  },
  {
    target: "assumptions",
    titleKey: "tour.step5.title",
    descKey: "tour.step5.desc",
  },
  {
    target: "growth-row",
    titleKey: "tour.step6.title",
    descKey: "tour.step6.desc",
  },
  {
    target: "return-row",
    titleKey: "tour.step7.title",
    descKey: "tour.step7.desc",
  },
  {
    target: "projection",
    titleKey: "tour.step8.title",
    descKey: "tour.step8.desc",
  },
  { target: "value", titleKey: "tour.step9.title", descKey: "tour.step9.desc" },
];

const PAD = 10; // spotlight padding around element

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export const GuidedTour: React.FC = () => {
  const t = useT();
  const tourStep = useStockStore((s: any) => s.tourStep);
  const setTourStep = useStockStore((s: any) => s.setTourStep);
  const { updateFinancialData, financialData } = useFinanceData() as any;
  const [rect, setRect] = useState<SpotlightRect | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ top: number; left: number }>({
    top: 0,
    left: 0,
  });
  const tooltipRef = useRef<HTMLDivElement>(null);

  const isActive = tourStep >= 0 && tourStep < STEPS.length;
  const step = isActive ? STEPS[tourStep] : null;

  const lang = useStockStore((s: any) => s.lang);
  const isEn = lang === "en";

  const updatePosition = useCallback(() => {
    if (!step) {
      setRect(null);
      return;
    }
    const el = document.querySelector(
      `[data-tour="${step.target}"]`,
    ) as HTMLElement | null;
    if (!el) {
      setRect(null);
      return;
    }

    const r = el.getBoundingClientRect();
    const spotlight: SpotlightRect = {
      top: r.top - PAD,
      left: r.left - PAD,
      width: r.width + PAD * 2,
      height: r.height + PAD * 2,
    };
    setRect(spotlight);

    // Tooltip positioning
    const tH = tooltipRef.current?.offsetHeight ?? 220;
    const tipW = 300;
    const vH = window.innerHeight;

    let tipTop = r.bottom + PAD + 12;
    let tipLeft = Math.max(
      8,
      Math.min(r.left + r.width / 2 - tipW / 2, window.innerWidth - tipW - 8),
    );

    // Adjust boundaries vertically to avoid screen clipping
    if (tipTop + tH > vH - 12) {
      // Try putting it above the element
      if (r.top - PAD - tH - 12 > 12) {
        tipTop = r.top - PAD - tH - 12;
      } else {
        // Position inside the viewport limits
        tipTop = Math.max(12, vH - tH - 12);
      }
    }

    setTooltipPos({ top: tipTop, left: tipLeft });
  }, [step]);

  useEffect(() => {
    if (!isActive) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setRect(null);
      return;
    }

    const el = step
      ? document.querySelector(`[data-tour="${step.target}"]`)
      : null;
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });

    // Delay to let elements render/animate
    const tid = setTimeout(updatePosition, 120);
    const mainEl = document.querySelector(".main-content");

    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, { passive: true });
    if (mainEl)
      mainEl.addEventListener("scroll", updatePosition, { passive: true });

    return () => {
      clearTimeout(tid);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition);
      if (mainEl) mainEl.removeEventListener("scroll", updatePosition);
    };
  }, [isActive, updatePosition, step]);

  const close = () => {
    setTourStep(-1);

    // Save to user profile
    if (financialData?.settings) {
      updateFinancialData("settings", {
        ...financialData.settings,
        tourCompleted: true,
      });
    }

    // Mark tour as seen even when skipped mid-way, so it doesn't reopen next session
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("hayat_stock_tour_seen", "true");
        localStorage.setItem("tour_seen", "true");
        localStorage.setItem("tourCompleted", "true");
      } catch (e) {}
    }
  };

  const next = () => {
    if (tourStep < STEPS.length - 1) setTourStep(tourStep + 1);
    else {
      close();
    }
  };

  if (!isActive || !step || typeof window === "undefined") return null;

  const spotlightStyle: React.CSSProperties = rect
    ? {
        position: "fixed",
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
        borderRadius: "8px",
        pointerEvents: "none",
        // Giant box-shadow creates the dark overlay outside the cutout
        boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.72)",
        border: "2px solid var(--accent-make)",
        animation: "tourPulse 1.5s ease-in-out infinite",
        zIndex: 1990,
      }
    : { display: "none" };

  const content = (
    <>
      {/* Click-blocker overlay (lets spotlight through via pointer-events:none on spotlight) */}
      <div
        aria-hidden
        onClick={close}
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 1980,
          cursor: "pointer",
        }}
      />

      {/* Spotlight */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 1990,
          pointerEvents: "none",
        }}
      >
        <div style={spotlightStyle} />
      </div>

      {/* Tooltip */}
      <div
        ref={tooltipRef}
        style={{
          position: "fixed",
          top: tooltipPos.top,
          left: tooltipPos.left,
          width: "300px",
          zIndex: 2000,
          pointerEvents: "auto",
        }}
      >
        <div
          className="glass-panel p-5"
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--accent-make)",
            boxShadow:
              "0 10px 30px rgba(0, 0, 0, 0.5), 0 0 10px rgba(246, 173, 85, 0.2)",
            borderRadius: "var(--radius)",
            transition: "all 0.3s ease",
          }}
        >
          {/* Step counter */}
          <div
            style={{
              fontSize: "0.75rem",
              color: "var(--accent-make)",
              fontWeight: 700,
              marginBlockEnd: "0.5rem",
            }}
          >
            {tourStep + 1} / {STEPS.length}
          </div>

          {/* Title */}
          <div
            style={{
              fontWeight: 700,
              fontSize: "1rem",
              marginBlockEnd: "0.5rem",
            }}
          >
            {t(step.titleKey)}
          </div>

          {/* Description */}
          <p
            style={{
              color: "var(--text-secondary)",
              fontSize: "0.875rem",
              lineHeight: 1.5,
              marginBlockEnd: "1rem",
            }}
          >
            {t(step.descKey)}
          </p>

          {/* Progress dots */}
          <div style={{ display: "flex", gap: "4px", marginBlockEnd: "1rem" }}>
            {STEPS.map((_, i) => (
              <div
                key={i}
                style={{
                  width: i === tourStep ? "16px" : "6px",
                  height: "6px",
                  borderRadius: "var(--md-sys-shape-corner-full)",
                  background:
                    i === tourStep ? "var(--accent-make)" : "var(--border)",
                  transition: "width 0.2s cubic-bezier(0.2,0,0,1)",
                }}
              />
            ))}
          </div>

          {/* Buttons */}
          <div
            style={{
              display: "flex",
              gap: "0.5rem",
              justifyContent: "flex-end",
            }}
          >
            <button
              type="button"
              className="btn btn-secondary"
              style={{ width: "auto", padding: "0.4rem 0.9rem" }}
              onClick={close}
            >
              {t("tour.skip")}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              style={{
                width: "auto",
                padding: "0.4rem 0.9rem",
                direction: "ltr",
              }}
              onClick={next}
            >
              {tourStep < STEPS.length - 1 ? t("tour.next") : t("tour.finish")}{" "}
              {tourStep < STEPS.length - 1 ? (isEn ? "→" : "←") : "✓"}
            </button>
          </div>
        </div>
      </div>
    </>
  );

  return createPortal(content, document.body);
};
