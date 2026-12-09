export default function manifest() {
  return {
    name: 'حياة | منصتك المالية الذكية',
    short_name: 'حياة',
    description: 'Hayat — personal finance and investing workspace',
    start_url: '/',
    display: 'standalone',
    background_color: '#0a0a0a',
    theme_color: '#10b981',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
  };
}
