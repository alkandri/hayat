import '../src/index.css'
import '../src/terminal.css'
import { Providers } from './providers'
import AppWrapper from './AppWrapper'

import { OrganizationJsonLd } from '@/shared/ui/JsonLd'
import GoogleAnalytics from '@/shared/ui/GoogleAnalytics'

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5, // allows zooming up to 5x (A11y best practice)
  userScalable: true,
}

export const metadata = {
  metadataBase: new URL('https://hayat.app'),
  title: { default: 'حياة | منصتك المالية الذكية', template: '%s | حياة' },
  description: 'حياة: منصة الإدارة المالية الشخصية: خطط، وفّر، استثمر، وحلّل ثروتك بذكاء. دعم كامل للسوق الكويتي.',
  applicationName: 'حياة',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'ar_KW',
    siteName: 'حياة',
    title: 'حياة | منصتك المالية الذكية',
    description: 'خطط، وفّر، استثمر، وحلّل ثروتك بذكاء.',
    images: [{ url: '/og/default.png', width: 1200, height: 630, alt: 'حياة' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'حياة',
    description: 'منصتك المالية الذكية',
    images: ['/og/default.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
    },
  },
  icons: { icon: '/favicon.svg', apple: '/apple-touch-icon.png' },
  manifest: '/manifest.webmanifest',
  keywords: ['حياة', 'إدارة مالية', 'ميزانية شخصية', 'استثمار', 'الكويت', 'سداد الديون', 'صافي الثروة', 'Hayat Finance'],
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || 'hayat-google-site-verification',
  },
};

import { Noto_Sans_Arabic, JetBrains_Mono } from 'next/font/google'

const notoSansArabic = Noto_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  display: 'swap',
  variable: '--font-noto',
})

const jetBrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-jetbrains',
})

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl" data-theme="light" className={`${notoSansArabic.variable} ${jetBrainsMono.variable}`} suppressHydrationWarning>
      <head>
        <OrganizationJsonLd />
        <link rel="preconnect" href="https://query1.finance.yahoo.com" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  if (typeof window !== 'undefined' && window.localStorage) {
                    var rawTheme = window.localStorage.getItem('finance_app_theme');
                    var cleanTheme = rawTheme ? rawTheme.replace(/['"]/g, '').trim() : 'light';
                    document.documentElement.setAttribute('data-theme', cleanTheme || 'light');
                  }
                  // Synchronously purge legacy keys and seeded privileged accounts
                  if (typeof window !== 'undefined' && window.localStorage) {
                    window.localStorage.removeItem('finance_app_credentials');
                    window.localStorage.removeItem('finance_app_admin_key');
                    var privNames = ['s1234', 'm1234', 'e1234'];
                    for (var p = 0; p < privNames.length; p++) {
                      var pn = privNames[p];
                      window.localStorage.removeItem('finance_app_data_' + pn);
                      window.localStorage.removeItem('hayat_finance_store_' + pn);
                      window.localStorage.removeItem('finance_app_navMode_' + pn);
                    }
                    var usersStr = window.localStorage.getItem('finance_app_users_list');
                    if (usersStr) {
                      var parsed = JSON.parse(usersStr);
                      if (Array.isArray(parsed)) {
                        var filtered = parsed.filter(function(u) {
                          if (!u) return false;
                          var n = (u.name || '').trim().toLowerCase();
                          var em = (u.email || '').trim().toLowerCase();
                          if (privNames.indexOf(n) !== -1) return false;
                          if (em.indexOf('@financeos.com') !== -1) return false;
                          return true;
                        });
                        if (filtered.length !== parsed.length) {
                          window.localStorage.setItem('finance_app_users_list', JSON.stringify(filtered));
                        }
                      }
                    }
                    var currStr = window.localStorage.getItem('finance_app_current_user');
                    if (currStr) {
                      var curr = JSON.parse(currStr);
                      if (curr) {
                        var cn = (curr.name || '').trim().toLowerCase();
                        var cem = (curr.email || '').trim().toLowerCase();
                        if (privNames.indexOf(cn) !== -1 || cem.indexOf('@financeos.com') !== -1) {
                          window.localStorage.removeItem('finance_app_current_user');
                        }
                      }
                    }
                  }

                  var h = window.location.hash;
                  if (h && h.length > 1 && h !== '#main-content' && h.indexOf('#main-content') !== 0) {
                    var clean = h.replace(/^#\\/?/, '/');
                    var base = clean.split('?')[0].split('#')[0];
                    var routes = [
                      '/debt-destroyer', '/income-statement', '/balance-sheet', '/annual-tracker',
                      '/analytics', '/terminal', '/what-if', '/advanced-valuation', '/self-assessment',
                      '/settings', '/help-center', '/contact-center', '/make-money', '/portfolio-journal',
                      '/protection-audit', '/doc-organizer', '/bank-comparison', '/stock-valuations',
                      '/bonds-discovery', '/commodities', '/reits-discovery', '/diversification',
                      '/time-machine', '/education-planner', '/tax-dreams', '/meeting', '/smart-habits',
                      '/make-checklist', '/ticker-help', '/advisors', '/offers', '/control-panel', '/valuation', '/stock-valuation'
                    ];
                    for (var i = 0; i < routes.length; i++) {
                      if (base === routes[i] || base.indexOf(routes[i] + '/') === 0) {
                        try {
                          if (!window.localStorage || !window.localStorage.getItem('finance_app_current_user')) {
                            sessionStorage.setItem('hayat_redirect_target', clean);
                          } else {
                            sessionStorage.removeItem('hayat_redirect_target');
                          }
                        } catch(e) {}
                        if (window.location.pathname !== base) {
                          window.location.replace(clean);
                        } else {
                          window.history.replaceState(null, '', clean);
                        }
                        break;
                      }
                    }
                  }
                } catch (e) {}
              })();
            `
          }}
        />
      </head>
      <body suppressHydrationWarning className={notoSansArabic.className}>
        <GoogleAnalytics />
        <Providers>
          <AppWrapper>
            {children}
          </AppWrapper>
        </Providers>
      </body>
    </html>
  )
}
