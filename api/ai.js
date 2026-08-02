import { GoogleGenerativeAI } from '@google/generative-ai';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { messages = [], systemInstruction = '', text = '' } = req.body;
    
    const finalKey = process.env.GEMINI_API_KEY;
    
    if (!finalKey) {
      console.error('[api/ai] GEMINI_API_KEY missing from environment');
      return res.status(200).json({
        text: null,
        unavailable: true,
        userMessage: 'المساعد الذكي غير متاح حاليًا. حاول مرة أخرى لاحقًا أو تواصل مع الدعم.',
      });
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
    res.status(200).json({ text: replyText, unavailable: !replyText, userMessage: replyText ? null : 'لم يتمكن المساعد من توليد رد.' });
  } catch (error) {
    console.error('[api/ai] unhandled error:', error instanceof Error ? error.message : error);
    res.status(200).json({ text: null, unavailable: true, userMessage: 'حدث خطأ غير متوقع. حاول مرة أخرى.' });
  }
}
