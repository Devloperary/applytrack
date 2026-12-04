import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { Briefcase } from "lucide-react";
import { cn } from "@/lib/utils";

type NavKey = "board" | "analytics" | "resumes";

const NAV: { key: NavKey; label: string; href?: string; soon?: boolean }[] = [
  { key: "board", label: "Board", href: "/" },
  { key: "analytics", label: "Analytics", href: "/analytics" },
  { key: "resumes", label: "Resumes", soon: true },
];

export function AppHeader({ active = "board" }: { active?: NavKey }) {
  return (
    <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-6 px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Briefcase className="size-4" />
          </span>
          ApplyTrack
        </Link>

        <nav className="hidden items-center gap-1 text-sm md:flex">
          {NAV.map((item) =>
            item.soon || !item.href ? (
              <span
                key={item.key}
                className="flex cursor-not-allowed items-center gap-1.5 rounded-md px-3 py-1.5 text-muted-foreground"
              >
                {item.label}
                <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] uppercase tracking-wide">Soon</span>
              </span>
            ) : (
              <Link
                key={item.key}
                href={item.href}
                aria-current={item.key === active ? "page" : undefined}
                className={cn(
                  "rounded-md px-3 py-1.5 transition-colors",
                  item.key === active ? "bg-muted font-medium" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {item.label}
              </Link>
            )
          )}
        </nav>

        <div className="ml-auto">
          <UserButton />
        </div>
      </div>
    </header>
  );
}