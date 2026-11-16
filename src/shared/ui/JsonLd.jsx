export function OrganizationJsonLd() {
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'FinancialService',
        '@id': 'https://hayat.app/#organization',
        name: 'حياة | Hayat Financial Platform',
        url: 'https://hayat.app',
        logo: 'https://hayat.app/favicon.svg',
        description: 'منصة الإدارة المالية الشخصية الذكية: خطط، وفّر، استثمر، وحلّل ثروتك بذكاء مع دعم كامل للسوق الكويتي والخليجي.',
        areaServed: ['KW', 'SA', 'AE', 'QA', 'BH', 'OM'],
        availableLanguage: ['ar', 'en'],
        contactPoint: {
          '@type': 'ContactPoint',
          telephone: '+965-2200-4400',
          email: 'support@hayatfinance.com',
          contactType: 'customer support',
          availableLanguage: ['Arabic', 'English'],
        },
      },
      {
        '@type': 'WebSite',
        '@id': 'https://hayat.app/#website',
        url: 'https://hayat.app',
        name: 'حياة | منصتك المالية الذكية',
        inLanguage: ['ar-KW', 'en-US'],
        publisher: { '@id': 'https://hayat.app/#organization' },
      },
    ],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}
