// @ts-nocheck
import { useState } from "react";
import { useAuth } from "@/shared/lib/context/AuthContext";
import {
  readLockPrefs,
  DEFAULT_LOCK_PREFS,
  type LockPrefs,
} from "@/shared/hooks/useScreenLock";
import { hashPin, createVerificationHash } from "@/shared/lib/utils/pinCrypto";

// Mock components to satisfy imports if not provided
const Switch = ({ checked, onCheckedChange, "aria-label": ariaLabel }: any) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    className={`w-10 h-6 rounded-full transition-colors ${checked ? "bg-primary" : "bg-muted"}`}
    onClick={() => onCheckedChange(!checked)}
  >
    <span
      className={`block w-4 h-4 rounded-full bg-white transition-transform ${checked ? "translate-x-4" : "translate-x-1"}`}
    />
  </button>
);

const normalizePinDigits = (raw: string) =>
  String(raw || "")
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
    .replace(/[^0-9]/g, "");

const PinSetupModal = ({ onDone, onCancel }: any) => {
  const [pin, setPin] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const res = await onDone(pin, confirm);
    if (res.error) setError(res.error);
  };

  return (
    <div
      className="fixed inset-0 flex items-center justify-center z-[100]"
      style={{ background: "rgba(0, 0, 0, 0.85)", backdropFilter: "blur(8px)" }}
    >
      <div
        className="p-6 flex flex-col gap-4 rounded-xl shadow-2xl"
        style={{
          width: "320px",
          backgroundColor: "#0a0a0a",
          border: "1px solid #333",
        }}
      >
        <h3 className="font-bold text-center text-lg m-0 text-white">
          إنشاء رمز PIN
        </h3>

        {error && (
          <p className="text-center text-sm m-0 text-red-500">{error}</p>
        )}

        <input
          type="password"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={6}
          aria-label="الرمز السري الجديد (4-6 أرقام)"
          className="input-field text-center tracking-widest text-lg"
          placeholder="الرمز (4-6 أرقام)"
          value={pin}
          onKeyDown={(e) => {
            if (e.key === "Backspace" || e.key === "Delete") {
              setError(null);
              return;
            }
            if (/^[0-9٠-٩۰-۹]$/.test(e.key)) {
              const hasSelection =
                e.currentTarget.selectionStart !== e.currentTarget.selectionEnd;
              if (pin.length >= 6 && !hasSelection) {
                setError("الحد الأقصى للرمز السري هو 6 أرقام");
              }
            }
          }}
          onChange={(e) =>
            setPin(normalizePinDigits(e.target.value).slice(0, 6))
          }
        />

        <input
          type="password"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={6}
          aria-label="تأكيد الرمز السري"
          className="input-field text-center tracking-widest text-lg"
          placeholder="تأكيد الرمز"
          value={confirm}
          onChange={(e) =>
            setConfirm(normalizePinDigits(e.target.value).slice(0, 6))
          }
        />

        <div className="flex gap-3 mt-2">
          <button
            className="flex-1 py-2 rounded-lg font-bold"
            style={{ background: "var(--accent-green)", color: "#000" }}
            onClick={submit}
          >
            حفظ
          </button>
          <button
            className="flex-1 py-2 rounded-lg font-bold"
            style={{
              background: "var(--bg-secondary)",
              border: "1px solid var(--glass-border)",
              color: "var(--text-primary)",
            }}
            onClick={onCancel}
          >
            إلغاء
          </button>
        </div>
      </div>
    </div>
  );
};

const lockPrefsKey = (email: string) =>
  `hayat_lock_prefs:${email.toLowerCase()}`;

export function SecuritySettings() {
  const { currentUser } = useAuth();
  const email =
    currentUser?.email || currentUser?.id || currentUser?.name || "";
  const [prefs, setPrefs] = useState<LockPrefs>(() =>
    readLockPrefs(email || null),
  );
  const [stage, setStage] = useState<"idle" | "create">("idle");

  const save = (next: LockPrefs) => {
    if (!email) return;
    localStorage.setItem(lockPrefsKey(email), JSON.stringify(next));
    setPrefs(next);
  };

  const onToggle = (on: boolean) => {
    if (!on) {
      save({ ...prefs, enabled: false, pinHash: null, pinSalt: null });
      return;
    }
    setStage("create"); // enabling REQUIRES creating a PIN
  };

  const onPinCreated = async (pin: string, confirmation: string) => {
    if (pin !== confirmation || !/^\d{4,6}$/.test(pin))
      return { error: "الرمزان غير متطابقين أو الرمز ليس بين 4 و 6 أرقام" };
    const { hash, salt } = await hashPin(pin);
    const verificationHash = await createVerificationHash(hash);
    save({ ...prefs, enabled: true, pinHash: verificationHash, pinSalt: salt });
    setStage("idle");
    return { error: null };
  };

  return (
    <section dir="rtl" className="card p-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-bold">قفل الشاشة برمز PIN</h3>
          <p className="text-sm text-muted-foreground">
            ميزة اختيارية: معطّلة افتراضياً. عند تفعيلها يُقفل التطبيق تلقائياً
            بعد فترة خمول.
          </p>
        </div>
        <Switch
          checked={prefs.enabled}
          onCheckedChange={onToggle}
          aria-label="تفعيل قفل الشاشة"
        />
      </div>
      {prefs.enabled && (
        <label className="mt-4 flex items-center gap-3 text-sm">
          القفل التلقائي بعد
          <select
            className="input-field w-28"
            value={prefs.autoLockMinutes}
            onChange={(e) =>
              save({ ...prefs, autoLockMinutes: +e.target.value })
            }
          >
            <option value={0}>يدوي فقط</option>
            <option value={1}>دقيقة</option>
            <option value={5}>5 دقائق</option>
            <option value={15}>15 دقيقة</option>
          </select>
        </label>
      )}
      {stage === "create" && (
        <PinSetupModal
          onDone={onPinCreated}
          onCancel={() => setStage("idle")}
        />
      )}
    </section>
  );
}
