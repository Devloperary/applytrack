# ApplyTrack — Project Status & Roadmap

**Purpose of this file:** a single place to understand the project, how it's built, how we work, what's done, and what's next. When starting a new chat with an AI assistant or onboarding a teammate, share this file first.

**Last updated:** 5 December 2026

---

## 0. Starting a new AI chat (copy this)

> I'm building ApplyTrack (Next.js 16 + TypeScript + MongoDB). The full project status is below. Rules: give **full-file replacements**, not partial edits; this project uses **shadcn on Base UI** (`render` prop, not `asChild`), **Next 16 Cache Components**, **named exports** for models, and Windows + PowerShell. Before writing code that touches existing files, ask me to paste them. Today I want to work on: **<phase / bug>**.
>
> [paste this whole file]

Then paste the files the assistant asks for. When reporting an error, paste the full terminal and browser output, the URL, what you clicked, and the whole file the error points to.

---

## 1. The big picture

ApplyTrack is the flagship of a three-project developer portfolio ecosystem:

| Project | Role | Status |
|---|---|---|
| ApplyTrack + ResumeForge | Job application tracker + resume builder / ATS checker | 🟡 In progress (ApplyTrack Phases 1–5 ✅; ResumeForge steps 1–2 ✅, step 3 built and being verified) |
| Portfolio site | Public showcase with CMS, self-built analytics, RAG chatbot | ⚪ Not started |
| DevPulse | Developer stats dashboard (GitHub, LeetCode, Codeforces, WakaTime) + public API | ⚪ Not started |

How they connect (target state):

| Connection | Function |
|---|---|
| DevPulse → Portfolio | Live coding stats on the portfolio |
| ResumeForge → Portfolio | Latest resume PDF download (reuse `GET /api/resumes/:id/pdf` logic) |
| ApplyTrack ↔ ResumeForge | Each application linked to the resume version used (✅ step 3) |
| Browser extension → ApplyTrack | Save job postings in one click |
| Portfolio → AI chatbot | Recruiters ask questions about the work |

Agreed build order: ApplyTrack → ResumeForge → Portfolio → DevPulse → integrations.

---

## 2. How the app works (user flow)

1. **Sign in** with Clerk (`/sign-in`, `/sign-up`).
2. **Dashboard (`/`)**: stat cards, "Upcoming reminders" strip (next 7 days), Kanban board with columns Wishlist → Applied → OA → Interview → Offer / Rejected.
3. **Add an application** with the "Add application" dialog → it appears in its column.
4. **Drag cards** between columns (mouse, touch long-press, keyboard). Every move is logged in the timeline.
   - Moving to **Applied** auto-creates a "Follow up" reminder 7 days ahead.
   - Moving to **OA / Interview / Offer / Rejected** closes pending follow-ups.
5. **Click a card** → detail panel with three tabs:
   - **Details:** "Resume used" picker (saves immediately, adds a timeline note, "Open" goes to the editor); edit company, role, URL, location, salary, deadline, source, recruiter, notes; delete (two-step).
   - **Job match:** paste the job description → Save description → "Compare with" (defaults to the linked resume; or another resume; or "Paste plain text instead") → Check match → AI score, matched skills, missing keywords, bullet suggestions. The result shows "Scored against <resume>", with an "edited since" chip if that resume was saved again afterwards, or "Resume deleted".
   - **Activity:** reminders (add, quick dates, mark done) and the full timeline.
   - The status dropdown in the header changes the column from inside the panel.
6. **Daily email digest** (~8 AM IST) lists reminders due. "Send test digest" sends one now.
7. **Analytics (`/analytics`)**: date-range tabs, response / interview / offer rates, weekly chart, funnel, sources, average days per stage.
8. **Resumes (`/resumes`)** (ResumeForge):
   - List of resume versions: title, target role, template, last updated, "Used in N applications". New resume, Duplicate, Delete (two-step; warns if linked).
   - **Editor (`/resumes/[id]`)**: form on the left, **live PDF preview** on the right (Edit / Preview toggle on mobile). Basics (target role, template), personal info, then sections in a custom order: Summary, Education, Experience, Projects, Skills, Achievements, Certifications. Sections can be reordered (↑ ↓), hidden (eye icon), collapsed. Items can be added, reordered, removed (two-step). Bullets: Enter adds one, Backspace on empty removes. Tags: Enter or comma adds a chip.
   - **Templates:** Professional, Minimal, Technical, Modern. Switching changes the preview instantly.
   - **Preview** is the real PDF, rebuilt ~0.6 s after typing stops, shown as page images (no flicker, scroll kept). "Updating…" shows while rebuilding.
   - **PDF button** saves first if there are unsaved changes, then downloads the server-rendered PDF (`Name_Title.pdf`).
   - Save button or Ctrl+S; "Unsaved changes" indicator; browser warns before reload/close with unsaved edits; 409 toast with Reload if saved elsewhere.

---

## 3. Tech stack (actual, as installed)

