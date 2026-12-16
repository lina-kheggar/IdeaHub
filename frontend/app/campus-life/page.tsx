"use client";

import AppShell from "@/components/AppShell";
import IdeaFeedClient from "@/components/IdeaFeedClient";

export default function CampusLifePage() {
  return (
    <AppShell title="Campus Life" subtitle="Categories / Campus Life">
      <IdeaFeedClient
        fixedCategory="Campus Life"
        showCategoryFilter={false}
        heading="Campus Life ideas"
        subheading="Improvements for student spaces, club culture, and daily campus experience."
      />
    </AppShell>
  );
}
