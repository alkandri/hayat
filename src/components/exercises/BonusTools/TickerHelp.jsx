import { useLanguage } from '../../../context/LanguageContext';
import { Globe, Lightbulb } from 'lucide-react';
const TICKER_DATA = [
  { c: "Argentina", s: ".BA", x: "Buenos Aires Stock Exchange" },
  { c: "Australia", s: ".AX", x: "Australian Stock Exchange" },
  { c: "Austria", s: ".VI", x: "Vienna Stock Exchange" },
  { c: "Belgium", s: ".BR", x: "Brussels Stocks" },
  { c: "Brazil", s: ".SA", x: "BOVESPA – Sao Paolo" },
  { c: "Canada (TSX)", s: ".TO", x: "Toronto Stock Exchange" },
  { c: "Canada (Venture)", s: ".V", x: "TSX Venture Exchange" },
  { c: "Chile", s: ".SN", x: "Santiago Stock Exchange" },
  { c: "China (Shanghai)", s: ".SS", x: "Shanghai Stock Exchange" },
  { c: "China (Shenzhen)", s: ".SZ", x: "Shenzhen Stock Exchange" },
  { c: "Denmark", s: ".CO", x: "Copenhagen Stock Exchange" },
  { c: "France (Euronext)", s: ".NX", x: "Euronext" },
  { c: "France (Paris)", s: ".PA", x: "Paris Stock Exchange" },
  { c: "Germany (XETRA)", s: ".DE", x: "XETRA Stock Exchange" },
  { c: "Germany (Frankfurt)", s: ".F", x: "Frankfurt Stock Exchange" },
  { c: "Hong Kong", s: ".HK", x: "Hong Kong Stock Exchange" },
  { c: "India (Bombay)", s: ".BO", x: "Bombay Stock Exchange" },
  { c: "Indonesia", s: ".JK", x: "Jakarta Stock Exchange" },
  { c: "Italy", s: ".MI", x: "Milan Stock Exchange" },
  { c: "Mexico", s: ".MX", x: "Mexico Stock Exchange" },
  { c: "Netherlands", s: ".AS", x: "Amsterdam Stock Exchange" },
  { c: "New Zealand", s: ".NZ", x: "New Zealand Stock Exchange" },
  { c: "Norway", s: ".OL", x: "Oslo Stock Exchange" },
  { c: "Singapore", s: ".SI", x: "Singapore Stock Exchange" },
  { c: "South Korea", s: ".KS", x: "Korea Stock Exchange" },
  { c: "Spain (Madrid)", s: ".MA", x: "Madrid Stock Exchange" },
  { c: "Sweden", s: ".ST", x: "Stockholm Stock Exchange" },
  { c: "Switzerland", s: ".SW", x: "Swiss Exchange" },
  { c: "United Kingdom", s: ".L", x: "London Stock Exchange" },
  { c: "USA", s: "None", x: "NYSE / NASDAQ (No suffix)" }
];

export default function TickerHelp() {
  const { lang } = useLanguage();
  const isEn = lang === 'en';

  return (
    <div className="center-content" style={{ paddingBottom: '4rem' }}>
      <div className="animate-fade-in-up" style={{ width: '100%', maxWidth: '900px', textAlign: isEn ? 'left' : 'right' }}>
        
        <header style={{ marginBottom: '3rem', textAlign: 'center' }}>
           <h2 style={{ fontSize: '2.5rem', color: 'var(--accent-gold)' }}>
             <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}><Globe size={36} /> {isEn ? 'Global Ticker Suffix Guide' : 'دليل ملحقات رموز البورصة الدولية'}</span>
           </h2>
           <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem', maxWidth: '800px', margin: 'auto' }}>
             {isEn 
               ? 'When searching for international stocks on Yahoo Finance, you must add the correct suffix to the ticker symbol (e.g. .TO for Toronto). Use this cheat sheet!'
               : 'عند البحث عن أسهم دولية في Yahoo Finance، يجب عليك إضافة الملحق الخاص بالدولة لرمز الشركة (مثلاً .L لبريطانيا). استخدم هذا الجدول الدليلي للبحث بشكل صحيح.'}
           </p>
        </header>

        <div className="glass-panel" style={{ padding: '2rem' }}>
           <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '1rem' }}>
             {TICKER_DATA.map((item, idx) => (
                <div key={idx} style={{ 
                  background: 'var(--bg-secondary)', 
                  padding: '1rem', 
                  borderRadius: '8px', 
                  borderLeft: isEn ? '4px solid var(--accent-gold)' : 'none',
                  borderRight: !isEn ? '4px solid var(--accent-gold)' : 'none',
                  display: 'flex', flexDirection: 'column', gap: '0.5rem'
                }}>
                   <div style={{ color: 'var(--text-primary)', fontWeight: 'bold' }}>{item.c}</div>
                   <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <code style={{ background: 'var(--bg-primary)', color: 'var(--accent-red)', padding: '0.2rem 0.6rem', borderRadius: '4px', fontWeight: 'bold' }}>
                         {item.s}
                      </code>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{item.x}</span>
                   </div>
                </div>
             ))}
           </div>
           
           <div style={{ marginTop: '2rem', padding: '1rem', background: 'rgba(59, 130, 246, 0.1)', border: '1px solid var(--accent-blue)', borderRadius: '8px', color: 'var(--text-primary)', fontSize: '0.95rem' }}>
             <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Lightbulb size={20} /> {isEn ? 'Example: To find BHP in Australia, search for "BHP.AX". To find LVMH in Paris, search for "MC.PA".' : 'مثال عملي: إذا أردت البحث عن شركة LVMH المتداولة في بورصة باريس ورمزها MC، ستقوم بكتابة MC.PA في شريط بحث ياهو.'}</span>
           </div>
        </div>

      </div>
    </div>
  );
}
