import { useState, useMemo } from 'react';
import { suggestKuwaitiStocks, resolveKuwaitiQuery } from '../config/kuwaitTickers';

export function MarketSearch({ onSelect }: { onSelect: (symbol: string) => void }) {
  const [q, setQ] = useState('');
  const kwSuggestions = useMemo(() => suggestKuwaitiStocks(q), [q]);

  const submit = () => {
    const symbol = resolveKuwaitiQuery(q) ?? q.trim().toUpperCase();
    if (symbol) { onSelect(symbol); setQ(''); }
  };

  return (
    <div className="relative" dir="rtl">
      <input value={q} onChange={e => setQ(e.target.value)}
        onKeyDown={e => e.key === 'Enter' && submit()}
        placeholder="ابحث بالرمز أو الاسم… (بيتك، NBK، زين)" className="input-field w-full" />
      {kwSuggestions.length > 0 && (
        <ul className="absolute z-10 w-full bg-background border rounded-xl mt-1 shadow-lg">
          {kwSuggestions.map(s => (
            <li key={s.symbol}>
              <button className="w-full text-right px-3 py-2 hover:bg-muted"
                onClick={() => { onSelect(s.symbol); setQ(''); }}>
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
