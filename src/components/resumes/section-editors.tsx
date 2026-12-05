"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { BulletList, Field, ItemShell, MonthInput, TagInput } from "@/components/resumes/fields";
import {
  moveItem,
  newAchievement,
  newCertification,
  newEducation,
  newExperience,
  newProject,
  newSkillGroup,
  removeAt,
  replaceAt,
} from "@/lib/resume-defaults";
import { RESUME_LIMITS as L, type ResumeSection } from "@/lib/resume-constants";
import type { ResumeContent, ResumePersonal } from "@/lib/validations/resume";

export type Update = <K extends keyof ResumeContent>(key: K, value: ResumeContent[K]) => void;

export function PersonalEditor({
  value,
  onChange,
}: {
  value: ResumePersonal;
  onChange: (v: ResumePersonal) => void;
}) {
  const bind = (key: keyof ResumePersonal) => ({
    value: value[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => onChange({ ...value, [key]: e.target.value }),
  });

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name">
          <Input {...bind("fullName")} maxLength={L.short} />
        </Field>
        <Field label="Headline">
          <Input {...bind("headline")} maxLength={L.short} placeholder="Frontend developer · B.Tech CSE ’27" />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email">
          <Input {...bind("email")} type="email" />
        </Field>
        <Field label="Phone">
          <Input {...bind("phone")} maxLength={30} placeholder="+91 98765 43210" />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Location">
          <Input {...bind("location")} maxLength={L.short} placeholder="Pune, India" />
        </Field>
        <Field label="Website">
          <Input {...bind("website")} maxLength={L.link} placeholder="yourname.dev" />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="LinkedIn">
          <Input {...bind("linkedin")} maxLength={L.link} placeholder="linkedin.com/in/yourname" />
        </Field>
        <Field label="GitHub">
          <Input {...bind("github")} maxLength={L.link} placeholder="github.com/yourname" />
        </Field>
      </div>
    </div>
  );
}

