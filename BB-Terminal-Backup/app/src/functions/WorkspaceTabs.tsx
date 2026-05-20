import { X } from "lucide-react";
import { useWorkspace } from "@/store/workspaceStore";
import { useLang } from "@/store/langStore";
import { cn } from "@/lib/cn";

export function WorkspaceTabs() {
  const { tabs, activeTabId, setActiveTab, closeTab } = useWorkspace();
  const { lang } = useLang();
  const isRtl = lang === "ar";

  return (
    <div className={cn(
      "flex h-7 bg-term-bg2 border-b border-term-border overflow-x-auto scroll-thin",
      isRtl && "flex-row-reverse"
    )}>
      {tabs.map((tab) => {
        const isActive = tab.id === activeTabId;
        // Ticker & code always display LTR (financial identifiers)
        const label = tab.symbol ? `${tab.symbol} · ${tab.code}` : tab.code;

        return (
          <div
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "flex items-center gap-2 h-full px-3 cursor-pointer border-r border-term-border",
              "text-[11px] tracking-wider uppercase whitespace-nowrap",
              isRtl && "border-r-0 border-l border-term-border flex-row-reverse",
              isActive
                ? "bg-term-panel text-term-amber border-t-2 border-t-term-amber"
                : "text-term-muted hover:text-term-text hover:bg-term-panel/40"
            )}
          >
            {/* Label always LTR: tickers are Latin */}
            <span className="font-semibold num" dir="ltr">{label}</span>

            {tabs.length > 1 && (
              <X
                size={11}
                className="opacity-40 hover:opacity-100 hover:text-term-red"
                onClick={(e) => { e.stopPropagation(); closeTab(tab.id); }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
