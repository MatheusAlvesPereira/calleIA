import { GoogleGenerativeAI, HarmBlockThreshold, HarmCategory } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

interface Message {
  role: "USER" | "ASSISTANT";
  content: string;
}

class AIService {
  private getModel(temperature: number) {
    return genAI.getGenerativeModel({
      model: "gemini-1.5-flash",
      generationConfig: { temperature, maxOutputTokens: 1024 },
      safetySettings: [
        { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
        { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
      ],
    });
  }

  private buildSystemPrompt(personality?: string, rules?: Record<string, unknown>): string {
    const parts = [
      "Você é um assistente de atendimento via WhatsApp. Responda de forma clara, amigável e concisa.",
      "Mantenha as respostas curtas — adequadas para mensagens de WhatsApp.",
    ];

    if (personality) parts.push(`\nPersonalidade: ${personality}`);

    if (rules && Object.keys(rules).length > 0) {
      parts.push(`\nRegras:\n${Object.entries(rules).map(([k, v]) => `- ${k}: ${v}`).join("\n")}`);
    }

    return parts.join("\n");
  }

  async chat(
    personality: string | undefined,
    rules: Record<string, unknown> | undefined,
    temperature: number,
    history: Message[],
    userMessage: string
  ): Promise<string> {
    const model = this.getModel(temperature);
    const systemPrompt = this.buildSystemPrompt(personality, rules);

    const chat = model.startChat({
      history: [
        { role: "user", parts: [{ text: systemPrompt }] },
        { role: "model", parts: [{ text: "Entendido! Estou pronto para ajudar." }] },
        ...history.map((m) => ({
          role: m.role === "USER" ? "user" : "model",
          parts: [{ text: m.content }],
        })),
      ],
    });

    const result = await chat.sendMessage(userMessage);
    return result.response.text();
  }

  async generateQuickReply(context: string): Promise<string[]> {
    const model = this.getModel(0.8);
    const result = await model.generateContent(
      `Dado o contexto: "${context}"\nSugira 3 respostas rápidas curtas para um bot de WhatsApp. Retorne apenas as 3 frases, uma por linha, sem numeração.`
    );
    return result.response.text().split("\n").filter(Boolean).slice(0, 3);
  }
}

export const aiService = new AIService();
