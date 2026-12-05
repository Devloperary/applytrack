import { Suspense } from "react";
import { connection } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { AppHeader } from "@/components/app-header";
import { ImportResumeButton } from "@/components/resumes/import-resume-button";
import { NewResumeButton, ResumeList } from "@/components/resumes/resume-list";
import { listResumes } from "@/lib/resume-queries";

export default function ResumesPage() {
  return (
    <>
      <AppHeader active="resumes" />
      <main className="mx-auto max-w-[1600px] space-y-6 px-6 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Resumes</h1>
            <p className="text-sm text-muted-foreground">
              Each resume is one version. Duplicate one to tailor it for a role.
            </p>
          </div>
          <div className="flex gap-2">
            <ImportResumeButton />
            <NewResumeButton />
          </div>
        </div>

        <Suspense fallback={<ResumesSkeleton />}>
          <Resumes />
        </Suspense>
      </main>
    </>
  );
}

async function Resumes() {
  await connection();
  const { userId, redirectToSignIn } = await auth();
  if (!userId) return redirectToSignIn();

  const resumes = await listResumes(userId);
  return <ResumeList resumes={resumes} />;
}

function ResumesSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-40 animate-pulse rounded-xl border bg-card" />
      ))}
    </div>
  );
}