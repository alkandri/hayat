import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { formatPct, formatNum } from '../../utils/financeMath';
import { TrendingUp, Home, CreditCard, Info, Sparkles, CheckCircle2, AlertTriangle, AlertCircle, ShieldAlert, ShieldCheck, Landmark, PiggyBank, Flame, Scale } from 'lucide-react';

export default function GlobalBenchmarksWidget({ savRate, houseRatio, debtRatio, efMonths, liquid, netWorth, investRate, passiveCover, totalDti }) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';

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
    val,
    target,
    limit,
    isLowerBetter,
    icon,
    evalFn,
    maxVal = 100,
    isMonths = false
  }) => {
    if (val === null || val === undefined) return null;
    
    const { status, text, color, badgeBg, iconStatus } = evalFn(val);
    const pctFill = Math.min(100, Math.max(0, (val / maxVal) * 100));
    
    // Ticks positions in percentage on the bar
    const targetPos = (target / maxVal) * 100;
    const limitPos = (limit / maxVal) * 100;

    const formattedValue = isMonths 
      ? (isEn ? `${formatNum(val, 1)} Months` : `${formatNum(val, 1)} أشهر`)
      : formatPct(val);

    const targetText = isMonths 
      ? (isEn ? `${target} mo` : `${target} أشهر`)
      : `${target}%`;

    const limitText = isMonths 
      ? (isEn ? `${limit} mo` : `${limit} أشهر`)
      : `${limit}%`;

    return (
      <div 
        style={{ 
          background: 'var(--bg-card)', 
          border: '1px solid var(--border)', 
          borderRadius: 'var(--radius)', 
          padding: '1.25rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.75rem',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
          position: 'relative',
          transition: 'transform 0.2s ease'
        }}
      >
        {/* Metric Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', flexDirection: isEn ? 'row' : 'row-reverse' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexDirection: isEn ? 'row' : 'row-reverse' }}>
            <div style={{ color: color, display: 'flex' }}>{icon}</div>
            <span style={{ fontWeight: 'bold', fontSize: '1rem', color: 'var(--text-primary)' }}>{title}</span>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexDirection: isEn ? 'row' : 'row-reverse' }}>
            <span style={{ fontSize: '1.3rem', fontWeight: 800, fontFamily: 'var(--font-mono)', color: color, direction: 'ltr' }}>
              {formattedValue}
            </span>
            <span 
              style={{ 
                fontSize: '0.8rem', 
                fontWeight: 'bold', 
                background: badgeBg, 
                color: color, 
                padding: '0.25rem 0.6rem', 
                borderRadius: '100px', 
                display: 'flex', 
                alignItems: 'center', 
                gap: '0.25rem',
                flexDirection: isEn ? 'row' : 'row-reverse' 
              }}
            >
              {iconStatus}
              {status}
            </span>
          </div>
        </div>

        {/* Progress Bar & Markers */}
        <div style={{ position: 'relative', marginTop: '1.8rem', paddingBottom: '1.6rem' }}>
          {/* Main Bar Track */}
          <div style={{ height: '8px', background: 'rgba(255, 255, 255, 0.05)', borderRadius: '10px', overflow: 'hidden', border: '1px solid rgba(255, 255, 255, 0.02)' }}>
            <div 
              style={{ 
                height: '100%', 
                width: `${pctFill}%`, 
                background: color, 
                transition: 'width 1.5s cubic-bezier(0.4, 0, 0.2, 1)',
                borderRadius: '10px'
              }}
            />
          </div>

          {/* Tick Marks & Labels */}
          {/* Target marker - Positioned ABOVE the track to avoid overlap */}
          <div 
            style={{ 
              position: 'absolute', 
              [isEn ? 'left' : 'right']: `${targetPos}%`, 
              bottom: '4px', 
              transform: isEn ? 'translateX(-50%)' : 'translateX(50%)', 
              display: 'flex', 
              flexDirection: 'column-reverse', 
              alignItems: 'center',
              zIndex: 10
            }}
          >
            <div style={{ width: '2px', height: '10px', background: 'var(--text-muted)' }} />
            <span style={{ fontSize: '0.75rem', fontWeight: '500', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginBottom: '3px', whiteSpace: 'nowrap' }}>
              {isEn ? `Target ${targetText}` : `المستهدف ${targetText}`}
            </span>
          </div>

          {/* Limit marker - Positioned BELOW the track */}
          <div 
            style={{ 
              position: 'absolute', 
              [isEn ? 'left' : 'right']: `${limitPos}%`, 
              top: '4px', 
              transform: isEn ? 'translateX(-50%)' : 'translateX(50%)', 
              display: 'flex', 
              flexDirection: 'column', 
              alignItems: 'center',
              zIndex: 10
            }}
          >
            <div style={{ width: '2px', height: '10px', background: 'var(--danger)' }} />
            <span style={{ fontSize: '0.75rem', fontWeight: '500', color: 'var(--danger)', fontFamily: 'var(--font-mono)', marginTop: '3px', whiteSpace: 'nowrap' }}>
              {isEn ? `Limit ${limitText}` : `الحد ${limitText}`}
            </span>
          </div>
        </div>

        {/* Dynamic Evaluation Msg */}
        <div style={{ display: 'flex', gap: '0.5rem', background: 'rgba(255, 255, 255, 0.01)', border: '1px dashed rgba(255,255,255,0.05)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontSize: '0.88rem', lineHeight: 1.45, color: 'var(--text-secondary)', flexDirection: isEn ? 'row' : 'row-reverse', textAlign: isEn ? 'left' : 'right' }}>
          <Info size={15} style={{ color: color, flexShrink: 0, marginTop: '2px' }} />
          <span>{text}</span>
        </div>
      </div>
    );
  };

  // Evaluation Rules
  const evalEmergencyFund = (val) => {
    if (val >= 6) {
      return {
        status: isEn ? 'Excellent' : 'أمان ممتاز',
        iconStatus: <CheckCircle2 size={12} />,
        color: 'var(--save)',
        badgeBg: 'rgba(16, 185, 129, 0.1)',
        text: isEn 
          ? `Very strong indicator. Your emergency fund coverage exceeds 6 months of fixed expenses, giving you high financial security and protection from unexpected shocks.`
          : `مؤشر قوي جداً. تغطية صندوق الطوارئ لديك تتجاوز 6 أشهر من المصاريف الثابتة، مما يمنحك أماناً مالياً عالياً ويحميك من الصدمات المفاجئة.`
      };
    } else if (val >= 3) {
      return {
        status: isEn ? 'Acceptable' : 'أمان مقبول',
        iconStatus: <AlertTriangle size={12} />,
        color: 'var(--accent-gold)',
        badgeBg: 'rgba(230, 157, 0, 0.1)',
        text: isEn
          ? `Moderate performance. Emergency fund covers the minimum global limit (3 months) but hasn't reached the target (6 months). We recommend increasing liquid savings for extra security.`
          : `أداء معتدل. صندوق الطوارئ يغطي الحد العالمي الأدنى (3 أشهر)، لكنه لم يصل بعد للمستهدف (6 أشهر). يفضل زيادة المدخرات السائلة لزيادة الأمان.`
      };
    } else {
      return {
        status: isEn ? 'Critical Risk' : 'خطر مرتفع',
        iconStatus: <AlertCircle size={12} />,
        color: 'var(--danger)',
        badgeBg: 'rgba(239, 68, 68, 0.1)',
        text: isEn
          ? `Weak and risky indicator. Emergency fund covers less than 3 months of expenses; you need to build a financial safety buffer urgently to avoid debt during emergencies.`
          : `مؤشر ضعيف ويشكل خطورة. صندوق الطوارئ يغطي أقل من 3 أشهر من مصاريفك؛ تحتاج إلى بناء وسادة أمان مالي بشكل طارئ لتجنب الديون في الأزمات.`
      };
    }
  };

  const evalLiquidityRatio = (val) => {
    if (netWorth <= 0) {
      return {
        status: isEn ? 'Negative Wealth' : 'ثروة سالبة',
        iconStatus: <AlertCircle size={12} />,
        color: 'var(--danger)',
        badgeBg: 'rgba(239, 68, 68, 0.1)',
        text: isEn
          ? `Net worth is negative or zero. Focus on reducing debt and liabilities to start building actual net worth.`
          : `صافي ثروتك بالسالب أو صفر حالياً. ركز على التخلص من الالتزامات لبدء بناء ثروة حقيقية.`
      };
    }
    if (val >= 15 && val <= 25) {
      return {
        status: isEn ? 'Balanced' : 'سيولة متزنة',
        iconStatus: <CheckCircle2 size={12} />,
        color: 'var(--save)',
        badgeBg: 'rgba(16, 185, 129, 0.1)',
        text: isEn
          ? `Optimal ratio. Your liquid assets represent between 15% and 20% of your net worth, achieving an excellent balance between safety/liquidity and investing the rest for returns.`
          : `نسبة مثالية. أصولك السائلة تمثل بين 15% إلى 20% من ثروتك، مما يحقق التوازن الممتاز بين الأمان وسرعة الاستجابة وبين استثمار باقي الثروة لتحقيق عوائد.`
      };
    } else if (val > 25) {
      return {
        status: isEn ? 'High Cash Drag' : 'سيولة مفرطة',
        iconStatus: <AlertTriangle size={12} />,
        color: 'var(--accent-gold)',
        badgeBg: 'rgba(230, 157, 0, 0.1)',
        text: isEn
          ? `Excessive liquidity (exceeding 25%). Keeping a very high percentage of cash reduces your wealth growth due to inflation; consider investing part of the surplus.`
          : `سيولة مفرطة (تتجاوز 25%). الاحتفاظ بنسبة عالية جداً من الكاش يقلل من نمو ثروتك بسبب التضخم؛ فكر في استثمار جزء من الفائض المالي.`
      };
    } else if (val >= 10 && val < 15) {
      return {
        status: isEn ? 'Moderate' : 'مقبول',
        iconStatus: <AlertTriangle size={12} />,
        color: 'var(--accent-gold)',
        badgeBg: 'rgba(230, 157, 0, 0.1)',
        text: isEn
          ? `Moderate performance. Liquidity is acceptable and covers the minimum (10%) but is below the target (15%). Consider boosting cash slightly for safety.`
          : `أداء معتدل. السيولة مقبولة وتغطي الحد الأدنى (10%)، ولكنها تقل عن الهدف المخطط (15%). فكر في تعزيز الكاش قليلاً للأمان.`
      };
    } else {
      return {
        status: isEn ? 'Illiquid Wealth' : 'سيولة حرجة',
        iconStatus: <AlertCircle size={12} />,
        color: 'var(--danger)',
        badgeBg: 'rgba(239, 68, 68, 0.1)',
        text: isEn
          ? `Low liquidity, falling below the minimum (10%). Your wealth is tied up in non-liquid assets (like real estate or long-term investments), which could cause a cash deficit when liquidity is needed.`
          : `سيولة منخفضة وتخطي للحد الأدنى (10%). ثروتك مجمدة في أصول غير سائلة (كالعقارات أو الاستثمارات طويلة الأجل)، مما قد يسبب عجزاً نقدياً عند الحاجة للسيولة.`
      };
    }
  };

  const evalInvestmentRate = (val) => {
    if (val >= 70) {
      return {
        status: isEn ? 'High Efficiency' : 'كفاءة ممتازة',
        iconStatus: <CheckCircle2 size={12} />,
        color: 'var(--save)',
        badgeBg: 'rgba(16, 185, 129, 0.1)',
        text: isEn
          ? `Strong indicator. You are investing 70% or more of your savings, accelerating your wealth growth and fighting inflation effectively.`
          : `مؤشر قوي. تقوم باستثمار 70% أو أكثر من مدخراتك بنجاح، مما يعجل بنمو ثروتك ويحارب التضخم بفعالية.`
      };
    } else if (val >= 50) {
      return {
        status: isEn ? 'Moderate' : 'كفاءة معتدلة',
        iconStatus: <AlertTriangle size={12} />,
        color: 'var(--accent-gold)',
        badgeBg: 'rgba(230, 157, 0, 0.1)',
        text: isEn
          ? `Moderate performance. Your investment rate covers the minimum global limit (50%) but is below the target (70%). Try to increase invested amounts to maximize benefits.`
          : `أداء معتدل. استثمارك لمدخراتك يغطي الحد العالمي الأدنى (50%)، ولكنه يقل عن المستهدف (70%). حاول رفع المبالغ المستثمرة لتعظيم الفائدة.`
      };
    } else {
      return {
        status: isEn ? 'Low Investment' : 'ادخار خامل',
        iconStatus: <AlertCircle size={12} />,
        color: 'var(--danger)',
        badgeBg: 'rgba(239, 68, 68, 0.1)',
        text: isEn
          ? `Weak indicator. Less than 50% of your savings goes into investments; this means a large portion of your savings remains in cash without growing, reducing long-term wealth building efficiency.`
          : `مؤشر ضعيف. أقل من 50% من مدخراتك يذهب للاستثمار؛ هذا يعني بقاء جزء كبير من مدخراتك نقداً دون نمو، مما يقلل من كفاءة بناء ثروتك على المدى الطويل.`
      };
    }
  };

  const evalPassiveCover = (val) => {
    if (val >= 100) {
      return {
        status: isEn ? 'Financial Freedom' : 'حرية مالية تامة',
        iconStatus: <Flame size={12} className="animate-pulse" />,
        color: 'var(--save)',
        badgeBg: 'rgba(16, 185, 129, 0.1)',
        text: isEn
          ? `Complete Financial Independence! Your passive investment returns cover 100% or more of your expenses; you have achieved financial freedom and no longer need a salary.`
          : `الاستقلال المالي التام! عوائدك الاستثمارية تغطي 100% أو أكثر من مصاريفك؛ لقد حققت الحرية المالية ولم تعد بحاجة للراتب الوظيفي لتغطية حياتك.`
      };
    } else if (val >= 50) {
      return {
        status: isEn ? 'Halfway Free' : 'حرية جزئية متقدمة',
        iconStatus: <CheckCircle2 size={12} />,
        color: 'var(--accent-gold)',
        badgeBg: 'rgba(230, 157, 0, 0.1)',
        text: isEn
          ? `Advanced partial financial freedom. Your investments cover more than half of your living expenses, giving you huge flexibility and choices in your career.`
          : `حرية مالية جزئية متقدمة. استثماراتك تغطي أكثر من نصف مصاريفك المعيشية، مما يمنحك مرونة هائلة وخيارات واسعة في حياتك المهنية.`
      };
    } else if (val >= 10) {
      return {
        status: isEn ? 'Growing Cover' : 'تغطية متنامية',
        iconStatus: <AlertTriangle size={12} />,
        color: 'var(--accent-gold)',
        badgeBg: 'rgba(230, 157, 0, 0.1)',
        text: isEn
          ? `Good promising start. Your investment returns cover a portion of your expenses (between 10% and 50%). Keep growing your assets to increase the coverage.`
          : `بداية جيدة ومبشرة. عوائد استثماراتك تغطي جزءاً من مصاريفك (بين 10% إلى 50%). استمر في تنمية أصولك لزيادة نسبة التغطية.`
      };
    } else {
      return {
        status: isEn ? 'Early Stage' : 'مؤشر مبكر',
        iconStatus: <AlertCircle size={12} />,
        color: 'var(--text-muted)',
        badgeBg: 'rgba(255, 255, 255, 0.05)',
        text: isEn
          ? `Early-stage indicator. Your investment returns cover less than 10% of your expenses. Focus on building and expanding your income-generating portfolio to feel the financial impact.`
          : `مؤشر في بداياته. عوائدك الاستثمارية تغطي أقل من 10% من مصاريفك. ركز على بناء وتوسيع محفظتك الاستثمارية المدرة للدخل لتشعر بالأثر المالي.`
      };
    }
  };

  const evalTotalDti = (val) => {
    if (val <= 30) {
      return {
        status: isEn ? 'Excellent' : 'أداء ممتاز',
        iconStatus: <CheckCircle2 size={12} />,
        color: 'var(--save)',
        badgeBg: 'rgba(16, 185, 129, 0.1)',
        text: isEn
          ? `Excellent performance. Your total DTI is below the target (30%), giving you an excellent credit standing and high capacity for safe borrowing if needed.`
          : `أداء متزامن وممتاز. إجمالي التزامات دخلك الشامل تحت المستهدف (30%)، مما يمنحك تصنيفاً ائتمانياً ممتازاً وقدرة عالية على الاقتراض الآمن عند الحاجة.`
      };
    } else if (val <= 36) {
      return {
        status: isEn ? 'Acceptable' : 'تحذير خفيف',
        iconStatus: <AlertTriangle size={12} />,
        color: 'var(--accent-gold)',
        badgeBg: 'rgba(230, 157, 0, 0.1)',
        text: isEn
          ? `Light warning. Your total DTI is between 30% and 36%. You are in the yellow zone; avoid taking extra liabilities so you don't approach the bank red lines.`
          : `تحذير خفيف. إجمالي التزامات دخلك الشامل بين 30% إلى 36%. تقع في المنطقة الصفراء؛ تجنب أخذ التزامات إضافية لكي لا تقترب من الحدود الحمراء للمصارف.`
      };
    } else {
      return {
        status: isEn ? 'High Risk' : 'خطر مرتفع',
        iconStatus: <AlertCircle size={12} />,
        color: 'var(--danger)',
        badgeBg: 'rgba(239, 68, 68, 0.1)',
        text: isEn
          ? `Dangerous indicator, exceeding the global limit (36%). Your debt obligations swallow a large portion of your income; this critically increases financial risk and prevents saving.`
          : `مؤشر خطر وتخطي للحد العالمي (36%). التزاماتك تبتلع جزءاً كبيراً من دخلك؛ هذا يزيد المخاطر المالية بشكل حرج ويمنعك من الادخار والاستثمار.`
      };
    }
  };

  const evalSavings = (val) => {
    if (val >= 20) {
      return {
        status: isEn ? 'Very Strong' : 'قوي جداً',
        iconStatus: <CheckCircle2 size={12} />,
        color: 'var(--save)',
        badgeBg: 'rgba(16, 185, 129, 0.1)',
        text: isEn 
          ? `Very strong indicator. Exceeding the target (20%) and global limit (10%) provides huge financial flexibility that accelerates your path to financial independence.`
          : `مؤشر قوي جداً. تخطي المستهدف (20%) والحد العالمي (10%) يعطي مرونة مالية ضخمة تسهم في تسريع الوصول للاستقلال المالي.`
      };
    } else if (val >= 10) {
      return {
        status: isEn ? 'Moderate' : 'أداء معتدل',
        iconStatus: <AlertTriangle size={12} />,
        color: 'var(--accent-gold)',
        badgeBg: 'rgba(230, 157, 0, 0.1)',
        text: isEn
          ? `Moderate performance. You have exceeded the minimum global limit (10%), but you are still below the target (20%). Try to increase savings to enhance financial flexibility.`
          : `أداء معتدل. لقد تجاوزت الحد العالمي الأدنى (10%)، ولكنك لا تزال دون المستهدف (20%). ينصح بزيادة الادخار لتعزيز مرونتك المالية.`
      };
    } else {
      return {
        status: isEn ? 'Needs Action' : 'يحتاج اهتماماً',
        iconStatus: <AlertCircle size={12} />,
        color: 'var(--danger)',
        badgeBg: 'rgba(239, 68, 68, 0.1)',
        text: isEn
          ? `Weak indicator needing intervention. Your savings rate is below the global limit (10%) and target (20%); we recommend reviewing your expenses immediately to reduce spending.`
          : `مؤشر ضعيف ويحتاج تدخل. نسبة ادخارك تحت الحد العالمي (10%) والمستهدف (20%)؛ ينصح بمراجعة فئات مصروفاتك فوراً لتقليل الصرف وزيادة الادخار.`
      };
    }
  };

  const evalHousing = (val) => {
    if (val <= 30) {
      return {
        status: isEn ? 'Optimal' : 'مثالي',
        iconStatus: <CheckCircle2 size={12} />,
        color: 'var(--save)',
        badgeBg: 'rgba(16, 185, 129, 0.1)',
        text: isEn
          ? `Low and ideal ratio (known global rule of 28% or 30%). This means housing does not represent pressure on your income, leaving sufficient space for savings and investment.`
          : `النسبة منخفضة ومثالية (الحد العالمي المعروف بقاعدة الـ 28% أو 30%). هذا يعني أن السكن لا يمثل ضغطاً على الدخل، مما يترك مساحة كافية للادخار والاستثمار.`
      };
    } else {
      return {
        status: isEn ? 'High Burden' : 'عبء مرتفع',
        iconStatus: <AlertCircle size={12} />,
        color: 'var(--danger)',
        badgeBg: 'rgba(239, 68, 68, 0.1)',
        text: isEn
          ? `High ratio exceeding the global limit (28% or 30% rule). Housing represents pressure on your income, reducing room for savings and investment.`
          : `النسبة مرتفعة وتتخطى الحد العالمي (قاعدة الـ 28% أو 30%). السكن يمثل ضغطاً على دخلك ويقلص المساحة المتاحة للادخار والاستثمار.`
      };
    }
  };

  const evalDebt = (val) => {
    if (val <= 15) {
      return {
        status: isEn ? 'Excellent' : 'أداء ممتاز',
        iconStatus: <CheckCircle2 size={12} />,
        color: 'var(--save)',
        badgeBg: 'rgba(16, 185, 129, 0.1)',
        text: isEn
          ? `Excellent performance. Staying far from the global limit (15%) reduces financial risks and provides the monetary space needed for investment expansion.`
          : `أداء ممتاز. البقاء بعيداً عن الحد العالمي (15%) يقلل من المخاطر المالية ويوفر السياسة النقدية اللازمة للتوسع الاستثماري.`
      };
    } else {
      return {
        status: isEn ? 'High Risk' : 'مخاطر مرتفعة',
        iconStatus: <AlertCircle size={12} />,
        color: 'var(--danger)',
        badgeBg: 'rgba(239, 68, 68, 0.1)',
        text: isEn
          ? `High debt burden exceeding the global limit (15%). This increases financial risk and drains liquidity that could be directed to savings and investment.`
          : `عبء التزامات مرتفع وتخطي للحد العالمي (15%). هذا يزيد المخاطر المالية ويستنزف السيولة التي كان يمكن توجيهها للادخار والاستثمار.`
      };
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginBottom: '1.5rem' }}>
      
      {/* Category 1: Liquidity & Safety */}
      <div className="glass-panel" style={{ padding: '1.5rem' }}>
        <h3 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px', flexDirection: isEn ? 'row' : 'row-reverse' }}>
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

      {/* Category 2: Wealth Building & Investments */}
      <div className="glass-panel" style={{ padding: '1.5rem' }}>
        <h3 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px', flexDirection: isEn ? 'row' : 'row-reverse' }}>
          <Sparkles size={20} color="var(--accent-make)" />
          {isEn ? 'Second: Wealth Building & Investment Indicators' : 'ثانياً: مؤشرات بناء الثروة والاستثمار (Wealth Building)'}
        </h3>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
          {renderMetric({
            title: isEn ? 'Investment Rate' : 'مؤشر كفاءة الاستثمار',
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

      {/* Category 3: Leverage & Solvency */}
      <div className="glass-panel" style={{ padding: '1.5rem' }}>
        <h3 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px', flexDirection: isEn ? 'row' : 'row-reverse' }}>
          <Scale size={20} color="var(--accent-blue)" />
          {isEn ? 'Third: Leverage & Solvency Indicators' : 'ثالثاً: مؤشرات الملاءة المالية والديون الشاملة (Leverage & Solvency)'}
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

      {/* Category 4: Operating Efficiency & Liabilities */}
      <div className="glass-panel" style={{ padding: '1.5rem' }}>
        <h3 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px', flexDirection: isEn ? 'row' : 'row-reverse' }}>
          <TrendingUp size={20} color="var(--accent-protect)" />
          {isEn ? 'Fourth: Operational Efficiency Indicators' : 'رابعاً: مؤشرات الكفاءة والتدفق النقدي (Operational Efficiency)'}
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
            title: isEn ? 'Housing Burden' : 'عبء السكن',
            val: houseRatio,
            target: 28,
            limit: 30,
            isLowerBetter: true,
            icon: <Home size={20} />,
            evalFn: evalHousing,
            maxVal: 60
          })}
          
          {renderMetric({
            title: isEn ? 'Debt Drain (DTI)' : 'استنزاف الديون (DTI)',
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
      
    </div>
  );
}
