import React, { useState, useEffect, useRef } from "react";
import { Check } from "lucide-react";
import { useLanguage } from "@/shared/lib/context/LanguageContext";

export interface FinancialNumberInputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "value" | "onChange" | "onBlur"
> {
  value?: number | string | null;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
  currency?: string;
  formatAs?: "currency" | "number";
  min?: number | string;
  max?: number | string;
  allowNegative?: boolean;
}

export default function FinancialNumberInput(props: FinancialNumberInputProps) {
  const {
    style,
    value,
    onChange,
    onBlur,
    className,
    currency = "KWD",
    formatAs = "currency",
    allowNegative,
    // Handled inside handleFocus; must not be spread onto <input> or it would replace handleFocus.
    onFocus: _onFocusProp,
    ...rest
  } = props;
  const { lang = "ar" } = useLanguage() || {};
  const [isFocused, setIsFocused] = useState(false);
  const [showSaved, setShowSaved] = useState(false);
  const [validationMsg, setValidationMsg] = useState<string | null>(null);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const validationTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [userTypedZero, setUserTypedZero] = useState<boolean>(false);
  // VAL-01: an entry containing a character this field cannot accept (a minus sign where negatives
  // are not allowed, letters, "1e6"...) is shown as typed, flagged, and NEVER committed. On blur the
  // field returns to the value it had when it was focused. Previously the bad character was dropped
  // and the remaining digits were saved ("-100" became +100, "1e6" became 16).
  const [invalidEntry, setInvalidEntry] = useState<boolean>(false);
  const valueAtFocusRef = useRef<number | string | null | undefined>(undefined);

  const isLikelyRateOrCount =
    props.formatAs === undefined &&
    props.currency === undefined &&
    ((rest.max !== undefined && Number(rest.max) <= 100) ||
      (rest.step !== undefined && Number(rest.step) < 1));
  const effectiveFormatAs = isLikelyRateOrCount ? "number" : formatAs;

  const effectiveValue =
    value !== undefined
      ? value
      : (rest.defaultValue as number | string | null | undefined);

  // Local state for the raw input while focused
  const [localValue, setLocalValue] = useState<string>(() =>
    effectiveValue === null || effectiveValue === undefined
      ? ""
      : String(effectiveValue),
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (validationTimerRef.current) clearTimeout(validationTimerRef.current);
    };
  }, []);

  const showValidation = (msgEn: string, msgAr: string) => {
    const isEn = lang === "en";
    setValidationMsg(isEn ? msgEn : msgAr);
    if (validationTimerRef.current) clearTimeout(validationTimerRef.current);
    validationTimerRef.current = setTimeout(() => {
      setValidationMsg(null);
    }, 2000);
  };

  const normalizeDigits = (val: string) => {
    if (!val) return "";
    return val
      .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
      .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
      .replace(/\u066B/g, ".")
      .replace(/\u066C/g, "");
  };

  const parseNumber = (val: string) => {
    // Convert Arabic and typographical minus signs to standard hyphen
    let standardVal = normalizeDigits(val);
    standardVal = standardVal.replace(
      /[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/g,
      "",
    ); // strip invisible bidirectional markers
    standardVal = standardVal.replace(/[\u2010-\u2015\u2212\uFF0D]/g, "-"); // convert all dash-like characters to '-'
    // Strip everything else except digits, dot, and minus
    const cleanStr = standardVal.replace(/[^0-9.-]/g, "");
    return Number(cleanStr);
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(true);
    setInvalidEntry(false);
    valueAtFocusRef.current = effectiveValue;
    setLocalValue(
      effectiveValue === null ||
        effectiveValue === undefined ||
        effectiveValue === ""
        ? userTypedZero
          ? "0"
          : ""
        : String(effectiveValue),
    );
    if (props.onFocus) props.onFocus(e);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const originalRaw = e.target.value;
    let rawVal = normalizeDigits(originalRaw);

    // Normalize Arabic/typographical minus signs early for the raw value as well
    rawVal = rawVal.replace(
      /[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/g,
      "",
    );
    rawVal = rawVal.replace(/[\u2010-\u2015\u2212\uFF0D]/g, "-");

    if (/[^0-9.,\-\s]/.test(rawVal)) {
      setLocalValue(originalRaw);
      setInvalidEntry(true);
      showValidation("Numbers only — not saved", "أرقام فقط — لم يُحفظ");
      return;
    }

    rawVal = rawVal.replace(/\s+/g, "");

    // If non-empty text stripped down to empty (e.g. typing letters over a valid number), preserve previous value
    if (originalRaw.trim() !== "" && rawVal === "") {
      return;
    }

    const minVal =
      rest.min !== undefined ? Number(rest.min) : allowNegative ? -9999999 : 0;
    const maxVal = rest.max !== undefined ? Number(rest.max) : 9999999;

    // A minus sign where negatives are not allowed: keep the text visible, flag it, commit nothing.
    // (Zeroing it out made the next digits produce a positive number: "-100" -> 0 -> 1 -> 10 -> 100.)
    if (minVal >= 0 && rawVal.includes("-")) {
      setLocalValue(originalRaw);
      setInvalidEntry(true);
      showValidation(
        "Negative not allowed — not saved",
        "السالب غير مسموح — لم يُحفظ",
      );
      return;
    }

    setInvalidEntry(false);

    if (rawVal.replace(/[^0-9]/g, "").length > 15) {
      const clampedExtreme = rawVal.startsWith("-") ? minVal : maxVal;
      const extremeStr = String(clampedExtreme);
      setUserTypedZero(clampedExtreme === 0);
      setLocalValue(extremeStr);
      showValidation(
        rawVal.startsWith("-")
          ? `Minimum is ${minVal}`
          : `Maximum is ${maxVal}`,
        rawVal.startsWith("-")
          ? `الحد الأدنى ${minVal}`
          : `الحد الأقصى ${maxVal}`,
      );
      if (onChange) {
        const syntheticEvent = {
          ...e,
          target: {
            ...e.target,
            value: extremeStr,
            valueAsNumber: clampedExtreme,
            name: e.target.name,
          },
        } as React.ChangeEvent<HTMLInputElement>;
        onChange(syntheticEvent);
      }
      return;
    }

    // Check if empty or just typing a minus sign (valid if min < 0)
    if (rawVal === "" || rawVal === "-") {
      setUserTypedZero(false);
      setLocalValue(rawVal);
      if (onChange) {
        const syntheticEvent = {
          ...e,
          target: {
            ...e.target,
            value: rawVal === "-" ? "" : rawVal,
            valueAsNumber: NaN,
            name: e.target.name,
          },
        } as React.ChangeEvent<HTMLInputElement>;
        onChange(syntheticEvent);
      }
      return;
    }

    // Strip leading zeros before non-zero digits (e.g. "05" -> "5") while keeping "0" and "0.5"
    rawVal = rawVal.replace(/^(-?)0+(?=\d)/, "$1");

    const numValue = parseNumber(rawVal);
    let finalStr = rawVal;
    let clampedValue = numValue;

    if (!isNaN(numValue)) {
      if (numValue > maxVal) {
        finalStr = String(maxVal);
        clampedValue = maxVal;
        showValidation(`Maximum is ${maxVal}`, `الحد الأقصى ${maxVal}`);
      } else if (numValue < minVal && rawVal !== "-") {
        // Cap immediately!
        finalStr = String(minVal);
        clampedValue = minVal;
        showValidation(`Minimum is ${minVal}`, `الحد الأدنى ${minVal}`);
      }
    }

    setUserTypedZero(finalStr === "0" || clampedValue === 0);
    setLocalValue(finalStr);

    if (onChange) {
      const syntheticEvent = {
        ...e,
        target: {
          ...e.target,
          value: isNaN(clampedValue) ? "" : String(clampedValue),
          valueAsNumber: clampedValue,
          name: e.target.name,
        },
      } as React.ChangeEvent<HTMLInputElement>;
      onChange(syntheticEvent);
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(false);

    if (invalidEntry) {
      // Revert to the value the field had before this edit and say so; nothing is saved.
      const previous = valueAtFocusRef.current;
      const previousStr =
        previous === null || previous === undefined ? "" : String(previous);
      setInvalidEntry(false);
      setLocalValue(previousStr);
      showValidation(
        "Not saved — previous value kept",
        "لم يُحفظ — بقيت القيمة السابقة",
      );
      const restored = {
        ...e,
        target: {
          ...e.target,
          value: previousStr,
          valueAsNumber: previousStr === "" ? NaN : Number(previousStr),
          name: e.target.name,
        },
      } as React.FocusEvent<HTMLInputElement> &
        React.ChangeEvent<HTMLInputElement>;
      if (onChange)
        onChange(restored as unknown as React.ChangeEvent<HTMLInputElement>);
      if (onBlur) onBlur(restored);
      return;
    }

    setShowSaved(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setShowSaved(false);
    }, 1500);

    const minVal =
      rest.min !== undefined ? Number(rest.min) : allowNegative ? -9999999 : 0;
    const maxVal = rest.max !== undefined ? Number(rest.max) : 9999999;

    const rawSource =
      typeof e?.target?.value === "string" && e.target.value.trim() !== ""
        ? e.target.value
        : localValue;
    let numValue = parseNumber(rawSource);

    if (!isNaN(numValue) && rawSource !== "") {
      if (minVal >= 0 && (numValue < 0 || rawSource.includes("-"))) {
        numValue = 0;
      }
      const clamped = Math.max(minVal, Math.min(maxVal, numValue));
      if (numValue > maxVal) {
        showValidation(`Maximum is ${maxVal}`, `الحد الأقصى ${maxVal}`);
      } else if (numValue < minVal) {
        showValidation(`Minimum is ${minVal}`, `الحد الأدنى ${minVal}`);
      }
      setUserTypedZero(clamped === 0);

      setLocalValue(String(clamped));

      if (onChange) {
        const syntheticEvent = {
          ...e,
          target: {
            ...e.target,
            value: String(clamped),
            valueAsNumber: clamped,
            name: e.target.name,
          },
        } as React.ChangeEvent<HTMLInputElement>;
        onChange(syntheticEvent);
      }
    }

    if (onBlur) onBlur(e);
  };

  const getDisplayValue = () => {
    if (isFocused) {
      return localValue;
    }
    let valToDisplay =
      effectiveValue !== undefined ? effectiveValue : localValue;
    if (
      (valToDisplay === "" ||
        valToDisplay === null ||
        valToDisplay === undefined) &&
      userTypedZero
    ) {
      valToDisplay = "0";
    }
    if (
      valToDisplay === "" ||
      valToDisplay === null ||
      valToDisplay === undefined
    ) {
      return "";
    }

    const rawNum = Number(valToDisplay);
    if (isNaN(rawNum)) return valToDisplay;
    const minVal =
      rest.min !== undefined ? Number(rest.min) : allowNegative ? -9999999 : 0;
    const maxVal = rest.max !== undefined ? Number(rest.max) : 9999999;
    const numValue = rest.readOnly
      ? rawNum
      : Math.max(minVal, Math.min(maxVal, rawNum));

    const locale = lang === "en" ? "en-US" : "ar-KW-u-nu-latn";
    try {
      if (effectiveFormatAs === "number") {
        return new Intl.NumberFormat(locale, {
          style: "decimal",
          minimumFractionDigits: 0,
          maximumFractionDigits: 5,
        }).format(numValue);
      }

      return new Intl.NumberFormat(locale, {
        style: "currency",
        currency: currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 3,
      }).format(numValue);
    } catch {
      try {
        const formatted = new Intl.NumberFormat(locale, {
          style: "decimal",
          minimumFractionDigits: 0,
          maximumFractionDigits: 3,
        }).format(numValue);
        return currency ? `${formatted} ${currency}` : formatted;
      } catch {
        return valToDisplay;
      }
    }
  };

  const mergedStyle = {
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    transition: "all 0.2s var(--ease-standard)",
    ...style,
  };

  return (
    <div
      style={{
        position: "relative",
        display: "flex",
        alignItems: "center",
        width: style?.width || "100%",
        minWidth: 0,
      }}
    >
      <input
        type="text"
        inputMode="decimal"
        min={rest.min !== undefined ? rest.min : "0"}
        max={rest.max !== undefined ? rest.max : "9999999"}
        aria-invalid={Boolean(validationMsg) || invalidEntry}
        style={{ ...mergedStyle, width: "100%" }}
        className={className}
        value={
          getDisplayValue() as string | number | readonly string[] | undefined
        }
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        {...rest}
      />
      {validationMsg && (
        <span
          role="alert"
          aria-live="polite"
          data-testid="financial-input-validation-msg"
          style={{
            position: "absolute",
            bottom: "calc(100% + 4px)",
            right: lang === "en" ? "auto" : "0",
            left: lang === "en" ? "0" : "auto",
            background: "var(--bg-card, #1e293b)",
            color: "var(--danger, #ef4444)",
            border: "1px solid rgba(239, 68, 68, 0.4)",
            borderRadius: "6px",
            padding: "2px 8px",
            fontSize: "0.75rem",
            fontWeight: "600",
            whiteSpace: "nowrap",
            boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
            zIndex: 100,
            display: "flex",
            alignItems: "center",
            gap: "4px",
            animation: "fadeInOut 2s forwards",
            pointerEvents: "none",
          }}
        >
          {validationMsg}
        </span>
      )}
      {!validationMsg && showSaved && (
        <span
          style={{
            position: "absolute",
            bottom: "calc(100% + 4px)",
            right: lang === "en" ? "auto" : "0",
            left: lang === "en" ? "0" : "auto",
            background: "var(--bg-card, #1e293b)",
            color: "var(--primary-a11y, #10b981)",
            border: "1px solid rgba(16, 185, 129, 0.3)",
            borderRadius: "6px",
            padding: "2px 8px",
            fontSize: "0.72rem",
            fontWeight: "600",
            whiteSpace: "nowrap",
            boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
            zIndex: 100,
            display: "flex",
            alignItems: "center",
            gap: "4px",
            animation: "fadeInOut 1.5s forwards",
            pointerEvents: "none",
          }}
        >
          {lang === "en" ? "Saved" : "تم الحفظ"}{" "}
          <Check size={12} strokeWidth={3} />
        </span>
      )}
      <style>{`
        @keyframes fadeInOut {
          0% { opacity: 0; transform: translateY(2px); }
          15% { opacity: 1; transform: translateY(0); }
          85% { opacity: 1; transform: translateY(0); }
          100% { opacity: 0; transform: translateY(-2px); }
        }
      `}</style>
    </div>
  );
}
