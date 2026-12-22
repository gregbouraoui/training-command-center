import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { base44 } from "@/api/base44Client";
import CoachComposer from "@/components/coach/CoachComposer";
import CoachMessages from "@/components/coach/CoachMessages";
import { Button } from "@/components/ui/button";

const AGENT = "ultra_coach";

function newest(conversations) {
  const list = Array.isArray(conversations) ? conversations : conversations?.items || [];
  return (
    [...list].sort((a, b) =>
      String(b.updated_date || b.created_date || "").localeCompare(String(a.updated_date || a.created_date || "")),
    )[0] || null
  );
}

const newConversation = () =>
  base44.agents.createConversation({
    agent_name: AGENT,
    metadata: { name: "Ultra Coach", description: "Training questions" },
  });

export default function CoachChat() {
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const existing = newest(await base44.agents.listConversations({ agent_name: AGENT }));
        const active = existing || (await newConversation());
        if (!cancelled) setConversation(active);
      } catch (err) {
        if (!cancelled) setError(err?.message || "Could not open the coach.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!conversation?.id) return;
    setMessages(conversation.messages || []);
    return base44.agents.subscribeToConversation(conversation.id, (data) => {
      setMessages(data?.messages || []);
    });
  }, [conversation?.id]);

  const send = async (text) => {
    if (!conversation) return;
    await base44.agents.addMessage(conversation, { role: "user", content: text });
  };

  const startNew = async () => {
    const fresh = await newConversation();
    setMessages([]);
    setConversation(fresh);
  };

  return (
    <section className="mt-6 flex h-[68vh] min-h-[460px] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
        <p className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-muted-foreground">Ultra Coach</p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={startNew}
          className="h-7 gap-1.5 px-2 text-[11px] text-muted-foreground hover:text-foreground"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          New chat
        </Button>
      </header>

      <CoachMessages messages={messages} loading={loading} error={error} onSend={send} />
      <CoachComposer onSend={send} disabled={!conversation} />
    </section>
  );
}