import { lazy, Suspense, useEffect, useMemo } from "react";
import { CommandBar } from "@/components/CommandBar";
import { QuickBar } from "@/components/QuickBar";
import { WorkspaceTabs } from "@/components/WorkspaceTabs";
import { StatusBar } from "@/components/StatusBar";
import { FunctionPanel } from "@/components/FunctionPanel";
import { useWorkspace } from "@/store/workspaceStore";
import { useLang } from "@/store/langStore";
import { FUNCTIONS } from "@/lib/functions";

// ── Lightweight screens — bundled in the main chunk ─────────────────────────
import { CC }   from "@/functions/CC";
import { HELP } from "@/functions/HELP";
import { DES }  from "@/functions/DES";
import { WEI }  from "@/functions/WEI";
import { MOV }  from "@/functions/MOV";
import { CURV } from "@/functions/CURV";

// ── Heavy screens — loaded on first use, never block initial render ───────────
// Pattern: lazy(() => import(...).then(m => ({ default: m.NAME })))
// This adapts named exports to the default-export contract React.lazy requires.
const INTEL  = lazy(() => import("@/functions/INTEL").then(m => ({ default: m.INTEL })));
const GP     = lazy(() => import("@/functions/GP").then(m => ({ default: m.GP })));
const FA     = lazy(() => import("@/functions/FA").then(m => ({ default: m.FA })));
const OMON   = lazy(() => import("@/functions/OMON").then(m => ({ default: m.OMON })));
const QR     = lazy(() => import("@/functions/QR").then(m => ({ default: m.QR })));
const HP     = lazy(() => import("@/functions/HP").then(m => ({ default: m.HP })));
const KEY    = lazy(() => import("@/functions/KEY").then(m => ({ default: m.KEY })));
const DVD    = lazy(() => import("@/functions/DVD").then(m => ({ default: m.DVD })));
const EE     = lazy(() => import("@/functions/EE").then(m => ({ default: m.EE })));
const NI     = lazy(() => import("@/functions/NI").then(m => ({ default: m.NI })));
const CRYPTO = lazy(() => import("@/functions/CRYPTO").then(m => ({ default: m.CRYPTO })));
const FXC    = lazy(() => import("@/functions/FXC").then(m => ({ default: m.FXC })));

// Minimal inline fallback — shown while the chunk downloads (usually <200ms on LAN)
function LazyFallback() {
  return (
    <div className="flex items-center justify-center h-full text-term-muted text-[11px] uppercase tracking-[0.2em]">
      <span className="animate-pulse">Loading…</span>
    </div>
  );
}

const SCREENS: Record<string, (symbol?: string) => JSX.Element> = {
  CC:     ()  => <CC />,
  INTEL:  (s) => <INTEL symbol={s!} />,
  HELP:   ()  => <HELP />,
  DES:    (s) => <DES symbol={s!} />,
  GP:     (s) => <GP symbol={s!} />,
  QR:     (s) => <QR symbol={s!} />,
  HP:     (s) => <HP symbol={s!} />,
  FA:     (s) => <FA symbol={s!} />,
  KEY:    (s) => <KEY symbol={s!} />,
  DVD:    (s) => <DVD symbol={s!} />,
  EE:     (s) => <EE symbol={s!} />,
  NI:     (s) => <NI symbol={s!} />,
  WEI:    ()  => <WEI />,
  MOV:    ()  => <MOV />,
  OMON:   (s) => <OMON symbol={s!} />,
  CURV:   ()  => <CURV />,
  FXC:    ()  => <FXC />,
  CRYPTO: ()  => <CRYPTO />,
};

export default function App() {
  const { tabs, activeTabId } = useWorkspace();
  const { lang } = useLang();

  // Keep <html dir> and <html lang> in sync with React state
  useEffect(() => {
    document.documentElement.setAttribute("lang", lang);
    document.documentElement.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
  }, [lang]);

  const active = useMemo(
    () => tabs.find((t) => t.id === activeTabId) ?? tabs[0],
    [tabs, activeTabId]
  );
  const screen = active && SCREENS[active.code]?.(active.symbol);

  return (
    <div className="h-screen flex flex-col" dir={lang === "ar" ? "rtl" : "ltr"}>
      <CommandBar />
      <QuickBar />
      <WorkspaceTabs />
      <div className="flex-1 min-h-0 p-1 flex">
        {active && (
          <FunctionPanel code={active.code} symbol={active.symbol}>
            <Suspense fallback={<LazyFallback />}>
              {screen ?? (
                <div className="p-4 text-term-muted">Function not implemented.</div>
              )}
            </Suspense>
          </FunctionPanel>
        )}
      </div>
      <StatusBar />
    </div>
  );
}

void FUNCTIONS;
