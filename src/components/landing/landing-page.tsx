"use client";

import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  FileText,
  CheckCircle2,
  Search,
  Sparkles,
  Target,
  Clock3,
  Plus,
  ChevronRight,
  Menu,
} from "lucide-react";
import { motion } from "motion/react";
import { TypingAnimation } from "@/components/ui/typing-animation";

const applications = [
  {
    company: "Google",
    role: "Software Engineer Intern",
    status: "Interview",
    color: "bg-blue-100 text-blue-700",
    logo: "G",
    date: "Today",
  },
  {
    company: "Microsoft",
    role: "Frontend Developer",
    status: "Applied",
    color: "bg-emerald-100 text-emerald-700",
    logo: "M",
    date: "Yesterday",
  },
  {
    company: "Amazon",
    role: "SDE Intern",
    status: "Under Review",
    color: "bg-amber-100 text-amber-700",
    logo: "a",
    date: "Dec 04",
  },
];

const features = [
  {
    icon: BriefcaseBusiness,
    title: "Application tracking",
    description:
      "Keep every opportunity organized. Track applications, interviews, offers and rejections from one place.",
    number: "01",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Understand your progress",
    description:
      "Visualize your job search with meaningful analytics. Know where you stand and where to improve.",
    number: "02",
  },
  {
    icon: FileText,
    title: "Resume management",
    description:
      "Keep your resumes organized and connect the right version to every job application.",
    number: "03",
  },
];

