// @vitest-environment jsdom
/**
 * Component tests for `FeedbackForm` using React Testing Library.
 * Queries elements by role and label the way a real user finds them, stubs
 * `fetch` so no live email or Supabase call runs, and controls `Date.now`
 * to test the anti-spam timing guard deterministically.
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { FeedbackForm } from "./FeedbackForm";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const EMAIL_HREF = "mailto:ravi@example.com";

async function fillValidFeedback(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/^Name/i), "Ankit Sharma");
  await user.type(screen.getByLabelText(/^Role/i), "Engineering Manager");
  await user.type(
    screen.getByLabelText(/^Feedback/i),
    "Consistently delivered reliable production mobile releases.",
  );
}

describe("FeedbackForm", () => {
  it("shows field errors on empty submit, focuses the first invalid field, and clears on typing", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    render(<FeedbackForm submitLabel="Send feedback" emailHref={EMAIL_HREF} />);
    await user.click(screen.getByRole("button", { name: "Send feedback" }));

    expect(screen.getByText("Please enter your name.")).toBeInTheDocument();
    expect(screen.getByText("Please add your role.")).toBeInTheDocument();
    expect(
      screen.getByText("Please write a slightly longer message."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/^Name/i)).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/^Name/i), "A");
    expect(
      screen.queryByText("Please enter your name."),
    ).not.toBeInTheDocument();
  });

  it("toggles the Role input when clicking suggested role chips", async () => {
    const user = userEvent.setup();
    render(<FeedbackForm submitLabel="Send feedback" emailHref={EMAIL_HREF} />);

    const chip = screen.getByRole("button", { name: "Engineering Manager" });
    const roleInput = screen.getByLabelText(/^Role/i);

    await user.click(chip);
    expect(roleInput).toHaveValue("Engineering Manager");
    expect(chip).toHaveAttribute("aria-pressed", "true");

    await user.click(chip);
    expect(roleInput).toHaveValue("");
    expect(chip).toHaveAttribute("aria-pressed", "false");
  });

  it("blocks submissions sent faster than MIN_SUBMIT_MS without calling fetch", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(Date, "now").mockReturnValue(1_000_000);

    render(<FeedbackForm submitLabel="Send feedback" emailHref={EMAIL_HREF} />);
    await fillValidFeedback(user);
    await user.click(screen.getByRole("button", { name: "Send feedback" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Please wait a moment and try again.",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("submits valid feedback, renders h2 success heading when unstyledShell, and resets", async () => {
    const user = userEvent.setup();
    let now = 1_000_000;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <FeedbackForm
        submitLabel="Send feedback"
        emailHref={EMAIL_HREF}
        unstyledShell
      />,
    );

    await fillValidFeedback(user);
    await user.click(
      screen.getByLabelText("Allow this note to be featured as a testimonial."),
    );
    now += 5_000;
    await user.click(screen.getByRole("button", { name: "Send feedback" }));

    const successHeading = await screen.findByRole("heading", {
      level: 2,
      name: "Feedback sent",
    });
    expect(successHeading).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/contact");
    expect(JSON.parse(String(init.body))).toMatchObject({
      kind: "feedback",
      name: "Ankit Sharma",
      role: "Engineering Manager",
      message: "Consistently delivered reliable production mobile releases.",
      permissionToPublish: true,
    });

    await user.click(screen.getByRole("button", { name: "Send more feedback" }));
    expect(screen.getByLabelText(/^Name/i)).toHaveValue("");
  });

  it("shows an alert and email fallback link when the server returns 503", async () => {
    const user = userEvent.setup();
    let now = 1_000_000;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ error: "Email delivery is temporarily unavailable." }),
        { status: 503, headers: { "Content-Type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    render(<FeedbackForm submitLabel="Send feedback" emailHref={EMAIL_HREF} />);
    await fillValidFeedback(user);
    now += 5_000;
    await user.click(screen.getByRole("button", { name: "Send feedback" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(
      "Email delivery is temporarily unavailable.",
    );
    expect(
      screen.getByRole("link", { name: "Email me instead" }),
    ).toHaveAttribute("href", EMAIL_HREF);
  });
});
