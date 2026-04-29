import type { Plan, PlanType } from "@calleai/types";

export const PLANS: Record<Exclude<PlanType, "FREE">, Plan> = {
  BASIC: {
    id: "BASIC",
    name: "Basic",
    description: "Ideal para começar com automação de WhatsApp",
    price: 2900,
    stripePriceId: process.env.STRIPE_BASIC_PRICE_ID!,
    limits: {
      maxBots: 1,
      maxResponses: 50,
      aiEnabled: true,
      customAI: false,
      customFlows: false,
      integrations: false,
    },
    features: [
      "1 bot WhatsApp",
      "50 respostas automáticas",
      "IA Chatbot (Gemini Flash)",
      "Suporte por email",
    ],
  },
  MEDIUM: {
    id: "MEDIUM",
    name: "Medium",
    description: "Para quem precisa de mais controle e personalização",
    price: 7900,
    stripePriceId: process.env.STRIPE_MEDIUM_PRICE_ID!,
    limits: {
      maxBots: 5,
      maxResponses: 200,
      aiEnabled: true,
      customAI: true,
      customFlows: false,
      integrations: false,
    },
    features: [
      "5 bots WhatsApp",
      "200 respostas automáticas",
      "IA personalizada com regras e parâmetros",
      "Múltiplos números WhatsApp",
      "Suporte prioritário",
    ],
  },
  PRO: {
    id: "PRO",
    name: "Pro",
    description: "Automação total sem limites",
    price: 19900,
    stripePriceId: process.env.STRIPE_PRO_PRICE_ID!,
    limits: {
      maxBots: -1,
      maxResponses: -1,
      aiEnabled: true,
      customAI: true,
      customFlows: true,
      integrations: true,
    },
    features: [
      "Bots ilimitados",
      "Respostas ilimitadas",
      "IA personalizada avançada",
      "Fluxos customizados (drag & drop)",
      "Integrações via webhook/API",
      "Suporte dedicado",
    ],
  },
};

export function getPlanLimits(plan: PlanType) {
  if (plan === "FREE") {
    return { maxBots: 0, maxResponses: 0, aiEnabled: false, customAI: false, customFlows: false, integrations: false };
  }
  return PLANS[plan].limits;
}

export function canCreateBot(plan: PlanType, currentBotCount: number): boolean {
  const limits = getPlanLimits(plan);
  if (limits.maxBots === -1) return true;
  return currentBotCount < limits.maxBots;
}

export function canUseAI(plan: PlanType): boolean {
  return getPlanLimits(plan).aiEnabled;
}

export function canUseCustomAI(plan: PlanType): boolean {
  return getPlanLimits(plan).customAI;
}

export function canUseCustomFlows(plan: PlanType): boolean {
  return getPlanLimits(plan).customFlows;
}
