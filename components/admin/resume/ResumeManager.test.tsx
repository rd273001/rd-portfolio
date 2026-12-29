// @vitest-environment jsdom
/**
 * Component tests for `ResumeManager` using React Testing Library.
 * Uses `vi.mock` to replace `"use server"` actions so upload/revert flows
 * run locally without touching Supabase Storage.
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  resetResumeAction,
  uploadResumeAction,
} from "@/app/admin/resume/actions";
import { MAX_RESUME_PDF_BYTES } from "@/lib/resume/constants";

import { ResumeManager } from "./ResumeManager";

vi.mock("@/app/admin/resume/actions", () => ({
  uploadResumeAction: vi.fn(),
  resetResumeAction: vi.fn(),
}));

const mockedUploadAction = vi.mocked(uploadResumeAction);
const mockedResetAction = vi.mocked(resetResumeAction);

beforeEach(() => {
  vi.clearAllMocks();
});

describe("ResumeManager", () => {
  it("renders bundled fallback status without the revert control", () => {
    render(
      <ResumeManager
        source="fallback"
        uploadedSizeBytes={null}
        uploadedUpdatedAt={null}
        fallbackSizeBytes={122030}
      />,
    );

    expect(screen.getByText("Bundled fallback (/public)")).toBeInTheDocument();
    expect(screen.getByText("119.2 KB")).toBeInTheDocument();
    expect(screen.getByText("Bundled in build")).toBeInTheDocument();

    const liveLink = screen.getByRole("link", { name: /Open live \/resume/i });
    expect(liveLink).toHaveAttribute("href", "/resume");
    expect(liveLink).toHaveAttribute("target", "_blank");

    expect(
      screen.queryByRole("button", { name: "Revert to bundled PDF" }),
    ).not.toBeInTheDocument();
  });

  it("shows an inline alert when submitting without selecting a PDF", async () => {
    const user = userEvent.setup();

    render(
      <ResumeManager
        source="fallback"
        uploadedSizeBytes={null}
        uploadedUpdatedAt={null}
        fallbackSizeBytes={122030}
      />,
    );

    await user.click(
      screen.getByRole("button", { name: "Upload & publish PDF" }),
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Select a PDF file to upload.",
    );
    expect(mockedUploadAction).not.toHaveBeenCalled();
  });

  it("rejects non-PDF and oversized PDF files on selection", async () => {
    const user = userEvent.setup({ applyAccept: false });

    render(
      <ResumeManager
        source="fallback"
        uploadedSizeBytes={null}
        uploadedUpdatedAt={null}
        fallbackSizeBytes={122030}
      />,
    );

    const input = screen.getByLabelText("Resume PDF file");
    await user.upload(
      input,
      new File(["plain text"], "notes.txt", { type: "text/plain" }),
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Please choose a valid .pdf file.",
    );

    const oversizedBytes = new Uint8Array(MAX_RESUME_PDF_BYTES + 1);
    await user.upload(
      input,
      new File([oversizedBytes], "huge.pdf", { type: "application/pdf" }),
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Resume PDF must be 4 MB or smaller.",
    );
  });

  it("uploads a valid PDF via the Server Action and cache-busts the live link", async () => {
    const user = userEvent.setup();
    mockedUploadAction.mockResolvedValue({
      ok: true,
      message: "Live resume updated.",
      completedAt: 1700000000000,
    });

    render(
      <ResumeManager
        source="fallback"
        uploadedSizeBytes={null}
        uploadedUpdatedAt={null}
        fallbackSizeBytes={122030}
      />,
    );

    const input = screen.getByLabelText("Resume PDF file");
    await user.upload(
      input,
      new File(["%PDF-1.7 sample"], "resume.pdf", { type: "application/pdf" }),
    );
    expect(screen.getByText(/Ready to upload:/i)).toHaveTextContent(
      "Ready to upload: resume.pdf",
    );

    await user.click(
      screen.getByRole("button", { name: "Upload & publish PDF" }),
    );

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Live resume updated.",
    );
    expect(mockedUploadAction).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole("link", { name: /Open live \/resume/i }),
    ).toHaveAttribute("href", "/resume?t=1700000000000");
  });

  it("guards revert with a 2-step inline confirmation when using Supabase Storage", async () => {
    const user = userEvent.setup();
    mockedResetAction.mockResolvedValue({
      ok: true,
      message: "Reverted to fallback PDF.",
      completedAt: 1700000001000,
    });

    render(
      <ResumeManager
        source="supabase"
        uploadedSizeBytes={122030}
        uploadedUpdatedAt="2026-12-22T22:56:00.000Z"
        fallbackSizeBytes={120000}
      />,
    );

    expect(screen.getByText("Supabase Storage (dynamic)")).toBeInTheDocument();
    expect(screen.getByText("2026-12-22 22:56 UTC")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Revert to bundled PDF" }),
    );
    expect(
      screen.getByRole("button", { name: "Confirm revert" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(
      screen.queryByRole("button", { name: "Confirm revert" }),
    ).not.toBeInTheDocument();
    expect(mockedResetAction).not.toHaveBeenCalled();

    await user.click(
      screen.getByRole("button", { name: "Revert to bundled PDF" }),
    );
    await user.click(screen.getByRole("button", { name: "Confirm revert" }));

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Reverted to fallback PDF.",
    );
    expect(mockedResetAction).toHaveBeenCalledTimes(1);
  });
});
