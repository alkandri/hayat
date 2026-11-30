import { useFormContext } from 'react-hook-form';
import FinancialNumberInput from '@/shared/ui/FinancialNumberInput';

export const TaxesTab = ({ isEn, onAutoSave }) => {
  const { register, watch, setValue } = useFormContext();
  const hasTaxes = watch('hasTaxes');

  return (
    <div className="animate-fade-in-up">
      <div className="glass-panel" style={{ padding: '1.5rem', transition: 'all 0.3s', marginBottom: '1.5rem' }}>
         <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
           <h4 style={{ color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0 }}>
             {isEn ? 'Tax Settings (%)' : 'الضرائب (%)'}
           </h4>
           <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', gap: '0.6rem' }}>
             <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? 'Enable' : 'تفعيل'}</span>
             <div tabIndex={0} role="switch" aria-checked={Boolean(hasTaxes)} aria-label={isEn ? 'Enable Taxes' : 'تفعيل الضرائب'} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setValue('hasTaxes', !hasTaxes, { shouldDirty: true }); if(onAutoSave) onAutoSave(); } }}
               onClick={() => { setValue('hasTaxes', !hasTaxes, { shouldDirty: true }); if(onAutoSave) onAutoSave(); }}
               style={{
                 width: '42px', height: '24px', borderRadius: '12px', position: 'relative', cursor: 'pointer',
                 background: hasTaxes ? 'var(--accent-save)' : 'var(--border)',
                 transition: 'background 0.3s ease',
                 boxShadow: hasTaxes ? '0 0 8px rgba(62,207,142,0.4)' : 'none'
               }}
             >
               <div style={{
                 position: 'absolute', top: '3px',
                 left: hasTaxes ? '21px' : '3px',
                 width: '18px', height: '18px', borderRadius: '50%',
                 background: '#fff',
                 transition: 'left 0.3s ease',
                 boxShadow: '0 1px 4px rgba(0,0,0,0.3)'
               }} />
             </div>
           </label>
         </div>
         
         {hasTaxes ? (
           <>
             <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%' }}>
                  <label className="form-label">{isEn ? 'Federal Tax' : 'ضريبة اتحادية'}</label>
                  <FinancialNumberInput min={0} max={100} className="input-field" name="fedTax" step="0.5" formatAs="number" value={watch('fedTax')} onChange={(e) => setValue('fedTax', e.target.value === '' ? 0 : Math.min(100, Math.max(0, Number(e.target.value) || 0)), { shouldDirty: true, shouldTouch: true, shouldValidate: true })} style={{ marginTop: 'auto' }} onBlur={() => onAutoSave && onAutoSave()} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%' }}>
                  <label className="form-label">{isEn ? 'Social Security' : 'التأمينات الاجتماعية'}</label>
                  <FinancialNumberInput min={0} max={100} className="input-field" name="ssTax" step="0.5" formatAs="number" value={watch('ssTax')} onChange={(e) => setValue('ssTax', e.target.value === '' ? 0 : Math.min(100, Math.max(0, Number(e.target.value) || 0)), { shouldDirty: true, shouldTouch: true, shouldValidate: true })} style={{ marginTop: 'auto' }} onBlur={() => onAutoSave && onAutoSave()} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%' }}>
                  <label className="form-label">{isEn ? 'State Tax' : 'ضريبة محلية'}</label>
                  <FinancialNumberInput min={0} max={100} className="input-field" name="stateTax" step="0.5" formatAs="number" value={watch('stateTax')} onChange={(e) => setValue('stateTax', e.target.value === '' ? 0 : Math.min(100, Math.max(0, Number(e.target.value) || 0)), { shouldDirty: true, shouldTouch: true, shouldValidate: true })} style={{ marginTop: 'auto' }} onBlur={() => onAutoSave && onAutoSave()} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%' }}>
                  <label className="form-label">{isEn ? 'Other Tax' : 'ضرائب أخرى'}</label>
                  <FinancialNumberInput min={0} max={100} className="input-field" name="otherTax" step="0.5" formatAs="number" value={watch('otherTax')} onChange={(e) => setValue('otherTax', e.target.value === '' ? 0 : Math.min(100, Math.max(0, Number(e.target.value) || 0)), { shouldDirty: true, shouldTouch: true, shouldValidate: true })} style={{ marginTop: 'auto' }} onBlur={() => onAutoSave && onAutoSave()} />
                </div>
             </div>
             <div>
                <label className="form-label">{isEn ? 'Tax Deadline' : 'موعد تقديم الإقرار الضريبي'}</label>
                <input className="input-field" type="text" placeholder={isEn ? "December 31" : "31 ديسمبر"} {...register('taxDeadline')} onBlur={() => onAutoSave && onAutoSave()} />
             </div>
           </>
         ) : (
           <div style={{ textAlign: 'center', padding: '1rem', color: 'var(--text-muted)', fontSize: '0.9rem', fontStyle: 'italic' }}>
             {isEn ? 'Taxes are disabled for your profile.' : 'حساب الضرائب غير مفعل لملفك.'}
           </div>
         )}
      </div>
      
      <div className="glass-panel" style={{ padding: '1.5rem' }}>
         <h4 style={{ color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
           {isEn ? 'Education & Goals' : 'الأهداف والتعليم'}
         </h4>
         <div style={{ marginBottom: '1rem' }}>
           <label className="form-label">{isEn ? 'Education program' : 'برنامج توفير تعليم الأبناء'}</label>
           <input className="input-field" type="text" placeholder={isEn ? "MetLife" : "برنامج تعليم المستقبل"} {...register('eduProgram')} onBlur={() => onAutoSave && onAutoSave()} />
         </div>
         <div style={{ marginBottom: '1rem' }}>
           <label className="form-label">{isEn ? 'Primary Goal' : 'الهدف المالي الرئيسي'}</label>
           <select className="input-field" {...register('primaryGoal')} onBlur={() => onAutoSave && onAutoSave()}>
             <option value="retirement">{isEn ? 'Retirement Freedom' : 'الاستقلال والتقاعد'}</option>
             <option value="home">{isEn ? 'Buy a Home' : 'شراء منزل'}</option>
             <option value="education">{isEn ? 'Children Education' : 'تعليم الأبناء'}</option>
           </select>
         </div>
         <div>
           <label className="form-label">{isEn ? 'Dependents' : 'المعالين (للإنفاق)'}</label>
           <FinancialNumberInput min={0} max={50} className="input-field" name="dependents" step="1" formatAs="number" value={watch('dependents')} onChange={(e) => setValue('dependents', e.target.value === '' ? 0 : Math.min(50, Math.max(0, Math.round(Number(e.target.value) || 0))), { shouldDirty: true, shouldTouch: true, shouldValidate: true })} onBlur={() => onAutoSave && onAutoSave()} />
         </div>
      </div>
    </div>
  );
};
