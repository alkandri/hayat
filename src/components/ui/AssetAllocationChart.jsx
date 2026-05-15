import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { useFinanceData } from '../../context/FinanceContext';
import { useLanguage } from '../../context/LanguageContext';
import { formatCurrency } from '../../utils/financeMath';

export default function AssetAllocationChart() {
  const { financialData } = useFinanceData();
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  const assets = financialData?.balanceSheet?.assets || {};
  
  // Categorize Assets
  const cash = (assets.checking || 0) + (assets.savings || 0) + (assets.cash || 0);
  const investments = (assets.brokerage || 0) + (assets.crypto || 0) + (assets.retirement || 0) + (assets.pension || 0);
  const realEstate = (assets.primaryHome || 0) + (assets.rentalProp || 0) + (assets.reits || 0);
  const other = (assets.vehicles || 0) + (assets.business || 0) + (assets.otherAssets || 0);

  const data = [
    { name: isEn ? 'Cash' : 'نقد', value: cash, color: '#34d399' },
    { name: isEn ? 'Investments' : 'استثمارات', value: investments, color: '#38bdf8' },
    { name: isEn ? 'Real Estate' : 'عقار', value: realEstate, color: '#fbbf24' },
    { name: isEn ? 'Other' : 'أخرى', value: other, color: '#a78bfa' }
  ].filter(d => d.value > 0);

  if (data.length === 0) {
    return (
      <div style={{ height: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
        {isEn ? 'No assets recorded yet.' : 'لا توجد أصول مسجلة بعد.'}
      </div>
    );
  }

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="glass-panel" style={{ padding: '0.75rem', border: '1px solid var(--border)', fontSize: '0.85rem' }}>
          <p style={{ color: payload[0].payload.color, fontWeight: 'bold', marginBottom: '0.25rem' }}>{payload[0].name}</p>
          <p style={{ color: 'var(--text-primary)', direction: 'ltr' }}>{formatCurrency(payload[0].value, financialData?.settings?.currencySymbol)}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div style={{ width: '100%', height: '300px', minWidth: 0, minHeight: 300 }}>
      <ResponsiveContainer width="99%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={90}
            paddingAngle={5}
            dataKey="value"
            stroke="none"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
