// @ts-nocheck
import { useState } from "react";
import { useAuth } from "@/shared/lib/context/AuthContext";
import {
  readLockPrefs,
  DEFAULT_LOCK_PREFS,
  type LockPrefs,
} from "@/shared/hooks/useScreenLock";
import { hashPin, createVerificationHash } from "@/shared/lib/utils/pinCrypto";
import { forgetDeviceData } from "@/shared/lib/utils/deviceData";
import { useLanguage } from "@/shared/lib/context/LanguageContext";
import { useToast } from "@/shared/lib/context/ToastContext";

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

const PinSetupModal = ({ onDone, onCancel, t }: any) => {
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
          {t("Create a PIN", "إنشاء رمز PIN")}
        </h3>

        {error && (
          <p className="text-center text-sm m-0 text-red-500">{error}</p>
        )}

        <input
          type="password"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={6}
          aria-label={t("New PIN (4-6 digits)", "الرمز السري الجديد (4-6 أرقام)")}
          className="input-field text-center tracking-widest text-lg"
          placeholder={t("PIN (4-6 digits)", "الرمز (4-6 أرقام)")}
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
                setError(t("The PIN can be at most 6 digits", "الحد الأقصى للرمز السري هو 6 أرقام"));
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
          aria-label={t("Confirm the PIN", "تأكيد الرمز السري")}
          className="input-field text-center tracking-widest text-lg"
          placeholder={t("Confirm PIN", "تأكيد الرمز")}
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
            {t("Save", "حفظ")}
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
            {t("Cancel", "إلغاء")}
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
  const { lang } = useLanguage();
  const { addToast } = useToast();
  const isEn = lang === "en";
  const t = (en: string, ar: string) => (isEn ? en : ar);
  const [confirmForget, setConfirmForget] = useState(false);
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
      return {
        error: t(
          "The two PINs do not match, or the PIN is not 4-6 digits",
          "الرمزان غير متطابقين أو الرمز ليس بين 4 و 6 أرقام"
        ),
      };
    const { hash, salt } = await hashPin(pin);
    const verificationHash = await createVerificationHash(hash);
    save({ ...prefs, enabled: true, pinHash: verificationHash, pinSalt: salt });
    setStage("idle");
    return { error: null };
  };

  return (
    <section dir={isEn ? "ltr" : "rtl"} className="card p-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-bold">{t("Screen lock with a PIN", "قفل الشاشة برمز PIN")}</h3>
          <p className="text-sm text-muted-foreground">
            {t(
              "Optional, off by default. When enabled the app locks itself after a period of inactivity.",
              "ميزة اختيارية: معطّلة افتراضياً. عند تفعيلها يُقفل التطبيق تلقائياً بعد فترة خمول."
            )}
          </p>
        </div>
        <Switch
          checked={prefs.enabled}
          onCheckedChange={onToggle}
          aria-label={t("Enable screen lock", "تفعيل قفل الشاشة")}
        />
      </div>
      {prefs.enabled && (
        <label className="mt-4 flex items-center gap-3 text-sm">
          {t("Auto-lock after", "القفل التلقائي بعد")}
          <select
            className="input-field w-28"
            value={prefs.autoLockMinutes}
            onChange={(e) =>
              save({ ...prefs, autoLockMinutes: +e.target.value })
            }
          >
            <option value={0}>{t("Manual only", "يدوي فقط")}</option>
            <option value={1}>{t("1 minute", "دقيقة")}</option>
            <option value={5}>{t("5 minutes", "5 دقائق")}</option>
            <option value={15}>{t("15 minutes", "15 دقيقة")}</option>
          </select>
        </label>
      )}
      {stage === "create" && (
        <PinSetupModal
          onDone={onPinCreated}
          onCancel={() => setStage("idle")}
          t={t}
        />
      )}

      <div className="mt-6 border-t pt-4" style={{ borderColor: "var(--border)" }}>
        <h3 className="font-bold">{t("This device", "هذا الجهاز")}</h3>
        <p className="text-sm text-muted-foreground">
          {t(
            "Your financial data stays encrypted on this device so it is available offline. If this is a shared or public computer, remove it before you leave.",
            "تبقى بياناتك المالية مشفّرة على هذا الجهاز حتى تتوفر دون اتصال. إن كان جهازاً مشتركاً أو عاماً، احذفها قبل أن تنصرف."
          )}
        </p>
        {!confirmForget ? (
          <button
            type="button"
            className="btn btn-secondary mt-3"
            onClick={() => setConfirmForget(true)}
          >
            {t("Remove my data from this device", "حذف بياناتي من هذا الجهاز")}
          </button>
        ) : (
          <div className="mt-3 rounded-lg p-3" style={{ background: "rgba(239,68,68,0.08)" }}>
            <p className="text-sm" style={{ color: "var(--danger)" }}>
              {t(
                "This deletes the copy stored on this device only. Your account and anything already synced to the server are not affected, so you can sign in again on another device.",
                "سيُحذف النسخة المحفوظة على هذا الجهاز فقط. حسابك وأي بيانات مزامنة مع السيرفر لن تتأثر، ويمكنك تسجيل الدخول من جهاز آخر."
              )}
            </p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const removed = forgetDeviceData({
                    id: currentUser?.id,
                    name: currentUser?.name,
                    email: currentUser?.email,
                  });
                  setConfirmForget(false);
                  addToast(
                    t(
                      `Removed ${removed} local item(s) from this device.`,
                      `تم حذف ${removed} عنصر محلي من هذا الجهاز.`
                    ),
                    "success"
                  );
                }}
              >
                {t("Yes, remove it", "نعم، احذفها")}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirmForget(false)}
              >
                {t("Cancel", "إلغاء")}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
