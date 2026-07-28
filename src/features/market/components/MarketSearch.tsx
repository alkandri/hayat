import React, { useState, useMemo, useDeferredValue } from 'react';
import { suggestKuwaitiStocks, resolveKuwaitiQuery } from '@/config/kuwaitTickers';

interface MarketSearchProps {
  onSelect?: (symbol: string) => void;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
  className?: string;
  style?: React.CSSProperties;
  placeholder?: string;
}

export function MarketSearch({ 
  onSelect, 
  value, 
  onChange, 
  onBlur,
  className = "input-field w-full",
  style,
  placeholder = "ابحث بالرمز أو الاسم… (بيتك، NBK، زين)"
}: MarketSearchProps) {
  const [internalQ, setInternalQ] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const q = value !== undefined ? value : internalQ;
  const deferredQ = useDeferredValue(q);
  
  const kwSuggestions = useMemo(() => suggestKuwaitiStocks(deferredQ), [deferredQ]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (onChange) onChange(e);
    else setInternalQ(e.target.value);
  };

  const handleSelect = (symbol: string) => {
    if (onSelect) onSelect(symbol);
    if (onChange) {
      // Mock event for controlled inputs
      onChange({ target: { value: symbol } } as React.ChangeEvent<HTMLInputElement>);
    } else {
      setInternalQ('');
    }
  };

  const submit = () => {
    const symbol = resolveKuwaitiQuery(q) ?? q.trim().toUpperCase();
    if (symbol) {
      handleSelect(symbol);
    }
  };

  return (
    <div className="relative" dir="rtl" style={{ width: style?.width || '100%', flex: style?.flex }}>
      <input 
        value={q} 
        onChange={handleChange}
        onKeyDown={e => e.key === 'Enter' && submit()}
        onFocus={() => setIsFocused(true)}
        onBlur={(e) => {
          // Delay hiding suggestions to allow click
          setTimeout(() => setIsFocused(false), 200);
          if (onBlur) onBlur(e);
        }}
        placeholder={placeholder} 
        className={className}
        style={style}
      />
      {isFocused && kwSuggestions.length > 0 && (
        <ul className="absolute z-10 w-full bg-background border rounded-xl mt-1 shadow-lg" style={{ maxHeight: '200px', overflowY: 'auto' }}>
          {kwSuggestions.map((s: any) => (
            <li key={s.symbol}>
              <button 
                type="button"
                className="w-full text-right px-3 py-2 hover:bg-muted"
                onMouseDown={(e) => {
                  e.preventDefault(); // prevent blur
                  handleSelect(s.symbol);
                }}>
                <span className="font-semibold">{s.nameAr}</span>
                <span className="text-xs text-muted-foreground mr-2">{s.symbol}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
