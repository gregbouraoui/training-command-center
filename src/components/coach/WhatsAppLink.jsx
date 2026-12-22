import { base44 } from "@/api/base44Client";
import { MessageCircle } from "lucide-react";

export default function WhatsAppLink({ className }) {
  const href = base44.agents.getWhatsAppConnectURL("ultra_coach");

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={
        className ||
        "inline-flex h-9 items-center gap-2 rounded-xl border border-border bg-card px-3 text-[11px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
      }
    >
      <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
      WhatsApp
    </a>
  );
}