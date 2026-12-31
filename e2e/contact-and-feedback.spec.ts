import { expect, test } from "@playwright/test";

test.describe("Contact inquiry and feedback flows", () => {
  test("homepage inquiry form validates required fields and submits cleanly with mocked API", async ({
    page,
  }) => {
    let submittedPayload: Record<string, unknown> | null = null;

    await page.route("**/api/contact", async (route) => {
      submittedPayload = route.request().postDataJSON() as Record<
        string,
        unknown
      >;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true }),
      });
    });

    await page.goto("/#contact");

    const submitButton = page.getByRole("button", { name: "Send message" });
    await submitButton.scrollIntoViewIfNeeded();
    await submitButton.click();

    // Client-side validation catches empty required fields without hitting the API.
    await expect(page.getByText(/enter your name/i)).toBeVisible();
    expect(submittedPayload).toBeNull();

    await page.locator("#inquiry-name").fill("Priya Sharma");
    await page.locator("#inquiry-email").fill("priya@example.com");

    await page.locator("#inquiry-reason").click();
    await page
      .getByRole("option", { name: "Software engineering role" })
      .click();

    await page
      .locator("#inquiry-message")
      .fill("Interested in discussing a React Native and Next.js role.");

    // Wait past the form's anti-bot MIN_SUBMIT_MS guard (1.5s) before submitting.
    await page.waitForTimeout(1600);
    await submitButton.click();

    await expect(page.getByText("Message sent")).toBeVisible();
    expect(submittedPayload).toMatchObject({
      kind: "inquiry",
      name: "Priya Sharma",
      email: "priya@example.com",
      reason: "role",
    });
  });

  test("feedback page renders heading, back link, and validates empty submit", async ({
    page,
  }) => {
    await page.goto("/feedback");

    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /share feedback or testimonial/i,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /back to home/i }),
    ).toHaveAttribute("href", "/");

    await page.getByRole("button", { name: "Send feedback" }).click();
    await expect(page.getByText(/enter your name/i)).toBeVisible();
  });
});