"use client";

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import Script from 'next/script';

const ROUTE_SEO_MAP = {
  '/': {
    title: 'حياة | منصتك المالية الذكية - لوحة التحكم الرئيسية',
    description: 'حياة: منصة الإدارة المالية الشخصية الذكية. تابع صافي ثروتك، معدل الادخار، ومؤشرات الصحة المالية في مكان واحد.',
  },
  '/self-assessment': {
    title: 'التقييم الذاتي المالي | حياة',
    description: 'قيّم صحتك المالية وعاداتك الادخارية والاستثمارية بدقة عبر أداة التقييم الذاتي في منصة حياة.',
  },
  '/what-if': {
    title: 'مختبر القرارات والمحاكي المالي | حياة',
    description: 'حاكي قراراتك المالية المستقبلية واختبر تأثيرها على ثروتك وتدفقاتك النقدية قبل اتخاذها.',
  },
  '/advanced-valuation': {
    title: 'التقييم المتقدم للأسهم (DCF) | حياة',
    description: 'حلل الأسهم واحسب القيمة العادلة والتدفقات النقدية المخصومة بدعم كامل لبورصة الكويت والأسواق العالمية.',
  },
  '/income-statement': {
    title: 'قائمة الدخل والمصروفات | حياة',
    description: 'تتبع دخلك الشهري ونفقاتك التفصيلية واحسب فائض التدفق النقدي ومعدل الادخار بدقة.',
  },
  '/analytics': {
    title: 'تحليلات المصروفات والادخار | حياة',
    description: 'رسوم بيانية وتحليلات ذكية لتوزيع مصروفاتك وفرص الترشيد وزيادة الادخار الشهري.',
  },
  '/annual-tracker': {
    title: 'المتتبع السنوي للميزانية | حياة',
    description: 'راقب أداءك المالي على مدار 12 شهراً وقارن دخل ومصروفات كل شهر لتحقيق أهدافك السنوية.',
  },
  '/balance-sheet': {
    title: 'الميزانية العمومية وصافي الثروة | حياة',
    description: 'احسب صافي ثروتك من خلال حصر كافة الأصول العقارية والاستثمارية والنقدية مقابل الالتزامات.',
  },
  '/debt-destroyer': {
    title: 'خطة سداد الديون (مُدمّر الديون) | حياة',
    description: 'تخلص من القروض والالتزامات بأسرع وقت باستخدام استراتيجية كرة الثلج أو الانهيار الجليدي.',
  },
  '/protection-audit': {
    title: 'تدقيق الحماية وصندوق الطوارئ | حياة',
    description: 'تأكد من كفاية صندوق الطوارئ والتغطية التأمينية لحماية عائلتك وأصولك من المخاطر.',
  },
  '/doc-organizer': {
    title: 'منظم الوثائق والمستندات المالية | حياة',
    description: 'نظّم جميع وثائقك وعقودك ومستنداتك المالية والقانونية المهمة في قائمة مرجعية آمنة.',
  },
  '/bank-comparison': {
    title: 'مقارنة البنوك والحسابات | حياة',
    description: 'قارن بين عوائد الحسابات البنكية والودائع والمزايا لاختيار البنك الأنسب لأموالك.',
  },
  '/portfolio-journal': {
    title: 'دفتر المحفظة الاستثمارية | حياة',
    description: 'سجّل صفقاتك وأصولك الاستثمارية وتابع عوائد محفظتك وتوزيعها القطاعي.',
  },
  '/make-money': {
    title: 'تنمية الدخل ومصادر الثروة | حياة',
    description: 'اكتشف وطوّر مصادر دخل إضافية واستثمارية لتسريع الوصول إلى الحرية المالية.',
  },
  '/stock-valuations': {
    title: 'تقييم الأسهم والشركات | حياة',
    description: 'أدوات عملية لتقييم الأسهم ومكررات الربحية والعائد على حقوق المساهمين.',
  },
  '/bonds-discovery': {
    title: 'استكشاف السندات والصكوك | حياة',
    description: 'تعرف على أدوات الدخل الثابت والصكوك والسندات وكيفية حساب عوائدها.',
  },
  '/commodities': {
    title: 'السلع والذهب والمعادن الثمينة | حياة',
    description: 'تحليل الاستثمار في الذهب والسلع للتحوط ضد التضخم وتنويع المحفظة.',
  },
  '/reits-discovery': {
    title: 'صناديق الريت والعقار المدر للدخل | حياة',
    description: 'استكشف صناديق الاستثمار العقاري المتداولة (REITs) والعوائد الإيجارية.',
  },
  '/diversification': {
    title: 'رادار توزيع الأصول والتنويع | حياة',
    description: 'طابق توزيع أصولك الحالية مع مستوى تحمل المخاطر وأهدافك الاستثمارية.',
  },
  '/time-machine': {
    title: 'آلة الزمن والفائدة المركبة | حياة',
    description: 'احسب القيمة المستقبلية لاستثماراتك ومدخراتك بقوة العائد التراكمي عبر السنين.',
  },
  '/education-planner': {
    title: 'مخطط التعليم الجامعي للأبناء | حياة',
    description: 'خطط مبكراً لتكاليف الدراسة الجامعية لأبنائك واحسب الادخار الشهري المطلوب.',
  },
  '/tax-dreams': {
    title: 'تخطيط الأهداف الكبرى والأحلام | حياة',
    description: 'حول أحلامك وأهدافك المالية الكبرى إلى خطة ادخار زمنية قابلة للتنفيذ.',
  },
  '/meeting': {
    title: 'الاجتماع المالي العائلي | حياة',
    description: 'جدول أعمال منظم لإدارة الاجتماعات المالية العائلية ومشاركة الأهداف بانسجام.',
  },
  '/smart-habits': {
    title: 'العادات المالية الذكية | حياة',
    description: 'ابنِ عادات مالية يومية وشهرية مستدامة تعزز انضباطك المالي.',
  },
  '/make-checklist': {
    title: 'قائمة المهام المالية الشاملة | حياة',
    description: 'قائمة مراجعة متكاملة لخطوات الاستقلال المالي وترتيب الأولويات.',
  },
  '/ticker-help': {
    title: 'دليل رموز الأسهم والبورصات | حياة',
    description: 'ابحث عن رموز الأسهم في بورصة الكويت والأسواق الخليجية والعالمية.',
  },
  '/advisors': {
    title: 'سوق المستشارين الماليين المعتمدين | حياة',
    description: 'تواصل مع نخبة من المستشارين الماليين المعتمدين لمراجعة خطتك الاستثمارية.',
  },
  '/offers': {
    title: 'العروض المالية الحصرية | حياة',
    description: 'استفد من أفضل العروض والمنتجات المالية والتمويلية المختارة لأعضاء منصة حياة.',
  },
  '/contact-center': {
    title: 'مركز التواصل والدعم الذكي | حياة',
    description: 'تواصل مع فريق دعم منصة حياة عبر التذاكر المباشرة، واتساب، البريد الإلكتروني، أو احجز استشارة 1:1.',
  },
  '/help-center': {
    title: 'مركز المساعدة والقاموس المالي | حياة',
    description: 'دليل شامل لاستخدام المنصة مع شرح مبسط لأهم المصطلحات والمؤشرات المالية.',
  },
  '/settings': {
    title: 'الإعدادات والملف الشخصي | حياة',
    description: 'إدارة بياناتك الشخصية، العملة، النسخ الاحتياطي، وإعدادات الأمان والخصوصية.',
  },
};

