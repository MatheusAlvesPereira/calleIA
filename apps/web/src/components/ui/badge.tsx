import { clsx } from "clsx";

type BadgeVariant = "default" | "success" | "warning" | "error" | "info";

interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}

export function Badge({ variant = "default", children, className }: BadgeProps) {
  return (
    <span
      className={clsx(
        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
        {
          "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400":
            variant === "default",
          "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400":
            variant === "success",
          "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400":
            variant === "warning",
          "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400":
            variant === "error",
          "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-400":
            variant === "info",
        },
        className
      )}
    >
      {children}
    </span>
  );
}
