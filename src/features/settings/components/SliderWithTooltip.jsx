import { useState } from 'react';

export const SliderWithTooltip = ({ min, max, value, onChange, onAfterChange, color = 'var(--accent-protect)', isEn }) => {
  const [dragging, setDragging] = useState(false);
  const isZero = value === 0 || value === null || value === undefined;
  const displayVal = isZero ? '-' : value;
  const effectiveValForPct = isZero ? min : value;
  const rawPct = ((effectiveValForPct - min) / (max - min)) * 100;
  const pct = isEn ? rawPct : 100 - rawPct;
  return (
    <div style={{ position: 'relative', paddingTop: '2rem', marginTop: '0.25rem' }}>
      <div style={{
        position: 'absolute',
        top: 0,
        left: `calc(${pct}% - 18px)`,
        background: color,
        color: '#fff',
        borderRadius: '8px',
        padding: '2px 8px',
        fontSize: '0.82rem',
        fontWeight: 'bold',
        pointerEvents: 'none',
        transition: dragging ? 'none' : 'left 0.1s ease',
        boxShadow: '0 2px 8px rgba(0,0,0,0.25)',
        whiteSpace: 'nowrap',
        zIndex: 2
      }}>
        {displayVal}
        <div style={{
          position: 'absolute',
          bottom: '-5px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: 0,
          height: 0,
          borderLeft: '5px solid transparent',
          borderRight: '5px solid transparent',
          borderTop: `5px solid ${color}`
        }} />
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={effectiveValForPct}
        onMouseDown={() => setDragging(true)}
        onMouseUp={(e) => { setDragging(false); if(onAfterChange) onAfterChange(Number(e.target.value)); }}
        onTouchStart={() => setDragging(true)}
        onTouchEnd={(e) => { setDragging(false); if(onAfterChange) onAfterChange(Number(e.target.value)); }}
        onChange={e => onChange(Number(e.target.value))}
        style={{ width: '100%', accentColor: color }}
      />
    </div>
  );
};
