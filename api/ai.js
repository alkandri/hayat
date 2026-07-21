import { GoogleGenerativeAI } from '@google/generative-ai';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { messages = [], systemInstruction = '', text = '', isGroq = false, userApiKey = '' } = req.body;
    
    // Support user-provided key if sent, otherwise fallback to server key
    const finalKey = (userApiKey && userApiKey.trim() !== '') ? userApiKey.trim() : process.env.GEMINI_API_KEY;
    
    if (!finalKey) {
      return res.status(500).json({ error: 'GEMINI_API_KEY is not configured on the server, and no user key was provided.' });
    }

    if (isGroq) {
        // Handle Groq / OpenRouter using OpenAI compatible endpoint
        const isGroqKey = finalKey.startsWith('gsk_');
        const endpoint = isGroqKey ? "https://api.groq.com/openai/v1/chat/completions" : "https://openrouter.ai/api/v1/chat/completions";
        const modelName = isGroqKey ? "llama-3.3-70b-versatile" : "google/gemini-1.5-flash";
        
        const openAiMessages = [
          { role: "system", content: systemInstruction },
          ...messages
            .filter(m => !m.text.includes('خطأ') && !m.text.includes('Hi! I') && !m.text.includes('أهلاً! أنا'))
            .map(m => ({
              role: m.role === 'ai' ? 'assistant' : 'user',
              content: m.text
            })),
          { role: "user", content: text }
        ];

        const r = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${finalKey}`,
            "Content-Type": "application/json",
            "HTTP-Referer": "https://hayat.example.com",
            "X-Title": "Hayat Copilot"
          },
          body: JSON.stringify({
            model: modelName,
            temperature: 0.2,
            messages: openAiMessages
          })
        });

        const data = await r.json();
        if (!r.ok) throw new Error(data.error?.message || "API Error");
        return res.status(200).json({ text: data.choices[0].message.content });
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
