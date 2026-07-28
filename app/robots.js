export default function robots() {
  return {
    rules: { 
      userAgent: '*', 
      allow: '/', 
      disallow: ['/api/', '/settings', '/dashboard', '/control-panel'] 
    },
    sitemap: 'https://hayat.app/sitemap.xml',
    host: 'https://hayat.app',
  };
}