| Layer | Technology | Notes |
|---|---|---|
| Framework | Next.js 16.5 (App Router, Turbopack) | Cache Components enabled; see §9 |
| Language | TypeScript | |
| Styling | Tailwind CSS + shadcn/ui on **Base UI** (`@base-ui/react`) | Not Radix. Components: button, dialog, input, label, sheet, textarea, sonner. Also tw-animate-css, next-themes |
| Font | Geist (via `next/font/google`) | |
| Auth | Clerk (`@clerk/nextjs`) | `src/proxy.ts` (Next 16 name for middleware) |
| Database | MongoDB Atlas + Mongoose | |
| Validation | Zod 4 | `z.url()`, `z.email()`, `z.iso.datetime()` |
| Drag and drop | `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` | Kanban only; resume editor uses ↑ ↓ buttons |
| Charts | Recharts | Analytics weekly chart |
| AI | Google Gemini via `@google/genai` | Structured JSON output; model constant `MATCH_MODEL` in `lib/ai.ts` (env `GEMINI_MODEL` overrides) |
| Rate limiting | Upstash Redis (`@upstash/ratelimit`, `@upstash/redis`) | Sliding window, per user per rolling 24 h |
| PDF generation | `@react-pdf/renderer` | One `ResumeDocument` used in the browser (preview) and on the server (download). Built-in fonts only (Helvetica / Times / Courier) |
| PDF display | `pdfjs-dist` | Renders preview pages to images off-screen. (`react-pdf` was tried and removed: it flickered) |
| Notifications | sonner (toasts) | |
| Email | Resend | Test sender only delivers to your own Resend email |
| Scheduling | Vercel Cron | Hobby plan: once per day, ±59 min. ⚠️ see §12 |
| Icons | lucide-react | |

Dev environment: Windows + PowerShell, project at `C:\Users\amish\OneDrive\Documents\Desktop\Projects\applytrack`. Repository: https://github.com/Devloperary/applytrack (branch `main`).

---

## 4. Setup from scratch

```bash
npx create-next-app@latest applytrack --typescript --tailwind --eslint --app --src-dir
cd applytrack
npm install @clerk/nextjs mongoose zod resend @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
npm install recharts @google/genai @upstash/ratelimit @upstash/redis
npm install @react-pdf/renderer pdfjs-dist
npx shadcn@latest init            # this project uses Base UI, not Radix
npx shadcn@latest add button dialog input label sheet textarea sonner
```

After `shadcn init`, confirm `src/app/globals.css` → `@theme inline { }` contains:

```css
--font-sans: var(--font-geist-sans);
--font-mono: var(--font-geist-mono);
```

`next.config.ts` has `cacheComponents: true`, `partialPrefetching: true` and a Turbopack CSS rule. No extra config is needed for `@react-pdf/renderer` (Next already treats it as an external server package).

### Git remote (first push)

```bash
git remote add origin https://github.com/Devloperary/applytrack.git
git branch -M main
git push -u origin main
```

Check that `.env.local` is in `.gitignore` before the first push.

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
| `GEMINI_API_KEY` | Gemini API key |
| `GEMINI_MODEL` | Optional; overrides `MATCH_MODEL` |
| `UPSTASH_REDIS_REST_URL` | Upstash Redis REST URL |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis REST token |
| `MATCH_DAILY_LIMIT` | Optional. Matches per user per rolling 24 h (default 10). Set to 2 when testing the 429 |

Generate a secret: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

Never commit `.env.local`. Restart `npm run dev` after changing it. On Vercel, add the same variables under Project → Settings → Environment Variables. Upstash keys are required in production (matching fails closed with a 500 without them).

ResumeForge steps 1–3 added **no new environment variables**.

---

## 5. Folder structure

