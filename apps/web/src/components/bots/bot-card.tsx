"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { BotStatus } from "@calleai/types";

interface BotCardProps {
  bot: {
    id: string;
    name: string;
    description?: string | null;
    phoneNumber: string;
    status: BotStatus;
    aiEnabled: boolean;
    _count?: { responses: number; conversations: number };
  };
}

const statusVariant: Record<BotStatus, "success" | "warning" | "error" | "default" | "info"> = {
  ACTIVE: "success",
  INACTIVE: "default",
  CONNECTING: "warning",
  ERROR: "error",
  QR_PENDING: "info",
};

const statusLabel: Record<BotStatus, string> = {
  ACTIVE: "Ativo",
  INACTIVE: "Inativo",
  CONNECTING: "Conectando",
  ERROR: "Erro",
  QR_PENDING: "Aguardando QR",
};

export function BotCard({ bot }: BotCardProps) {
  return (
    <Card className="hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors group">
      <CardContent className="p-5">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">{bot.name}</h3>
            <p className="text-sm text-zinc-500 dark:text-zinc-500 mt-0.5 font-mono">{bot.phoneNumber}</p>
          </div>
          <Badge variant={statusVariant[bot.status]}>{statusLabel[bot.status]}</Badge>
        </div>

        {bot.description && (
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-3 line-clamp-2">{bot.description}</p>
        )}

        <div className="flex items-center gap-4 text-xs text-zinc-500 dark:text-zinc-600 mb-4">
          <span>{bot._count?.responses ?? 0} respostas</span>
          <span>{bot._count?.conversations ?? 0} conversas</span>
          {bot.aiEnabled && <Badge variant="info">IA</Badge>}
        </div>

        <Link href={`/bots/${bot.id}`}>
          <Button variant="outline" size="sm" className="w-full">
            Gerenciar
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}
