import {
  Briefcase, Receipt, TrendingUp, Calendar, CheckSquare, Scale,
  GraduationCap, Plane, FolderOpen, CalendarDays, Building2,
  ShieldCheck, NotebookText, Building, ScrollText, Droplet,
  ShoppingBasket, ClipboardList, LayoutDashboard, 
  FlaskConical, Terminal, BookOpen, Map, Circle,
  Wallet, Shield, LineChart, Target, Sparkles, Settings,
  MessageSquare, Home
} from 'lucide-react';

export const getNavItems = (t, isEn) => {
  return [
    { path: '/', title: t('exTitles.dash'), icon: LayoutDashboard },
    { path: '/what-if', title: isEn ? 'Smart What-If Lab' : 'مختبر القرارات', icon: FlaskConical },
    { path: '/terminal', title: isEn ? 'Pro Terminal' : 'منصة التداول (Pro)', icon: Terminal },
    { path: '/advanced-valuation', title: isEn ? 'DCF Valuation' : 'التقييم المتقدم للأسهم', icon: LineChart },
    { path: '/self-assessment', title: t('selfAssessment.title'), icon: ClipboardList },
    { path: '/income-statement', title: t('exTitles.e2'), icon: Receipt },
    { path: '/analytics', title: t('exTitles.e5'), icon: Wallet },
    { path: '/annual-tracker', title: t('exTitles.e14'), icon: CalendarDays },
    { path: '/balance-sheet', title: t('exTitles.e8'), icon: Scale },
    { path: '/debt-destroyer', title: isEn ? 'Debt Destroyer' : 'خطة سداد الديون', icon: Shield },
    { path: '/protection-audit', title: t('exTitles.e16'), icon: ShieldCheck },
    { path: '/doc-organizer', title: t('exTitles.e13'), icon: FolderOpen },
    { path: '/bank-comparison', title: t('exTitles.e15'), icon: Building2 },
    { path: '/make-money', title: t('exTitles.e1'), icon: Briefcase },
    { path: '/bonds-discovery', title: t('exTitles.e20'), icon: ScrollText },
    { path: '/commodities', title: t('exTitles.e21'), icon: Droplet },
    { path: '/reits-discovery', title: t('exTitles.e23'), icon: Building2 },
    { path: '/diversification', title: t('exTitles.e24'), icon: ShoppingBasket },
    { path: '/time-machine', title: isEn ? 'Time Machine' : 'المحاكي المالي المستقبلي', icon: FlaskConical },
    { path: '/education-planner', title: t('exTitles.e11'), icon: GraduationCap },
    { path: '/tax-dreams', title: t('exTitles.e12'), icon: Plane },
    { path: '/meeting', title: t('exTitles.e6'), icon: Calendar },
    { path: '/smart-habits', title: t('exTitles.e7'), icon: CheckSquare },
    { path: '/make-checklist', title: t('exTitles.e25'), icon: ClipboardList },
    { path: '/ticker-help', title: t('exTitles.bonus2'), icon: Sparkles },
    { path: '/advisors', title: isEn ? 'Advisors' : 'المستشارين', icon: Sparkles },
    { path: '/offers', title: isEn ? 'Exclusive Offers' : 'عروض حصرية', icon: Sparkles },
    { path: '/settings', title: t('exTitles.settings'), icon: Settings },
    { path: '/contact-center', title: isEn ? 'Smart Support' : 'الدعم والتواصل', icon: MessageSquare },
  ];
};
