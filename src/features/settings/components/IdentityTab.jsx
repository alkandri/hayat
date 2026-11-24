import { useFormContext } from 'react-hook-form';
import { useEffect, useState, useRef } from 'react';
import FinancialNumberInput from '@/shared/ui/FinancialNumberInput';

const COUNTRIES_CURRENCIES = [
  { country_en: 'Kuwait', country_ar: 'الكويت', currency: 'dinars', sym: 'KWD', defaultFxRate: 0.307 },
  { country_en: 'Saudi Arabia', country_ar: 'السعودية', currency: 'riyals', sym: 'SAR', defaultFxRate: 3.75 },
  { country_en: 'UAE', country_ar: 'الإمارات', currency: 'dirhams', sym: 'AED', defaultFxRate: 3.6725 },
  { country_en: 'USA', country_ar: 'أمريكا', currency: 'dollars', sym: 'USD', defaultFxRate: 1 },
  { country_en: 'UK', country_ar: 'بريطانيا', currency: 'pounds', sym: 'GBP', defaultFxRate: 0.79 },
  { country_en: 'Europe', country_ar: 'أوروبا', currency: 'euros', sym: 'EUR', defaultFxRate: 0.92 },
  { country_en: 'Egypt', country_ar: 'مصر', currency: 'pounds', sym: 'EGP', defaultFxRate: 48.5 },
  { country_en: 'Qatar', country_ar: 'قطر', currency: 'riyals', sym: 'QAR', defaultFxRate: 3.64 },
  { country_en: 'Bahrain', country_ar: 'البحرين', currency: 'dinars', sym: 'BHD', defaultFxRate: 0.376 },
  { country_en: 'Oman', country_ar: 'عمان', currency: 'riyals', sym: 'OMR', defaultFxRate: 0.385 }
];

