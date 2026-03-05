import express from "express";
import { createServer as createViteServer } from "vite";
import { Groq } from "groq-sdk";
import dotenv from "dotenv";
import path from "path";

dotenv.config();

async function startServer() {
    const app = express();
    const PORT = 3000;

    app.use(express.json());

    // API Routes
    app.post("/api/chat", async (req, res) => {
        const apiKey = process.env.GROQ_API_KEY;

        if (!apiKey) {
            return res.status(500).json({ error: "Groq API key is missing. Please configure it in the .env file." });
        }

        const groq = new Groq({ apiKey });
        const { messages, mode, partnerName, userName } = req.body;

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

            res.setHeader('Content-Type', 'text/plain');
            for await (const chunk of stream) {
                const content = chunk.choices[0]?.delta?.content || "";
                res.write(content);
            }
            res.end();
        } catch (error) {
            console.error("Chat Error:", error);
            res.status(500).json({ error: "Failed to generate response" });
        }
    });

    // Vite middleware for development
    if (process.env.NODE_ENV !== "production") {
        const vite = await createViteServer({
            server: { middlewareMode: true },
            appType: "spa",
        });
        app.use(vite.middlewares);
    } else {
        app.use(express.static(path.join(process.cwd(), "dist")));
        app.get("*", (req, res) => {
            res.sendFile(path.join(process.cwd(), "dist", "index.html"));
        });
    }

    app.listen(PORT, "0.0.0.0", () => {
        console.log(`Server running on http://0.0.0.0:${PORT}`);
    });
}

startServer();
