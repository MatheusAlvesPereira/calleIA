"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function CreateBotForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    description: "",
    phoneNumber: "",
    aiEnabled: false,
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/bots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.message ?? "Erro ao criar bot");
        return;
      }

      router.push(`/bots/${data.id}`);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="p-3 text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg">
          {error}
        </div>
      )}

      <Input
        id="name"
        label="Nome do Bot"
        placeholder="Ex: Atendimento Principal"
        value={form.name}
        onChange={(e) => setForm({ ...form, name: e.target.value })}
        required
      />

      <Input
        id="description"
        label="Descrição (opcional)"
        placeholder="Descreva o propósito do bot"
        value={form.description}
        onChange={(e) => setForm({ ...form, description: e.target.value })}
      />

      <Input
        id="phoneNumber"
        label="Número WhatsApp"
        placeholder="+55 11 99999-9999"
        value={form.phoneNumber}
        onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
        required
      />

      <label className="flex items-center gap-3 cursor-pointer p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors">
        <input
          type="checkbox"
          checked={form.aiEnabled}
          onChange={(e) => setForm({ ...form, aiEnabled: e.target.checked })}
          className="w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 text-brand-600 focus:ring-brand-500 bg-white dark:bg-zinc-900"
        />
        <div>
          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Habilitar IA (Gemini)</p>
          <p className="text-xs text-zinc-500 dark:text-zinc-500 mt-0.5">
            O bot responderá usando inteligência artificial
          </p>
        </div>
      </label>

      <Button type="submit" loading={loading} className="w-full">
        Criar Bot
      </Button>
    </form>
  );
}
