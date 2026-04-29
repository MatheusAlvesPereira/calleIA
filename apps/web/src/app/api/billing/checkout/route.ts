import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { stripe, createOrRetrieveCustomer } from "@/lib/stripe";
import { PLANS } from "@/lib/plans";
import type { PlanType } from "@calleai/types";

const checkoutSchema = z.object({
  plan: z.enum(["BASIC", "MEDIUM", "PRO"]),
});

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const { plan } = checkoutSchema.parse(body);

    const customerId = await createOrRetrieveCustomer(session.user.id, session.user.email!);

    const stripeSession = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: "subscription",
      payment_method_types: ["card"],
      line_items: [{ price: PLANS[plan as Exclude<PlanType, "FREE">].stripePriceId, quantity: 1 }],
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/billing?success=true`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/billing?canceled=true`,
      metadata: { userId: session.user.id, plan },
      subscription_data: {
        metadata: { userId: session.user.id, plan },
      },
    });

    return NextResponse.json({ url: stripeSession.url });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ message: "Plano inválido" }, { status: 400 });
    }
    return NextResponse.json({ message: "Erro ao criar sessão de pagamento" }, { status: 500 });
  }
}
