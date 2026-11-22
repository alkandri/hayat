"use client";

/**
 * Feature 7: Stock News Feed
 * Calls /api/news?ticker=X (which proxies Finnhub company-news).
 * Caches in module-level Map for 5 minutes.
 */

import React, { useEffect, useState } from "react";
import {
  useStockStore,
  useT,
} from "@/features/advanced-valuation/store/useStockStore";
import { GlassPanel } from "./ui/GlassPanel";

interface NewsItem {
  title: string;
  publisher: string;
  link: string;
  publishedAt: number; // Unix timestamp ms
  thumbnail: string | null;
}

// Module-level cache: ticker → { data, timestamp }
const newsCache = new Map<string, { data: NewsItem[]; ts: number }>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

function timeAgo(tsMs: number): string {
  const diff = Math.floor((Date.now() - tsMs) / 1000);
  if (diff < 60) return `${diff}s`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return `${Math.floor(diff / 86400)}d`;
}

function truncate(str: string, max: number): string {
  if (!str) return "";
  return str.length > max ? str.slice(0, max) + "…" : str;
}

export const NewsFeed: React.FC = () => {
  const t = useT();
  const lang = useStockStore((s: any) => s.lang);
  const selectedStock = useStockStore((s: any) => s.selectedStock);
  const ticker = selectedStock?.ticker ?? null;

  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!ticker) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setNews([]);
      return;
    }

    // Check cache
    const cached = newsCache.get(ticker);
    if (cached && Date.now() - cached.ts < CACHE_TTL) {
      setNews(cached.data);
      return;
    }

    const controller = new AbortController();
    let cancelled = false;
    setLoading(true);
    setError(false);

    fetch(`/api/news?symbol=${encodeURIComponent(ticker)}`, {
      signal: controller.signal,
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data: { symbol: string; news: NewsItem[] }) => {
        if (cancelled) return;
        const items = (Array.isArray(data?.news) ? data.news : []).slice(0, 5);
        newsCache.set(ticker, { data: items, ts: Date.now() });
        setNews(items);
      })
      .catch((err) => {
        if (cancelled || err?.name === "AbortError") return;
        setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [ticker]);

  if (!ticker) return null;

  return (
    <GlassPanel className="p-5" data-tour="news">
      <h3 style={{ marginBlockEnd: "1rem", fontSize: "1rem", fontWeight: 600 }}>
        {t("news.title")}
        {ticker && (
          <span
            style={{
              color: "var(--accent-make)",
              marginInlineStart: "0.5rem",
              fontSize: "0.9rem",
            }}
          >
            : {ticker}
          </span>
        )}
      </h3>

      {loading && (
        <div
          style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}
        >
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              style={{
                height: "60px",
                borderRadius: "var(--md-sys-shape-corner-medium)",
                background: "var(--bg-hover)",
              }}
              className="skeleton-pulse"
            />
          ))}
        </div>
      )}

      {!loading && !error && news.length === 0 && (
        <div
          style={{
            borderRadius: "var(--md-sys-shape-corner-medium)",
            border: "1px dashed var(--border)",
            padding: "1.5rem",
            textAlign: "center",
            color: "var(--text-muted)",
          }}
        >
          <p>{t("news.noNews")}</p>
          <p style={{ fontSize: "0.75rem", marginTop: "0.5rem" }}>
            {lang === "ar"
              ? "تُحدَّث الأخبار تلقائياً كل 15 دقيقة."
              : "News refreshes automatically every 15 minutes."}
          </p>
        </div>
      )}

      {!loading && error && (
        <div
          style={{
            borderRadius: "var(--md-sys-shape-corner-medium)",
            border: "1px dashed var(--border)",
            padding: "1.5rem",
            textAlign: "center",
            color: "var(--text-muted)",
          }}
        >
          <p>{t("news.noNews")}</p>
          <p style={{ fontSize: "0.75rem", marginTop: "0.5rem" }}>
            {lang === "ar"
              ? "تُحدَّث الأخبار تلقائياً كل 15 دقيقة."
              : "News refreshes automatically every 15 minutes."}
          </p>
        </div>
      )}

      {!loading && news.length > 0 && (
        <div
          style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}
        >
          {news.map((item, idx) => (
            <a
              key={item.link || idx}
              href={/^https?:\/\//i.test(item.link || "") ? item.link : "#"}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "block",
                padding: "0.75rem",
                background: "var(--bg-hover)",
                borderRadius: "var(--md-sys-shape-corner-medium)",
                border: "1px solid var(--border)",
                textDecoration: "none",
                color: "inherit",
                transition: "var(--transition-smooth)",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLAnchorElement).style.borderColor =
                  "var(--accent-make)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLAnchorElement).style.borderColor =
                  "var(--border)";
              }}
            >
              <div
                style={{
                  fontWeight: 500,
                  fontSize: "0.9rem",
                  marginBlockEnd: "0.4rem",
                  lineHeight: 1.4,
                  color: "var(--text-primary)",
                  transition: "var(--transition-smooth)",
                }}
                className="news-headline"
              >
                {truncate(item.title, 100)}
              </div>
              <div
                style={{
                  fontSize: "0.75rem",
                  color: "var(--text-muted)",
                  display: "flex",
                  gap: "0.4rem",
                  alignItems: "center",
                }}
              >
                <span>{item.publisher}</span>
                <span>·</span>
                <span dir="ltr">{timeAgo(item.publishedAt)}</span>
              </div>
            </a>
          ))}
        </div>
      )}
    </GlassPanel>
  );
};