```
applytrack/
├── vercel.json                           # daily cron → /api/cron/digest  ⚠️ see §12
├── next.config.ts                        # cacheComponents, partialPrefetching, turbopack CSS rule
├── components.json                       # shadcn config (Base UI)
├── .env.local
└── src/
    ├── proxy.ts                          # clerkMiddleware()
    ├── app/
    │   ├── layout.tsx                    # ClerkProvider, Geist fonts, <Toaster />
    │   ├── page.tsx                      # Dashboard (+ skeleton)
    │   ├── analytics/page.tsx            # Analytics (+ skeleton)
    │   ├── resumes/
    │   │   ├── page.tsx                  # Resume list (+ skeleton)
    │   │   └── [id]/page.tsx             # Loads resume server-side → <ResumeEditor> (+ skeleton, notFound)
    │   ├── sign-in/[[...sign-in]]/page.tsx
    │   ├── sign-up/[[...sign-up]]/page.tsx
    │   └── api/
    │       ├── applications/
    │       │   ├── route.ts              # GET list, POST create
    │       │   └── [id]/
    │       │       ├── route.ts          # GET, PATCH, DELETE
    │       │       ├── move/route.ts     # PATCH status + position (+ timeline, follow-up rules)
    │       │       ├── match/route.ts    # GET latest match (+ source status), POST run (resume version or text; rate-limited)
    │       │       └── resume/route.ts   # GET linked resume + resume list, PUT link/unlink (+ timeline note)
    │       ├── resumes/
    │       │   ├── route.ts              # GET list (listResumes), POST create
    │       │   └── [id]/
    │       │       ├── route.ts          # GET, PUT (409 on conflict), DELETE (+ unlink)
    │       │       ├── duplicate/route.ts # POST copy with baseResumeId
    │       │       └── pdf/route.ts      # GET PDF of saved version (?inline=1 to view)
    │       ├── reminders/
    │       │   ├── route.ts              # GET ?applicationId=, POST
    │       │   └── [id]/route.ts         # PATCH done, DELETE
    │       ├── cron/digest/route.ts      # GET, Bearer CRON_SECRET
    │       ├── cron/digest/test/route.ts # ⚠️ probable duplicate, see §12
    │       └── digest/test/route.ts      # POST, signed-in user's digest only
    ├── components/
    │   ├── ui/                           # shadcn components (Base UI, generated)
    │   ├── analytics/                    # bar-list.tsx, range-tabs.tsx, weekly-chart.tsx
    │   ├── resumes/
    │   │   ├── resume-list.tsx           # NewResumeButton, ResumeList
    │   │   ├── resume-editor.tsx         # state, dirty check, save → boolean, Ctrl+S, PDF download, layout
    │   │   ├── section-editors.tsx       # PersonalEditor, ListEditor, SectionFields
    │   │   ├── fields.tsx                # Field, SectionTitle, IconButton, MonthInput, ItemShell, BulletList, TagInput, selectClass
    │   │   ├── resume-preview.tsx        # next/dynamic (ssr:false) wrapper → pdf/live-preview
    │   │   └── pdf/
    │   │       ├── themes.ts             # PDF_THEMES: tokens per template (fonts, sizes, colours, spacing, flags)
    │   │       ├── resume-document.tsx   # React PDF <Document>: 4 templates, no hyphenation, page numbers
    │   │       └── live-preview.tsx      # builds PDF in browser → pdfjs → decoded page images; debounced
    │   ├── app-header.tsx                # sticky nav (Board, Analytics, Resumes) + UserButton
    │   ├── stats-row.tsx
    │   ├── upcoming-reminders.tsx
    │   ├── test-digest-button.tsx
    │   ├── add-application-dialog.tsx
    │   ├── AddApplicationForm.tsx        # ⚠️ probably dead code, see §12
    │   ├── kanban-board.tsx
    │   ├── application-card.tsx
    │   ├── application-sheet.tsx         # panel: header + status, tabs; resumeData shared by ResumeLinkField + JobMatchSection
    │   ├── reminder-section.tsx
    │   └── job-match-section.tsx         # "Compare with" picker, run match, result + SourceLine
    ├── lib/
    │   ├── ai.ts                         # Gemini client, buildPrompt(), responseSchema, runJobMatch()
    │   ├── analytics.ts / analytics-types.ts
    │   ├── api.ts                        # unauthorized(), notFound(), handleError()
    │   ├── constants.ts                  # STATUSES, labels, colours, REMINDER_TYPES, FOLLOW_UP_DAYS
    │   ├── dates.ts
    │   ├── db.ts                         # cached connection; resets failed attempt; 10 s timeout
    │   ├── digest.ts
    │   ├── rate-limit.ts                 # checkMatchLimit() → { ok, remaining, retryAfterSec }
    │   ├── reminders.ts                  # ensureFollowUp(), closeFollowUps()
    │   ├── resume-constants.ts           # sections, templates, limits, normalizeSectionOrder(), formatMonth() (client-safe)
    │   ├── resume-defaults.ts            # item factories, contentOf(), moveItem…, withProtocol, displayUrl, formatRange (client-safe)
    │   ├── resume-render.ts              # filled, cleanLines, joinParts, visibleSections, contactsOf, pdfFileName (client-safe)
    │   ├── resume-text.ts                # resumeToText(): plain text for AI matching (client-safe)
    │   ├── resume-types.ts               # ResumeDTO, ResumeListItemDTO, ResumeOptionDTO, ApplicationResumeDTO (client-safe)
    │   ├── resumes.ts                    # toContent(), toResumeDTO() (server only)
    │   ├── resume-queries.ts             # listResumes(), getResume() (server only)
    │   ├── types.ts                      # client-safe DTOs (ApplicationCard, FullApplication, …)
    │   ├── utils.ts                      # cn()
    │   └── validations/
    │       ├── application.ts
    │       ├── match.ts                  # matchRequestSchema (resumeVersionId XOR resumeText), matchResultSchema, MatchSource, MatchDTO
    │       ├── reminder.ts
    │       └── resume.ts
    └── models/
        ├── Application.ts                # export const Application
        ├── Match.ts
        ├── Reminder.ts
        └── Resume.ts                     # export const Resume; ResumeLean
```

---

## 6. Data model

### Application

| Field | Type | Notes |
|---|---|---|
| `userId` | string | Clerk user ID; every query filters by it |
| `company`, `role` | string | Required |
| `jobUrl`, `description`, `location`, `compensation`, `source`, `notes` | string | Optional; `description` is used for matching |
| `deadline`, `appliedAt` | Date | Deadline stored as midnight UTC |
| `status` | enum | wishlist · applied · oa · interview · offer · rejected |
| `order` | number | Position within its column (0..n-1, contiguous) |
| `referral` | { name, contact } | |
| `recruiter` | { name, email, linkedin } | |
| `resumeVersionId` | ObjectId or null | `ref: "Resume"`. Set only via `PUT /api/applications/:id/resume`. Null when the resume is deleted |
| `timeline` | array | { type: created / status_change / note, from, to, note, at }. Resume link changes add a `note` |

Indexes: `{userId, status, order}`, `{userId, deadline}`.

### Reminder

| Field | Type | Notes |
|---|---|---|
| `userId` | string | |
| `applicationId` | ObjectId | |
| `type` | enum | follow_up · interview · custom |
| `title` | string | |
| `dueAt` | Date | Midnight UTC |
| `done` | boolean | |
| `emailedAt` | Date or null | Prevents duplicate digest emails |

Indexes: `{userId, done, dueAt}`, `{done, emailedAt, dueAt}`, `{applicationId}`.

### Match

| Field | Type | Notes |
|---|---|---|
| `userId` | string | |
| `applicationId` | ObjectId | |
| `resumeText` | string | Exact text sent to the AI (pasted, or generated by `resumeToText()`) |
| `resumeVersionId` | ObjectId or null | Resume used; null for pasted text (and for matches made before step 3) |
| `resumeTitle` | string | Kept so results still read well after the resume is deleted |
| `resumeUpdatedAt` | Date or null | Resume's `updatedAt` at match time → "edited since" check |
| `model` | string or null | Gemini model used |
| `score`, `summary`, `matchedSkills`, `missingKeywords`, `bulletSuggestions[{original, improved}]` | | Validated by `matchResultSchema` |
| timestamps | Date | |

