import { useId, useState } from "react";

interface CurrencyInputProps {
  name: string;
  value: number | "";
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  placeholder?: string;
  className?: string;
  style?: React.CSSProperties;
  dir?: "ltr" | "rtl" | "auto";
  step?: number | string;
}

const DEFAULT_MIN = 0; // financial line items in this app are never legitimately negative
const DEFAULT_MAX = 9_999_999; // KWD: matches app-wide upper ceiling, blocks fat-finger overflow

export function CurrencyInput({
  name,
  value,
  onChange,
  min = DEFAULT_MIN,
  max = DEFAULT_MAX,
  placeholder = "0",
  className = "",
  style,
  dir,
  step,
}: CurrencyInputProps) {
  const id = useId();
  const [error, setError] = useState<string | null>(null);

  function handleChange(raw: string) {
    if (raw === "") {
      setError(null);
      onChange("" as any);
      return;
    }
    const next = Number(raw);
    if (Number.isNaN(next)) return;

    if (next < min) {
      setError(`لا يمكن إدخال رقم أقل من ${min.toLocaleString()}`);
      onChange(min);
      return;
    }
    if (next > max) {
      setError(`الحد الأقصى المسموح هو ${max.toLocaleString()} د.ك`);
      onChange(max);
      return;
    }

    setError(null);
    onChange(next);
  }

  function handleBlur() {
    if (value === "") return;
    const num = Number(value);
    if (Number.isNaN(num)) return;

    if (num < min) {
      setError(`لا يمكن إدخال رقم أقل من ${min.toLocaleString()}`);
      onChange(min);
    } else if (num > max) {
      setError(`الحد الأقصى المسموح هو ${max.toLocaleString()} د.ك`);
      onChange(max);
    } else {
      setError(null);
    }
  }

  return (
    <div
      className="min-w-0"
      style={{ display: "flex", flexDirection: "column", flex: 1, ...style }}
    >
      <input
        id={id}
        name={name}
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step={step}
        dir={dir}
        value={value}
        placeholder={placeholder}
        onChange={(e) => handleChange(e.target.value)}
        onBlur={handleBlur}
        aria-invalid={!!error}
        className={`w-full min-w-0 truncate rounded-lg border px-3 py-2 ${error ? "border-rose-400 outline-rose-400" : "border-slate-300"} ${className}`}
      />
      {error && (
        <p
          className="mt-1 text-xs text-rose-600"
          style={{ margin: 0, marginTop: "4px" }}
        >
          {error}
        </p>
      )}
    </div>
  );
}
