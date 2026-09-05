// AnalystSentimentGauge.jsx: semicircle gauge (Strong Sell → Strong Buy) driven
// by Yahoo's recommendationMean (1=Strong Buy … 5=Strong Sell). Pure SVG.
// Falls back to a friendly "US equities only" note for KWD/Crypto with no coverage.
import React from "react";
import { sentiment } from '../../utils/grades';
import { makeT } from '../../utils/i18n';

const CX = 100;
const CY = 100;
const R = 80;

// fraction 0..1 (0 = Strong Sell / left, 1 = Strong Buy / right) -> point on arc.
function polar(frac) {
  const a = Math.PI * (1 - frac); // π (left) → 0 (right)
  return [CX + R * Math.cos(a), CY - R * Math.sin(a)];
}
function arcPath(f0, f1) {
  const [x0, y0] = polar(f0);
  const [x1, y1] = polar(f1);
  return `M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${R} ${R} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
}

import { PieChart, Pie, Cell, Tooltip as RechartsTooltip } from 'recharts';

export default function AnalystSentimentGauge({ mean, lang = "en", title }) {
  const t = makeT(lang);
  const s = sentiment(mean);

  // If score doesn't exist, we fallback
  // angle logic: 
  // needle fraction 0..1 (0 = Strong Sell / left, 1 = Strong Buy / right) 
  // startAngle 180 (left), endAngle 0 (right)
  // angle = 180 - (fraction * 180)
  const needleAngle = s ? (1 - s.fraction) * 180 : 90; 

  return (
    <div className="rounded-[1.75rem] border border-slate-100 bg-white p-6 shadow-soft">
      <h3 className="mb-1 text-sm font-semibold text-slate-700">{title || t("sentimentTitle")}</h3>
      {!s ? (
        <p className="px-4 py-8 text-center text-sm text-slate-400">{t("analystUsOnly")}</p>
      ) : (
        <div className="flex flex-col items-center">
          <div style={{ width: '100%', maxWidth: '260px', margin: '0 auto', display: 'flex', justifyContent: 'center' }}>
            <PieChart width={260} height={120} aria-label={t("sentimentTitle") + ": " + t(s.labelKey)}>
              <Pie
                data={[
                  { name: t("footGaugeSell", { mean: '' }).replace('...', ''), value: 1, fill: '#fda4af' },
                  { name: t("footGaugeHold", { mean: '' }).replace('...', ''), value: 1, fill: '#fde68a' },
                  { name: t("footGaugeBuy", { mean: '' }).replace('...', ''), value: 1, fill: '#a7f3d0' }
                ]}
                cx={130}
                cy={110}
                startAngle={180}
                endAngle={0}
                innerRadius={70}
                outerRadius={100}
                paddingAngle={0}
                dataKey="value"
                stroke="none"
              >
                {[0,1,2].map((entry, index) => (
                  <Cell key={`cell-${index}`} />
                ))}
              </Pie>
              <RechartsTooltip 
                formatter={(value, name) => [null, name]}
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              />
              {/* Needle */}
              <line 
                x1="130" y1="110" x2="130" y2="20" 
                stroke={s.color} strokeWidth="3" strokeLinecap="round" 
                style={{ 
                  transition: 'transform 1.4s cubic-bezier(0.34, 1.56, 0.64, 1)', 
                  transformOrigin: '130px 110px', 
                  transform: `rotate(${needleAngle - 90}deg)` 
                }} 
              />
              <circle cx="130" cy="110" r="5" fill={s.color} />
            </PieChart>
          </div>
          <div className="-mt-3 text-center">
            <p className="text-lg font-semibold" style={{ color: s.color }}>{t(s.labelKey)}</p>
            <p className="text-xs text-slate-400">{t("mean")} {s.mean}/5</p>
          </div>
          {(() => {
            const key = mean <= 2.5 ? "footGaugeBuy" : mean <= 3.5 ? "footGaugeHold" : "footGaugeSell";
            return <p className="mt-4 w-full border-t border-slate-100 pt-3 text-center text-xs text-slate-400">{t(key, { mean: s.mean })}</p>;
          })()}
        </div>
      )}
    </div>
  );
}
