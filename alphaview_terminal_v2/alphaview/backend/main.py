"""
AlphaView Backend — FastAPI + yfinance
Provides financial data endpoints for the React frontend.
Run: uvicorn main:app --reload --port 8000
"""

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import yfinance as yf
import pandas as pd
import numpy as np
from typing import Optional
import time
from functools import lru_cache
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="AlphaView API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Simple in-memory cache (TTL = 5 min) ────────────────────────────────────
_cache: dict = {}
CACHE_TTL = 300  # seconds

def get_cached(key: str):
    entry = _cache.get(key)
    if entry and (time.time() - entry["ts"]) < CACHE_TTL:
        return entry["data"]
    return None

def set_cached(key: str, data):
    _cache[key] = {"data": data, "ts": time.time()}

# ─── Technical Indicator Calculations ────────────────────────────────────────

def calc_rsi(series: pd.Series, period: int = 14) -> float:
    delta = series.diff()
    gain = delta.clip(lower=0).rolling(window=period).mean()
    loss = (-delta.clip(upper=0)).rolling(window=period).mean()
    rs = gain / loss.replace(0, np.nan)
    rsi = 100 - (100 / (1 + rs))
    return round(float(rsi.iloc[-1]), 2)

def calc_macd(series: pd.Series, fast=12, slow=26, signal=9):
    ema_fast = series.ewm(span=fast, adjust=False).mean()
    ema_slow = series.ewm(span=slow, adjust=False).mean()
    macd_line = ema_fast - ema_slow
    signal_line = macd_line.ewm(span=signal, adjust=False).mean()
    histogram = macd_line - signal_line
    return {
        "macd": round(float(macd_line.iloc[-1]), 4),
        "signal": round(float(signal_line.iloc[-1]), 4),
        "histogram": round(float(histogram.iloc[-1]), 4),
    }

def calc_ema(series: pd.Series, period: int) -> float:
    return round(float(series.ewm(span=period, adjust=False).mean().iloc[-1]), 2)

def calc_bollinger(series: pd.Series, period: int = 20, std: float = 2.0):
    sma = series.rolling(window=period).mean()
    stddev = series.rolling(window=period).std()
    upper = sma + std * stddev
    lower = sma - std * stddev
    return {
        "upper": round(float(upper.iloc[-1]), 2),
        "middle": round(float(sma.iloc[-1]), 2),
        "lower": round(float(lower.iloc[-1]), 2),
    }

def calc_pivot_points(high: float, low: float, close: float):
    pp = (high + low + close) / 3
    r1 = 2 * pp - low
    r2 = pp + (high - low)
    r3 = high + 2 * (pp - low)
    s1 = 2 * pp - high
    s2 = pp - (high - low)
    s3 = low - 2 * (high - pp)
    return {
        "pp": round(pp, 2),
        "r1": round(r1, 2), "r2": round(r2, 2), "r3": round(r3, 2),
        "s1": round(s1, 2), "s2": round(s2, 2), "s3": round(s3, 2),
    }

def calc_volume_profile(df: pd.DataFrame, periods: int = 20) -> dict:
    recent = df.tail(periods)
    avg_vol = df["Volume"].mean()
    recent_vol = recent["Volume"].mean()
    ratio = recent_vol / avg_vol if avg_vol > 0 else 1.0
    return {
        "avg_volume": int(avg_vol),
        "recent_volume": int(recent_vol),
        "ratio": round(ratio, 3),
    }

# ─── Scoring Engine ───────────────────────────────────────────────────────────

METRIC_WEIGHTS = {
    "revenue_growth": 0.16,
    "net_margin":     0.13,
    "eps":            0.10,
    "pe_ratio":       0.12,
    "pb_ratio":       0.07,
    "roe":            0.14,
    "roa":            0.10,
    "debt_to_equity": 0.11,
    "fcf_margin":     0.07,
}

