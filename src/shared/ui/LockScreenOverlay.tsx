// @ts-nocheck
import { useRef, useState } from "react";
import { useScreenLock, dropLegacyLockPin } from "@/shared/hooks/useScreenLock";
import { useAuth } from "@/shared/lib/context/AuthContext";
import { useLanguage } from "@/shared/lib/context/LanguageContext";
import { verifyPin } from "@/shared/api/api";
import RetryCountdown from "@/shared/ui/RetryCountdown";

const MAX_ATTEMPTS = 5;

// Above every app layer (the highest in use is 100000) and opaque, so nothing behind it can be read
// or clicked while locked.
const LOCK_COVER_STYLE = {
  position: "fixed",
  inset: 0,
  zIndex: 100001,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: "0.75rem",
  background: "var(--bg-primary)",
  color: "var(--text-primary)",
};
const KEYPAD_STYLE = {
  display: "grid",
  gridTemplateColumns: "repeat(3, 3.5rem)",
  gap: "0.75rem",
};
const KEY_STYLE = {
  width: "3.5rem",
  height: "3.5rem",
  borderRadius: "50%",
  border: "1px solid var(--border)",
  background: "var(--bg-input)",
  color: "var(--text-primary)",
  fontSize: "1.25rem",
  fontWeight: 600,
  cursor: "pointer",
};
const DOT_STYLE = { width: "0.75rem", height: "0.75rem", borderRadius: "50%" };

export function LockScreenOverlay() {
  const { shouldShowLockScreen, unlock, email } = useScreenLock();
  const { currentUser, logout } = useAuth();
  const { lang } = useLanguage();
  const isEn = lang === "en";
  const t = (en: string, ar: string) => (isEn ? en : ar);
  const [pin, setPin] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Account locked out by the server: count down from its Retry-After before accepting another try.
  const [retry, setRetry] = useState<{ seconds: number; key: number } | null>(
    null,
  );
  const retrySeq = useRef(0);

  // ✅ THE FIX: unmounts entirely unless every guard passes: no overlay, no pointer trap
  if (!shouldShowLockScreen) return null;

  // Known PIN length lets the keypad submit on the last digit; otherwise the user presses Unlock.
  const expectedLength = Number(currentUser?.pinLength);
  const autoSubmitAt =
    expectedLength >= 4 && expectedLength <= 6 ? expectedLength : null;

  // The screen lock unlocks with the ACCOUNT PIN, checked by the server (which also counts failures
  // toward the account lockout). There is no second, local PIN hash any more.
  const submit = async (candidate: string) => {
    if (busy || retry || candidate.length < 4) return;
    setBusy(true);
    const res = await verifyPin(
      candidate,
      null,
      currentUser?.name,
      currentUser?.id,
    );
    setBusy(false);
    setPin("");
    if (res.matches) {
      dropLegacyLockPin(email);
      setAttempts(0);
      setError(null);
      unlock();
      return;
    }
    if (res.error === "network") {
      // Never unlock silently when the PIN cannot be checked.
      setError(
        t(
          "Could not reach the server to check your PIN. The screen stays locked. Try again.",
          "تعذر الاتصال بالخادم للتحقق من الرمز السري. ستبقى الشاشة مقفلة. حاول مرة أخرى.",
        ),
      );
      return;
    }
    if (res.error === "locked") {
      if (res.retryAfter)
        setRetry({ seconds: res.retryAfter, key: ++retrySeq.current });
      setError(
        res.message ||
          t(
            "Too many attempts. Try again later.",
            "محاولات كثيرة. حاول لاحقاً.",
          ),
      );
      return;
    }
    const next = attempts + 1;
    setAttempts(next);
    if (next >= MAX_ATTEMPTS) {
      logout();
      return;
    }
    setError(
      t(
        `Incorrect PIN: attempt ${next} of ${MAX_ATTEMPTS}`,
        `رمز غير صحيح: المحاولة ${next} من ${MAX_ATTEMPTS}`,
      ),
    );
  };

  const press = (d: string) => {
    if (busy || retry) return;
    const next = (pin + d).slice(0, 6);
    setPin(next);
    setError(null);
    if (autoSubmitAt && next.length === autoSubmitAt) submit(next);
  };

  return (
    <div
      dir={isEn ? "ltr" : "rtl"}
      role="dialog"
      aria-modal="true"
      aria-label={t("Screen lock", "شاشة القفل")}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-background/95 backdrop-blur-sm"
      // Inline on purpose: these utility classes are not in the compiled CSS, so without this the
      // "lock" was transparent and the sidebar and header stayed above it, clickable.
      style={LOCK_COVER_STYLE}
    >
      <p className="mb-1 text-sm text-muted-foreground">
        {t("Hello", "مرحباً")} {currentUser?.name}
      </p>
      <h2 className="mb-6 text-lg font-bold">
        {t(
          "Enter your account PIN to unlock",
          "أدخل الرمز السري لحسابك لفتح القفل",
        )}
      </h2>
      <div
        className="mb-4 flex gap-3"
        aria-label={t(
          `${pin.length} digits entered`,
          `أُدخلت ${pin.length} أرقام`,
        )}
      >
        {Array.from({ length: Math.min(6, Math.max(4, pin.length)) }).map(
          (_, i) => (
            <span
              key={i}
              className={`h-3 w-3 rounded-full ${i < pin.length ? "bg-primary" : "bg-muted"}`}
              style={{
                ...DOT_STYLE,
                background:
                  i < pin.length ? "var(--accent-primary)" : "var(--border)",
              }}
            />
          ),
        )}
      </div>
      {error && (
        <p role="alert" className="mb-3 text-sm text-red-600">
          {error}
        </p>
      )}
      {retry && (
        <RetryCountdown
          key={retry.key}
          seconds={retry.seconds}
          isEn={isEn}
          onDone={() => setRetry(null)}
          style={{ marginBottom: "0.75rem", fontSize: "0.875rem" }}
        />
      )}
      <div className="grid grid-cols-3 gap-3" style={KEYPAD_STYLE}>
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"].map(
          (k, i) =>
            k === "" ? (
              <span key={i} />
            ) : (
              <button
                key={i}
                type="button"
                aria-label={
                  k === "⌫" ? t("Delete digit", "مسح رقم") : undefined
                }
                className="h-14 w-14 rounded-full border text-xl font-semibold hover:bg-muted"
                style={KEY_STYLE}
                onClick={() =>
                  k === "⌫" ? setPin((p) => p.slice(0, -1)) : press(k)
                }
              >
                {k}
              </button>
            ),
        )}
      </div>
      <button
        type="button"
        className="mt-4 rounded-full border px-6 py-2 text-sm font-semibold"
        disabled={busy || Boolean(retry) || pin.length < 4}
        onClick={() => submit(pin)}
      >
        {busy ? t("Checking…", "جارٍ التحقق…") : t("Unlock", "فتح القفل")}
      </button>
      <button
        className="mt-6 text-sm text-muted-foreground underline"
        onClick={logout}
      >
        {t(
          "Sign out and choose another account",
          "تسجيل الخروج والعودة لاختيار الحساب",
        )}
      </button>
    </div>
  );
}
