import { useState, useEffect } from 'react';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { CheckCircle2, CircleDot, Trophy, TrendingUp } from 'lucide-react';

const CHECKLIST_ITEMS = [
  {
    id: 'q1',
    ar: 'الاقتطاع التلقائي: هل تستقطع جزءاً من راتبك أوتوماتيكياً (أو يدوياً) للاستثمار المستمر؟',
    en: 'Auto-Invest: Do you automatically (or consistently) set aside part of your paycheck for investing?',
  },
  {
    id: 'q2',
    ar: 'التنويع: هل تشعر بالراحة والأمان تجاه درجة التنويع الحالية في محفظتك بناءً على الرادار السابق؟',
    en: 'Diversification: Are you comfortable with the current asset diversification across your portfolio?',
  },
  {
    id: 'q3',
    ar: 'صناديق التعليم: (إن أمكن) هل تستفيد من الحسابات المعفاة من الضرائب والرسوم للادخار لتعليم الأبناء؟',
    en: 'Education Accounts: Where applicable, do you leverage fee- or tax-advantaged accounts for education goals?',
  },
  {
    id: 'q4',
    ar: 'الرسوم الإدارية: هل أنت راضٍ عن الرسوم التي تدفعها للصناديق؟ (هل تستثمر بـ ETFs بدلاً من صناديق مشتركة مكلفة؟)',
    en: 'Management Fees: Are your fund expense ratios low (e.g., broad ETFs instead of high-fee mutual funds)?',
  },
  {
    id: 'q5',
    ar: 'صناديق المؤشرات: هل قمت بالبحث عن أرخص وأفضل الصناديق المتداولة (ETFs) مثل Vanguard وغيرها؟',
    en: 'Index ETFs: Have you researched low-cost broad index ETFs (such as Vanguard or iShares)?',
  },
  {
    id: 'q6',
    ar: 'الفائدة والقروض: هل تفهم كيف تسحب القروض ثروتك؟ وهل حاولت إعادة جدولة قرضك (إذا انخفضت الفائدة)؟',
    en: 'Interest & Loans: Do you understand how high-interest debt erodes wealth and review refinancing options?',
  },
  {
    id: 'q7',
    ar: 'الضرائب والفترة الزمنية: هل تستثمر وتصمد لمدة تزيد عن عام على الأقل لتجنب ضرائب وتقلبات المدى القصير؟',
    en: 'Time Horizon: Do you hold investments for longer than one year to avoid short-term churn and taxes?',
  },
  {
    id: 'q8',
    ar: 'تجنب التداول بالهامش (Margin): هل ابتعدت تماماً عن أخذ قروض (Margin) لشراء الأسهم والسندات؟',
    en: 'Avoid Margin Debt: Have you stayed completely clear of margin borrowing to buy stocks or bonds?',
  },
  {
    id: 'q9',
    ar: 'البحث المستمر: هل تقوم بأبحاثك الخاصة وتراجع تقارير الأرباح (Annual Reports) قبل أن تضع أموالك؟',
    en: 'Independent Research: Do you review financial fundamentals and annual reports before investing capital?',
  },
  {
    id: 'q10',
    ar: 'مدخرات التقاعد: هل تستفيد بالكامل من خطط الادخار التقاعدي (وخاصةً لو كان مدعوماً من جهة عملك)؟',
    en: 'Retirement Plans: Do you maximize available retirement savings plans and any employer match?',
  },
];