const steps = [
  {
    number: "01",
    title: "Create your workspace",
    description: "Set up your personal job application dashboard.",
  },
  {
    number: "02",
    title: "Add your applications",
    description: "Save companies, roles, deadlines and application status.",
  },
  {
    number: "03",
    title: "Track your growth",
    description: "Monitor your progress and stay ahead of every opportunity.",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#fafcfb] text-neutral-900">
      {/* HERO */}
      <section
        id="home"
        className="relative mx-auto max-w-7xl px-6 pb-20 pt-24 md:pb-32 md:pt-32"
      >
        <div className="pointer-events-none absolute left-1/2 top-0 -z-0 h-[500px] w-[700px] -translate-x-1/2 rounded-full bg-[#167D8D]/[0.07] blur-[120px]" />

        <div className="relative z-10 mx-auto max-w-4xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mx-auto mb-8 inline-flex items-center gap-2 rounded-full border border-[#167D8D]/20 bg-white px-4 py-2 text-xs font-medium text-[#167D8D] shadow-sm"
          >
            <Sparkles className="size-3.5" />
            Your career journey starts here
            <ArrowUpRight className="size-3.5" />
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="text-3xl font-semibold leading-[1.08] tracking-[-0.055em] sm:text-6xl md:text-8xl"
          >
            Your job search,
            <br />
            <span className="text-[#167D8D]">
              <TypingAnimation
                words={[
                  "finally under control.",
                  "organized in one place.",
                  "ready for your next move.",
                  "easier to manage.",
                ]}
                typeSpeed={65}
                deleteSpeed={35}
                pauseDelay={1800}
                loop
                className="inline-block"
              />
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="mx-auto mt-7 max-w-2xl text-base leading-8 text-neutral-500 md:text-lg"
          >
            Stop managing opportunities across scattered spreadsheets and
            bookmarks. Track applications, organize resumes and understand your
            progress — all in one workspace.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row"
          >
            <Link
              href="/dashboard"
              className="group flex items-center gap-3 rounded-xl bg-[#167D8D] px-7 py-4 text-sm font-semibold text-white shadow-lg shadow-[#167D8D]/20 transition-all hover:-translate-y-1 hover:bg-[#126977]"
            >
              Start tracking for free
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </Link>

            <Link
              href="/dashboard"
              className="flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-7 py-4 text-sm font-semibold text-neutral-700 transition-all hover:border-neutral-300 hover:bg-neutral-50"
            >
              Explore dashboard
              <ArrowUpRight className="size-4" />
            </Link>
          </motion.div>

          <p className="mt-5 text-xs text-neutral-400">
            Built for students, graduates and ambitious professionals.
          </p>
        </div>

        {/* DASHBOARD PREVIEW */}
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.4 }}
          className="relative mx-auto mt-20 max-w-5xl"
        >
          <div className="absolute -inset-4 -z-10 rounded-[30px] bg-[#167D8D]/10 blur-2xl" />

          <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl shadow-neutral-900/[0.07]">
            {/* Browser bar */}
            <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-4">
              <div className="flex items-center gap-2">
                <span className="size-2.5 rounded-full bg-red-400" />
                <span className="size-2.5 rounded-full bg-yellow-400" />
                <span className="size-2.5 rounded-full bg-green-400" />
              </div>

              <div className="hidden rounded-md bg-neutral-50 px-16 py-1.5 text-xs text-neutral-400 sm:block">
                app.applytrack.in/dashboard
              </div>

              <div className="text-xs font-medium text-[#167D8D]">
                ApplyTrack
              </div>
            </div>

            <div className="grid md:grid-cols-[190px_1fr]">
              {/* Sidebar */}
              <aside className="hidden border-r border-neutral-100 bg-[#fcfdfd] p-5 md:block">
                <div className="mb-9 flex items-center gap-2">
                  <span className="grid size-8 place-items-center rounded-lg bg-[#167D8D] text-xs font-bold text-white">
                    AT
                  </span>
                  <span className="text-sm font-semibold">ApplyTrack</span>
                </div>

                <p className="mb-3 text-[10px] font-semibold uppercase tracking-widest text-neutral-400">
                  Workspace
                </p>

                {["Dashboard", "Applications", "Analytics", "Resumes"].map(
                  (item, i) => (
                    <div
                      key={item}
                      className={`mb-2 flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs ${
                        i === 0
                          ? "bg-[#167D8D]/10 font-semibold text-[#167D8D]"
                          : "text-neutral-500"
                      }`}
                    >
                      {i === 0 && <ChartNoAxesCombined className="size-4" />}
                      {i === 1 && <BriefcaseBusiness className="size-4" />}
                      {i === 2 && <Target className="size-4" />}
                      {i === 3 && <FileText className="size-4" />}
                      {item}
                    </div>
                  ),
                )}

                <div className="mt-16 rounded-xl bg-[#167D8D]/5 p-3">
                  <Sparkles className="mb-2 size-4 text-[#167D8D]" />
                  <p className="text-xs font-semibold">Stay organized.</p>
                  <p className="mt-1 text-[10px] leading-5 text-neutral-500">
                    Your next opportunity is waiting.
                  </p>
                </div>
              </aside>

              {/* Dashboard Content */}
              <div className="p-5 sm:p-8">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-neutral-400">Welcome back 👋</p>
                    <h3 className="mt-1 text-xl font-semibold tracking-tight">
                      Your dashboard
                    </h3>
                  </div>

                  <div className="rounded-lg bg-[#167D8D] p-2.5 text-white">
                    <Plus className="size-4" />
                  </div>
                </div>

                {/* Stats */}
                <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    ["Total Applied", "24", "+12%"],
                    ["Interviews", "08", "+3"],
                    ["Offers", "03", "+2"],
                    ["Response Rate", "42%", "+8%"],
                  ].map(([label, value, change]) => (
                    <div
                      key={label}
                      className="rounded-xl border border-neutral-100 bg-white p-3 sm:p-4"
                    >
                      <p className="text-[10px] text-neutral-400 sm:text-xs">
                        {label}
                      </p>
                      <div className="mt-2 flex flex-wrap items-end justify-between gap-1">
                        <span className="text-xl font-semibold tracking-tight sm:text-2xl">
                          {value}
                        </span>
                        <span className="text-[10px] font-medium text-emerald-600">
                          {change}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Applications */}
                <div className="mt-8">
                  <div className="mb-4 flex items-center justify-between">
                    <h4 className="text-sm font-semibold">
                      Recent applications
                    </h4>
                    <span className="text-xs text-[#167D8D]">View all →</span>
                  </div>

                  <div className="overflow-hidden rounded-xl border border-neutral-100">
                    {applications.map((app) => (
                      <div
                        key={app.company}
                        className="flex items-center justify-between gap-2 border-b border-neutral-100 px-3 py-4 last:border-0 sm:px-5"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-neutral-100 text-sm font-bold">
                            {app.logo}
                          </div>

                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold sm:text-sm">
                              {app.company}
                            </p>
                            <p className="truncate text-[10px] text-neutral-400 sm:text-xs">
                              {app.role}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2 sm:gap-5">
                          <span
                            className={`rounded-md px-2 py-1 text-[9px] font-medium sm:text-[10px] ${app.color}`}
                          >
                            {app.status}
                          </span>
                          <span className="hidden text-xs text-neutral-400 sm:block">
                            {app.date}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="absolute -bottom-7 -right-3 hidden rounded-xl border border-neutral-100 bg-white p-4 shadow-xl sm:block md:-right-10">
            <div className="flex items-center gap-3">
              <div className="grid size-9 place-items-center rounded-lg bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="size-5" />
              </div>
              <div>
                <p className="text-xs font-semibold">Application updated!</p>
                <p className="mt-1 text-[10px] text-neutral-400">
                  Your workspace is in sync.
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* FEATURES */}
      <section
        id="features"
        className="border-y border-neutral-100 bg-white py-24"
      >
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#167D8D]">
              Everything in one place
            </p>

            <h2 className="mt-5 text-4xl font-semibold tracking-tight sm:text-5xl">
              Less chaos.
              <br />
              <span className="text-neutral-400">More career progress.</span>
            </h2>

            <p className="mt-5 leading-7 text-neutral-500">
              A smarter way to manage the entire job search process, from your
              first application to your final offer.
            </p>
          </div>

          <div className="mt-16 grid gap-5 md:grid-cols-3">
            {features.map((feature, i) => (
              <motion.div
                key={feature.number}
                initial={{ opacity: 0, y: 25 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.12 }}
                className="group rounded-2xl border border-neutral-200 bg-[#fafcfb] p-8 transition-all duration-300 hover:-translate-y-2 hover:border-[#167D8D]/40 hover:shadow-xl hover:shadow-[#167D8D]/5"
              >
                <div className="flex items-center justify-between">
                  <div className="grid size-12 place-items-center rounded-xl bg-[#167D8D]/10 text-[#167D8D] transition-colors group-hover:bg-[#167D8D] group-hover:text-white">
                    <feature.icon className="size-5" />
                  </div>
                  <span className="text-xs text-neutral-300">
                    {feature.number}
                  </span>
                </div>

                <h3 className="mt-9 text-xl font-semibold tracking-tight">
                  {feature.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-neutral-500">
                  {feature.description}
                </p>

                <div className="mt-8 flex items-center gap-2 text-sm font-medium text-[#167D8D]">
                  Explore feature
                  <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" />
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#167D8D]">
              Simple by design
            </p>

            <h2 className="mt-5 text-4xl font-semibold tracking-tight sm:text-5xl">
              Three steps.
              <span className="text-neutral-400"> One organized you.</span>
            </h2>
          </div>

          <div className="relative mt-20 grid gap-12 md:grid-cols-3 md:gap-8">
            <div className="absolute left-[16%] right-[16%] top-7 hidden border-t border-dashed border-[#167D8D]/30 md:block" />

            {steps.map((step, i) => (
              <motion.div
                key={step.number}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15 }}
                className="relative text-center"
              >
                <div className="relative z-10 mx-auto grid size-14 place-items-center rounded-2xl border border-[#167D8D]/20 bg-white text-sm font-semibold text-[#167D8D] shadow-sm">
                  {step.number}
                </div>

                <h3 className="mt-7 text-lg font-semibold">{step.title}</h3>

                <p className="mx-auto mt-3 max-w-xs text-sm leading-7 text-neutral-500">
                  {step.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 pb-24">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[30px] bg-[#126F7D] px-7 py-20 text-center text-white sm:px-16">
          <div className="absolute -right-20 -top-40 size-96 rounded-full border border-white/10" />
          <div className="absolute -bottom-52 -left-20 size-96 rounded-full border border-white/10" />

          <div className="relative z-10 mx-auto max-w-2xl">
            <div className="mx-auto grid size-12 place-items-center rounded-xl bg-white/10">
              <Sparkles className="size-6" />
            </div>

            <h2 className="mt-7 text-4xl font-semibold tracking-tight sm:text-6xl">
              Your next opportunity
              <br />
              starts with a plan.
            </h2>

            <p className="mx-auto mt-6 max-w-lg text-sm leading-7 text-white/70 sm:text-base">
              Bring your job search together. Stay organized, track every
              opportunity and focus on what matters.
            </p>

            <Link
              href="/dashboard"
              className="group mx-auto mt-9 inline-flex items-center gap-3 rounded-xl bg-white px-7 py-4 text-sm font-semibold text-[#126F7D] transition-all hover:-translate-y-1 hover:shadow-xl"
            >
              Get started with ApplyTrack
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-6 py-9 sm:flex-row">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <span className="grid size-9 place-items-center rounded-lg bg-[#167D8D] text-xs font-bold text-white">
              AT
            </span>
            ApplyTrack
          </Link>

          <p className="text-center text-xs text-neutral-400">
            © {new Date().getFullYear()} ApplyTrack. Built for your next move.
          </p>

          <div className="flex items-center gap-6 text-xs text-neutral-500">
            <Link href="/dashboard" className="hover:text-[#167D8D]">
              Dashboard
            </Link>
            <Link href="/analytics" className="hover:text-[#167D8D]">
              Analytics
            </Link>
            <Link href="/resumes" className="hover:text-[#167D8D]">
              Resumes
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