def score_metric(name: str, value: float) -> int:
    rules = {
        "pe_ratio":       {"dir": -1, "t": [10,15,20,25,35,50],   "s": [95,85,72,55,35,15,5]},
        "pb_ratio":       {"dir": -1, "t": [1,2,4,6,10,20],       "s": [95,85,70,52,32,15,5]},
        "roe":            {"dir":  1, "t": [30,20,14,8,3,0],       "s": [97,84,70,52,30,14,5]},
        "roa":            {"dir":  1, "t": [20,12,7,4,2,0],        "s": [96,82,68,50,30,14,5]},
        "debt_to_equity": {"dir": -1, "t": [0.1,0.3,0.6,1,1.5,2.5],"s":[95,85,72,55,38,18,5]},
        "revenue_growth": {"dir":  1, "t": [50,30,20,10,5,0],      "s": [99,90,78,60,38,18,5]},
        "net_margin":     {"dir":  1, "t": [30,20,14,8,3,0],       "s": [97,84,70,52,30,14,5]},
        "eps":            {"dir":  1, "t": [12,7,4,2,0.5,0],       "s": [97,85,72,55,32,15,5]},
        "fcf_margin":     {"dir":  1, "t": [30,20,12,6,2,0],       "s": [97,85,70,52,30,14,5]},
    }
    rule = rules.get(name)
    if not rule or value is None or np.isnan(value):
        return 50
    for i, threshold in enumerate(rule["t"]):
        if rule["dir"] == 1 and value >= threshold:
            return rule["s"][i]
        if rule["dir"] == -1 and value <= threshold:
            return rule["s"][i]
    return rule["s"][-1]

def calc_fundamental_score(metrics: dict) -> dict:
    breakdown = {}
    total = 0.0
    for metric, weight in METRIC_WEIGHTS.items():
        value = metrics.get(metric, 0) or 0
        s = score_metric(metric, float(value))
        contribution = s * weight
        breakdown[metric] = {
            "value": round(value, 4),
            "score": s,
            "weight": weight,
            "contribution": round(contribution, 2),
        }
        total += contribution
    score = round(total)
    rating = "Strong" if score >= 70 else "Neutral" if score >= 45 else "Weak"
    return {"score": score, "rating": rating, "breakdown": breakdown}

