export type MasterResumeVariant = "mobile" | "web";

export type ResumeLink = {
  label: string;
  href: string;
};

export type ResumeExperienceEntry = {
  id: string;
  company: string;
  location: string;
  roles: {
    title: string;
    period: string;
  }[];
  bullets: {
    id: string;
    text: string;
    factIds: string[];
  }[];
};

export type ResumeProjectEntry = {
  id: string;
  name: string;
  subtitle?: string;
  links: ResumeLink[];
  bullets: {
    id: string;
    text: string;
    factIds: string[];
  }[];
  techStack: string;
};

export type ResumeSkillLine = {
  id: string;
  label: string;
  value: string;
};

export type ResumeEducationEntry = {
  id: string;
  institution: string;
  period: string;
  credential: string;
  link?: ResumeLink;
};

export type ResumeCertificationEntry = {
  id: string;
  name: string;
  issuer: string;
  link?: ResumeLink;
};

export type MasterResumeDocument = {
  variant: MasterResumeVariant;
  variantLabel: string;
  header: {
    name: string;
    email: string;
    phone: string;
    links: ResumeLink[];
  };
  summary: string;
  experience: ResumeExperienceEntry[];
  projects: ResumeProjectEntry[];
  skills: ResumeSkillLine[];
  education: ResumeEducationEntry[];
  certifications: ResumeCertificationEntry[];
};