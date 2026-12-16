"use client";

import AppShell from "@/components/AppShell";
import IdeaFeedClient from "@/components/IdeaFeedClient";

export default function EventsPage() {
  return (
    <AppShell title="Events" subtitle="Categories / Events">
      <IdeaFeedClient
        fixedCategory="Events"
        showCategoryFilter={false}
        heading="Events ideas"
        subheading="Hackathons, talks, competitions, and community gatherings."
      />
    </AppShell>
  );
}