def calc_technical_signals(indicators: dict, price: float) -> dict:
    signals = []

    rsi = indicators.get("rsi", 50)
    signals.append({
        "name": "RSI (14)",
        "value": f"{rsi:.1f}",
        "signal": "BUY" if rsi < 30 else "SELL" if rsi > 70 else "NEUTRAL",
        "interpretation": (
            "Oversold — potential reversal zone" if rsi < 30
            else "Overbought — elevated pullback risk" if rsi > 70
            else f"Momentum balanced at {rsi:.1f}"
        ),
    })

    macd = indicators.get("macd", {})
    macd_val = macd.get("macd", 0)
    macd_sig = macd.get("signal", 0)
    signals.append({
        "name": "MACD (12,26,9)",
        "value": f"{macd_val:.2f} / {macd_sig:.2f}",
        "signal": "BUY" if macd_val > macd_sig else "SELL",
        "interpretation": (
            "MACD above signal — bullish crossover" if macd_val > macd_sig
            else "MACD below signal — bearish pressure"
        ),
    })

    ema50 = indicators.get("ema50", price)
    ema200 = indicators.get("ema200", price)
    signals.append({
        "name": "EMA 50 / 200",
        "value": f"${ema50:.2f} / ${ema200:.2f}",
        "signal": "BUY" if ema50 > ema200 else "SELL",
        "interpretation": (
            f"Golden Cross — EMA50 (${ema50:.0f}) above EMA200 (${ema200:.0f})" if ema50 > ema200
            else "Death Cross — bearish long-term trend"
        ),
    })

    signals.append({
        "name": "Price vs EMA50",
        "value": f"${price:.2f}",
        "signal": "BUY" if price > ema50 else "SELL" if price < ema50 * 0.94 else "NEUTRAL",
        "interpretation": (
            f"Price ${price - ema50:.2f} above EMA50 — uptrend intact" if price > ema50
            else "Price below EMA50 — bearish posture"
        ),
    })

    bb = indicators.get("bollinger", {})
    bb_upper = bb.get("upper", price * 1.05)
    bb_lower = bb.get("lower", price * 0.95)
    signals.append({
        "name": "Bollinger Bands",
        "value": f"${bb_lower:.2f} – ${bb_upper:.2f}",
        "signal": "BUY" if price < bb_lower else "SELL" if price > bb_upper else "NEUTRAL",
        "interpretation": (
            "Price below lower band — oversold signal" if price < bb_lower
            else "Price above upper band — overbought" if price > bb_upper
            else "Price within normal volatility range"
        ),
    })

    vol = indicators.get("volume_profile", {})
    vol_ratio = vol.get("ratio", 1.0)
    signals.append({
        "name": "Volume Profile",
        "value": f"{vol_ratio * 100:.0f}% of avg",
        "signal": "BUY" if vol_ratio > 1.3 else "SELL" if vol_ratio < 0.7 else "NEUTRAL",
        "interpretation": (
            "High volume confirms trend momentum" if vol_ratio > 1.3
            else "Low volume — weak conviction" if vol_ratio < 0.7
            else "Average volume — normal activity"
        ),
    })

    buy_count = sum(1 for s in signals if s["signal"] == "BUY")
    sell_count = sum(1 for s in signals if s["signal"] == "SELL")
    overall = "BUY" if buy_count >= 4 else "SELL" if sell_count >= 4 else "NEUTRAL"

    return {
        "signals": signals,
        "overall_signal": overall,
        "buy_count": buy_count,
        "sell_count": sell_count,
        "neutral_count": len(signals) - buy_count - sell_count,
    }

def calc_decision(fund_score: int, tech_result: dict) -> dict:
    buy_count = tech_result["buy_count"]
    tech_score = round((buy_count / 6) * 100)
    confidence = round(fund_score * 0.45 + tech_score * 0.55)
    overall = tech_result["overall_signal"]

    if fund_score > 70 and overall == "BUY":
        decision = "BUY"
        reason = (
            f"Fundamental score {fund_score}/100 exceeds the 70-point threshold "
            f"and {buy_count}/6 technical indicators are bullish. "
            "Strong alignment between quality fundamentals and positive momentum."
        )
    elif fund_score < 40 or overall == "SELL":
        decision = "DO NOT BUY"
        reason = (
            f"Entry conditions not met. "
            + (f"Weak fundamentals ({fund_score}/100). " if fund_score < 40 else "")
            + ("Technical signals are bearish." if overall == "SELL" else "")
        )
    else:
        decision = "HOLD / WAIT"
        reason = (
            f"Mixed signals detected. Fundamentals score {fund_score}/100. "
            f"Technical shows {buy_count}/6 bullish signals. "
            "Await clearer confirmation before committing capital."
        )

    return {
        "decision": decision,
        "confidence": confidence,
        "fundamental_score": fund_score,
        "technical_score": tech_score,
        "reason": reason,
    }

# ─── API Endpoints ────────────────────────────────────────────────────────────

@app.get("/")
def root():
    return {"status": "AlphaView API v2.0", "docs": "/docs"}


