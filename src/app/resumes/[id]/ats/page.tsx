import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { AtsChecker } from "@/components/resumes/ats-checker";

type Props = { params: Promise<{ id: string }> };

export default function AtsPage({ params }: Props) {
  return (
    <>
      <AppHeader active="resumes" />
      <main className="mx-auto w-full max-w-4xl px-4 py-6">
        <Suspense fallback={<div className="h-40 animate-pulse rounded-lg bg-muted" />}>
          <AtsBody params={params} />
        </Suspense>
      </main>
    </>
  );
}

async function AtsBody({ params }: Props) {
  const { id } = await params;
  return <AtsChecker resumeId={id} />;
}