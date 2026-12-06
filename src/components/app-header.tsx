"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton, useAuth } from "@clerk/nextjs";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

const LINKS = [
  { label: "Home", href: "/" },
  { label: "Dashboard", href: "/dashboard" },
  { label: "Analytics", href: "/analytics" },
  { label: "Resumes", href: "/resumes" },
];

export function AppHeader() {
  const pathname = usePathname();
  const { isSignedIn } = useAuth();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-4 z-50 mx-auto w-full max-w-7xl px-4">
      <nav className="mt-2 flex items-center justify-between rounded-2xl border border-neutral-200 bg-white/90 px-4 py-2 shadow-sm backdrop-blur-xl">
        {/* Logo */}
        <Link
          href="/dashboard"
          className="flex items-center gap-2 font-semibold text-neutral-900"
        >
          <span className="m-1 grid size-10 place-items-center rounded-xl bg-[#167D8D] text-sm font-bold text-white shadow-sm">
            AT
          </span>
          <span className="text-base tracking-tight">ApplyTrack</span>
        </Link>

        {/* Desktop Navigation */}
        <ul className="hidden items-center gap-10 md:flex">
          {LINKS.map((link) => {
            const active = isActive(link.href);

            return (
              <li key={link.href}>
                <motion.div
                  whileHover={{ y: -2 }}
                  transition={{
                    type: "spring",
                    stiffness: 400,
                    damping: 20,
                  }}
                >
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group relative block py-2 text-sm font-medium transition-colors",
                      active
                        ? "text-[#167D8D]"
                        : "text-neutral-500 hover:text-neutral-900",
                    )}
                  >
                    {link.label}

                    <span
                      className={cn(
                        "absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full transition-all duration-300",
                        active
                          ? "bg-[#167D8D]"
                          : "bg-transparent group-hover:bg-neutral-300",
                      )}
                    />
                  </Link>
                </motion.div>
              </li>
            );
          })}
        </ul>

        {/* Right Actions */}
        <div className="flex items-center gap-3">
          {!isSignedIn && (
            <>
              <Link
                href="/sign-up"
                onClick={() => setOpen(false)}
                className="block rounded-lg border border-[#167D8D] bg-white px-3 py-2.5 text-center text-sm font-medium text-[#167D8D] transition hover:bg-[#167D8D]/5"
              >
                Sign up
              </Link>

              <Link
                href="/sign-in"
                onClick={() => setOpen(false)}
                className="block rounded-lg bg-[#167D8D] px-3 py-2.5 text-center text-sm font-medium text-white transition hover:bg-[#126977]"
              >
                Sign in
              </Link>
            </>
          )}

          <div className="hidden md:block">
            <UserButton
              appearance={{
                elements: {
                  avatarBox: "size-9",
                },
              }}
            />
          </div>

          {/* Mobile Menu Toggle */}
          <button
            className="rounded-lg p-2 text-neutral-700 transition-colors hover:bg-neutral-100 md:hidden"
            onClick={() => setOpen((prev) => !prev)}
            aria-label="Toggle menu"
            aria-expanded={open}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </nav>

      {/* Mobile Navigation */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="mt-2 rounded-2xl border border-neutral-200 bg-white/95 p-3 shadow-lg backdrop-blur-xl md:hidden"
          >
            <ul className="flex flex-col gap-1">
              {LINKS.map((link) => {
                const active = isActive(link.href);

                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={() => setOpen(false)}
                      className={cn(
                        "block rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                        active
                          ? "bg-[#167D8D]/10 text-[#167D8D]"
                          : "text-neutral-600 hover:bg-neutral-100",
                      )}
                    >
                      {link.label}
                    </Link>
                  </li>
                );
              })}

              <li>
                {!isSignedIn && (
                  <>
                    <Link
                      href="/sign-up"
                      onClick={() => setOpen(false)}
                      className="block rounded-lg border border-[#167D8D] bg-white px-3 py-2.5 text-center text-sm font-medium text-[#167D8D] transition hover:bg-[#167D8D]/5"
                    >
                      Sign up
                    </Link>

                    <Link
                      href="/sign-in"
                      onClick={() => setOpen(false)}
                      className="block rounded-lg bg-[#167D8D] px-3 py-2.5 text-center text-sm font-medium text-white transition hover:bg-[#126977]"
                    >
                      Sign in
                    </Link>
                  </>
                )}
              </li>
            </ul>

            <div className="mt-3 flex items-center gap-3 border-t border-neutral-200 px-3 pt-3">
              <UserButton />
              <span className="text-sm text-neutral-600">Your account</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
