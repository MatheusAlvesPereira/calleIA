import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { botService } from "@/lib/bot-service";
import { canUseCustomAI } from "@/lib/plans";
import type { PlanType } from "@calleai/types";

const updateBotSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  description: z.string().max(500).optional(),
  aiEnabled: z.boolean().optional(),
  aiPersonality: z.string().max(2000).optional(),
  aiRules: z.record(z.unknown()).optional(),
  aiTemperature: z.number().min(0).max(1).optional(),
});

async function getAuthorizedBot(botId: string, userId: string) {
  const bot = await prisma.bot.findFirst({ where: { id: botId, userId } });
  return bot;
}

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const bot = await prisma.bot.findFirst({
    where: { id: params.id, userId: session.user.id },
    include: {
      responses: { orderBy: { priority: "desc" } },
      flows: true,
      _count: { select: { conversations: true } },
    },
  });

  if (!bot) return NextResponse.json({ message: "Bot not found" }, { status: 404 });
  return NextResponse.json(bot);
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const data = updateBotSchema.parse(body);
    const bot = await getAuthorizedBot(params.id, session.user.id);
    if (!bot) return NextResponse.json({ message: "Bot not found" }, { status: 404 });

    if ((data.aiPersonality || data.aiRules) && !canUseCustomAI(session.user.plan as PlanType)) {
      return NextResponse.json({ message: "IA personalizada requer plano Medium ou superior" }, { status: 403 });
    }

    const updated = await prisma.bot.update({ where: { id: params.id }, data });
    return NextResponse.json(updated);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ message: "Dados inválidos", errors: err.errors }, { status: 400 });
    }
    return NextResponse.json({ message: "Erro interno" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const bot = await getAuthorizedBot(params.id, session.user.id);
  if (!bot) return NextResponse.json({ message: "Bot not found" }, { status: 404 });

  if (bot.status === "ACTIVE") {
    await botService.stopBot(params.id).catch(() => {});
  }

  await prisma.bot.delete({ where: { id: params.id } });
  return new NextResponse(null, { status: 204 });
}
