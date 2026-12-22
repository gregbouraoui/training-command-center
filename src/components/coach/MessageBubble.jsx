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
          isUser ? "bg-primary text-primary-foreground" : "border border-border bg-card text-foreground shadow-sm",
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