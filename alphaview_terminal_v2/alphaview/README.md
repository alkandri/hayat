# AlphaView Terminal v2.0

A production-grade, Bloomberg-style financial analysis dashboard built with **React + Vite + FastAPI + yfinance**.

---

## Architecture

```
alphaview/
├── backend/
│   ├── main.py              # FastAPI app — all endpoints + scoring engine
│   └── requirements.txt
└── frontend/
    ├── index.html
    ├── vite.config.ts
    ├── tailwind.config.js
    ├── package.json
    └── src/
        ├── main.tsx
        ├── App.tsx
        ├── index.css
        ├── lib/
        │   ├── api.ts         # Axios client + TypeScript types
        │   └── scoring.ts     # Client-side scoring engine
        ├── store/
        │   └── appStore.ts    # Zustand global state
        ├── hooks/
        │   └── useFinancial.ts  # React Query hooks
        ├── components/
        │   ├── Sidebar.tsx
        │   ├── Topbar.tsx
        │   └── MetricCard.tsx  # Shared UI: RadialGauge, SignalBadge, etc.
        └── pages/
            ├── FundamentalsPage.tsx
            ├── TechnicalPage.tsx
            ├── DecisionPage.tsx
            └── ScreenerPage.tsx
```

---

## Quick Start

### 1. Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

API will be live at **http://localhost:8000**
Interactive docs at **http://localhost:8000/docs**

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

App will be live at **http://localhost:5173**

> The Vite dev server proxies `/api/*` to `http://localhost:8000`, so no CORS issues.

---

## Features

### Dashboard 1 — Fundamentals
- **Health Score** (0–100) computed from 9 weighted metrics
- Radial gauge with animated arc: 🟢 Strong / 🟡 Neutral / 🔴 Weak
- Full metric scoring breakdown table with contribution bars
- Additional raw financials (EV, EBITDA, FCF, Revenue, etc.)

### Dashboard 2 — Technical Signals
- 90-day price chart with **EMA 50/200** overlay (Recharts)
- Volume profile histogram
- **6 live indicators**: RSI(14), MACD(12,26,9), EMA Cross, Price vs EMA50, Bollinger Bands, Volume Profile
- Each indicator: value + **[BUY] / [SELL] / [NEUTRAL]** badge + interpretation
- **Standard Pivot Points**: PP, R1–R3, S1–S3 with visual price positioning bar

### Dashboard 3 — Decision Matrix
- **Master verdict**: BUY / DO NOT BUY / HOLD / WAIT
- Logic: `IF FundScore > 70 AND TechSignal = BUY → BUY`
- Confidence % = `FundScore × 0.45 + TechScore × 0.55`
- Full breakdown table: 8 dimensions with scores, signals, weights
- Confidence bars for each component

### Dashboard 4 — Market Screener
- 20 stocks from a customizable ticker list
- **Filters**: P/E < 25, RSI < 35, Cap > $10B, Score > 60
- **Sortable** by: F.Score, P/E, RSI, Market Cap, Revenue Growth
- Click any row → loads ticker into all dashboards

---

## Scoring Algorithm

### Fundamental Health Score (0–100)

| Metric          | Weight | Scoring Direction |
|-----------------|--------|-------------------|
| Revenue Growth  | 16%    | Higher = Better   |
| Net Margin      | 13%    | Higher = Better   |
| ROE             | 14%    | Higher = Better   |
| Debt/Equity     | 11%    | Lower = Better    |
| ROA             | 10%    | Higher = Better   |
| P/E Ratio       | 12%    | Lower = Better    |
| EPS             | 10%    | Higher = Better   |
| FCF Margin      | 7%     | Higher = Better   |
| P/B Ratio       | 7%     | Lower = Better    |

Each metric scores 5–99 against calibrated thresholds. The weighted sum = Health Score.

### Technical Signals

| Indicator       | BUY Condition          | SELL Condition     |
|-----------------|------------------------|--------------------|
| RSI (14)        | RSI < 30               | RSI > 70           |
| MACD (12,26,9)  | MACD > Signal Line     | MACD < Signal Line |
| EMA 50/200      | EMA50 > EMA200         | EMA50 < EMA200     |
| Price vs EMA50  | Price > EMA50          | Price < EMA50×0.94 |
| Bollinger Bands | Price < Lower Band     | Price > Upper Band |
| Volume Profile  | Volume Ratio > 1.3×avg | Ratio < 0.7×avg    |

Overall: BUY if ≥4 signals BUY, SELL if ≥4 SELL, else NEUTRAL.

### Decision Engine

```
IF FundScore > 70 AND TechOverall == "BUY":
    → BUY   (Confidence = FundScore×0.45 + TechScore×0.55)

ELIF FundScore < 40 OR TechOverall == "SELL":
    → DO NOT BUY

ELSE:
    → HOLD / WAIT
```

---

## API Endpoints

| Method | Endpoint              | Description                              |
|--------|-----------------------|------------------------------------------|
| GET    | `/api/quote/{ticker}` | Fast price/quote data                    |
| GET    | `/api/fundamentals/{ticker}` | Full fundamentals + health score  |
| GET    | `/api/technical/{ticker}`   | All technical indicators + signals |
| GET    | `/api/analysis/{ticker}`    | Combined analysis + decision matrix|
| GET    | `/api/screener`             | Batch screener with filter params  |
| GET    | `/api/health`               | Cache status                       |

All endpoints cache responses for **5 minutes** to handle Yahoo Finance rate limits gracefully.

---

## State Management

- **Zustand** — global app state (ticker, active view, watchlist)
- **React Query (TanStack)** — server state, caching, background refetch
  - `staleTime: 5min` matches backend TTL
  - Automatic deduplication across components
  - Loading/error states handled per-query

---

## Rate Limit Handling

yfinance uses Yahoo Finance's unofficial API which has rate limits. The backend:
1. Caches all responses for 5 minutes
2. Adds `time.sleep(0.2)` between screener calls
3. Returns graceful error messages on failure
4. The frontend shows `ErrorState` with a **Retry** button

---

## Tech Stack

| Layer     | Technology                          |
|-----------|-------------------------------------|
| Backend   | Python 3.11+, FastAPI, yfinance     |
| Frontend  | React 18, TypeScript, Vite          |
| Styling   | Tailwind CSS, JetBrains Mono font   |
| Charts    | Recharts                            |
| State     | Zustand + React Query (TanStack)    |
| Icons     | Lucide React                        |

---

## Disclaimer

Data sourced from Yahoo Finance via `yfinance`. All analysis is for **educational and demonstration purposes only**. This is NOT financial advice. Always do your own research before making investment decisions.
