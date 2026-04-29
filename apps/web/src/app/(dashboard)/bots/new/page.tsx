import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Header } from "@/components/dashboard/header";
import { Card, CardContent } from "@/components/ui/card";
import { CreateBotForm } from "@/components/bots/create-bot-form";
import { canCreateBot } from "@/lib/plans";
import type { PlanType } from "@calleai/types";

export default async function NewBotPage() {
  const session = await getServerSession(authOptions);

  const [user, botCount] = await Promise.all([
    prisma.user.findUnique({ where: { id: session!.user.id }, select: { plan: true } }),
    prisma.bot.count({ where: { userId: session!.user.id } }),
  ]);

  if (!canCreateBot(user!.plan as PlanType, botCount)) {
    redirect("/billing");
  }

  return (
    <div>
      <Header title="Novo Bot" description="Configure seu bot de WhatsApp" />
      <div className="p-6 max-w-lg">
        <Card>
          <CardContent className="p-6">
            <CreateBotForm />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
