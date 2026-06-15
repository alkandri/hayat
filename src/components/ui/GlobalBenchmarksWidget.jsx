import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { formatPct, formatNum } from '../../utils/financeMath';
import { TrendingUp, Home, CreditCard, Info, Sparkles, CheckCircle2, AlertTriangle, AlertCircle, ShieldAlert, ShieldCheck, Landmark, PiggyBank, Flame, Scale } from 'lucide-react';

export default function GlobalBenchmarksWidget({ savRate, houseRatio, debtRatio, efMonths, liquid, netWorth, investRate, passiveCover, totalDti }) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [activeTab, setActiveTab] = React.useState('all');

  if (
    savRate === null && 
    houseRatio === null && 
    debtRatio === null && 
    efMonths === null && 
    investRate === null && 
    passiveCover === null &&
    totalDti === null
  ) {
    return null;
  }

  // Calculate Current Liquidity Ratio
  const currentLiquidity = netWorth > 0 ? (liquid / netWorth) * 100 : 0;

  // Helper to render metric status and progress bar
  const renderMetric = ({
    title,
    tooltip,
    val,
    isLowerBetter,
    icon,
    evalFn,
    maxVal = 100,
    isMonths = false
  }) => {
    if (val === null || val === undefined) return null;

    const isAr = !isEn;
    const { status, text, color, badgeBg, iconStatus } = evalFn(val);
    const pointerPos = Math.min(100, Math.max(0, (val / maxVal) * 100));

    // Premium Color Palette
    const colorRisk = '#d31510';    // Red
    const colorSevere = '#e59f00';  // Orange/Amber
    const colorPrime = '#00a325';   // Green
    const colorUltimate = '#004b87';// Blue
    const colorElite = '#7e0095';   // Purple

    // Helper to map flat status colors to gorgeous modern gradients
    const getGradientColor = (flatColor) => {
      switch (flatColor) {
        case colorRisk: return 'linear-gradient(90deg, #f87171, #dc2626)'; // Red gradient
        case colorSevere: return 'linear-gradient(90deg, #fbbf24, #d97706)'; // Orange gradient
        case colorPrime: return 'linear-gradient(90deg, #34d399, #059669)'; // Green gradient
        case colorUltimate: return 'linear-gradient(90deg, #60a5fa, #2563eb)'; // Blue gradient
        case colorElite: return 'linear-gradient(90deg, #c084fc, #7c3aed)'; // Purple gradient
        default: return flatColor;
      }
    };

    // 5 Unified Segments
    let segments = [];
    let boundaries = [];

    const titleClean = title.trim();
    const isLiquidity = titleClean === 'Current Liquidity Ratio' || titleClean === 'مؤشر السيولة السريعة';
    const isPassiveCover = titleClean === 'Passive Income Cover' || titleClean === 'مؤشر حرية الدخل السلبي';
    const isEmergency = titleClean === 'Emergency Fund Coverage' || titleClean === 'مؤشر صندوق الطوارئ';
    const isInvest = titleClean === 'Investment Rate' || titleClean === 'مؤشر كفاءة الاستثمار';
    const isSavings = titleClean === 'Savings Rate' || titleClean === 'معدل الادخار';

    if (isEmergency) {
      boundaries = [0, 1, 3, 6, 9, 12];
      segments = [
        { width: (1 / 12) * 100, color: colorRisk },
        { width: (2 / 12) * 100, color: colorSevere },
        { width: (3 / 12) * 100, color: colorPrime },
        { width: (3 / 12) * 100, color: colorUltimate },
        { width: (3 / 12) * 100, color: colorElite }
      ];
    } else if (isLiquidity) {
      boundaries = [0, 5, 10, 15, 25, 40];
      segments = [
        { width: (5 / 40) * 100, color: colorRisk },
        { width: (5 / 40) * 100, color: colorSevere },
        { width: (5 / 40) * 100, color: colorPrime },
        { width: (10 / 40) * 100, color: colorUltimate },
        { width: (15 / 40) * 100, color: colorElite }
      ];
    } else if (isInvest) {
      boundaries = [0, 25, 50, 70, 85, 100];
      segments = [
        { width: (25 / 100) * 100, color: colorRisk },
        { width: (25 / 100) * 100, color: colorSevere },
        { width: (20 / 100) * 100, color: colorPrime },
        { width: (15 / 100) * 100, color: colorUltimate },
        { width: (15 / 100) * 100, color: colorElite }
      ];
    } else if (isPassiveCover) {
      boundaries = [0, 10, 30, 50, 100, 120];
      segments = [
        { width: (10 / 120) * 100, color: colorRisk },
        { width: (20 / 120) * 100, color: colorSevere },
        { width: (20 / 120) * 100, color: colorPrime },
        { width: (50 / 120) * 100, color: colorUltimate },
        { width: (20 / 120) * 100, color: colorElite }
      ];
    } else if (isSavings) {
      boundaries = [0, 10, 15, 20, 30, 60];
      segments = [
        { width: (10 / 60) * 100, color: colorRisk },
        { width: (5 / 60) * 100, color: colorSevere },
        { width: (5 / 60) * 100, color: colorPrime },
        { width: (10 / 60) * 100, color: colorUltimate },
        { width: (30 / 60) * 100, color: colorElite }
      ];
    } else if (isLowerBetter) {
      // Lower is better (DTI, Housing Burden, Debt Drain)
      if (titleClean === 'Total Debt-to-Income (DTI)' || titleClean === 'إجمالي التزامات الدخل الشامل (DTI)' || titleClean === 'عبء السكن' || titleClean === 'Housing Burden') {
        boundaries = [0, 20, 28, 35, 45, 60];
        segments = [
          { width: (20 / 60) * 100, color: colorElite },
          { width: (8 / 60) * 100, color: colorUltimate },
          { width: (7 / 60) * 100, color: colorPrime },
          { width: (10 / 60) * 100, color: colorSevere },
          { width: (15 / 60) * 100, color: colorRisk }
        ];
      } else {
        // Debt Drain (max 40)
        boundaries = [0, 5, 10, 15, 25, 40];
        segments = [
          { width: (5 / 40) * 100, color: colorElite },
          { width: (5 / 40) * 100, color: colorUltimate },
          { width: (5 / 40) * 100, color: colorPrime },
          { width: (10 / 40) * 100, color: colorSevere },
          { width: (15 / 40) * 100, color: colorRisk }
        ];
      }
    } else {
      // General Higher is Better
      boundaries = [0, 20, 40, 60, 80, 100];
      segments = [
        { width: 20, color: colorRisk },
        { width: 20, color: colorSevere },
        { width: 20, color: colorPrime },
        { width: 20, color: colorUltimate },
        { width: 20, color: colorElite }
      ];
    }

    // Language Direction Mirroring
    const displaySegments = isAr ? [...segments].reverse() : segments;
    const displayBoundaries = isAr ? [...boundaries].reverse() : boundaries;

    const formattedValue = isMonths
      ? (isEn ? `${formatNum(val, 1)} Mo` : `${formatNum(val, 1)} شهر`)
      : formatPct(val);

    return (
      <div
        className="glass-panel interactive-card"
        style={{
          padding: '1.5rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.25rem',
          position: 'relative',
          border: '1px solid var(--glass-border)'
        }}
      >
        {/* Metric Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div style={{ color: color, display: 'flex' }}>{icon}</div>
            <span style={{ fontWeight: 'bold', fontSize: '1rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.3rem' }} title={tooltip}>
              {title}
              {tooltip && <Info size={14} style={{ color: 'var(--text-muted)' }} />}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span 
              style={{ 
                fontSize: '1rem', 
                fontWeight: 800, 
                fontFamily: 'var(--font-mono)', 
                color: color, 
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem',
                flexDirection: 'row'
              }}
            >
              {isMonths ? (
                <>
                  <span dir="ltr">{formatNum(val, 1)} / {maxVal}</span>
                  <span style={{ fontSize: '0.9rem', fontWeight: 'bold', marginLeft: isEn ? '2px' : '0', marginRight: isEn ? '0' : '2px' }}>
                    {isEn ? 'Mo' : 'شهر'}
                  </span>
                </>
              ) : (
                <span dir="ltr">{formatPct(val)} / {maxVal}%</span>
              )}
            </span>
            <span
              style={{
                fontSize: '0.8rem',
                fontWeight: '900',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                background: badgeBg,
                color: color,
                padding: '0.25rem 0.6rem',
                borderRadius: '4px',
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem',
                boxShadow: `0 2px 4px ${color}1a`
              }}
            >
              {iconStatus}
              {status}
            </span>
          </div>
        </div>

        {/* Thicker segmented bar and custom pointer track */}
        <div style={{ position: 'relative', marginTop: '2.25rem', marginBottom: '1.75rem', direction: 'ltr' }}>
          {/* Main Segmented Bar Track - Thicker (24px) */}
          <div style={{ 
            height: '24px', 
            background: 'rgba(0, 0, 0, 0.25)', 
            borderRadius: '12px', 
            display: 'flex', 
            overflow: 'hidden', 
            gap: '2px', 
            border: '1px solid rgba(255, 255, 255, 0.05)',
            boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.3)'
          }}>
            {displaySegments.map((seg, idx) => (
              <div
                key={idx}
                style={{
                  height: '100%',
                  width: `${seg.width}%`,
                  background: getGradientColor(seg.color),
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ffffff',
                  fontSize: '0.7rem',
                  fontWeight: 'bold',
                  textShadow: '0 1px 2px rgba(0,0,0,0.5)'
                }}
              >
                {seg.width > 7 && `${Math.round(seg.width)}%`}
              </div>
            ))}
          </div>

          {/* Glowing vertical needle line pointer */}
          <div
            style={{
              position: 'absolute',
              left: isAr ? 'auto' : `${pointerPos}%`,
              right: isAr ? `${pointerPos}%` : 'auto',
              top: '-12px',
              height: '36px',
              width: '2px',
              background: color,
              boxShadow: `0 0 10px ${color}, 0 0 4px ${color}`,
              zIndex: 10,
              pointerEvents: 'none',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              transform: 'translateX(-50%)'
            }}
          >
            {/* Small circle pinpoint on the line, centered vertically in the 24px bar */}
            <div style={{ 
              width: '10px', 
              height: '10px', 
              borderRadius: '50%', 
              background: color, 
              border: '2px solid #fff', 
              marginTop: '19px',
              boxShadow: `0 0 6px ${color}`
            }} />
          </div>

          {/* Current Value shown in a premium badge above the bar */}
          <span
            style={{
              position: 'absolute',
              top: '-36px',
              left: isAr ? 'auto' : `${pointerPos}%`,
              right: isAr ? `${pointerPos}%` : 'auto',
              transform: isAr ? `translateX(${pointerPos}%)` : `translateX(-${pointerPos}%)`,
              fontSize: '0.85rem',
              fontWeight: '800',
              color: color,
              fontFamily: 'var(--font-mono)',
              whiteSpace: 'nowrap',
              background: 'var(--bg-card)',
              border: `1.5px solid ${color}`,
              padding: '2px 8px',
              borderRadius: '12px',
              boxShadow: `0 4px 12px rgba(0,0,0,0.25), 0 0 8px ${color}22`,
              zIndex: 12
            }}
          >
            {formattedValue}
          </span>

          {/* Boundary Tick Labels below the bar */}
          <div style={{ position: 'absolute', left: 0, right: 0, top: '28px', height: '14px', pointerEvents: 'none' }}>
            {displayBoundaries.map((bVal, idx) => {
              const rawPos = (bVal / maxVal) * 100;
              const pos = isAr ? 100 - rawPos : rawPos;

              let transform = 'translateX(-50%)';
              if (pos === 0) transform = 'translateX(0)';
              if (pos === 100) transform = 'translateX(-100%)';

              return (
                <span
                  key={idx}
                  style={{
                    position: 'absolute',
                    left: `${pos}%`,
                    transform: transform,
                    fontSize: '0.72rem',
                    color: 'var(--text-muted)',
                    fontWeight: 'bold',
                    fontFamily: 'var(--font-mono)'
                  }}
                >
                  {bVal}
                </span>
              );
            })}
          </div>
        </div>

        {/* Legend dots */}
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center', fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem', flexDirection: 'row' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: colorRisk }} />
            <span>{isEn ? 'Risk' : 'خطر'}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: colorSevere }} />
            <span>{isEn ? 'Severe' : 'حرج'}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: colorPrime }} />
            <span>{isEn ? 'Prime' : 'جيد'}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: colorUltimate }} />
            <span>{isEn ? 'Ultimate' : 'فائق'}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: colorElite }} />
            <span>{isEn ? 'Elite' : 'نخبة'}</span>
          </div>
        </div>

        {/* Dynamic Evaluation Msg */}
        <div 
          style={{ 
            display: 'flex', 
            gap: '0.75rem', 
            background: badgeBg, 
            borderLeft: isEn ? `3px solid ${color}` : 'none',
            borderRight: isEn ? 'none' : `3px solid ${color}`,
            padding: '0.85rem 1.1rem', 
            borderRadius: 'var(--radius-sm)', 
            fontSize: '0.85rem', 
            lineHeight: 1.5, 
            color: 'var(--text-primary)', 
            flexDirection: 'row', 
            textAlign: 'start',
            boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
          }}
        >
          <div style={{ display: 'flex', color: color, flexShrink: 0, marginTop: '2px' }}>
            <Info size={16} />
          </div>
          <span>{text}</span>
        </div>
      </div>
    );
  };

  // Evaluation Rules - 5 Tier Scale Mapping
  const evalEmergencyFund = (val) => {
    if (val >= 9) {
      return {
        status: isEn ? 'ELITE' : 'نخبة',
        iconStatus: <CheckCircle2 size={12} />,
        color: '#7e0095',
        badgeBg: 'rgba(126, 0, 149, 0.1)',
        text: isEn 
          ? `Exceptional safety. Your emergency fund covers 9+ months of fixed expenses, placing you in the elite financial security tier.`
          : `أمان مالي استثنائي. يتجاوز صندوق الطوارئ لديك 9 أشهر من المصاريف، مما يمنحك استقراراً مالياً فائق القوة.`
      };
    } else if (val >= 6) {
      return {
        status: isEn ? 'ULTIMATE' : 'فائق',
        iconStatus: <CheckCircle2 size={12} />,
        color: '#004b87',
        badgeBg: 'rgba(0, 75, 135, 0.1)',
        text: isEn 
          ? `Very strong coverage. Your emergency fund coverage exceeds 6 months of expenses, giving you high financial security.`
          : `تغطية قوية جداً. يتجاوز صندوق الطوارئ 6 أشهر من المصاريف الثابتة، مما يمنحك أماناً مالياً ممتازاً.`
      };
    } else if (val >= 3) {
      return {
        status: isEn ? 'PRIME' : 'جيد',
        iconStatus: <CheckCircle2 size={12} />,
        color: '#00a325',
        badgeBg: 'rgba(0, 163, 37, 0.1)',
        text: isEn
          ? `Healthy buffer. Emergency fund covers the minimum limit (3 months) but hasn't reached the target (6 months). Try to save more.`
          : `احتياطي جيد. يغطي صندوق الطوارئ الحد الأدنى (3 أشهر) لكنه لم يصل للمستهدف (6 أشهر). يفضل زيادته للأمان.`
      };
    } else if (val >= 1) {
      return {
        status: isEn ? 'SEVERE' : 'حرج',
        iconStatus: <AlertTriangle size={12} />,
        color: '#e59f00',
        badgeBg: 'rgba(229, 159, 0, 0.1)',
        text: isEn
          ? `Critical buffer. Emergency fund covers only 1 to 3 months of expenses. You are vulnerable to sudden shocks.`
          : `احتياطي حرج. صندوق الطوارئ يغطي من شهر إلى 3 أشهر فقط. أنت عرضة للصدمات والالتزامات الطارئة.`
      };
    } else {
      return {
        status: isEn ? 'RISK' : 'خطر',
        iconStatus: <AlertCircle size={12} />,
        color: '#d31510',
        badgeBg: 'rgba(211, 21, 16, 0.1)',
        text: isEn
          ? `Extremely weak safety. Emergency fund covers less than 1 month of expenses; build a buffer urgently to avoid debt.`
          : `مؤشر خطر للغاية. صندوق الطوارئ يغطي أقل من شهر واحد من مصاريفك؛ تحتاج لبناء وسادة أمان مالي بشكل عاجل لتجنب الديون.`
      };
    }
  };

  const evalLiquidityRatio = (val) => {
    if (netWorth <= 0) {
      return {
        status: isEn ? 'RISK' : 'خطر ثروة',
        iconStatus: <AlertCircle size={12} />,
        color: '#d31510',
        badgeBg: 'rgba(211, 21, 16, 0.1)',
        text: isEn
          ? `Net worth is negative or zero. Focus on reducing debt and liabilities to start building actual net worth.`
          : `صافي ثروتك بالسالب أو صفر حالياً. ركز على التخلص من الالتزامات لبدء بناء ثروة حقيقية.`
      };
    }
    if (val >= 15 && val <= 25) {
      return {
        status: isEn ? 'ELITE' : 'نخبة',
        iconStatus: <CheckCircle2 size={12} />,
        color: '#7e0095',
        badgeBg: 'rgba(126, 0, 149, 0.1)',
        text: isEn
          ? `Optimal ratio. Your liquid assets represent between 15% and 25% of your net worth, achieving an excellent balance.`
          : `نسبة مثالية. تمثل أصولك السائلة بين \u200E15% إلى \u200E25% من ثروتك، محققة التوازن الأكمل بين الأمان وعوائد الاستثمار.`
      };
    } else if (val > 25 && val <= 35) {
      return {
        status: isEn ? 'ULTIMATE' : 'فائق سيولة',
        iconStatus: <CheckCircle2 size={12} />,
        color: '#004b87',
        badgeBg: 'rgba(0, 75, 135, 0.1)',
        text: isEn
          ? `High liquidity. Good safety buffer but minor cash drag. You could invest a bit more for higher returns.`
          : `سيولة فائقة. أمان ممتاز مع وجود تراجع طفيف في استغلال الكاش (Cash Drag). يمكنك استثمار جزء بسيط لزيادة العوائد.`
      };
    } else if (val > 35) {
      return {
        status: isEn ? 'PRIME' : 'سيولة مفرطة',
        iconStatus: <AlertTriangle size={12} />,
        color: '#00a325',
        badgeBg: 'rgba(0, 163, 37, 0.1)',
        text: isEn
          ? `Excessive cash drag. Keeping a very high percentage of cash reduces growth due to inflation. Consider investing the surplus.`
          : `سيولة مفرطة جداً. الاحتفاظ بنسبة عالية من الكاش يضر بنمو ثروتك بسبب التضخم؛ فكر في استثمار الفائض.`
      };
    } else if (val >= 10 && val < 15) {
      return {
        status: isEn ? 'SEVERE' : 'حرج سيولة',
        iconStatus: <AlertTriangle size={12} />,
        color: '#e59f00',
        badgeBg: 'rgba(229, 159, 0, 0.1)',
        text: isEn
          ? `Moderate performance. Liquidity covers the minimum but is below target. Consider boosting cash slightly.`
          : `مستوى حرج نسبي. السيولة تغطي الحد الأدنى لكنها دون المستهدف. فكر في زيادة النقد المتاح للأمان.`
      };
    } else {
      return {
        status: isEn ? 'RISK' : 'خطر سيولة',
        iconStatus: <AlertCircle size={12} />,
        color: '#d31510',
        badgeBg: 'rgba(211, 21, 16, 0.1)',
        text: isEn
          ? `Low liquidity. Your wealth is tied up in non-liquid assets, which could cause a cash deficit when needed.`
          : `سيولة منخفضة وخطرة. ثروتك مجمدة في أصول غير سائلة، مما قد يسبب عجزاً نقدياً فورياً عند حدوث أي طارئ.`
      };
    }
  };

  const evalInvestmentRate = (val) => {
    if (val >= 85) {
      return {
        status: isEn ? 'ELITE' : 'نخبة',
        iconStatus: <CheckCircle2 size={12} />,
        color: '#7e0095',
        badgeBg: 'rgba(126, 0, 149, 0.1)',
        text: isEn
          ? `Elite efficiency. You are investing over 85% of your savings, accelerating your path to financial freedom.`
          : `كفاءة نخبة فائقة. تقوم باستثمار أكثر من \u200E85% من مدخراتك، مما يسرّع خطواتك نحو الاستقلال المالي بشكل مذهل.`
      };
    } else if (val >= 70) {
      return {
        status: isEn ? 'ULTIMATE' : 'فائق',
        iconStatus: <CheckCircle2 size={12} />,
        color: '#004b87',
        badgeBg: 'rgba(0, 75, 135, 0.1)',
        text: isEn
          ? `Strong indicator. You are investing 70% or more of your savings, compounding your wealth effectively.`
          : `مؤشر قوي وممتاز. تستثمر \u200E70% أو أكثر من مدخراتك بنجاح، مما يعظم نمو ثروتك ويحارب التضخم بفعالية.`
      };
    } else if (val >= 50) {
      return {
        status: isEn ? 'PRIME' : 'جيد',
        iconStatus: <CheckCircle2 size={12} />,
        color: '#00a325',
        badgeBg: 'rgba(0, 163, 37, 0.1)',
        text: isEn
          ? `Moderate performance. Your investment rate covers the minimum limit (50%) but is below the target (70%).`
          : `أداء جيد. استثمارك يغطي الحد العالمي الأدنى (\u200E50%)، ولكنه يقل عن المستهدف (\u200E70%). حاول رفع النسبة.`
      };
    } else if (val >= 25) {
      return {
        status: isEn ? 'SEVERE' : 'حرج',
        iconStatus: <AlertTriangle size={12} />,
        color: '#e59f00',
        badgeBg: 'rgba(229, 159, 0, 0.1)',
        text: isEn
          ? `Low investment. Only 25% to 50% of savings goes to investments; the rest is losing value to inflation.`
          : `ادخار خامل. \u200E25% إلى \u200E50% فقط من مدخراتك يذهب للاستثمار؛ الباقي يفقد قيمته الشرائية تدريجياً بسبب التضخم.`
      };
    } else {
      return {
        status: isEn ? 'RISK' : 'خطر',
        iconStatus: <AlertCircle size={12} />,
        color: '#d31510',
        badgeBg: 'rgba(211, 21, 16, 0.1)',
        text: isEn
          ? `Weak indicator. Less than 25% of your savings goes into investments; this critically slows down wealth building.`
          : `مؤشر ضعيف وخطر. أقل من \u200E25% من مدخراتك يذهب للاستثمار؛ هذا يعيق بناء ثروتك على المدى الطويل بشكل كامل.`
      };
    }
  };

  const evalPassiveCover = (val) => {
    if (val >= 100) {
      return {
        status: isEn ? 'ELITE' : 'نخبة',
        iconStatus: <Flame size={12} className="animate-pulse" />,
        color: '#7e0095',
        badgeBg: 'rgba(126, 0, 149, 0.1)',
        text: isEn
          ? `Financial Independence! Your passive investment returns cover 100% or more of your expenses; you no longer need a salary.`
          : `الاستقلال المالي التام! عوائدك الاستثمارية تغطي \u200E100% أو أكثر من مصاريفك؛ لقد حققت الحرية المالية التامة.`
      };
    } else if (val >= 50) {
      return {
        status: isEn ? 'ULTIMATE' : 'فائق',
        iconStatus: <CheckCircle2 size={12} />,
        color: '#004b87',
        badgeBg: 'rgba(0, 75, 135, 0.1)',
        text: isEn
          ? `Advanced coverage. Your passive returns cover 50% to 100% of your expenses, offering immense career flexibility.`
          : `حرية مالية جزئية متقدمة. استثماراتك تغطي من \u200E50% إلى \u200E100% من مصاريفك المعيشية، مما يمنحك مرونة هائلة.`
      };
    } else if (val >= 30) {
      return {
        status: isEn ? 'PRIME' : 'جيد',
        iconStatus: <CheckCircle2 size={12} />,
        color: '#00a325',
        badgeBg: 'rgba(0, 163, 37, 0.1)',
        text: isEn
          ? `Solid progress. Passive cover is between 30% and 50%. Keep growing your portfolio to increase this buffer.`
          : `بداية قوية. عوائدك تغطي \u200E30% إلى \u200E50% من مصاريفك. استمر في تعزيز محفظتك لزيادة هذه النسبة.`
      };
    } else if (val >= 10) {
      return {
        status: isEn ? 'SEVERE' : 'حرج',
        iconStatus: <AlertTriangle size={12} />,
        color: '#e59f00',
        badgeBg: 'rgba(229, 159, 0, 0.1)',
        text: isEn
          ? `Early stage. Passive income covers 10% to 30% of expenses. Keep investing to accelerate growth.`
          : `مستوى متواضع. عوائدك الاستثمارية تغطي \u200E10% إلى \u200E30% فقط. ركز على التراكم لبناء دخل سلبي محسوس.`
      };
    } else {
      return {
        status: isEn ? 'RISK' : 'خطر',
        iconStatus: <AlertCircle size={12} />,
        color: '#d31510',
        badgeBg: 'rgba(211, 21, 16, 0.1)',
        text: isEn
          ? `Critically low. Passive returns cover less than 10% of expenses. Focus on building core assets first.`
          : `تغطية ضعيفة جداً (أقل من \u200E10%). ركز على بناء الأصول الأساسية لتبدأ في جني ثمار الدخل السلبي.`
      };
    }
  };

  const evalTotalDti = (val) => {
    if (val <= 20) {
      return {
        status: isEn ? 'ELITE' : 'نخبة',
        iconStatus: <CheckCircle2 size={12} />,
        color: '#7e0095',
        badgeBg: 'rgba(126, 0, 149, 0.1)',
        text: isEn
          ? `Elite debt management. Your DTI is under 20%, giving you superb borrowing capacity and low financial risk.`
          : `إدارة ديون فائقة. التزاماتك تحت \u200E20% من دخلك، مما يمنحك تصنيفاً ائتمانياً ممتازاً ومخاطر شبه معدومة.`
      };
    } else if (val <= 30) {
      return {
        status: isEn ? 'ULTIMATE' : 'فائق',
        iconStatus: <CheckCircle2 size={12} />,
        color: '#004b87',
        badgeBg: 'rgba(0, 75, 135, 0.1)',
        text: isEn
          ? `Excellent ratio. Total DTI is under 30%. You have strong credit standing and comfortable income headroom.`
          : `أداء ممتاز ومتزن. إجمالي التزامات الدخل تحت \u200E30%، مما يوفر لك مساحة آمنة ومريحة في ميزانيتك.`
      };
    } else if (val <= 36) {
      return {
        status: isEn ? 'PRIME' : 'جيد',
        iconStatus: <CheckCircle2 size={12} />,
        color: '#00a325',
        badgeBg: 'rgba(0, 163, 37, 0.1)',
        text: isEn
          ? `Acceptable limits. DTI is between 30% and 36%. Avoid taking on new debt to stay out of bank red lines.`
          : `حدود مقبولة. نسبة الالتزامات بين \u200E30% إلى \u200E36%. تجنب الاقتراض الإضافي لكي لا تدخل نطاق الخطورة.`
      };
    } else if (val <= 45) {
      return {
        status: isEn ? 'SEVERE' : 'حرج',
        iconStatus: <AlertTriangle size={12} />,
        color: '#e59f00',
        badgeBg: 'rgba(229, 159, 0, 0.1)',
        text: isEn
          ? `Severe DTI load (36% to 45%). Your income is heavily consumed by debt; prioritize early loan payoffs.`
          : `مستوى حرج ومقلق (\u200E36% إلى \u200E45%). تبتلع الأقساط جزءاً كبيراً من دخلك؛ ركز على خطط السداد المبكر.`
      };
    } else {
      return {
        status: isEn ? 'RISK' : 'خطر',
        iconStatus: <AlertCircle size={12} />,
        color: '#d31510',
        badgeBg: 'rgba(211, 21, 16, 0.1)',
        text: isEn
          ? `Dangerous debt level exceeding 45%. You are at high financial risk and unable to build wealth.`
          : `مستوى خطر للغاية وتجاوز للحد الآمن (تعدى \u200E45%). الالتزامات تلتهم معظم الدخل، مما يعيق الادخار تماماً.`
      };
    }
  };

  const evalSavings = (val) => {
    if (val >= 30) {
      return {
        status: isEn ? 'ELITE' : 'نخبة',
        iconStatus: <CheckCircle2 size={12} />,
        color: '#7e0095',
        badgeBg: 'rgba(126, 0, 149, 0.1)',
        text: isEn
          ? `Elite builder. Saving over 30% of income guarantees hyper-fast progress toward your wealth goals.`
          : `أداء ادخاري فائق (نخبة). ادخار أكثر من \u200E30% من دخلك يضعك في المسار السريع جداً لبناء الثروة.`
      };
    } else if (val >= 20) {
      return {
        status: isEn ? 'ULTIMATE' : 'فائق',
        iconStatus: <CheckCircle2 size={12} />,
        color: '#004b87',
        badgeBg: 'rgba(0, 75, 135, 0.1)',
        text: isEn
          ? `Very strong builder. Exceeding 20% provides excellent buffer and flexibility for investment.`
          : `مؤشر قوي جداً وممتاز. تجاوز نسبة \u200E20% يمنحك مرونة مالية ضخمة تسهم في تعجيل أهدافك الاستثمارية.`
      };
    } else if (val >= 15) {
      return {
        status: isEn ? 'PRIME' : 'جيد',
        iconStatus: <CheckCircle2 size={12} />,
        color: '#00a325',
        badgeBg: 'rgba(0, 163, 37, 0.1)',
        text: isEn
          ? `Good progress. You exceed the 15% healthy minimum but can optimize further to reach the 20% target.`
          : `معدل جيد ومقبول. لقد تجاوزت الحد المقبول (\u200E15%)، لكن حاول تعزيز النسبة لتصل لمستهدفك (\u200E20%).`
      };
    } else if (val >= 10) {
      return {
        status: isEn ? 'SEVERE' : 'حرج',
        iconStatus: <AlertTriangle size={12} />,
        color: '#e59f00',
        badgeBg: 'rgba(229, 159, 0, 0.1)',
        text: isEn
          ? `Critical savings rate (10% to 15%). You have minimum protection; review expenses to boost savings.`
          : `مستوى حرج نسبي (\u200E10% إلى \u200E15%). يوفر لك حماية دنيا فقط؛ يوصى بمراجعة بنود مصروفاتك فوراً.`
      };
    } else {
      return {
        status: isEn ? 'RISK' : 'خطر',
        iconStatus: <AlertCircle size={12} />,
        color: '#d31510',
        badgeBg: 'rgba(211, 21, 16, 0.1)',
        text: isEn
          ? `Dangerous savings rate under 10%. Review your fixed and variable costs immediately to avoid debt.`
          : `معدل ادخار ضعيف ويشكل خطورة (تحت \u200E10%). راجع مصروفاتك فوراً لتقليل النفقات وتفادي الأزمات.`
      };
    }
  };

  const evalHousing = (val) => {
    if (val <= 20) {
      return {
        status: isEn ? 'ELITE' : 'نخبة',
        iconStatus: <CheckCircle2 size={12} />,
        color: '#7e0095',
        badgeBg: 'rgba(126, 0, 149, 0.1)',
        text: isEn
          ? `Elite housing efficiency. Housing consumes under 20% of income, maximizing your investment capacity.`
          : `عبء سكن منخفض ومثالي (تحت \u200E20%). يوفر لك تدفقات نقدية ممتازة لتوجيهها للادخار والاستثمار.`
      };
    } else if (val <= 28) {
      return {
        status: isEn ? 'ULTIMATE' : 'فائق',
        iconStatus: <CheckCircle2 size={12} />,
        color: '#004b87',
        badgeBg: 'rgba(0, 75, 135, 0.1)',
        text: isEn
          ? `Optimal housing ratio (under 28%). Housing costs are well within globally recommended healthy limits.`
          : `نسبة مثالية ومستهدفة (تحت \u200E28%). تكاليف السكن ضمن النطاق العالمي الآمن ولا تشكل ضغطاً على ميزانيتك.`
      };
    } else if (val <= 35) {
      return {
        status: isEn ? 'PRIME' : 'جيد',
        iconStatus: <CheckCircle2 size={12} />,
        color: '#00a325',
        badgeBg: 'rgba(0, 163, 37, 0.1)',
        text: isEn
          ? `Acceptable burden (28% to 35%). Housing does not create pressure, but keep an eye on extra utility bills.`
          : `عبء مقبول ومعتدل (\u200E28% إلى \u200E35%). لا يمثل السكن ضغطاً شديداً، ولكن يفضل محاولة ترشيد النفقات الأخرى.`
      };
    } else if (val <= 45) {
      return {
        status: isEn ? 'SEVERE' : 'حرج',
        iconStatus: <AlertTriangle size={12} />,
        color: '#e59f00',
        badgeBg: 'rgba(229, 159, 0, 0.1)',
        text: isEn
          ? `Severe housing burden (35% to 45%). High rent or mortgage consumes too much income, hurting investments.`
          : `عبء سكن مرتفع ومقلق (\u200E35% إلى \u200E45%). يستهلك السكن حصة كبيرة من الدخل ويؤثر على قدرتك الاستثمارية.`
      };
    } else {
      return {
        status: isEn ? 'RISK' : 'خطر سكن',
        iconStatus: <AlertCircle size={12} />,
        color: '#d31510',
        badgeBg: 'rgba(211, 21, 16, 0.1)',
        text: isEn
          ? `Critical housing cost consuming over 45% of income. You are housing-poor; consider downscaling.`
          : `تكلفة سكن خطرة للغاية (تتجاوز \u200E45% من الدخل). تعاني من تضخم تكلفة السكن وعليك البحث عن خيار بديل.`
      };
    }
  };

  const evalDebt = (val) => {
    if (val <= 5) {
      return {
        status: isEn ? 'ELITE' : 'نخبة',
        iconStatus: <CheckCircle2 size={12} />,
        color: '#7e0095',
        badgeBg: 'rgba(126, 0, 149, 0.1)',
        text: isEn
          ? `Elite debt status. Your consumer debt drain is under 5%, leaving you highly solvent and safe.`
          : `وضع ديون ممتاز وشبه منعدم (تحت \u200E5%). تتمتع بملاءة مالية عالية جداً ومرونة كاملة لإدارة نقودك.`
      };
    } else if (val <= 10) {
      return {
        status: isEn ? 'ULTIMATE' : 'فائق',
        iconStatus: <CheckCircle2 size={12} />,
        color: '#004b87',
        badgeBg: 'rgba(0, 75, 135, 0.1)',
        text: isEn
          ? `Very low debt drain. Staying under 10% ensures consumer loans do not choke your monthly cash flow.`
          : `استنزاف ديون منخفض جداً (تحت \u200E10%). يضمن لك عدم تأثير القروض الاستهلاكية على تدفقك النقدي.`
      };
    } else if (val <= 15) {
      return {
        status: isEn ? 'PRIME' : 'جيد',
        iconStatus: <CheckCircle2 size={12} />,
        color: '#00a325',
        badgeBg: 'rgba(0, 163, 37, 0.1)',
        text: isEn
          ? `Acceptable limits. Debt drain is below the 15% global red line. Avoid any credit card balances.`
          : `حدود مقبولة وجيدة. يقل استنزاف الديون عن الحد الأقصى (\u200E15%). تجنب مراكمة أي فوائد ائتمانية.`
      };
    } else if (val <= 25) {
      return {
        status: isEn ? 'SEVERE' : 'حرج',
        iconStatus: <AlertTriangle size={12} />,
        color: '#e59f00',
        badgeBg: 'rgba(229, 159, 0, 0.1)',
        text: isEn
          ? `Critical debt drain (15% to 25%). Loan repayments are putting noticeable drag on your budget.`
          : `استنزاف حرج للديون (\u200E15% إلى \u200E25%). أقساط القروض تضغط بشكل ملموس على ميزانيتك الشهرية.`
      };
    } else {
      return {
        status: isEn ? 'RISK' : 'خطر ديون',
        iconStatus: <AlertCircle size={12} />,
        color: '#d31510',
        badgeBg: 'rgba(211, 21, 16, 0.1)',
        text: isEn
          ? `Dangerous debt level exceeding 25%. You are at extreme risk of insolvency; seek debt consolidation.`
          : `مستوى ديون استهلاكية خطير للغاية (يتخطى \u200E25%). يهدد ملاءتك المالية؛ ركز فوراً على خطة التخلص من الديون.`
      };
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginBottom: '1.5rem' }}>
      
      {/* Premium Glassmorphic Tab Switcher */}
      <div 
        className="glass-panel" 
        style={{ 
          display: 'flex', 
          gap: '0.35rem', 
          padding: '0.35rem', 
          borderRadius: 'var(--md-sys-shape-corner-medium)', 
          overflowX: 'auto',
          alignItems: 'center',
          border: '1px solid var(--glass-border)',
          background: 'rgba(255, 255, 255, 0.02)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)'
        }}
      >
        {[
          { id: 'all', label: isEn ? 'All' : 'الكل', count: 7 },
          { id: 'liquidity', label: isEn ? 'Liquidity & Safety' : 'الأمان والسيولة', count: 2 },
          { id: 'wealth', label: isEn ? 'Wealth Building' : 'بناء الثروة', count: 2 },
          { id: 'leverage', label: isEn ? 'Solvency & Debt Ratios' : 'الملاءة ونسبة الديون', count: 1 },
          { id: 'efficiency', label: isEn ? 'Cash Flow & Savings' : 'التدفق النقدي والادخار', count: 3 }
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                flex: '1 0 auto',
                padding: '0.65rem 1rem',
                borderRadius: 'var(--md-sys-shape-corner-small)',
                border: 'none',
                background: isActive ? 'var(--md-sys-color-primary-container)' : 'transparent',
                color: isActive ? 'var(--md-sys-color-on-primary-container)' : 'var(--text-secondary)',
                fontWeight: isActive ? '800' : '500',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                outline: 'none',
                whiteSpace: 'nowrap',
                fontSize: '0.85rem'
              }}
              className="interactive-card"
            >
              <span>{tab.label}</span>
              <span 
                style={{
                  fontSize: '0.7rem',
                  padding: '2px 6px',
                  borderRadius: '10px',
                  background: isActive ? 'var(--md-sys-color-primary)' : 'rgba(255, 255, 255, 0.08)',
                  color: isActive ? 'var(--md-sys-color-on-primary)' : 'var(--text-muted)',
                  fontWeight: 'bold'
                }}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Category 1: Liquidity & Safety */}
      {(activeTab === 'all' || activeTab === 'liquidity') && (
        <div 
          className="glass-panel" 
          style={{ 
            padding: '1.5rem',
            borderLeft: isEn ? '4px solid var(--accent-gold)' : '1px solid var(--glass-border)',
            borderRight: isEn ? '1px solid var(--glass-border)' : '4px solid var(--accent-gold)',
            borderTop: '1px solid var(--glass-border)',
            borderBottom: '1px solid var(--glass-border)',
            transition: 'var(--transition-smooth)'
          }}
        >
          <h3 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldCheck size={20} color="var(--accent-gold)" />
            {isEn ? 'First: Liquidity & Safety Indicators' : 'أولاً: مؤشرات الأمان والسيولة (Liquidity & Safety)'}
          </h3>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
            {renderMetric({
              title: isEn ? 'Emergency Fund Coverage' : 'مؤشر صندوق الطوارئ',
              val: efMonths,
              target: 6,
              limit: 3,
              isLowerBetter: false,
              icon: <ShieldAlert size={20} />,
              evalFn: evalEmergencyFund,
              maxVal: 12,
              isMonths: true
            })}
            
            {renderMetric({
              title: isEn ? 'Current Liquidity Ratio' : 'مؤشر السيولة السريعة',
              val: currentLiquidity,
              target: 15,
              limit: 10,
              isLowerBetter: false,
              icon: <Landmark size={20} />,
              evalFn: evalLiquidityRatio,
              maxVal: 40
            })}
          </div>
        </div>
      )}

      {/* Category 2: Wealth Building & Investments */}
      {(activeTab === 'all' || activeTab === 'wealth') && (
        <div 
          className="glass-panel" 
          style={{ 
            padding: '1.5rem',
            borderLeft: isEn ? '4px solid var(--accent-make)' : '1px solid var(--glass-border)',
            borderRight: isEn ? '1px solid var(--glass-border)' : '4px solid var(--accent-make)',
            borderTop: '1px solid var(--glass-border)',
            borderBottom: '1px solid var(--glass-border)',
            transition: 'var(--transition-smooth)'
          }}
        >
          <h3 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={20} color="var(--accent-make)" />
            {isEn ? 'Second: Wealth Building & Investment Indicators' : 'ثانياً: مؤشرات بناء الثروة والاستثمار (Wealth Building)'}
          </h3>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
            {renderMetric({
              title: isEn ? 'Investment Rate' : 'مؤشر كفاءة الاستثمار',
              tooltip: isEn ? '(Monthly Investments / Monthly Savings) - Measures how much of your savings is actually invested.' : '(الاستثمارات الشهرية ÷ الفائض الشهري) يقيس نسبة مدخراتك التي يتم استثمارها فعلياً بدلاً من تجميدها.',
              val: investRate,
              target: 70,
              limit: 50,
              isLowerBetter: false,
              icon: <PiggyBank size={20} />,
              evalFn: evalInvestmentRate,
              maxVal: 100
            })}
            
            {renderMetric({
              title: isEn ? 'Passive Income Cover' : 'مؤشر حرية الدخل السلبي',
              tooltip: isEn ? '(Passive Income / Monthly Expenses) - Measures how close you are to financial independence.' : '(الدخل السلبي ÷ المصروفات الشهرية) يوضح نسبة تغطية إيرادات استثماراتك لتكاليف معيشتك نحو الاستقلال المالي.',
              val: passiveCover,
              target: 100,
              limit: 10,
              isLowerBetter: false,
              icon: <Flame size={20} />,
              evalFn: evalPassiveCover,
              maxVal: 120
            })}
          </div>
        </div>
      )}

      {/* Category 3: Leverage & Solvency */}
      {(activeTab === 'all' || activeTab === 'leverage') && (
        <div 
          className="glass-panel" 
          style={{ 
            padding: '1.5rem',
            borderLeft: isEn ? '4px solid var(--accent-blue)' : '1px solid var(--glass-border)',
            borderRight: isEn ? '1px solid var(--glass-border)' : '4px solid var(--accent-blue)',
            borderTop: '1px solid var(--glass-border)',
            borderBottom: '1px solid var(--glass-border)',
            transition: 'var(--transition-smooth)'
          }}
        >
          <h3 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Scale size={20} color="var(--accent-blue)" />
            {isEn ? 'Third: Solvency & Debt Ratios' : 'ثالثاً: مؤشرات الملاءة المالية ونسبة الديون (Solvency & Debt Ratios)'}
          </h3>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
            {renderMetric({
              title: isEn ? 'Total Debt-to-Income (DTI)' : 'إجمالي التزامات الدخل الشامل (DTI)',
              val: totalDti,
              target: 30,
              limit: 36,
              isLowerBetter: true,
              icon: <Scale size={20} />,
              evalFn: evalTotalDti,
              maxVal: 60
            })}
          </div>
        </div>
      )}

      {/* Category 4: Operating Efficiency & Liabilities */}
      {(activeTab === 'all' || activeTab === 'efficiency') && (
        <div 
          className="glass-panel" 
          style={{ 
            padding: '1.5rem',
            borderLeft: isEn ? '4px solid var(--accent-protect)' : '1px solid var(--glass-border)',
            borderRight: isEn ? '1px solid var(--glass-border)' : '4px solid var(--accent-protect)',
            borderTop: '1px solid var(--glass-border)',
            borderBottom: '1px solid var(--glass-border)',
            transition: 'var(--transition-smooth)'
          }}
        >
          <h3 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <TrendingUp size={20} color="var(--accent-protect)" />
            {isEn ? 'Fourth: Cash Flow Efficiency & Savings' : 'رابعاً: كفاءة التدفق النقدي والادخار (Cash Flow Efficiency & Savings)'}
          </h3>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
            {renderMetric({
              title: isEn ? 'Savings Rate' : 'معدل الادخار',
              val: savRate,
              target: 20,
              limit: 10,
              isLowerBetter: false,
              icon: <TrendingUp size={20} />,
              evalFn: evalSavings,
              maxVal: 60
            })}
            
            {renderMetric({
              title: isEn ? 'Housing Burden' : 'السكن',
              val: houseRatio,
              target: 28,
              limit: 30,
              isLowerBetter: true,
              icon: <Home size={20} />,
              evalFn: evalHousing,
              maxVal: 60
            })}
            
            {renderMetric({
              title: isEn ? 'Debt Drain (DTI)' : 'الديون (DTI)',
              val: debtRatio,
              target: 10,
              limit: 15,
              isLowerBetter: true,
              icon: <CreditCard size={20} />,
              evalFn: evalDebt,
              maxVal: 40
            })}
          </div>
        </div>
      )}
      
    </div>
  );
}
