import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { botService } from "@/lib/bot-service";

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const bot = await prisma.bot.findFirst({ where: { id: params.id, userId: session.user.id } });
  if (!bot) return NextResponse.json({ message: "Bot not found" }, { status: 404 });

  if (session.user.plan === "FREE") {
    return NextResponse.json({ message: "Faça upgrade do seu plano para usar bots" }, { status: 403 });
  }

  await prisma.bot.update({ where: { id: params.id }, data: { status: "CONNECTING" } });

  await botService.startBot(params.id, session.user.id);

  return NextResponse.json({ message: "Bot iniciando, aguarde o QR Code" });
}
