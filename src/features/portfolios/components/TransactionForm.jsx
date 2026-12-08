// TransactionForm.jsx: add a buy/sell transaction with ticker autofetch +
// an explicit Verify step (✅ Valid / ❌ Not found) against the live quote
// function before saving. Bilingual.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ASSET_TYPES } from "../data/seed";
import { fetchQuote } from '../services/quoteService';
import { makeT } from '../utils/i18n';
import { heldQuantity } from '../utils/finance';
import FinancialNumberInput from '@/shared/ui/FinancialNumberInput';
import { MarketSearch } from '@/features/market/components/MarketSearch';

const EMPTY = {
  portfolioId: "", assetType: "Equity", ticker: "", assetName: "", side: "BUY",
  purchaseDate: new Date().toISOString().slice(0, 10), quantity: "", purchasePrice: "",
  currency: "", fxRate: "1", fees: "0",
};

// Exchange-suffix → trading currency, so the form pre-selects the right currency
// for regional tickers (e.g. NBK.KW -> KWD) before the live lookup resolves.
const SUFFIX_CCY = {
  ".KW": "KWD", ".SR": "SAR", ".QA": "QAR", ".AD": "AED", ".DU": "AED",
  ".L": "GBP", ".T": "JPY", ".HK": "HKD", ".SW": "CHF", ".SS": "CNY", ".SZ": "CNY",
};
function ccyForTicker(ticker) {
  const u = (ticker || "").toUpperCase();
  for (const [suf, c] of Object.entries(SUFFIX_CCY)) if (u.endsWith(suf)) return c;
  return null;
}

/**
 * @param {Object} props
 * @param {Array<any>} [props.portfolios]
 * @param {Array<any>} [props.transactions]
 * @param {Function} [props.onAdd]
 * @param {Function} [props.onCreatePortfolio]
 * @param {Function} [props.onOpenManager]
 * @param {string} [props.lang]
 */
