import { useFormContext, Controller } from 'react-hook-form';
import { SliderWithTooltip } from './SliderWithTooltip';
import FinancialNumberInput from '@/shared/ui/FinancialNumberInput';

export const FinancialTab = ({ isEn, onAutoSave }) => {
  const { control, watch, setValue } = useFormContext();
  const risk = watch('risk');

  return (
    <div className="animate-fade-in-up">
      <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
         <h4 style={{ color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
           {isEn ? 'Age & Retirement' : 'العمر والتقاعد'}
         </h4>
         <div style={{ marginBottom: '1.5rem' }}>
           <label style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
             <span>{isEn ? 'Current age' : 'العمر الحالي'}</span>
             <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{isEn ? `18–80` : `18–80`}</span>
           </label>
           <Controller
             name="age"
             control={control}
             render={({ field }) => (
               <SliderWithTooltip min={18} max={80} value={field.value} onChange={field.onChange} onAfterChange={() => onAutoSave && onAutoSave()} isEn={isEn} />
             )}
           />
         </div>
         <div style={{ marginBottom: '1.5rem' }}>
           <label style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
             <span>{isEn ? 'Target retirement age' : 'سن التقاعد المستهدف'}</span>
             <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{isEn ? `40–90` : `40–90`}</span>
           </label>
           <Controller
             name="retirementAge"
             control={control}
             render={({ field }) => (
               <SliderWithTooltip min={40} max={90} value={field.value} onChange={field.onChange} onAfterChange={() => onAutoSave && onAutoSave()} color="var(--accent-save)" isEn={isEn} />
             )}
           />
         </div>
         <div>
           <label className="form-label">{isEn ? 'Expected investment return (%)' : 'عائد الاستثمار السنوي المتوقع (%)'}</label>
           <FinancialNumberInput className="input-field" name="investReturn" step="0.1" max={30} formatAs="number" value={watch('investReturn')} onChange={(e) => setValue('investReturn', e.target.value === '' ? 0 : Number(e.target.value), { shouldDirty: true, shouldTouch: true, shouldValidate: true })} onBlur={() => onAutoSave && onAutoSave()} />
           <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>
             {isEn ? 'Historical avg S&P 500 ≈ 9.5%' : 'المتوسط التاريخي لـ S&P 500 هو 9.5%'}
           </div>
         </div>
      </div>

      <div className="glass-panel" style={{ padding: '1.5rem' }}>
         <h4 style={{ color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
           {isEn ? 'Risk Profile & FI Base' : 'مستوى المخاطرة'}
         </h4>
         <div style={{ marginBottom: '1.5rem' }}>
           <label className="form-label">{isEn ? 'Risk Tolerance' : 'ما مدى تقبلك للمخاطر؟'}</label>
           <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.5rem', flexDirection: isEn ? 'row' : 'row-reverse' }}>
             {['conservative', 'moderate', 'aggressive'].map(r => {
               const lbl = isEn ? r.charAt(0).toUpperCase() + r.slice(1) : (r === 'conservative' ? 'محافظ' : r === 'moderate' ? 'متوازن' : 'عالي المخاطر');
               return (
               <button 
                 key={r}
                 type="button"
                 onClick={() => { setValue('risk', r, { shouldDirty: true }); if (onAutoSave) onAutoSave(); }}
                 style={{ 
                   padding: '0.4rem 1rem', borderRadius: '20px', fontSize: '0.8rem', cursor: 'pointer',
                   border: `1px solid ${risk === r ? `var(--accent-${r === 'conservative' ? 'protect' : r === 'moderate' ? 'save' : 'make'})` : 'var(--border)'}`,
                   background: risk === r ? `rgba(${r === 'conservative' ? '99,179,237' : r === 'moderate' ? '62,207,142' : '246,173,85'}, 0.15)` : 'transparent',
                   color: risk === r ? `var(--accent-${r === 'conservative' ? 'protect' : r === 'moderate' ? 'save' : 'make'})` : 'var(--text-secondary)'
                 }}
               >
                 {lbl}
               </button>
             )})}
           </div>
         </div>
         <div style={{ marginBottom: '1rem' }}>
           <label className="form-label">{isEn ? 'Estimated monthly expenses (for FI)' : 'الإنفاق الشهري المقدر (لحساب الاستقلال)'}</label>
           <FinancialNumberInput className="input-field" name="monthlyExpenses" step="50" placeholder="1500" currency={watch('currencySymbol') || 'KWD'} value={watch('monthlyExpenses')} onChange={(e) => setValue('monthlyExpenses', e.target.value === '' ? 0 : Number(e.target.value), { shouldDirty: true, shouldTouch: true, shouldValidate: true })} onBlur={() => onAutoSave && onAutoSave()} />
           <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>
             {isEn ? 'Updates from Income Statement later' : 'سيتم المزامنة مع قائمة الدخل لاحقًا'}
           </div>
         </div>
         <div>
           <label className="form-label">{isEn ? 'Life insurance payout' : 'مبلغ تأمين الحياة (إن وجد)'}</label>
           <FinancialNumberInput className="input-field" name="lifeInsurance" step="1000" placeholder="50000" currency={watch('currencySymbol') || 'KWD'} value={watch('lifeInsurance')} onChange={(e) => setValue('lifeInsurance', e.target.value === '' ? 0 : Number(e.target.value), { shouldDirty: true, shouldTouch: true, shouldValidate: true })} onBlur={() => onAutoSave && onAutoSave()} />
         </div>
      </div>
    </div>
  );
};
