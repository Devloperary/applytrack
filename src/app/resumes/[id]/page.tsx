import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { AppHeader } from "@/components/app-header";
import { ResumeEditor } from "@/components/resumes/resume-editor";
import { getResume } from "@/lib/resume-queries";

type Props = { params: Promise<{ id: string }> };

export default function ResumeEditorPage({ params }: Props) {
  return (
    <>
      <AppHeader active="resumes" />
      <main className="mx-auto max-w-[1600px] px-6 pb-16">
        <Suspense fallback={<EditorSkeleton />}>
          <Editor params={params} />
        </Suspense>
      </main>
    </>
  );
}

async function Editor({ params }: Props) {
  await connection();
  const { userId, redirectToSignIn } = await auth();
  if (!userId) return redirectToSignIn();

  const { id } = await params;
  const resume = await getResume(userId, id);
  if (!resume) notFound();

  return <ResumeEditor initial={resume} />;
}

function EditorSkeleton() {
  return (
    <div className="space-y-6 pt-4">
      <div className="h-10 w-80 animate-pulse rounded-md bg-muted" />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl border bg-card" />
          ))}
        </div>
        <div className="aspect-[210/297] animate-pulse rounded-md bg-muted/60" />
      </div>
    </div>
  );
}