import React from "react";
import ReactDOM from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import App from "./App";
// Self-hosted fonts — no external CDN, works air-gapped
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/jetbrains-mono/600.css";
import "@fontsource/jetbrains-mono/700.css";
import "@fontsource-variable/noto-sans-arabic/index.css";
import "./index.css";

// ─── Global Error Boundary ───────────────────────────────────────────────────
// Catches unhandled render exceptions so a crash in one panel never wipes the
// entire app (the "page disappears" symptom).
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  state = { error: null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // Log locally — no external reporting
    console.error("[BB-Terminal] Render error:", error, info.componentStack);
  }
  render() {
    if (this.state.error) {
      return (
        <div className="p-6 flex flex-col gap-3 text-[12px]">
          <div className="text-term-red text-[11px] uppercase tracking-[0.3em] font-bold">
            RENDER ERROR
          </div>
          <div className="text-term-text font-mono text-[11px]">
            {(this.state.error as Error).message}
          </div>
          <button
            onClick={() => this.setState({ error: null })}
            className="px-3 py-1 border border-term-amber text-term-amber text-[11px] w-fit hover:bg-term-amberSubtle"
          >
            DISMISS
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const qc = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5_000,
      refetchOnWindowFocus: false,
      // Never retry on 4xx (API key errors, bad symbols, etc.)
      // Retry once on network/5xx errors
      retry: (failCount, error) => {
        if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
          return false;
        }
        return failCount < 1;
      },
    },
  },
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={qc}>
        <App />
      </QueryClientProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
