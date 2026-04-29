import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { botService } from "@/lib/bot-service";

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const bot = await prisma.bot.findFirst({ where: { id: params.id, userId: session.user.id } });
  if (!bot) return NextResponse.json({ message: "Bot not found" }, { status: 404 });

  try {
    const status = await botService.getBotStatus(params.id);

    if (status.status !== bot.status) {
      await prisma.bot.update({
        where: { id: params.id },
        data: { status: status.status as any },
      });
    }

    return NextResponse.json(status);
  } catch {
    return NextResponse.json({ status: bot.status });
  }
}
