export function OrganizationJsonLd() {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'FinancialService',
    name: 'حياة',
    url: 'https://hayat.app',
    logo: 'https://hayat.app/logo.png',
    areaServed: 'KW',
    availableLanguage: ['ar', 'en'],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}
