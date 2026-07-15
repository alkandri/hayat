import { useFormContext, Controller } from 'react-hook-form';
import { useState } from 'react';
import { HelpCircle } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { SliderWithTooltip } from './SliderWithTooltip';

export const SystemTab = ({ isEn, onClearData, onClearSession, onLoadDemo }) => {
  const { register, watch, setValue, control } = useFormContext();
  const { theme, setSpecificTheme } = useTheme();
  const [showApiHelp, setShowApiHelp] = useState(false);
  
  const enablePushNotifications = watch('enablePushNotifications');
  const sidebarPinned = watch('sidebarPinned');

  return (
    <div className="animate-fade-in-up">
      <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
         <h4 style={{ color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
           <span>{isEn ? 'AI Smart Copilot' : 'إعدادات المرشد الذكي'}</span>
           <button 
             type="button"
             onClick={() => setShowApiHelp(!showApiHelp)} 
             style={{ background: 'transparent', border: 'none', color: 'var(--accent-blue)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.85rem', textTransform: 'none', fontWeight: 'bold' }}
           >
             <HelpCircle size={16} /> {isEn ? 'How to setup?' : 'كيف أحصل عليه؟'}
           </button>
         </h4>

         {showApiHelp && (
           <div className="animate-fade-in-up" style={{ marginBottom: '1.5rem', padding: '1rem', background: 'var(--bg-input)', borderRadius: '12px', border: '1px solid var(--border)' }}>
             <h5 style={{ color: 'var(--accent-blue)', marginBottom: '0.5rem', fontSize: '0.95rem' }}>
               {isEn ? 'Get your Free API Key (Groq or Gemini):' : 'كيف تحصل على مفتاح API مجاني؟'}
             </h5>
             <ol style={{ paddingInlineStart: '1.5rem', margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
               <li>{isEn ? 'For Groq (Fastest): Go to ' : 'للحصول على مفتاح Groq (الأسرع والأفضل حالياً): اذهب إلى '} <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer" style={{color: 'var(--accent-blue)'}}>console.groq.com/keys</a></li>
               <li>{isEn ? 'Sign in and click "Create API Key".' : 'سجل دخولك واضغط على "Create API Key".'}</li>
               <li>{isEn ? 'Copy the generated key (starts with gsk_).' : 'انسخ المفتاح الذي يظهر لك (يبدأ بـ gsk_).'}</li>
               <li>{isEn ? 'Paste it here and click "Save".' : 'ألصقه في الحقل أدناه واضغط على زر "حفظ".'}</li>
             </ol>
             <p style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
               * {isEn ? 'You can also use OpenRouter keys (sk-or-...) or standard Gemini keys (AIza...).' : 'يمكنك أيضاً استخدام مفاتيح OpenRouter أو مفاتيح Gemini العادية إذا توفرت لديك.'}
             </p>
           </div>
         )}
         <div style={{ marginBottom: '1rem' }}>
           <label className="form-label">{isEn ? 'AI API Key (Groq, OpenRouter, Gemini)' : 'مفتاح الذكاء الاصطناعي (Groq أو Gemini)'}</label>
           <div style={{ display: 'flex', gap: '0.5rem' }}>
             <input 
               className="input-field" 
               type="password" 
               placeholder="gsk_... or AIzaSy..." 
               {...register('aiApiKey')}
               style={{ letterSpacing: '0.1em', flex: 1 }}
             />
             <button 
               type="button"
               className="btn-secondary" 
               onClick={() => setShowApiHelp(!showApiHelp)} 
               style={{ padding: '0 1rem', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
               title={isEn ? 'How to setup?' : 'كيف أحصل عليه؟'}
             >
               <HelpCircle size={16} /> {isEn ? 'Tutorial' : 'شرح'}
             </button>
           </div>
           <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
             {isEn 
               ? 'Enter your own Google Gemini API key to enable the smart assistant. It is saved locally on your device.' 
               : 'أدخل مفتاح Google Gemini الخاص بك لتفعيل المرشد الذكي. يتم حفظه محلياً في جهازك فقط.'}
             <br />
             <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent-make)', textDecoration: 'none', fontWeight: 'bold' }}>
               {isEn ? 'Get your free API key here' : 'احصل على مفتاح مجاني من هنا'}
             </a>
           </p>
         </div>
      </div>

      <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
         <h4 style={{ color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
           {isEn ? 'Display Preferences' : 'تفضيلات العرض'}
         </h4>
         
         <div style={{ marginTop: '1.5rem', marginBottom: '1.5rem' }}>
           <label className="form-label">{isEn ? 'Application Theme' : 'مظهر التطبيق'}</label>
           <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem', marginTop: '0.5rem' }}>
             {[
               { id: 'dark', labelEn: 'Dark', labelAr: 'داكن' },
               { id: 'light', labelEn: 'Light', labelAr: 'فاتح' },
               { id: 'executive', labelEn: 'Executive', labelAr: 'متميز (برو)' }
             ].map(t => (
               <button
                 type="button"
                 key={t.id}
                 onClick={() => setSpecificTheme(t.id)}
                 style={{
                   padding: '0.5rem', borderRadius: '8px', 
                   border: theme === t.id ? '1px solid var(--accent-gold)' : '1px solid var(--border)',
                   background: theme === t.id ? 'rgba(212, 175, 55, 0.1)' : 'var(--bg-input)', 
                   color: 'var(--text-primary)',
                   cursor: 'pointer', fontSize: '0.85rem'
                 }}
                 className="hover-effect"
               >
                 {isEn ? t.labelEn : t.labelAr}
               </button>
             ))}
           </div>
         </div>

         <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
           <span style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>{isEn ? 'Pin Sidebar by Default' : 'تثبيت القائمة الجانبية افتراضياً'}</span>
           <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
             <div tabIndex={0} role="button"
               onClick={() => setValue('sidebarPinned', !sidebarPinned, { shouldDirty: true })}
               style={{
                 width: '42px', height: '24px', borderRadius: '12px', position: 'relative', cursor: 'pointer',
                 background: sidebarPinned ? 'var(--accent-save)' : 'var(--border)',
                 transition: 'background 0.3s ease',
                 boxShadow: sidebarPinned ? '0 0 8px rgba(62,207,142,0.4)' : 'none'
               }}
             >
               <div style={{
                 position: 'absolute', top: '3px',
                 left: sidebarPinned ? '21px' : '3px',
                 width: '18px', height: '18px', borderRadius: '50%',
                 background: '#fff',
                 transition: 'left 0.3s ease',
                 boxShadow: '0 1px 4px rgba(0,0,0,0.3)'
               }} />
             </div>
           </label>
         </div>

         <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
           <span style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>{isEn ? 'Show Quick Actions' : 'إظهار أزرار الإجراءات السريعة'}</span>
           <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
             <div tabIndex={0} role="button"
               onClick={() => setValue('showQuickActions', !watch('showQuickActions'), { shouldDirty: true })}
               style={{
                 width: '42px', height: '24px', borderRadius: '12px', position: 'relative', cursor: 'pointer',
                 background: watch('showQuickActions') ? 'var(--accent-save)' : 'var(--border)',
                 transition: 'background 0.3s ease',
                 boxShadow: watch('showQuickActions') ? '0 0 8px rgba(62,207,142,0.4)' : 'none'
               }}
             >
               <div style={{
                 position: 'absolute', top: '3px',
                 left: watch('showQuickActions') ? '21px' : '3px',
                 width: '18px', height: '18px', borderRadius: '50%',
                 background: '#fff',
                 transition: 'left 0.3s ease',
                 boxShadow: '0 1px 4px rgba(0,0,0,0.3)'
               }} />
             </div>
           </label>
         </div>

         <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem', background: 'var(--bg-input)', borderRadius: '12px', border: '1px solid var(--border)', marginBottom: '1.5rem' }}>
           <div>
             <div style={{ fontSize: '0.95rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>{isEn ? 'Push Notifications' : 'إشعارات المتصفح'}</div>
             <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{isEn ? 'Receive price alerts when not active' : 'تلقي تنبيهات الأسعار حتى عند إغلاق التطبيق'}</div>
           </div>
           <label style={{ position: 'relative', display: 'inline-block', width: '50px', height: '28px' }}>
             <input 
               type="checkbox" 
               checked={enablePushNotifications !== false} 
               onChange={e => {
                 setValue('enablePushNotifications', e.target.checked, { shouldDirty: true });
                 if (e.target.checked && 'Notification' in window) {
                   Notification.requestPermission();
                 }
               }} 
               style={{ opacity: 0, width: 0, height: 0 }} 
             />
             <span style={{
               position: 'absolute', cursor: 'pointer', top: 0, left: 0, right: 0, bottom: 0,
               backgroundColor: enablePushNotifications !== false ? 'var(--accent-make)' : 'var(--text-muted)',
               transition: '.4s', borderRadius: '34px'
             }}>
               <span style={{
                 position: 'absolute', content: '""', height: '20px', width: '20px', left: enablePushNotifications !== false ? (isEn ? '26px' : '4px') : (isEn ? '4px' : '26px'), bottom: '4px',
                 backgroundColor: 'white', transition: '.4s', borderRadius: '50%'
               }}></span>
             </span>
           </label>
         </div>

         <div style={{ marginTop: '1.5rem' }}>
            <label style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
              <span>{isEn ? 'Screen Lock Timeout (Minutes)' : 'مدة قفل الشاشة (بالدقائق)'}</span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{isEn ? '1 - 15' : '1 - 15'}</span>
            </label>
            <Controller
              name="lockTimeout"
              control={control}
              render={({ field }) => (
                <SliderWithTooltip min={1} max={15} value={field.value} onChange={field.onChange} color="var(--accent-protect)" isEn={isEn} />
              )}
            />
         </div>
      </div>

      <div className="glass-panel" style={{ padding: '1.5rem' }}>
         <h4 style={{ color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
           {isEn ? 'Data Management' : 'إدارة البيانات'}
         </h4>
         <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
            {isEn ? 'Quickly initialize template numbers or wipe all your account data.' : 'تعبئة سريعة لأرقام تجريبية أو مسح جميع بيانات الحساب.'}
         </p>
         <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <button 
              type="button"
              className="btn-secondary" 
              onClick={onClearData} 
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '0.6rem', background: 'rgba(244,63,94,0.1)', color: 'var(--danger)', border: '1px solid rgba(244,63,94,0.3)', borderRadius: '12px', cursor: 'pointer', fontWeight: 'bold' }}
            >
              {isEn ? 'Clear All Data' : 'مسح كافة البيانات'}
            </button>
            <button 
              type="button"
              className="btn-secondary" 
              onClick={onClearSession} 
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '0.6rem', background: 'transparent', color: 'var(--text-secondary)', border: '1px dashed var(--border)', borderRadius: '12px', cursor: 'pointer', fontWeight: 'bold' }}
            >
              {isEn ? 'Clear Session Data' : 'مسح بيانات الجلسة الحالية'}
            </button>
            <button 
              type="button"
              className="btn-secondary" 
              onClick={onLoadDemo} 
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '0.6rem', background: 'rgba(16,185,129,0.1)', color: 'var(--accent-save)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: '12px', cursor: 'pointer', fontWeight: 'bold' }}
            >
              {isEn ? 'Load Demo Template' : 'تحميل النموذج التجريبي'}
            </button>
         </div>
      </div>
    </div>
  );
};
