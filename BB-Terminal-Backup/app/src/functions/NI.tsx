import { useQuery } from "@tanstack/react-query";
import { fetchNewsCompany, fetchTranslation, safeHref } from "@/lib/api";
import { fmtTime } from "@/lib/format";
import { LoadingState, ErrorPanel, DataUnavailable } from "@/components/shared";
import { ExternalLink } from "lucide-react";
import { t } from "@/lib/i18n";
import { useLang } from "@/store/langStore";

export function NI({ symbol }: { symbol: string }) {
  const { lang } = useLang();

  const { data = [], isLoading, error } = useQuery({
    queryKey: ["news", symbol],
    queryFn: () => fetchNewsCompany(symbol, 50),
    staleTime: 60_000,
  });

  // Sequential batch translation — avoids parallel rate-limit hits on MyMemory.
  // Translates up to 20 headlines one-at-a-time and caches the full map.
  const { data: arTitles = {} } = useQuery<Record<string, string>>({
    queryKey: ["ni-titles-ar", symbol],
    queryFn: async () => {
      const map: Record<string, string> = {};
      for (const n of data.slice(0, 20)) {
        map[n.title] = await fetchTranslation(n.title, "ar");
      }
      return map;
    },
    enabled: lang === "ar" && data.length > 0,
    staleTime: Infinity,
    gcTime: 1000 * 60 * 60 * 24,
    retry: false,
  });

  if (isLoading) return <LoadingState label={`Loading news for ${symbol}\u2026`} />;
  if (error)     return <ErrorPanel error={error} symbol={symbol} />;
  if (data.length === 0) return <DataUnavailable symbol={symbol} message={t("panel_no_news")} />;

  return (
    <div className="divide-y divide-term-borderSoft text-[12px]">
      {data.map((n, i) => (
        <a
          key={n.id + i}
          href={safeHref(n.url)}
          target="_blank"
          rel="noreferrer noopener"
          className="flex items-start gap-3 px-4 py-2 hover:bg-term-amberSubtle group"
        >
          <div className="num text-term-muted w-28 shrink-0 pt-0.5">{fmtTime(n.date)}</div>
          <div className="flex-1 min-w-0">
            <div className="text-term-heading group-hover:text-term-amber leading-snug">
              {lang === "ar" ? (arTitles[n.title] ?? n.title) : n.title}
            </div>
            {n.summary && (
              <div className="text-term-muted mt-0.5 line-clamp-2 leading-relaxed">
                {n.summary}
              </div>
            )}
            <div className="text-term-muted text-[10px] uppercase tracking-widest mt-0.5">
              {n.source}
            </div>
          </div>
          <ExternalLink size={12} className="text-term-muted group-hover:text-term-amber mt-1 shrink-0" />
        </a>
      ))}
    </div>
  );
}
