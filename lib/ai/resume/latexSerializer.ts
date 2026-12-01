import type { MasterResumeDocument } from "./types";

function escapeLatex(text: string): string {
  return text
    .replace(/\\/g, "\\textbackslash{}")
    .replace(/([&%$#_{}])/g, "\\$1")
    .replace(/~/g, "\\textasciitilde{}")
    .replace(/\^/g, "\\textasciicircum{}");
}

/**
 * Highlights verified metrics, tech tags, and numbers with \textbf{...}
 * matching Ravi's Overleaf template while keeping LaTeX syntax clean.
 */
function formatBulletText(rawText: string): string {
  // If the text already has LaTeX commands (like \textbf), don't double-escape
  if (rawText.includes("\\textbf") || rawText.includes("\\texttt")) {
    return rawText;
  }

  // Pre-escape special characters
  let text = escapeLatex(rawText);

  // Normalize arrows and approx symbols
  text = text.replace(/->/g, "$\\rightarrow$");
  text = text.replace(/\\textasciitilde{}/g, "$\\sim$");
  text = text.replace(/~/g, "$\\sim$");

  // Bold known key phrases and metrics matching Overleaf source
  const boldPhrases = [
    "10,000+ downloads",
    "3,554+ enrolled students",
    "1,000+ downloads",
    "10.36\\% vs. pre-revamp baseline (to 0.1\\%)",
    "894 ms to 794 ms",
    "161 MB Zoom Meeting SDK",
    "177 MB to 15.9 MB",
    "21.02 MB to 15.9 MB (24.36\\%)",
    "23.7 MB to 20.4 MB",
    "29.1\\% $\\rightarrow$ 2.8\\%",
    "400+ certificate requests",
    "466+ pending requests",
    "466+ certificates",
    "466+ PDF certificates",
    "DFC",
    "AptiBooster",
  ];

  for (const phrase of boldPhrases) {
    const escapedPhrase = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`(?<!\\\\textbf\\{)${escapedPhrase}(?!\\})`, "g");
    text = text.replace(regex, `\\textbf{${phrase}}`);
  }

  // Code font for packages
  text = text.replace(/react-native-video/g, "\\texttt{react-native-video}");

  return text;
}

/**
 * Serializes a MasterResumeDocument into the exact Overleaf LaTeX source
 * matching Ravi's ATS-focused 1-page template.
 */
export function serializeResumeToLatex(doc: MasterResumeDocument): string {
  const cleanPhone = doc.header.phone.replace(/^\+/, "");

  const headerLinks = doc.header.links
    .map((l) => `$|$\\ \\href{${l.href}}{${escapeLatex(l.label)}}`)
    .join("\n");

  const experienceBlock = doc.experience
    .map((exp) => {
      const rolesLines = exp.roles
        .map(
          (role) =>
            `\\textmd{\\textbf{${escapeLatex(role.title)}}} & \\hfill ${escapeLatex(role.period)}\\\\[2pt]`,
        )
        .join("\n");

      const bulletsLines = exp.bullets
        .map((b) => `• ${formatBulletText(b.text)} \\newline`)
        .join("\n");

      return `\\begin{tabularx}{\\linewidth}{ @{}l r@{} }
\\textbf{${escapeLatex(exp.company)}} & \\hfill ${escapeLatex(exp.location)}\\\\[2pt]
${rolesLines}
\\multicolumn{2}{@{}X@{}}{
${bulletsLines}
}
\\end{tabularx}`;
    })
    .join("\n\n");

  const projectsBlock = doc.projects
    .map((proj) => {
      const links = proj.links
        .map((l) => `$|$ \\href{${l.href}}{${escapeLatex(l.label)} \\LinkArrow}`)
        .join(" ");
      const sub = proj.subtitle
        ? ` (\\textit{${escapeLatex(proj.subtitle)}})`
        : "";

      const bulletsLines = proj.bullets
        .map((b) => `• ${formatBulletText(b.text)} \\newline`)
        .join("\n");

      return `\\begin{tabularx}{\\linewidth}{ @{}l r@{} }
\\textbf{${escapeLatex(proj.name)}}${sub}${links ? ` ${links}` : ""}\\\\[2.5pt]
\\multicolumn{2}{@{}X@{}}{
${bulletsLines}
\\textit{Tech Stack: ${escapeLatex(proj.techStack)}}
}
\\end{tabularx}`;
    })
    .join("\n\n");

  const skillsBlock = doc.skills
    .map(
      (s) =>
        `\\textbf{${escapeLatex(s.label)} :} & \\normalsize{${escapeLatex(s.value)}}\\\\`,
    )
    .join("\n");

  const eduBlock = doc.education
    .map((e) => {
      const link = e.link
        ? ` $|$ \\href{${e.link.href}}{${escapeLatex(e.link.label)} \\LinkArrow}`
        : "";
      return `\\textbf{${escapeLatex(e.institution)}} \\hfill ${escapeLatex(e.period)}\\\\
${escapeLatex(e.credential)}${link}`;
    })
    .join("\n\n");

  const certBlock = doc.certifications
    .map((c) => {
      const link = c.link
        ? ` $|$ \\href{${c.link.href}}{${escapeLatex(c.link.label)} \\LinkArrow}`
        : "";
      return `• \\textbf{${escapeLatex(c.name)}} $|$ \\textit{${escapeLatex(c.issuer)}}${link}`;
    })
    .join("\n");

  return `%-----------------------------------------------------------------------------------------------------------------------------------------------%
% ATS-focused one-page resume
%-----------------------------------------------------------------------------------------------------------------------------------------------
%

\\documentclass[a4paper,10pt]{article}
\\usepackage{url}
\\usepackage{parskip}
\\RequirePackage{color}
\\RequirePackage{graphicx}
\\usepackage[usenames,dvipsnames]{xcolor}
\\usepackage[left=0.45in,top=0.30in,right=0.45in,bottom=0.30in]{geometry}
\\usepackage{tabularx}
\\usepackage{enumitem}
\\newcolumntype{C}{>{\\centering\\arraybackslash}X}
\\usepackage{supertabular}
\\usepackage{titlesec}
\\usepackage{multicol}
\\usepackage{multirow}
\\titleformat{\\section}{\\Large\\scshape\\raggedright}{}{0em}{}[\\titlerule]
\\titlespacing{\\section}{0pt}{4pt}{2.5pt}
\\usepackage[unicode, draft=false]{hyperref}
\\definecolor{linkcolour}{RGB}{0,51,230}
\\hypersetup{colorlinks,breaklinks,urlcolor=linkcolour,linkcolor=linkcolour}
\\usepackage{fontawesome5}
\\usepackage{tikz}

% Define a clean, standalone geometric link arrow macro
\\newcommand{\\LinkArrow}{%
    \\tikz[x=1.1ex, y=1.1ex, baseline={([yshift=-0.1ex]current bounding box.south)}]{%
        \\draw[line width={0.10ex}, line cap=round, line join=round] (0,0) -- (1,1);
        \\draw[line width={0.10ex}, line cap=round, line join=round] (0.4,1) -- (1,1) -- (1,0.4);
    }%
}
\\begin{document}
\\pagestyle{empty}

\\begin{tabularx}{\\linewidth}{@{} C @{}}
\\huge{\\textbf{${escapeLatex(doc.header.name)}}}\\\\[5.5pt]
\\href{mailto:${doc.header.email}}{${escapeLatex(doc.header.email)}}
$|$\\ \\href{tel:${doc.header.phone}}{\\raisebox{0.1\\height}{+}${escapeLatex(cleanPhone)}}
${headerLinks}
\\end{tabularx}

\\vfill
\\section{\\Large Summary}
${escapeLatex(doc.summary)}

\\vfill
\\section{\\Large Work Experience}
${experienceBlock}

\\vfill
\\section{\\Large Projects}
${projectsBlock}

\\vfill
\\section{\\Large Technical Skills}
\\begin{tabularx}{\\linewidth}{@{}l X@{}}
${skillsBlock}
\\end{tabularx}

\\vfill
\\section{\\Large Education}
${eduBlock}

\\vfill
\\section{\\Large Certifications}
${certBlock}
\\end{document}
`;
}