export const IdentityTab = ({ isEn, onAutoSave }) => {
  const { watch, setValue } = useFormContext();
  const [isFxLoading, setIsFxLoading] = useState(false);
  const currencySymbol = watch('currencySymbol');
  const country = watch('country');
  const userChangedCurrencyRef = useRef(false);

  // Handle FX fetching only when user explicitly changes currency symbol (never mark form dirty on initial load — CP21 Q8)
  useEffect(() => {
    let cancelled = false;
    const isUserEdit = userChangedCurrencyRef.current;
    userChangedCurrencyRef.current = false;
    if (!isUserEdit && Number(watch('fxRate')) > 0) return;

    const fetchFx = async () => {
      if (!currencySymbol) return;
      if (currencySymbol === 'USD') {
        const currentFx = watch('fxRate');
        if (currentFx !== 1) {
          setValue('fxRate', 1, { shouldDirty: isUserEdit });
        }
        return;
      }
      setIsFxLoading(true);
      try {
        let rateVsUsd = null;
        try {
          const res = await fetch(`https://economia.awesomeapi.com.br/json/last/USD-${currencySymbol}`);
          const data = await res.json();
          const pairKey = `USD${currencySymbol}`;
          if (data && data[pairKey] && data[pairKey].bid) {
            rateVsUsd = Number(data[pairKey].bid);
          }
        } catch {
          console.warn("Primary FX API failed, trying fallback...");
        }

        if (!rateVsUsd) {
          const res = await fetch(`https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json`);
          const data = await res.json();
          const symLower = currencySymbol.toLowerCase();
          if (data && data.usd && data.usd[symLower]) {
            rateVsUsd = Number(data.usd[symLower]);
          }
        }

        if (!cancelled && rateVsUsd) {
          const calculatedRate = Number(rateVsUsd.toFixed(5));
          if (watch('fxRate') !== calculatedRate) {
            setValue('fxRate', calculatedRate, { shouldDirty: isUserEdit });
          }
        }
      } catch (err) {
        console.error("FX fetch failed", err);
      } finally {
        if (!cancelled) setIsFxLoading(false);
      }
    };
    fetchFx();
    return () => {
      cancelled = true;
    };
  }, [currencySymbol, setValue, watch]);

  const handleCountryChange = (e) => {
    const selectedCtry = e.target.value;
    const matched = COUNTRIES_CURRENCIES.find(c => c.country_en === selectedCtry || c.country_ar === selectedCtry);
    if (matched && matched.sym !== currencySymbol) {
      const proceed = window.confirm(
         isEn 
         ? "Changing your currency WILL automatically convert your previously saved financial numbers across the dashboard using the latest exchange rates. Proceed?" 
         : "تغيير العملة سيقوم بتحويل أرقامك المالية السابقة في البرنامج تلقائياً بناءً على أحدث أسعار الصرف. هل أنت متأكد من المتابعة؟"
      );
      if (!proceed) return;
      userChangedCurrencyRef.current = true;
      setValue('country', selectedCtry, { shouldDirty: true });
      setValue('currencySymbol', matched.sym, { shouldDirty: true });
      setValue('currency', matched.currency, { shouldDirty: true });
      if (matched.defaultFxRate) {
        setValue('fxRate', matched.defaultFxRate, { shouldDirty: true });
      }
    } else {
      setValue('country', selectedCtry, { shouldDirty: true });
    }
  };

  return (
    <div className="animate-fade-in-up">
      <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
         <h4 style={{ color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
           {isEn ? 'Identity & Preferences' : 'الهوية والتفضيلات'}
         </h4>
          {/* Display Name Fields */}
          <div style={{ marginBottom: '1.25rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label htmlFor="settings-first-name" className="form-label">{isEn ? 'First Name' : 'الاسم الأول'}</label>
              <input 
                id="settings-first-name"
                name="firstName"
                className="input-field" 
                type="text" 
                value={watch('firstName') ?? ''}
                onChange={e => setValue('firstName', e.target.value, { shouldDirty: true, shouldTouch: true, shouldValidate: true })}
                placeholder={isEn ? "e.g. Ahmed" : "مثال: أحمد"} 
              />
            </div>
            <div>
              <label htmlFor="settings-last-name" className="form-label">{isEn ? 'Last Name' : 'الاسم الأخير'}</label>
              <input 
                id="settings-last-name"
                name="lastName"
                className="input-field" 
                type="text" 
                value={watch('lastName') ?? ''}
                onChange={e => setValue('lastName', e.target.value, { shouldDirty: true, shouldTouch: true, shouldValidate: true })}
                placeholder={isEn ? "e.g. Ali" : "مثال: علي"} 
              />
            </div>
          </div>
         <div style={{ marginBottom: '1.5rem' }}>
           <label className="form-label">{isEn ? 'Favorite charity' : 'الجمعية الخيرية المفضلة'}</label>
           <input 
             className="input-field" 
             type="text" 
             name="charity"
             placeholder={isEn ? "e.g. Direct-aid" : "مثال : العون المباشر"} 
             value={watch('charity') ?? ''}
             onChange={e => setValue('charity', e.target.value.replace(/[^a-zA-Z0-9\u0600-\u06FF\s.,&-]/g, ''), { shouldDirty: true, shouldTouch: true, shouldValidate: true })}
             onBlur={() => onAutoSave && onAutoSave()}
           />
         </div>
      </div>

      <div className="glass-panel" style={{ padding: '1.5rem' }}>
         <h4 style={{ color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
           {isEn ? 'Location & Currency' : 'الموقع والعملة'}
         </h4>
         <div style={{ marginBottom: '1rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
           <div>
              <label className="form-label">{isEn ? 'Country' : 'البلد'}</label>
              <select className="input-field" value={country || 'Kuwait'} onChange={handleCountryChange}>
                {COUNTRIES_CURRENCIES.map(c => (
                  <option key={c.country_en} value={c.country_en}>{isEn ? c.country_en : c.country_ar}</option>
                ))}
              </select>
           </div>
           <div>
              <label className="form-label">{isEn ? 'Currency' : 'العملة'}</label>
              <input className="input-field" type="text" name="currencySymbol" value={watch('currencySymbol') ?? ''} onChange={(e) => { userChangedCurrencyRef.current = true; setValue('currencySymbol', e.target.value.toUpperCase(), { shouldDirty: true, shouldTouch: true, shouldValidate: true }); }} />
           </div>
         </div>
         <div>
           <label className="form-label">{isEn ? 'FX rate (1 Local = X USD)' : 'سعر الصرف (قيمة عملتك مقابل الدولار)'}</label>
           <div style={{ position: 'relative' }}>
             <FinancialNumberInput className="input-field" name="fxRate" step="0.00001" min={0} max={1000} formatAs="number" value={watch('fxRate')} onChange={(e) => setValue('fxRate', e.target.value === '' ? 0 : Number(e.target.value), { shouldDirty: true, shouldTouch: true, shouldValidate: true })} />
             {isFxLoading && <span style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)' }}>⏳</span>}
           </div>
         </div>
      </div>
    </div>
  );
};
