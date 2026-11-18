import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { createUserScopedStorage } from './createUserScopedStorage';

export const useFinanceStore = create(
  persist(
    (set, get) => ({
      assets: [],
      liabilities: [],
      debts: [],
      portfolio: [],

      // --- Reset State ---
      reset: () => set({ assets: [], liabilities: [], debts: [], portfolio: [] }),

      // --- Sync from Context financialData ---
      calculateDerivedState: (data) => {
        if (!data) return;
        const dd = data?.debtDestroyer;
        if (dd?.cleared) {
          get().updateDebts([]);
        } else if (Array.isArray(dd?.debts) && get().debts.length === 0) {
          get().updateDebts(dd.debts.filter((d) => !d.isExample));
        }
        const pj = data?.portfolioJournal;
        if (Array.isArray(pj?.holdings) && get().portfolio.length === 0) {
          get().updatePortfolio(pj.holdings);
        }
      },

      // --- Assets ---
      setAssets: (assets) => set({ assets }),
      addAsset: (asset) => set((state) => ({ assets: [...state.assets, asset] })),
      removeAsset: (id) => set((state) => ({ assets: state.assets.filter((a) => a.id !== id) })),
      setBalanceSheetAssets: (bsAssets) => set((state) => ({
        assets: [
          ...state.assets.filter((a) => a.source !== 'balance-sheet'),
          ...bsAssets,
        ]
      })),

      // --- Liabilities ---
      setLiabilities: (liabilities) => set({ liabilities }),
      addLiability: (liab) => set((state) => ({ liabilities: [...state.liabilities, liab] })),
      removeLiability: (id) => set((state) => ({ liabilities: state.liabilities.filter((l) => l.id !== id) })),
      setBalanceSheetLiabilities: (bsLiabs) => set((state) => ({
        liabilities: [
          ...state.liabilities.filter((l) => l.source !== 'balance-sheet'),
          ...bsLiabs,
        ]
      })),

      // --- DebtDestroyer Sync ---
      addDebt: (debt) => set((state) => {
        const newDebts = [...state.debts, debt];
        return {
          debts: newDebts,
          liabilities: [
            ...state.liabilities.filter((l) => l.source !== 'debt-destroyer'),
            ...newDebts.filter(d => !d.isExample).map((d) => ({
              id: `debt_${d.id}`,
              name: d.name,
              amount: Number(d.balance) || 0,
              source: 'debt-destroyer',
            })),
          ],
        };
      }),
      updateDebts: (debts) => set((state) => {
        return {
          debts,
          liabilities: [
            ...state.liabilities.filter((l) => l.source !== 'debt-destroyer'),
            ...debts.filter(d => !d.isExample).map((d) => ({
              id: `debt_${d.id}`,
              name: d.name,
              amount: Number(d.balance) || 0,
              source: 'debt-destroyer',
            })),
          ],
        };
      }),
      setDebts: (debts) => get().updateDebts(debts),

      // --- PortfolioJournal Sync ---
      addHolding: (holding) => set((state) => {
        const newPortfolio = [...state.portfolio, holding];
        return {
          portfolio: newPortfolio,
          assets: [
            ...state.assets.filter((a) => a.source !== 'portfolio-journal'),
            ...newPortfolio.map((h) => ({
              id: `port_${h.id}`,
              name: h.ticker,
              amount: (Number(h.quantity) || 0) * (Number(h.currentPrice) || 0),
              source: 'portfolio-journal',
            })),
          ],
        };
      }),
      updatePortfolio: (portfolio) => set((state) => {
        return {
          portfolio,
          assets: [
            ...state.assets.filter((a) => a.source !== 'portfolio-journal'),
            ...portfolio.map((h) => ({
              id: `port_${h.id}`,
              name: h.ticker,
              amount: (Number(h.quantity) || 0) * (Number(h.currentPrice) || 0),
              source: 'portfolio-journal',
            })),
          ],
        };
      }),
      setPortfolio: (portfolio) => get().updatePortfolio(portfolio),

      // --- Computed Derivatives ---
      totalAssets: Object.assign(
        () => get().assets.reduce((sum, a) => sum + (Number(a.amount) || 0), 0),
        {
          toString: function() { return String(get().assets.reduce((sum, a) => sum + (Number(a.amount) || 0), 0)); },
          valueOf: function() { return get().assets.reduce((sum, a) => sum + (Number(a.amount) || 0), 0); }
        }
      ),
      totalLiabilities: Object.assign(
        () => get().liabilities.reduce((sum, l) => sum + (Number(l.amount) || 0), 0),
        {
          toString: function() { return String(get().liabilities.reduce((sum, l) => sum + (Number(l.amount) || 0), 0)); },
          valueOf: function() { return get().liabilities.reduce((sum, l) => sum + (Number(l.amount) || 0), 0); }
        }
      ),
      netWorth: Object.assign(
        () => {
          const tA = typeof get().totalAssets === 'function' ? get().totalAssets() : (Number(get().totalAssets) || 0);
          const tL = typeof get().totalLiabilities === 'function' ? get().totalLiabilities() : (Number(get().totalLiabilities) || 0);
          return tA - tL;
        },
        {
          toString: function() {
            const tA = typeof get().totalAssets === 'function' ? get().totalAssets() : (Number(get().totalAssets) || 0);
            const tL = typeof get().totalLiabilities === 'function' ? get().totalLiabilities() : (Number(get().totalLiabilities) || 0);
            return String(tA - tL);
          },
          valueOf: function() {
            const tA = typeof get().totalAssets === 'function' ? get().totalAssets() : (Number(get().totalAssets) || 0);
            const tL = typeof get().totalLiabilities === 'function' ? get().totalLiabilities() : (Number(get().totalLiabilities) || 0);
            return tA - tL;
          }
        }
      ),
    }),
    {
      name: 'hayat_finance_store',
      storage: createUserScopedStorage('hayat_finance_store'),
    }
  )
);
