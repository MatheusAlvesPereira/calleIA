import { getServerSession } from "next-auth";
import Link from "next/link";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Header } from "@/components/dashboard/header";
import { BotCard } from "@/components/bots/bot-card";
import { Button } from "@/components/ui/button";
import { canCreateBot } from "@/lib/plans";
import type { PlanType, BotStatus } from "@calleai/types";

export default async function BotsPage() {
  const session = await getServerSession(authOptions);

  const [bots, user] = await Promise.all([
    prisma.bot.findMany({
      where: { userId: session!.user.id },
      include: { _count: { select: { responses: true, conversations: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.user.findUnique({
      where: { id: session!.user.id },
      select: { plan: true },
    }),
  ]);

  const plan = user?.plan as PlanType ?? "FREE";
  const canCreate = canCreateBot(plan, bots.length);

  return (
    <div>
      <Header title="Meus Bots" description="Gerencie seus bots de WhatsApp" />

      <div className="p-4 sm:p-6">
        <div className="flex justify-between items-center mb-4 sm:mb-6">
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-600">
            {bots.length} bot{bots.length !== 1 ? "s" : ""}
          </p>
          {canCreate ? (
            <Link href="/bots/new">
              <Button size="sm">+ Novo Bot</Button>
            </Link>
          ) : (
            <Link href="/billing">
              <Button variant="outline" size="sm">Fazer upgrade</Button>
            </Link>
          )}
        </div>

        {bots.length === 0 ? (
          <div className="text-center py-16 sm:py-20">
            <p className="text-base sm:text-lg font-medium text-zinc-900 dark:text-zinc-100 mb-2">
              Nenhum bot criado ainda
            </p>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-500 mb-5 sm:mb-6">
              Crie seu primeiro bot para automatizar seu WhatsApp
            </p>
            {canCreate && (
              <Link href="/bots/new">
                <Button>Criar meu primeiro bot</Button>
              </Link>
            )}
          </div>
        ) : (
          /* 1 col mobile, 2 col tablet, 3 col desktop */
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
            {bots.map((bot) => (
              <BotCard key={bot.id} bot={{ ...bot, status: bot.status as BotStatus }} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
