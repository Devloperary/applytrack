import { Document, Font, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { RESUME_SECTION_LABELS, formatMonth, type ResumeSection, type ResumeTemplate } from "@/lib/resume-constants";
import { displayUrl, formatRange, withProtocol } from "@/lib/resume-defaults";
import { cleanLines, contactsOf, filled, joinParts, visibleSections } from "@/lib/resume-render";
import type { ResumeContent } from "@/lib/validations/resume";
import { PDF_THEMES, type PdfTheme } from "./themes";

// Never hyphenate: "TypeScript" must not become "Type-/Script" (also keeps ATS keyword matching clean).
Font.registerHyphenationCallback((word) => [word]);

function createStyles(t: PdfTheme) {
  return StyleSheet.create({
    page: {
      fontFamily: t.fonts.regular,
      fontSize: t.size.base,
      lineHeight: t.lineHeight,
      color: t.color.text,
      paddingTop: t.page.paddingTop,
      paddingBottom: t.page.paddingBottom,
      paddingHorizontal: t.page.paddingX,
    },
    accentBar: { position: "absolute", top: 0, left: 0, right: 0, height: 6, backgroundColor: t.color.accent },
    header: { marginBottom: 2 },
    name: { fontFamily: t.fonts.bold, fontSize: t.size.name, color: t.color.name, textAlign: t.headerAlign, lineHeight: 1.15 },
    headline: { color: t.color.muted, marginTop: 2, textAlign: t.headerAlign },
    contacts: { fontSize: t.size.small, color: t.color.muted, marginTop: 4, textAlign: t.headerAlign },
    link: { color: t.color.muted, textDecoration: "none" },
    section: { marginTop: t.section.gap },
    sectionTitle: {
      fontFamily: t.fonts.bold,
      fontSize: t.size.section,
      color: t.section.titleColor,
      letterSpacing: t.section.letterSpacing,
      marginBottom: t.section.titleGap,
      paddingBottom: t.section.rule ? 2 : 0,
      borderBottomWidth: t.section.rule ? 0.75 : 0,
      borderBottomColor: t.color.rule,
    },
    item: { marginBottom: t.itemGap },
    row: { flexDirection: "row", justifyContent: "space-between" },
    title: { fontFamily: t.fonts.bold, flex: 1, paddingRight: 8 },
    titleLink: { fontFamily: t.fonts.regular, fontSize: t.size.small, color: t.color.muted, textDecoration: "none" },
    dates: { fontSize: t.size.small, color: t.color.muted },
    subtitle: { fontFamily: t.fonts.italic, fontSize: t.size.small, color: t.color.muted, flex: 1, paddingRight: 8 },
    subtitleMono: { fontFamily: t.fonts.mono, fontSize: t.size.small - 0.5, color: t.color.muted, flex: 1, paddingRight: 8 },
    meta: { fontSize: t.size.small, color: t.color.muted },
    paragraph: { marginTop: 1 },
    bullets: { marginTop: 2 },
    bullet: { flexDirection: "row", marginTop: 1 },
    bulletDot: { width: 10 },
    bulletText: { flex: 1 },
    skillLine: { marginBottom: 1.5 },
    skillRow: { flexDirection: "row", marginBottom: 1.5 },
    skillCategory: { fontFamily: t.fonts.bold, width: 95, paddingRight: 6 },
    skillItems: { flex: 1 },
    bold: { fontFamily: t.fonts.bold },
    empty: { marginTop: 40, textAlign: "center", color: t.color.muted },
    pageNumber: { position: "absolute", bottom: 18, right: t.page.paddingX, fontSize: 8, color: t.color.muted },
  });
}

type Styles = ReturnType<typeof createStyles>;
const styleCache = new Map<ResumeTemplate, Styles>();

function stylesFor(template: ResumeTemplate): Styles {
  let s = styleCache.get(template);
  if (!s) {
    s = createStyles(PDF_THEMES[template]);
    styleCache.set(template, s);
  }
  return s;
}

export function ResumeDocument({ resume }: { resume: ResumeContent }) {
  const template: ResumeTemplate = resume.template in PDF_THEMES ? resume.template : "professional";
  const t = PDF_THEMES[template];
  const s = stylesFor(template);
  const sections = visibleSections(resume);
  const p = resume.personal;

  return (
    <Document
      title={joinParts(" — ", p.fullName, resume.title) || "Resume"}
      author={p.fullName || undefined}
      subject={p.headline || undefined}
      creator="ResumeForge"
      producer="ResumeForge"
      language="en"
    >
      <Page size="A4" style={s.page}>
        {t.accentBar ? <View fixed style={s.accentBar} /> : null}

        <Header resume={resume} s={s} />

        {sections.length === 0 ? (
          <Text style={s.empty}>Fill in the form and your resume appears here.</Text>
        ) : (
          sections.map((section) => {
            const label = RESUME_SECTION_LABELS[section];
            return (
              <View key={section} style={s.section}>
                {/* minPresenceAhead: never leave a section title alone at the bottom of a page */}
                <Text style={s.sectionTitle} minPresenceAhead={40}>
                  {t.section.uppercase ? label.toUpperCase() : label}
                </Text>
                <SectionBody resume={resume} section={section} s={s} t={t} />
              </View>
            );
          })
        )}

        <Text
          fixed
          style={s.pageNumber}
          render={({ pageNumber, totalPages }) => (totalPages > 1 ? `${pageNumber} / ${totalPages}` : "")}
        />
      </Page>
    </Document>
  );
}

function Header({ resume, s }: { resume: ResumeContent; s: Styles }) {
  const p = resume.personal;
  const contacts = contactsOf(p);
  return (
    <View style={s.header}>
      <Text style={s.name}>{p.fullName || "Your name"}</Text>
      {p.headline ? <Text style={s.headline}>{p.headline}</Text> : null}
      {contacts.length > 0 ? (
        <Text style={s.contacts}>
          {contacts.map((c, i) => (
            <Text key={i}>
              {i > 0 ? "  ·  " : ""}
              {c.href ? (
                <Link src={c.href} style={s.link}>
                  {c.label}
                </Link>
              ) : (
                c.label
              )}
            </Text>
          ))}
        </Text>
      ) : null}
    </View>
  );
}

function SectionBody({
  resume: r,
  section,
  s,
  t,
}: {
  resume: ResumeContent;
  section: ResumeSection;
  s: Styles;
  t: PdfTheme;
}) {
  switch (section) {
    case "summary":
      return <Text>{r.summary.trim()}</Text>;

    case "education":
      return (
        <>
          {filled(r.education).map((e) => (
            <Entry
              key={e.id}
              s={s}
              title={e.institution}
              dates={formatRange(e.startDate, e.endDate)}
              subtitle={joinParts(", ", e.degree, e.field)}
              meta={joinParts(" · ", e.score, e.location)}
              bullets={cleanLines(e.highlights)}
            />
          ))}
        </>
      );

    case "experience":
      return (
        <>
          {filled(r.experience).map((e) => (
            <Entry
              key={e.id}
              s={s}
              title={e.role}
              dates={formatRange(e.startDate, e.endDate, e.current)}
              subtitle={e.company}
              meta={e.location}
              bullets={cleanLines(e.bullets)}
            />
          ))}
        </>
      );

    case "projects":
      return (
        <>
          {filled(r.projects).map((pr) => (
            <Entry
              key={pr.id}
              s={s}
              title={pr.name}
              titleLink={pr.link}
              dates={formatRange(pr.startDate, pr.endDate)}
              subtitle={pr.tech.join(", ")}
              subtitleMono={t.monoTags}
              bullets={cleanLines(pr.bullets)}
            />
          ))}
        </>
      );

    case "skills":
      return (
        <>
          {filled(r.skills).map((g) =>
            t.skillsAsTable && g.category ? (
              <View key={g.id} style={s.skillRow} wrap={false}>
                <Text style={s.skillCategory}>{g.category}</Text>
                <Text style={s.skillItems}>{g.items.join(", ")}</Text>
              </View>
            ) : (
              <Text key={g.id} style={s.skillLine}>
                {g.category ? <Text style={s.bold}>{`${g.category}: `}</Text> : null}
                {g.items.join(", ")}
              </Text>
            )
          )}
        </>
      );

    case "achievements":
      return (
        <>
          {filled(r.achievements).map((a) => (
            <Entry key={a.id} s={s} title={a.title} dates={formatMonth(a.date)} description={a.description} />
          ))}
        </>
      );

    case "certifications":
      return (
        <>
          {filled(r.certifications).map((c) => (
            <Entry
              key={c.id}
              s={s}
              title={c.name}
              dates={formatMonth(c.date)}
              subtitle={c.issuer}
              meta={c.link ? displayUrl(c.link) : ""}
              metaLink={c.link ? withProtocol(c.link) : undefined}
            />
          ))}
        </>
      );
  }
}

function Entry({
  s,
  title,
  titleLink,
  dates = "",
  subtitle = "",
  subtitleMono = false,
  meta = "",
  metaLink,
  description = "",
  bullets = [],
}: {
  s: Styles;
  title: string;
  titleLink?: string;
  dates?: string;
  subtitle?: string;
  subtitleMono?: boolean;
  meta?: string;
  metaLink?: string;
  description?: string;
  bullets?: string[];
}) {
  return (
    // wrap={false}: keep one entry on one page (like break-inside: avoid)
    <View style={s.item} wrap={false}>
      <View style={s.row}>
        <Text style={s.title}>
          {title}
          {titleLink ? (
            <Link src={withProtocol(titleLink)} style={s.titleLink}>
              {`   ${displayUrl(titleLink)}`}
            </Link>
          ) : null}
        </Text>
        {dates ? <Text style={s.dates}>{dates}</Text> : null}
      </View>

      {subtitle || meta ? (
        <View style={s.row}>
          <Text style={subtitleMono ? s.subtitleMono : s.subtitle}>{subtitle}</Text>
          {meta ? (
            metaLink ? (
              <Link src={metaLink} style={[s.meta, s.link]}>
                {meta}
              </Link>
            ) : (
              <Text style={s.meta}>{meta}</Text>
            )
          ) : null}
        </View>
      ) : null}

      {description.trim() ? <Text style={s.paragraph}>{description.trim()}</Text> : null}

      {bullets.length > 0 ? (
        <View style={s.bullets}>
          {bullets.map((b, i) => (
            <View key={i} style={s.bullet}>
              <Text style={s.bulletDot}>•</Text>
              <Text style={s.bulletText}>{b}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}