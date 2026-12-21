import { Link } from "@tanstack/react-router";
import { Mountain } from "lucide-react";

export default function Brand({ compact = false }) {
  return (
    <Link to="/" className="flex items-center gap-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/12 ring-1 ring-primary/25">
        <Mountain className="h-[18px] w-[18px] text-primary" strokeWidth={1.75} />
      </span>
      <span className="min-w-0 leading-none">
        <span className="block font-display text-xl tracking-tight text-foreground">Moab 50</span>
        {!compact && (
          <span className="mt-1 block font-mono text-[9px] uppercase tracking-[0.22em] text-muted-foreground">
            Training Command
          </span>
        )}
      </span>
    </Link>
  );
}