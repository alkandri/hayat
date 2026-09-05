// @ts-nocheck
// Zustand store: COMPONENT-ARCHITECTURE.md §2 (+ real-time data + Year-1 override + Features 4/9/10)
import { create } from "zustand";
import {
  Assumptions,
  DEFAULT_ASSUMPTIONS,
  NO_OVERRIDES,
  OverrideYear1,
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

  isPrivacy: false,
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

  fetchingFinancials: false,
  setFetchingFinancials: (fetching) => set({ fetchingFinancials: fetching }),

  assumptions: DEFAULT_ASSUMPTIONS,
  assumptionsUserModified: false,
  setAssumption: (scenario, field, value) =>
    set((state) => ({
      assumptionsUserModified: true,
      assumptions: {
        ...state.assumptions,
        [scenario]: { ...state.assumptions[scenario], [field]: value },
      },
    })),
  setAssumptions: (assumptions) =>
    set({ assumptions, assumptionsUserModified: true }),

  overrideYear1: { ...NO_OVERRIDES },
  setOverrideYear1: (scenario, value) =>
    set((state) => ({
      overrideYear1: { ...state.overrideYear1, [scenario]: value },
    })),

  // Feature 9
  marginOfSafety: 0,
  setMarginOfSafety: (pct) =>
    set({ marginOfSafety: Math.max(0, Math.min(50, pct)) }),

  // Feature 10
  marketMode: "normal",
  applyMarketMode: (mode) =>
    set({
      marketMode: mode,
      assumptions: MARKET_MODE_ASSUMPTIONS[mode],
      assumptionsUserModified: false,
    }),

  // Feature 4
  sessionToast: null,
  setSessionToast: (msg) => set({ sessionToast: msg }),

  pendingRestoreTicker: null,
  clearPendingRestoreTicker: () => set({ pendingRestoreTicker: null }),

  // Tour
  showTour: false,
  setShowTour: (show) => {
    if (!show && typeof window !== "undefined") {
      localStorage.setItem("stockTourSeen", "1");
    }
    set({ showTour: show });
  },

  // Feature 3
  tourStep: -1,
  setTourStep: (step) => set({ tourStep: step }),

  // Feature 5
  compareMode: false,
  compareStocks: [null, null, null],
  setCompareMode: (on) =>
    set({ compareMode: on, compareStocks: [null, null, null] }),
  setCompareStock: (index, stock) =>
    set((state) => {
      const next = [...state.compareStocks];
      next[index] = stock;
      return { compareStocks: next };
    }),
}));

/** Translation hook bound to the store language */
export function useT() {
  const lang = useStockStore((s: any) => s.lang);
  return (key: string) => translate(lang, key);
}

/** Market mode assumptions export (used by MarketModeToggle for display) */
export { MARKET_MODE_ASSUMPTIONS };
