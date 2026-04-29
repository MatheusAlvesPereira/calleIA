"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { BotStatus } from "@calleai/types";

interface BotControlsProps {
  bot: { id: string; status: BotStatus; aiEnabled: boolean };
  plan: string;
}

export function BotControls({ bot, plan }: BotControlsProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [qr, setQr] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function startBot() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/bots/${bot.id}/start`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) { setError(data.message); return; }
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function stopBot() {
    setLoading(true);
    setError("");
    try {
      await fetch(`/api/bots/${bot.id}/stop`, { method: "POST" });
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function pollStatus() {
    const res = await fetch(`/api/bots/${bot.id}/status`);
    const data = await res.json();
    if (data.qr) setQr(data.qr);
    if (data.status === "ACTIVE") { setQr(null); router.refresh(); }
  }

  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center gap-3 flex-wrap">
          {bot.status === "INACTIVE" || bot.status === "ERROR" ? (
            <Button onClick={startBot} loading={loading} disabled={plan === "FREE"}>
              Conectar WhatsApp
            </Button>
          ) : bot.status === "ACTIVE" ? (
            <Button variant="destructive" onClick={stopBot} loading={loading}>
              Desconectar
            </Button>
          ) : (
            <Button variant="secondary" onClick={pollStatus} loading={loading}>
              Verificar QR Code
            </Button>
          )}
        </div>

        {error && (
          <p className="mt-3 text-sm text-red-500 dark:text-red-400">{error}</p>
        )}

        {qr && (
          <div className="mt-4">
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-2">
              Escaneie o QR Code com seu WhatsApp:
            </p>
            <img
              src={qr}
              alt="QR Code"
              className="w-48 h-48 border border-zinc-200 dark:border-zinc-700 rounded-lg bg-white p-1"
            />
          </div>
        )}

        {plan === "FREE" && (
          <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-600">
            Faça upgrade do plano para ativar o bot
          </p>
        )}
      </CardContent>
    </Card>
  );
}