export default function MakeChecklist({ userName }) {
  const { financialData, updateExerciseData } = useFinanceData();
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  const initialItems = financialData?.makeChecklist?.items || {
    q1: { s: 'na', c: '' },
    q2: { s: 'na', c: '' },
    q3: { s: 'na', c: '' },
    q4: { s: 'na', c: '' },
    q5: { s: 'na', c: '' },
    q6: { s: 'na', c: '' },
    q7: { s: 'na', c: '' },
    q8: { s: 'na', c: '' },
    q9: { s: 'na', c: '' },
    q10: { s: 'na', c: '' },
  };

  const [items, setItems] = useState(initialItems);

  useEffect(() => {
    updateExerciseData('makeChecklist', { items });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  const handleStatusChange = (id, status) => {
    setItems((prev) => ({ ...prev, [id]: { ...prev[id], s: status } }));
  };

  const handleCommentChange = (id, value) => {
    setItems((prev) => ({ ...prev, [id]: { ...prev[id], c: value } }));
  };

  const isCompleted = Object.values(items).every((item) => item.s !== 'na');

  return (
    <div className="center-content" style={{ paddingBottom: '4rem' }}>
      <div
        className="animate-fade-in-up"
        style={{ width: '100%', maxWidth: '1000px', textAlign: isEn ? 'left' : 'right' }}
      >
        <header style={{ marginBottom: '3rem', textAlign: 'center' }}>
          <div
            style={{
              display: 'inline-block',
              background: 'var(--accent-gold)',
              color: 'var(--bg-primary)',
              padding: '0.3rem 1rem',
              borderRadius: '20px',
              fontWeight: 'bold',
              fontSize: '0.8rem',
              marginBottom: '1rem',
              letterSpacing: '1px',
            }}
          >
            {isEn ? 'END OF PART 3 · WEALTH BUILDING' : 'نهاية الجزء الثالث من الدورة'}
          </div>
          <h2
            style={{
              fontSize: '2.5rem',
              color: 'var(--text-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '1rem',
            }}
          >
            <CheckCircle2 size={36} />{' '}
            {isEn ? 'Wealth-Building Strategy Checklist' : 'مراجعة استراتيجية "صناعة الثروة"'}
          </h2>
          <p
            style={{
              color: 'var(--text-secondary)',
              marginTop: '0.5rem',
              fontSize: '1.1rem',
              maxWidth: '800px',
              margin: 'auto',
            }}
          >
            {isEn
              ? 'Review your investing habits, risk management, asset selection, and fee discipline before advancing.'
              : 'وصلنا لنهاية فصل (تنمية الأموال). هذه هي الفرصة الأخيرة لمراجعة ضميرك المالي والاطمئنان أنك أتقنت إدارة المخاطر واختيار الأصول والهروب من الرسوم!'}
          </p>
        </header>

        <div className="glass-panel" style={{ padding: '2rem' }}>
          <h3
            style={{
              color: 'var(--accent-primary)',
              marginBottom: '2rem',
              borderBottom: '1px solid var(--glass-border)',
              paddingBottom: '1rem',
            }}
          >
            {isEn
              ? 'Review Questions (Assess & Build Your Action Plan)'
              : 'أسئلة المراجعة (اقرأ وأجب وابنِ خطتك)'}
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            {CHECKLIST_ITEMS.map((item, idx) => (
              <div
                key={item.id}
                style={{
                  background: 'var(--bg-secondary)',
                  padding: '1.5rem',
                  borderRadius: '12px',
                  borderInlineStart: '4px solid var(--accent-blue)',
                }}
              >
                <div
                  style={{
                    fontSize: '1.1rem',
                    color: 'var(--text-primary)',
                    marginBottom: '1.5rem',
                    fontWeight: 'bold',
                  }}
                >
                  {idx + 1}. {isEn ? item.en : item.ar}
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '2rem',
                    alignItems: 'flex-start',
                  }}
                >
                  {/* Toggles */}
                  <div
                    role="group"
                    aria-label={isEn ? `Question ${idx + 1} status` : `حالة السؤال ${idx + 1}`}
                    style={{
                      display: 'flex',
                      gap: '0.5rem',
                      background: 'var(--bg-primary)',
                      borderRadius: '30px',
                      padding: '0.4rem',
                      flexShrink: 0,
                    }}
                  >
                    <button
                      type="button"
                      aria-pressed={items[item.id].s === 'yes'}
                      aria-label={isEn ? `Yes — Question ${idx + 1}` : `نعم — السؤال ${idx + 1}`}
                      onClick={() => handleStatusChange(item.id, 'yes')}
                      style={{
                        padding: '0.5rem 1rem',
                        borderRadius: '20px',
                        border: 'none',
                        cursor: 'pointer',
                        fontWeight: 'bold',
                        transition: 'all 0.2s',
                        background:
                          items[item.id].s === 'yes' ? 'var(--accent-green)' : 'transparent',
                        color: items[item.id].s === 'yes' ? '#fff' : 'var(--text-secondary)',
                      }}
                    >
                      <span
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.5rem',
                        }}
                      >
                        {isEn ? 'Yes' : 'نعم'} <CircleDot size={16} />
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={items[item.id].s === 'no'}
                      aria-label={isEn ? `No — Question ${idx + 1}` : `لا — السؤال ${idx + 1}`}
                      onClick={() => handleStatusChange(item.id, 'no')}
                      style={{
                        padding: '0.5rem 1rem',
                        borderRadius: '20px',
                        border: 'none',
                        cursor: 'pointer',
                        fontWeight: 'bold',
                        transition: 'all 0.2s',
                        background:
                          items[item.id].s === 'no' ? 'var(--accent-red)' : 'transparent',
                        color: items[item.id].s === 'no' ? '#fff' : 'var(--text-secondary)',
                      }}
                    >
                      <span
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.5rem',
                        }}
                      >
                        {isEn ? 'No' : 'لا'} <CircleDot size={16} />
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={items[item.id].s === 'na'}
                      aria-label={
                        isEn ? `Not applicable — Question ${idx + 1}` : `غير مطبق — السؤال ${idx + 1}`
                      }
                      onClick={() => handleStatusChange(item.id, 'na')}
                      style={{
                        padding: '0.5rem 1rem',
                        borderRadius: '20px',
                        border: 'none',
                        cursor: 'pointer',
                        fontWeight: 'bold',
                        transition: 'all 0.2s',
                        background:
                          items[item.id].s === 'na' ? 'var(--glass-border)' : 'transparent',
                        color:
                          items[item.id].s === 'na' ? 'var(--text-primary)' : 'var(--text-secondary)',
                      }}
                    >
                      {isEn ? 'N/A' : 'غير مطبق'}
                    </button>
                  </div>

                  {/* Comment Input */}
                  <div style={{ flex: '1 1 300px' }}>
                    <input
                      type="text"
                      className="input-field"
                      placeholder={
                        isEn
                          ? 'Next step, notes, or action item...'
                          : 'الخطوة القادمة، التعليق، أو قرارك...'
                      }
                      aria-label={isEn ? `Item ${idx + 1} notes` : `تعليق البند ${idx + 1}`}
                      value={items[item.id].c}
                      onChange={(e) => handleCommentChange(item.id, e.target.value)}
                      style={{ width: '100%', fontSize: '0.9rem' }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {isCompleted && (
            <div
              className="animate-fade-in-up"
              style={{
                marginTop: '3rem',
                background:
                  'linear-gradient(135deg, rgba(16,185,129,0.1) 0%, rgba(59,130,246,0.1) 100%)',
                padding: '3rem',
                borderRadius: '16px',
                textAlign: 'center',
                border: '1px solid var(--accent-green)',
              }}
            >
              <div
                style={{
                  marginBottom: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '1rem',
                  color: 'var(--accent-gold)',
                }}
              >
                <Trophy size={48} />
                <TrendingUp size={48} />
              </div>
              <h2 style={{ color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                {isEn
                  ? `Congratulations, ${userName || 'Investor'}!`
                  : `تهانينا يا ${userName || 'مستثمر'}!`}
              </h2>
              <p
                style={{
                  color: 'var(--text-secondary)',
                  fontSize: '1.2rem',
                  maxWidth: '600px',
                  margin: '0 auto',
                }}
              >
                {isEn
                  ? 'You have completed Part 3: Wealth Building and established disciplined portfolio, valuation, and fee-management habits.'
                  : 'لقد أتممت بنجاح "الجزء الثالث: صناعة الثروة" وأصبحت مديراً حقيقياً لأموالك! أنت الآن لا تقرأ الأخبار فقط، بل تبني محفظة صلبة، تفلتر السندات، تقيم الأسهم، وتتهرب من وحوش القروض والرسوم بحنكة. استعد للجزء الرابع والأخير!'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
