"use client";
import { createContext, useContext, useEffect } from 'react';
import { setFinanceLang } from '@/shared/lib/utils/financeMath';
import { useLocalStorage } from '@/shared/hooks/useLocalStorage';

const LanguageContext = createContext();

const translations = {
  ar: {
    sidebarTitle: 'إمبراطوريتك المالية',
    navMode: 'تصفح كـ',
    btnDashboard: 'الصفحة الرئيسية',
    btnSettings: 'الإعدادات والمساعدة',
    btnSwitchLang: 'English',
    welcomeMsg: 'مرحباً',
    financeNav: 'التمارين المالية',
    bonusNav: 'أدوات مساعدة (Bonus)',
    exTitles: {
      dash: 'الصفحة الرئيسية',
      settings: 'الإعدادات الشخصية',
      tutorial: 'البرنامج التعليمي',
      e1: 'تنمية واستثمار المال',
      e2: 'قائمة الدخل والمصروفات',
      e3: 'المصروفات الأساسية',
      e4: 'خلاصة الميزانية',
      e5: 'مؤشرات الصحة المالية',
      e6: 'اجتماع المستشار المالي',
      e7: 'قبو العادات الذكية',
      e8: 'الميزانية العمومية والمركز المالي',
      e9: 'تحليل قوة المركز المالي (دمجة)',
      e10: 'مستقبل التقاعد (دمجة)',
      e11: 'صندوق الجامعة',
      e12: 'الضرائب وصندوق الأحلام',
      e13: 'خزانة المستندات',
      e14: 'متتبع الميزانية السنوي',
      e15: 'مقارنة البنوك',
      e16: 'صمام الأمان (التدقيق)',
      e17: 'مقبرة الرسوم (دمجة)',
      e18: 'سجل المحفظة',
      e19: 'تقييم الأسهم',
      e20: 'استكشاف السندات',
      e21: 'استكشاف السلع',
      e22: 'حاسبة القروض (دمجة)',
      e23: 'صناديق العقار (REITs)',
      e24: 'الرادار والتنويع',
      e25: 'خلاصة صناعة الثروة',
      bonus1: 'متتبع الأميال الضريبي',
      bonus2: 'دليل رموز الأسواق العالمية'
    },
    selfAssessment: {
      title: "الاختبار والتقييم",
      subtitle: "قيّم مستواك المالي واكتشف شخصيتك وسلوكك الاستهلاكي والادخاري",
      startBtn: "ابدأ التقييم الآن",
      retakeBtn: "إعادة الاختبار",
      nextBtn: "السؤال التالي",
      prevBtn: "السابق",
      submitBtn: "عرض النتائج والتحليل المالي",
      scoreLabel: "درجتك الإجمالية",
      diagnosticsTitle: "التشخيص المالي وشخصيتك المالية",
      recommendationsTitle: "توصيات مخصصة لك",
      progressLabel: "السؤال {current} من {total}",
      categoryScore: "أدائك في قسم {category}",
      timerLabel: "الوقت المنقضي",
      submitQuestionBtn: "تأكيد الإجابة",
      pauseBtn: "إيقاف مؤقت",
      resumeBtn: "استئناف الاختبار",
      endEarlyBtn: "إنهاء الاختبار",
      pauseTitle: "تم إيقاف التقييم مؤقتاً",
      pauseDesc: "تم إيقاف مؤقت التقييم لحماية تركيزك. يمكنك العودة والاستئناف في أي وقت.",
      confirmEndTitle: "هل أنت متأكد من إنهاء التقييم الآن؟",
      confirmEndDesc: "سيتم احتساب درجتك النهائية بناءً على الأسئلة التي أجبت عليها فقط. الأسئلة المتبقية ستحصل على صفر نقاط.",
      confirmEndBtn: "نعم، إنهاء وعرض النتيجة",
      cancelBtn: "تراجع ومتابعة التقييم",
      categories: {
        budgeting: "العقلية المالية وإدارة التدفقات",
        protection: "صندوق الطوارئ وإدارة المخاطر",
        investing: "استراتيجيات الاستثمار وتوزيع الأصول",
        future: "الاستدامة وخطط العمل طويلة المدى"
      },
      questions: {
        q1: {
          text: "يبدأ السلوك المالي المستدام بالاستهلاك أولاً، يليه ادخار واستثمار ما يتبقى من دخل في نهاية الشهر.",
          a1: "صح",
          a2: "خطأ",
          feedback: {
            correct: "صحيح! وفقًا للخريطة، فإن الاستراتيجية الصحيحة هي الادخار والاستثمار التلقائي والمنهجي فور استلام الدخل، ثم تصميم أسلوب حياتك حول الرصيد المتبقي.",
            incorrect: "غير صحيح. وفقًا للخريطة، فإن الاستراتيجية الصحيحة هي الادخار والاستثمار التلقائي والمنهجي فور استلام الدخل، ثم تصميم أسلوب حياتك حول الرصيد المتبقي."
          }
        },
        q2: {
          text: "حصلت على مكافأة سنوية غير متوقعة تعادل راتب 3 أشهر. لديك دين استهلاكي متبقٍ على سداده 4 أشهر، وصندوق الطوارئ الحالي لديك يغطي مصاريف شهرين فقط. ما هو الإجراء الأكثر سلامة من الناحية المالية بناءً على الخريطة؟",
          a1: "إنفاق المكافأة كاملة على السفر ومكافأة الذات، كونها دخلاً استثنائياً خارج الراتب الأساسي.",
          a2: "تخصيص جزء لسداد الدين الاستهلاكي فوراً، وضخ المبلغ المتبقي في صندوق الطوارئ لتحصينه.",
          a3: "استثمار كامل المبلغ فوراً في سوق أسهم عالي النمو لاقتناص فرصة ربح سريع.",
          feedback: {
            correct: "ممتاز! سداد الديون الاستهلاكية وبناء صندوق الطوارئ هما القاعدة الأساسية وقواعد الأمان المطلقة قبل البدء بالاستثمار النشط.",
            incorrect: "تحذير: الاندفاع نحو الاستهلاك الترفيهي أو الاستثمار عالي المخاطر قبل تأمين قاعدتك النقدية يهدد استدامتك المالية على المدى الطويل."
          }
        },
        q3: {
          text: "إذا كان صافي دخلك 2,000 دينار، وكشف تتبع مصروفاتك أن التزاماتك الثابتة وخيارات أسلوب حياتك تستهلك 1,800 دينار شهرياً. ما هو التشخيص الدقيق لحالتك المالية بناءً على نسب الاستدامة؟",
          a1: "حالتي ممتازة طالما أنني لا أقترض ومصروفاتي تحت السيطرة.",
          a2: "حالتي في منطقة الخطر الحرجة لأن الفائض الحر لدي (10%) يقل عن الحد الأدنى للاستدامة (20%).",
          a3: "حالتي مقبولة تماماً، ولا أحتاج لتعديل أي من بنود الإنفاق الحالية.",
          feedback: {
            general: "تذكر دائماً: الفائض النقدي الحر الموجه لبناء الثروة يجب ألا يقل عن 20% من صافي الدخل. تقليص النفقات غير الضرورية هنا أصبح ضرورة ملحة لتفعيل محرك النمو لديك."
          }
        },
        q4: {
          text: "ما هو الفرق الجوهري والعملي بين 'الأصل' (Asset) و'الالتزام/الخصم' (Liability) عند بناء الثروة المستدامة؟",
          a1: "الأصل هو أي شيء له قيمة عاطفية، والالتزام هو ما نُجبر على دفعه للجهات الحكومية.",
          a2: "الأصل يضع المال في جيبك (يولد تدفقاً نقدياً أو نمواً رأسمالياً)، بينما الالتزام يخرج المال من جيبك (مصاريف وصيانة مستمرة).",
          a3: "السيارة الشخصية الفاخرة تعتبر دائماً أصلاً استثمارياً لأنها باهظة الثمن عند الشراء.",
          feedback: {
            general: "صحيح تماماً. تنمو الثروة المستدامة طردياً بزيادة الأصول الحقيقية المدرة للدخل وتقليل الالتزامات الاستهلاكية التي تلتهم سيولتك."
          }
        },
        q5: {
          text: "قررت زيادة دخلك وعُرض عليك مشروع جانبي يتطلب 30% من وقتك بعد الدوام، لكنه يحقق عائداً متقلباً وغير مستقر. كيف ينبغي عليك إدارة دخل هذا المشروع؟",
          a1: "دمجه فوراً مع راتبك الأساسي لترقية مستوى معيشتك وشراء كماليات جديدة.",
          a2: "فصله تماماً وتوجيه 100% منه نحو قنوات استثمارية تراكمية لتسريع الوصول لنقطة التحول وحريتك المالية.",
          a3: "رفض المشروع لأن دخله غير مستقر ولا يمكن الاعتماد عليه كراتب ثابت.",
          feedback: {
            general: "رائع! فصل الدخل الإضافي وتوجيهه بالكامل للاستثمار يسرّع مفعول الفائدة التراكمية بشكل كبير دون التسبب في تضخم تكاليف معيشتك الأساسية."
          }
        },
        q6: {
          text: "تعرضت لتعطل كبير ومفاجئ في سيارتك الأساسية يتطلب سيولة عاجلة. في نفس الوقت، يمر سوق الأسهم بهبوط حاد بنسبة 20%. صندوق طوارئك النقدي مكتمل تماماً. من أين تؤمن هذه التكلفة؟",
          a1: "تسييل جزء من أسهمك لتغطية التكلفة لتجنب لمس السيولة النقدية في حسابك.",
          a2: "استخدام بطاقتك الائتمانية والتقسيط ليبقى النقد والمحفظة دون تغيير.",
          a3: "السحب مباشرة من صندوق الطوارئ النقدي المخصص لهذه الظروف، تاركاً محفظتك الاستثمارية لتنمو وتتعافى.",
          feedback: {
            general: "هذا هو الغرض الأساسي والحكمة من صندوق الطوارئ: حماية أصولك الاستثمارية من التسييل القسري والبيع بخسارة أثناء هبوط الأسواق."
          }
        },
        q7: {
          text: "موظف يعمل في قطاع خاص يتسم بالتقلبات العالية وضعف الأمان الوظيفي. ما هو الحجم الأكثر أماناً واستدامة لصندوق الطوارئ الخاص به؟",
          a1: "شهر واحد من نفقات المعيشة كافٍ.",
          a2: "من 3 إلى 6 أشهر من نفقات المعيشة.",
          a3: "من 6 إلى 9 أشهر من نفقات المعيشة نظراً لطبيعة المخاطر المهنية المحيطة به.",
          feedback: {
            general: "صحيح جداً. يتناسب حجم صندوق الطوارئ طردياً مع المخاطر المحيطة بمصدر دخلك الأساسي لتأمين استقرارك النفسي والمالي."
          }
        },
        q8: {
          text: "يمكن البدء بالاستثمار المكثف في أصول عالية المخاطر (مثل الأسهم أو العقارات طويلة المدى) حتى لو لم يكن لديك صندوق طوارئ، طالما أن فرصة السوق مغرية جداً.",
          a1: "صح",
          a2: "خطأ",
          feedback: {
            correct: "صحيح! الدخول إلى معترك الاستثمار دون درع حماية (صندوق الطوارئ) يحول الاستثمار إلى مقامرة خطرة؛ فأي أزمة عابرة ستجبرك على بيع أصولك بخسارة لتوفير السيولة.",
            incorrect: "تحذير: الدخول إلى معترك الاستثمار دون درع حماية (صندوق الطوارئ) يحول الاستثمار إلى مقامرة خطرة؛ فأي أزمة عابرة ستجبرك على بيع أصولك بخسارة لتوفير السيولة."
          }
        },
        q9: {
          text: "أين هي القناة المالية أو المصرفية الصحيحة والمثالية للاحتفاظ بأموال 'صندوق الطوارئ'؟",
          a1: "في حساب جارٍ يسهل الوصول إليه ببطاقة المشتريات اليومية، أو كنقد سائل في المنزل.",
          a2: "في حساب ادخار منفصل تماماً أو صندوق أسواق نقد مرن يتميز بالسيولة السريعة والمعزل عن تقلبات السوق.",
          a3: "في أسهم شركات كبرى توزع أرباحاً للاستفادة من نموها المتوقع لحين حدوث طارئ.",
          feedback: {
            general: "المعيار الأساسي لصندوق الطوارئ هو الأمان المطلق والسيولة الفورية عند الحاجة، وليس تحقيق عوائد استثمارية عالية."
          }
        },
        q10: {
          text: "اضطررت للسحب من صندوق الطوارئ لتغطية مصاريف علاجية طارئة، مما خفض رصيد الصندوق إلى نصف حجمه المستهدف. ما هي خطوتك التالية الفورية؟",
          a1: "الاستمرار في خطة الاستثمار الشهرية كالمعتاد وترك الصندوق ليعوض نفسه لاحقاً من الفوائض العشوائية.",
          a2: "إيقاف أو تقليص مخصصات الاستثمار مؤقتاً وتوجيه كافة الفوائض لإعادة بناء صندوق الطوارئ حتى يصل لهدفه الآمن.",
          a3: "اقتراض المال فوراً لإعادة ملء الصندوق مع ترك المحفظة الاستثمارية دون مساس.",
          feedback: {
            general: "بكل تأكيد. إعادة بناء درع الأمان وحماية ظهرك المالي (الصندوق) تأخذ الأولوية المطلقة دائماً قبل ضخ أموال جديدة في أسواق الاستثمار."
          }
        },
        q11: {
          text: "يقوم المستثمر الذكي بتغيير نسب توزيع الأصول الاستراتيجية في محفظته (أسهم، صكوك، نقد) بشكل أسبوعي أو يومي تماشياً مع توصيات وسائل التواصل الاجتماعي.",
          a1: "صح",
          a2: "خطأ",
          feedback: {
            correct: "صحيح! إعادة توازن المحفظة (Rebalancing) تتم وفق جدول دوري منضبط (ربع سنوي أو سنوي) بناءً على مستهدفاتك الشخصية، وليس بناءً على الضوضاء اليومية للسوق.",
            incorrect: "إجابة خاطئة. إعادة توازن المحفظة (Rebalancing) تتم وفق جدول دوري منضبط (ربع سنوي أو سنوي) بناءً على مستهدفاتك الشخصية، وليس بناءً على الضوضاء اليومية للسوق."
          }
        },
        q12: {
          text: "مستثمر في الأربعينيات من عمره يرغب في هندسة محفظة تقاعد مرنة ومستدامة. أي من الخيارات التالية يمثل التوزيع الأكثر توازناً وانضباطاً وفقاً للخريطة؟",
          a1: "100% في الأدوات النقدية والودائع الثابتة لحماية رأس المال بالكامل وتجنب تقلبات الأسهم تماماً.",
          a2: "محفظة متنوعة تدمج بين الأسهم القيادية النامية (لتحقيق نمو يحمي من التضخم) وأدوات الدخل الثابت كالصكوك والعقارات المدرة للدخل (لتحقيق الاستقرار والتدفق النقدي المتوازن).",
          a3: "100% في الأصول الرقمية والقنوات عالية المضاربة للحاق سريعاً بالسنوات الفائتة.",
          feedback: {
            general: "التوازن المدروس بين محركات النمو (الأسهم) ودروع الحماية (أدوات الدخل الثابت) هو السر وراء بقاء الثروة واستدامتها عبر المراحل العمرية المختلفة."
          }
        },
        q13: {
          text: "ماذا يعني مفهوم 'توزيع الأصول' (Asset Allocation) من الناحية العملية عند بناء محفظتك الاستثمارية؟",
          a1: "شراء 10 أسهم مختلفة لشركات متعددة ولكنها تعمل جميعاً في قطاع التكنولوجيا والنظام الذكي.",
          a2: "توزيع رأس المال على فئات أصول مختلفة لا تتحرك تاريخياً في نفس الاتجاه في ذات الوقت (مثل: الأسهم النامية، العقارات المدرة للريع، المعادن الثمينة، النقد/الصكوك).",
          a3: "فتح حسابات استثمارية في 3 بنوك مختلفة وشراء نفس الأسهم القيادية بالضبط في كل منها.",
          feedback: {
            general: "أحسنتم! التنويع الحقيقي يحدث بين فئات أصول مختلفة تماماً لتقليل أثر وحدة هبوط قطاع أو أصل معين على إجمالي صافي ثروتك."
          }
        },
        q14: {
          text: "تعرض السوق لهبوط مفاجئ بنسبة 15%، وبدأت وسائل الإعلام بنشر تقارير مرعبة عن انهيار قادم. انخفضت القيمة الدفترية لمحفظتك الاستثمارية طويلة المدى. ما هو السلوك المستدام هنا؟",
          a1: "البيع فوراً وتسييل المحفظة بالكامل لوقف الخسارة، ثم الانتظار في الخارج لحين استقرار الأوضاع.",
          a2: "الالتزام التام بالخطة والاستمرار في المخصصات الشهرية التلقائية (DCA) لشراء أصول قوية بأسعار أرخص.",
          a3: "إيقاف الاستثمار مؤقتاً ومراقبة شاشات الأسعار يومياً بقلق وترقب لحين تعافي السوق بالكامل.",
          feedback: {
            general: "المستثمر المستدام يرى في هبوط الأسواق مواسم خصومات وفرصاً شراء لتجميع أصول قوية بتكلفة أقل، شريطة أن يكون أفقك الاستثماري طويلاً."
          }
        },
        q15: {
          text: "ما هي الميزة الأساسية والحاسمة للاستثمار في أصول تدر عوائد نقدية (مثل أسهم التوزيعات أو عوائد العقارات) مقارنة بالأصول التي تعتمد فقط على ارتفاع السعر السوقي؟",
          a1: "الأصول المدرة للعوائد لا يمكن أن تنخفض قيمتها الدفترية أو السوقية أبداً.",
          a2: "التدفق النقدي المستمر يمنحك سيولة متجددة لإعادة الاستثمار تلقائياً دون الحاجة لبيع أصولك، ويؤمن مصاريفك أثناء الأزمات.",
          a3: "الأصول المدرة للريع تكون دائماً أسرع بكثير في مضاعفة رأس المال مقارنة بأسهم النمو البحتة.",
          feedback: {
            general: "التدفق النقدي (Cash Flow) هو شريان الحياة الحقيقي للحرية المالية؛ فهو يسمح للثروة بأن تغذي نفسها وتنمو ذاتياً دون تسييل أصولك الجوهرية."
          }
        },
        q16: {
          text: "تُوصف الفوائد/العوائد المركبة بالنمو التراكمي وتعتبر أقوى محرك لبناء الثروة مع الزمن. كيف تفعلها بأعلى كفاءة عملية في خطتك المالية؟",
          a1: "سحب الأرباح السنوية والتوزيعات النقدية فوراً وإنفاقها للاستمتاع بثمار استثمارك الحالي.",
          a2: "إعادة استثمار الأرباح والتوزيعات بشكل تلقائي ودوري لشراء أصول جديدة، مما يسمح للأرباح بتوليد أرباح متراكمة أخرى.",
          a3: "اختيار قنوات استثمارية تضمن فقط عوائد ثابتة بسيطة غير مركبة لتجنب تقلبات رأس المال.",
          feedback: {
            general: "بالتأكيد! إعادة استثمار العوائد هي الوقود الأساسي الذي يجعل ثروتك تتضاعف بشكل هندسي وأسي مع مرور الوقت دون مجهود أو تكلفة إضافية منك."
          }
        },
        q17: {
          text: "حققت محفظتك الاستثمارية أرباحاً استثنائية وممتازة هذا العام تجاوزت أهدافك الموضوعة بنسبة 40%. كيف تترجم وتدير هذا النجاح بناءً على ثقافة 'الثروة المستدامة'؟",
          a1: "سحب الأرباح الاستثنائية كاملة فوراً لرفع مستوى معيشتك اليومية بشكل دائم وشراء سلع فاخرة تواكب نجاحك.",
          a2: "ترك الأرباح ليعاد استثمارها تلقائياً لتسريع نمو المحفظة، مع إمكانية تخصيص جزء بسيط منضبط جداً (مثل 10%) كمكافأة ذاتية مقننة.",
          a3: "تسييل كامل المحفظة فوراً والخروج من الأسواق تماماً خوفاً وهلعاً من موجة الخسائر القادمة.",
          feedback: {
            general: "الانضباط المالي يعني عدم السماح للمكاسب الموسمية المؤقتة بأن تقودك إلى تضخيم نمط حياتك (Lifestyle Inflation) بشكل عشوائي يهدد أمانك واستدامتك على المدى الطويل."
          }
        },
        q18: {
          text: "متى ينبغي على الفرد البدء فعلياً وعملياً في التخطيط وهندسة 'خريطة ثروته المستدامة' لما بعد التقاعد والحرية المالية؟",
          a1: "قبل 5 سنوات فقط من التقاعد الفعلي عندما تتضح الحقوق التأمينية والمكافآت القانونية.",
          a2: "فور استلام أول راتب أو دخل مستقل في مسيرتك المهنية لتعظيم عامل الوقت.",
          a3: "بعد تجاوز سن الخمسين وتخفيف الالتزامات الأسرية الثقيلة ومصاريف الأبناء.",
          feedback: {
            general: "كلما بدأت مبكراً، كلما قلت المبالغ الشهرية التي تحتاج لاستقطاعها بشكل كبير جداً لتحقيق أهداف مالية ضخمة، بفضل أثر عامل الزمن التراكمي على الاستثمار الذكي."
          }
        },
        q19: {
          text: "بناءً على ما تم طرحه في ركائز الدورة والكتاب، ما هو التعريف الدقيق والعلمي المستدام للوصول إلى 'الحرية المالية'؟",
          a1: "امتلاك مليون دينار كسيولة نقدية جافة وساكنة في حساب جاري بالبنك دون التزامات.",
          a2: "أن تغطي عوائد استثماراتك وتدفقاتك النقدية المتكررة كامل مصاريف نمط حياتك وتزيد عنها دون الحاجة الفعلية للعمل من أجل راتب وظيفي.",
          a3: "تسييل كافة الأصول الرأسمالية والاعتماد الكلي على المعاش التقاعدي الحكومي البسيط.",
          feedback: {
            general: "الحرية المالية لا تُقاس أبداً بحجم النقد الساكن، بل باستدامة ونمو التدفق النقدي (Cash Flow) الذي يحررك بالكامل من مقايضة وقتك بالمال."
          }
        },
        q20: {
          text: "ما هو العامل الحاسم والركيزة الأهم لضمان النجاح المستمر لخريطة ثروتك الشخصية وتحقيق أهدافها الصعبة على مدى سنوات طويلة؟",
          a1: "دقة التنبؤ بحركة البورصة اليومية والجري المستمر خلف الصرعات والموجات الاستثمارية المؤقتة.",
          a2: "الانضباط السلوكي المالي، والثبات الانفعالي أثناء الأزمات، والالتزام بآلية ادخار واستثمار دورية ومنهجية مهما كانت الظروف.",
          a3: "تغيير الاستراتيجية الاستثمارية بشكل متكرر وتجربة أدوات مالية جديدة ومنصات مختلفة كل شهر.",
          feedback: {
            general: "الذكاء السلوكي والانضباط النفسي يتفوقان بمراحل على المعرفة الاستثمارية الأكاديمية. إن الاستمرارية والالتزام طويل المدى بالخطة هما ما يصنعان الفارق الحقيقي في بناء الثروة في نهاية المطاف."
          }
        }
      },
      personas: {
        beginner: {
          title: "منطقة الخطر المالي (العقلية العاطفية) ⚠",
          desc: "تشير إجاباتك بوضوح إلى فجوات خطيرة في إدارة التدفقات النقدية وحماية الأصول ضد طوارئ الحياة اليومية. الاستمرار في هذا النمط السلوكي يهدد استقرارك وأمان عائلتك. كتاب \"خريطة الثروة المستدامة\" هو طوق النجاة لك الآن لإعادة ترتيب أوراقك وتأمين مستقبلك؛ ننصحك بشدة بالتطبيق الفوري والالتزام دون تأخير."
        },
        builder: {
          title: "المخطط المالي المتزن ⚖",
          desc: "أنت على الطريق الصحيح وتمتلك أساسيات مالية قوية، لكن بعض القرارات السلوكية أو التحليلية في محفظتك تتطلب التزاماً وانضباطاً أكبر. نوصي بمراجعة الفصول المخصصة لمعالجة نقاط ضعفك في كتاب \"خريطة الثروة المستدامة\" لتحصين أصولك."
        },
        master: {
          title: "خبير الثروة المستدامة ⏳",
          desc: "رائع جداً! أنت تستوعب التفكير المالي المستدام بعمق مهني عالٍ. تمتلك عقلية منضبطة قادرة على هندسة المخاطر واقتناص الفرص باستقرار هيكلي. أنت مستعد تماماً لتطبيق الخريطة بصرامة وقيادة مستقبلك المالي بنجاح."
        }
      }
    }
  },
  en: {
    sidebarTitle: 'Financial Empire',
    navMode: 'Browsing as',
    btnDashboard: 'Dashboard',
    btnSettings: 'Settings & Help',
    btnSwitchLang: 'العربية',
    welcomeMsg: 'Welcome',
    financeNav: 'Financial Exercises',
    bonusNav: 'Bonus Tools',
    exTitles: {
      dash: 'Financial Dashboard',
      settings: 'Profile Settings',
      tutorial: 'Tutorial & Guide',
      e1: 'Make Money & Invest Hub',
      e2: 'Income Statement',
      e3: 'Core Expenses',
      e4: 'Budget Summary',
      e5: 'Financial Health Metrics',
      e6: 'Financial Advisor Meeting',
      e7: 'Smart Habits Vault',
      e8: 'Balance Sheet & Protect',
      e9: 'Net Worth Analytics (Merged)',
      e10: 'Retirement Future (Merged)',
      e11: 'Education Fund',
      e12: 'Taxes & Dreams Fund',
      e13: 'Document Vault',
      e14: 'Annual Budget Tracker',
      e15: 'Bank Comparison',
      e16: 'Protection Audit',
      e17: 'Fee Graveyard (Merged)',
      e18: 'Portfolio Journal',
      e19: 'Stock Valuations',
      e20: 'Bonds Discovery',
      e21: 'Commodities Discovery',
      e22: 'Mortgage Calculator (Merged)',
      e23: 'REITs Discovery',
      e24: 'Diversification Radar',
      e25: 'Make Money Checklist',
      bonus1: 'Tax Mileage Tracker',
      bonus2: 'Global Ticker Suffix Guide'
    },
    selfAssessment: {
      title: "Financial Self-Assessment",
      subtitle: "Evaluate your financial literacy and discover your saving, spending, and investment persona",
      startBtn: "Start Assessment Now",
      retakeBtn: "Retake Exam",
      nextBtn: "Next Question",
      prevBtn: "Previous",
      submitBtn: "Submit & View Financial Analysis",
      scoreLabel: "Your Overall Score",
      diagnosticsTitle: "Your Financial Persona & Diagnostic",
      recommendationsTitle: "Personalized Smart Recommendations",
      progressLabel: "Question {current} of {total}",
      categoryScore: "Your score in {category}",
      timerLabel: "Elapsed Time",
      submitQuestionBtn: "Confirm Answer",
      pauseBtn: "Pause",
      resumeBtn: "Resume Assessment",
      endEarlyBtn: "End Assessment",
      pauseTitle: "Assessment Paused",
      pauseDesc: "The assessment timer has been paused to protect your focus. You can resume at any time.",
      confirmEndTitle: "Are you sure you want to end the assessment?",
      confirmEndDesc: "Your final score will be calculated based on the answered questions only. Unanswered questions will receive 0 points.",
      confirmEndBtn: "Yes, End & View Results",
      cancelBtn: "Cancel & Continue",
      categories: {
        budgeting: "Financial Mindset & Cash Flow Management",
        protection: "Emergency Fund & Risk Management",
        investing: "Investment Strategies & Asset Allocation",
        future: "Sustainability & Long-Term Action Plans"
      },
      questions: {
        q1: {
          text: "Sustainable financial behavior begins with consumption first, followed by saving and investing whatever income is left at the end of the month.",
          a1: "True",
          a2: "False",
          feedback: {
            correct: "Correct! According to the Map, the correct strategy is automated, systematic saving and investing the moment income is received, and then designing your lifestyle around the remaining balance.",
            incorrect: "Incorrect. According to the Map, the correct strategy is automated, systematic saving and investing the moment income is received, and then designing your lifestyle around the remaining balance."
          }
        },
        q2: {
          text: "You received an unexpected annual bonus equivalent to 3 months' salary. You have an outstanding consumer debt with 4 months left until payoff, and your current emergency fund only covers 2 months of expenses. What is the most financially sound action based on the Map?",
          a1: "Spending the entire bonus on travel and self-reward, since it is an extraordinary income outside your basic salary.",
          a2: "Allocating a portion to immediately pay off the consumer debt, and injecting the remaining amount into your emergency fund to fortify it.",
          a3: "Investing the entire amount immediately into a high-growth stock market to capture a quick profit opportunity.",
          feedback: {
            correct: "Excellent! Eliminating consumer debt and building your emergency fund are the absolute foundation and security rules before embarking on active investing.",
            incorrect: "Warning: Rushing into luxury consumption or high-risk investing before securing your cash foundation threatens your long-term financial sustainability."
          }
        },
        q3: {
          text: "If your net income is 2,000 Dinars, and tracking your expenses reveals that your fixed obligations and lifestyle choices consume 1,800 Dinars monthly. What is the accurate diagnosis of your financial status based on sustainability ratios?",
          a1: "My status is excellent as long as I do not borrow and my expenses are under control.",
          a2: "My status is in the critical danger zone because my free surplus (10%) is below the minimum sustainability benchmark (20%).",
          a3: "My status is perfectly acceptable, and I don't need to adjust any current spending categories.",
          feedback: {
            general: "Always remember: The free cash surplus directed toward wealth building must not be less than 20% of net income. Tightening non-essential expenses here has become an absolute necessity to activate your growth engine."
          }
        },
        q4: {
          text: "What is the fundamental and practical difference between an 'Asset' and a 'Liability' when building sustainable wealth?",
          a1: "An asset is anything with emotional value, and a liability is what we are forced to pay to government entities.",
          a2: "An asset puts money into your pocket (generates cash flow or capital appreciation), while a liability takes money out of your pocket (ongoing expenses and maintenance).",
          a3: "A luxury personal car is always considered an investment asset because it is highly expensive at the time of purchase.",
          feedback: {
            general: "Perfectly correct. Sustainable wealth grows proportionally by increasing real income-generating assets and minimizing consumer liabilities that swallow your liquidity."
          }
        },
        q5: {
          text: "You decided to increase your income and were offered a side project requiring 30% of your time after hours, but it yields a volatile, fluctuating return. How should you manage the income from this project?",
          a1: "Merge it immediately with your primary salary to upgrade your lifestyle and buy new luxury items.",
          a2: "Separate it completely and direct 100% of it toward compounding investment channels to accelerate reaching your financial freedom inflection point.",
          a3: "Decline the project because its income is unstable and cannot be relied upon as a steady salary.",
          feedback: {
            general: "Wonderful! Separating extra income and channeling it strictly into investing accelerates the power of compounding interest dramatically without inflating your basic living costs."
          }
        },
        q6: {
          text: "You faced a major, unexpected breakdown in your primary car requiring immediate liquidity. At the same time, the stock market is experiencing a sharp 20% decline. Your cash emergency fund is fully funded. Where do you secure the cost from?",
          a1: "Liquidating a portion of your stocks to cover the cost to avoid touching the cash liquidity in your account.",
          a2: "Using a credit card and installment plans so that your cash and portfolio remain unchanged.",
          a3: "Withdrawing directly from the cash emergency fund designated precisely for these circumstances, leaving your investment portfolio to grow and recover.",
          feedback: {
            general: "This is the ultimate purpose and wisdom behind an emergency fund: protecting your investment assets from forced liquidation and selling at a loss during market downturns."
          }
        },
        q7: {
          text: "An employee works in a private sector characterized by high volatility and low job security. What is the most secure and sustainable size for their emergency fund?",
          a1: "1 month of living expenses is sufficient.",
          a2: "3 to 6 months of living expenses.",
          a3: "6 to 9 months of living expenses due to the nature of the surrounding career risks.",
          feedback: {
            general: "Very true. The size of an emergency fund is directly proportional to the risks surrounding your primary income source to secure both your psychological and financial stability."
          }
        },
        q8: {
          text: "Investing heavily in high-risk assets (such as stocks or long-term real estate) can be initiated even if you do not have an emergency fund, as long as the market opportunity is highly lucrative.",
          a1: "True",
          a2: "False",
          feedback: {
            correct: "Correct! Entering the investment arena without a safety net (emergency fund) turns investing into a dangerous gamble; any passing crisis will force you to sell your assets at a loss to secure cash.",
            incorrect: "Warning: Entering the investment arena without a safety net (emergency fund) turns investing into a dangerous gamble; any passing crisis will force you to sell your assets at a loss to secure cash."
          }
        },
        q9: {
          text: "Where is the correct and ideal financial or banking channel to keep your 'Emergency Fund' money?",
          a1: "In a checking account easily accessible via a daily debit card, or as physical cash stored at home.",
          a2: "In a completely separate savings account or flexible money-market fund that features rapid liquidity and is insulated from market volatility.",
          a3: "In blue-chip dividend-paying stocks to benefit from expected growth until an emergency occurs.",
          feedback: {
            general: "The primary criteria for an emergency fund is absolute safety and instant liquidity when needed, not achieving high investment returns."
          }
        },
        q10: {
          text: "You were forced to withdraw from your emergency fund to cover unexpected medical expenses, reducing the balance to half of its targeted size. What is your immediate next step?",
          a1: "Continue with your monthly investment plan as usual and leave the fund to replenish itself later from random surpluses.",
          a2: "Temporarily pause or scale back investment allocations and redirect all surpluses to refill the emergency fund until it reaches its secure target.",
          a3: "Borrow money immediately to refill the fund while leaving the investment portfolio untouched.",
          feedback: {
            general: "Absolutely. Rebuilding your safety perimeter and protecting your back (the fund) always takes absolute priority over injecting new money into investment markets."
          }
        },
        q11: {
          text: "A smart investor changes their strategic asset allocation mix (stocks, bonds/sukuk, cash) on a weekly or daily basis based on tips and recommendations from social media platforms.",
          a1: "True",
          a2: "False",
          feedback: {
            correct: "Correct! Portfolio rebalancing is done according to a disciplined, periodic schedule (quarterly or annually) based on your personal targets, not in response to daily market noise.",
            incorrect: "Wrong answer. Portfolio rebalancing is done according to a disciplined, periodic schedule (quarterly or annually) based on your personal targets, not in response to daily market noise."
          }
        },
        q12: {
          text: "An investor in their 40s wants to engineer a resilient, sustainable retirement portfolio. Which of the following options represents the most balanced and disciplined allocation according to the Map?",
          a1: "100% in cash instruments and fixed deposits to fully protect capital and avoid stock volatility entirely.",
          a2: "A diversified portfolio that blends blue-chip growth stocks (to achieve growth protecting against inflation) and fixed-income instruments like Sukuk and income-generating real estate (to achieve stability and balanced cash flow).",
          a3: "100% in digital assets and hyper-speculative channels to rapidly catch up on missed years.",
          feedback: {
            general: "A deliberate balance between growth engines (stocks) and protective shields (fixed-income tools) is the secret behind preserving and sustaining wealth across different age stages."
          }
        },
        q13: {
          text: "What does the concept of 'Asset Allocation' practically mean when building your portfolio?",
          a1: "Purchasing 10 different stocks across multiple companies, but all operating within the technology and Smart sector.",
          a2: "Distributing capital across different asset classes that historically do not move in the same direction at the same time (e.g., growth stocks, yield-generating real estate, precious metals, cash/sukuk).",
          a3: "Opening investment accounts in 3 different banks and purchasing the exact same blue-chip stocks in all of them.",
          feedback: {
            general: "Well done! True diversification occurs across entirely different asset classes to mitigate the impact and severity of a decline in any single sector or asset on your total net worth."
          }
        },
        q14: {
          text: "The market experienced a sudden 15% drop, and media outlets began publishing terrifying reports about an upcoming collapse. Your long-term investment portfolio's paper value declined. What is the sustainable behavior here?",
          a1: "Selling immediately and liquidating the entire portfolio to stop the loss, then waiting outside until conditions stabilize.",
          a2: "Staying fully committed to the plan and continuing your automated monthly allocations (Dollar-Cost Averaging) to buy strong assets at cheaper prices.",
          a3: "Temporarily stopping investments and watching ticker screens daily with anxiety until the market fully recovers.",
          feedback: {
            general: "A sustainable investor views market downturns as discount seasons and buying opportunities to accumulate strong assets at lower costs, provided your investment horizon is long-term."
          }
        },
        q15: {
          text: "What is the primary and decisive advantage of investing in cash-yielding assets (like dividend-paying stocks or real estate yields) compared to assets that rely solely on market price appreciation?",
          a1: "Cash-yielding assets can never decline in book or market value.",
          a2: "Continuous cash flow provides you with renewed liquidity to automatically reinvest without needing to sell your assets, and secures your expenses during crises.",
          a3: "Yield-generating assets are always much faster at doubling capital compared to pure growth stocks.",
          feedback: {
            general: "Cash Flow is the true lifeblood of financial freedom; it allows wealth to feed itself and grow organically without liquidating your core holding assets."
          }
        },
        q16: {
          text: "Compound interest/returns are described as the magical and most powerful engine for building wealth over time. How can you activate it with maximum practical efficiency in your financial plan?",
          a1: "Withdrawing annual profits and cash dividends immediately and spending them to enjoy your current investment fruits.",
          a2: "Automatically and periodically reinvesting profits and dividends to purchase new assets, allowing profits to breed further accumulated profits.",
          a3: "Choosing investment channels that guarantee only simple, non-compounding fixed returns to avoid capital volatility.",
          feedback: {
            general: "Exactly! Reinvesting returns is the core fuel that causes your wealth to multiply geometrically and exponentially over time without extra effort or cost on your part."
          }
        },
        q17: {
          text: "Your investment portfolio achieved exceptional and excellent profits this year, exceeding your set targets by 40%. How do you translate and manage this success based on the culture of 'Sustainable Wealth'?",
          a1: "Withdrawing the full exceptional profits immediately to permanently upgrade your daily standard of living and buy new luxury goods to match your success.",
          a2: "Leaving the profits to be automatically reinvested to accelerate portfolio growth, with the option to allocate a very disciplined, minor portion (e.g., 10%) as a structured self-reward.",
          a3: "Liquidating the entire portfolio immediately and exiting the markets entirely out of panic and fear of the next wave of losses.",
          feedback: {
            general: "Financial discipline means not allowing temporary, seasonal gains to lead you into Lifestyle Inflation in a random manner that threatens your long-term security and sustainability."
          }
        },
        q18: {
          text: "When should an individual practically and effectively begin planning and engineering their 'Sustainable Wealth Map' for post-retirement and financial freedom?",
          a1: "Only 5 years before actual retirement when insurance rights, benefits, and legal bonuses become clear.",
          a2: "Immediately upon receiving the very first salary or independent income in one's professional career to maximize the factor of time.",
          a3: "After reaching the age of fifty and easing heavy family obligations and children's expenses.",
          feedback: {
            general: "The earlier you begin, the significantly smaller the monthly allocations you will need to achieve massive financial goals, thanks to the compounding effect of time on smart investing."
          }
        },
        q19: {
          text: "Based on what was presented in the course and book pillars, what is the precise, scientific, and sustainable definition of reaching 'Financial Freedom'?",
          a1: "Owning one million Dinars in stagnant, dry cash stored in a bank checking account without any obligations.",
          a2: "Having your investment returns and recurring cash flows completely cover and exceed your entire lifestyle expenses without the practical need to work for a job salary.",
          a3: "Liquidating all capital assets and relying entirely on a simple government retirement pension.",
          feedback: {
            general: "Financial freedom is never measured by the volume of static cash, but rather by the sustainability and growth of Cash Flow that liberates you entirely from trading your time for money."
          }
        },
        q20: {
          text: "What is the critical, core, and most important factor for the continuous success of your personal wealth map and achieving its challenging goals across extended years?",
          a1: "Accurately forecasting daily stock market movements and constantly chasing temporary fads and hypes.",
          a2: "Disciplined financial behavior, emotional stability during crises, and commitment to a systematic periodic allocation mechanism regardless of conditions.",
          a3: "Constantly changing your investment strategy and testing new financial tools and different platforms every month.",
          feedback: {
            general: "Behavioral intelligence and psychological discipline vastly outperform academic investment intelligence. Consistency and long-term commitment to the plan are what create true wealth differentiation in the end."
          }
        }
      },
      personas: {
        beginner: {
          title: "Financial Danger Zone (Emotional Mindset) ⚠",
          desc: "Your answers clearly point to severe gaps in cash flow management and asset protection against daily life emergencies. Continuing with this behavioral pattern threatens your stability and your family's security. The \"Sustainable Wealth Map\" book is your lifeline right now to rearrange your papers and secure your future; we strongly advise immediate application and commitment without delay."
        },
        builder: {
          title: "Balanced Financial Planner ⚖",
          desc: "You are on the right track and possess strong financial fundamentals, but certain behavioral or analytical decisions in your portfolio require higher commitment and discipline. We recommend reviewing the specific chapters addressing your weaknesses in the \"Sustainable Wealth Map\" book to fortify your assets."
        },
        master: {
          title: "Sustainable Wealth Expert ⏳",
          desc: "Incredible! You comprehend sustainable financial thinking with high professional depth. You possess a disciplined mindset capable of engineering risks and seizing opportunities with structural stability. You are fully ready to execute the Map rigorously and successfully lead your financial future."
        }
      }
    }
  }
};

