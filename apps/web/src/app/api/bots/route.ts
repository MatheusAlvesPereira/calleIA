import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canCreateBot } from "@/lib/plans";
import type { PlanType } from "@calleai/types";

const createBotSchema = z.object({
  name: z.string().min(2).max(100),
  description: z.string().max(500).optional(),
  phoneNumber: z.string().min(10).max(20),
  aiEnabled: z.boolean().default(false),
});

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const bots = await prisma.bot.findMany({
    where: { userId: session.user.id },
    include: {
      _count: { select: { responses: true, conversations: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(bots);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const data = createBotSchema.parse(body);

    const [user, botCount] = await Promise.all([
      prisma.user.findUnique({ where: { id: session.user.id }, select: { plan: true } }),
      prisma.bot.count({ where: { userId: session.user.id } }),
    ]);

    if (!user) return NextResponse.json({ message: "User not found" }, { status: 404 });

    if (!canCreateBot(user.plan as PlanType, botCount)) {
      return NextResponse.json(
        { message: "Limite de bots atingido. Faça upgrade do seu plano." },
        { status: 403 }
      );
    }

    const bot = await prisma.bot.create({
      data: { ...data, userId: session.user.id },
    });

    return NextResponse.json(bot, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ message: "Dados inválidos", errors: err.errors }, { status: 400 });
    }
    return NextResponse.json({ message: "Erro interno" }, { status: 500 });
  }
}
