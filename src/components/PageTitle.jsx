export default function PageTitle({ eyebrow, title, description, action }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && (
          <p className="font-mono text-[9.5px] uppercase tracking-[0.22em] text-primary">{eyebrow}</p>
        )}
        <h1 className="mt-2 font-display text-[2rem] leading-none tracking-tight text-foreground sm:text-[2.4rem]">
          {title}
        </h1>
        {description && (
          <p className="mt-2.5 max-w-xl text-[12.5px] leading-relaxed text-muted-foreground">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}