interface HeaderProps {
  title: string;
  description?: string;
}

export function Header({ title, description }: HeaderProps) {
  return (
    <div className="px-4 sm:px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950">
      <h1 className="text-base sm:text-lg font-semibold text-zinc-900 dark:text-zinc-100 truncate">
        {title}
      </h1>
      {description && (
        <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-500 mt-0.5 truncate">
          {description}
        </p>
      )}
    </div>
  );
}
