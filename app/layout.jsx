import '../src/index.css'
import '../src/terminal.css'
import { Providers } from './providers'
import AppWrapper from './AppWrapper'

import { OrganizationJsonLd } from '@/shared/ui/JsonLd'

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
    <html lang="ar" dir="rtl" className={`${notoSansArabic.variable} ${jetBrainsMono.variable}`} suppressHydrationWarning>
      <head>
        <OrganizationJsonLd />
        <link rel="preconnect" href="https://query1.finance.yahoo.com" />
      </head>
      <body suppressHydrationWarning className={notoSansArabic.className}>
        <a href="#main-content" className="skip-link">تخطَّ إلى المحتوى الرئيسي</a>
        <Providers>
          <AppWrapper>
            {children}
          </AppWrapper>
        </Providers>
      </body>
    </html>
  )
}
