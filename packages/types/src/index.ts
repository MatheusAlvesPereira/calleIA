export type PlanType = "FREE" | "BASIC" | "MEDIUM" | "PRO";
export type BotStatus = "ACTIVE" | "INACTIVE" | "CONNECTING" | "ERROR" | "QR_PENDING";
export type MessageRole = "USER" | "ASSISTANT" | "SYSTEM";

export interface PlanLimits {
  maxBots: number;
  maxResponses: number;
  aiEnabled: boolean;
  customAI: boolean;
  customFlows: boolean;
  integrations: boolean;
}

export interface Plan {
  id: PlanType;
  name: string;
  description: string;
  price: number;
  stripePriceId: string;
  limits: PlanLimits;
  features: string[];
}

export interface BotStartRequest {
  botId: string;
  userId: string;
}

export interface BotStopRequest {
  botId: string;
}

export interface BotQRResponse {
  botId: string;
  qr: string;
}

export interface SendMessageRequest {
  botId: string;
  to: string;
  message: string;
}

export interface IncomingMessage {
  botId: string;
  from: string;
  body: string;
  timestamp: number;
  messageId: string;
}

export interface AIConfig {
  model: string;
  personality?: string;
  rules?: Record<string, unknown>;
  temperature?: number;
}
