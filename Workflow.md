# ApplyTrack — Project Status & Roadmap

> **Purpose of this file:** a single place to understand the project, how it's built, what's done, and what's next.
> When starting a new chat with an AI assistant or onboarding a teammate, share this file first.

_Last updated: 3 December 2026_

---

## 1. The big picture

ApplyTrack is the **flagship** of a three-project developer portfolio ecosystem:

| Project | Role | Status |
|---|---|---|
| **ApplyTrack + ResumeForge** | Job application tracker + resume builder / ATS checker | 🟡 In progress (ApplyTrack Phases 1–3 built) |
| **Portfolio site** | Public showcase with CMS, self-built analytics, RAG chatbot | ⚪ Not started |
| **DevPulse** | Developer stats dashboard (GitHub, LeetCode, Codeforces, WakaTime) + public API | ⚪ Not started |

**How they connect (target state):**

| Connection | Function |
|---|---|
| DevPulse → Portfolio | Live coding stats on the portfolio |
| ResumeForge → Portfolio | Latest resume PDF download |
| ApplyTrack ↔ ResumeForge | Each application linked to the resume version used |
| Browser extension → ApplyTrack | Save job postings in one click |
| Portfolio → AI chatbot | Recruiters ask questions about the work |

**Agreed build order:** ApplyTrack → ResumeForge → Portfolio → DevPulse → integrations.

---

## 2. Tech stack (actual, as installed)

| Layer | Technology | Notes |
|---|---|---|
| Framework | **Next.js 16.5** (App Router, Turbopack) | **Cache Components enabled**; see §7 |
| Language | TypeScript | |
| Styling | Tailwind CSS + **shadcn/ui** (Radix) | Components: button, dialog, input, label, sheet, textarea, sonner |
| Font | Geist (via `next/font/google`) | |
| Auth | **Clerk** (`@clerk/nextjs`) | `src/proxy.ts` (Next 16 name for middleware) |
| Database | MongoDB Atlas + **Mongoose** | |
| Validation | **Zod 4** | Uses `z.url()`, `z.email()` |
| Drag and drop | `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` | |
| Notifications | `sonner` (toasts) | |
| Email | **Resend** | Test sender only delivers to your own Resend email |
| Scheduling | Vercel Cron (`vercel.json`) | Hobby plan: once per day, ±59 min |
| Icons | lucide-react | |

**Dev environment:** Windows + PowerShell, project at `C:\Users\amish\...\Projects\applytrack`.

---

## 3. Setup from scratch

```bash
npx create-next-app@latest applytrack --typescript --tailwind --eslint --app --src-dir
cd applytrack
npm install @clerk/nextjs mongoose zod resend @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
npx shadcn@latest init            # choose Radix if asked
npx shadcn@latest add button dialog input label sheet textarea sonner
```

After `shadcn init`, confirm `src/app/globals.css` → `@theme inline { }` contains:

```css
--font-sans: var(--font-geist-sans);
--font-mono: var(--font-geist-mono);
```

### Environment variables (`.env.local`)

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk public key |
| `CLERK_SECRET_KEY` | Clerk secret key |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in` | Use in-app sign-in page |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up` | Use in-app sign-up page |
| `MONGODB_URI` | Atlas connection string (`.../applytrack`) |
| `RESEND_API_KEY` | Resend API key |
| `EMAIL_FROM="ApplyTrack <onboarding@resend.dev>"` | Sender (change after verifying a domain) |
| `CRON_SECRET` | Random 64-char hex; protects the cron endpoint |
| `NEXT_PUBLIC_APP_URL=http://localhost:3000` | Links inside emails |

Generate a secret: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

**Never commit `.env.local`.** On Vercel, add the same variables under Project → Settings → Environment Variables (with production URLs).

---

## 4. Folder structure

