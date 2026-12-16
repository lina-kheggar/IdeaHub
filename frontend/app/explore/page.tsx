"use client";

import AppShell from "@/components/AppShell";
import IdeaFeedClient from "@/components/IdeaFeedClient";

export default function ExplorePage() {
  return (
    <AppShell title="Explore Ideas" subtitle="Community / Explore">
      <IdeaFeedClient
        heading="Explore all approved ideas"
        subheading="Search by keyword, filter by category, or sort by popularity."
      />
    </AppShell>
  );
}
