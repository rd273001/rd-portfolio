import { expect, test } from "@playwright/test";

test.describe("Public portfolio routes", () => {
  test("homepage renders hero, skip link, and verified metrics with zero page errors", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await page.goto("/");

    await expect(
      page.getByRole("link", { name: /skip to content/i }),
    ).toBeAttached();
    await expect(
      page.getByRole("heading", { level: 1, name: /ravi dubey/i }),
    ).toBeVisible();
    await expect(page.getByText("10K+").first()).toBeVisible();
    await expect(page.getByText("161 MB").first()).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test("work archive navigates to DFC and AptiBooster case studies", async ({
    page,
  }) => {
    await page.goto("/work");
    await expect(
      page.getByRole("heading", { level: 1 }),
    ).toBeVisible();

    await page.goto("/work/dfc-app");
    await expect(
      page.getByRole("heading", { level: 1, name: /dfc/i }),
    ).toBeVisible();
    await expect(page.getByText(/15\.9 MB/i).first()).toBeVisible();

    const aptiBoosterLink = page
      .locator('a[href="/work/aptibooster"]')
      .first();
    await expect(aptiBoosterLink).toBeVisible();
    await aptiBoosterLink.click();

    await expect(page).toHaveURL(/\/work\/aptibooster$/);
    await expect(
      page.getByRole("heading", { level: 1, name: /aptibooster/i }),
    ).toBeVisible();
  });

  test("dynamic /resume route serves a valid PDF document", async ({
    request,
  }) => {
    const response = await request.get("/resume");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("application/pdf");

    const body = await response.body();
    expect(body.subarray(0, 5).toString("utf8")).toBe("%PDF-");
  });

  test("unauthenticated access to /admin/feedback redirects to /admin/login", async ({
    page,
  }) => {
    await page.goto("/admin/feedback");
    await expect(page).toHaveURL(/\/admin\/login/);
  });
});