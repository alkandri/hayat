import { useState } from 'react';
import Ex1CoffeeInteractive from './Ex1CoffeeInteractive';
import Ex1LandCruiserInteractive from './Ex1LandCruiserInteractive';

export default function Ex1Tabs() {
  const [activeTab, setActiveTab] = useState(1);

  // Temporary dummy renderer for tabs not built yet
  const renderTabContent = () => {
    switch(activeTab) {
      case 1: return <Ex1CoffeeInteractive />;
      case 2: return <Ex1LandCruiserInteractive />;
      case 3: return <div className="glass-panel" style={{padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)'}}><h3>سؤال 1: الهدف المالي</h3><p>جاري برمجة المحتوى التفاعلي...</p></div>;
      default: return null;
    }
  };

  return (
    <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '900px', margin: '0 auto' }}>
      
      {/* Tab Navigation */}
      <div style={{ 
        display: 'flex', gap: '0.5rem', marginBottom: '2rem', 
        overflowX: 'auto', paddingBottom: '0.5rem',
        borderBottom: '1px solid var(--glass-border)'
       }}>
         {[
           { id: 1, label: 'مثال 1: القهوة اليومية' },
           { id: 2, label: 'مثال 2: السيارة الفارهة' },
           { id: 3, label: 'سؤال 1: الهدف المالي' },
           // the rest of the 16 can be mapped here later
         ].map(tab => (
           <button
             key={tab.id}
             onClick={() => setActiveTab(tab.id)}
             style={{
               background: activeTab === tab.id ? 'var(--accent-green)' : 'transparent',
               color: activeTab === tab.id ? 'var(--text-on-save)' : 'var(--text-primary)',
               border: '1px solid',
               borderColor: activeTab === tab.id ? 'var(--accent-green)' : 'var(--glass-border)',
               padding: '0.75rem 1.5rem',
               borderRadius: '8px',
               cursor: 'pointer',
               whiteSpace: 'nowrap',
               transition: 'all 0.2s',
               fontWeight: activeTab === tab.id ? '600' : '400'
             }}
           >
             {tab.label}
           </button>
         ))}
      </div>

      {/* Content Area */}
      <div>
        {renderTabContent()}
      </div>

    </div>
  );
}