Indexes: `{userId, applicationId, createdAt: -1}`, `{userId, createdAt: -1}`.

### Resume — one document = one resume version

| Field | Type | Notes |
|---|---|---|
| `userId` | string | |
| `title` | string | Version name, max 80 |
| `targetRole` | string | Private note, not printed |
| `template` | enum | professional · minimal · technical · modern (all render since step 2) |
| `sectionOrder` | Section[] | Always all 7; `normalizeSectionOrder()` appends missing ones |
| `hiddenSections` | Section[] | Hidden from PDF and AI text, content kept |
| `personal` | object | fullName, headline, email, phone, location, website, linkedin, github |
| `summary` | string | Max 800 |
| `education[]` | items | id, institution, degree, field, location, startDate, endDate, score, highlights[] |
| `experience[]` | items | id, company, role, location, startDate, endDate, current, bullets[] |
| `projects[]` | items | id, name, link, tech[], startDate, endDate, bullets[] |
| `skills[]` | items | id, category, items[] |
| `achievements[]` | items | id, title, date, description |
| `certifications[]` | items | id, name, issuer, date, link |
| `baseResumeId` | ObjectId or null | Set by Duplicate; null when the source is deleted |
| timestamps | Date | `updatedAt` doubles as the version for conflict checks and "edited since" |

Limits (`RESUME_LIMITS`): 15 items per section, 8 bullets per item, 30 tags per group, 300 chars per bullet; max 20 resumes per user. Index: `{userId, updatedAt: -1}`.

---

## 7. API reference

All routes need a signed-in Clerk session, except the cron route (`Authorization: Bearer CRON_SECRET`).

| Method | Route | Body / query | Does |
|---|---|---|---|
| GET | `/api/applications` | — | List the user's applications |
| POST | `/api/applications` | create schema | Create; timeline entry; auto follow-up if applied |
| GET | `/api/applications/:id` | — | Full application |
| PATCH | `/api/applications/:id` | update schema (no status, no resume link) | Edit fields; `deadline: null` clears it |
| DELETE | `/api/applications/:id` | — | Delete + close column gap + delete reminders |
| PATCH | `/api/applications/:id/move` | `{ status, order }` | Change column/position, timeline, follow-up rules |
| GET | `/api/applications/:id/resume` | — | `{ resumeVersionId, resumes: ResumeOptionDTO[] }` (dangling link → null) |
| PUT | `/api/applications/:id/resume` | `{ resumeVersionId: string \| null }` | Link/unlink; checks both are yours; timeline note. 400 bad id, 404 not your resume |
| GET | `/api/applications/:id/match` | — | `{ match: MatchDTO \| null, lastResumeText }`; `match.source` = `{kind:"text"}` or `{kind:"resume", id, title, status: current/changed/deleted}` |
| POST | `/api/applications/:id/match` | `{ resumeVersionId }` **or** `{ resumeText }` | Auth → validate → app ownership → description → resume ownership + ≥100 chars → **rate limit** → Gemini → Zod → save → 201 |
| GET | `/api/resumes` | — | `{ resumes: ResumeListItemDTO[] }` with linkedApplications count |
| POST | `/api/resumes` | `{ title?, targetRole?, template? }` | 201; name/email prefilled from Clerk; 409 at 20 |
| GET | `/api/resumes/:id` | — | `{ resume: ResumeDTO }` |
| PUT | `/api/resumes/:id` | full content + `baseUpdatedAt` | Replace; 409 if saved elsewhere |
| DELETE | `/api/resumes/:id` | — | Delete; unlink applications and other resumes' baseResumeId |
| POST | `/api/resumes/:id/duplicate` | — | 201 "… (copy)" with baseResumeId; 409 at 20 |
| GET | `/api/resumes/:id/pdf` | `?inline=1` optional | PDF of the **saved** version; `attachment` (or `inline`); filename `Name_Title.pdf`; `Cache-Control: private, no-store` |
| GET | `/api/reminders?applicationId=` | — | Reminders for one application |
| POST | `/api/reminders` | `{ applicationId, type, title, dueAt }` | Create (checks ownership) |
| PATCH | `/api/reminders/:id` | `{ done }` | Mark done/undone |
| DELETE | `/api/reminders/:id` | — | Delete |
| GET | `/api/cron/digest` | Bearer header | Send digests to all users |
| POST | `/api/cron/digest/test` | — | ⚠️ probable duplicate, see §12 |
| POST | `/api/digest/test` | — | Digest to the current user only |

**Errors:** `{ error }`, or `{ error: "Validation failed", issues: [...] }` with 400. Malformed JSON → 400 `"Invalid JSON body"`. Invalid/unknown ObjectId → 404. Rate limited → 429 `"Daily match limit reached. Try again in about X h."` + `Retry-After` (seconds). Resume conflict → 409.

---

## 8. Development workflow (how we work)

1. **One phase/step at a time.** Each has a goal, a list of files, and a checklist (§10).
2. **Plan → build → verify → commit:**
   - Agree on files and data shapes first (models, Zod schemas, DTOs, routes).
   - Server first (model → validation → lib → route), then UI. Large steps are split (e.g. 2a server, 2b UI).
   - Run the checklist in the browser and terminal.
   - `npm run lint` and `npm run build` (build catches type errors dev mode misses).
   - Commit: `git commit -m "<Phase/Step>: <summary>"`.
