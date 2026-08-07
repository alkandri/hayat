import React, { useState, useEffect } from "react";

interface FinancialNumberInputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "onChange" | "value"
> {
  value: number | string;
  onChange: (e: any) => void;
  min?: number;
  max?: number;
  allowNegative?: boolean;
}

export default function FinancialNumberInput({
  value,
  onChange,
  min = 0,
  max = 9999999999,
  allowNegative = false,
  onBlur,
  ...props
}: FinancialNumberInputProps) {
  const [internalValue, setInternalValue] = useState<string>(
    value?.toString() || "",
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setInternalValue(value?.toString() || "");
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Prevent typing 'e', 'E', '+' and conditionally '-'
    if (e.key === "e" || e.key === "E" || e.key === "+") {
      e.preventDefault();
    }
    if (e.key === "-" && !allowNegative) {
      e.preventDefault();
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    // Allow empty string or valid numbers (including partial decimals like '123.')
    if (val === "" || /^-?\d*\.?\d*$/.test(val)) {
      setInternalValue(val);
      onChange(e);
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    let finalVal = internalValue;
    if (
      internalValue === "" ||
      internalValue === "-" ||
      internalValue === "."
    ) {
      finalVal = min.toString();
    } else {
      let num = Number(internalValue);
      if (isNaN(num)) {
        finalVal = min.toString();
      } else {
        if (num < min) num = min;
        if (num > max) num = max;
        finalVal = num.toString();
      }
    }

    setInternalValue(finalVal);

    // Create a synthetic-like event to pass the clamped value back to the parent
    const syntheticEvent = {
      ...e,
      target: {
        ...e.target,
        value: finalVal,
        name: e.target?.name,
        id: e.target?.id,
      },
    };
    onChange(syntheticEvent as React.ChangeEvent<HTMLInputElement>);

    if (onBlur) {
      onBlur(e);
    }
  };

  return (
    <input
      type="text"
      inputMode="decimal"
      value={internalValue}
      onKeyDown={handleKeyDown}
      onChange={handleChange}
      onBlur={handleBlur}
      {...props}
    />
  );
}
