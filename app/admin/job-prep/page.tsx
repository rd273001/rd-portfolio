import type { Metadata } from "next";

import { AdminPageIntro } from "@/components/admin/AdminPageIntro";
import { JobPrepWorkbench } from "@/components/admin/JobPrepWorkbench";
import { Container } from "@/components/primitives";
import { isAiConfigured } from "@/lib/ai/config";
import { getConfiguredModel } from "@/lib/ai/models";
import { MASTER_RESUMES } from "@/lib/ai/resume/masterResumes";
import { requireAdmin } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Job Application Workbench",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminJobPrepPage() {
  await requireAdmin("/admin/job-prep");

  return (
    <section className="py-12 sm:py-16 print:py-0">
      <Container className="print:max-w-none print:px-0">
        <div className="print:hidden">
          <AdminPageIntro
            eyebrow="Private workbench"
            title="Job Application Workbench"
            description="Evaluate job descriptions against verified portfolio facts, tailor your 1-page resume without inventing claims, draft cover letters, answer form questions within character limits, and prepare for interviews."
          />
        </div>

        <JobPrepWorkbench
          aiConfigured={isAiConfigured()}
          modelName={getConfiguredModel()}
          masterResumes={MASTER_RESUMES}
        />
      </Container>
    </section>
  );
}