// @vitest-environment jsdom
/**
 * Component tests for `InquiryForm` using React Testing Library.
 * Exercises the custom accessible `CustomSelect` reason dropdown alongside
 * form validation, happy-path submission, and network error handling.
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { site } from "@/content/site";

import { InquiryForm } from "./InquiryForm";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const EMAIL_HREF = "mailto:ravi@example.com";

function renderInquiryForm() {
  return render(
    <InquiryForm
      title="Start a conversation"
      description="Share a role, project, or collaboration note."
      submitLabel="Send message"
      reasons={site.contact.inquiry.reasons}
      emailHref={EMAIL_HREF}
    />,
  );
}

describe("InquiryForm", () => {
  it("shows required field errors on empty submit without calling fetch", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    renderInquiryForm();
    await user.click(screen.getByRole("button", { name: "Send message" }));

    expect(screen.getByText("Please enter your name.")).toBeInTheDocument();
    expect(screen.getByText("Please enter a valid email.")).toBeInTheDocument();
    expect(screen.getByText("Please choose a reason.")).toBeInTheDocument();
    expect(
      screen.getByText("Please write a slightly longer message."),
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("selects a reason from CustomSelect, submits valid inquiry, and resets cleanly", async () => {
    const user = userEvent.setup();
    let now = 2_000_000;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    renderInquiryForm();

    await user.type(screen.getByLabelText(/^Name/i), "Priya Nair");
    await user.type(screen.getByLabelText(/^Email/i), "Priya@Example.COM");
    await user.click(screen.getByRole("combobox", { name: "Reason" }));
    await user.click(
      screen.getByRole("option", { name: "Software engineering role" }),
    );
    await user.type(
      screen.getByLabelText(/^Message/i),
      "We would love to chat about a Frontend Engineer role.",
    );

    now += 5_000;
    await user.click(screen.getByRole("button", { name: "Send message" }));

    expect(await screen.findByText("Message sent")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/contact");
    expect(JSON.parse(String(init.body))).toMatchObject({
      kind: "inquiry",
      name: "Priya Nair",
      // Raw input is sent; server-side parseContactRequest lowercases email.
      email: "Priya@Example.COM",
      reason: "role",
      message: "We would love to chat about a Frontend Engineer role.",
    });

    await user.click(
      screen.getByRole("button", { name: "Send another message" }),
    );
    expect(screen.getByLabelText(/^Name/i)).toHaveValue("");
  });

  it("shows fallback error alert when fetch rejects", async () => {
    const user = userEvent.setup();
    let now = 2_000_000;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Offline")));

    renderInquiryForm();

    await user.type(screen.getByLabelText(/^Name/i), "Priya Nair");
    await user.type(screen.getByLabelText(/^Email/i), "priya@example.com");
    await user.click(screen.getByRole("combobox", { name: "Reason" }));
    await user.click(
      screen.getByRole("option", { name: "Software engineering role" }),
    );
    await user.type(
      screen.getByLabelText(/^Message/i),
      "We would love to chat about a Frontend Engineer role.",
    );

    now += 5_000;
    await user.click(screen.getByRole("button", { name: "Send message" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(
      "Could not send the message. Please try email instead.",
    );
    expect(
      screen.getByRole("link", { name: "Email me instead" }),
    ).toHaveAttribute("href", EMAIL_HREF);
  });
});