3. **Working with an AI assistant:** see §0. Ask for full files; paste existing files before new code depends on them; paste full errors.
4. **Testing AI features cheaply:** use Appendix A data, `MATCH_DAILY_LIMIT=2` when testing limits, reopen cards instead of re-running (results are saved).
5. **API smoke tests:** Appendices B and C in the browser console while signed in.
6. **Update this file** at the end of every phase/step and after any big fix.

---

## 9. Rules, design decisions and lessons learned

### Design rules (keep following these)

1. **Ownership:** every DB query includes `userId`. Never fetch by `_id` alone.
2. **Status only changes through `/move`**, so the timeline is complete.
3. **Resume link only changes through `/api/applications/:id/resume`**, so every change gets a timeline note and ownership of both sides is checked. The general PATCH schema does not accept `resumeVersionId`.
4. **Server → client data goes through plain DTOs** (ObjectIds → strings, Dates → ISO strings).
5. **Time-dependent values are calculated on the server.** Client-formatted timestamps use `<time suppressHydrationWarning>`.
6. **Optimistic UI** (board, status dropdown, resume link): update instantly, call the API, roll back with a toast on failure.
7. **Dates are midnight UTC**, formatted with `timeZone: "UTC"`. Exception: resume dates are `"YYYY-MM"` strings.
8. **Follow-up rules:** applied → +7 day follow-up (one pending max); later stages close it.
9. **AI output is untrusted:** structured JSON via `responseSchema`, then `matchResultSchema`.
10. **Rate limit last**, right before the AI call. All cheap checks (auth, validation, ownership, empty description, missing/empty resume) come first.
11. **Rate limiting fails closed in production.** Skipped in local dev.
12. **Server-only code stays server-only:** `lib/ai.ts`, `rate-limit.ts`, `resumes.ts`, `resume-queries.ts`. Client-safe: `resume-constants`, `resume-defaults`, `resume-render`, `resume-text`, `resume-types`, `validations/*`.
13. **Match results live in their own collection** linked by `applicationId` + `userId`.
14. **Matches against a resume use its last SAVED version**, stored as a text snapshot plus `resumeUpdatedAt`, so old results stay explainable and "edited since" can be detected.
15. **Detail panel tabs stay mounted** (hidden), so unsaved edits survive tab switches.
16. **One form, two places:** the Job description box joins the Details form via `form="<formId>"`.
17. **Shared panel data is loaded once in `SheetBody`** (`resumeData`) and passed to both the Details picker and Job match, so a link change updates Job match's default immediately.
18. **Reload child sections with a key** (`reminderKey` after status changes).
19. **Models use named exports**, never default exports.
20. **One Resume document = one version.** Duplicate creates a new document with `baseResumeId`.
21. **Resume list items carry a client-generated `id`**; subdocuments use `{ _id: false, id: false }`.
22. **Resume editor saves the whole document with PUT + `baseUpdatedAt`** → 409 on conflict. `save()` returns a boolean so other actions (PDF download) can save first.
23. **Deleting never leaves dangling references.**
24. **One PDF renderer:** `ResumeDocument` is used for both the live preview (browser) and the download (server). Template differences live only in `pdf/themes.ts`. All templates are single-column (ATS-friendly).
25. **PDF text rules:** no hyphenation (`Font.registerHyphenationCallback(w => [w])`), entries `wrap={false}` (never split across pages), section titles `minPresenceAhead` (never orphaned), page numbers only when > 1 page. In React PDF, never put a bare string (or `&&` that can yield `""`) directly in a `<View>`; use ternaries returning `null`.
26. **Live preview = PDF → pdf.js → decoded images**, swapped only when ready; debounced 600 ms; stale renders discarded with a sequence counter. Loaded via `next/dynamic` with `ssr:false`, so PDF code stays off other pages.
27. **Pages follow the Dashboard pattern:** `<AppHeader active=…>`, static header, async component in `<Suspense>` calling `connection()` → `auth()` → `redirectToSignIn()` → DB query.
28. **No synchronous setState in effects** (React Hooks lint). setState from timers, observers and async callbacks is fine. Derive defaults instead of syncing state (e.g. Job match `source = picked ?? linked ?? first ?? "text"`).

### Next.js 16 + Cache Components gotchas

| Symptom | Fix |
|---|---|
| "runtime data during prerendering" at `auth()` | User-specific UI in an async component inside `<Suspense>` |
| "unstable value `new Date()` while prerendering" | `await connection()` first in that component |
| `usePathname()` outside `<Suspense>` on sign-in | Wrap `<SignIn />` / `<SignUp />` in `<Suspense>` |
| `middleware.ts` ignored | Next 16 uses `proxy.ts` |
| Hydration warning on `<html>` | Browser extension; `suppressHydrationWarning` on `<html>` |
| dnd-kit hydration warning | Stable `<DndContext id="applytrack-board">` |
| Route handler params | `{ params }: { params: Promise<{ id: string }> }` → `await params` |
| New API route gives Next's HTML 404 page | The route file isn't where Next expects it. Check with `Get-ChildItem -LiteralPath "src\app\api\..." -Recurse -Name`; file must be exactly `route.ts` inside the right `[id]` folder; restart dev server |

### MongoDB / Atlas gotchas