export const LanguageProvider = ({ children }) => {
  const [lang, setLang] = useLocalStorage('finance_app_lang', 'ar');

  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    // Tell the API which language the UI is in, so server messages (and recovery e-mails) match it.
    try {
      document.cookie = `finance_app_lang=${lang === 'en' ? 'en' : 'ar'}; path=/; max-age=31536000; samesite=lax`;
    } catch {}
    setFinanceLang(lang);
    const arTitle = 'حياة | منصتك المالية الذكية';
    const enTitle = 'Hayat | Your Smart Finance Platform';
    const applyTitle = () => {
      const current = document.title || '';
      if (lang === 'en' && (!current || current.includes('حياة'))) {
        document.title = current && current !== arTitle ? current.replace('حياة', 'Hayat') : enTitle;
      } else if (lang === 'ar' && current.includes('Hayat')) {
        document.title = current === enTitle ? arTitle : current.replace('Hayat', 'حياة');
      }
    };
    applyTitle();
    const observer = new MutationObserver(applyTitle);
    observer.observe(document.head, { subtree: true, childList: true, characterData: true });
    return () => observer.disconnect();
  }, [lang]);

  const toggleLanguage = () => {
    setLang(lang === 'ar' ? 'en' : 'ar');
  };

  const t = (key) => {
    const keys = key.split('.');
    let val = translations[lang];
    for (let k of keys) {
      if (!val) break;
      val = val[k];
    }
    return val || key;
  };

  return (
    <LanguageContext.Provider value={{ lang, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext) || { lang: 'ar', toggleLanguage: () => {}, t: (k) => k };
