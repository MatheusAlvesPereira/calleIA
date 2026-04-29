const BOT_SERVICE_URL = process.env.BOT_SERVICE_URL ?? "http://localhost:3001";
const BOT_SERVICE_SECRET = process.env.BOT_SERVICE_SECRET ?? "";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BOT_SERVICE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "x-service-secret": BOT_SERVICE_SECRET,
      ...options?.headers,
    },
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(error.message ?? "Bot service error");
  }

  return res.json();
}

export const botService = {
  startBot: (botId: string, userId: string) =>
    request("/bots/start", {
      method: "POST",
      body: JSON.stringify({ botId, userId }),
    }),

  stopBot: (botId: string) =>
    request("/bots/stop", {
      method: "POST",
      body: JSON.stringify({ botId }),
    }),

  getBotStatus: (botId: string) =>
    request<{ status: string; qr?: string }>(`/bots/${botId}/status`),

  sendMessage: (botId: string, to: string, message: string) =>
    request("/bots/send", {
      method: "POST",
      body: JSON.stringify({ botId, to, message }),
    }),
};
