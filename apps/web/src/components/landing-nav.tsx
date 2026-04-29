"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export function LandingNav() {
  const [open, setOpen] = useState(false);

  return (
    <nav className="border-b border-zinc-200 dark:border-zinc-800 sticky top-0 z-20 bg-zinc-50/90 dark:bg-zinc-950/90 backdrop-blur-sm">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 gradient-brand rounded-lg flex items-center justify-center text-white font-bold text-sm">
            C
          </div>
          <span className="font-bold text-lg text-zinc-900 dark:text-zinc-100 tracking-tight">
            CalleIA
          </span>
        </Link>

        {/* Desktop actions */}
        <div className="hidden sm:flex items-center gap-2">
          <ThemeToggle />
          <Link href="/login">
            <Button variant="ghost" size="sm">Entrar</Button>
          </Link>
          <Link href="/register">
            <Button size="sm">Começar grátis</Button>
          </Link>
        </div>

        {/* Mobile: theme toggle + hamburger */}
        <div className="flex sm:hidden items-center gap-1">
          <ThemeToggle />
          <button
            onClick={() => setOpen((v) => !v)}
            className="p-2 rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:hover:text-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            aria-label={open ? "Fechar menu" : "Abrir menu"}
          >
            {open ? (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile dropdown */}
      {open && (
        <div className="sm:hidden border-t border-zinc-200 dark:border-zinc-800 px-4 py-4 flex flex-col gap-2 bg-zinc-50 dark:bg-zinc-950">
          <Link href="/login" onClick={() => setOpen(false)}>
            <Button variant="ghost" size="md" className="w-full justify-center">
              Entrar
            </Button>
          </Link>
          <Link href="/register" onClick={() => setOpen(false)}>
            <Button size="md" className="w-full justify-center">
              Começar grátis
            </Button>
          </Link>
        </div>
      )}
    </nav>
  );
}