export function trackAnalyticsEvent(eventName, params = {}) {
  if (typeof window === 'undefined') return;
  try {
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, params);
    } else if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push({ event: eventName, ...params });
    }
  } catch (e) {
    // Ignore telemetry errors
  }
}

export default function GoogleAnalytics({ measurementId }) {
  const pathname = usePathname() || '/';
  const gaId = measurementId || process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || '';

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Ensure dataLayer and gtag queue exist for Analytics & Tag Manager
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== 'function') {
      window.gtag = function gtag() {
        window.dataLayer.push(arguments);
      };
      window.gtag('js', new Date());
    }

    // Dynamic SEO synchronization on route navigation
    const seo = ROUTE_SEO_MAP[pathname] || (pathname.startsWith('/valuation/')
      ? {
          title: `تقييم سهم ${pathname.split('/')[2]?.toUpperCase() || ''} | حياة`,
          description: `التحليل المالي المتقدم والقيمة العادلة لسهم ${pathname.split('/')[2]?.toUpperCase() || ''} على منصة حياة.`,
        }
      : {
          title: 'حياة | منصتك المالية الذكية',
          description: 'حياة: منصة الإدارة المالية الشخصية: خطط، وفّر، استثمر، وحلّل ثروتك بذكاء.',
        });

    if (seo.title) {
      document.title = seo.title;
    }

    let descTag = document.querySelector('meta[name="description"]');
    if (!descTag) {
      descTag = document.createElement('meta');
      descTag.setAttribute('name', 'description');
      document.head.appendChild(descTag);
    }
    if (seo.description) {
      descTag.setAttribute('content', seo.description);
    }

    let canonicalTag = document.querySelector('link[rel="canonical"]');
    if (!canonicalTag) {
      canonicalTag = document.createElement('link');
      canonicalTag.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalTag);
    }
    canonicalTag.setAttribute('href', `https://hayat.app${pathname === '/' ? '' : pathname}`);

    // Record page_view in Google Analytics
    window.gtag('event', 'page_view', {
      page_title: seo.title,
      page_path: pathname,
      page_location: window.location.href,
      send_to: gaId || undefined,
    });
  }, [pathname, gaId]);

  if (!gaId) return null;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
        strategy="afterInteractive"
      />
      <Script id="google-analytics-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${gaId}', {
            page_path: window.location.pathname,
            anonymize_ip: true,
            cookie_flags: 'SameSite=None;Secure'
          });
        `}
      </Script>
    </>
  );
}
