import { useFormContext, Controller } from 'react-hook-form';
import { useState } from 'react';
import { HelpCircle, Check } from 'lucide-react';
import { useTheme } from '@/shared/lib/context/ThemeContext';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { SliderWithTooltip } from './SliderWithTooltip';
import { getNavItems } from '@/shared/lib/utils/navigationConfig';

export const SystemTab = ({ isEn, onClearData, onClearSession, onLoadDemo }) => {
  const { register, watch, setValue, control } = useFormContext();
  const { theme, setSpecificTheme } = useTheme();
  const { t } = useLanguage();
  const [apiHelpProvider, setApiHelpProvider] = useState('groq');
  
  const enablePushNotifications = watch('enablePushNotifications');
  const sidebarPinned = watch('sidebarPinned');
  const navStyle = watch('navStyle') || 'sidebar';
  const floatingDockItems = watch('floatingDockItems') || [];
  
  const allNavItems = getNavItems(t, isEn);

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

         <div style={{ marginBottom: '1.5rem' }}>
           <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
             <label className="form-label" style={{ margin: 0 }}>
               {isEn ? 'AI Smart Assistant Provider' : 'مزود خدمة المرشد الذكي'}
             </label>
           </div>

           {/* Provider Selection */}
           <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
             <button
               type="button"
               onClick={() => setApiHelpProvider('groq')}
               style={{
                 flex: 1, padding: '0.75rem', borderRadius: '8px',
                 border: apiHelpProvider === 'groq' ? '2px solid var(--accent-blue)' : '1px solid var(--border)',
                 background: apiHelpProvider === 'groq' ? 'rgba(59, 130, 246, 0.1)' : 'transparent',
                 color: apiHelpProvider === 'groq' ? 'var(--accent-blue)' : 'var(--text-secondary)',
                 fontWeight: apiHelpProvider === 'groq' ? 'bold' : 'normal', cursor: 'pointer',
                 transition: 'all 0.2s ease'
               }}
             >
               Groq {isEn ? '(Recommended)' : '(موصى به)'}
             </button>
             <button
               type="button"
               onClick={() => setApiHelpProvider('gemini')}
               style={{
                 flex: 1, padding: '0.75rem', borderRadius: '8px',
                 border: apiHelpProvider === 'gemini' ? '2px solid var(--accent-blue)' : '1px solid var(--border)',
                 background: apiHelpProvider === 'gemini' ? 'rgba(59, 130, 246, 0.1)' : 'transparent',
                 color: apiHelpProvider === 'gemini' ? 'var(--accent-blue)' : 'var(--text-secondary)',
                 fontWeight: apiHelpProvider === 'gemini' ? 'bold' : 'normal', cursor: 'pointer',
                 transition: 'all 0.2s ease'
               }}
             >
               Google Gemini
             </button>
           </div>

           {/* Guide Content */}
           <div className="animate-fade-in-up" style={{ 
              marginBottom: '1.5rem', padding: '1.5rem', background: 'var(--surface-light)', 
              borderRadius: '16px', border: '1px solid var(--border)',
              boxShadow: '0 4px 20px rgba(0,0,0,0.05)'
            }}>
              {apiHelpProvider === 'gemini' ? (
                <div className="animate-fade-in-up" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                    <div style={{ background: 'var(--accent-blue)', color: '#fff', width: '28px', height: '28px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', flexShrink: 0, boxShadow: '0 2px 8px rgba(59, 130, 246, 0.3)' }}>1</div>
                    <div style={{ flex: 1 }}>
                      <strong style={{ display: 'block', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                        {isEn ? 'Visit Google AI Studio' : 'الدخول إلى منصة Google AI'}
                      </strong>
                      <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="btn btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                        {isEn ? 'Open Google AI Studio' : 'افتح موقع Google AI Studio'} ↗
                      </a>
                      <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                        {isEn ? '(Sign in with your normal Google/Gmail account if asked)' : '(سجل الدخول بحسابك العادي في جوجل / Gmail إذا طلب منك)'}
                      </p>
                    </div>
                  </div>
                  
                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                    <div style={{ background: 'var(--accent-blue)', color: '#fff', width: '28px', height: '28px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', flexShrink: 0, boxShadow: '0 2px 8px rgba(59, 130, 246, 0.3)' }}>2</div>
                    <div style={{ flex: 1 }}>
                      <strong style={{ display: 'block', color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
                        {isEn ? 'Generate the Key' : 'إنشاء ونسخ المفتاح'}
                      </strong>
                      <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: '1.5' }}>
                        {isEn ? (
                          <>Click on the blue button <b>&quot;Create API key&quot;</b>, then select <b>&quot;Create API key in new project&quot;</b>. Wait a few seconds, then copy the generated key.</>
                        ) : (
                          <>اضغط على الزر الأزرق <b>&quot;Create API key&quot;</b> (إنشاء مفتاح)، ثم اختر <b>&quot;Create API key in new project&quot;</b>. انتظر ثوانٍ، ثم قم بنسخ المفتاح الذي سيظهر لك.</>
                        )}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                    <div style={{ background: 'var(--accent-blue)', color: '#fff', width: '28px', height: '28px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', flexShrink: 0, boxShadow: '0 2px 8px rgba(59, 130, 246, 0.3)' }}>3</div>
                    <div style={{ flex: 1 }}>
                      <strong style={{ display: 'block', color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
                        {isEn ? 'Activate your Copilot' : 'تفعيل المساعد الذكي'}
                      </strong>
                      <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                        {isEn ? 'Paste the copied key (starts with AIza...) in the field below:' : 'ألصق المفتاح المنسوخ (الذي يبدأ بـ AIza...) في الحقل المخصص بالأسفل:'}
                      </div>
                      <input 
                        className="input-field" 
                        type="password" 
                        placeholder="AIza..." 
                        {...register('aiApiKey')}
                        style={{ letterSpacing: '0.1em', width: '100%' }}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="animate-fade-in-up" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                    <div style={{ background: 'var(--accent-blue)', color: '#fff', width: '28px', height: '28px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', flexShrink: 0, boxShadow: '0 2px 8px rgba(59, 130, 246, 0.3)' }}>1</div>
                    <div style={{ flex: 1 }}>
                      <strong style={{ display: 'block', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                        {isEn ? 'Visit GroqCloud' : 'الدخول إلى منصة GroqCloud'}
                      </strong>
                      <a href="https://console.groq.com/keys" target="_blank" rel="noopener noreferrer" className="btn btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                        {isEn ? 'Open Groq API Console' : 'افتح موقع Groq API'} ↗
                      </a>
                      <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                        {isEn ? '(Sign in with your Google or GitHub account)' : '(سجل الدخول بحسابك في جوجل أو جيت هاب)'}
                      </p>
                    </div>
                  </div>
                  
                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                    <div style={{ background: 'var(--accent-blue)', color: '#fff', width: '28px', height: '28px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', flexShrink: 0, boxShadow: '0 2px 8px rgba(59, 130, 246, 0.3)' }}>2</div>
                    <div style={{ flex: 1 }}>
                      <strong style={{ display: 'block', color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
                        {isEn ? 'Generate the Key' : 'إنشاء ونسخ المفتاح'}
                      </strong>
                      <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: '1.5' }}>
                        {isEn ? (
                          <>Click on the <b>&quot;Create API Key&quot;</b> button. Copy the generated key immediately and keep it safe.</>
                        ) : (
                          <>اضغط على الزر <b>&quot;Create API Key&quot;</b> (إنشاء مفتاح). قم بنسخ المفتاح الذي سيظهر لك فوراً واحتفظ به.</>
                        )}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                    <div style={{ background: 'var(--accent-blue)', color: '#fff', width: '28px', height: '28px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', flexShrink: 0, boxShadow: '0 2px 8px rgba(59, 130, 246, 0.3)' }}>3</div>
                    <div style={{ flex: 1 }}>
                      <strong style={{ display: 'block', color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
                        {isEn ? 'Activate your Copilot' : 'تفعيل المساعد الذكي'}
                      </strong>
                      <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                        {isEn ? 'Paste the copied key (starts with gsk_...) in the field below:' : 'ألصق المفتاح المنسوخ (الذي يبدأ بـ gsk_...) في الحقل المخصص بالأسفل:'}
                      </div>
                      <input 
                        className="input-field" 
                        type="password" 
                        placeholder="gsk_..." 
                        {...register('aiApiKey')}
                        style={{ letterSpacing: '0.1em', width: '100%' }}
                      />
                    </div>
                  </div>
                </div>
              )}
           </div>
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

         {/* Navigation Preference Section */}
         <div style={{ marginTop: '1.5rem', marginBottom: '1.5rem' }}>
           <label className="form-label">{isEn ? 'Navigation Layout' : 'شكل قائمة التصفح'}</label>
           <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.5rem', marginTop: '0.5rem' }}>
             {[
               { id: 'sidebar', labelEn: 'Classic Sidebar', labelAr: 'القائمة الجانبية (كلاسيك)' },
               { id: 'floating', labelEn: 'Floating Pill (Modern)', labelAr: 'القائمة العائمة (حديث)' }
             ].map(n => (
               <button
                 type="button"
                 key={n.id}
                 onClick={() => setValue('navStyle', n.id, { shouldDirty: true })}
                 style={{
                   padding: '0.5rem', borderRadius: '8px', 
                   border: navStyle === n.id ? '1px solid var(--accent-gold)' : '1px solid var(--border)',
                   background: navStyle === n.id ? 'rgba(212, 175, 55, 0.1)' : 'var(--bg-input)', 
                   color: 'var(--text-primary)',
                   cursor: 'pointer', fontSize: '0.85rem'
                 }}
                 className="hover-effect"
               >
                 {isEn ? n.labelEn : n.labelAr}
               </button>
             ))}
           </div>
         </div>

         {/* Multi-Select for Floating Dock (Only visible if floating is selected) */}
         {navStyle === 'floating' && (
           <div className="animate-fade-in-up" style={{ marginTop: '1.5rem', marginBottom: '1.5rem', padding: '1rem', background: 'var(--bg-input)', borderRadius: '12px', border: '1px solid var(--border)' }}>
             <label className="form-label">
               {isEn ? 'Select Top 5 Favorite Pages' : 'اختر أهم 5 صفحات مفضلة'}
               <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginTop: '0.25rem', fontWeight: 'normal' }}>
                 {isEn ? `You have selected ${floatingDockItems.length} out of 5.` : `قمت باختيار ${floatingDockItems.length} من أصل 5.`}
               </span>
             </label>
             <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '1rem' }}>
               {allNavItems.map(item => {
                 const Icon = item.icon;
                 const isSelected = floatingDockItems.includes(item.path);
                 return (
                   <button
                     type="button"
                     key={item.path}
                     onClick={() => {
                       let newItems = [...floatingDockItems];
                       if (isSelected) {
                         newItems = newItems.filter(p => p !== item.path);
                       } else {
                         if (newItems.length < 5) {
                           newItems.push(item.path);
                         }
                       }
                       setValue('floatingDockItems', newItems, { shouldDirty: true });
                     }}
                     style={{
                       display: 'flex', alignItems: 'center', gap: '0.5rem',
                       padding: '0.5rem 0.75rem', borderRadius: '20px',
                       border: isSelected ? '1px solid var(--accent-gold)' : '1px solid var(--border)',
                       background: isSelected ? 'var(--accent-gold)' : 'transparent',
                       color: isSelected ? '#fff' : 'var(--text-secondary)',
                       cursor: (isSelected || floatingDockItems.length < 5) ? 'pointer' : 'not-allowed',
                       fontSize: '0.8rem', transition: 'all 0.2s',
                       opacity: (!isSelected && floatingDockItems.length >= 5) ? 0.5 : 1
                     }}
                   >
                     <Icon size={14} />
                     {item.title}
                     {isSelected && <Check size={14} />}
                   </button>
                 );
               })}
             </div>
           </div>
         )}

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
