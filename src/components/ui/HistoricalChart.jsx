import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useFinanceData } from '../../context/FinanceContext';
import { useLanguage } from '../../context/LanguageContext';
import { formatCurrency, formatNum } from '../../utils/financeMath';

export default function HistoricalChart() {
  const { financialData } = useFinanceData();
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  const history = financialData?.history || [];

  if (history.length === 0) {
    return (
      <div style={{ height: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
        {isEn ? 'No historical data available. Save a snapshot to begin.' : 'لا توجد بيانات تاريخية. احفظ لقطة للبدء.'}
      </div>
    );
  }

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="glass-panel" style={{ padding: '0.75rem', border: '1px solid var(--border)', fontSize: '0.85rem' }}>
          <p style={{ color: 'var(--text-secondary)', fontWeight: 'bold', marginBottom: '0.25rem' }}>{label}</p>
          <p style={{ color: 'var(--accent-protect)', direction: 'ltr' }}>
            {isEn ? 'Net Worth: ' : 'الصافي: '}{formatCurrency(payload[0].value, financialData?.settings?.currencySymbol)}
          </p>
          {payload[1] && (
            <p style={{ color: 'var(--accent-save)', direction: 'ltr' }}>
              {isEn ? 'Savings: ' : 'الادخار: '}{formatCurrency(payload[1].value, financialData?.settings?.currencySymbol)}
            </p>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div style={{ width: '100%', height: '300px', minWidth: 0, minHeight: 300 }}>
      <ResponsiveContainer width="99%" height="100%">
        <LineChart data={history} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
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
          <Tooltip content={<CustomTooltip />} />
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
  );
}
