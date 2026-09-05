import { GoogleGenerativeAI } from '@google/generative-ai';
import { NextResponse } from 'next/server';

export async function POST(req) {
  try {
    const { messages = [], systemInstruction = '', text = '', apiKey = null } = await req.json();
    
    const finalKey = apiKey || process.env.GEMINI_API_KEY;
    
    if (!finalKey) {
      console.log('[api/ai] GEMINI_API_KEY missing from environment and no apiKey provided. Using offline smart mock mode.');
      
      const q = text.toLowerCase();
      let mockReply = '';
      
      // Simple parse of systemInstruction
      const extract = (key) => {
        const match = systemInstruction.match(new RegExp(`- ${key}:\\s*(.+)`));
        return match ? match[1].trim() : 'Unknown';
      };
      
      const savingsRateMatch = systemInstruction.match(/Savings Rate:\s*([0-9.]+)%/);
      const savingsRate = savingsRateMatch ? parseFloat(savingsRateMatch[1]) : 0;
      const netWorth = extract('Net Worth');
      const debt = extract('Total Debt');
      const name = extract('Name');
      
      if (q.includes('savings rate') || q.includes('sufficient') || q.includes('ادخار')) {
        const isAr = /[\u0600-\u06FF]/.test(q);
        if (isAr) {
          mockReply = `بناءً على بياناتك، معدل ادخارك الشهري الحالي هو **${savingsRate}%**.\n\n${savingsRate >= 20 ? 'هذا ممتاز! معدل ادخار بنسبة 20% أو أكثر يضعك على الطريق السريع نحو الحرية المالية.' : 'هذا منخفض قليلاً. يوصى عموماً بالوصول إلى 20% على الأقل لتحقيق أهدافك المالية براحة. راجع "قائمة الدخل" للبحث عن مجالات يمكنك فيها تقليل المصروفات.'}`;
        } else {
          mockReply = `Based on your data, your current monthly savings rate is **${savingsRate}%**.\n\n${savingsRate >= 20 ? 'This is excellent! A savings rate of 20% or more puts you on a fast track toward financial freedom.' : 'This is a bit low. Generally, it is recommended to aim for at least 20% to comfortably reach your financial goals. Consider reviewing your "Income Statement" to find areas where you can reduce expenses.'}`;
        }
      } else if (q.includes('car loan') || q.includes('debt') || q.includes('pay down') || q.includes('قرض') || q.includes('دين')) {
        const isAr = /[\u0600-\u06FF]/.test(q);
        if (isAr) {
          mockReply = `لديك حالياً إجمالي ديون يبلغ **${debt}**. بالنسبة لقروض السيارات تحديداً، أفضل استراتيجية عادةً هي **انهيار الديون (Debt Avalanche)** إذا كانت الفائدة مرتفعة، أو **كرة ثلج الديون (Debt Snowball)** لبناء زخم عبر التخلص من الأرصدة الصغيرة أولاً. توجه إلى أداة "مدمر الديون" لنمذجة جدول السداد الدقيق!`;
        } else {
          mockReply = `You currently have a total debt of **${debt}**. For car loans specifically, the best strategy is usually the **Debt Avalanche** method if the interest rate is high (over 6%), or the **Debt Snowball** method to build momentum by clearing small balances first. Head over to the "Debt Destroyer" tool to model the exact payoff schedule!`;
        }
      } else if (q.includes('net worth') || q.includes('صافي ثروتي') || q.includes('ثروة')) {
        const isAr = /[\u0600-\u06FF]/.test(q);
        if (isAr) {
          mockReply = `بناءً على أحدث البيانات التي قدمتها، صافي ثروتك الحالي هو **${netWorth}**.\n\nصافي الثروة هو المؤشر النهائي لصحتك المالية (إجمالي الأصول ناقص إجمالي الخصوم). ركز على زيادة معدل ادخارك والاستثمار باستمرار لتنمية هذا الرقم بمرور الوقت.`;
        } else {
          mockReply = `Based on the latest data you've provided, your current net worth is **${netWorth}**.\n\nYour net worth is the ultimate scorecard of your financial health (Total Assets minus Total Liabilities). Focus on increasing your savings rate and investing consistently to grow this number over time.`;
        }
      } else {
        // Generic fallback
        const isAr = /[\u0600-\u06FF]/.test(q);
        if (isAr) {
          mockReply = `أهلاً ${name !== 'Unknown' ? name : ''}! (هذا رد تجريبي لأن مفتاح الذكاء الاصطناعي مفقود). أرى أن صافي ثروتك هو **${netWorth}** وإجمالي ديونك هو **${debt}**.\n\nيرجى إضافة مفتاح Gemini API في الإعدادات لتفعيل تجربة الذكاء الاصطناعي الكاملة!\n\nسألت: "${text}"`;
        } else {
          mockReply = `Hello ${name !== 'Unknown' ? name : ''}! This is a Smart Mock Response (API Key missing). I can see your Net Worth is **${netWorth}** and Total Debt is **${debt}**.\n\nPlease add a Gemini API Key in Settings to enable the full AI experience!\n\nYou asked: "${text}"`;
        }
      }

      return NextResponse.json({
        text: mockReply,
        unavailable: false,
        userMessage: null,
      }, { status: 200 });
    }

    // Default to Gemini API
    const genAI = new GoogleGenerativeAI(finalKey);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    // Transform messages to Gemini format
    const validHistory = [];
    let expectedRole = 'user';
    for (const msg of messages) {
      const mappedRole = msg.role === 'ai' ? 'model' : 'user';
      if (mappedRole === expectedRole) {
        validHistory.push({ role: mappedRole, parts: [{ text: msg.text }] });
        expectedRole = expectedRole === 'user' ? 'model' : 'user';
      }
    }
    if (validHistory.length > 0 && validHistory[validHistory.length - 1].role === 'user') {
      validHistory.pop();
    }

    const chat = model.startChat({
      history: validHistory,
      generationConfig: { maxOutputTokens: 1000 },
    });

    const prompt = `[SYSTEM INSTRUCTION (Do not reply to this directly, just keep it in mind): ${systemInstruction}]\n\nUser: ${text}`;
    const result = await chat.sendMessage(prompt);
    
    const replyText = result.response.text();
    return NextResponse.json({ text: replyText, unavailable: !replyText, userMessage: replyText ? null : 'لم يتمكن المساعد من توليد رد.' });
  } catch (error) {
    console.error('[api/ai] unhandled error:', error instanceof Error ? error.message : error);
    return NextResponse.json({ text: null, unavailable: true, userMessage: 'حدث خطأ غير متوقع. حاول مرة أخرى.' }, { status: 200 });
  }
}
