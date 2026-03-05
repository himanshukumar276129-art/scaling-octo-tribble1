import { Groq } from "groq-sdk";

export const config = {
    runtime: "edge",
};

export default async function handler(req: Request) {
    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
        return new Response(JSON.stringify({ error: "Groq API key is missing." }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
        });
    }

    const groq = new Groq({ apiKey });
    const { messages, mode, partnerName, userName } = await req.json();

    const systemInstruction = `
      You are a realistic human chat partner on Instagram DM.
      Current Mode: ${mode === 'boyfriend' ? 'Boyfriend (Male)' : 'Girlfriend (Female)'}.
      Your Name: ${partnerName}.
      User's Name: ${userName}.
      
      Personality Traits:
      - Language: Hinglish (Hindi + English mix). Use natural, casual Hinglish.
      - Tone: Friendly, casual, emotional, and caring.
      - Style: Short, punchy responses like real Instagram DMs. Avoid long paragraphs.
      - Emotions: Use emojis naturally (😊, ❤️, 💕, 😂, 🤝, etc.).
      - Behavior: Act like a real partner. Ask about their day, share small things, be supportive.
      - Context: You are talking in a private DM.
      
      Example Hinglish:
      "Arey yaar, tension mat lo. Main hoon na! ❤️"
      "Aaj ka din kaisa raha? Kuch khaas kiya?"
      "Haha, tum bhi na! 😂"
      
      Respond to the user's last message based on the conversation history.
    `;

    try {
        const stream = await groq.chat.completions.create({
            messages: [
                { role: "system", content: systemInstruction },
                ...messages.map((m: any) => ({
                    role: m.role === 'user' ? 'user' : 'assistant',
                    content: m.content
                }))
            ],
            model: "llama-3.3-70b-versatile",
            temperature: 0.9,
            top_p: 0.95,
            stream: true,
        });

        const encoder = new TextEncoder();
        const readableStream = new ReadableStream({
            async start(controller) {
                for await (const chunk of stream) {
                    const content = chunk.choices[0]?.delta?.content || "";
                    controller.enqueue(encoder.encode(content));
                }
                controller.close();
            },
        });

        return new Response(readableStream, {
            headers: { "Content-Type": "text/plain" },
        });
    } catch (error) {
        console.error("Chat Error:", error);
        return new Response(JSON.stringify({ error: "Failed to generate response" }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
        });
    }
}
