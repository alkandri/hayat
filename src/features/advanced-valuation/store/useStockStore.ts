// @ts-nocheck
// Zustand store: COMPONENT-ARCHITECTURE.md §2 (+ real-time data + Year-1 override + Features 4/9/10)
import { create } from "zustand";
import {
  ASSUMPTION_BOUNDS,
  Assumptions,
  DEFAULT_ASSUMPTIONS,
  NO_OVERRIDES,
  OverrideYear1,
  sanitizeAssumptions,
  ScenarioKey,
} from "../lib/calculator";
import type { Stock } from "../lib/stocks";
import { getStockDefaults } from "../lib/stockDefaults";
import { translate, type Lang } from "../lib/i18n";

export type Theme = "dark" | "light" | "executive";
export type MarketMode = "bear" | "normal" | "bull";

// ── Market mode default assumption presets ──────────────────────────────────
// Normal = DEFAULT_ASSUMPTIONS (unchanged).
// Bear/Bull shift growth rates and exit multiples by ±2%/±1%/±2x,
// and redistribute probability weights toward the matching direction.
const MARKET_MODE_ASSUMPTIONS: Record<MarketMode, Assumptions> = {
  normal: DEFAULT_ASSUMPTIONS,
  bear: {
    worst: {
      growthY1Y5: 3,
      growthY6Y10: 1,
      requiredReturn: 10,
      exitMultiple: 5,
      probability: 30,
    },
    normal: {
      growthY1Y5: 8,
      growthY6Y10: 7,
      requiredReturn: 10,
      exitMultiple: 18,
      probability: 50,
    },
    best: {
      growthY1Y5: 13,
      growthY6Y10: 8,
      requiredReturn: 10,
      exitMultiple: 23,
      probability: 20,
    },
  },
  bull: {
    worst: {
      growthY1Y5: 7,
      growthY6Y10: 4,
      requiredReturn: 10,
      exitMultiple: 9,
      probability: 20,
    },
    normal: {
      growthY1Y5: 12,
      growthY6Y10: 9,
      requiredReturn: 10,
      exitMultiple: 22,
      probability: 50,
    },
    best: {
      growthY1Y5: 17,
      growthY6Y10: 12,
      requiredReturn: 10,
      exitMultiple: 27,
      probability: 30,
    },
  },
};

const INITIAL_STATE = {
  theme: "dark" as Theme,
  lang: "ar" as Lang,
  siteCurrency: "USD",
  isPrivacy: false,
  selectedStock: null as Stock | null,
  fetchingFinancials: false,
  assumptions: DEFAULT_ASSUMPTIONS,
  assumptionsUserModified: false,
  overrideYear1: { ...NO_OVERRIDES },
  marginOfSafety: 0,
  marketMode: "normal" as MarketMode,
  sessionToast: null as string | null,
  pendingRestoreTicker: null as string | null,
  showTour: false,
  tourStep: -1,
  compareMode: false,
  compareStocks: [null, null, null] as (Stock | null)[],
  hasHydratedSession: false,
};

interface StockStore {
  // Theme
  theme: Theme;
  setTheme: (theme: Theme) => void;

  // Language
  lang: Lang;
  setLang: (lang: Lang) => void;

  // Site Currency
  siteCurrency: string;
  setSiteCurrency: (c: string) => void;

  // Privacy
  isPrivacy: boolean;
  setPrivacy: (val: boolean) => void;
  togglePrivacy: () => void;

  // Selected Stock
  selectedStock: Stock | null;
  setSelectedStock: (stock: Stock | null) => void;
  /** Merge real-time API data into the selected stock (keeps nameAr, sector, assumptions, overrides) */
  updateSelectedStock: (partial: Partial<Stock>) => void;

  // Real-time financials loading state (KPI skeletons)
  fetchingFinancials: boolean;
  setFetchingFinancials: (fetching: boolean) => void;

  // Assumptions
  assumptions: Assumptions;
  setAssumption: (
    scenario: ScenarioKey,
    field: keyof Assumptions["worst"],
    value: number,
  ) => void;
  setAssumptions: (assumptions: Assumptions) => void;
  /** True once the user has manually edited any assumption field */
  assumptionsUserModified: boolean;

  // Year-1 EPS override per scenario (null = computed from growth)
  overrideYear1: OverrideYear1;
  setOverrideYear1: (scenario: ScenarioKey, value: number | null) => void;

  // Feature 9: Margin of Safety (0–50%)
  marginOfSafety: number;
  setMarginOfSafety: (pct: number) => void;

  // Feature 10: Market Mode
  marketMode: MarketMode;
  /** Apply a market mode: resets assumptions to the mode preset. */
  applyMarketMode: (mode: MarketMode) => void;

  // Feature 4: Session toast notification
  sessionToast: string | null;
  setSessionToast: (msg: string | null) => void;

  // Feature 4: pending restore ticker (StockValuationPage triggers fetch)
  pendingRestoreTicker: string | null;
  clearPendingRestoreTicker: () => void;

  // Tour
  showTour: boolean;
  setShowTour: (show: boolean) => void;

  // Feature 3: Guided Tour step
  tourStep: number; // -1 = not active
  setTourStep: (step: number) => void;

