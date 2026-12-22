import { cn } from "@/lib/utils";

export default function Panel({ eyebrow, title, action, className, bodyClassName, children }) {
  return (
    <section className={cn("rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6", className)}>
      {(title || action) && (
        <header className="mb-5 flex items-start justify-between gap-4">
          <div className="min-w-0">
            {eyebrow && (
              <p className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-muted-foreground">{eyebrow}</p>
            )}
            {title && <h2 className="mt-1.5 truncate font-heading text-[15px] font-medium text-foreground">{title}</h2>}
          </div>
          {action}
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}