| Symptom | Fix |
|---|---|
| `MongooseServerSelectionError: Server selection timed out` | IP not on the Atlas access list, cluster paused, or Wi-Fi blocks port 27017. `connectDB` resets failed attempts, so no restart needed after fixing |
| `getaddrinfo ENOTFOUND ac-…-shard-00-0X…mongodb.net` | DNS failure on the current network. `nslookup <host>` vs `nslookup <host> 8.8.8.8`; if only 8.8.8.8 works, set adapter DNS to 8.8.8.8 / 1.1.1.1 and `ipconfig /flushdns`. Node's `dns.setServers()` does NOT help (driver uses OS `getaddrinfo`) |
| One failure breaks every request until restart | `db.ts` must reset `cached.promise = null` in a catch (re-applied 4 Dec after it was found missing) |

### shadcn on Base UI

| Symptom | Fix |
|---|---|
| Radix-style examples break (`asChild`) | Use the `render` prop |
| Link that looks like a button | Plain `Link` with classes, or `router.push` |

### PDF gotchas

| Symptom | Fix |
|---|---|
| Preview flickers on every update | Don't use `react-pdf`'s `<Page>` canvases (they clear on redraw/resize). Use `live-preview.tsx` approach: off-screen render → `img.decode()` → swap |
| "Setting up fake worker failed" / worker 404 | Copy `node_modules\pdfjs-dist\build\pdf.worker.min.mjs` to `public\` and set `workerSrc = "/pdf.worker.min.mjs"`; re-copy after updating `pdfjs-dist` |
| `renderToBuffer` / `pdf()` type mismatch | Cast: `as unknown as ReactElement<DocumentProps>` |
| `Buffer` not assignable to `BodyInit` | `new Response(new Uint8Array(buffer))` |
| ₹, Devanagari, emoji look wrong in PDF | Built-in fonts are Latin-only; see §12 |

### Bugs fixed and lessons

| Date | Symptom | Fix |
|---|---|---|
| 4 Dec | `application is not defined` in application-sheet | Use the `id` prop; check variable names when pasting snippets |
| 4 Dec | Follow-up not shown after status → Applied | Bump `reminderKey` |
| 4 Dec | Match ran on empty/old description | Tabbed panel; "Save description" above Run match |
| 4 Dec | Laggy status dropdown | Optimistic update with rollback |
| 4 Dec | "Click again to confirm" stayed armed | Reset after 4 s |
| 4 Dec | Resume routes imported `Application` as default export | Named exports everywhere; paste existing files first |
| 4 Dec | `resumeVersionId` had `ref: "ResumeVersion"` | Now `ref: "Resume"` |
| 4 Dec | Atlas timeout cached forever | Reset `cached.promise` on failure; 10 s timeout |
| 4 Dec | `ENOTFOUND` shard host | DNS change (see gotchas) |
| 5 Dec | `/api/resumes/:id/pdf` gave Next's 404 | `pdf` folder was never created inside `[id]`; created in VS Code explorer |
| 5 Dec | Live preview flickered | Replaced `react-pdf` with direct `pdfjs-dist` image rendering |

### Other lessons

- Zod 4 `.omit()` throws on unknown keys; prefer replacing whole schema files.
- **PowerShell treats `[ ]` as wildcards.** Create `[id]`-style folders in VS Code's explorer; list them with `Get-ChildItem -LiteralPath`.
- Windows hides file extensions; a "route.ts" might really be `route.ts.txt`.
- Resend test sender delivers only to your Resend account email.
- Clerk auth checks go inside routes, not `createRouteMatcher` in the proxy.
- Upstash window is rolling 24 h; delete `applytrack:match*` keys in the Upstash Data Browser to reset.
- Red 4xx lines in the console are expected when a test checks for that status.

---

## 10. Progress

### ✅ Phase 1 — Foundation
Next.js + Clerk + MongoDB, Application model, CRUD + move APIs, Zod, in-app sign-in/up.

### ✅ Phase 1.5 — Design
shadcn/ui, sticky header, stat cards, colour-coded columns, avatars, deadline badges, add dialog.

### ✅ Phase 2 — Kanban and detail panel
Drag-and-drop, optimistic updates with rollback, drag overlay, side panel, toasts.

### ✅ Phase 3 — Reminders and email digest
Reminder model/API, follow-up rules, reminders UI, upcoming strip, Resend digest, cron route, test button. Production cron untested until deploy (§12).

### ✅ Phase 4 — Analytics dashboard
`/analytics`, range tabs, metric cards, `$facet` aggregation, Recharts weekly chart, bar lists.

### ✅ Phase 5 — AI job matching
Match model, Gemini with `responseSchema`, Zod-validated results, Upstash rate limit, tabbed panel, optimistic status dropdown.

### ✅ ResumeForge step 1 — Resume model + structured editor
1a server (model, schemas, API) and 1b UI (list, editor) built, checklists passed, lint + build clean, committed. `connectDB` retry fix re-applied.

### ✅ ResumeForge step 2 — Templates + PDF export
- 2a: `@react-pdf/renderer`, `resume-render.ts`, `pdf/themes.ts`, `pdf/resume-document.tsx` (4 templates), `GET /api/resumes/:id/pdf`.
- 2b: live PDF preview (`pdf/live-preview.tsx`, `pdfjs-dist`, flicker-free), template picker applied, PDF download button (saves first).
- Checklists passed; committed.

### 🟡 ResumeForge step 3 — Link resumes to applications (built; verifying)
Files: `resume-types.ts` (+ option DTOs), `resume-text.ts` (new), `api/applications/[id]/resume/route.ts` (new), `models/Match.ts` (+ resume fields), `validations/match.ts` (resumeVersionId XOR resumeText, `MatchSource`), `api/applications/[id]/match/route.ts` (resume source, status, 429 + Retry-After with hours), `job-match-section.tsx` ("Compare with", SourceLine), `application-sheet.tsx` ("Resume used" picker, shared `resumeData`).

**Linking**
- [ ] Details → "Resume used" lists resumes; picking one → "Resume linked" toast
- [ ] Activity timeline shows `Resume set to "…"`; reopen card → selection kept
- [ ] `/resumes` card shows "Used in 1 application"; **Open** goes to the editor
- [ ] "No resume linked" unlinks; count back to 0

**Job match**
- [ ] "Compare with" defaults to the linked resume, marked "(linked)"; changing the link in Details changes the default
- [ ] Run → result says "Scored against <title>"
- [ ] Edit + save that resume, reopen card → amber "Resume edited since" chip; re-run clears it
- [ ] Delete that resume → link clears; old match shows "Resume deleted"
- [ ] "Paste plain text instead" still works, prefilled with last pasted text
- [ ] Nearly empty resume → "almost empty" toast, no match used up
- [ ] `MATCH_DAILY_LIMIT=2` → 3rd run says "Try again in about X h"; Network tab shows `Retry-After`

**API** — Appendix C

**Finish**
- [ ] `npm run lint` and `npm run build` pass
- [ ] `git commit -m "ResumeForge 3: link resumes to applications + match against a resume version"`
- [ ] Update this file: step 3 ✅, next up step 4

---

## 11. Next targets

### ResumeForge (module inside ApplyTrack)
1. ✅ Resume data model + structured editor
2. ✅ Templates + PDF export (live PDF preview, server download)
3. 🟡 Link resumes to applications; job match picks a resume version (verifying)
4. **PDF resume parser** ⬅️ next up: upload PDF → text extraction (pdfjs-dist is already installed) → Gemini to structured JSON → validate with `resumeContentSchema` → user reviews in the editor → save as a new resume. Rate-limit like matching
5. **ATS checker**: parse test (extract text from our own PDF and compare with `resumeToText()`), keyword match against the job description, formatting warnings, report. Always labelled an estimate

Optional small follow-ups for step 3: show the linked resume title as a chip on board cards; "Link this resume?" prompt after matching with an unlinked resume.

### Later projects
- **Portfolio**: public pages, admin CMS, privacy-friendly analytics, RAG chatbot (Atlas Vector Search, streaming, rate limiting); public resume PDF from ResumeForge
- **DevPulse**: GitHub/Codeforces/WakaTime APIs (LeetCode unofficial), daily sync, public profile, JSON API + SVG card
- **Integrations**: connect all three as in §1

### Cross-cutting
- [ ] Vitest: validations, `dates.ts`, follow-up rules
- [ ] Vitest: analytics helpers, `matchResultSchema` with malformed output, `matchRequestSchema` XOR rule
- [ ] Vitest: `resumeContentSchema`, `normalizeSectionOrder`, `formatRange`, `moveItem`, `resumeToText`, `pdfFileName`
- [ ] API integration tests: ownership, `/move` ordering, resume 409 / unlink-on-delete, `/resume` link ownership
- [ ] Playwright E2E: board flow; panel tabs + match; resume create → edit → PDF → link → match
- [ ] Sentry
- [ ] Deploy: Vercel + production Clerk + verified Resend domain + Upstash keys
- [ ] README with architecture diagram, schema, API docs, screenshots, demo link

---

## 12. Known limitations / tech-debt backlog

| Item | Impact | Fix later |
|---|---|---|
| ⚠️ `crons` block may be in `package.json`, not `vercel.json` | Daily digest won't run in production | Move to `vercel.json` |
| ⚠️ Two test-digest routes | Confusing | Check which `TestDigestButton` calls; delete the other |
| ⚠️ `components/AddApplicationForm.tsx` | Likely dead code | Search imports; delete if unused |
| ⚠️ `cn` listed as an npm dependency | Probably accidental | `npm uninstall cn` if unused |
| ⚠️ Phase 5 leftovers | — | 429 + `Retry-After` done in step 3; still confirm `JobMatchSection` toasts `body.error` (it does in the step 3 version) |
| Built-in PDF fonts are Latin-only | ₹, Devanagari, emoji render wrong in PDFs | Register Noto Sans/Serif TTFs with `Font.register` (file path on server, `/fonts/...` URL in browser) |
| PDF preview renders on the main thread | Slight typing lag possible on slow phones with long resumes | Increase debounce on mobile, or move PDF build to a Web Worker |
| Matching uses the **saved** resume | Unsaved editor changes aren't scored | Intended; UI says so |
| A match is used up even if Gemini then fails | Lost daily match on AI error | Refund counter, or limit only successful runs |
| Empty (hidden) Company/Role blocks submit from Job match tab | Silent | Switch to Details tab on invalid, or validate in JS |
| `/move` reordering isn't atomic | Rare glitches under concurrency | MongoDB transaction |
| "Today" is UTC | Reminders shift up to 5.5 h around IST midnight | Per-user timezone |
| No user settings | Can't disable digest / change follow-up days | UserSettings model + page |
| Digest loops users one by one | Slow at scale | Resend batch API / queue |
| Possible card flicker when dragging between columns | dnd-kit quirk | "Recently moved" guard |
| Vercel Cron → Schedules (beta) | Works for now | Revisit later |
| Resume editor: no warning on in-app navigation with unsaved changes | Header links lose edits | Autosave or guarded links |
| Resume editor: no autosave | Must press Save / Ctrl+S | Debounced autosave with PUT + `baseUpdatedAt` |
| `<input type="month">` falls back to text in desktop Firefox | Must type YYYY-MM | Custom month picker |
| `GET /api/resumes/:id` repeats the query in `getResume()` | Minor duplication | Use `getResume()` |
| Resume save sends the whole document | Fine at current sizes | Patch saves if resumes grow |

---

## 13. Working conventions

- Report problems with the full terminal output, URL, what you clicked, and the whole file the error points to.
- Prefer full-file replacements; most bugs so far came from partial edits or missing files/folders.
- Paste existing files before new code depends on them.
- After each step: checklist → `npm run lint` → `npm run build` → commit.
- Create bracketed folders (`[id]`) in VS Code, not PowerShell.
- Update this file at the end of every step.

---

## Appendix A — Test data for job matching

Each run should be about 1,500 tokens or less.

**JD A (partial match expected)**

```
Frontend Developer Intern — Nimbus Labs (Remote, 6 months)

