/**
 * BB-Terminal — Shared UI primitives
 * Used by every function screen for consistent loading / error / empty states.
 */
import { ApiError } from "@/lib/api";
import { useTranslatedText } from "@/hooks/useTranslatedText";
import { type Lang } from "@/lib/i18n";

/** Machine-translates a full sentence via MyMemory (React-Query cached). */
export function TranslatedHeadline({ text, lang }: { text: string; lang: Lang }) {
  const { text: translated, isLoading } = useTranslatedText(text, lang);
  return (
    <span className={isLoading ? "opacity-50 animate-pulse" : ""}>
      {translated || text}
    </span>
  );
}


// ─── Loading ──────────────────────────────────────────────────────────────
export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="p-6 text-term-muted uppercase text-[11px] tracking-widest flex items-center gap-2">
      <span className="caret" />
      {label}
    </div>
  );
}

// ─── Error panel ──────────────────────────────────────────────────────────
export function ErrorPanel({ error, symbol }: { error: unknown; symbol?: string }) {
  const isApiError = error instanceof ApiError;
  const needsKey   = isApiError ? (error as ApiError).needsKey : undefined;
  const status     = isApiError ? (error as ApiError).status  : undefined;

  // 401 / 403 with a named credential → friendly key hint
  if (needsKey) {
    return (
      <div className="p-6 flex flex-col gap-3 max-w-lg">
        <div className="text-term-amber text-[11px] uppercase tracking-[0.3em] font-bold">
          API KEY REQUIRED
        </div>
        <div className="text-term-text text-[12px] leading-relaxed">
          This function needs the <span className="text-term-amberBright num">{needsKey}</span> credential.
        </div>
        <div className="text-term-muted text-[11px] leading-relaxed">
          Add it to{" "}
          <code className="text-term-amberBright">~/.openbb_platform/user_settings.json</code>:
        </div>
        <pre className="text-[11px] text-term-text bg-term-bg2 border border-term-border p-3 rounded-none">
{`{
  "credentials": {
    "${needsKey}": "YOUR_KEY_HERE"
  }
}`}
        </pre>
        <div className="sub-header">
          Then restart the API: <span className="text-term-amber">./stop.sh &amp;&amp; ./start.sh</span>
        </div>
      </div>
    );
  }

  // Network / server error
  return (
    <div className="p-6 flex flex-col gap-2 max-w-lg">
      <div className="text-term-red text-[11px] uppercase tracking-[0.3em] font-bold">
        DATA UNAVAILABLE{status ? ` · HTTP ${status}` : ""}
      </div>
      {symbol && (
        <div className="text-term-muted text-[11px]">
          Symbol: <span className="text-term-amber num">{symbol}</span>
        </div>
      )}
      <div className="text-term-text text-[12px] leading-relaxed mt-1">
        {error instanceof Error ? error.message : "Unknown error. Is the OpenBB API running on port 6900?"}
      </div>
      <div className="sub-header mt-2">
        Check the API:&nbsp;
        <span className="text-term-amber">./start.sh</span>
        &nbsp;·&nbsp;
        OpenBB on&nbsp;
        <span className="text-term-amber num">http://localhost:6900</span>
      </div>
    </div>
  );
}

// ─── Empty / no data ──────────────────────────────────────────────────────
export function DataUnavailable({
  symbol,
  message = "No data available for this security.",
}: {
  symbol?: string;
  message?: string;
}) {
  return (
    <div className="p-6 flex flex-col gap-2 text-[12px]">
      <div className="text-term-muted text-[11px] uppercase tracking-[0.25em] font-bold">
        NO DATA
      </div>
      {symbol && (
        <div className="text-term-muted text-[11px]">
          Symbol: <span className="text-term-amber num">{symbol}</span>
        </div>
      )}
      <div className="text-term-text">{message}</div>
    </div>
  );
}
