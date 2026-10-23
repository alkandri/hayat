export default async function sitemap() {
  const base = 'https://hayat.app';
  const now = new Date();
  const staticPaths = [
    '',
    '/self-assessment',
    '/what-if',
    '/advanced-valuation',
    '/income-statement',
    '/analytics',
    '/annual-tracker',
    '/balance-sheet',
    '/debt-destroyer',
    '/protection-audit',
    '/doc-organizer',
    '/bank-comparison',
    '/portfolio-journal',
    '/make-money',
    '/stock-valuations',
    '/bonds-discovery',
    '/commodities',
    '/reits-discovery',
    '/diversification',
    '/time-machine',
    '/education-planner',
    '/tax-dreams',
    '/meeting',
    '/smart-habits',
    '/make-checklist',
    '/ticker-help',
    '/advisors',
    '/offers',
    '/contact-center',
    '/help-center',
  ];

  const staticRoutes = staticPaths.map((r) => ({
    url: `${base}${r}`,
    lastModified: now,
    changeFrequency: r === '' ? 'daily' : 'weekly',
    priority: r === '' ? 1.0 : ['/self-assessment', '/income-statement', '/balance-sheet', '/debt-destroyer', '/contact-center', '/offers'].includes(r) ? 0.9 : 0.8,
  }));

  const getIndexableSymbols = async () => ['KFH', 'NBK', 'ZAIN', 'AGLTY', 'BOUBYAN', 'MABANEE'];
  const symbols = await getIndexableSymbols();
  const dynamic = symbols.map((s) => ({
    url: `${base}/valuation/${s}`,
    lastModified: now,
    changeFrequency: 'daily',
    priority: 0.7,
  }));

  return [...staticRoutes, ...dynamic];
}