@app.get("/api/quote/{ticker}")
def get_quote(ticker: str):
    """Fast quote: price, change, company info."""
    ticker = ticker.upper().strip()
    cached = get_cached(f"quote:{ticker}")
    if cached:
        return cached

    try:
        stock = yf.Ticker(ticker)
        info = stock.info
        if not info or "regularMarketPrice" not in info:
            raise HTTPException(status_code=404, detail=f"Ticker '{ticker}' not found")

        data = {
            "ticker": ticker,
            "company": info.get("longName", ticker),
            "sector": info.get("sector", "N/A"),
            "industry": info.get("industry", "N/A"),
            "price": info.get("regularMarketPrice") or info.get("currentPrice"),
            "previous_close": info.get("regularMarketPreviousClose"),
            "change": info.get("regularMarketChange"),
            "change_pct": info.get("regularMarketChangePercent"),
            "market_cap": info.get("marketCap"),
            "volume": info.get("regularMarketVolume"),
            "avg_volume": info.get("averageVolume"),
            "high_52w": info.get("fiftyTwoWeekHigh"),
            "low_52w": info.get("fiftyTwoWeekLow"),
            "beta": info.get("beta"),
            "currency": info.get("currency", "USD"),
        }
        set_cached(f"quote:{ticker}", data)
        return data
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Quote error for {ticker}: {e}")
        raise HTTPException(status_code=500, detail=f"Error fetching data: {str(e)}")


