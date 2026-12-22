import MessageContent from "@/components/coach/MessageContent";
import ToolCall from "@/components/coach/ToolCall";
import { cn } from "@/lib/utils";

export default function MessageBubble({ message }) {
  const isUser = message.role === "user";

  return (
    <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[13.5px]",
          isUser ? "bg-primary/15 text-foreground" : "border border-border/60 bg-secondary text-foreground",
        )}
      >
        {message.content &&
          (isUser ? (
            <p className="whitespace-pre-wrap leading-[1.6]">{message.content}</p>
          ) : (
            <MessageContent content={message.content} />
          ))}

        {message.tool_calls?.map((toolCall, index) => <ToolCall key={index} toolCall={toolCall} />)}
      </div>
    </div>
  );
}