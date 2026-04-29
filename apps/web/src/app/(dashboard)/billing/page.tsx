"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { Header } from "@/components/dashboard/header";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PLANS } from "@/lib/plans";
import { formatPrice } from "@/lib/utils";

export default function BillingPage() {
  const { data: session } = useSession();
  const [loading, setLoading] = useState<string | null>(null);

  async function handleCheckout(plan: "BASIC" | "MEDIUM" | "PRO") {
    setLoading(plan);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
    } finally {
      setLoading(null);
    }
  }

  async function handlePortal() {
    setLoading("portal");
    try {
      const res = await fetch("/api/billing/portal", { method: "POST" });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
    } finally {
      setLoading(null);
    }
  }

  const currentPlan = session?.user.plan ?? "FREE";

  return (
    <div>
      <Header title="Plano & Billing" description="Gerencie sua assinatura" />

      <div className="p-4 sm:p-6 space-y-5 sm:space-y-6">
        {/* Current plan bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-500 uppercase tracking-wide">
              Plano atual
            </p>
            <p className="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">
              {currentPlan}
            </p>
          </div>
          {currentPlan !== "FREE" && (
            <Button
              variant="outline"
              size="sm"
              onClick={handlePortal}
              loading={loading === "portal"}
              className="w-full sm:w-auto"
            >
              Gerenciar assinatura
            </Button>
          )}
        </div>

        {/* Plan cards — 1 col mobile, 2 col tablet, 3 col desktop */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {(Object.entries(PLANS) as [string, typeof PLANS[keyof typeof PLANS]][]).map(([key, plan]) => {
            const isCurrent = currentPlan === key;
            const isPopular = key === "MEDIUM";

            return (
              <Card
                key={key}
                className={isCurrent
                  ? "ring-2 ring-brand-600 dark:ring-brand-700 border-brand-600 dark:border-brand-700"
                  : ""}
              >
                <CardContent className="p-5 sm:p-6">
                  <div className="flex items-center gap-2 mb-3 min-h-[20px]">
                    {isCurrent && <Badge variant="success">Plano atual</Badge>}
                    {isPopular && !isCurrent && <Badge variant="info">Mais popular</Badge>}
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold text-zinc-900 dark:text-zinc-100">
                    {plan.name}
                  </h3>
                  <p className="text-zinc-500 dark:text-zinc-500 text-xs sm:text-sm mt-1 mb-4 sm:mb-5">
                    {plan.description}
                  </p>
                  <div className="mb-4 sm:mb-5">
                    <span className="text-2xl sm:text-3xl font-bold text-zinc-900 dark:text-zinc-50">
                      {formatPrice(plan.price)}
                    </span>
                    <span className="text-zinc-500 dark:text-zinc-500 text-sm">/mês</span>
                  </div>
                  <ul className="space-y-2">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
                        <span className="text-brand-500 font-bold shrink-0 mt-px">✓</span>
                        {f}
                      </li>
                    ))}
                  </ul>
                </CardContent>
                <CardFooter>
                  {isCurrent ? (
                    <Button variant="secondary" className="w-full" disabled>
                      Plano atual
                    </Button>
                  ) : (
                    <Button
                      className="w-full"
                      variant={isPopular ? "primary" : "outline"}
                      onClick={() => handleCheckout(key as "BASIC" | "MEDIUM" | "PRO")}
                      loading={loading === key}
                    >
                      Assinar {plan.name}
                    </Button>
                  )}
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
