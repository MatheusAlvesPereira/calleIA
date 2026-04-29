import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Header } from "@/components/dashboard/header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getPlanLimits } from "@/lib/plans";
import type { PlanType } from "@calleai/types";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  const [bots, user] = await Promise.all([
    prisma.bot.findMany({
      where: { userId: session!.user.id },
      include: { _count: { select: { conversations: true } } },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.user.findUnique({
      where: { id: session!.user.id },
      select: { plan: true, stripeCurrentPeriodEnd: true },
    }),
  ]);

  const plan = user?.plan as PlanType ?? "FREE";
  const limits = getPlanLimits(plan);

  const stats = [
    { label: "Bots criados", value: bots.length, max: limits.maxBots === -1 ? "∞" : limits.maxBots },
    { label: "Conversas", value: bots.reduce((acc, b) => acc + b._count.conversations, 0) },
    { label: "Plano", value: plan },
  ];

  return (
    <div>
      <Header
        title={`Olá, ${session!.user.name?.split(" ")[0]}!`}
        description="Bem-vindo ao seu painel CalleIA"
      />

      <div className="p-4 sm:p-6 space-y-5 sm:space-y-6">
        {plan === "FREE" && (
          <div className="bg-brand-950/30 dark:bg-brand-950/40 border border-brand-800/50 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="font-medium text-brand-300 text-sm sm:text-base">Você está no plano gratuito</p>
              <p className="text-xs sm:text-sm text-brand-500 mt-0.5">Faça upgrade para começar a criar bots WhatsApp</p>
            </div>
            <Link href="/billing" className="shrink-0">
              <Button size="sm" className="w-full sm:w-auto">Ver planos</Button>
            </Link>
          </div>
        )}

        {/* Stats — 2 cols on mobile, 3 on sm+ */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
          {stats.map((s) => (
            <Card key={s.label} className="col-span-1">
              <CardContent className="p-4 sm:p-5">
                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-500 uppercase tracking-wide truncate">
                  {s.label}
                </p>
                <p className="text-2xl sm:text-3xl font-bold text-zinc-900 dark:text-zinc-100 mt-1.5">
                  {s.value}
                  {"max" in s && (
                    <span className="text-sm text-zinc-400 dark:text-zinc-600 font-normal ml-1">
                      / {s.max}
                    </span>
                  )}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div>
          <div className="flex items-center justify-between mb-3 sm:mb-4">
            <h2 className="font-semibold text-zinc-900 dark:text-zinc-100 text-sm sm:text-base">
              Bots recentes
            </h2>
            <Link href="/bots">
              <Button variant="ghost" size="sm">Ver todos</Button>
            </Link>
          </div>

          {bots.length === 0 ? (
            <Card>
              <CardContent className="p-8 sm:p-12 text-center">
                <p className="text-zinc-500 dark:text-zinc-500 text-sm mb-4">
                  Você ainda não criou nenhum bot
                </p>
                <Link href="/bots/new">
                  <Button disabled={plan === "FREE"}>Criar primeiro bot</Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {bots.map((bot) => (
                <Card key={bot.id}>
                  <CardContent className="p-3 sm:p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-zinc-900 dark:text-zinc-100 truncate text-sm sm:text-base">
                        {bot.name}
                      </p>
                      <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-600 font-mono truncate">
                        {bot.phoneNumber}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                      <Badge variant={bot.status === "ACTIVE" ? "success" : "default"}>
                        {bot.status}
                      </Badge>
                      <Link href={`/bots/${bot.id}`}>
                        <Button variant="ghost" size="sm">Gerir</Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
