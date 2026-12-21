import ReactMarkdown from "react-markdown";
import ToolCall from "@/components/coach/ToolCall";
import { cn } from "@/lib/utils";

const MARKDOWN = {
  p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
  ul: ({ children }) => <ul className="mb-2 list-disc space-y-1 pl-4 last:mb-0">{children}</ul>,
  ol: ({ children }) => <ol className="mb-2 list-decimal space-y-1 pl-4 last:mb-0">{children}</ol>,
  strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
  code: ({ children }) => (
    <code className="rounded bg-background/60 px-1 py-0.5 font-mono text-[11.5px]">{children}</code>
  ),
};

export default function MessageBubble({ message }) {
  const isUser = message.role === "user";

  return (
    <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed",
          isUser ? "bg-primary/15 text-foreground" : "border border-border/60 bg-secondary text-foreground",
        )}
      >
        {message.content &&
          (isUser ? (
            <p className="whitespace-pre-wrap">{message.content}</p>
          ) : (
            <ReactMarkdown components={MARKDOWN}>{message.content}</ReactMarkdown>
          ))}

        {message.tool_calls?.map((toolCall, index) => <ToolCall key={index} toolCall={toolCall} />)}
      </div>
    </div>
  );
}