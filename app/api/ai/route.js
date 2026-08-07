import { GoogleGenerativeAI } from '@google/generative-ai';
import { NextResponse } from 'next/server';

export async function POST(req) {
  try {
    const { messages = [], systemInstruction = '', text = '' } = await req.json();
    
    const finalKey = process.env.GEMINI_API_KEY;
    
    if (!finalKey) {
      console.log('[api/ai] GEMINI_API_KEY missing from environment. Using offline demo mode.');
      return NextResponse.json({
        text: `أهلاً بك! (هذا رد تجريبي لأن مفتاح الذكاء الاصطناعي غير متوفر محلياً). لقد استلمت رسالتك: "${text}"`,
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
