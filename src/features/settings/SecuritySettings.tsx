// @ts-nocheck
import { useState } from "react";
import { useAuth } from "@/shared/lib/context/AuthContext";
import {
  readLockPrefs,
  DEFAULT_LOCK_PREFS,
  type LockPrefs,
} from "@/shared/hooks/useScreenLock";
import { hashPin } from "@/shared/lib/utils/pinCrypto";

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

const PinSetupModal = ({ onDone, onCancel }: any) => {
  const [pin, setPin] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const res = await onDone(pin, confirm);
    if (res.error) setError(res.error);
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/50 z-50">
      <div className="bg-card p-6 rounded-xl w-96">
        <h3 className="font-bold mb-4">إنشاء رمز PIN</h3>
        {error && <p className="text-red-500 text-sm mb-2">{error}</p>}
        <input
          type="password"
          maxLength={4}
          className="input-field mb-2 text-center tracking-widest text-xl"
          placeholder="الرمز (4 أرقام)"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
        />
        <input
          type="password"
          maxLength={4}
          className="input-field mb-4 text-center tracking-widest text-xl"
          placeholder="تأكيد الرمز"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
        <div className="flex gap-2">
          <button className="btn btn-primary flex-1" onClick={submit}>
            حفظ
          </button>
          <button className="btn btn-secondary flex-1" onClick={onCancel}>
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
  const email = currentUser!.email;
  const [prefs, setPrefs] = useState<LockPrefs>(() => readLockPrefs(email));
  const [stage, setStage] = useState<"idle" | "create">("idle");

  const save = (next: LockPrefs) => {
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
    if (pin !== confirmation || !/^\d{4}$/.test(pin))
      return { error: "الرمزان غير متطابقين أو الرمز ليس 4 أرقام" };
    const { hash, salt } = await hashPin(pin);
    save({ ...prefs, enabled: true, pinHash: hash, pinSalt: salt });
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
