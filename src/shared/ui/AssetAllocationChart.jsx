import React, { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { useFinanceData } from '@/shared/lib/context/FinanceContext';
import { useLanguage } from '@/shared/lib/context/LanguageContext';
import { formatCurrency, formatPct } from '@/shared/lib/utils/financeMath';

const CustomTooltip = ({ active, payload, currencySymbol }) => {
  if (active && payload && payload.length) {
    return (
      <div className="glass-panel" style={{ padding: '0.75rem', border: '1px solid var(--border)', fontSize: '0.85rem' }}>
        <p style={{ color: payload[0].payload.color, fontWeight: 'bold', marginBottom: '0.25rem' }}>{payload[0].name}</p>
        <p style={{ color: 'var(--text-primary)', direction: 'ltr' }}>{formatCurrency(payload[0].value, currencySymbol)}</p>
      </div>
    );
  }
  return null;
};



export default function AssetAllocationChart({ showUSD = false, fxRate = 1 }) {
  const { financialData } = useFinanceData();
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    // Defer chart mounting to next tick to allow parent containers to settle their width/height
    const timer = setTimeout(() => setIsMounted(true), 10);
    return () => clearTimeout(timer);
  }, []);

  const assets = financialData?.balanceSheet?.assets || {};
  
  const customAssets = financialData?.balanceSheet?.customAssets || [];
  const foreignAssets = financialData?.balanceSheet?.foreignAssets || [];
  
  const getCustomTotal = (cat) => customAssets.filter(c => c.category === cat || (!c.category && cat === 'personal')).reduce((sum, c) => sum + (Number(c.amount) || 0), 0);
  const foreignInvestments = foreignAssets.reduce((sum, fa) => sum + ((Number(fa.amount) || 0) * (Number(fa.fxRate) || 1)), 0);

  // Categorize Assets
  const cash = (assets.checking || 0) + (assets.savings || 0) + (assets.cash || 0) + (assets.money_market || 0) + getCustomTotal('liquid');
  const investments = (assets.ret_acct || 0) + (assets.inv_acct || 0) + (assets.edu_sav || 0) + getCustomTotal('invest') + foreignInvestments;
  const realEstate = (assets.home_val || 0) + (assets.rental_prop || 0) + getCustomTotal('real_estate');
  const other = (assets.car_val || 0) + (assets.collectibles || 0) + (assets.owed_to_you || 0) + getCustomTotal('personal');

  const activeCurrency = showUSD ? 'USD' : (financialData?.settings?.currencySymbol || (isEn ? 'KWD' : 'د.ك'));

  const data = [
    { name: isEn ? 'Cash & Equivalents' : 'نقد وما يعادله', value: showUSD ? cash / fxRate : cash, color: 'var(--save)' },
    { name: isEn ? 'Investments' : 'استثمارات', value: showUSD ? investments / fxRate : investments, color: 'var(--invest)' },
    { name: isEn ? 'Real Estate' : 'عقارات', value: showUSD ? realEstate / fxRate : realEstate, color: 'var(--real-estate, #1e3a8a)' },
    { name: isEn ? 'Other Assets' : 'أصول أخرى', value: showUSD ? other / fxRate : other, color: 'var(--other, #64748b)' }
  ].filter(d => d.value > 0);

  if (data.length === 0) {
    return (
      <div style={{ height: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
        {isEn ? 'No assets recorded yet.' : 'لا توجد أصول مسجلة بعد.'}
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height: '300px', minWidth: 0, minHeight: 300 }}>
      {isMounted && (
        <div className="min-w-0 w-full" style={{ width: '100%', height: 300, minWidth: 0 }}>
          <ResponsiveContainer width="100%" height={300} minWidth={1} minHeight={1} initialDimension={{ width: 320, height: 300 }}>
            <PieChart margin={{ top: 10, right: 10, left: 10, bottom: 10 }}>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={70}
            outerRadius={95}
            paddingAngle={3}
            dataKey="value"
            stroke="none"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip currencySymbol={activeCurrency} />} />
          <Legend 
            verticalAlign="bottom" 
            height={36} 
            wrapperStyle={{ fontSize: '0.8rem', color: 'var(--text-secondary)', paddingTop: '10px' }}
            iconType="circle" 
            formatter={(value, entry) => {
              const val = entry.payload.value;
              const total = data.reduce((s, d) => s + d.value, 0);
              const pctVal = total > 0 ? (val / total) * 100 : 0;
              return <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{value} ({formatPct(pctVal, 0)})</span>;
            }}
          />
          </PieChart>
        </ResponsiveContainer>
</div>
      )}
    </div>
  );
}
