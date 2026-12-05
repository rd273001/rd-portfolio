import { formatMetricRange, getMetricsByIds } from "@/content/metrics";
import { projects } from "@/content/projects";

export type ResolvedChapterContext = {
  projectId: string;
  projectName: string;
  caseStudyHref: string;
  chapterId: string;
  eyebrow: string;
  title: string;
  body: string;
  notes: string[];
  suggestedQuestions: string[];
  metricLines: string[];
};

/**
 * Looks up a verified case-study story chapter by ID so the public assistant
 * can scope its answer to the exact beat a visitor is reading.
 */
export function getStoryChapterContext(
  chapterId: string,
): ResolvedChapterContext | null {
  const id = chapterId.trim();
  if (!id) {
    return null;
  }

  for (const project of projects) {
    const chapters = project.story?.chapters ?? [];
    const chapter = chapters.find((item) => item.id === id);
    if (!chapter) {
      continue;
    }

    const metrics = getMetricsByIds(chapter.metricIds).filter(
      (metric) => metric.status === "verified",
    );
    const metricLines = metrics.map((metric) => {
      const range = formatMetricRange(metric);
      return range
        ? `${metric.label}: ${metric.value} (${range})`
        : `${metric.label}: ${metric.value}`;
    });

    return {
      projectId: project.id,
      projectName: project.name,
      caseStudyHref: project.caseStudyHref ?? `/work/${project.id}`,
      chapterId: chapter.id,
      eyebrow: chapter.eyebrow,
      title: chapter.title,
      body: chapter.body,
      notes: chapter.ai?.notes ?? [],
      suggestedQuestions: chapter.ai?.suggestedQuestions ?? [],
      metricLines,
    };
  }

  return null;
}