```
applytrack/
├── vercel.json                           # daily cron → /api/cron/digest at 02:30 UTC (~8 AM IST)
├── .env.local
└── src/
    ├── proxy.ts                          # clerkMiddleware()
    ├── app/
    │   ├── layout.tsx                    # ClerkProvider, Geist fonts, <Toaster />
    │   ├── page.tsx                      # Dashboard: header, stats, reminders strip, Kanban
    │   ├── sign-in/[[...sign-in]]/page.tsx   # <SignIn /> inside <Suspense>
    │   ├── sign-up/[[...sign-up]]/page.tsx   # <SignUp /> inside <Suspense>
    │   └── api/
    │       ├── applications/
    │       │   ├── route.ts              # GET list, POST create
    │       │   └── [id]/
    │       │       ├── route.ts          # GET, PATCH, DELETE
    │       │       └── move/route.ts     # PATCH status + position (+ timeline, follow-up rules)
    │       ├── reminders/
    │       │   ├── route.ts              # GET ?applicationId=, POST
    │       │   └── [id]/route.ts         # PATCH done, DELETE
    │       ├── cron/digest/route.ts      # GET, Bearer CRON_SECRET → all users' digests
    │       └── digest/test/route.ts      # POST, signed-in user's digest only
    ├── components/
    │   ├── ui/                           # shadcn components (generated)
    │   ├── app-header.tsx                # sticky nav + UserButton
    │   ├── stats-row.tsx                 # 4 stat cards
    │   ├── upcoming-reminders.tsx        # next 7 days strip
    │   ├── test-digest-button.tsx
    │   ├── add-application-dialog.tsx
    │   ├── kanban-board.tsx              # DndContext, columns, optimistic moves
    │   ├── application-card.tsx          # SortableCard, CardView, CompanyAvatar, DeadlineBadge
    │   ├── application-sheet.tsx         # detail side panel (edit, status, timeline, delete)
    │   └── reminder-section.tsx          # reminders inside the detail panel
    ├── lib/
    │   ├── api.ts                        # unauthorized(), notFound(), handleError()
    │   ├── constants.ts                  # STATUSES, labels, colours, REMINDER_TYPES, FOLLOW_UP_DAYS
    │   ├── dates.ts                      # UTC date helpers, dueLabel()
    │   ├── db.ts                         # cached Mongoose connection
    │   ├── digest.ts                     # build + send digest emails
    │   ├── reminders.ts                  # ensureFollowUp(), closeFollowUps()
    │   ├── types.ts                      # client-safe DTOs
    │   ├── utils.ts                      # cn() (shadcn)
    │   └── validations/
    │       ├── application.ts
    │       └── reminder.ts
    └── models/
        ├── Application.ts
        └── Reminder.ts
```

---

## 5. Data model

### Application

| Field | Type | Notes |
|---|---|---|
| `userId` | string | Clerk user ID; **every query filters by it** |
| `company`, `role` | string | Required |
| `jobUrl`, `description`, `location`, `compensation`, `source`, `notes` | string | Optional |
| `deadline`, `appliedAt` | Date | Deadline stored as midnight UTC |
| `status` | enum | `wishlist` · `applied` · `oa` · `interview` · `offer` · `rejected` |
| `order` | number | Position within its column (0..n-1, kept contiguous) |
| `referral` | `{ name, contact }` | |
| `recruiter` | `{ name, email, linkedin }` | |
| `resumeVersionId` | ObjectId | **Hook for ResumeForge**, not used yet |
| `timeline` | array | `{ type: created / status_change / note, from, to, note, at }` |

Indexes: `{userId, status, order}`, `{userId, deadline}`.

### Reminder

| Field | Type | Notes |
|---|---|---|
| `userId` | string | |
| `applicationId` | ObjectId | |
| `type` | enum | `follow_up` · `interview` · `custom` |
| `title` | string | |
| `dueAt` | Date | Midnight UTC |
| `done` | boolean | |
| `emailedAt` | Date or null | Prevents duplicate digest emails |

Indexes: `{userId, done, dueAt}`, `{done, emailedAt, dueAt}`, `{applicationId}`.

---

## 6. API reference

All routes need a signed-in Clerk session, except the cron route, which needs `Authorization: Bearer CRON_SECRET`.

