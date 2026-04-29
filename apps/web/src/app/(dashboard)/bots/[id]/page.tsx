import { getServerSession } from "next-auth";
import { notFound } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Header } from "@/components/dashboard/header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { BotControls } from "@/components/bots/bot-controls";
import type { BotStatus } from "@calleai/types";

export default async function BotDetailPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);

  const bot = await prisma.bot.findFirst({
    where: { id: params.id, userId: session!.user.id },
    include: {
      responses: { orderBy: [{ priority: "desc" }, { createdAt: "asc" }] },
      _count: { select: { conversations: true } },
    },
  });

  if (!bot) notFound();

  const statusVariant: Record<BotStatus, "success" | "warning" | "error" | "default" | "info"> = {
    ACTIVE: "success", INACTIVE: "default", CONNECTING: "warning", ERROR: "error", QR_PENDING: "info",
  };

  return (
    <div>
      <Header title={bot.name} description={bot.phoneNumber} />

      <div className="p-4 sm:p-6 space-y-4 sm:space-y-5">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant={statusVariant[bot.status as BotStatus]}>{bot.status}</Badge>
          {bot.aiEnabled && <Badge variant="info">IA Ativada</Badge>}
          <span className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-600">
            {bot._count.conversations} conversas
          </span>
        </div>

        <BotControls
          bot={{ id: bot.id, status: bot.status as BotStatus, aiEnabled: bot.aiEnabled }}
          plan={session!.user.plan}
        />

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-zinc-900 dark:text-zinc-100 text-sm sm:text-base">
                Respostas Automáticas
              </h2>
              <span className="text-sm text-zinc-500 dark:text-zinc-600">{bot.responses.length}</span>
            </div>
          </CardHeader>
          <CardContent className="p-4 sm:p-6">
            {bot.responses.length === 0 ? (
              <p className="text-sm text-zinc-500 dark:text-zinc-600 text-center py-6 sm:py-8">
                Nenhuma resposta configurada
              </p>
            ) : (
              <div className="space-y-2">
                {bot.responses.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-start justify-between p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg border border-zinc-100 dark:border-zinc-800 gap-3"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                        {r.isRegex ? "🔤 " : "💬 "}{r.trigger}
                      </p>
                      <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-500 mt-0.5 truncate">
                        {r.response}
                      </p>
                    </div>
                    <Badge variant={r.isActive ? "success" : "default"} className="shrink-0">
                      {r.isActive ? "Ativo" : "Inativo"}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
