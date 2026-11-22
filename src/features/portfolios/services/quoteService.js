// quoteService.js
// Official relative endpoint: Vite proxies /.netlify/functions -> :8888,
// and netlify dev serves it on 8888 directly. No port/host hardcoding.
const ENDPOINT = "/api/quote";
const CACHE_TTL = 30 * 1000; // 30 ثانية
const cache = new Map(); // كاش محلي لحفظ الأسعار مؤقتاً

function readCache(symbols) {
  const fresh = {};
  const stale = [];
  const now = Date.now();
  for (const s of symbols) {
    const trimmed = String(s || "").trim();
    const upper = trimmed.toUpperCase();
    const hit = cache.get(s) || cache.get(trimmed) || cache.get(upper) || cache.get(`${upper}.KW`);
    if (hit && now - hit.ts < CACHE_TTL) fresh[s] = hit.quote;
    else stale.push(s);
  }
  return { fresh, stale };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const REQ_TIMEOUT_MS = 12000; // Allow multi-symbol server batch (3.5s upstream + serverless cold start) to complete

function withTimeoutSignal(callerSignal, timeoutMs = REQ_TIMEOUT_MS) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(new Error("timeout")), timeoutMs);
  const onCallerAbort = () => ctrl.abort(callerSignal.reason);
  if (callerSignal) {
    if (callerSignal.aborted) ctrl.abort(callerSignal.reason);
    else callerSignal.addEventListener("abort", onCallerAbort, { once: true });
  }
  return {
    signal: ctrl.signal,
    cleanup: () => {
      clearTimeout(timer);
      if (callerSignal) callerSignal.removeEventListener("abort", onCallerAbort);
    },
  };
}

// جلب حزمة الأسعار مع معالجة مرنة للبيانات القادمة من ياهو
async function fetchChunk(part, signal) {
  const url = ENDPOINT + "?symbols=" + encodeURIComponent(part.join(","));
  let lastErr = "network_error";
  
  for (let attempt = 0; attempt < 2; attempt++) {
    const { signal: reqSignal, cleanup } = withTimeoutSignal(signal);
    try {
      const res = await fetch(url, { signal: reqSignal, headers: { Accept: "application/json" } });
      if (!res.ok) {
        lastErr = "proxy_" + res.status;
        if ((res.status >= 500 || res.status === 429) && attempt === 0) {
          cleanup();
          await sleep(300);
          continue; 
        }
        const err = new Error(lastErr);
        err.noRetry = true;
        throw err;
      }
      
      const jsonResult = await res.json();
      
      // تهيئة البيانات لتتوافق مع الفرونت إند
      const processedQuotes = {};
      const processedErrors = {};
      
      const quotesArray = jsonResult?.quotes || jsonResult?.quoteResponse?.result || [];
      
      quotesArray.forEach(q => {
        if (q.symbol) {
          const parsedPrice =
            q.price != null && q.price !== "" && !Number.isNaN(Number(q.price))
              ? Number(q.price)
              : null;
          if (parsedPrice !== null || q.synthetic) {
            processedQuotes[q.symbol] = {
              ...q,
              price: parsedPrice,
              previousClose:
                q.previousClose != null && !Number.isNaN(Number(q.previousClose))
                  ? Number(q.previousClose)
                  : null,
              changePercent:
                q.changePercent != null && !Number.isNaN(Number(q.changePercent))
                  ? Number(q.changePercent)
                  : null,
            };
          } else {
            processedErrors[q.symbol] = q.error || 'no_price';
          }
        }
      });

      if (jsonResult?.errors) {
        Object.assign(processedErrors, jsonResult.errors);
      }
      
      return { quotes: processedQuotes, errors: processedErrors };
      
    } catch (e) {
      if (signal && signal.aborted) {
        const abortErr = new Error("Aborted");
        abortErr.name = "AbortError";
        throw abortErr;
      }
      lastErr = e.message || "network_error";
      if (!e.noRetry && attempt === 0) {
        await sleep(300);
        continue;
      }
      break;
    } finally {
      cleanup();
    }
  }
  throw new Error(lastErr);
}

// جلب الأسعار لرموز متعددة
export async function fetchQuotes(symbols, { force = false, signal } = {}) {
  const unique = [...new Set((symbols || []).map((s) => s.trim()).filter(Boolean))];
  if (unique.length === 0) return { quotes: {}, errors: {} };

  const { fresh, stale } = force ? { fresh: {}, stale: unique } : readCache(unique);
  if (stale.length === 0) return { quotes: fresh, errors: {} };

  const chunks = chunk(stale, 40);
  const quotes = { ...fresh };
  const errors = {};

  for (const part of chunks) {
    try {
      const data = await fetchChunk(part, signal);
      const now = Date.now();
      for (const [sym, q] of Object.entries(data.quotes || {})) {
        quotes[sym] = q;
        cache.set(sym, { quote: q, ts: now });
        cache.set(sym.toUpperCase(), { quote: q, ts: now });
      }
      for (const [sym, err] of Object.entries(data.errors || {})) errors[sym] = err;
    } catch (e) {
      if (e.name === "AbortError") throw e;
      const reason = e.message || "network_error";
      for (const sym of part) errors[sym] = reason;
    }
  }
  return { quotes, errors };
}

// جلب سعر سهم مفرد (مثل كود التعبئة التلقائية عند البيع أو الشراء)
export async function fetchQuote(symbol, opts) {
  const clean = (symbol || "").trim();
  if (!clean) return { quote: null, error: "empty_symbol" };
  const { quotes, errors } = await fetchQuotes([clean], opts);
  const upper = clean.toUpperCase();
  const quote =
    quotes[clean] ||
    quotes[upper] ||
    quotes[`${upper}.KW`] ||
    Object.values(quotes).find((q) => q && String(q.symbol).toUpperCase() === upper) ||
    null;
  const error =
    errors[clean] ||
    errors[upper] ||
    (quote ? null : Object.values(errors)[0] || null);
  return { quote, error };
}

export function clearQuoteCache() {
  cache.clear();
}

export function quoteEndpoint() {
  return ENDPOINT;
}

function chunk(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}
