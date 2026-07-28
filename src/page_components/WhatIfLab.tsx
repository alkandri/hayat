import React, { useState } from 'react';
import WhatIfSimulator from '../components/exercises/Simulator/WhatIfSimulator';
import { TaxImpactCalculator } from '../components/calculators/TaxImpactCalculator';

type LabTab = 'scenarios' | 'tax';

export default function WhatIfLab() {
  const [tab, setTab] = useState<LabTab>('scenarios');
  return (
    <div className="page what-if-lab" dir="rtl">
      <div role="tablist" className="flex gap-2 mb-4" style={{ justifyContent: 'center' }}>
        <button role="tab" aria-selected={tab === 'scenarios'}
          className={`btn ${tab === 'scenarios' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setTab('scenarios')}>سيناريوهات ماذا-لو</button>
        <button role="tab" aria-selected={tab === 'tax'}
          className={`btn ${tab === 'tax' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setTab('tax')}>حاسبة أثر الضريبة 🏦</button>
      </div>
      {tab === 'scenarios' && <WhatIfSimulator />}
      {tab === 'tax' && <TaxImpactCalculator />}
    </div>
  );
}
