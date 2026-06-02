import { expect, test, type Page } from "@playwright/test";

/**
 * Helpers — Konva renders to a single canvas, so we can't query individual
 * tokens via the DOM. The BattleCanvas component publishes the current
 * token/terrain counts as data attributes on the status bar, which gives us
 * a reliable assertion target.
 */
const tokenCount = async (page: Page): Promise<number> => {
  const value = await page.locator('[data-testid="status-bar"]').getAttribute("data-token-count");
  return Number(value ?? "0");
};

const terrainCount = async (page: Page): Promise<number> => {
  const value = await page
    .locator('[data-testid="status-bar"]')
    .getAttribute("data-terrain-count");
  return Number(value ?? "0");
};

const waitForTokens = async (page: Page, expected: number) => {
  await expect
    .poll(() => tokenCount(page), {
      message: `expected ${expected} tokens`,
      timeout: 5000,
    })
    .toBe(expected);
};

const waitForTerrain = async (page: Page, expected: number) => {
  await expect
    .poll(() => terrainCount(page), {
      message: `expected ${expected} terrain pieces`,
      timeout: 5000,
    })
    .toBe(expected);
};

/**
 * Click the canvas at points spread across one half of the visible board.
 * `region: "top"` clicks in the upper half, `region: "bottom"` in the lower.
 * Splitting regions keeps tokens placed in the first call from sitting under
 * the terrain clicks of the second call (which would be eaten by the token
 * group instead of placing terrain on the empty stage).
 */
const clickGridPattern = async (
  page: Page,
  count: number,
  startTool: "place-token" | "place-terrain",
  region: "top" | "bottom" = "top",
) => {
  const canvas = page.getByTestId("battle-canvas");
  const box = await canvas.boundingBox();
  if (!box) throw new Error("canvas has no bounding box");

  // Switch tool via keyboard shortcut (T = place-token, R = place-terrain).
  await page.keyboard.press(startTool === "place-token" ? "t" : "r");

  const padding = 80;
  const innerW = box.width - padding * 2;
  // Each region is one half of the inner area.
  const halfH = (box.height - padding * 2) / 2;
  const yBase = region === "top" ? padding : padding + halfH;

  const cols = Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / cols);
  let placed = 0;
  for (let r = 0; r < rows && placed < count; r++) {
    for (let c = 0; c < cols && placed < count; c++) {
      const x = padding + (innerW * (c + 0.5)) / cols;
      const y = yBase + (halfH * (r + 0.5)) / rows;
      await canvas.click({ position: { x, y } });
      placed++;
    }
  }
};

/**
 * The first-launch onboarding overlay auto-opens on every fresh browser
 * context (Playwright isolates storage per test). Each test needs to
 * dismiss it before interacting with the canvas / toolbar.
 */
const dismissOnboarding = async (page: Page): Promise<void> => {
  const button = page.getByRole("button", { name: "Got it" });
  // The dialog is lazy-loaded, so wait briefly for it. If it doesn't appear
  // within the timeout we assume it was already dismissed.
  try {
    await button.waitFor({ state: "visible", timeout: 3000 });
  } catch {
    return;
  }
  await button.click();
  await expect(button).toBeHidden();
};

