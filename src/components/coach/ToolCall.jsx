import { useState } from "react";
import { Check, ChevronRight, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";

const FAILED = ["failed", "error"];

function parse(value) {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

export default function ToolCall({ toolCall }) {
  const [open, setOpen] = useState(false);
  const results = parse(toolCall.results);
  const failed =
    FAILED.includes(toolCall.status) ||
    results?.success === false ||
    typeof results?.error === "string";
  const running = !toolCall.status || ["pending", "running", "in_progress"].includes(toolCall.status);
  const label = (toolCall.name || "tool").replace(/_/g, " ");
  const params = parse(toolCall.arguments_string);

  return (
    <div className="mt-2 rounded-lg border border-border/60 bg-background/40 px-2.5 py-1.5 text-[11px]">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center gap-1.5 text-left text-muted-foreground"
      >
        {running ? (
          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
        ) : failed ? (
          <X className="h-3 w-3 text-destructive" aria-hidden="true" />
        ) : (
          <Check className="h-3 w-3 text-chart-2" aria-hidden="true" />
        )}
        <span className="font-mono uppercase tracking-[0.14em]">{label}</span>
        <ChevronRight className={cn("ml-auto h-3 w-3 transition-transform", open && "rotate-90")} aria-hidden="true" />
      </button>

      {open && (
        <div className="mt-2 space-y-1.5 border-t border-border/60 pt-2">
          <pre className="whitespace-pre-wrap break-words font-mono text-[10px] text-muted-foreground">
            {typeof params === "string" ? params : JSON.stringify(params ?? {}, null, 2)}
          </pre>
          <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words font-mono text-[10px] text-foreground/80">
            {typeof results === "string" ? results : JSON.stringify(results ?? {}, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}