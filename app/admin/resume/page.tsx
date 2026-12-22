import type { Metadata } from "next";

import { AdminPageIntro } from "@/components/admin/AdminPageIntro";
import { AdminPanel } from "@/components/admin/AdminPanel";
import { FeedbackStoreSetup } from "@/components/admin/feedback/FeedbackStoreSetup";
import { ResumeManager } from "@/components/admin/resume/ResumeManager";
import { Container } from "@/components/primitives";
import { requireAdmin } from "@/lib/auth/session";
import { PUBLIC_RESUME_ROUTE } from "@/lib/resume/constants";
import { getResumeStorageStatus } from "@/lib/resume/storage";
import { formatByteSize } from "@/lib/resume/validation";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Resume",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminResumePage() {
  await requireAdmin("/admin/resume");
  const status = await getResumeStorageStatus();

  if (status.status === "not_configured") {
    return (
      <section className="py-12 sm:py-16">
        <Container>
          <AdminPageIntro
            title="Resume"
            description={`You are signed in. Connect Supabase to swap the PDF served at ${PUBLIC_RESUME_ROUTE} without redeploying.`}
          />
          <AdminPanel role="status" className="mt-6">
            Currently serving the bundled fallback PDF (
            <code className="font-mono text-[13px] text-foreground">
              public/resume/ravi-dubey-resume.pdf
            </code>
            {status.fallbackSizeBytes !== null
              ? `, ${formatByteSize(status.fallbackSizeBytes)}`
              : ""}
            ).
          </AdminPanel>
          <FeedbackStoreSetup />
        </Container>
      </section>
    );
  }

  return (
    <section className="py-12 sm:py-16">
      <Container>
        <AdminPageIntro
          title="Resume"
          description="Upload a fresh PDF to update the live resume across ravidubey.in immediately — backed by private Supabase Storage with automatic static fallback."
        />
        <ResumeManager
          source={status.source}
          uploadedSizeBytes={status.uploadedSizeBytes}
          uploadedUpdatedAt={status.uploadedUpdatedAt}
          fallbackSizeBytes={status.fallbackSizeBytes}
          storageError={status.storageError}
        />
      </Container>
    </section>
  );
}