| Method | Route | Body / query | Does |
|---|---|---|---|
| GET | `/api/applications` | — | List the user's applications (no description/timeline) |
| POST | `/api/applications` | create schema | Create; adds `created` timeline entry; auto follow-up if `applied` |
| GET | `/api/applications/:id` | — | Full application |
| PATCH | `/api/applications/:id` | update schema (no `status`) | Edit fields; `deadline: null` clears it |
| DELETE | `/api/applications/:id` | — | Delete + close column gap + delete its reminders |
| PATCH | `/api/applications/:id/move` | `{ status, order }` | Change column/position, log timeline, apply follow-up rules |
| GET | `/api/reminders?applicationId=` | — | Reminders for one application |
| POST | `/api/reminders` | `{ applicationId, type, title, dueAt }` | Create (checks ownership) |
| PATCH | `/api/reminders/:id` | `{ done }` | Mark done/undone |
| DELETE | `/api/reminders/:id` | — | Delete |
| GET | `/api/cron/digest` | Bearer header | Send digests to all users |
| POST | `/api/digest/test` | — | Send digest to the current user only |

Error format: `{ error }`, or `{ error: "Validation failed", issues: [...] }` with status 400.

---

## 7. Rules, design decisions and lessons learned

### Design rules (keep following these)
1. **Ownership:** every DB query includes `userId`. Never fetch by `_id` alone.
2. **Status only changes through `/move`,** so the timeline is always complete.
3. **Server → client data goes through plain DTOs** (`lib/types.ts`): ObjectIds become strings, Dates become ISO strings.
4. **Time-dependent values** (like `daysLeft`) are calculated on the server and passed down, to avoid hydration mismatches.
5. **Optimistic UI:** the board updates instantly, calls the API, and reverts with a toast on failure.
6. **Dates are midnight UTC** and formatted with `timeZone: "UTC"`.
7. **Follow-up rules:** moving to `applied` creates a follow-up for +7 days (one pending at most); moving to `oa`/`interview`/`offer`/`rejected` marks pending follow-ups done.

### Next.js 16 + Cache Components gotchas (already solved)
| Symptom | Fix |
|---|---|
| "runtime data during prerendering" at `auth()` | Put user-specific UI in an async component inside `<Suspense>` |
| "unstable value `new Date()` while prerendering" | Call `await connection()` (from `next/server`) first in that component. Newer Next versions call it `io()` |
| "`usePathname()` outside `<Suspense>`" on sign-in | Wrap `<SignIn />` / `<SignUp />` in `<Suspense>` |
| `middleware.ts` ignored | Next 16 uses `proxy.ts` (in `src/` when using a src dir) |
| Hydration warning on `<html>` with an odd attribute | A browser extension; `suppressHydrationWarning` on `<html>` |
| dnd-kit hydration warning | Give `<DndContext id="applytrack-board">` a stable id |

### Other lessons
- **Zod 4 `.omit()` throws** if the key doesn't exist ("Unrecognized key"). When editing schemas, prefer replacing the whole file.
- **PowerShell treats `[ ]` as wildcards.** Create `[[...sign-in]]`-style folders in VS Code's explorer.
- **Resend test sender** delivers only to your Resend account email; it must match your Clerk email for testing.
- Clerk recommends **auth checks inside routes** (resource-level), not `createRouteMatcher` in the proxy.

---

## 8. Progress

### ✅ Phase 1 — Foundation
Next.js + Clerk + MongoDB, Application model, CRUD + move APIs, Zod validation, in-app sign-in/up.

### ✅ Phase 1.5 — Design
shadcn/ui, sticky header with nav ("Analytics" and "Resumes" marked Soon), stat cards, colour-coded columns, company avatars, deadline badges, add-application dialog.

### ✅ Phase 2 — Kanban and detail panel
Drag-and-drop across and within columns (mouse, touch long-press, keyboard), optimistic updates with rollback, drag overlay, side panel (edit all fields, status dropdown, timeline, two-step delete), toasts.

