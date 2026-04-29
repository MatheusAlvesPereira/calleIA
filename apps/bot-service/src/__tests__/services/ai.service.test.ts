jest.mock("@google/generative-ai", () => ({
  GoogleGenerativeAI: jest.fn().mockImplementation(() => ({
    getGenerativeModel: jest.fn().mockReturnValue({
      startChat: jest.fn().mockReturnValue({
        sendMessage: jest.fn().mockResolvedValue({
          response: { text: () => "Olá! Como posso ajudar?" },
        }),
      }),
      generateContent: jest.fn().mockResolvedValue({
        response: { text: () => "Sim\nNão\nTalvez" },
      }),
    }),
  })),
  HarmBlockThreshold: { BLOCK_MEDIUM_AND_ABOVE: "BLOCK_MEDIUM_AND_ABOVE" },
  HarmCategory: {
    HARM_CATEGORY_HARASSMENT: "HARM_CATEGORY_HARASSMENT",
    HARM_CATEGORY_HATE_SPEECH: "HARM_CATEGORY_HATE_SPEECH",
  },
}));

import { aiService } from "../../services/ai.service";

describe("AIService", () => {
  describe("chat", () => {
    it("returns a response from Gemini", async () => {
      const reply = await aiService.chat(
        undefined,
        undefined,
        0.7,
        [],
        "Olá!"
      );
      expect(typeof reply).toBe("string");
      expect(reply.length).toBeGreaterThan(0);
    });

    it("includes personality in prompt", async () => {
      const reply = await aiService.chat(
        "Seja formal e profissional",
        undefined,
        0.5,
        [{ role: "USER", content: "Oi" }],
        "Como você está?"
      );
      expect(reply).toBeDefined();
    });
  });

  describe("generateQuickReply", () => {
    it("returns up to 3 suggestions", async () => {
      const suggestions = await aiService.generateQuickReply("cliente quer saber horário");
      expect(Array.isArray(suggestions)).toBe(true);
      expect(suggestions.length).toBeLessThanOrEqual(3);
    });
  });
});
