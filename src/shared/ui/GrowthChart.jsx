import React from 'react';

const GrowthChart = ({ data, maxVal, children, isSideBySide = false }) => {
  const mx = maxVal || Math.max(...data.map(d => Math.max(d.total || 0, d.value1 || 0, d.value2 || 0)), 1);

  return (
    <div className="growth-chart" style={{ marginTop: '18px', background: 'var(--bg-input)', borderRadius: 'var(--radius)', padding: '18px 16px 12px', position: 'relative', overflow: 'hidden' }}>
      <div className="chart-bars" style={{ display: 'flex', alignItems: 'flex-end', gap: '3px', height: '120px', width: '100%' }}>
        {data.map((d, i) => (
          <div key={i} className="bar-wrap" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px', height: '100%', justifyContent: 'flex-end' }}>
            <div style={{ height: '100%', width: '100%', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', position: 'relative', paddingBottom: '2px', gap: isSideBySide ? '1px' : '0' }}>
              
              {isSideBySide ? (
                <>
                  <div className="bar" style={{ height: `${(d.value2 / mx) * 95}%`, background: 'var(--danger)', opacity: 0.7, width: '100%', borderRadius: '3px 3px 0 0' }}></div>
                  <div className="bar" style={{ height: `${(d.value1 / mx) * 95}%`, background: 'var(--accent-save)', width: '100%', borderRadius: '3px 3px 0 0' }}></div>
                </>
              ) : (
                <>
                  {d.invested === undefined && (
                    <div className="bar" style={{ height: `${((d.total || d.value) / mx) * 100}%`, background: d.color || 'var(--accent-make)', width: '100%', borderRadius: '3px 3px 0 0', position: 'absolute', bottom: 0 }}></div>
                  )}
                  {d.invested !== undefined && (
                    <>
                      <div className="bar" style={{ height: `${((d.invested) / mx) * 100}%`, background: 'var(--accent-protect)', opacity: 0.7, width: '100%', borderRadius: d.interest ? '0' : '3px 3px 0 0', position: 'absolute', bottom: 0 }}></div>
                      <div className="bar" style={{ height: `${((d.interest) / mx) * 100}%`, background: 'var(--accent-save)', opacity: 0.8, width: '100%', borderRadius: '3px 3px 0 0', position: 'absolute', bottom: `${((d.invested) / mx) * 100}%` }}></div>
                    </>
                  )}
                </>
              )}

            </div>
            <div className="bar-yr" style={{ fontSize: '9px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', minHeight: '12px' }}>{d.label}</div>
          </div>
        ))}
      </div>
      {children && (
        <div className="chart-legend" style={{ display: 'flex', gap: '16px', marginTop: '10px', flexWrap: 'wrap' }}>
          {children}
        </div>
      )}
    </div>
  );
};

export const LegendItem = ({ color, label }) => (
  <div className="legend-item" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--text-muted)' }}>
    <div className="legend-dot" style={{ width: '10px', height: '10px', borderRadius: '2px', background: color, flexShrink: 0 }}></div>
    {label}
  </div>
);

export default GrowthChart;