  // Feature 5: Comparison mode
  compareMode: boolean;
  compareStocks: (Stock | null)[];
  setCompareMode: (on: boolean) => void;
  setCompareStock: (index: number, stock: Stock | null) => void;
  updateCompareStock: (
    index: number,
    ticker: string,
    partial: Partial<Stock>,
  ) => void;

  hasHydratedSession: boolean;
  setHasHydratedSession: (val: boolean) => void;

  reset: () => void;
}

export const useStockStore = create<StockStore>((set) => ({
  theme: "dark",
  setTheme: (theme) => {
    set({ theme });
  },

  lang: "ar",
  setLang: (lang) => {
    set({ lang });
  },

  siteCurrency: "KWD",
  setSiteCurrency: (c) => set({ siteCurrency: c }),

  isPrivacy: INITIAL_STATE.isPrivacy,
  setPrivacy: (val) => set({ isPrivacy: Boolean(val) }),
  togglePrivacy: () => set((state) => ({ isPrivacy: !state.isPrivacy })),

  selectedStock: null,
  setSelectedStock: (stock) =>
    set({
      selectedStock: stock,
      assumptions: getStockDefaults(stock),
      overrideYear1: { ...NO_OVERRIDES },
      assumptionsUserModified: false,
    }),

  updateSelectedStock: (partial) =>
    set((state) =>
      state.selectedStock
        ? { selectedStock: { ...state.selectedStock, ...partial } }
        : {},
    ),

  fetchingFinancials: INITIAL_STATE.fetchingFinancials,
  setFetchingFinancials: (fetching) => set({ fetchingFinancials: fetching }),

  assumptions: INITIAL_STATE.assumptions,
  assumptionsUserModified: INITIAL_STATE.assumptionsUserModified,
  setAssumption: (scenario, field, value) =>
    set((state) => {
      let val = Number(value);
      const bounds = ASSUMPTION_BOUNDS[field];
      if (!Number.isFinite(val)) {
        val = state.assumptions[scenario][field];
      } else if (bounds) {
        val = Math.max(bounds.min, Math.min(bounds.max, val));
      } else {
        val = Math.max(0, val);
      }

      return {
        assumptionsUserModified: true,
        assumptions: {
          ...state.assumptions,
          [scenario]: { ...state.assumptions[scenario], [field]: val },
        },
      };
    }),
  setAssumptions: (assumptions) =>
    set({
      assumptions: sanitizeAssumptions(assumptions),
      assumptionsUserModified: true,
    }),

  overrideYear1: INITIAL_STATE.overrideYear1,
  setOverrideYear1: (scenario, value) =>
    set((state) => ({
      overrideYear1: {
        ...state.overrideYear1,
        [scenario]:
          value == null || !Number.isFinite(value)
            ? null
            : Math.max(0, Math.min(999999, value)),
      },
    })),

  // Feature 9
  marginOfSafety: INITIAL_STATE.marginOfSafety,
  setMarginOfSafety: (pct) =>
    set({ marginOfSafety: Math.max(0, Math.min(50, pct)) }),

  // Feature 10
  marketMode: INITIAL_STATE.marketMode,
  applyMarketMode: (mode) =>
    set({
      marketMode: mode,
      assumptions: MARKET_MODE_ASSUMPTIONS[mode],
      assumptionsUserModified: false,
    }),

  // Feature 4
  sessionToast: INITIAL_STATE.sessionToast,
  setSessionToast: (msg) => set({ sessionToast: msg }),

  pendingRestoreTicker: INITIAL_STATE.pendingRestoreTicker,
  clearPendingRestoreTicker: () => set({ pendingRestoreTicker: null }),

  // Tour
  showTour: INITIAL_STATE.showTour,
  setShowTour: (show) => {
    if (!show && typeof window !== "undefined") {
      localStorage.setItem("stockTourSeen", "1");
    }
    set({ showTour: show });
  },

  // Feature 3
  tourStep: INITIAL_STATE.tourStep,
  setTourStep: (step) => set({ tourStep: step }),

  // Feature 5
  compareMode: INITIAL_STATE.compareMode,
  compareStocks: INITIAL_STATE.compareStocks,
  setCompareMode: (on) =>
    set({ compareMode: on, compareStocks: [null, null, null] }),
  setCompareStock: (index, stock) =>
    set((state) => {
      const next = [...state.compareStocks];
      next[index] = stock;
      return { compareStocks: next };
    }),
  updateCompareStock: (index, ticker, partial) =>
    set((state) => {
      const target = state.compareStocks[index];
      if (!target || target.ticker.toUpperCase() !== ticker.toUpperCase()) {
        return {};
      }
      const next = [...state.compareStocks];
      next[index] = { ...target, ...partial };
      return { compareStocks: next };
    }),

  hasHydratedSession: INITIAL_STATE.hasHydratedSession,
  setHasHydratedSession: (val) => set({ hasHydratedSession: val }),

  reset: () => set(INITIAL_STATE),
}));

/** Translation hook bound to the store language */
export function useT() {
  const lang = useStockStore((s: any) => s.lang);
  return (key: string) => translate(lang, key);
}

/** Market mode assumptions export (used by MarketModeToggle for display) */
export { MARKET_MODE_ASSUMPTIONS };
