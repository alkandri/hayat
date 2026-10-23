"use client";

export default function GlobalError({ error, reset }) {
  return (
    <html lang="ar" dir="rtl">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#141218',
          color: '#e6e0e9',
          fontFamily: 'sans-serif',
          padding: '1.5rem',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            maxWidth: '480px',
            padding: '2.5rem',
            borderRadius: '20px',
            background: '#211f26',
            border: '1px solid #ffb4ab',
          }}
        >
          <h1 style={{ fontSize: '1.5rem', marginBottom: '0.75rem' }}>
            عذراً، حدث خطأ في النظام | System Error
          </h1>
          <p style={{ color: '#cac4d0', marginBottom: '1.5rem', lineHeight: 1.6 }}>
            بياناتك المالية محفوظة محلياً بأمان. يرجى إعادة تحميل الصفحة للمتابعة.
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
            <button
              onClick={() => reset?.()}
              style={{
                padding: '0.75rem 1.5rem',
                borderRadius: '10px',
                border: 'none',
                background: '#55d6a3',
                color: '#003824',
                fontWeight: 'bold',
                cursor: 'pointer',
              }}
            >
              إعادة المحاولة / Retry
            </button>
            <button
              onClick={() => (window.location.href = '/')}
              style={{
                padding: '0.75rem 1.5rem',
                borderRadius: '10px',
                border: '1px solid #aea9b6',
                background: 'transparent',
                color: '#e6e0e9',
                fontWeight: 'bold',
                cursor: 'pointer',
              }}
            >
              الرئيسية / Home
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
