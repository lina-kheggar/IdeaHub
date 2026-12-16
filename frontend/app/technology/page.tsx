"use client";

import AppShell from "@/components/AppShell";
import IdeaFeedClient from "@/components/IdeaFeedClient";

export default function TechnologyPage() {
  return (
    <AppShell title="Technology" subtitle="Categories / Technology">
      <IdeaFeedClient
        fixedCategory="Technology"
        showCategoryFilter={false}
        heading="Technology ideas"
        subheading="Engineering tools, workshops, open-source projects, and technical initiatives."
      />
    </AppShell>
  );
}
