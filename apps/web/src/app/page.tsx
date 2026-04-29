import Link from "next/link";
import { Button } from "@/components/ui/button";
import { LandingNav } from "@/components/landing-nav";
import { PLANS } from "@/lib/plans";
import { formatPrice } from "@/lib/utils";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <LandingNav />

      {/* Hero */}
      <section className="max-w-4xl mx-auto text-center px-4 sm:px-6 py-16 sm:py-24 lg:py-28">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-brand-950/60 text-brand-400 border border-brand-800/60 mb-6 sm:mb-8">
          <span className="w-1.5 h-1.5 rounded-full bg-brand-400 animate-pulse" />
          Powered by Gemini AI
        </span>
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-zinc-900 dark:text-zinc-50 leading-tight mb-5 sm:mb-6 tracking-tight">
          Automatize seu atendimento
          <br className="hidden sm:block" />
          {" "}
          <span className="text-brand-500">no WhatsApp</span> com IA
        </h1>
        <p className="text-base sm:text-xl text-zinc-500 dark:text-zinc-400 mb-8 sm:mb-10 max-w-2xl mx-auto leading-relaxed">
          Crie chatbots inteligentes, configure respostas automáticas e deixe a inteligência artificial cuidar do seu atendimento 24/7.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link href="/register" className="w-full sm:w-auto">
            <Button size="lg" className="w-full sm:w-auto">
              Criar conta grátis
            </Button>
          </Link>
          <Link href="#pricing" className="w-full sm:w-auto">
            <Button variant="outline" size="lg" className="w-full sm:w-auto">
              Ver planos
            </Button>
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="bg-zinc-100 dark:bg-zinc-900/50 border-y border-zinc-200 dark:border-zinc-800 py-14 sm:py-20 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <p className="text-xs font-semibold tracking-widest text-zinc-500 dark:text-zinc-600 uppercase text-center mb-4">
            Recursos
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-center text-zinc-900 dark:text-zinc-100 mb-10 sm:mb-12 tracking-tight">
            Tudo que você precisa
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {[
              {
                title: "Respostas Automáticas",
                desc: "Configure gatilhos por palavras-chave ou regex para responder automaticamente.",
                icon: "💬",
              },
              {
                title: "IA com Gemini",
                desc: "Chatbot inteligente alimentado pelo Gemini Flash. Respostas naturais e contextuais.",
                icon: "✦",
              },
              {
                title: "Múltiplos Bots",
                desc: "Gerencie vários números de WhatsApp em um painel centralizado.",
                icon: "⊕",
              },
            ].map((f) => (
              <div
                key={f.title}
                className="bg-white dark:bg-zinc-900 p-5 sm:p-6 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:border-brand-600/40 transition-colors"
              >
                <div className="w-10 h-10 gradient-brand rounded-lg mb-4 flex items-center justify-center text-white text-lg shrink-0">
                  {f.icon}
                </div>
                <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 mb-1.5">{f.title}</h3>
                <p className="text-zinc-500 dark:text-zinc-500 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-16 sm:py-24 px-4 sm:px-6 bg-zinc-50 dark:bg-zinc-950">
        <div className="max-w-5xl mx-auto">
          <p className="text-xs font-semibold tracking-widest text-zinc-500 dark:text-zinc-600 uppercase text-center mb-4">
            Preços
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-center text-zinc-900 dark:text-zinc-100 mb-3 tracking-tight">
            Planos simples e transparentes
          </h2>
          <p className="text-center text-zinc-500 dark:text-zinc-500 mb-10 sm:mb-14 text-sm sm:text-base">
            Comece pequeno, escale conforme cresce
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Object.values(PLANS).map((plan) => {
              const isPopular = plan.id === "MEDIUM";
              return (
                <div
                  key={plan.id}
                  className={[
                    "rounded-xl border p-5 sm:p-6 flex flex-col",
                    isPopular
                      ? "border-brand-600 dark:border-brand-700 bg-brand-950/20 dark:bg-brand-950/40 ring-1 ring-brand-600/40 sm:scale-[1.02]"
                      : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900",
                  ].join(" ")}
                >
                  {isPopular && (
                    <span className="text-xs font-semibold text-brand-500 uppercase tracking-widest mb-2">
                      Mais popular
                    </span>
                  )}
                  <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">{plan.name}</h3>
                  <p className="text-zinc-500 dark:text-zinc-500 text-sm mt-1 mb-4 sm:mb-5">{plan.description}</p>
                  <div className="mb-5 sm:mb-6">
                    <span className="text-3xl sm:text-4xl font-bold text-zinc-900 dark:text-zinc-50">
                      {formatPrice(plan.price)}
                    </span>
                    <span className="text-zinc-500 dark:text-zinc-500 text-sm">/mês</span>
                  </div>
                  <ul className="space-y-2 sm:space-y-2.5 mb-6 sm:mb-8 flex-1">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2.5 text-sm text-zinc-600 dark:text-zinc-400">
                        <span className="text-brand-500 font-bold mt-px shrink-0">✓</span>
                        {f}
                      </li>
                    ))}
                  </ul>
                  <Link href="/register">
                    <Button variant={isPopular ? "primary" : "outline"} className="w-full">
                      Começar com {plan.name}
                    </Button>
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <footer className="border-t border-zinc-200 dark:border-zinc-800 py-6 sm:py-8 text-center text-sm text-zinc-500 dark:text-zinc-600 bg-zinc-50 dark:bg-zinc-950 px-4">
        © {new Date().getFullYear()} CalleIA. Todos os direitos reservados.
      </footer>
    </div>
  );
}
