import { expect, type Locator, type Page, test } from "@playwright/test";

/**
 * E2E guards for the mobile adaptation work.
 *
 * These assertions cannot live in the vitest suite: jsdom has no layout engine,
 * so every `getBoundingClientRect()` returns zeroes and CSS media queries are
 * whatever the mock says. Real geometry needs a real browser.
 *
 * Scoped to the `mobile` project — the desktop/tablet projects deliberately
 * skip everything except the "bottom nav is mobile-only" check.
 */

/** WCAG 2.5.5 / Apple HIG minimum. */
const MIN_TOUCH_PX = 44;
/**
 * `max-sm:` is a 640px breakpoint, but `min-h-11`/`min-w-11` resolve to exactly
 * 44px and sub-pixel layout rounding can shave a hair off. Allow 1px.
 */
const TOLERANCE_PX = 1;

const ROUTES = [
  "/account-data/characters",
  "/artifact-filter/configure",
  "/tier-list/characters",
  "/archive/characters",
  "/team-comp/damage",
];

function isMobileViewport(page: Page): boolean {
  const size = page.viewportSize();
  return size !== null && size.width < 640;
}

/**
 * Dismiss the first-run onboarding overlay.
 *
 * On a fresh profile the app opens a guide (`BuildsDefaultPresetPrompt` waits
 * 1200ms precisely because "tours start after ~800ms"). Below `lg` that guide
 * is a vaul Drawer, and Radix marks everything outside an open modal
 * `aria-hidden="true"`. The bottom nav, filter chips and tabs are all still in
 * the DOM and correctly sized — but `getByRole` cannot see them, because a
 * screen reader could not either. Assertions must run against the settled page,
 * not the onboarding state.
 *
 * Escape rather than a Close button: the drawer has no accessible close
 * control, and Escape is what both Radix Dialog and vaul bind by default.
 */
async function dismissOnboarding(page: Page): Promise<void> {
  const overlay = page.locator('[role="dialog"], [role="alertdialog"]');
  // The guide is timer-driven, so it can appear *after* networkidle. Poll a
  // few times rather than dismissing once and hoping.
  for (let attempt = 0; attempt < 6; attempt++) {
    if ((await overlay.count()) === 0) {
      if (attempt > 0) return;
      // Give the ~800ms timer a chance to fire before declaring it settled.
      await page.waitForTimeout(500);
      continue;
    }
    await page.keyboard.press("Escape");
    await expect(overlay).toHaveCount(0, { timeout: 5_000 });
    return;
  }
}

/** Wait for the SPA shell, its lazy route chunk, and first-run onboarding. */
async function gotoRoute(page: Page, route: string): Promise<void> {
  await page.goto(route);
  await page.waitForLoadState("networkidle");
  await dismissOnboarding(page);
}

/**
 * Assert every *visible* element matched by `locator` clears the touch target
 * minimum on at least the axis that matters.
 *
 * Zero-size boxes are skipped rather than failed: an element can be attached,
 * pass `:visible`, and still be collapsed inside a closed accordion.
 */
async function expectTouchTargets(
  locator: Locator,
  label: string
): Promise<number> {
  const count = await locator.count();
  let checked = 0;

  for (let i = 0; i < count; i++) {
    const element = locator.nth(i);
    if (!(await element.isVisible())) continue;
    const box = await element.boundingBox();
    if (!box || box.width === 0 || box.height === 0) continue;

    const text = ((await element.textContent()) ?? "").trim().slice(0, 24);
    expect(
      box.height,
      `${label}[${i}] "${text}" height ${box.height}px < ${MIN_TOUCH_PX}px`
    ).toBeGreaterThanOrEqual(MIN_TOUCH_PX - TOLERANCE_PX);
    checked++;
  }

  return checked;
}

test.describe("mobile bottom navigation", () => {
  test("is present on phones and absent on wider viewports", async ({
    page,
  }) => {
    await gotoRoute(page, "/archive/characters");
    const nav = page.getByRole("navigation", { name: "Sections", exact: true });

    if (!isMobileViewport(page)) {
      // `sm:hidden` — the element renders but must not be visible.
      await expect(nav).toBeHidden();
      return;
    }

    await expect(nav).toBeVisible();
    const links = nav.getByRole("link");
    await expect(links).toHaveCount(5);
    expect(await expectTouchTargets(links, "bottom nav link")).toBe(5);
  });

  test("switches section in one tap", async ({ page }) => {
    test.skip(!isMobileViewport(page), "mobile-only affordance");

    await gotoRoute(page, "/archive/characters");
    const nav = page.getByRole("navigation", { name: "Sections", exact: true });

    await nav.getByRole("link").nth(3).tap();
    await expect(page).toHaveURL(/\/tier-list/);
    // aria-current is what a screen reader uses to announce the active section.
    await expect(nav.getByRole("link").nth(3)).toHaveAttribute(
      "aria-current",
      "page"
    );
  });
});

test.describe("mobile touch targets", () => {
  test.beforeEach(({ page }) => {
    test.skip(!isMobileViewport(page), "touch sizing is a max-sm: concern");
  });

  test("archive filter chips are tappable", async ({ page }) => {
    await gotoRoute(page, "/archive/characters");
    // Scoped by test id rather than by class — utility classes are an
    // implementation detail that tailwind-merge can reorder or drop.
    const chips = page.getByTestId("archive-filter-chips").getByRole("button");
    const checked = await expectTouchTargets(chips, "filter chip");
    expect(checked, "expected filter chips to be rendered").toBeGreaterThan(0);
  });

  test("tab triggers are tappable", async ({ page }) => {
    // Tier list, not account-data: every account-data tab route renders an
    // empty state ("Account Data & Builds Required") on the seeded E2E
    // profile, so its tablist never mounts and the assertion would pass
    // vacuously. The tier-list element tabs are always present.
    await gotoRoute(page, "/tier-list/characters");
    const tabs = page.getByRole("tab");
    const checked = await expectTouchTargets(tabs, "tab");
    expect(checked, "expected tabs to be rendered").toBeGreaterThan(0);
  });
});

test.describe("mobile layout integrity", () => {
  test.beforeEach(({ page }) => {
    test.skip(!isMobileViewport(page), "overflow is a narrow-viewport concern");
  });

  for (const route of ROUTES) {
    test(`${route} does not scroll horizontally`, async ({ page }) => {
      await gotoRoute(page, route);

      const overflow = await page.evaluate(() => {
        const doc = document.documentElement;
        return {
          scrollWidth: doc.scrollWidth,
          clientWidth: doc.clientWidth,
          // Name the widest offender so a failure is actionable.
          culprit: Array.from(document.querySelectorAll<HTMLElement>("*"))
            .filter(
              (el) => el.getBoundingClientRect().right > doc.clientWidth + 1
            )
            .map((el) => `${el.tagName.toLowerCase()}.${el.className}`)
            .slice(0, 3),
        };
      });

      expect(
        overflow.scrollWidth,
        `horizontal overflow on ${route}; widest: ${overflow.culprit.join(" | ")}`
      ).toBeLessThanOrEqual(overflow.clientWidth + 1);
    });
  }
});