Help build our customer dashboard.

Requirements:
- Strong React and TypeScript
- Next.js (App Router)
- Tailwind CSS
- Consuming REST APIs
- Git and pull-request workflow

Nice to have:
- Testing with Jest or Vitest
- Docker basics
- GraphQL
- Web accessibility (WCAG)

Stipend: ₹25,000/month
```

**Resume** (paste mode, or enter it into a test resume in the editor)

```
Test Candidate — B.Tech Computer Science (2027), CGPA 8.4
test.candidate@example.com

Skills: JavaScript, TypeScript, React, Next.js, Node.js, MongoDB, Tailwind CSS, Git, REST APIs

Projects
- ApplyTrack: job tracker with Next.js, TypeScript, MongoDB and Clerk. Drag-and-drop Kanban, email reminders via Resend, analytics with MongoDB aggregations.
- Weather Now: React app using a public weather REST API with search and 5-day forecast.

Experience
- Web Development Lead, college tech club (2025–26): led 4 students building the club website in React; ran Git workshops.

Achievements
- Top 10, college hackathon (2025)
```

**JD B (low match expected)**

```
Data Analyst Intern — Corvex Retail
Requirements: SQL, Excel (pivot tables), Power BI or Tableau, basic statistics, Python (pandas).
Nice to have: A/B testing, dbt.
```

Expected: JD A → mid-to-high score; JD B → low score with almost nothing matched. If JD B scores high, tighten the prompt in `lib/ai.ts`.

---

## Appendix B — Resume API smoke tests (browser console, signed in)

Run on `localhost:3000`. Red 4xx lines are expected for error checks.

```js
// 1. Create → 201, personal prefilled from Clerk
let r = await fetch('/api/resumes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: 'Frontend — general' }) }).then(r => r.json()); r

// 2. List → contains it, linkedApplications: 0
await fetch('/api/resumes').then(r => r.json())

// 3. PUT with a skill group → 200, updatedAt changes
let res = r.resume;
let put = await fetch(`/api/resumes/${res.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ ...res, baseUpdatedAt: res.updatedAt, skills: [{ id: crypto.randomUUID(), category: 'Languages', items: ['TypeScript', 'JavaScript'] }] }) }).then(r => r.json()); put

// 4. Same PUT with the OLD updatedAt → 409
await fetch(`/api/resumes/${res.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...res, baseUpdatedAt: res.updatedAt }) }).then(r => r.status)

