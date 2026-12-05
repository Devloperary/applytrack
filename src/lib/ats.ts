import type { ResumeDTO } from "@/lib/resume-types";

export type AtsLevel = "pass" | "info" | "warn" | "error";
export type AtsFinding = { level: AtsLevel; title: string; detail?: string };

const f = (level: AtsLevel, title: string, detail?: string): AtsFinding => ({ level, title, detail });

/* ---------- Text helpers ---------- */

/** Lowercase, "next.js" → "nextjs", punctuation → spaces (keeps + and #). Padded with spaces. */
export function normalize(s: string): string {
  const t = s
    .toLowerCase()
    .replace(/([a-z0-9])\.(?=[a-z0-9])/g, "$1")
    .replace(/[^a-z0-9+#]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return ` ${t} `;
}

function hasTerm(normText: string, term: string) {
  const t = normalize(term).trim();
  return t.length > 0 && normText.includes(` ${t} `);
}

const IGNORE_WORDS = new Set(["http", "https", "www", "com"]);

function wordsOf(s: string) {
  return normalize(s)
    .trim()
    .split(" ")
    .filter((w) => w.length >= 2 && !IGNORE_WORDS.has(w) && !/^\d{1,2}$/.test(w));
}

/* ---------- 1. Parse test ---------- */

export type ParseResult = { coverage: number; missing: string[]; findings: AtsFinding[] };

export function runParseTest(expected: string, extracted: string, resume: ResumeDTO): ParseResult {
  const findings: AtsFinding[] = [];

  if (!extracted.trim()) {
    return {
      coverage: 0,
      missing: [],
      findings: [f("error", "No text could be extracted from the PDF")],
    };
  }

  const got = new Set(wordsOf(extracted));
  const unique = [...new Set(wordsOf(expected))];
  const missing = unique.filter((w) => !got.has(w));
  const coverage = unique.length ? (unique.length - missing.length) / unique.length : 1;

  if (coverage >= 0.95) findings.push(f("pass", "Text extracts cleanly", "Almost every word in your resume is readable from the PDF."));
  else if (coverage >= 0.85) findings.push(f("warn", "Some words didn't extract", "A few words in your resume weren't found in the PDF text."));
  else findings.push(f("error", "Many words didn't extract", "An ATS may misread this PDF. Check for unusual characters."));

  const lower = extracted.toLowerCase();
  const { email, phone } = resume.personal;
  if (email) {
    findings.push(
      lower.includes(email.toLowerCase())
        ? f("pass", "Email is readable")
        : f("error", "Email not found in the PDF text"),
    );
  }
  const phoneDigits = (phone ?? "").replace(/\D/g, "");
  if (phoneDigits.length >= 7) {
    findings.push(
      extracted.replace(/\D/g, "").includes(phoneDigits)
        ? f("pass", "Phone number is readable")
        : f("warn", "Phone number not found as written", "Some ATSs split numbers with spaces or symbols."),
    );
  }

  return { coverage, missing: missing.slice(0, 25), findings };
}

/* ---------- 2. Keyword match ---------- */

// First entry is the display name; the rest are aliases (matched after normalize()).
const DICT: string[][] = [
  ["JavaScript", "javascript"], ["TypeScript", "typescript"], ["React", "react", "reactjs"],
  ["Next.js", "nextjs"], ["Node.js", "nodejs", "node"], ["Express", "expressjs", "express"],
  ["Vue", "vue", "vuejs"], ["Angular", "angular"], ["Svelte", "svelte"],
  ["HTML", "html", "html5"], ["CSS", "css", "css3"], ["Tailwind CSS", "tailwind", "tailwindcss"],
  ["Redux", "redux"], ["GraphQL", "graphql"], ["REST APIs", "rest api", "rest apis", "restful", "rest"],
  ["Python", "python"], ["Java", "java"], ["C++", "c++", "cpp"], ["C#", "c#"], ["Go", "golang"],
  ["Rust", "rust"], ["Kotlin", "kotlin"], ["Swift", "swift"], ["PHP", "php"], ["Ruby", "ruby"],
  ["SQL", "sql"], ["MySQL", "mysql"], ["PostgreSQL", "postgresql", "postgres"],
  ["MongoDB", "mongodb", "mongo"], ["Redis", "redis"], ["Firebase", "firebase"],
  ["Docker", "docker"], ["Kubernetes", "kubernetes", "k8s"], ["AWS", "aws", "amazon web services"],
  ["Azure", "azure"], ["GCP", "gcp", "google cloud"], ["Linux", "linux"],
  ["Git", "git"], ["GitHub", "github"], ["CI/CD", "ci cd", "cicd"],
  ["Jest", "jest"], ["Vitest", "vitest"], ["Cypress", "cypress"], ["Playwright", "playwright"],
  ["Figma", "figma"], ["Excel", "excel"], ["Power BI", "power bi", "powerbi"], ["Tableau", "tableau"],
  ["pandas", "pandas"], ["NumPy", "numpy"], ["scikit-learn", "scikit learn", "sklearn"],
  ["TensorFlow", "tensorflow"], ["PyTorch", "pytorch"], ["Machine learning", "machine learning"],
  ["Data structures", "data structures", "dsa"], ["Algorithms", "algorithms"],
  ["Statistics", "statistics"], ["A/B testing", "a b testing", "ab testing"], ["dbt", "dbt"],
  ["Accessibility", "accessibility", "wcag"], ["Agile", "agile", "scrum"],
  ["MATLAB", "matlab"], ["AutoCAD", "autocad"], ["SolidWorks", "solidworks"],
];

const STOP_CAPS = new Set([
  "API", "CEO", "CTO", "CTC", "LPA", "HR", "PM", "AM", "IST", "UTC", "USD", "INR", "EUR", "FAQ",
  "CV", "OK", "IT", "US", "UK", "EU", "USA", "WFH", "NA", "TBD", "ETA", "JD", "OA", "PPO", "FTE",
  "MBA", "BE", "CGPA", "GPA", "ID", "ASAP", "NOTE", "AND", "OR", "THE", "FOR", "WE", "YOU", "OUR",
]);

function looksTech(w: string) {
  if (/^[A-Z]{2,6}s?$/.test(w)) return !STOP_CAPS.has(w.replace(/s$/, ""));
  if (/[a-z][A-Z]/.test(w)) return true; // TypeScript, GraphQL
  if (/\.js$/i.test(w) || /[+#]/.test(w)) return true;
  return false;
}

export type KeywordHit = { term: string; required: boolean; found: boolean };

export function matchKeywords(jd: string, resumeText: string): { items: KeywordHit[]; score: number | null } {
  if (!jd.trim()) return { items: [], score: null };

  const cut = jd.search(/nice[\s-]+to[\s-]+have|good[\s-]+to[\s-]+have|preferred|bonus/i);
  const reqNorm = normalize(cut >= 0 ? jd.slice(0, cut) : jd);
  const jdNorm = normalize(jd);
  const resNorm = normalize(resumeText);

  const seen = new Set<string>();
  const items: KeywordHit[] = [];

  const add = (aliases: string[]) => {
    const keys = aliases.map((a) => normalize(a).trim());
    if (keys.some((k) => seen.has(k))) return;
    if (!aliases.some((a) => hasTerm(jdNorm, a))) return;
    keys.forEach((k) => seen.add(k));
    items.push({
      term: aliases[0],
      required: aliases.some((a) => hasTerm(reqNorm, a)),
      found: aliases.some((a) => hasTerm(resNorm, a)),
    });
  };

  DICT.forEach(add);
  for (const raw of jd.split(/[\s,;:()/[\]]+/)) {
    const w = raw.replace(/^[^A-Za-z]+|[^A-Za-z0-9+#]+$/g, "");
    if (w.length >= 2 && looksTech(w)) add([w]);
  }

  items.sort((a, b) => Number(b.required) - Number(a.required) || Number(a.found) - Number(b.found));

  const total = items.reduce((s, k) => s + (k.required ? 2 : 1), 0);
  const got = items.reduce((s, k) => s + (k.found ? (k.required ? 2 : 1) : 0), 0);
  return { items, score: total ? got / total : null };
}

/* ---------- 3. Formatting / content checks ---------- */

const PDF_SAFE = /[^\u0000-\u024F\u2010-\u2027\u2030-\u205E]/gu;
const WEAK_START = /^(responsible for|worked on|helped|assisted|involved in|tasked with)\b/i;

function collectStrings(v: unknown, out: string[]) {
  if (typeof v === "string") out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => collectStrings(x, out));
  else if (v && typeof v === "object") {
    for (const [k, x] of Object.entries(v)) if (k !== "id") collectStrings(x, out);
  }
}

export function checkResume(resume: ResumeDTO, numPages: number): AtsFinding[] {
  const out: AtsFinding[] = [];
  const hidden = new Set<string>(resume.hiddenSections);
  const visible = (s: string) => !hidden.has(s);

  out.push(f("pass", "ATS-friendly layout", "Single column, standard fonts, no tables or images."));

  // Pages
  if (numPages > 2) out.push(f("warn", `${numPages} pages`, "Most recruiters expect 1–2 pages."));
  else if (numPages === 2) out.push(f("info", "2 pages", "Students and new grads usually fit on 1 page."));
  else out.push(f("pass", "1 page"));

  // Characters the built-in PDF fonts can't show
  const strings: string[] = [];
  collectStrings(
    {
      personal: resume.personal, summary: resume.summary, education: resume.education,
      experience: resume.experience, projects: resume.projects, skills: resume.skills,
      achievements: resume.achievements, certifications: resume.certifications,
    },
    strings,
  );
  const bad = [...new Set(strings.join(" ").match(PDF_SAFE) ?? [])];
  if (bad.length) {
    out.push(f("error", "Characters that won't display in the PDF", `${bad.slice(0, 8).join(" ")}: replace them (e.g. ₹ → "INR", remove emoji).`));
  }

  // Contact
  const p = resume.personal;
  if (!p.email) out.push(f("error", "No email address"));
  if (!p.phone) out.push(f("warn", "No phone number"));
  if (!p.linkedin) out.push(f("info", "No LinkedIn link"));

  // Dates
  const exp = visible("experience") ? resume.experience : [];
  for (const e of exp) {
    const name = e.company || e.role || "An experience entry";
    if (!e.startDate) out.push(f("warn", `${name}: no start date`));
    if (e.startDate && e.endDate && !e.current && e.endDate < e.startDate) {
      out.push(f("error", `${name}: end date is before start date`));
    }
  }

  // Bullets
  const bullets = [
    ...exp.flatMap((e) => e.bullets),
    ...(visible("projects") ? resume.projects.flatMap((x) => x.bullets) : []),
  ].filter((b) => b.trim());

  if (bullets.length >= 3) {
    const quantified = bullets.filter((b) => /\d/.test(b)).length;
    if (quantified / bullets.length < 0.3) {
      out.push(f("info", `Only ${quantified} of ${bullets.length} bullets include numbers`, "Add results: users, %, time saved, team size."));
    }
  }
  const long = bullets.filter((b) => b.length > 220).length;
  if (long) out.push(f("warn", `${long} bullet${long > 1 ? "s are" : " is"} very long`, "Aim for 1–2 lines each."));
  const weak = bullets.filter((b) => WEAK_START.test(b.trim())).length;
  if (weak) out.push(f("info", `${weak} bullet${weak > 1 ? "s start" : " starts"} with a weak phrase`, "Start with an action verb: Built, Led, Reduced, Shipped…"));

  // Skills and summary
  const skillCount = visible("skills") ? resume.skills.reduce((s, g) => s + g.items.length, 0) : 0;
  if (skillCount < 6) out.push(f("info", "Few skills listed", "ATSs match on skill keywords; list the tools you actually use."));
  if (visible("summary") && resume.summary.length > 600) out.push(f("info", "Long summary", "Keep it to 2–3 lines."));

  // Hidden content
  const hiddenWithContent = resume.hiddenSections.filter((s) => {
    const v = (resume as unknown as Record<string, unknown>)[s];
    return Array.isArray(v) ? v.length > 0 : typeof v === "string" && v.trim().length > 0;
  });
  if (hiddenWithContent.length) {
    out.push(f("info", `Hidden sections: ${hiddenWithContent.join(", ")}`, "They aren't in the PDF, so an ATS won't see them."));
  }

  const order: AtsLevel[] = ["error", "warn", "info", "pass"];
  return out.sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level));
}