import FinancialNumberInput from '@/shared/ui/FinancialNumberInput';
import { useState, useEffect } from 'react';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { useToast } from '@/shared/lib/context/ToastContext';
import { Folder, Settings, Package, CheckCircle2, X, Upload, Paperclip } from 'lucide-react';
export default function DocOrganizer() {
  const { financialData, updateExerciseData } = useFinanceData();
  const { lang } = useLanguage();
  const { addToast } = useToast();
  const isEn = lang === 'en';
  
  const currentYear = new Date().getFullYear();

  const initialData = {
    yearsLog: financialData?.docOrganizer?.yearsLog || {},
    yearsList: financialData?.docOrganizer?.yearsList || [currentYear],
    categories: financialData?.docOrganizer?.categories || [
      { id: 'receipts', label: isEn ? 'Receipts & Invoices' : 'أرشفة الفواتير المهمة' },
      { id: 'statements', label: isEn ? 'Bank Statements' : 'كشوفات الراتب والبنك' },
      { id: 'taxes', label: isEn ? 'Taxes & Zakat' : 'الإقرارات الضريبية والزكاة' }
    ]
  };

  const [state, setState] = useState(initialData);
  const [newYear, setNewYear] = useState('');
  const [newCategory, setNewCategory] = useState('');

  useEffect(() => {
    updateExerciseData('docOrganizer', state);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const handleTaskToggle = (year, catId, newStatus) => {
    setState(prev => {
      const yearData = prev.yearsLog[year] || {};
      return {
        ...prev,
        yearsLog: {
          ...prev.yearsLog,
          [year]: {
             ...yearData,
             [catId]: newStatus
          }
        }
      }
    });
  };

  const handleFileUpload = (year, catId, e) => {
    const file = e.target.files[0];
    if (file) {
      setState(prev => {
        const yearData = prev.yearsLog[year] || {};
        return {
          ...prev,
          yearsLog: {
            ...prev.yearsLog,
            [year]: {
               ...yearData,
               [catId]: 'archived',
               [`${catId}_file`]: file.name
            }
          }
        }
      });
      // Reset input value to allow uploading the same file again
      addToast(isEn ? `File "${file.name}" archived!` : `تمت أرشفة الملف "${file.name}" بنجاح!`, 'success');
      e.target.value = '';
    }
  };

  const calculateProgress = (yearData) => {
    if (!yearData) return 0;
    const items = state.categories.map(c => c.id);
    if (items.length === 0) return 100;
    let completed = 0;
    items.forEach(i => {
       if(yearData[i] === 'archived') completed++;
    });
    return (completed / items.length) * 100;
  };

  const handleAddYear = () => {
    const y = parseInt(String(newYear).trim(), 10);
    if (isNaN(y) || y < 1900 || y > 2100) {
      addToast(isEn ? 'Please enter a valid year (e.g. 2025)' : 'يرجى إدخال سنة صحيحة (مثال: 2025)', 'error');
      return;
    }
    if (state.yearsList.includes(y)) {
      addToast(isEn ? 'This year is already in the list' : 'هذه السنة مضافة مسبقاً', 'info');
      return;
    }
    setState(prev => ({ ...prev, yearsList: [...prev.yearsList, y].sort((a,b)=>b-a) }));
    setNewYear('');
  };

  const handleAddCategory = () => {
    const catAdded = newCategory.trim();
    if (!catAdded) {
      addToast(isEn ? 'Please enter a category name first' : 'يرجى إدخال اسم الفئة أولاً', 'error');
      return;
    }
    const id = `cat_${Date.now()}`;
    setState(prev => ({ 
      ...prev, 
      categories: [...prev.categories, { id, label: catAdded }] 
    }));
    setNewCategory('');
  };

  const handleRemoveCategory = (id) => {
    setState(prev => ({
      ...prev,
      categories: prev.categories.filter(c => c.id !== id)
    }));
  };

  const handleRemoveYear = (y) => {
    setState(prev => ({
      ...prev,
      yearsList: prev.yearsList.filter(year => year !== y)
    }));
  };

  return (
    <div className="center-content">
      <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '900px', textAlign: isEn ? 'left' : 'right' }}>
        
        <header style={{ marginBottom: '3rem', textAlign: 'center' }}>
          <h2 style={{ fontSize: '2.5rem', color: 'var(--accent-blue)' }}>
            <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem' }}><Folder size={36} /> {isEn ? 'Document & Tax Organizer' : 'خزانة المستندات المالية'}</span>
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem', maxWidth: '700px', margin: '1rem auto' }}>
            {isEn ? 'Track and close your financial books annually. Archive your receipts, bank statements, and tax returns into customized categories.' : 'نظام تتبع وإغلاق الدفاتر السنوية. يجب عليك أرشفة فواتيرك، كشوفاتك البنكية، وإقراراتك الضريبية/الزكوية لكل عام بشكل منظم لحماية مركزك المالي.'}
          </p>
        </header>

        <div style={{ display: 'grid', gridTemplateColumns: isEn ? '1fr minmax(280px, 1fr) minmax(280px, 1fr)' : 'minmax(250px, 1fr) 2fr', gap: '2rem' }}>
          
          {/* RESOURCES PANEL */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', gridColumn: isEn ? '1 / 2' : '1 / 2' }}>
            
            <div style={{ background: 'var(--bg-secondary)', padding: '2rem', borderRadius: '16px', border: '1px solid var(--glass-border)' }}>
              <h3 style={{ color: 'var(--text-primary)', marginBottom: '1rem', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Settings size={20} /> {isEn ? 'System Configuration' : 'إعدادات الخزانة'}
              </h3>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{isEn ? 'Add Tracking Year' : 'إضافة سنة التتبع'}</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <FinancialNumberInput aria-label={isEn ? 'Add Tracking Year' : 'إضافة سنة التتبع'} formatAs="number" max={2100} className="input-field" placeholder={isEn ? "e.g. 2025" : "مثال: 2025"} value={newYear} onChange={e => setNewYear(e.target.value)} style={{ padding: '0.5rem' }} />
                  <button aria-label={isEn ? 'Add tracking year' : 'إضافة سنة التتبع'} onClick={handleAddYear} className="btn-secondary" style={{ padding: '0.5rem 1rem' }}>+</button>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{isEn ? 'Add Custom Category' : 'اضافة فئة مستندات جديدة'}</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input aria-label={isEn ? 'Add Custom Category' : 'اضافة فئة مستندات جديدة'} type="text" className="input-field" placeholder={isEn ? "e.g. Lease Contracts" : "عقود إيجار..."} value={newCategory} onChange={e => setNewCategory(e.target.value)} style={{ padding: '0.5rem' }} />
                  <button aria-label={isEn ? 'Add custom category' : 'إضافة فئة مستندات'} onClick={handleAddCategory} className="btn-secondary" style={{ padding: '0.5rem 1rem' }}>+</button>
                </div>
              </div>

            </div>

            <div style={{ background: 'var(--bg-secondary)', padding: '2rem', borderRadius: '16px', border: '1px solid var(--glass-border)' }}>
               <h3 style={{ color: 'var(--text-primary)', marginBottom: '1rem', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                 <Package size={20} /> {isEn ? 'Archiving Tip' : 'نصيحة للملفات'}
               </h3>
               <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                  {isEn ? 'It is recommended to buy an Accordion File Organizer. Allocate a section for each category to facilitate review with your financial advisor or accountant at year-end.' : 'يُنصح بشراء حقيبة تنظيم مستندات (Accordion File Organizer). خصص قسماً لكل فئة (استثمار، راتب وفواتير) لتسهيل مراجعتها مع المحاسب في نهاية العام.'}
               </p>
            </div>

          </div>

          {/* YEARS TRACKER ACCORDION / LIST */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', gridColumn: isEn ? '2 / 4' : '2 / 3' }}>
             {state.yearsList.length === 0 && (
                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                  {isEn ? 'No years added yet. Add a year from the configuration panel.' : 'لم يتم إضافة أي سنوات. قم بإضافة سنة للبدء.'}
                </div>
             )}
             
             {state.yearsList.map(year => {
               const yearData = state.yearsLog[year];
               const progress = calculateProgress(yearData);
               const isComplete = progress === 100 && state.categories.length > 0;

               return (
                 <div key={year} className="animate-fade-in-up" style={{ 
                   background: isComplete ? 'rgba(16, 185, 129, 0.05)' : 'var(--bg-secondary)', 
                   borderRadius: '12px', 
                   border: `1px solid ${isComplete ? 'var(--accent-green)' : 'var(--glass-border)'}`,
                   overflow: 'hidden',
                   transition: 'all 0.3s ease',
                   position: 'relative'
                 }}>
                   
                   <button aria-label={isEn ? `Remove year ${year}` : `حذف سنة ${year}`} onClick={() => handleRemoveYear(year)} style={{ position: 'absolute', top: '15px', right: isEn ? '15px' : 'auto', left: isEn ? 'auto' : '15px', color: 'var(--danger)', background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '1.2rem' }}>×</button>

                   <div style={{ padding: '1rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: isComplete ? 'none' : '1px solid rgba(255,255,255,0.05)' }}>
                     <h3 style={{ margin: 0, fontSize: '1.5rem', color: isComplete ? 'var(--accent-green)' : 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                       {year} {isComplete && <CheckCircle2 size={24} />}
                     </h3>
                     <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginRight: isEn ? '2rem' : 0, marginLeft: isEn ? 0 : '2rem' }}>
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{progress.toFixed(0)}% {isEn ? 'Done' : 'إنجاز'}</span>
                        <div style={{ 
                          width: '100px', 
                          height: '14px', 
                          background: 'rgba(0, 0, 0, 0.25)', 
                          borderRadius: '20px', 
                          overflow: 'hidden',
                          border: '1px solid rgba(255, 255, 255, 0.05)'
                        }}>
                          <div style={{ 
                            width: `${progress}%`, 
                            height: '100%', 
                            background: isComplete ? 'linear-gradient(90deg, var(--accent-green), #059669)' : 'linear-gradient(90deg, var(--accent-blue), #2563eb)', 
                            transition: 'width 0.5s ease',
                            borderRadius: '20px'
                          }}></div>
                        </div>
                     </div>
                   </div>

                   <div style={{ padding: '1rem 1.5rem', display: 'flex', flexWrap: 'wrap', gap: '1.5rem' }}>
                      {state.categories.length === 0 && (
                        <div style={{ width: '100%', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                          {isEn ? 'No categories found.' : 'لا توجد فئات حالياً.'}
                        </div>
                      )}
                      {state.categories.map(cat => (
                        <div key={cat.id} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', background: 'var(--bg-input)', padding: '0.75rem 1rem', borderRadius: '8px', flex: '1 1 300px' }}>
                           <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                             <button aria-label={isEn ? "Delete Category" : "حذف المجلد"} onClick={(e) => { e.preventDefault(); handleRemoveCategory(cat.id); }} style={{ color: 'var(--text-muted)', background: 'transparent', border: 'none', cursor: 'pointer', outline: 'none' }} title={isEn ? "Delete Category" : "حذف المجلد"}><X size={16} /></button>
                             <span style={{ fontSize: '0.9rem', color: yearData?.[cat.id] === 'archived' ? 'var(--accent-green)' : 'var(--text-primary)', flex: 1, fontWeight: 'bold' }}>{cat.label}</span>
                             
                             <select 
                               aria-label={`${cat.label} (${year})`}
                               value={yearData?.[cat.id] || 'missing'} 
                               onChange={(e) => handleTaskToggle(year, cat.id, e.target.value)}
                               style={{ 
                                 fontSize: '0.8rem', padding: '4px 8px', borderRadius: '8px', border: 'none',
                                 background: yearData?.[cat.id] === 'archived' ? 'rgba(16,185,129,0.2)' : yearData?.[cat.id] === 'pending' ? 'rgba(246,173,85,0.2)' : 'rgba(255,255,255,0.05)',
                                 color: yearData?.[cat.id] === 'archived' ? 'var(--accent-green)' : yearData?.[cat.id] === 'pending' ? 'var(--accent-make)' : 'var(--text-secondary)'
                               }}
                             >
                               <option value="missing" style={{color: 'black'}}>{isEn ? 'Missing' : 'لم يتم الرفع'}</option>
                               <option value="pending" style={{color: 'black'}}>{isEn ? 'Processing' : 'في الانتظار'}</option>
                               <option value="archived" style={{color: 'black'}}>{isEn ? 'Archived' : 'مؤرشف ومغلق'}</option>
                             </select>
                           </div>

                           <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginLeft: isEn ? '1.5rem' : 0, marginRight: isEn ? 0 : '1.5rem', marginTop: '0.25rem' }}>
                             <label className="btn-secondary" style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '4px 12px', borderRadius: '8px', fontSize: '0.8rem' }}>
                               <Upload size={16} /> {isEn ? 'Upload File' : 'رفع ملف'}
                               <input aria-label={`${isEn ? 'Upload File' : 'رفع ملف'} ${cat.label} (${year})`} type="file" style={{ display: 'none' }} onChange={(e) => handleFileUpload(year, cat.id, e)} />
                             </label>
                             {yearData?.[`${cat.id}_file`] && (
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '200px' }}>
                                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Paperclip size={12} /> {yearData[`${cat.id}_file`]}</span>
                                </div>
                             )}
                           </div>
                        </div>
                      ))}
                   </div>
                 </div>
               );
             })}
          </div>

        </div>

      </div>
    </div>
  );
}
