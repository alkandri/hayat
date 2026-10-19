// @ts-nocheck
import { useState } from "react";
import { useScreenLock } from "@/shared/hooks/useScreenLock";
import { useAuth } from "@/shared/lib/context/AuthContext";
import { verifyPin } from "@/shared/lib/utils/pinCrypto";

const MAX_ATTEMPTS = 5;

export function LockScreenOverlay() {
  const { shouldShowLockScreen, unlock, prefs } = useScreenLock();
  const { currentUser, logout } = useAuth();
  const [pin, setPin] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // ✅ THE FIX: unmounts entirely unless every guard passes: no overlay, no pointer trap
  if (!shouldShowLockScreen) return null;

  const submit = async (candidate: string) => {
    const ok = await verifyPin(candidate, prefs.pinHash!, prefs.pinSalt!);
    if (ok) {
      setPin("");
      setAttempts(0);
      setError(null);
      unlock();
      return;
    }
    const next = attempts + 1;
    setAttempts(next);
    setPin("");
    if (next >= MAX_ATTEMPTS) {
      logout();
      return;
    }
    setError(`رمز غير صحيح: المحاولة ${next} من ${MAX_ATTEMPTS}`);
  };

  const press = (d: string) => {
    setPin((prev) => {
      if (prev.length >= 6) return prev;
      const next = prev + d;
      if (next.length >= 4) {
        verifyPin(next, prefs.pinHash!, prefs.pinSalt!).then((ok) => {
          if (ok) {
            setPin("");
            setAttempts(0);
            setError(null);
            unlock();
          } else if (next.length >= 6) {
            submit(next);
          }
        });
      }
      return next;
    });
  };

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="شاشة القفل"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-background/95 backdrop-blur-sm"
    >
      <p className="mb-1 text-sm text-muted-foreground">
        مرحباً {currentUser?.name}
      </p>
      <h2 className="mb-6 text-lg font-bold">أدخل رمز قفل الجلسة</h2>
      <div
        className="mb-4 flex gap-3"
        aria-label={`أُدخلت ${pin.length} أرقام`}
      >
        {Array.from({ length: Math.min(6, Math.max(4, pin.length)) }).map(
          (_, i) => (
            <span
              key={i}
              className={`h-3 w-3 rounded-full ${i < pin.length ? "bg-primary" : "bg-muted"}`}
            />
          ),
        )}
      </div>
      {error && (
        <p role="alert" className="mb-3 text-sm text-red-600">
          {error}
        </p>
      )}
      <div className="grid grid-cols-3 gap-3">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"].map(
          (k, i) =>
            k === "" ? (
              <span key={i} />
            ) : (
              <button
                key={i}
                type="button"
                className="h-14 w-14 rounded-full border text-xl font-semibold hover:bg-muted"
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
        className="mt-6 text-sm text-muted-foreground underline"
        onClick={logout}
      >
        تسجيل الخروج والعودة لاختيار الحساب
      </button>
    </div>
  );
}
