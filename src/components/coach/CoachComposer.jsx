import { useState } from "react";
import { ArrowUp } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function CoachComposer({ onSend, disabled }) {
  const [value, setValue] = useState("");
  const [sending, setSending] = useState(false);

  const submit = async () => {
    const text = value.trim();
    if (!text || disabled || sending) return;
    setSending(true);
    setValue("");
    try {
      await onSend(text);
    } catch {
      setValue(text);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="border-t border-border/70 px-3 py-3">
      <div className="flex items-end gap-2">
        <textarea
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              submit();
            }
          }}
          rows={2}
          placeholder="Ask about a week, a run, or the forecast…"
          className="max-h-32 min-h-[52px] flex-1 resize-none rounded-xl border border-border/70 bg-background px-3 py-2 text-[13px] text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring"
        />
        <Button
          type="button"
          onClick={submit}
          disabled={disabled || sending || !value.trim()}
          size="icon"
          className="h-9 w-9 shrink-0 rounded-xl"
          aria-label="Send message"
        >
          <ArrowUp className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
      <p className="mt-1.5 px-1 font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
        Read-only · from your monday boards and Open-Meteo
      </p>
    </div>
  );
}