function ListEditor<T extends { id: string }>({
  items,
  onChange,
  create,
  addLabel,
  itemTitle,
  render,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  create: () => T;
  addLabel: string;
  itemTitle: (item: T) => string;
  render: (item: T, set: (patch: Partial<T>) => void) => React.ReactNode;
}) {
  return (
    <div className="grid gap-3">
      {items.map((item, i) => (
        <ItemShell
          key={item.id}
          title={itemTitle(item)}
          index={i}
          count={items.length}
          onMove={(to) => onChange(moveItem(items, i, to))}
          onRemove={() => onChange(removeAt(items, i))}
        >
          {render(item, (patch) => onChange(replaceAt(items, i, { ...item, ...patch })))}
        </ItemShell>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="justify-self-start"
        disabled={items.length >= L.items}
        onClick={() => onChange([...items, create()])}
      >
        <Plus className="size-4" /> {addLabel}
      </Button>
    </div>
  );
}

const join = (...parts: string[]) => parts.filter(Boolean).join(" · ");

export function SectionFields({
  section,
  resume,
  update,
}: {
  section: ResumeSection;
  resume: ResumeContent;
  update: Update;
}) {
  switch (section) {
    case "summary":
      return (
        <Field label="Summary" hint={`${resume.summary.length}/${L.summary}`}>
          <Textarea
            rows={4}
            maxLength={L.summary}
            value={resume.summary}
            onChange={(e) => update("summary", e.target.value)}
            placeholder="2–3 lines: who you are, what you build, what you're looking for."
          />
        </Field>
      );

    case "education":
      return (
        <ListEditor
          items={resume.education}
          onChange={(v) => update("education", v)}
          create={newEducation}
          addLabel="Add education"
          itemTitle={(e) => join(e.degree, e.institution)}
          render={(e, set) => (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Institution">
                  <Input value={e.institution} maxLength={L.short} onChange={(ev) => set({ institution: ev.target.value })} />
                </Field>
                <Field label="Location">
                  <Input value={e.location} maxLength={L.short} onChange={(ev) => set({ location: ev.target.value })} />
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Degree">
                  <Input value={e.degree} maxLength={L.short} placeholder="B.Tech" onChange={(ev) => set({ degree: ev.target.value })} />
                </Field>
                <Field label="Field of study">
                  <Input value={e.field} maxLength={L.short} placeholder="Computer Science" onChange={(ev) => set({ field: ev.target.value })} />
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Start">
                  <MonthInput value={e.startDate} onChange={(v) => set({ startDate: v })} />
                </Field>
                <Field label="End (or expected)">
                  <MonthInput value={e.endDate} onChange={(v) => set({ endDate: v })} />
                </Field>
                <Field label="Score">
                  <Input value={e.score} maxLength={40} placeholder="CGPA 8.4" onChange={(ev) => set({ score: ev.target.value })} />
                </Field>
              </div>
              <Field label="Highlights">
                <BulletList
                  value={e.highlights}
                  onChange={(v) => set({ highlights: v })}
                  addLabel="Add highlight"
                  placeholder="Relevant coursework, rank, thesis…"
                />
              </Field>
            </>
          )}
        />
      );

    case "experience":
      return (
        <ListEditor
          items={resume.experience}
          onChange={(v) => update("experience", v)}
          create={newExperience}
          addLabel="Add experience"
          itemTitle={(e) => join(e.role, e.company)}
          render={(e, set) => (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Role">
                  <Input value={e.role} maxLength={L.short} onChange={(ev) => set({ role: ev.target.value })} />
                </Field>
                <Field label="Company / organisation">
                  <Input value={e.company} maxLength={L.short} onChange={(ev) => set({ company: ev.target.value })} />
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Location">
                  <Input value={e.location} maxLength={L.short} onChange={(ev) => set({ location: ev.target.value })} />
                </Field>
                <Field label="Start">
                  <MonthInput value={e.startDate} onChange={(v) => set({ startDate: v })} />
                </Field>
                <Field label="End">
                  <MonthInput value={e.endDate} disabled={e.current} onChange={(v) => set({ endDate: v })} />
                </Field>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={e.current}
                  onChange={(ev) => set({ current: ev.target.checked, endDate: ev.target.checked ? "" : e.endDate })}
                />
                I currently work here
              </label>
              <Field label="What you did">
                <BulletList
                  value={e.bullets}
                  onChange={(v) => set({ bullets: v })}
                  placeholder="Start with a verb, add a number: “Cut page load time by 40% by…”"
                />
              </Field>
            </>
          )}
        />
      );

    case "projects":
      return (
        <ListEditor
          items={resume.projects}
          onChange={(v) => update("projects", v)}
          create={newProject}
          addLabel="Add project"
          itemTitle={(p) => p.name}
          render={(p, set) => (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Name">
                  <Input value={p.name} maxLength={L.short} onChange={(ev) => set({ name: ev.target.value })} />
                </Field>
                <Field label="Link">
                  <Input value={p.link} maxLength={L.link} placeholder="github.com/you/project" onChange={(ev) => set({ link: ev.target.value })} />
                </Field>
              </div>
              <Field label="Tech" hint="Enter or comma to add">
                <TagInput value={p.tech} onChange={(v) => set({ tech: v })} placeholder="Next.js, MongoDB…" />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Start">
                  <MonthInput value={p.startDate} onChange={(v) => set({ startDate: v })} />
                </Field>
                <Field label="End">
                  <MonthInput value={p.endDate} onChange={(v) => set({ endDate: v })} />
                </Field>
              </div>
              <Field label="Details">
                <BulletList
                  value={p.bullets}
                  onChange={(v) => set({ bullets: v })}
                  placeholder="What it does, what you built, what changed because of it"
                />
              </Field>
            </>
          )}
        />
      );

    case "skills":
      return (
        <ListEditor
          items={resume.skills}
          onChange={(v) => update("skills", v)}
          create={newSkillGroup}
          addLabel="Add skill group"
          itemTitle={(g) => g.category}
          render={(g, set) => (
            <>
              <Field label="Category">
                <Input value={g.category} maxLength={60} placeholder="Languages" onChange={(ev) => set({ category: ev.target.value })} />
              </Field>
              <Field label="Skills" hint="Enter or comma to add">
                <TagInput value={g.items} onChange={(v) => set({ items: v })} placeholder="TypeScript, Python…" />
              </Field>
            </>
          )}
        />
      );

    case "achievements":
      return (
        <ListEditor
          items={resume.achievements}
          onChange={(v) => update("achievements", v)}
          create={newAchievement}
          addLabel="Add achievement"
          itemTitle={(a) => a.title}
          render={(a, set) => (
            <>
              <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
                <Field label="Title">
                  <Input value={a.title} maxLength={L.short} onChange={(ev) => set({ title: ev.target.value })} />
                </Field>
                <Field label="Date">
                  <MonthInput value={a.date} onChange={(v) => set({ date: v })} />
                </Field>
              </div>
              <Field label="Description">
                <Textarea rows={2} value={a.description} maxLength={L.text} onChange={(ev) => set({ description: ev.target.value })} />
              </Field>
            </>
          )}
        />
      );

    case "certifications":
      return (
        <ListEditor
          items={resume.certifications}
          onChange={(v) => update("certifications", v)}
          create={newCertification}
          addLabel="Add certification"
          itemTitle={(c) => c.name}
          render={(c, set) => (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Name">
                  <Input value={c.name} maxLength={L.short} onChange={(ev) => set({ name: ev.target.value })} />
                </Field>
                <Field label="Issuer">
                  <Input value={c.issuer} maxLength={L.short} onChange={(ev) => set({ issuer: ev.target.value })} />
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-[180px_1fr]">
                <Field label="Date">
                  <MonthInput value={c.date} onChange={(v) => set({ date: v })} />
                </Field>
                <Field label="Credential link">
                  <Input value={c.link} maxLength={L.link} onChange={(ev) => set({ link: ev.target.value })} />
                </Field>
              </div>
            </>
          )}
        />
      );
  }
}