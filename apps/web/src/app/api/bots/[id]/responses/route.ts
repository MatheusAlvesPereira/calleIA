import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getPlanLimits } from "@/lib/plans";
import type { PlanType } from "@calleai/types";

const responseSchema = z.object({
  trigger: z.string().min(1).max(500),
  response: z.string().min(1).max(4000),
  isRegex: z.boolean().default(false),
  priority: z.number().int().min(0).default(0),
});

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const bot = await prisma.bot.findFirst({ where: { id: params.id, userId: session.user.id } });
  if (!bot) return NextResponse.json({ message: "Bot not found" }, { status: 404 });

  const responses = await prisma.autoResponse.findMany({
    where: { botId: params.id },
    orderBy: [{ priority: "desc" }, { createdAt: "asc" }],
  });

  return NextResponse.json(responses);
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const data = responseSchema.parse(body);

    const [bot, user, count] = await Promise.all([
      prisma.bot.findFirst({ where: { id: params.id, userId: session.user.id } }),
      prisma.user.findUnique({ where: { id: session.user.id }, select: { plan: true } }),
      prisma.autoResponse.count({ where: { botId: params.id } }),
    ]);

    if (!bot) return NextResponse.json({ message: "Bot not found" }, { status: 404 });

    const limits = getPlanLimits(user!.plan as PlanType);
    if (limits.maxResponses !== -1 && count >= limits.maxResponses) {
      return NextResponse.json({ message: "Limite de respostas atingido" }, { status: 403 });
    }

    const autoResponse = await prisma.autoResponse.create({
      data: { ...data, botId: params.id },
    });

    return NextResponse.json(autoResponse, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ message: "Dados inválidos", errors: err.errors }, { status: 400 });
    }
    return NextResponse.json({ message: "Erro interno" }, { status: 500 });
  }
}
