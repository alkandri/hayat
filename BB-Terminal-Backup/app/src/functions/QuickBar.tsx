import { useWorkspace } from "@/store/workspaceStore";
import { useLang } from "@/store/langStore";
import { t } from "@/lib/i18n";
import { FN_BY_CODE, type FunctionCode } from "@/lib/functions";
import { cn } from "@/lib/cn";

interface Btn { code: FunctionCode; labelKey: string; }

const BUTTONS: Btn[] = [
  { code: "CC",     labelKey: "qb_home"    },
  { code: "INTEL",  labelKey: "qb_intel"   },
  { code: "GP",     labelKey: "qb_chart"   },
  { code: "KEY",    labelKey: "qb_ratios"  },
  { code: "FA",     labelKey: "qb_fin"     },
  { code: "OMON",   labelKey: "qb_options" },
  { code: "NI",     labelKey: "qb_news"    },
  { code: "MOV",    labelKey: "qb_movers"  },
  { code: "WEI",    labelKey: "qb_global"  },
  { code: "CRYPTO", labelKey: "qb_crypto"  },
  { code: "FXC",    labelKey: "qb_fx"      },
  { code: "CURV",   labelKey: "qb_yields"  },
  { code: "HELP",   labelKey: "qb_help"    },
];

export function QuickBar() {
  const { openTab, activeSymbol, tabs, activeTabId } = useWorkspace();
  const { lang } = useLang();
  const isRtl = lang === "ar";
  const activeCode = tabs.find((tab) => tab.id === activeTabId)?.code;

  return (
    <div className={cn(
      "flex items-stretch h-9 bg-term-bg2 border-b border-term-border overflow-x-auto scroll-thin",
      isRtl && "flex-row-reverse"
    )}>
      <span className={cn(
        "hidden sm:flex items-center px-3 sub-header shrink-0 border-r border-term-border",
        isRtl && "border-r-0 border-l border-term-border"
      )}>
        {t("ui_quick")}
      </span>

      {BUTTONS.map((b) => {
        const fn = FN_BY_CODE[b.code];
        const isActive = b.code === activeCode;
        const needsSymbol = fn.needsSymbol;
        const ctxSymbol = activeSymbol ?? "AAPL";

        return (
          <button
            key={b.code}
            title={`${b.code} — ${fn.name}${needsSymbol ? ` · CTX ${ctxSymbol}` : ""}`}
            onClick={() => openTab(b.code, needsSymbol ? ctxSymbol : undefined)}
            className={cn(
              "group flex flex-col items-center justify-center px-3 py-1",
              "border-r border-term-border shrink-0 min-w-[78px] transition-colors",
              isRtl && "border-r-0 border-l border-term-border",
              isActive
                ? "bg-term-amberSubtle text-term-amber"
                : "hover:bg-term-panel2 text-term-muted hover:text-term-text"
            )}
          >
            {/* Code always LTR */}
            <span
              dir="ltr"
              className={cn(
                "text-[11px] font-bold tracking-[0.12em] num",
                isActive ? "text-term-amber" : "text-term-amber/70 group-hover:text-term-amber"
              )}
            >
              {b.code}
            </span>
            {/* Label translates */}
            <span className="text-[9px] uppercase tracking-[0.1em] text-term-muted group-hover:text-term-text mt-0.5">
              {t(b.labelKey)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
