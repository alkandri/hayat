import { useEffect, useState } from "react";
import { useWorkspace } from "@/store/workspaceStore";
import { useLang } from "@/store/langStore";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/cn";

export function StatusBar() {
  const [now, setNow]     = useState(() => new Date());
  const [apiOk, setApiOk] = useState<boolean | null>(null);
  const tabs               = useWorkspace((s) => s.tabs);
  const { lang }           = useLang();
  const isRtl              = lang === "ar";
  const locale             = lang === "ar" ? "ar-SA" : undefined;

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let alive = true;
    const ping = async () => {
      try {
        const r = await fetch("/api/v1/equity/price/quote?symbol=SPY&provider=yfinance");
        if (alive) setApiOk(r.ok);
      } catch { if (alive) setApiOk(false); }
    };
    ping();
    const timer = setInterval(ping, 15_000);
    return () => { alive = false; clearInterval(timer); };
  }, []);

  const dotClass =
    apiOk == null ? "w-1.5 h-1.5 bg-term-muted"
    : apiOk       ? "w-1.5 h-1.5 bg-term-green shadow-[0_0_6px_rgba(34,238,34,0.6)]"
                  : "w-1.5 h-1.5 bg-term-red shadow-[0_0_6px_rgba(255,59,59,0.6)]";

  return (
    <div className={cn(
      "h-6 px-3 flex items-center justify-between",
      "border-t border-term-border bg-term-panel2",
      "text-[10px] uppercase tracking-[0.18em] text-term-muted",
      isRtl && "flex-row-reverse"
    )}>
      {/* Left cluster */}
      <div className={cn("flex items-center gap-5", isRtl && "flex-row-reverse")}>
        <span className="flex items-center gap-2">
          <span className={dotClass} />
          <span>OPENBB&nbsp;
            <span className={apiOk ? "text-term-green" : "text-term-red"}>
              {apiOk == null ? "…" : apiOk ? t("ui_live") : t("ui_down")}
            </span>
          </span>
        </span>

        <span>
          {t("ui_provider")}&nbsp;
          <span className="text-term-amber ml-1 num" dir="ltr">YFINANCE</span>
        </span>

        <span>
          {t("ui_tabs")}&nbsp;
          <span className="text-term-text ml-1 num" dir="ltr">{tabs.length}</span>
        </span>
      </div>

      {/* Right cluster — date & time, locale-aware */}
      <div className={cn("flex items-center gap-5 num", isRtl && "flex-row-reverse")} dir="ltr">
        <span>
          {now.toLocaleDateString(locale, {
            year: "numeric", month: "short", day: "2-digit",
          })}
        </span>
        <span className="text-term-amber">
          {now.toLocaleTimeString(locale)}
        </span>
      </div>
    </div>
  );
}