### 🟡 Phase 3 — Reminders and email digest (built; verify the checklist below)
Reminder model and API, auto follow-up rules, reminders in the detail panel with quick dates, "Upcoming reminders" strip, Resend daily digest, cron route, test-digest button, `vercel.json`.

**Phase 3 checklist**
- [ ] Moving to Applied creates "Follow up with X" 7 days ahead
- [ ] Moving to Interview marks the follow-up done
- [ ] Reminder dated today appears in the Upcoming strip
- [ ] "Send test digest" delivers an email; a second click says nothing is due
- [ ] `curl.exe -H "Authorization: Bearer <CRON_SECRET>" http://localhost:3000/api/cron/digest` returns `{users, sent, failed}`; without the header it returns 401

---

## 9. Next targets

### ApplyTrack

**Phase 4 — Analytics dashboard** ⬅️ _next up_
- New `/analytics` page (enable the "Analytics" nav item)
- MongoDB aggregation pipelines: totals per status, applications per week, response rate, interview conversion, offer rate, applications by source, average days in each stage (from the timeline)
- Recharts: weekly bar chart, funnel (Applied → OA → Interview → Offer), source breakdown
- Optional date-range filter

**Phase 5 — AI job matching**
- Paste a job description (the `description` field already exists) and pick a resume
- Gemini/OpenAI returns structured JSON validated with Zod: match score, matched skills, missing keywords, suggested bullet improvements
- Rate limit with Upstash Redis; store results on the application

### ResumeForge (module inside ApplyTrack)
1. Resume data model + structured editor (personal info, education, experience, projects, skills, achievements, certifications) with live preview
2. Templates (Professional, Minimal, Technical, Modern) + PDF export with React PDF
3. Multiple resume versions; link via `Application.resumeVersionId`
4. PDF resume parser: text extraction → AI to structured JSON → user review → save
5. ATS checker: parse test, keyword match against a job description, formatting warnings, report. Always labelled as an **estimate**, not a guarantee

### Later projects
- **Portfolio:** public pages, admin CMS, self-built privacy-friendly analytics, RAG chatbot (Atlas Vector Search, streaming, rate limiting)
- **DevPulse:** GitHub/Codeforces/WakaTime APIs (LeetCode only has an unofficial endpoint, so expect breakage), daily sync, public profile, public JSON API + SVG card
- **Integrations:** connect all three as in §1

### Cross-cutting (do alongside the phases)
- [ ] Unit tests (Vitest) for validations, `dates.ts`, follow-up rules
- [ ] API integration tests for ownership checks and `/move` ordering
- [ ] E2E tests (Playwright): add → drag → edit → delete
- [ ] Sentry error monitoring
- [ ] Deploy to Vercel + production Clerk instance + verified Resend domain
- [ ] README with architecture diagram, schema, API docs, screenshots, demo link

---

## 10. Known limitations / tech-debt backlog

| Item | Impact | Fix later |
|---|---|---|
| `/move` reordering isn't atomic | Rare ordering glitches under concurrent edits | Wrap in a MongoDB transaction |
| "Today" is UTC | Reminders can shift by up to 5.5 h around midnight IST | Per-user timezone setting |
| No user settings | Can't turn off the digest or change follow-up days | `UserSettings` model + settings page |
| Digest loops through users one by one | Fine for few users; slow at scale | Resend batch API / queue |
| Possible card flicker when dragging between columns | dnd-kit multi-container quirk | "Recently moved" guard (known fix) |
| Vercel Cron is being migrated to Schedules (beta) | `vercel.json` crons work for now | Revisit when Schedules is stable |

---

## 11. Working conventions

- **When reporting a problem,** paste the full terminal output, plus the URL and what you clicked.
- **Prefer full-file replacements** over editing single lines; most bugs so far came from partial edits.
- **After each phase,** run its checklist, then commit: `git commit -m "Phase N: <summary>"`.
- **To resume work in a new AI chat:** paste this file and say which phase to continue.
- **Update this file** at the end of every phase (progress, new routes, new lessons).