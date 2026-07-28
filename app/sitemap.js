export default async function sitemap() {
  const base = 'https://hayat.app';
  const staticRoutes = ['', '/offers', '/contact-center', '/self-assessment', '/help-center'].map(r => ({
    url: `${base}${r}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: r === '' ? 1 : 0.8,
  }));
  
  // Mock function for Kuwaiti symbols. Will be replaced by real DB query (Payload CMS)
  const getIndexableSymbols = async () => ['KFH', 'NBK', 'ZAIN', 'AGLTY'];
  
  const symbols = await getIndexableSymbols();
  const dynamic = symbols.map(s => ({ 
    url: `${base}/valuation/${s}`, 
    changeFrequency: 'daily', 
    priority: 0.6 
  }));
  
  return [...staticRoutes, ...dynamic];
}
