import { useEffect, useRef } from "react";
import { Mountain } from "lucide-react";
import MessageBubble from "@/components/coach/MessageBubble";

const STARTERS = [
  "What is my next run and how far?",
  "How are my long runs building?",
  "Will it be windy for my next long run?",
];

export default function CoachMessages({ messages, loading, error, onSend }) {
  const scrollRef = useRef(null);

  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages]);

  const waiting = messages.length > 0 && messages[messages.length - 1].role === "user";

  return (
    <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
      {loading && <p className="text-[12.5px] text-muted-foreground">Opening your coach…</p>}

      {error && <p className="text-[12.5px] text-destructive">{error}</p>}

      {!loading && !error && messages.length === 0 && (
        <div className="mx-auto max-w-md py-8 text-center">
          <span className="mx-auto grid h-10 w-10 place-items-center rounded-xl bg-primary/12 ring-1 ring-primary/25">
            <Mountain className="h-5 w-5 text-primary" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <h3 className="mt-3 font-heading text-[15px] font-medium text-foreground">Ultra Coach</h3>
          <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">
            Ask about your synced plan, a week's mileage, or the forecast for a run. Answers come only from your
            monday boards and live Open-Meteo conditions.
          </p>
          <div className="mt-4 space-y-2">
            {STARTERS.map((starter) => (
              <button
                key={starter}
                type="button"
                onClick={() => onSend(starter)}
                className="block w-full rounded-xl border border-border bg-card px-3 py-2 text-left text-[12.5px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                {starter}
              </button>
            ))}
          </div>
        </div>
      )}

      {messages.map((message, index) => (
        <MessageBubble key={message.id || index} message={message} />
      ))}

      {waiting && (
        <p className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" aria-hidden="true" />
          Coach is reading your plan
        </p>
      )}
    </div>
  );
}