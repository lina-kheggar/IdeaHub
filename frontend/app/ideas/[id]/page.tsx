import { Suspense } from "react";
import IdeaDetailsClient from "./IdeaDetailsClient";

async function IdeaDetailsLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <IdeaDetailsClient ideaId={Number(id)} />;
}

export default function IdeaDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#090b0a] p-10 text-center text-sm text-[#89958c]">
          Loading idea...
        </div>
      }
    >
      <IdeaDetailsLoader params={params} />
    </Suspense>
  );
}