// 5. Bad month → 400 with issues
await fetch(`/api/resumes/${res.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...put.resume, achievements: [{ id: 'a1', title: 'x', date: '2025-13' }] }) }).then(r => r.json())

// 5b. Malformed JSON → 400 "Invalid JSON body"
await fetch(`/api/resumes/${res.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: '{bad' }).then(r => r.json())

// 6. Duplicate → 201, "(copy)", baseResumeId = original id
let dup = await fetch(`/api/resumes/${res.id}/duplicate`, { method: 'POST' }).then(r => r.json()); dup

// 7. Unknown / invalid id → 404
await fetch('/api/resumes/000000000000000000000000').then(r => r.status)
await fetch('/api/resumes/nope').then(r => r.status)

// 8. PDF → 200 application/pdf; unknown id → 404
await fetch(`/api/resumes/${dup.resume.id}/pdf`).then(r => [r.status, r.headers.get('Content-Type'), r.headers.get('Content-Disposition')])
await fetch('/api/resumes/000000000000000000000000/pdf').then(r => r.status)

// 9. Delete the original → { ok: true }; the copy's baseResumeId becomes null
await fetch(`/api/resumes/${res.id}`, { method: 'DELETE' }).then(r => r.json())
await fetch(`/api/resumes/${dup.resume.id}`).then(r => r.json())
```

Signed out (private window): `/api/resumes` and `/api/resumes/<id>/pdf` → 401.

---

## Appendix C — Resume link API tests (browser console, signed in)

```js
let apps = await fetch('/api/applications').then(r => r.json()); apps   // copy one application id
const appId = 'PASTE_ID';

await fetch(`/api/applications/${appId}/resume`).then(r => r.json())     // { resumeVersionId, resumes }

const put = (v) => fetch(`/api/applications/${appId}/resume`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ resumeVersionId: v }) });
await put('000000000000000000000000').then(r => r.status)   // 404 (not your resume)
await put('nope').then(r => r.status)                       // 400
await put(null).then(r => r.json())                         // { resumeVersionId: null }

// Match request with both fields → 400 "Choose a resume or paste resume text"
await fetch(`/api/applications/${appId}/match`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ resumeVersionId: '000000000000000000000000', resumeText: 'x'.repeat(120) }) }).then(r => r.json())
```

Signed out: `/api/applications/<id>/resume` → 401.