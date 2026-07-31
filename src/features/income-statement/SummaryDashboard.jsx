import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { BarChart3, CircleDot, CheckCircle2, ScrollText } from 'lucide-react';
import { getSavingsRate } from '@/shared/lib/utils/financeMath';
import { toneForAmount, FINANCE_TONE_CLASSES } from '@/utils/financeColor';

export default function SummaryDashboard() {
  const { financialData } = useFinanceData();
  const settings = financialData?.settings || {};
  
  const currentBudget = financialData?.budget?.current || {};
  const targetBudget = financialData?.budget?.target || {};

  const calculateIncome = (b) => (b.salary||0) + (b.bonus||0) + (b.otherIncome||0);
  const calculateExpenses = (b) => (b.rent||0) + (b.utilities||0) + (b.food||0) + (b.entertainment||0) + (b.debt||0);
  
  const currentIncome = calculateIncome(currentBudget);
  const currentExpenses = calculateExpenses(currentBudget);
  const currentNet = currentIncome - currentExpenses;
  const currentSavingsRate = getSavingsRate(currentIncome, currentExpenses);

  const targetIncome = calculateIncome(targetBudget);
  const targetExpenses = calculateExpenses(targetBudget);
  const targetNet = targetIncome - targetExpenses;
  const targetSavingsRate = getSavingsRate(targetIncome, targetExpenses);

  const formatCurrency = (val) => {
    const num = new Intl.NumberFormat('en-US', { numberingSystem: 'latn', maximumFractionDigits: 0 }).format(Math.abs(val));
    return `${val < 0 ? '-' : ''}${num} ${settings?.currency || 'د.ك'}`;
  };

  const mentorship = financialData?.mentorship || null;
  const hasTips = mentorship?.mentorName && mentorship?.tips?.some(t => t.tip.trim());

  return (
    <div className="center-content">
      <div className="animate-fade-in-up" style={{ padding: '3rem', width: '100%', maxWidth: '1000px', textAlign: 'center' }}>
        
        <header style={{ marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '2.5rem', color: 'var(--accent-gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem' }}>
            <BarChart3 size={36} /> خلاصة قائمتك المالية
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem' }}>
            الفرق بين وضعك الغفوي (الحالي) وإمكانياتك الحقيقية (المستهدفة).
          </p>
        </header>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3rem', marginTop: '2rem' }}>
          
          {/* Card 1: Current */}
          <div style={{ background: 'var(--bg-secondary)', borderRadius: '16px', padding: '2rem', border: '1px solid var(--glass-border)', boxShadow: 'var(--glass-shadow)' }}>
            <h3 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <CircleDot color="var(--accent-red)" size={20} /> الواقع الحالي (ما يحدث فعلاً)
            </h3>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.5rem' }}>
              <span style={{ color: 'var(--text-secondary)' }}>إجمالي الدخل</span>
              <span style={{ fontWeight: 'bold' }}>{formatCurrency(currentIncome)}</span>
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.5rem' }}>
              <span style={{ color: 'var(--text-secondary)' }}>إجمالي المصروفات</span>
              <span style={{ fontWeight: 'bold', color: 'var(--accent-red)' }}>{formatCurrency(currentExpenses)}</span>
            </div>

            <div style={{ marginTop: '2rem' }}>
              <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>الفائض الشهري (المدخرات):</div>
              <div className={FINANCE_TONE_CLASSES[toneForAmount(currentNet, { zeroIsNeutral: true })]} style={{ fontSize: '2.5rem', fontWeight: 'bold' }}>
                {formatCurrency(currentNet)}
              </div>
              <div style={{ marginTop: '0.5rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                معدل الإدخار: %{currentSavingsRate.toFixed(1)}
              </div>
            </div>
          </div>

          {/* Card 2: Target */}
          <div style={{ background: 'var(--bg-secondary)', borderRadius: '16px', padding: '2rem', border: '2px solid var(--accent-green)', boxShadow: '0 8px 32px 0 rgba(16, 185, 129, 0.15)' }}>
            <h3 style={{ fontSize: '1.2rem', color: 'var(--accent-green)', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <CheckCircle2 color="var(--accent-green)" size={20} /> المستقبل (ما تحلم به)
            </h3>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.5rem' }}>
              <span style={{ color: 'var(--text-secondary)' }}>إجمالي الدخل المأمول</span>
              <span style={{ fontWeight: 'bold' }}>{formatCurrency(targetIncome)}</span>
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.5rem' }}>
              <span style={{ color: 'var(--text-secondary)' }}>إجمالي المصروفات المقلصة</span>
              <span style={{ fontWeight: 'bold', color: 'var(--accent-red)' }}>{formatCurrency(targetExpenses)}</span>
            </div>

            <div style={{ marginTop: '2rem' }}>
              <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>الفائض الشهري للثروة:</div>
              <div className={FINANCE_TONE_CLASSES[toneForAmount(targetNet, { zeroIsNeutral: true })]} style={{ fontSize: '2.5rem', fontWeight: 'bold' }}>
                {formatCurrency(targetNet)}
              </div>
              <div style={{ marginTop: '0.5rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                معدل الإدخار المستهدف: %{targetSavingsRate.toFixed(1)}
              </div>
            </div>
          </div>

        </div>

        {/* Wisdom Board (Added from Exercise 5) */}
        {hasTips && (
          <div className="animate-fade-in-up" style={{ marginTop: '4rem', textAlign: 'right' }}>
            <h3 style={{ fontSize: '1.5rem', color: 'var(--accent-gold)', marginBottom: '1.5rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <ScrollText size={24} /> لوحة الاستلهام (نصائح {mentorship.mentorName})
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem' }}>
              {mentorship.tips.filter(t => t.tip.trim() !== '').map(t => (
                <div key={t.id} style={{ background: 'var(--glass-bg)', padding: '1.5rem', borderRadius: '12px', border: '1px solid var(--glass-border)' }}>
                  <div style={{ fontStyle: 'italic', color: 'var(--text-primary)', marginBottom: '1rem', fontSize: '1.1rem' }}>
                    &quot;{t.tip}&quot;
                  </div>
                  <div style={{ color: 'var(--accent-green)', fontSize: '0.9rem', borderTop: '1px dashed var(--glass-border)', paddingTop: '0.5rem' }}>
                    <strong>خطتي:</strong> {t.action}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
