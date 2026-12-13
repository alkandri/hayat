// @ts-nocheck
import { useState } from "react";
import { useAuth } from "@/shared/lib/context/AuthContext";
import {
  readLockPrefs,
  writeLockPrefs,
  useScreenLock,
  type LockPrefs,
} from "@/shared/hooks/useScreenLock";
import { api } from "@/shared/api/api";
import { pinWeakness, pinWeaknessMessage } from "@/shared/lib/pinPolicy";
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

const PIN_FORMAT = /^[0-9]{4,6}$/;

/** Changes the ACCOUNT PIN on the server (the same PIN used to sign in and to unlock the screen lock). */
const ChangePinForm = ({ currentUser, t, addToast, lang }: any) => {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [doneWarning, setDoneWarning] = useState(false);
  const [busy, setBusy] = useState(false);

  const field = (label: string, value: string, set: (v: string) => void) => (
    <input
      type="password"
      inputMode="numeric"
      autoComplete="off"
      aria-label={label}
      placeholder={label}
      className="input-field text-center tracking-widest"
      value={value}
      onKeyDown={(e) => {
        // Enter changes the PIN; it must not submit the Settings page form this sits in.
        if (e.key === "Enter") {
          e.preventDefault();
          submit();
        }
      }}
      onChange={(e) => {
        set(normalizePinDigits(e.target.value));
        setError(null);
        setDone(null);
      }}
    />
  );

  const submit = async () => {
    if (busy) return;
    if (!PIN_FORMAT.test(current) || !PIN_FORMAT.test(next)) {
      setError(t("A PIN is 4 to 6 digits", "الرمز السري من 4 إلى 6 أرقام"));
      return;
    }
    if (next !== confirm) {
      setError(
        t(
          "The new PIN and its confirmation do not match",
          "الرمز الجديد وتأكيده غير متطابقين",
        ),
      );
      return;
    }
    if (next === current) {
      setError(
        t(
          "The new PIN must differ from the current one",
          "يجب أن يختلف الرمز الجديد عن الحالي",
        ),
      );
      return;
    }
    const weak = pinWeakness(next); // same rule and wording as the server
    if (weak) {
      setError(pinWeaknessMessage(weak, lang));
      return;
    }
    setBusy(true);
    try {
      const result = await api.updatePin(currentUser?.name, next, current);
      // B-01: the PIN changed, but a local copy that could not be re-encrypted was left in place.
      const kept = Boolean(
        result && typeof result === "object" && result.localCopyKept,
      );
      const msg = kept
        ? t(
            "PIN changed, but a local copy could not be re-encrypted; it was left in place.",
            "تم تغيير الرمز السري، لكن تعذّرت إعادة تشفير نسخة محلية؛ تُركت كما هي.",
          )
        : t(
            "PIN changed. Use the new PIN next time you sign in.",
            "تم تغيير الرمز السري. استخدم الرمز الجديد عند تسجيل الدخول القادم.",
          );
      setDone(msg);
      setDoneWarning(kept);
      addToast?.(msg, kept ? "warning" : "success");
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch (err: any) {
      // The server's own message, in the UI language (currentPinRequired, invalidCredentials, pinTooWeak,
      // tooManyAttempts, demoPinFixed, ...). A failed request means nothing was changed.
      setError(
        err?.code
          ? err.message
          : t(
              "Could not reach the server. Your PIN was not changed.",
              "تعذر الاتصال بالخادم. لم يتغير الرمز السري.",
            ),
      );
    } finally {
      setBusy(false);
    }
  };

  // Not a <form>: the Settings page already wraps every tab in its own form, and a nested form
  // would submit (and reload) the page instead of changing the PIN.
  return (
    <div
      className="mt-6 border-t pt-4 flex flex-col gap-3"
      style={{ borderColor: "var(--border)" }}
    >
      <h3 className="font-bold">{t("Account PIN", "الرمز السري للحساب")}</h3>
      <p className="text-sm text-muted-foreground">
        {t(
          "The PIN you use to sign in and to unlock the screen lock.",
          "الرمز الذي تستخدمه لتسجيل الدخول ولفتح قفل الشاشة.",
        )}
      </p>
      {field(t("Current PIN", "الرمز السري الحالي"), current, setCurrent)}
      {field(t("New PIN", "الرمز السري الجديد"), next, setNext)}
      {field(
        t("Confirm new PIN", "تأكيد الرمز السري الجديد"),
        confirm,
        setConfirm,
      )}
      {error && (
        <p
          role="alert"
          className="text-sm m-0"
          style={{ color: "var(--danger)" }}
        >
          {error}
        </p>
      )}
      {done && (
        <p
          role="status"
          className="text-sm m-0"
          style={{
            color: doneWarning
              ? "var(--accent-orange, #b45309)"
              : "var(--accent-green)",
          }}
        >
          {done}
        </p>
      )}
      <button
        type="button"
        className="btn btn-primary"
        disabled={busy}
        onClick={() => submit()}
      >
        {t("Change PIN", "تغيير الرمز السري")}
      </button>
    </div>
  );
};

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
  const { lockNow } = useScreenLock();

  const save = (next: LockPrefs) => {
    if (!email) return;
    writeLockPrefs(email, next);
    setPrefs(next);
  };

  // The screen lock unlocks with the account PIN, so enabling it no longer asks for a second PIN.
  const onToggle = (on: boolean) =>
    save({ enabled: on, autoLockMinutes: prefs.autoLockMinutes });

  return (
    <section dir={isEn ? "ltr" : "rtl"} className="card p-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-bold">
            {t("Screen lock with a PIN", "قفل الشاشة برمز PIN")}
          </h3>
          <p className="text-sm text-muted-foreground">
            {t(
              "Optional, off by default. When enabled the app locks itself after a period of inactivity. Unlock it with your account PIN.",
              "ميزة اختيارية: معطّلة افتراضياً. عند تفعيلها يُقفل التطبيق تلقائياً بعد فترة خمول. افتحه بالرمز السري لحسابك.",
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
      {prefs.enabled && (
        <button
          type="button"
          className="btn btn-secondary mt-3"
          onClick={lockNow}
        >
          {t("Lock now", "اقفل الآن")}
        </button>
      )}

      <ChangePinForm
        currentUser={currentUser}
        t={t}
        addToast={addToast}
        lang={lang}
      />

      <div
        className="mt-6 border-t pt-4"
        style={{ borderColor: "var(--border)" }}
      >
        <h3 className="font-bold">{t("This device", "هذا الجهاز")}</h3>
        <p className="text-sm text-muted-foreground">
          {t(
            "Your financial data stays encrypted on this device so it is available offline. If this is a shared or public computer, remove it before you leave.",
            "تبقى بياناتك المالية مشفّرة على هذا الجهاز حتى تتوفر دون اتصال. إن كان جهازاً مشتركاً أو عاماً، احذفها قبل أن تنصرف.",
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
          <div
            className="mt-3 rounded-lg p-3"
            style={{ background: "rgba(239,68,68,0.08)" }}
          >
            <p className="text-sm" style={{ color: "var(--danger)" }}>
              {t(
                "This deletes the copy stored on this device only. Your account and anything already synced to the server are not affected, so you can sign in again on another device.",
                "سيُحذف النسخة المحفوظة على هذا الجهاز فقط. حسابك وأي بيانات مزامنة مع السيرفر لن تتأثر، ويمكنك تسجيل الدخول من جهاز آخر.",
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
                      `تم حذف ${removed} عنصر محلي من هذا الجهاز.`,
                    ),
                    "success",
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
