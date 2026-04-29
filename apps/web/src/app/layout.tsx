import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "CalleIA — Automação WhatsApp com IA",
  description: "Crie chatbots inteligentes para WhatsApp com IA. Automatize atendimentos, crie respostas automáticas e muito mais.",
  keywords: ["whatsapp", "chatbot", "automação", "ia", "inteligência artificial"],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body className={inter.className}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
