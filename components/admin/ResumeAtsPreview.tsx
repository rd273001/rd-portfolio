import type { MasterResumeDocument } from "@/lib/ai/resume/types";
import type {
  CoverLetterFormat,
  CoverLetterOutput,
  InterviewPrepOutput,
} from "@/lib/ai/schemas/workbench";

type ResumeAtsPreviewProps = {
  resume: MasterResumeDocument;
  activePrintTarget: "resume" | "cover-letter" | "interview-prep" | null;
};

/**
 * Geometric link arrow matching Overleaf \LinkArrow macro
 */
function LinkArrowIcon() {
  return (
    <svg
      className="inline-block ml-0.5 h-[9px] w-[9px] align-baseline text-[#0033e6]"
      viewBox="0 0 10 10"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="1" y1="9" x2="9" y2="1" />
      <polyline points="4,1 9,1 9,6" />
    </svg>
  );
}

export function ResumeAtsPreview({
  resume,
  activePrintTarget,
}: ResumeAtsPreviewProps) {
  return (
    <article
      data-print-document={
        activePrintTarget === "resume" ? "active" : undefined
      }
      className="mx-auto w-full max-w-[816px] rounded-xl border border-border bg-white p-6 font-serif text-[#111111] shadow-sm sm:p-9 print:flex print:min-h-[278mm] print:max-w-none print:flex-col print:justify-between print:rounded-none print:border-0 print:p-0 print:shadow-none"
    >
      {/* Header */}
      <header className="text-center">
        <h2 className="text-[23px] font-bold tracking-tight text-[#111111] print:text-[26px]">
          {resume.header.name}
        </h2>
        <p className="mt-1 text-[11px] leading-relaxed text-[#222222]">
          <a
            href={`mailto:${resume.header.email}`}
            className="text-[#0033e6] hover:underline"
          >
            {resume.header.email}
          </a>
          {" | "}
          <a
            href={`tel:${resume.header.phone}`}
            className="text-[#0033e6] hover:underline"
          >
            {resume.header.phone}
          </a>
          {resume.header.links.map((link) => (
            <span key={link.href}>
              {" | "}
              <a
                href={link.href}
                target="_blank"
                rel="noreferrer"
                className="text-[#0033e6] hover:underline"
              >
                {link.label}
              </a>
            </span>
          ))}
        </p>
      </header>

      {/* Summary */}
      <section className="mt-3.5 print:mt-0">
        <h3 className="border-b border-[#111111] pb-0.5 text-[12px] font-semibold uppercase tracking-wider text-[#111111] print:text-[13px]">
          Summary
        </h3>
        <p className="mt-1.5 text-[10.8px] leading-[1.45] text-[#222222] print:mt-1 print:text-[10.3px] print:leading-[1.34]">
          {resume.summary}
        </p>
      </section>

      {/* Work Experience */}
      <section className="mt-3.5 print:mt-0">
        <h3 className="border-b border-[#111111] pb-0.5 text-[12px] font-semibold uppercase tracking-wider text-[#111111] print:text-[13px]">
          Work Experience
        </h3>
        <div className="mt-1.5 space-y-3 print:mt-1 print:space-y-2">
          {resume.experience.map((exp) => (
            <div key={exp.id}>
              <div className="flex items-baseline justify-between gap-4 text-[11.2px]">
                <span className="font-bold text-[#111111]">{exp.company}</span>
                <span className="text-[#333333]">{exp.location}</span>
              </div>
              {exp.roles.map((role) => (
                <div
                  key={`${role.title}-${role.period}`}
                  className="flex items-baseline justify-between gap-4 text-[10.8px]"
                >
                  <span className="font-semibold text-[#222222]">
                    {role.title}
                  </span>
                  <span className="text-[#444444]">{role.period}</span>
                </div>
              ))}
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[10.6px] leading-[1.4] text-[#222222] print:mt-0.5 print:text-[10.2px] print:leading-[1.32]">
                {exp.bullets.map((b) => (
                  <li key={b.id}>{b.text}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Projects */}
      <section className="mt-3.5 print:mt-0">
        <h3 className="border-b border-[#111111] pb-0.5 text-[12px] font-semibold uppercase tracking-wider text-[#111111] print:text-[13px]">
          Projects
        </h3>
        <div className="mt-1.5 space-y-2.5 print:mt-1 print:space-y-2">
          {resume.projects.map((proj) => (
            <div key={proj.id}>
              <p className="text-[11.2px]">
                <span className="font-bold text-[#111111]">{proj.name}</span>
                {proj.subtitle ? (
                  <span className="italic text-[#444444]">
                    {" "}
                    ({proj.subtitle})
                  </span>
                ) : null}
                {proj.links.map((link) => (
                  <span key={link.href}>
                    {" | "}
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center text-[#0033e6] hover:underline"
                    >
                      {link.label}
                      <LinkArrowIcon />
                    </a>
                  </span>
                ))}
              </p>
              <ul className="mt-0.5 list-disc space-y-0.5 pl-4 text-[10.6px] leading-[1.4] text-[#222222] print:text-[10.2px] print:leading-[1.32]">
                {proj.bullets.map((b) => (
                  <li key={b.id}>{b.text}</li>
                ))}
              </ul>
              <p className="mt-0.5 text-[10.3px] italic text-[#444444] print:text-[9.9px]">
                Tech Stack: {proj.techStack}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Technical Skills */}
      <section className="mt-3.5 print:mt-0">
        <h3 className="border-b border-[#111111] pb-0.5 text-[12px] font-semibold uppercase tracking-wider text-[#111111] print:text-[13px]">
          Technical Skills
        </h3>
        <div className="mt-1.5 space-y-0.5 text-[10.6px] leading-[1.4] text-[#222222] print:mt-1 print:text-[10.2px] print:leading-[1.32]">
          {resume.skills.map((line) => (
            <p key={line.id}>
              <span className="font-bold text-[#111111]">{line.label} : </span>
              <span>{line.value}</span>
            </p>
          ))}
        </div>
      </section>

      {/* Education */}
      <section className="mt-3.5 print:mt-0">
        <h3 className="border-b border-[#111111] pb-0.5 text-[12px] font-semibold uppercase tracking-wider text-[#111111] print:text-[13px]">
          Education
        </h3>
        <div className="mt-1.5 space-y-1.5 text-[10.6px] leading-[1.4] text-[#222222] print:mt-1 print:space-y-1 print:text-[10.2px] print:leading-[1.32]">
          {resume.education.map((edu) => (
            <div key={edu.id}>
              <div className="flex items-baseline justify-between gap-4">
                <span className="font-bold text-[#111111]">
                  {edu.institution}
                </span>
                <span className="text-[#333333]">{edu.period}</span>
              </div>
              <p>
                {edu.credential}
                {edu.link ? (
                  <>
                    {" | "}
                    <a
                      href={edu.link.href}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center text-[#0033e6] hover:underline"
                    >
                      {edu.link.label}
                      <LinkArrowIcon />
                    </a>
                  </>
                ) : null}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Certifications */}
      <section className="mt-3.5 print:mt-0">
        <h3 className="border-b border-[#111111] pb-0.5 text-[12px] font-semibold uppercase tracking-wider text-[#111111] print:text-[13px]">
          Certifications
        </h3>
        <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[10.6px] text-[#222222] print:text-[10.2px] print:leading-[1.32]">
          {resume.certifications.map((cert) => (
            <li key={cert.id}>
              <span className="font-semibold text-[#111111]">{cert.name}</span>{" "}
              | <span className="italic">{cert.issuer}</span>
              {cert.link ? (
                <>
                  {" | "}
                  <a
                    href={cert.link.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center text-[#0033e6] hover:underline"
                  >
                    {cert.link.label}
                    <LinkArrowIcon />
                  </a>
                </>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}

type CoverLetterPrintSurfaceProps = {
  header: MasterResumeDocument["header"];
  letter: CoverLetterOutput;
  format?: CoverLetterFormat;
  companyName?: string;
  jobTitle?: string;
  active: boolean;
};

export function CoverLetterPrintSurface({
  header,
  letter,
  format = "plain",
  companyName,
  jobTitle,
  active,
}: CoverLetterPrintSurfaceProps) {
  const isFormal = format === "formal_letter";
  const formattedDate = new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date());
  const referenceLine =
    letter.subject || (jobTitle ? `Application for ${jobTitle}` : "");

  return (
    <article
      data-print-document={active ? "active" : undefined}
      className={
        active
          ? "hidden print:block font-serif text-[#111111]"
          : "hidden"
      }
    >
      <header className="border-b border-[#111111] pb-3">
        <h2 className="text-[20px] font-semibold">{header.name}</h2>
        <p className="mt-1 text-[11px]">
          {header.email} | {header.phone} |{" "}
          {header.links.map((l) => l.label).join(" | ")}
        </p>
      </header>

      {isFormal ? (
        <div className="mt-4 space-y-3.5 text-[11px] leading-[1.55]">
          <p className="text-[#333333]">{formattedDate}</p>
          <div className="space-y-0.5">
            <p className="font-semibold">Hiring Team</p>
            {companyName ? <p>{companyName}</p> : null}
            {referenceLine ? (
              <p className="pt-1 font-semibold">Re: {referenceLine}</p>
            ) : null}
          </div>
          <p>{letter.greeting}</p>
          <div className="space-y-2.5">
            {letter.paragraphs.map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>
          <p>{letter.closing}</p>
          <p className="whitespace-pre-line font-semibold">{letter.signOff}</p>
        </div>
      ) : (
        <div className="mt-6 space-y-4 text-[11.5px] leading-[1.6]">
          {letter.subject ? (
            <p className="font-semibold">Subject: {letter.subject}</p>
          ) : null}
          <p>{letter.greeting}</p>
          {letter.paragraphs.map((para, i) => (
            <p key={i}>{para}</p>
          ))}
          <p>{letter.closing}</p>
          <p className="whitespace-pre-line font-semibold">{letter.signOff}</p>
        </div>
      )}
    </article>
  );
}

type InterviewPrepPrintSurfaceProps = {
  prep: InterviewPrepOutput;
  companyName?: string;
  jobTitle?: string;
  active: boolean;
};

export function InterviewPrepPrintSurface({
  prep,
  companyName,
  jobTitle,
  active,
}: InterviewPrepPrintSurfaceProps) {
  const roleLabel = [jobTitle, companyName].filter(Boolean).join(" — ");

  return (
    <article
      data-print-document={active ? "active" : undefined}
      className={
        active
          ? "hidden print:block font-sans text-[#111111]"
          : "hidden"
      }
    >
      <header className="border-b border-[#111111] pb-3">
        <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#555555]">
          Interview Preparation • Grounded Q&amp;A
        </p>
        <h2 className="mt-1 text-[18px] font-bold tracking-tight">
          {roleLabel || "Likely Questions & Grounded Answer Outlines"}
        </h2>
        <p className="mt-0.5 text-[10.5px] text-[#444444]">
          {prep.technicalQuestions.length} questions
          {prep.honestPreparationGaps.length > 0
            ? ` • ${prep.honestPreparationGaps.length} preparation gap notes`
            : ""}
        </p>
      </header>

      <section className="mt-4 space-y-3">
        {prep.technicalQuestions.map((q, idx) => (
          <div
            key={idx}
            className="break-inside-avoid rounded-lg border border-[#d4d4d4] p-3 text-[10.5px] leading-[1.45]"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-[11.5px] font-semibold text-[#111111]">
                {idx + 1}. {q.question}
              </p>
              <span className="shrink-0 rounded-full border border-[#cccccc] px-2 py-0.5 font-mono text-[9px] uppercase text-[#444444]">
                {q.category}
              </span>
            </div>
            <p className="mt-1 text-[#444444]">
              <strong>Tests:</strong> {q.whatInterviewerTests}
            </p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#111111]">
              {q.answerOutline.map((point, i) => (
                <li key={i}>{point}</li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      {prep.honestPreparationGaps.length > 0 ? (
        <section className="mt-5">
          <h3 className="border-b border-[#d4d4d4] pb-1.5 text-[13px] font-semibold">
            Honest Preparation Gaps (Private Coaching)
          </h3>
          <div className="mt-2.5 space-y-2">
            {prep.honestPreparationGaps.map((gap, i) => (
              <div
                key={i}
                className="break-inside-avoid rounded-lg border border-[#d4d4d4] p-2.5 text-[10.5px] leading-[1.45]"
              >
                <p className="font-semibold text-[#111111]">{gap.area}</p>
                <p className="mt-0.5 text-[#444444]">{gap.howToHandleHonesty}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </article>
  );
}