test.describe("BattleTable smoke", () => {
  test("places tokens + terrain, saves, reloads, restores identical state", async ({
    page,
  }) => {
    await page.goto("/");
    await dismissOnboarding(page);

    // Initial empty board.
    await expect(page.getByTestId("status-bar")).toBeVisible();
    await waitForTokens(page, 0);
    await waitForTerrain(page, 0);

    // Place 4 tokens in the upper half.
    await clickGridPattern(page, 4, "place-token", "top");
    await waitForTokens(page, 4);

    // Place 3 terrain pieces in the lower half so they don't land on tokens.
    await clickGridPattern(page, 3, "place-terrain", "bottom");
    await waitForTerrain(page, 3);

    // Switch back to Select so toolbar buttons aren't sticky.
    await page.keyboard.press("v");

    // Save the board.
    await page.getByRole("button", { name: "Save", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    const input = dialog.getByRole("textbox");
    await input.fill("E2E Smoke");
    await dialog.getByRole("button", { name: "Save", exact: true }).click();
    await expect(dialog).toBeHidden();

    // Reload to flush in-memory state — only IndexedDB should survive.
    await page.reload();
    await waitForTokens(page, 0);

    // Open the saved board.
    await page.getByRole("button", { name: "Load", exact: true }).click();
    const loadDialog = page.getByRole("dialog");
    await expect(loadDialog).toBeVisible();
    await loadDialog.getByRole("button", { name: "Load", exact: true }).first().click();

    // State should be restored from IndexedDB.
    await waitForTokens(page, 4);
    await waitForTerrain(page, 3);
  });

  test("save-over updates the existing entry in place (no duplicate)", async ({ page }) => {
    await page.goto("/");
    await dismissOnboarding(page);

    // Place 2 tokens, then save as a new board.
    await clickGridPattern(page, 2, "place-token", "top");
    await waitForTokens(page, 2);
    await page.keyboard.press("v"); // back to Select

    await page.getByRole("button", { name: "Save", exact: true }).click();
    const saveDialog = page.getByRole("dialog");
    await expect(saveDialog).toBeVisible();
    const nameInput = saveDialog.getByRole("textbox");
    await nameInput.fill("E2E Save-Over");
    await saveDialog.getByRole("button", { name: "Save", exact: true }).click();
    await expect(saveDialog).toBeHidden();

    // Reload to flush in-memory state, then load the saved board so the
    // canvas store gets a sourceId.
    await page.reload();
    await waitForTokens(page, 0);
    await page.getByRole("button", { name: "Load", exact: true }).click();
    let loadDialog = page.getByRole("dialog");
    await expect(loadDialog).toBeVisible();
    await loadDialog.getByRole("button", { name: "Load", exact: true }).first().click();
    await waitForTokens(page, 2);

    // Add one more token, then re-save using "Update existing".
    await clickGridPattern(page, 1, "place-token", "bottom");
    await waitForTokens(page, 3);
    await page.keyboard.press("v");

    await page.getByRole("button", { name: "Save", exact: true }).click();
    const updateDialog = page.getByRole("dialog");
    await expect(updateDialog).toBeVisible();
    // The "Update existing" button is only present when a source id is loaded.
    await updateDialog.getByRole("button", { name: /update existing/i }).click();
    await expect(updateDialog).toBeHidden();

    // Reload and confirm there is still exactly ONE board called "E2E Save-Over".
    await page.reload();
    await waitForTokens(page, 0);
    await page.getByRole("button", { name: "Load", exact: true }).click();
    loadDialog = page.getByRole("dialog");
    await expect(loadDialog).toBeVisible();
    await expect(loadDialog.getByText("E2E Save-Over")).toHaveCount(1);

    // Loading should restore 3 tokens (the update persisted).
    await loadDialog.getByRole("button", { name: "Load", exact: true }).first().click();
    await waitForTokens(page, 3);
  });

  test("Saved-boards page filters by search query", async ({ page }) => {
    await page.goto("/");
    await dismissOnboarding(page);

    // Save two boards with distinct names so we can search between them.
    const saveOne = async (boardName: string) => {
      await clickGridPattern(page, 1, "place-token", "top");
      await page.keyboard.press("v");
      await page.getByRole("button", { name: "Save", exact: true }).click();
      const d = page.getByRole("dialog");
      await expect(d).toBeVisible();
      const input = d.getByRole("textbox");
      await input.fill(boardName);
      // Use the green Save button (works whether or not a source is loaded).
      const greenSave = d.getByRole("button", { name: /^(Save|Save as new)$/ });
      await greenSave.click();
      await expect(d).toBeHidden();
      // Start fresh for the next save. The confirm appears only when there
      // are tokens/terrain on the board.
      page.once("dialog", (d2) => void d2.accept());
      await page.getByRole("button", { name: "New", exact: true }).click();
      await waitForTokens(page, 0);
    };

    await saveOne("Hellblastered Hills");
    await saveOne("Sector Mechanicus alpha");

    // Navigate to the Saved page.
    await page.getByRole("link", { name: "Saved" }).click();
    const controls = page.getByTestId("boards-controls");
    await expect(controls).toBeVisible();
    await expect(page.getByTestId("boards-count")).toHaveText("2 of 2");

    // Filter to one entry — "Hellb" only matches "Hellblastered Hills".
    await page.getByLabel("Search saved boards").fill("Hellb");
    await expect(page.getByTestId("boards-count")).toHaveText("1 of 2");
    await expect(page.getByText("Hellblastered Hills")).toBeVisible();
    await expect(page.getByText("Sector Mechanicus alpha")).toBeHidden();

    // Filter to nothing.
    await page.getByLabel("Search saved boards").fill("xenos");
    await expect(page.getByText(/No boards match/)).toBeVisible();

    // Clear filter restores the full set.
    await page.getByLabel("Search saved boards").fill("");
    await expect(page.getByTestId("boards-count")).toHaveText("2 of 2");
  });

  test("undo / redo round-trips a token burst as a single grouped step", async ({
    page,
  }) => {
    await page.goto("/");
    await dismissOnboarding(page);
    await waitForTokens(page, 0);

    // Placing 3 tokens in quick succession collapses into one undo entry
    // (Phase 11 history-grouping change). The burst-as-one-step is the
    // user-facing contract worth pinning here.
    await clickGridPattern(page, 3, "place-token");
    await waitForTokens(page, 3);

    await page.keyboard.press("Control+z");
    await waitForTokens(page, 0);

    await page.keyboard.press("Control+Shift+z");
    await waitForTokens(page, 3);
  });
});
