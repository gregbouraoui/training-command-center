import { createFileRoute } from "@tanstack/react-router";
import CoachChat from "@/components/coach/CoachChat";
import WhatsAppLink from "@/components/coach/WhatsAppLink";
import PageTitle from "@/components/PageTitle";

export const Route = createFileRoute("/_authed/coach")({
  head: () => ({ meta: [{ title: "Ultra Coach · Moab 50" }] }),
  component: CoachPage,
});

function CoachPage() {
  return (
    <div>
      <PageTitle
        eyebrow="Ask the coach"
        title="Ultra Coach"
        description="Read-only answers from your synced monday plan and live run conditions."
        action={<WhatsAppLink />}
      />
      <CoachChat />
    </div>
  );
}