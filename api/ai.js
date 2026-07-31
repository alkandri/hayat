import { GoogleGenerativeAI } from '@google/generative-ai';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { messages = [], systemInstruction = '', text = '' } = req.body;
    
    const finalKey = process.env.GEMINI_API_KEY;
    
    if (!finalKey) {
      return res.status(500).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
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
    
    res.status(200).json({ text: result.response.text() });
  } catch (error) {
    console.error('AI API Error:', error);
    res.status(500).json({ error: error.message ? `Backend Error: ${error.message}` : 'Internal Server Error' });
  }
}