export default function TransactionForm({ portfolios = [], transactions = [], onAdd, onCreatePortfolio, onOpenManager, lang = "en" }) {
  const t = makeT(lang);
  const [form, setForm] = useState({ ...EMPTY, portfolioId: String(portfolios[0]?.id || ""), currency: portfolios[0]?.baseCurrency || "" });
  const [lookup, setLookup] = useState({ state: "idle", msg: "" });
  const [errs, setErrs] = useState({});
  const [formMessage, setFormMessage] = useState("");
  const debounceRef = useRef(null);
  const autoFilledNameRef = useRef("");

  // Derive effective portfolioId so the select never hangs unselected if valid portfolios exist
  const effectivePortfolioId = form.portfolioId && portfolios.some((p) => String(p.id) === String(form.portfolioId))
    ? form.portfolioId
    : (portfolios[0]?.id ? String(portfolios[0].id) : "");

  useEffect(() => {
    if (portfolios?.length > 0) {
      const isValid = portfolios.some((p) => String(p.id) === String(form.portfolioId));
      if (!isValid) {
        const first = portfolios[0];
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setForm((f) => ({
          ...f,
          portfolioId: String(first.id),
          currency: ccyForTicker(f.ticker) || first.baseCurrency || f.currency,
        }));
      }
    }
  }, [portfolios, form.portfolioId]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handlePortfolioChange = (eOrVal) => {
    const val = typeof eOrVal === "string" ? eOrVal : eOrVal?.target?.value;
    if (!val) return;
    const base = portfolios.find((p) => String(p.id) === String(val))?.baseCurrency;
    setForm((f) => ({
      ...f,
      portfolioId: String(val),
      currency: ccyForTicker(f.ticker) || base || f.currency,
    }));
    setErrs((prev) => {
      if (!prev.portfolioId) return prev;
      const next = { ...prev };
      delete next.portfolioId;
      return next;
    });
  };



  const runLookup = useCallback(async (ticker) => {
    if (!ticker) return;
    const upper = ticker.trim().toUpperCase();
    setLookup({ state: "loading", msg: t("lookingUp") });
    const { quote, error } = await fetchQuote(upper);
    if (quote) {
      let resolvedName = quote.name || "";
      if (!resolvedName) {
        try {
          const sr = await fetch(`/api/search?q=${encodeURIComponent(upper)}`);
          if (sr.ok) {
            const sj = await sr.json();
            const match = (sj?.results || []).find((r) => String(r.symbol).toUpperCase() === upper) || sj?.results?.[0];
            resolvedName = match?.longname || match?.shortname || "";
          }
        } catch {
          // ignore search fallback error
        }
      }
      setForm((f) => {
        const shouldFillName = resolvedName && (!f.assetName || f.assetName === autoFilledNameRef.current);
        if (shouldFillName) autoFilledNameRef.current = resolvedName;
        return {
          ...f,
          assetName: shouldFillName ? resolvedName : f.assetName,
          currency: quote.currency || f.currency || ccyForTicker(upper) || "USD",
          purchasePrice: f.purchasePrice || (quote.price != null ? String(quote.price) : ""),
        };
      });
      setLookup({ state: "ok", msg: `${resolvedName || upper} · ${quote.currency || "?"} ${quote.price != null ? quote.price : ""}` });
    } else {
      setLookup({ state: "error", msg: error === "not_found" ? t("tickerNotFound") : t("lookupFailed") });
    }
  }, [t]);

  const onTickerChange = (v) => {
    const sym = v.toUpperCase();
    const sufCcy = ccyForTicker(sym);
    setForm((f) => {
      const nextName = f.assetName === autoFilledNameRef.current ? "" : f.assetName;
      if (nextName === "") autoFilledNameRef.current = "";
      return {
        ...f,
        ticker: sym,
        assetName: nextName,
        currency: sufCcy || f.currency || "USD",
      };
    });
    setLookup({ state: "idle", msg: "" });
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => runLookup(v), 600);
  };

  const validate = () => {
    const e = {};
    const targetPortfolioId = effectivePortfolioId || form.portfolioId;
    if (!targetPortfolioId && (!onCreatePortfolio || portfolios.length > 0)) {
      e.portfolioId = "1";
    }
    if (!form.ticker.trim()) e.ticker = "1";
    if (!(Number(form.quantity) > 0)) e.quantity = "1";
    if (!(Number(form.purchasePrice) >= 0)) e.purchasePrice = "1";
    if (!(Number(form.fxRate) > 0)) e.fxRate = "1";
    let message = "";
    if (!e.quantity && !e.ticker && form.side === "SELL") {
      const ticker = form.ticker.trim().toUpperCase();
      const held = heldQuantity(transactions, targetPortfolioId, ticker);
      if (Number(form.quantity) > held) {
        e.quantity = "1";
        message = lang === "ar"
          ? `لا يمكن بيع ${Number(form.quantity)} من ${ticker}. الكمية المملوكة ${held}.`
          : `You can't sell ${Number(form.quantity)} ${ticker}. You hold ${held}.`;
      }
    }
    if (!message && Object.keys(e).length > 0) {
      message = lang === "ar"
        ? "يرجى تعبئة الحقول المظللة: الرمز والكمية والسعر."
        : "Please complete the highlighted fields: ticker, quantity and price.";
    }
    setErrs(e);
    setFormMessage(message);
    return Object.keys(e).length === 0;
  };

  const submit = (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    let targetPortfolioId = effectivePortfolioId || form.portfolioId;
    if (!targetPortfolioId && portfolios.length === 0 && onCreatePortfolio) {
      const defaultName = lang === "ar" ? "المحفظة الرئيسية" : "Main Portfolio";
      const created = onCreatePortfolio({
        name: defaultName,
        baseCurrency: form.currency || "USD",
        description: "",
      });
      targetPortfolioId = String(created.id);
    }
    const base = portfolios.find((p) => String(p.id) === String(targetPortfolioId))?.baseCurrency;
    onAdd({
      portfolioId: targetPortfolioId,
      assetType: form.assetType,
      ticker: form.ticker.trim().toUpperCase(),
      assetName: form.assetName.trim() || form.ticker.trim().toUpperCase(),
      side: form.side,
      purchaseDate: form.purchaseDate,
      quantity: Number(form.quantity),
      purchasePrice: Number(form.purchasePrice),
      currency: form.currency || base || "USD",
      fxRate: Number(form.fxRate),
      fees: Number(form.fees) || 0,
    });
    setForm({ ...EMPTY, portfolioId: targetPortfolioId, assetType: form.assetType });
    setFormMessage("");
    setLookup({ state: "idle", msg: "" });
  };

  const field = "w-full rounded-lg border px-3 py-1.5 text-sm focus:outline-none focus:border-violet-400";
  const errClass = (k) => (errs[k] ? "border-red-400" : "border-slate-200");
  const LabelClass = "mb-1 block text-xs font-medium text-slate-500";

  // Verify-ticker badge: validates the symbol against the live quote function
  // before the user commits the transaction. Graceful for unknown/Gulf tickers.
  const renderVerifyBadge = () => {
    if (lookup.state === "loading")
      return <span className="mt-1 inline-flex items-center gap-1 text-xs text-slate-400">⏳ {t("lookingUp")}</span>;
    if (lookup.state === "ok")
      return <span className="mt-1 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-semibold text-emerald-700">✅ {t("verifyValid")}</span>;
    if (lookup.state === "error")
      return <span className="mt-1 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-semibold text-red-600">❌ {t("verifyNotFound")}</span>;
    return null;
  };

  return (
    <form onSubmit={submit} className="rounded-[2rem] border border-slate-100 bg-white p-6 shadow-soft">
      <h3 className="mb-3 text-sm font-semibold text-slate-700">{t("addTransaction")}</h3>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="col-span-2 md:col-span-1">
          <label htmlFor="portfolioId" className={LabelClass}>{t("portfolio")}</label>
          <select 
            id="portfolioId"
            name="portfolioId"
            value={effectivePortfolioId} 
            onChange={handlePortfolioChange} 
            onInput={handlePortfolioChange}
            onClick={(e) => {
              if (e.target.value) handlePortfolioChange(e.target.value);
            }}
            className={`${field} ${errClass("portfolioId")}`}
          >
            {portfolios.length === 0 && (
              <option value="" disabled>{t("selectEllipsis")}</option>
            )}
            {portfolios.map((p) => (
              <option 
                key={p.id} 
                value={String(p.id)}
                onClick={() => handlePortfolioChange(String(p.id))}
                onMouseDown={() => handlePortfolioChange(String(p.id))}
              >
                {p.name} ({p.baseCurrency})
              </option>
            ))}
          </select>
          {portfolios.length === 0 && (
            <div className="mt-1 flex items-center justify-between text-[11px]">
              <span className="text-slate-500">
                {lang === "ar" ? "سيتم إنشاء محفظة رئيسية تلقائياً" : "Main portfolio created automatically"}
              </span>
              {onOpenManager && (
                <button
                  type="button"
                  onClick={onOpenManager}
                  className="font-medium text-violet-600 hover:text-violet-700 underline"
                >
                  {lang === "ar" ? "تخصيص" : "Customize"}
                </button>
              )}
            </div>
          )}
        </div>
        <div>
          <label className={LabelClass}>{t("assetType")}</label>
          <select aria-label={t("assetType")} value={form.assetType} onChange={(e) => set("assetType", e.target.value)} className={`${field} border-slate-200`}>
            {ASSET_TYPES.map((ty) => (<option key={ty} value={ty}>{ty}</option>))}
          </select>
        </div>
        <div>
          <label className={LabelClass}>{t("side")}</label>
          <select aria-label={t("side")} value={form.side} onChange={(e) => set("side", e.target.value)} className={`${field} border-slate-200`}>
            <option value="BUY">{t("sideBuy")}</option>
            <option value="SELL">{t("sideSell")}</option>
          </select>
        </div>
        <div>
          <label className={LabelClass}>{t("ticker")}</label>
          <div className="flex gap-1">
            <MarketSearch 
              value={form.ticker} 
              onChange={(e) => onTickerChange(e.target.value)} 
              placeholder="AAPL, KFH.KW" 
              aria-label={t("ticker")}
              className={`${field} ${errClass("ticker")} flex-1`} 
              style={{ flex: 1 }}
            />
            <button type="button" onClick={() => runLookup(form.ticker)} disabled={!form.ticker.trim() || lookup.state === "loading"}
              className="shrink-0 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40">
              {t("verifyTicker")}
            </button>
          </div>
          {renderVerifyBadge()}
        </div>
        <div className="col-span-2">
          <label className={LabelClass}>{t("assetName")} {lookup.msg && <span className="text-slate-400">· {lookup.msg}</span>}</label>
          <input aria-label={t("assetName")} value={form.assetName} onChange={(e) => set("assetName", e.target.value)} placeholder={t("autoFilled")} className={`${field} border-slate-200`} />
        </div>
        <div>
          <label className={LabelClass}>{t("date")}</label>
          <input aria-label={t("date")} type="date" value={form.purchaseDate} onChange={(e) => set("purchaseDate", e.target.value)} className={`${field} border-slate-200`} />
        </div>
        <div>
          <label className={LabelClass}>{t("quantity")}</label>
          <FinancialNumberInput aria-label={t("quantity")} formatAs="number" min="0" step="any" value={form.quantity} onChange={(e) => set("quantity", e.target.value)} className={`${field} ${errClass("quantity")}`} />
        </div>
        <div>
          <label className={LabelClass}>{t("price")}</label>
          <FinancialNumberInput aria-label={t("price")} currency={form.currency || "USD"} min="0" step="any" value={form.purchasePrice} onChange={(e) => set("purchasePrice", e.target.value)} className={`${field} ${errClass("purchasePrice")}`} />
        </div>
        <div>
          <label className={LabelClass}>{t("currency")}</label>
          <input aria-label={t("currency")} value={form.currency} onChange={(e) => set("currency", e.target.value.toUpperCase())} placeholder="USD" className={`${field} border-slate-200`} />
        </div>
        <div>
          <label className={LabelClass}>{t("fxToBase")}</label>
          <FinancialNumberInput aria-label={t("fxToBase")} formatAs="number" min="0" step="any" value={form.fxRate} onChange={(e) => set("fxRate", e.target.value)} className={`${field} ${errClass("fxRate")}`} />
        </div>
        <div>
          <label className={LabelClass}>{t("fees")}</label>
          <FinancialNumberInput aria-label={t("fees")} currency={form.currency || "USD"} min="0" step="any" value={form.fees} onChange={(e) => set("fees", e.target.value)} className={`${field} border-slate-200`} />
        </div>
      </div>
      {formMessage && (
        <p role="alert" className="mt-3 text-sm font-medium text-red-600">
          {formMessage}
        </p>
      )}
      <div className="mt-4 flex justify-end">
        <button type="submit" className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-violet-700">
          {t("addTransaction")}
        </button>
      </div>
    </form>
  );
}
