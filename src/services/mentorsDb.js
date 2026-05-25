export const getCategorizedMentors = (isEn) => [
  {
    category: isEn ? "Regional Experts" : "خبراء الاقتصاد الخليجي والعربي (Regional Experts)",
    categoryId: 'regional',
    mentors: [
      {
        id: 'jassem_al_sadoun',
        name: isEn ? 'Jassem Al-Sadoun' : 'جاسم السعدون',
        desc: isEn ? 'Kuwaiti economist, head of Al-Shall Economic Consultants.' : 'خبير اقتصادي كويتي ورئيس مكتب الشال للاستشارات الاقتصادية.',
        tips: [
          { id: 1, tip: isEn ? 'Our economy is sensitive to geopolitics and oil; do not make decisions on short-term reactions.' : 'اقتصادنا حساس للتطورات الجيوسياسية وأسعار النفط؛ لا تبنِ قراراتك على ردود فعل قصيرة المدى.', action: isEn ? 'I will build a globally diversified portfolio to hedge regional oil exposure.' : 'سأحرص على تنويع محفظتي عالمياً لتقليل اعتمادي الكامل على تقلبات النفط الإقليمية.' },
          { id: 2, tip: isEn ? 'Single source of income (salary) is a risk.' : 'الاعتماد على الراتب كالمصدر الوحيد للدخل هو مجازفة حقيقية للمستقبل.', action: isEn ? 'I will start producing a second income.' : 'سأبدأ بتأسيس محفظة أصول تدر عائداً ثانياً مستقلاً.' },
          { id: 3, tip: isEn ? 'Consumer debt is the silent enemy of wealth in welfare states.' : 'احترس من الاقتراض الاستهلاكي، فهو العدو الصامت للثروة في مجتمع الرفاهية.', action: isEn ? 'I will avoid personal consumption loans.' : 'سأتجنب القروض الشخصية الاستهلاكية وأقصر الاقتراض على الأصول الإنتاجية.' },
          { id: 4, tip: isEn ? 'True wealth is built during crises when asset prices fall.' : 'الوهم يُصنع في الانتعاش، بينما تصنع الثروات الحقيقية في الأزمات.', action: isEn ? 'I will hold cash reserves to hunt opportunities in downturns.' : 'سأحتفظ بنسبة سيولة لاقتناص الفرص الاستثمارية عندما تمر الأسواق بتراجع.' },
          { id: 5, tip: isEn ? 'Rely on fundamental data and transparent reports, not speculative trends.' : 'اعتمد دائماً على البيانات الأساسية والتقارير الشفافة وتجنب الشائعات المضاربية.', action: isEn ? 'I will audit investment platforms and review corporate reports.' : 'سأتحقق من البيانات المالية الرسمية للشركات قبل شراء أسهمها.' }
        ]
      },
      {
        id: 'ali_al_habshi',
        name: isEn ? 'Ali Al-Habshi' : 'علي الحبشي',
        desc: isEn ? 'Financial consultant and personal wealth planner.' : 'مستشار مالي ومخطط ثروات شخصية.',
        tips: [
          { id: 1, tip: isEn ? 'Pay yourself first by automating 20% savings on day one.' : 'ادفع لنفسك أولاً عن طريق أتمتة ادخار 20% فور استلام راتبك.', action: isEn ? 'I will set up automatic savings transfers.' : 'سأقوم بجدولة استقطاع تلقائي لمدخراتي في بداية الشهر.' },
          { id: 2, tip: isEn ? 'Track every single penny; cash flow leaks destroy budgets.' : 'تتبع كل مصروفاتك؛ التسريبات الصغيرة في التدفق النقدي تدمر الموازنة.', action: isEn ? 'I will log daily expenses to identify leaks.' : 'سأستخدم كشف الحسابات لتصنيف وتسجيل المصاريف اليومية وتحديد الهدر.' },
          { id: 3, tip: isEn ? 'Build an emergency fund before starting any stock investment.' : 'قم بتأسيس صندوق طوارئ يغطي 6 أشهر قبل الدخول في سوق الأسهم.', action: isEn ? 'I will fund my emergency buffer first.' : 'سأعطي أولوية قصوى لتمويل صندوق الطوارئ قبل البدء بالاستثمار.' },
          { id: 4, tip: isEn ? 'Avoid lifestyle inflation when your salary increases.' : 'تجنب تضخم نمط الحياة مع كل زيادة في دخلك الشهري.', action: isEn ? 'I will route 80% of any new raise to investment.' : 'سأقوم بتوجيه أغلبية أي علاوة أو زيادة في الدخل مباشرة للمحفظة الاستثمارية.' },
          { id: 5, tip: isEn ? 'Keep investment strategies simple; index funds are your best ally.' : 'حافظ على بساطة الاستثمار؛ صناديق المؤشرات هي حليفك الأكبر.', action: isEn ? 'I will invest in low-cost index funds.' : 'سأركز على شراء صناديق المؤشرات لسهولة متابعتها وتكلفتها المنخفضة.' }
        ]
      },
      {
        id: 'salah_al_hasawi',
        name: isEn ? 'Salah Al-Hasawi' : 'صلاح الحساوي',
        desc: isEn ? 'Investment consultant and business developer.' : 'مستشار استثماري ومطور أعمال كويتي.',
        tips: [
          { id: 1, tip: isEn ? 'Active business development yields higher returns than passive saving.' : 'تطوير الأعمال النشط يدر عوائد أعلى بكثير من مجرد الادخار السلبي.', action: isEn ? 'I will dedicate time to build a side project or business.' : 'سأخصص جزءاً من وقتي لتطوير مشروع جانبي أو مهارة قابلة للبيع.' },
          { id: 2, tip: isEn ? 'Invest in income-generating real estate for long-term stability.' : 'العقار المدر للدخل هو عمود الاستقرار المالي على المدى الطويل.', action: isEn ? 'I will save for real estate deposits or buy REITs.' : 'سأخطط للاستثمار في الصناديق العقارية المتداولة (REITs) كبداية.' },
          { id: 3, tip: isEn ? 'Calculate your investment risk-to-reward ratio meticulously.' : 'احسب دائماً نسبة العائد إلى المخاطرة بشكل دقيق قبل الدخول في شراكات.', action: isEn ? 'I will request detailed business plans for new ventures.' : 'سأطلب دراسة جدوى مفصلة قبل إقراض أو مشاركة أي مشروع.' },
          { id: 4, tip: isEn ? 'Maintain a strong network; relations create investment deals.' : 'العلاقات المهنية القوية هي التي تجلب أفضل الفرص والصفقات الاستثمارية.', action: isEn ? 'I will attend regional industry events.' : 'سأعمل على التواجد في مجتمعات المستثمرين ورواد الأعمال لبناء شبكتي.' },
          { id: 5, tip: isEn ? 'Protect your capital first, and focus on growth second.' : 'احمِ رأس مالك أولاً، ثم ابحث عن مضاعفة الأرباح ثانياً.', action: isEn ? 'I will secure principal capital guarantees where possible.' : 'سأتجنب المشاريع شديدة الغموض التي تهدد بضياع كامل رأس المال.' }
        ]
      },
      {
        id: 'mohamed_el_erian',
        name: isEn ? 'Dr. Mohamed El-Erian' : 'د. محمد العريان',
        desc: isEn ? 'Global economist, financial advisor to international institutions.' : 'خبير اقتصادي عالمي، ومستشار مالي لمؤسسات دولية.',
        tips: [
          { id: 1, tip: isEn ? 'Hold sufficient liquidity to withstand unexpected economic shocks.' : 'الاحتفاظ بالسيولة الكافية يمنحك مرونة لتجاوز الصدمات الاقتصادية المفاجئة.', action: isEn ? 'I will maintain an enhanced cash buffer.' : 'سأبقي جزءاً من ثروتي في أصول عالية السيولة للتحوط من تقلبات السوق.' },
          { id: 2, tip: isEn ? 'Understand central bank actions; they direct global asset prices.' : 'تتبع قرارات البنوك المركزية؛ فهي المحرك الأساسي لأسعار الأصول.', action: isEn ? 'I will follow interest rate trends.' : 'سأتابع سياسات أسعار الفائدة لضبط توزيع محفظتي بين السندات والأسهم.' },
          { id: 3, tip: isEn ? 'Traditional 60/40 portfolios are no longer enough; diversify globally.' : 'المحفظة التقليدية (60/40) لم تعد كافية؛ ابحث عن أصول متنوعة جغرافياً.', action: isEn ? 'I will allocate assets to international markets.' : 'سأقوم بإدخال صناديق أسهم عالمية وأصول بديلة لتقليل المخاطر المحلية.' },
          { id: 4, tip: isEn ? 'Beware of liquidity illusions in financial products during booms.' : 'احذر من وهم السيولة في المنتجات المالية المعقدة أثناء فترات الانتعاش.', action: isEn ? 'I will read redemption rules of my investments.' : 'سأتجنب الصناديق التي تمنع تسييل الأصول أو تفرض شروطاً صعبة لبيعها.' },
          { id: 5, tip: isEn ? 'Prepare for multiple economic scenarios rather than betting on one.' : 'استعد لسيناريوهات اقتصادية متعددة بدلاً من المراهنة على مسار واحد.', action: isEn ? 'I will stress-test my budget against job loss or high inflation.' : 'سأقوم بمحاكاة ميزانيتي في سيناريو ارتفاع التضخم أو انقطاع الدخل.' }
        ]
      },
      {
        id: 'talal_al_ajmi',
        name: isEn ? 'Talal Al-Ajmi' : 'طلال العجمي',
        desc: isEn ? 'Entrepreneur and founder of financial trading platforms in the Gulf.' : 'رائد أعمال ومؤسس منصات تداول مالي في الخليج.',
        tips: [
          { id: 1, tip: isEn ? 'Financial literacy must precede actual financial trading.' : 'الثقافة المالية والتعلم يجب أن يسبقا البدء في التداول الفعلي.', action: isEn ? 'I will practice on demo accounts before trading.' : 'سأستخدم الحسابات التجريبية للتعلم وفهم حركات الأسواق دون خسارة مالية.' },
          { id: 2, tip: isEn ? 'Never trade using leverage; it amplifies both profits and losses.' : 'تجنب التداول باستخدام الرافعة المالية، فهي تضاعف الخسائر بسرعة فائقة.', action: isEn ? 'I will avoid margin trading and leverage.' : 'سأتجنب تماماً استخدام التسهيلات المالية أو المارجن في تداولاتي.' },
          { id: 3, tip: isEn ? 'Set strict stop-loss orders to limit capital damage.' : 'ضع دائماً أوامر جني أرباح ووقف خسارة صارمة لحماية رأس مالك.', action: isEn ? 'I will enforce stop-loss levels.' : 'سأحدد سلفاً النقطة التي سأخرج بها من الصفقة في حال تراجع السعر.' },
          { id: 4, tip: isEn ? 'Manage emotions; fear and greed are the main reasons for trading losses.' : 'سيطر على مشاعرك؛ الخوف والجشع هما السببان الرئيسيان للخسارة.', action: isEn ? 'I will follow a systematic trading plan.' : 'سأكتب قواعد واضحة لعمليات البيع والشراء ولن أتداول بناءً على العاطفة.' },
          { id: 5, tip: isEn ? 'Diversify your trading portfolio across currencies, commodities, and stocks.' : 'نوع محفظتك النشطة بين العملات، السلع، والأسهم لتفادي الكوارث.', action: isEn ? 'I will split active capital across multiple sectors.' : 'سأقسم رأس المال النشط على فئات أصول مختلفة لتقليل المخاطر الفردية.' }
        ]
      },
      {
        id: 'abdullah_al_fozan',
        name: isEn ? 'Abdullah Al-Fozan' : 'عبد الله الفوزان',
        desc: isEn ? 'Corporate governance and asset management expert.' : 'مخطط مالي وخبير في حوكمة الشركات وإدارة الأصول.',
        tips: [
          { id: 1, tip: isEn ? 'Governance is key; only invest in businesses with transparent boards.' : 'الحوكمة هي الأساس؛ استثمر فقط في الشركات ذات مجالس الإدارة الشفافة.', action: isEn ? 'I will check company compliance and audit reports.' : 'سأراجع تقارير الحوكمة السنوية للشركات للتأكد من نزاهة الإدارة.' },
          { id: 2, tip: isEn ? 'Institutional-grade investment requires long-term commitment.' : 'الاستثمار المؤسسي الفعال يتطلب التزاماً طويل الأجل بالاستراتيجية.', action: isEn ? 'I will commit to a 5-year investment plan.' : 'سألتزم بخطتي الاستثمارية لخمس سنوات على الأقل دون تعديل عشوائي.' },
          { id: 3, tip: isEn ? 'Meticulously analyze corporate debt levels before buying shares.' : 'حلل مستويات ديون الشركات بدقة؛ الرافعة العالية تسبب الإفلاس.', action: isEn ? 'I will check debt-to-equity ratios of target stocks.' : 'سأتحقق من نسبة ديون الشركات مقارنة بحقوق ملكيتها قبل الشراء.' },
          { id: 4, tip: isEn ? 'Asset management is about balancing risk, returns, and compliance.' : 'إدارة الأصول تدور حول التوازن بين المخاطر والعوائد والامتثال.', action: isEn ? 'I will balance my asset distribution quarterly.' : 'سأقوم بمراجعة وتعديل توزيع أصولي كل ثلاثة أشهر للتأكد من سلامتها.' },
          { id: 5, tip: isEn ? 'Continuous learning and reading reports builds true market edge.' : 'التعلم المستمر وقراءة التقارير هو ما يبني أفضليتك في السوق.', action: isEn ? 'I will read quarterly earnings summaries.' : 'سأخصص وقتاً لقراءة ملخصات الأرباح الربع سنوية للشركات القيادية.' }
        ]
      },
      {
        id: 'fahad_bin_jumaah',
        name: isEn ? 'Dr. Fahad bin Jumaah' : 'د. فهد بن جمعة',
        desc: isEn ? 'Economist, writer, and oil market analyst.' : 'كاتب ومحلل اقتصادي متخصص في الأسواق والنفط.',
        tips: [
          { id: 1, tip: isEn ? 'Oil price cycles drive regional economies; adjust savings accordingly.' : 'دورات النفط تقود اقتصاد المنطقة؛ وفّر واكتنز في الطفرة لتستفيد في الهبوط.', action: isEn ? 'I will increase my savings rate during economic booms.' : 'سأزيد نسبة ادخاري في أوقات الطفرة الاقتصادية لبناء وسادة أمان مالي.' },
          { id: 2, tip: isEn ? 'Inflation eats buying power; passive savings must convert to assets.' : 'التضخم يلتهم القوة الشرائية؛ المدخرات النقدية الخاملة يجب أن تتحول لأصول.', action: isEn ? 'I will purchase physical assets like real estate or gold.' : 'سأوجه جزءاً من مدخراتي لشراء أصول عينية تحمي القيمة كالعقارات أو الذهب.' },
          { id: 3, tip: isEn ? 'Track public spending patterns to forecast local market directions.' : 'تابع نمط الإنفاق الحكومي؛ فهو الموجه لنمو الشركات المحلية.', action: isEn ? 'I will invest in sectors supported by government vision.' : 'سأستثمر في القطاعات والشركات التي تدعمها خطط الإنفاق الحكومي الكبرى.' },
          { id: 4, tip: isEn ? 'Avoid consumer loans for car upgrades or travel; save cash instead.' : 'تجنب القروض لشراء سيارات فارهة أو سفر؛ اجمع الكاش مسبقاً.', action: isEn ? 'I will implement a sinking fund for major purchases.' : 'سأنشئ حساب ادخار مخصص لتجميع مبالغ المشتريات الكبيرة نقداً.' },
          { id: 5, tip: isEn ? 'Invest globally to diversify away from energy sector correlations.' : 'نوع استثماراتك عالمياً للابتعاد عن الترابط مع قطاع الطاقة والنفط.', action: isEn ? 'I will invest in global technology and consumer sectors.' : 'سأستثمر في قطاعات تقنية وتكنولوجية عالمية لا ترتبط عوائدها بأسعار النفط.' }
        ]
      }
    ]
  },
  {
    category: isEn ? "Traditional Giants" : "عمالقة الاستثمار العالمي (Traditional Giants)",
    categoryId: 'giants',
    mentors: [
      {
        id: 'warren_buffett',
        name: isEn ? 'Warren Buffett' : 'وارن بافيت',
        desc: isEn ? 'The most famous value investor in history, CEO of Berkshire Hathaway.' : 'أشهر مستثمر في التاريخ ورئيس شركة بيركشاير هاثاواي.',
        tips: [
          { id: 1, tip: isEn ? 'Rule No. 1: Never lose money. Rule No. 2: Never forget Rule No. 1.' : 'القاعدة الأولى: لا تخسر المال. القاعدة الثانية: لا تنسى القاعدة الأولى أبداً.', action: isEn ? 'I will build an emergency buffer and evaluate risk before return.' : 'سأقوم ببناء صندوق طوارئ وتقييم المخاطر قبل العوائد لحماية رأسمالي.' },
          { id: 2, tip: isEn ? 'Price is what you pay. Value is what you get.' : 'السعر هو ما تدفعه، والقيمة هي ما تحصل عليه فعلياً.', action: isEn ? 'I will buy high-quality assets at undervalued prices.' : 'لن أشتري أصولاً فقط لأنها مشهورة، بل سأبحث عن قيمتها الجوهرية ومكرر ربحيتها.' },
          { id: 3, tip: isEn ? 'Our favorite holding period is forever.' : 'فترة الاحتفاظ المفضلة لدينا بالاستثمارات هي إلى الأبد.', action: isEn ? 'I will buy stocks that I am comfortable holding for 10+ years.' : 'سأستثمر للمدى الطويل ولن أتابع تحركات الأسعار بشكل يومي مضارب.' },
          { id: 4, tip: isEn ? 'Never invest in a business you cannot understand.' : 'لا تستثمر أبداً في نموذج عمل أو شركة لا تستطيع فهمها.', action: isEn ? 'I will restrict investments to my circle of competence.' : 'سأقتصر استثماراتي على القطاعات التي أفهم آلية تحقيق أرباحها بوضوح.' },
          { id: 5, tip: isEn ? 'Be fearful when others are greedy, and greedy when others are fearful.' : 'كن خائفاً عندما يكون الآخرون جشعين، وجشعاً عندما يكونون خائفين.', action: isEn ? 'I will buy more assets during market panics and crashes.' : 'سأستغل الهبوط والهلع في الأسواق لشراء الأصول الممتازة بأسعار منخفضة.' }
        ]
      },
      {
        id: 'ray_dalio',
        name: isEn ? 'Ray Dalio' : 'راي داليو',
        desc: isEn ? 'Founder of Bridgewater Associates, the world\'s largest hedge fund.' : 'مؤسس أكبر صندوق تحوط في العالم (بريدج ووتر).',
        tips: [
          { id: 1, tip: isEn ? 'Diversification is the holy grail of investing; asset allocation reduces risk.' : 'التنويع هو الكأس المقدسة للاستثمار؛ توزيع الأصول يقلل المخاطر دون تقليل العوائد.', action: isEn ? 'I will balance my assets across stocks, bonds, gold, and real estate.' : 'سأقوم ببناء محفظة متوازنة مقسمة على فئات أصول مختلفة (مثل محفظة كل الفصول).' },
          { id: 2, tip: isEn ? 'Cash is a trash investment over time due to inflation.' : 'النقد هو أسوأ استثمار طويل الأجل بسبب التضخم وتآكل القيمة.', action: isEn ? 'I will minimize idle cash beyond my emergency fund.' : 'سأستثمر الفائض النقدي مباشرة ولا أترك سيولة مفرطة خاملة.' },
          { id: 3, tip: isEn ? 'Pain + Reflection = Progress.' : 'ألم + تأمل = تقدم.', action: isEn ? 'I will write down and learn from my financial mistakes.' : 'سأراجع الخسائر السابقة والديون لأتعلم منها وأتفادى تكرارها.' },
          { id: 4, tip: isEn ? 'Radical transparency: face your exact financial reality.' : 'الشفافية الراديكالية: واجه واقعك المالي الفعلي بالأرقام الصريحة.', action: isEn ? 'I will audit my net worth and update my balance sheet monthly.' : 'سأحدث بيانات ميزانيتي بدقة كاملة دون إخفاء أي ديون أو مصاريف.' },
          { id: 5, tip: isEn ? 'Understand big debt cycles to protect yourself from deleveraging.' : 'افهم دورات الديون الكبرى والكساد لحماية نفسك من الركود.', action: isEn ? 'I will deleverage and pay off variable interest debts during booms.' : 'سأتخلص من التزامات الفائدة المتغيرة قبل حدوث الركود الاقتصادي.' }
        ]
      },
      {
        id: 'peter_lynch',
        name: isEn ? 'Peter Lynch' : 'بيتر لينش',
        desc: isEn ? 'Legendary mutual fund manager and author of finance classics.' : 'مدير صناديق استثمارية شهير ومؤلف كتب استثمارية كلاسيكية.',
        tips: [
          { id: 1, tip: isEn ? 'Invest in what you know; use your daily life observation.' : 'استثمر في ما تعرفه؛ لاحظ السلع والخدمات الناجحة في حياتك اليومية.', action: isEn ? 'I will research stocks of companies whose products I love.' : 'سأبدأ بالنظر إلى شركات المنتجات التي نستخدمها وتلقى رواجاً كبيراً.' },
          { id: 2, tip: isEn ? 'Behind every stock is a business; find out what it is doing.' : 'خلف كل سهم هناك شركة حقيقية؛ ابحث عن كيفية أدائها المالي.', action: isEn ? 'I will review revenues and growth before buying a stock.' : 'لن أشتري أسهماً بناءً على رمزها فقط، بل سأدرس ربحية الشركة أولاً.' },
          { id: 3, tip: isEn ? 'The biggest risk is not investing in stocks to battle inflation.' : 'أكبر مخاطرة هي عدم الاستثمار في الأسهم للنجاة من التضخم.', action: isEn ? 'I will commit a regular monthly allocation to stocks.' : 'سأحول الادخار الشهري إلى استثمار نشط في سوق الأسهم لنمو ثروتي.' },
          { id: 4, tip: isEn ? 'Never lose patience; the market has its cycles.' : 'لا تفقد صبرك أبداً؛ الأسواق تأخذ وقتاً لتعكس القيمة الحقيقية للشركة.', action: isEn ? 'I will hold promising stocks even if price fluctuates short-term.' : 'سأتحلى بالصبر ولن أبيع بدافع الذعر بسبب هبوط مؤقت في الأسعار.' },
          { id: 5, tip: isEn ? 'Avoid hot stocks in hot industries; look for quiet compounders.' : 'تجنب الأسهم الساخنة في القطاعات المبالغ فيها؛ ابحث عن الشركات الهادئة.', action: isEn ? 'I will ignore speculative market hypes and FOMO.' : 'سأتجنب ملاحقة الأسهم الأكثر تداولاً أو صعوداً مضاربياً عشوائياً.' }
        ]
      },
      {
        id: 'charlie_munger',
        name: isEn ? 'Charlie Munger' : 'تشارلي مانجر',
        desc: isEn ? 'Warren Buffett\'s legendary partner and mental models pioneer.' : 'الشريك التاريخي لوارن بافيت وعبقري النماذج العقلية والمالية.',
        tips: [
          { id: 1, tip: isEn ? 'Develop a lattice of mental models to make financial decisions.' : 'قم ببناء شبكة من النماذج العقلية لاتخاذ قرارات استثمارية صحيحة.', action: isEn ? 'I will read history, psychology, and math to understand business.' : 'سأتعلم أساسيات التحليل المالي وسيكولوجية الجماهير قبل اتخاذ قرارات كبرى.' },
          { id: 2, tip: isEn ? 'Invert, always invert: ask how to fail financially, and avoid it.' : 'اعكس دائماً: اسأل نفسك كيف تفشل مالياً وتفادى القيام بذلك.', action: isEn ? 'I will list habits that cause bankruptcy and ban them.' : 'سأكتب قائمة بالأخطاء المالية (كالديون الفارهة) وأتجنبها تماماً.' },
          { id: 3, tip: isEn ? 'The big money is not in the buying and selling, but in the waiting.' : 'الأرباح الكبرى لا تأتي من كثرة البيع والشراء، بل في الانتظار والصبر.', action: isEn ? 'I will minimize portfolio turnover and transaction fees.' : 'سأمتنع عن التداول المتكرر وأترك استثماراتي تنمو بشكل هادئ.' },
          { id: 4, tip: isEn ? 'Assiduously avoid high interest debts; they destroy your compound interest.' : 'تجنب ديون الفائدة المرتفعة بنشاط؛ فهي تعمل عكس الفائدة المركبة لصالح البنك.', action: isEn ? 'I will pay off high-interest credit cards immediately.' : 'سأعطي أولوية قصوى لسداد بطاقات الائتمان للتوقف عن نزيف الفوائد.' },
          { id: 5, tip: isEn ? 'A great business at a fair price is superior to a fair business at a great price.' : 'شراء شركة رائعة بسعر عادل أفضل بكثير من شراء شركة عادية بسعر رخيص.', action: isEn ? 'I will prioritize market leaders with strong economic moats.' : 'سأستثمر في الشركات ذات الأفضليات التنافسية القوية التي يصعب منافستها.' }
        ]
      },
      {
        id: 'benjamin_graham',
        name: isEn ? 'Benjamin Graham' : 'بنجامين جراهام',
        desc: isEn ? 'The father of value investing and mentor to Warren Buffett.' : 'الأب الروحي لاستثمار القيمة ومعلم وارن بافيت الأول.',
        tips: [
          { id: 1, tip: isEn ? 'Always insist on a margin of safety: buy assets for less than intrinsic value.' : 'أصر دائماً على وجود هامش أمان: اشترِ الأصول بأقل بكثير من قيمتها الفعلية.', action: isEn ? 'I will only buy stocks selling at a discount to book value.' : 'سأطلب خصماً وقائياً في السعر قبل الشراء لحماية نفسي من أخطاء التقدير.' },
          { id: 2, tip: isEn ? 'Treat Mr. Market as a business partner who offers daily prices, not a guide.' : 'عامل "السيد سوق" كشريك يعطيك أسعاراً يومية، وليس كمرشد يملي عليك أفعالك.', action: isEn ? 'I will ignore daily market fluctuations and trust my analysis.' : 'لن أجعل أسعار الأسهم اليومية تثير ذعري، بل سأستغل تقلباتها للشراء.' },
          { id: 3, tip: isEn ? 'Distinguish between investment and speculation; investment protects principal.' : 'ميّز بين الاستثمار والمضاربة؛ الاستثمار الحقيقي هو ما يحمي أصل رأس المال.', action: isEn ? 'I will avoid high-risk speculative bets.' : 'سأتجنب المضاربات السريعة أو الأصول الوهمية التي قد تؤدي لضياع رأس المال.' },
          { id: 4, tip: isEn ? 'The defensive investor should build a diversified portfolio of index funds.' : 'المستثمر المتحفظ يجب أن يبني محفظة متنوعة من صناديق المؤشرات والسندات.', action: isEn ? 'I will allocate 50% to high-grade index funds.' : 'سألتزم بتوزيع متزن يحميني من تقلبات الأسهم المنفردة.' },
          { id: 5, tip: isEn ? 'Analyze corporate balance sheets and check net current assets.' : 'ادرس الميزانية العمومية للشركات وركز على صافي أصولها المتداولة.', action: isEn ? 'I will check current ratios and cash reserves of corporations.' : 'سأفحص ملاءة السيولة للشركات قبل أن أشارك فيها كمالك للأسهم.' }
        ]
      },
      {
        id: 'john_bogle',
        name: isEn ? 'John Bogle' : 'جون بوغل',
        desc: isEn ? 'Founder of Vanguard and inventor of the retail index fund.' : 'مؤسس مجموعة فاندغارد ومخترع صناديق المؤشرات للجميع.',
        tips: [
          { id: 1, tip: isEn ? 'Don\'t try to find the needle; buy the whole haystack with index funds.' : 'لا تحاول البحث عن إبرة في كومة قش؛ اشترِ كومة القش كاملة عبر صناديق المؤشرات.', action: isEn ? 'I will buy broad-market index funds.' : 'سأشتري صندوقاً يتتبع كامل السوق (مثل S&P 500) بدلاً من اختيار أسهم فردية.' },
          { id: 2, tip: isEn ? 'Minimize management fees; high investment costs destroy long-term compound interest.' : 'قلل مصاريف الإدارة؛ تكاليف الاستثمار المرتفعة تلتهم أرباحك التراكمية.', action: isEn ? 'I will check expense ratios of all my mutual funds.' : 'سأختار الصناديق التي تقل رسومها السنوية عن 0.2% لتوفير الفوائد.' },
          { id: 3, tip: isEn ? 'Time is your friend, impulse is your enemy; stay the course.' : 'الزمن هو صديقك، والاندفاع العاطفي هو عدوك؛ التزم بالخطة مهما تراجع السوق.', action: isEn ? 'I will not check my investment balances daily.' : 'سأواصل الاستثمار الشهري التلقائي ولن أقوم بتغيير خطتي بناءً على الأخبار.' },
          { id: 4, tip: isEn ? 'In investing, you get what you don\'t pay for; low cost is key.' : 'في الاستثمار، تحصل على ما لا تدفعه؛ انخفاض التكاليف هو سر النجاح.', action: isEn ? 'I will avoid active managers who charge high entry/exit load fees.' : 'سأتجنب الوسطاء والمديرين الذين يفرضون رسوماً مرتفعة على تداولاتي.' },
          { id: 5, tip: isEn ? 'Own the market, don\'t speculate; long-term corporate growth yields wealth.' : 'امتلك السوق ولا تضارب؛ النمو الاقتصادي للشركات هو الذي يبني الثروة.', action: isEn ? 'I will treat index funds as a lifetime asset.' : 'سأعتبر صناديق المؤشرات استثماراً مدى الحياة لضمان كسب نمو الاقتصاد.' }
        ]
      },
      {
        id: 'james_simons',
        name: isEn ? 'James Simons' : 'جيمس سيمونز',
        desc: isEn ? 'Founder of Renaissance Technologies, mathematician and quant investor.' : 'عبقري الاستثمار الكمي والخوارزميات الرياضية ومؤسس رينيسانس.',
        tips: [
          { id: 1, tip: isEn ? 'Systematic quantitative analysis beats human emotional trading.' : 'التحليل الرقمي المنظم يتفوق دائماً على قرارات الإنسان العاطفية في الأسواق.', action: isEn ? 'I will build a rules-based budget and investment allocation.' : 'سأعتمد على ميزانية رقمية صارمة ولن أنفق أو أستثمر بناءً على المزاج.' },
          { id: 2, tip: isEn ? 'Look for anomalies and patterns in historical data.' : 'ابحث عن الأنماط والتكرار في بياناتك المالية التاريخية لتفادي الأخطاء.', action: isEn ? 'I will analyze my past 12 months spending history.' : 'سأدرس سجل مصاريفي التاريخي لتحديد مواسم ارتفاع التكاليف والاستعداد لها.' },
          { id: 3, tip: isEn ? 'Ensure your data is clean; garbage in yields garbage out.' : 'تأكد من دقة بياناتك؛ مدخلات خاطئة تعطي قرارات وتحليلات مالية خاطئة.', action: isEn ? 'I will double check account numbers and transaction figures.' : 'سأقوم بمراجعة وتأكيد كافة الأرقام في كشف حسابي الشهري بدقة.' },
          { id: 4, tip: isEn ? 'Diversification across thousands of micro-trades spreads risk.' : 'التنويع عبر مئات الصفقات الصغيرة يضمن تقليل مخاطر الإفلاس.', action: isEn ? 'I will invest in highly diversified ETFs.' : 'سأتجنب التركيز في سهم واحد وسأوزع رأسمالي على مئات الشركات القيادية.' },
          { id: 5, tip: isEn ? 'Trust the math, not the narratives; ignore financial media hype.' : 'ثق بالرياضيات والأرقام وليس بالقصص الإخبارية؛ تجاهل ضوضاء الإعلام.', action: isEn ? 'I will make decisions using ratios and calculations.' : 'سأبني قرارات ميزانيتي على نسب الصحة المالية الفعلية وليس التوقعات.' }
        ]
      }
    ]
  },
  {
    category: isEn ? "Modern & Personal Finance" : "رواد مدرسة المال الحديثة والحرية المالية (Modern & Personal Finance)",
    categoryId: 'modern',
    mentors: [
      {
        id: 'ramit_sethi',
        name: isEn ? 'Ramit Sethi' : 'راميت سيثي',
        desc: isEn ? 'Personal finance advisor, author of "I Will Teach You to Be Rich".' : 'خبير التمويل الشخصي ومؤلف كتاب "سأعلمك كيف تكون ثرياً".',
        tips: [
          { id: 1, tip: isEn ? 'Spend extravagantly on the things you love, cut costs mercilessly on things you don\'t.' : 'أنفق بسخاء على ما تحب، وقلص النفقات بلا رحمة على ما لا تهتم به.', action: isEn ? 'I will allocate guilt-free money for my passions, and cut minor leaks.' : 'سأحدد فئة واحدة تسعدني للإنفاق عليها، وأقلل مصاريف باقي الفئات الهامشية.' },
          { id: 2, tip: isEn ? 'Automate your financial system: bills, savings, and investments on day one.' : 'أتمت نظامك المالي بالكامل: الفواتير، الادخار، والاستثمار فور نزول الراتب.', action: isEn ? 'I will automate transfers to investments on payday.' : 'سأجعل ميزانيتي تدار تلقائياً دون الحاجة لاتخاذ قرارات ادخار شهرية مكررة.' },
          { id: 3, tip: isEn ? 'Focus on Big Wins: salary negotiation and investment rate, not 3$ coffees.' : 'ركز على القرارات الكبرى: التفاوض على راتبك ونسبة ادخارك، وليس قهوة الـ 3$.', action: isEn ? 'I will focus on increasing my primary income and saving rate.' : 'لن أرهق نفسي بتقليص صغائر الأمور، بل سأركز على زيادة دخلي واستثماري.' },
          { id: 4, tip: isEn ? 'Create your own Rich Life vision; it is not just about hoarding cash.' : 'اصنع تعريفك الخاص للحياة الغنية؛ الثراء لا يعني فقط تكديس الأموال.', action: isEn ? 'I will write down what a rich life means to me practically.' : 'سأحدد أهدافاً مالية تخدم رفاهيتي وسعادتي الحقيقية وعائلتي، وليس الاكتناز.' },
          { id: 5, tip: isEn ? 'Get your money out of checking accounts; they destroy purchasing power.' : 'أخرج أموالك من الحسابات الجارية؛ فهي تفقد قيمتها دون أي فائدة.', action: isEn ? 'I will move surplus cash to high-yield investment accounts.' : 'سأبقي فقط مصاريف الشهر في حسابي الجاري وأحول الباقي مباشرة للاستثمار.' }
        ]
      },
      {
        id: 'naval_ravikant',
        name: isEn ? 'Naval Ravikant' : 'نافال رافيكانت',
        desc: isEn ? 'Angel investor, tech entrepreneur, and modern financial philosopher.' : 'مستثمر تقني رائد ومنظر مالي حديث وفيلسوف معاصر.',
        tips: [
          { id: 1, tip: isEn ? 'You will not get rich renting out your time; you must own equity.' : 'لن تصبح ثرياً ببيع وقتك (وظيفة براتب)؛ يجب أن تمتلك حصة من أصل (أسهم/أعمال).', action: isEn ? 'I will buy stocks and assets to own a piece of economic growth.' : 'سأركز على شراء الأصول والملكيات الخاصة بدلاً من الاعتماد على ساعات العمل.' },
          { id: 2, tip: isEn ? 'Use leverage: code, media, or capital. Capital leverage requires trust.' : 'استخدم الروافع الحديثة: البرمجة، الإعلام، أو رأس المال للتأثير والنمو.', action: isEn ? 'I will build assets that can compound without my continuous physical presence.' : 'سأسعى لتأسيس مشاريع رقمية أو محافظ استثمارية تعمل وتتضاعف تلقائياً.' },
          { id: 3, tip: isEn ? 'Specific knowledge: find what you love and specialize; the market will pay.' : 'المعرفة المتخصصة: ابحث عن مهارة فريدة تحبها، وسيدفع لك السوق لقاءها.', action: isEn ? 'I will invest in my own education and build specific skills.' : 'سأستثمر في تطوير نفسي وقدراتي الفردية التي يصعب استبدالها بروبوت أو موظف.' },
          { id: 4, tip: isEn ? 'Play long-term games with long-term people; compounding builds relations and wealth.' : 'العب ألعاباً طويلة المدى مع أشخاص موثوقين؛ التراكم يبني الثروة والعلاقات.', action: isEn ? 'I will maintain long-term asset holdings and ignore short trades.' : 'سأتجنب العلاقات والمشاريع السريعة المضاربية وأركز على التراكم البطيء.' },
          { id: 5, tip: isEn ? 'Wealth is assets that earn while you sleep; money is how we transfer time.' : 'الثروة هي أصول تعمل وتدر عوائد أثناء نومك؛ المال هو أداة لنقل الوقت.', action: isEn ? 'I will track my passive income cover ratio.' : 'سأقيس نجاحي بمدى تغطية عوائد أصولي لمصاريفي دون حاجتي للعمل اليومي.' }
        ]
      },
      {
        id: 'robert_kiyosaki',
        name: isEn ? 'Robert Kiyosaki' : 'روبرت كيوساكي',
        desc: isEn ? 'Author of "Rich Dad Poor Dad", real estate investor and speaker.' : 'مؤلف الكتاب الشهير "الأب الغني والأب الفقير".',
        tips: [
          { id: 1, tip: isEn ? 'Know the difference between an asset and a liability; assets put money in your pocket.' : 'اعرف الفرق بين الأصول والالتزامات؛ الأصول تضع المال في جيبك، والالتزامات تأخذه.', action: isEn ? 'I will buy assets (stocks, real estate) and avoid liabilities (cars, liabilities).' : 'سأعيد تصنيف مشترياتي؛ لن أشتري ما يستنزف الكاش بل ما يولده.' },
          { id: 2, tip: isEn ? 'The rich do not work for money; they have their assets work for them.' : 'الأثرياء لا يعملون لأجل المال؛ بل يجعلون أموالهم وأصولهم تعمل لصالحهم.', action: isEn ? 'I will focus on accumulating assets rather than upgrading my job title.' : 'سأوجه فائض دخلي لشراء أدوات مالية تدر أرباحاً بدلاً من زيادة إنفاقي.' },
          { id: 3, tip: isEn ? 'Use good debt to acquire cash-flowing assets; avoid bad debt.' : 'استخدم الديون الجيدة لشراء أصول تدر كاش؛ وتجنب الديون السيئة.', action: isEn ? 'I will never use loans to buy consumer goods or luxury items.' : 'سأقصر استخدام القروض على الاستثمارات المدرة التي تفوق عوائدها تكلفة القرض.' },
          { id: 4, tip: isEn ? 'Financial education is your greatest asset; learn taxes and corporate laws.' : 'التعليم المالي هو أصلك الأكبر؛ تعلم القوانين الضريبية والشركات لحماية ثروتك.', action: isEn ? 'I will study local tax structures and corporate advantages.' : 'سأفهم النظام الضريبي والرسوم البنكية لتقليل الهدر والاستفادة من القوانين.' },
          { id: 5, tip: isEn ? 'Focus on cash flow, not capital gains; cash flow provides freedom.' : 'ركز على التدفق النقدي الوارد، وليس فقط نمو الأسعار؛ التدفق هو الأمان.', action: isEn ? 'I will prioritize dividend-paying stocks and rental properties.' : 'سأبحث عن استثمارات تدر عوائد دورية مستمرة ومستقرة لتغطية تكاليف حياتي.' }
        ]
      },
      {
        id: 'tony_robbins',
        name: isEn ? 'Tony Robbins' : 'توني روبنز',
        desc: isEn ? 'Strategist, author of "Money: Master the Game" and wealth advisor.' : 'مستشار استراتيجي ومؤلف كتب إدارة الثروات والأموال.',
        tips: [
          { id: 1, tip: isEn ? 'Decide on a fixed percentage to invest before you spend; this is your Freedom Fund.' : 'حدد نسبة ثابتة للاستثمار قبل أن تبدأ بالإنفاق؛ هذا هو صندوق حريتك.', action: isEn ? 'I will automate a 15% investment allocation monthly.' : 'سأعتبر الاستثمار التزاماً شهرياً لا يمكن تأجيله أو التغافل عنه.' },
          { id: 2, tip: isEn ? 'Asset allocation is the most important decision; divide cash, growth, and security.' : 'توزيع الأصول هو أهم قرار؛ قسّم أصولك بين الأمان والنمو والسيولة.', action: isEn ? 'I will allocate my portfolio according to my risk tolerance.' : 'سأقسم ثروتي لثلاثة سلال: سلة الأمان، سلة النمو، وسلة السيولة الطارئة.' },
          { id: 3, tip: isEn ? 'Audit investment fees; minor 1% fee differences cost hundreds of thousands over decades.' : 'دقّق في الرسوم البنكية ورسوم إدارة الصناديق؛ فارق بسيط يلتهم نصف أرباحك.', action: isEn ? 'I will verify the annual fees of my mutual funds.' : 'سأستبعد الصناديق المشتركة ذات الرسوم الإدارية المرتفعة لصالح صناديق المؤشرات.' },
          { id: 4, tip: isEn ? 'Use insurance and asset protection strategies to guard your wealth.' : 'استخدم التأمين وأدوات حماية الأصول لحراسة ثروتك وعائلتك من الكوارث.', action: isEn ? 'I will audit my life insurance and emergency buffer.' : 'سأضمن وجود تغطية تأمينية كافية وصندوق طوارئ صلب لحماية أصولي.' },
          { id: 5, tip: isEn ? 'Compound interest is the ultimate leverage; start early and never interrupt it.' : 'الفائدة المركبة هي الرافعة العظمى لبناء الثروة؛ ابدأ باكراً ولا تقاطع التراكم.', action: isEn ? 'I will leave my long-term portfolio untouched during volatility.' : 'سأترك استثماراتي تنمو ولن أقوم بتسييل المحفظة عند هبوط الأسواق.' }
        ]
      },
      {
        id: 'dave_ramsey',
        name: isEn ? 'Dave Ramsey' : 'ديف رامزي',
        desc: isEn ? 'Famous personal finance host, creator of Baby Steps debt free program.' : 'أشهر مقدم برامج تمويل شخصي ومبتكر خطوات التخلص من الديون.',
        tips: [
          { id: 1, tip: isEn ? 'Live like no one else now, so later you can live like no one else; sacrifice luxury.' : 'عش كشخص مختلف الآن، لكي تعيش لاحقاً كملك؛ ضحِ بالكماليات اليوم من أجل الغد.', action: isEn ? 'I will implement a zero-based budget and cut discretionary spending.' : 'سأضحي بالسيارات الفارهة والمظاهر الكاذبة لبناء أمان مالي حقيقي.' },
          { id: 2, tip: isEn ? 'Use the Debt Snowball: pay smallest debts first to build psychological momentum.' : 'استخدم كرة ثلج الديون: سدد الديون الأصغر أولاً لبناء الحماس النفسي.', action: isEn ? 'I will list debts by size and pay off the smallest first.' : 'سأرتب ديوني من الأصغر للأكبر وأركز على التخلص من الديون الصغيرة بسرعة.' },
          { id: 3, tip: isEn ? 'Debt is dumb, cash is king; never borrow money for any reason except a mortgage.' : 'الدين غباء، والكاش هو الملك؛ لا تقترض لأي سبب باستثناء منزل العمر.', action: isEn ? 'I will destroy my credit cards to avoid temptation.' : 'سأتوقف عن استخدام بطاقات الائتمان بالكامل وأعتمد على الكاش وبطاقات السحب الآلي.' },
          { id: 4, tip: isEn ? 'Build a 3 to 6 months emergency fund of cash before investing.' : 'أسس صندوق طوارئ نقدي يغطي 3 إلى 6 أشهر بالكامل قبل البدء بالاستثمار.', action: isEn ? 'I will complete my emergency savings target.' : 'سأحتفظ بكاش الطوارئ في حساب منفصل تماماً ولا ألمسه إلا للكوارث.' },
          { id: 5, tip: isEn ? 'Invest 15% of household income in growth stock mutual funds for retirement.' : 'استثمر 15% من إجمالي دخلك في صناديق استثمارية نامية للتقاعد.', action: isEn ? 'I will route 15% of my monthly salary to long-term retirement accounts.' : 'سأخصص استقطاعاً شهرياً ثابتاً ومستمراً لخطتي التقاعدية الاستثمارية.' }
        ]
      },
      {
        id: 'morgan_housel',
        name: isEn ? 'Morgan Housel' : 'مورغان هاوسل',
        desc: isEn ? 'Author of "The Psychology of Money" and behavioral finance expert.' : 'مؤلف كتاب "سيكولوجية المال" وخبير السلوك المالي.',
        tips: [
          { id: 1, tip: isEn ? 'Doing well with money is not about what you know, it is about how you behave.' : 'النجاح مع المال لا يتعلق بالذكاء والمعرفة، بل يتعلق بسلوكك وانضباطك.', action: isEn ? 'I will control my emotional urges to buy luxury items.' : 'سأتحكم في سلوكي الشرائي وأتجنب الإنفاق المبني على المظاهر ومنافسة الآخرين.' },
          { id: 2, tip: isEn ? 'Getting rich requires taking risk; staying rich requires humility and fear.' : 'جني الثروة يتطلب المخاطرة، أما الحفاظ عليها فيتطلب التواضع والخوف من ضياعها.', action: isEn ? 'I will protect my capital and avoid high-leverage investments.' : 'سأبقي جزءاً من ثروتي في أمان كافٍ لضمان عدم تعرضي للإفلاس.' },
          { id: 3, tip: isEn ? 'Leave a room for error; the unexpected will happen, protect yourself.' : 'اترك هامشاً للخطأ؛ غير المتوقع سيحدث دائماً، فاحمِ نفسك بخطط بديلة.', action: isEn ? 'I will use conservative investment return estimates in my plans.' : 'سأفترض عوائد استثمارية منخفضة في حساباتي للمستقبل لتجنب المفاجآت السيئة.' },
          { id: 4, tip: isEn ? 'The highest form of wealth is the ability to wake up and do what you want.' : 'أعلى أشكال الثراء هي القدرة على التحكم في وقتك وفعل ما تريد يومياً.', action: isEn ? 'I will prioritize time freedom over luxury asset accumulation.' : 'سأسعى للاستقلال المالي لشراء حريتي ووقتي وليس للاستعراض.' },
          { id: 5, tip: isEn ? 'Your savings rate is the difference between your ego and your income.' : 'نسبة ادخارك هي الفارق بين تضخم ذاتك (الأنا) وبين دخلك الفعلي.', action: isEn ? 'I will increase my savings rate by keeping my ego in check.' : 'سأخفض مصاريف المظاهر لكي يزيد الفائض المالي الموجه لبناء أصولي.' }
        ]
      },
      {
        id: 'satoshi_nakamoto',
        name: isEn ? 'Satoshi Nakamoto' : 'ساتوشي ناكاموتو',
        desc: isEn ? 'Pseudonymous creator of Bitcoin and decentralized digital currency.' : 'المخترع الخفي لعملة البيتكوين ومفهوم اللامركزية المالية.',
        tips: [
          { id: 1, tip: isEn ? 'Decentralization reduces systemic trust risk; control your own keys.' : 'اللامركزية تلغي مخاطر الطرف الثالث؛ تحكم في مفاتيحك وأموالك بنفسك.', action: isEn ? 'I will use self-custody wallets for my crypto assets.' : 'سأتولى مسؤولية حماية مدخراتي الرقمية وأصولي دون الاعتماد المطلق على وسطاء.' },
          { id: 2, tip: isEn ? 'Fiat currencies inflate away; hard supply assets protect buying power.' : 'العملات النقدية الورقية تتآكل قيمتها بالتضخم؛ الأصول محدودة العرض تحميك.', action: isEn ? 'I will allocate a portion to hard assets like Bitcoin or gold.' : 'سأمتلك جزءاً من أصولي في ملاذات آمنة محدودة العرض لا يمكن طباعة المزيد منها.' },
          { id: 3, tip: isEn ? 'Peer-to-peer networks eliminate middleman costs; simplify transactions.' : 'الشبكات المباشرة تلغي رسوم الوسطاء والبنوك؛ بسّط تعاملاتك المالية.', action: isEn ? 'I will verify transfer fees and use low-cost transaction options.' : 'سأبحث عن طرق تحويل ودفع مباشرة توفر عليّ عمولات البنوك المرتفعة.' },
          { id: 4, tip: isEn ? 'Cryptography provides mathematical trust; rely on code, not promises.' : 'التشفير يوفر ثقة رياضية مطلقة؛ اعتمد على الأكواد والرياضيات وليس الوعود.', action: isEn ? 'I will base my decisions on open-source verified protocols.' : 'سأدرس العقود الذكية والأنظمة التقنية بدقة قبل استثمار أموالي فيها.' },
          { id: 5, tip: isEn ? 'Be prepared for global digital shifts; financial models are changing.' : 'كن مستعداً للتحولات الرقمية العالمية؛ نماذج المال والأنظمة تتغير بسرعة.', action: isEn ? 'I will allocate a small speculative portion to tech/crypto assets.' : 'سأخصص جزءاً بسيطاً جداً (1-5%) للمخاطرة المحسوبة في الأصول الرقمية الواعدة.' }
        ]
      },
      {
        id: 'tim_ferriss',
        name: isEn ? 'Tim Ferriss' : 'تيم فيريس',
        desc: isEn ? 'Author of "The 4-Hour Workweek" and lifestyle design pioneer.' : 'مؤلف كتاب "أسبوع عمل من 4 ساعات" ورائد تصميم أسلوب الحياة المرن.',
        tips: [
          { id: 1, tip: isEn ? 'Lifestyle design is superior to retirement; implement micro-retirements.' : 'تصميم أسلوب الحياة اليوم أفضل من تأجيل الحياة للتقاعد؛ طبق التقاعد المصغر.', action: isEn ? 'I will save for periodic career breaks and micro-retirements.' : 'سأخطط ميزانيتي لأخذ فترات راحة وتجديد نشاط دورية بدلاً من تأجيل الحياة لسن الـ 60.' },
          { id: 2, tip: isEn ? 'Apply the 80/20 rule: identify 20% of expenses causing 80% of leaks.' : 'طبق قاعدة (80/20): حدد 20% من مصاريفك التي تسبب 80% من الهدر المالي.', action: isEn ? 'I will eliminate the top 2 expense leaks immediately.' : 'سأركز على تقليص أكبر فئتين للمصاريف الهامشية لحصد أقصى توفير.' },
          { id: 3, tip: isEn ? 'Outsource non-essential tasks to free up time; time is your ultimate currency.' : 'فوض المهام غير الجوهرية لشراء وقتك؛ فالوقت هو العملة الأثمن.', action: isEn ? 'I will calculate my hourly worth to guide spending decisions.' : 'سأحسب قيمة ساعتي المالية لكي لا أهدر وقتي في مهام يمكن تفويضها برخص.' },
          { id: 4, tip: isEn ? 'Define your fears and worst-case scenarios before taking investment risks.' : 'حدد مخاوفك وسيناريو الفشل الأسوأ بدقة قبل الإقدام على أي مخاطرة استثمارية.', action: isEn ? 'I will write a fear-setting plan for my next venture.' : 'سأكتب أسوأ ما قد يحدث مالياً في حال فشل مشروعي، وأضع خطة طوارئ له.' },
          { id: 5, tip: isEn ? 'Simplify options to reduce decision fatigue; automate routine cashflows.' : 'قلل الخيارات لتفادي إرهاق اتخاذ القرار؛ أتمت تدفقاتك المالية الروتينية.', action: isEn ? 'I will consolidate my accounts and simplify my portfolio.' : 'سأدمج حساباتي البنكية المتعددة وأبسط بنية محفظتي لأقل خيارات ممكنة.' }
        ]
      }
    ]
  }
];
