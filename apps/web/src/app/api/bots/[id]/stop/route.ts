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

  await botService.stopBot(params.id).catch(() => {});
  await prisma.bot.update({ where: { id: params.id }, data: { status: "INACTIVE" } });

  return NextResponse.json({ message: "Bot desconectado" });
}
