import type { ResumeTemplate } from "@/lib/resume-constants";

// All sizes in PDF points (1 pt = 1/72 in). Fonts are React PDF built-ins: no files to load,
// and the text stays selectable/extractable (matters for the ATS checker later).
export type PdfTheme = {
  fonts: { regular: string; bold: string; italic: string; mono: string };
  size: { base: number; small: number; name: number; section: number };
  color: { text: string; muted: string; accent: string; rule: string; name: string };
  page: { paddingX: number; paddingTop: number; paddingBottom: number };
  headerAlign: "center" | "left";
  section: {
    uppercase: boolean;
    letterSpacing: number;
    rule: boolean;
    titleColor: string;
    gap: number; // space above each section
    titleGap: number; // space under the title
  };
  itemGap: number;
  lineHeight: number;
  accentBar: boolean; // coloured strip at the top of every page
  monoTags: boolean; // project tech line in monospace
  skillsAsTable: boolean; // category column + items column
};

const HELVETICA = { regular: "Helvetica", bold: "Helvetica-Bold", italic: "Helvetica-Oblique", mono: "Courier" };
const TIMES = { regular: "Times-Roman", bold: "Times-Bold", italic: "Times-Italic", mono: "Courier" };

export const PDF_THEMES: Record<ResumeTemplate, PdfTheme> = {
  professional: {
    fonts: HELVETICA,
    size: { base: 9.5, small: 8.75, name: 20, section: 9.5 },
    color: { text: "#171717", muted: "#525252", accent: "#171717", rule: "#d4d4d4", name: "#171717" },
    page: { paddingX: 42, paddingTop: 36, paddingBottom: 40 },
    headerAlign: "center",
    section: { uppercase: true, letterSpacing: 1, rule: true, titleColor: "#262626", gap: 12, titleGap: 5 },
    itemGap: 6,
    lineHeight: 1.35,
    accentBar: false,
    monoTags: false,
    skillsAsTable: false,
  },
  minimal: {
    fonts: TIMES,
    size: { base: 10.5, small: 9.5, name: 22, section: 11.5 },
    color: { text: "#171717", muted: "#404040", accent: "#171717", rule: "#e5e5e5", name: "#171717" },
    page: { paddingX: 54, paddingTop: 48, paddingBottom: 48 },
    headerAlign: "left",
    section: { uppercase: false, letterSpacing: 0, rule: false, titleColor: "#171717", gap: 16, titleGap: 6 },
    itemGap: 8,
    lineHeight: 1.4,
    accentBar: false,
    monoTags: false,
    skillsAsTable: false,
  },
  technical: {
    fonts: HELVETICA,
    size: { base: 9, small: 8.5, name: 18, section: 9 },
    color: { text: "#171717", muted: "#525252", accent: "#171717", rule: "#a3a3a3", name: "#171717" },
    page: { paddingX: 36, paddingTop: 30, paddingBottom: 34 },
    headerAlign: "left",
    section: { uppercase: true, letterSpacing: 0.8, rule: true, titleColor: "#171717", gap: 10, titleGap: 4 },
    itemGap: 5,
    lineHeight: 1.3,
    accentBar: false,
    monoTags: true,
    skillsAsTable: true,
  },
  modern: {
    fonts: HELVETICA,
    size: { base: 9.5, small: 8.75, name: 22, section: 10 },
    color: { text: "#171717", muted: "#525252", accent: "#1d4ed8", rule: "#bfdbfe", name: "#1d4ed8" },
    page: { paddingX: 42, paddingTop: 42, paddingBottom: 40 },
    headerAlign: "left",
    section: { uppercase: true, letterSpacing: 1.2, rule: true, titleColor: "#1d4ed8", gap: 13, titleGap: 5 },
    itemGap: 6,
    lineHeight: 1.35,
    accentBar: true,
    monoTags: false,
    skillsAsTable: false,
  },
};