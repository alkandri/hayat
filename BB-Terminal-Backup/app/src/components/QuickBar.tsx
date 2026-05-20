import { useWorkspace } from "@/store/workspaceStore";
import { FN_BY_CODE, type FunctionCode } from "@/lib/functions";
import { cn } from "@/lib/cn";
import { t } from "@/lib/i18n";
import { useLang } from "@/store/langStore";

interface Btn { code: FunctionCode; tKey: string; }

const BUTTONS: Btn[] = [
  { code: "CC",     tKey: "qb_home" },
  { code: "INTEL",  tKey: "qb_intel" },
  { code: "GP",     tKey: "qb_chart" },
  { code: "KEY",    tKey: "qb_ratios" },
  { code: "FA",     tKey: "qb_fin" },
  { code: "OMON",   tKey: "qb_options" },
  { code: "NI",     tKey: "qb_news" },
  { code: "MOV",    tKey: "qb_movers" },
  { code: "WEI",    tKey: "qb_global" },
  { code: "CRYPTO", tKey: "qb_crypto" },
  { code: "FXC",    tKey: "qb_fx" },
  { code: "CURV",   tKey: "qb_yields" },
  { code: "HELP",   tKey: "qb_help" },
];

export function QuickBar() {
  useLang(); // subscribe to lang changes so labels re-render
  const { openTab, activeSymbol, tabs, activeTabId } = useWorkspace();
  const activeCode = tabs.find((tb) => tb.id === activeTabId)?.code;

  return (
    <div className="flex items-stretch h-9 bg-term-bg2 border-b border-term-border overflow-x-auto scroll-thin">
      <span className="hidden sm:flex items-center px-3 sub-header shrink-0 border-r border-term-border">
        {t("ui_quick")}
      </span>
      {BUTTONS.map((b) => {
        const fn = FN_BY_CODE[b.code];
        const isActive = b.code === activeCode;
        const needsSymbol = fn.needsSymbol;
        const title = needsSymbol
          ? `${b.code} — ${fn.name} · uses CTX ${activeSymbol ?? "AAPL"}`
          : `${b.code} — ${fn.name}`;
        return (
          <button
            key={b.code}
            title={title}
            onClick={() => openTab(b.code, needsSymbol ? (activeSymbol ?? "AAPL") : undefined)}
            className={cn(
              "group flex flex-col items-center justify-center px-3 py-1 border-r border-term-border shrink-0 min-w-[78px] transition-colors",
              isActive
                ? "bg-term-amberSubtle text-term-amber"
                : "hover:bg-term-panel2 text-term-muted hover:text-term-text"
            )}
          >
            <span className={cn(
              "text-[11px] font-bold tracking-[0.12em]",
              isActive ? "text-term-amber" : "text-term-amber/70 group-hover:text-term-amber"
            )}>
              {b.code}
            </span>
            <span className="text-[9px] uppercase tracking-[0.15em] text-term-muted group-hover:text-term-text">
              {t(b.tKey)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
