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

test.describe("BattleTable smoke", () => {
  test("places tokens + terrain, saves, reloads, restores identical state", async ({
    page,
  }) => {
    await page.goto("/");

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

  test("toolbar undo / redo round-trips", async ({ page }) => {
    await page.goto("/");
    await waitForTokens(page, 0);

    await clickGridPattern(page, 3, "place-token");
    await waitForTokens(page, 3);

    // Two undos.
    await page.keyboard.press("Control+z");
    await waitForTokens(page, 2);
    await page.keyboard.press("Control+z");
    await waitForTokens(page, 1);

    // Redo brings them back.
    await page.keyboard.press("Control+Shift+z");
    await waitForTokens(page, 2);
  });
});