@app.get("/api/fundamentals/{ticker}")
def get_fundamentals(ticker: str):
    """Full fundamental data + health score."""
    ticker = ticker.upper().strip()
    cached = get_cached(f"fund:{ticker}")
    if cached:
        return cached

    try:
        stock = yf.Ticker(ticker)
        info = stock.info

        # Safely extract with fallback to None
        def safe(key, default=None):
            v = info.get(key, default)
            return None if v in (None, "N/A", float("inf"), float("-inf")) else v

        # Financials from info
        revenue = safe("totalRevenue")
        prev_revenue = safe("revenueGrowth")  # This is already a ratio in yfinance
        net_income = safe("netIncomeToCommon")
        total_assets = safe("totalAssets")
        total_equity = safe("bookValue")
        shares = safe("sharesOutstanding")
        market_cap = safe("marketCap")
        price = safe("regularMarketPrice") or safe("currentPrice")
        eps = safe("trailingEps")
        pe = safe("trailingPE")
        pb = safe("priceToBook")
        roe = safe("returnOnEquity")
        roa = safe("returnOnAssets")
        dte = safe("debtToEquity")
        revenue_growth = safe("revenueGrowth")  # ratio e.g. 0.122 → 12.2%
        net_margin = safe("profitMargins")       # ratio
        fcf = safe("freeCashflow")

        # Convert ratios to percentages
        roe_pct = round(roe * 100, 2) if roe else None
        roa_pct = round(roa * 100, 2) if roa else None
        net_margin_pct = round(net_margin * 100, 2) if net_margin else None
        rev_growth_pct = round(revenue_growth * 100, 2) if revenue_growth else None
        dte_val = round(dte / 100, 2) if dte else None  # yfinance returns as percentage

        fcf_margin_pct = None
        if fcf and revenue:
            fcf_margin_pct = round((fcf / revenue) * 100, 2)

        metrics = {
            "pe_ratio": round(pe, 2) if pe else None,
            "pb_ratio": round(pb, 2) if pb else None,
            "roe": roe_pct,
            "roa": roa_pct,
            "debt_to_equity": dte_val,
            "revenue_growth": rev_growth_pct,
            "net_margin": net_margin_pct,
            "eps": round(eps, 2) if eps else None,
            "fcf_margin": fcf_margin_pct,
        }

        score_result = calc_fundamental_score(metrics)

        data = {
            "ticker": ticker,
            "company": info.get("longName", ticker),
            "sector": info.get("sector"),
            "market_cap": market_cap,
            "metrics": metrics,
            "raw": {
                "revenue": revenue,
                "net_income": net_income,
                "free_cash_flow": fcf,
                "total_assets": total_assets,
                "shares_outstanding": shares,
                "dividend_yield": safe("dividendYield"),
                "peg_ratio": safe("pegRatio"),
                "forward_pe": safe("forwardPE"),
                "price_to_sales": safe("priceToSalesTrailing12Months"),
                "enterprise_value": safe("enterpriseValue"),
                "ebitda": safe("ebitda"),
            },
            "health_score": score_result,
        }

        set_cached(f"fund:{ticker}", data)
        return data

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Fundamentals error for {ticker}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/technical/{ticker}")
def get_technical(ticker: str, period: str = "1y"):
    """Technical indicators: RSI, MACD, EMA, Bollinger, Pivot Points, Volume."""
    ticker = ticker.upper().strip()
    cache_key = f"tech:{ticker}:{period}"
    cached = get_cached(cache_key)
    if cached:
        return cached

    try:
        stock = yf.Ticker(ticker)
        hist = stock.history(period=period)

        if hist.empty or len(hist) < 30:
            raise HTTPException(status_code=404, detail="Insufficient price history")

        close = hist["Close"]
        volume = hist["Volume"]
        price = float(close.iloc[-1])

        indicators = {
            "rsi": calc_rsi(close),
            "macd": calc_macd(close),
            "ema50": calc_ema(close, 50),
            "ema200": calc_ema(close, 200) if len(close) >= 200 else calc_ema(close, len(close)),
            "bollinger": calc_bollinger(close),
            "volume_profile": calc_volume_profile(hist),
        }

        # Pivot points using last full session
        last_high = float(hist["High"].iloc[-1])
        last_low = float(hist["Low"].iloc[-1])
        pivots = calc_pivot_points(last_high, last_low, price)

        signals = calc_technical_signals(indicators, price)

        # Historical data for charting (last 90 days)
        chart_data = []
        hist_90 = hist.tail(90)
        close_90 = hist_90["Close"]
        ema50_series = close_90.ewm(span=50, adjust=False).mean()
        ema200_series = close.ewm(span=200, adjust=False).mean().tail(90)

        for i, (idx, row) in enumerate(hist_90.iterrows()):
            chart_data.append({
                "date": idx.strftime("%Y-%m-%d"),
                "open": round(float(row["Open"]), 2),
                "high": round(float(row["High"]), 2),
                "low": round(float(row["Low"]), 2),
                "close": round(float(row["Close"]), 2),
                "volume": int(row["Volume"]),
                "ema50": round(float(ema50_series.iloc[i]), 2),
                "ema200": round(float(ema200_series.iloc[i]), 2),
            })

        data = {
            "ticker": ticker,
            "price": round(price, 2),
            "indicators": indicators,
            "pivot_points": pivots,
            "signals": signals,
            "chart_data": chart_data,
        }

        set_cached(cache_key, data)
        return data

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Technical error for {ticker}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/analysis/{ticker}")
def get_full_analysis(ticker: str):
    """Combined fundamental + technical + decision matrix."""
    ticker = ticker.upper().strip()
    cached = get_cached(f"analysis:{ticker}")
    if cached:
        return cached

    try:
        fund = get_fundamentals(ticker)
        tech = get_technical(ticker)

        fund_score = fund["health_score"]["score"]
        tech_result = tech["signals"]
        decision = calc_decision(fund_score, tech_result)

        data = {
            "ticker": ticker,
            "company": fund.get("company"),
            "quote": {
                "price": tech["price"],
                "market_cap": fund.get("market_cap"),
                "sector": fund.get("sector"),
            },
            "fundamentals": fund,
            "technical": tech,
            "decision": decision,
        }

        set_cached(f"analysis:{ticker}", data)
        return data

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/screener")
def get_screener(
    tickers: str = Query(
        default="AAPL,MSFT,NVDA,GOOGL,META,AMZN,TSLA,AMD,INTC,CRM,ADBE,QCOM,AVGO,NFLX,PYPL",
        description="Comma-separated ticker list"
    ),
    max_pe: Optional[float] = None,
    min_rsi: Optional[float] = None,
    max_rsi: Optional[float] = None,
    min_mcap_b: Optional[float] = None,
    min_fund_score: Optional[float] = None,
):
    """Batch screener — returns key metrics for a list of tickers."""
    ticker_list = [t.strip().upper() for t in tickers.split(",") if t.strip()]
    results = []

    for ticker in ticker_list[:20]:  # Hard cap at 20 to respect rate limits
        try:
            stock = yf.Ticker(ticker)
            info = stock.info

            def safe(key):
                v = info.get(key)
                return None if v in (None, "N/A", float("inf"), float("-inf")) else v

            price = safe("regularMarketPrice") or safe("currentPrice")
            pe = safe("trailingPE")
            pb = safe("priceToBook")
            mcap = safe("marketCap")
            roe = safe("returnOnEquity")
            roa = safe("returnOnAssets")
            dte = safe("debtToEquity")
            rev_growth = safe("revenueGrowth")
            net_margin = safe("profitMargins")
            eps = safe("trailingEps")
            fcf = safe("freeCashflow")
            revenue = safe("totalRevenue")

            roe_pct = round(roe * 100, 1) if roe else None
            roa_pct = round(roa * 100, 1) if roa else None
            nm_pct = round(net_margin * 100, 1) if net_margin else None
            rg_pct = round(rev_growth * 100, 1) if rev_growth else None
            dte_val = round(dte / 100, 2) if dte else None
            fcf_margin = round((fcf / revenue) * 100, 1) if fcf and revenue else None

            metrics = {
                "pe_ratio": round(pe, 1) if pe else None,
                "pb_ratio": round(pb, 1) if pb else None,
                "roe": roe_pct,
                "roa": roa_pct,
                "debt_to_equity": dte_val,
                "revenue_growth": rg_pct,
                "net_margin": nm_pct,
                "eps": round(eps, 2) if eps else None,
                "fcf_margin": fcf_margin,
            }

            score_result = calc_fundamental_score(metrics)

            # Quick RSI from 3-month history
            rsi_val = None
            try:
                hist = stock.history(period="3mo")
                if not hist.empty and len(hist) >= 15:
                    rsi_val = calc_rsi(hist["Close"])
            except Exception:
                pass

            row = {
                "ticker": ticker,
                "company": info.get("longName", ticker),
                "sector": info.get("sector"),
                "price": round(price, 2) if price else None,
                "market_cap": mcap,
                "market_cap_b": round(mcap / 1e9, 1) if mcap else None,
                "pe_ratio": round(pe, 1) if pe else None,
                "pb_ratio": round(pb, 1) if pb else None,
                "rsi": rsi_val,
                "revenue_growth_pct": rg_pct,
                "net_margin_pct": nm_pct,
                "roe_pct": roe_pct,
                "eps": round(eps, 2) if eps else None,
                "fundamental_score": score_result["score"],
                "fundamental_rating": score_result["rating"],
                "change_pct": round(info.get("regularMarketChangePercent", 0), 2),
            }
            results.append(row)

        except Exception as e:
            logger.warning(f"Screener skip {ticker}: {e}")
            results.append({"ticker": ticker, "error": str(e)})

        time.sleep(0.2)  # Be respectful of rate limits

    # Apply filters
    filtered = results
    if max_pe is not None:
        filtered = [r for r in filtered if r.get("pe_ratio") and r["pe_ratio"] < max_pe]
    if max_rsi is not None:
        filtered = [r for r in filtered if r.get("rsi") and r["rsi"] < max_rsi]
    if min_rsi is not None:
        filtered = [r for r in filtered if r.get("rsi") and r["rsi"] > min_rsi]
    if min_mcap_b is not None:
        filtered = [r for r in filtered if r.get("market_cap_b") and r["market_cap_b"] >= min_mcap_b]
    if min_fund_score is not None:
        filtered = [r for r in filtered if r.get("fundamental_score") and r["fundamental_score"] >= min_fund_score]

    return {"results": filtered, "total": len(results), "filtered": len(filtered)}


@app.get("/api/health")
def health():
    return {"status": "ok", "cache_entries": len(_cache)}
