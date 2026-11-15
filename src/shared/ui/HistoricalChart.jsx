import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { formatCurrency, formatNum } from '@/shared/lib/utils/financeMath';

const CustomTooltip = ({ active, payload, label, currencySymbol, isEn }) => {
  if (active && payload && payload.length) {
    return (
      <div className="glass-panel" style={{ padding: '0.75rem', border: '1px solid var(--border)', fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
        <p style={{ color: 'var(--text-secondary)', fontWeight: 'bold' }}>{label}</p>
        <div style={{ color: 'var(--accent-protect)', display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
          <span>{isEn ? 'Net Worth:' : 'الصافي:'}</span>
          <span style={{ direction: 'ltr' }}>{formatCurrency(payload[0].value, currencySymbol)}</span>
        </div>
        {payload[1] && (
          <div style={{ color: 'var(--accent-save)', display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
            <span>{isEn ? 'Savings:' : 'السيولة:'}</span>
            <span style={{ direction: 'ltr' }}>{formatCurrency(payload[1].value, currencySymbol)}</span>
          </div>
        )}
      </div>
    );
  }
  return null;
};

export default function HistoricalChart({ netWorth = 0, mSavings = 0, liquid = 0, showUSD = false, fxRate = 1 }) {
  const { financialData, updateFinancialData } = useFinanceData();
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    // Defer chart mounting to next tick to allow parent containers to settle their width/height
    const timer = setTimeout(() => setIsMounted(true), 10);
    return () => clearTimeout(timer);
  }, []);

  const history = financialData?.history || [];

  const handleInitialize = () => {
    const newHistory = [];
    const d = new Date();
    for (let i = 0; i < 12; i++) {
      const monthStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      newHistory.push({
        id: `sim_${i}`,
        date: monthStr,
        netWorth: showUSD ? (netWorth + (mSavings * i)) / fxRate : (netWorth + (mSavings * i)),
        liquid: showUSD ? (liquid + (mSavings * i * 0.2)) / fxRate : (liquid + (mSavings * i * 0.2)),
        goals: 0
      });
      d.setMonth(d.getMonth() + 1);
    }
    updateFinancialData('history', newHistory);
  };

  const activeCurrency = showUSD ? 'USD' : (financialData?.settings?.currencySymbol || (isEn ? 'KWD' : 'د.ك'));

  // Ensure history is mapped with the correct currency values if showUSD is active
  const displayHistory = (history.length > 0 ? history : []).map(item => ({
    ...item,
    netWorth: showUSD ? (item.netWorth / fxRate) : item.netWorth,
    liquid: showUSD ? (item.liquid / fxRate) : item.liquid,
    goals: showUSD ? (item.goals / fxRate) : item.goals,
  }));

  if (displayHistory.length === 0) {
    return (
      <div style={{ height: '300px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1rem', color: 'var(--text-muted)' }}>
        <p>{isEn ? 'No historical data available. Start your wealth trajectory!' : 'لا توجد بيانات تاريخية. ابدأ برسم مسار ثروتك المستقبلية!'}</p>
        <button 
           className="btn btn-primary" 
           onClick={handleInitialize} 
           style={{ padding: '0.75rem 1.5rem', background: 'var(--accent-protect)', color: '#fff', border: 'none', borderRadius: '100px', cursor: 'pointer', fontWeight: 'bold' }}
        >
          {isEn ? 'Initialize Base Projection' : 'تهيئة مسار الثروة المتوقع'}
        </button>
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height: '300px', minWidth: 0, minHeight: 300 }}>
      {isMounted && (
        <div className="min-w-0 w-full" style={{ width: '100%', height: 300, minWidth: 0 }}>
          <ResponsiveContainer width="100%" height={300} minWidth={1} minHeight={1} initialDimension={{ width: 320, height: 300 }}>
            <LineChart data={displayHistory} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis 
                dataKey="date" 
                stroke="var(--text-muted)" 
                tick={{ fontSize: 12 }} 
                tickMargin={10} 
                axisLine={false} 
                tickLine={false} 
              />
              <YAxis 
                yAxisId="left"
                stroke="var(--text-muted)" 
                tick={{ fontSize: 12 }} 
                axisLine={false} 
                tickLine={false} 
                tickFormatter={(val) => formatNum(val)}
              />
              <Tooltip content={<CustomTooltip currencySymbol={activeCurrency} isEn={isEn} />} />
              <Line 
                yAxisId="left"
                type="monotone" 
                dataKey="netWorth" 
                stroke="var(--accent-protect)" 
                strokeWidth={3} 
                dot={{ r: 4, fill: 'var(--bg-card)', strokeWidth: 2 }} 
                activeDot={{ r: 6 }} 
              />
              <Line 
                yAxisId="left"
                type="monotone" 
                dataKey="savings" 
                stroke="var(--accent-save)" 
                strokeWidth={2} 
                strokeDasharray="5 5"
                dot={false} 
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
