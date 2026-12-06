import assert from "node:assert/strict";
import os from "node:os";
import path from "node:path";
import { chromium } from "playwright";

const storybookUrl = process.env.STORYBOOK_URL ?? "http://127.0.0.1:6007";
const storyUrl = `${storybookUrl}/iframe.html?id=ui-designsystemcomponents--search-input-with-results&viewMode=story`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 900, height: 720 } });
const runtimeErrors = [];
page.on("pageerror", (error) => runtimeErrors.push(error.message));

try {
  await page.goto(storyUrl, { waitUntil: "domcontentloaded" });
  const input = page.getByRole("searchbox");
  const field = page.locator(".MuiTextField-root").filter({ has: input });
  const panel = page.getByText("3.1 Search input results", { exact: true }).locator("..");
  const list = page.getByRole("listbox");
  await input.waitFor();
  const closedPanel = await panel.boundingBox();
  const closedField = await field.boundingBox();

  await input.focus();
  await input.fill("Wild");
  await page.getByRole("option", { name: "Wildberries", exact: true }).waitFor();
  await list.waitFor();
  assert.deepEqual(await panel.boundingBox(), closedPanel, "the story's layout stays fixed when the list opens");
  const { height, ...openFieldPosition } = await field.boundingBox();
  assert.deepEqual(openFieldPosition, { x: closedField.x, y: closedField.y, width: closedField.width });
  assert.equal(height, 80, "the open input matches the Figma row height");
  const openList = await list.boundingBox();
  assert.equal(openList.x, closedField.x);
  assert.equal(openList.width, closedField.width);
  assert.equal(openList.y, closedField.y + height, "the field and results touch with no gap");
  assert.equal(openList.height, 81, "the result is 80px tall with a 1px separator");
  assert.equal(await field.locator(".MuiOutlinedInput-root").evaluate((node) => getComputedStyle(node).borderRadius), "48px 48px 0px 0px");
  assert.equal(await list.evaluate((node) => getComputedStyle(node).borderRadius), "0px 0px 48px 48px");
  assert.equal(await list.evaluate((node) => getComputedStyle(node).boxShadow), "none");
  const searchIcon = await field.locator(".MuiInputAdornment-positionStart").boundingBox();
  assert.equal(searchIcon.width, 32);
  assert.equal(searchIcon.height, 32);
  await page.screenshot({ path: path.join(os.tmpdir(), "search-input-overlay-desktop.png") });

  await page.setViewportSize({ width: 390, height: 740 });
  await page.waitForFunction(() => {
    const field = document.querySelector(".MuiTextField-root");
    const list = document.querySelector('[role="listbox"]');
    return field && list && Math.abs(field.getBoundingClientRect().width - list.getBoundingClientRect().width) <= 1;
  });
  const resizedField = await field.boundingBox();
  const resizedList = await list.boundingBox();
  assert.equal(resizedList.x, resizedField.x);
  assert(resizedList.x + resizedList.width <= 390, "open results fit the mobile viewport");
  await page.screenshot({ path: path.join(os.tmpdir(), "search-input-overlay-mobile.png") });

  await input.fill("Figma");
  await page.getByRole("option", { name: /Figma/ }).waitFor();
  await input.press("Enter");
  await list.waitFor({ state: "hidden" });
  assert.equal(await input.inputValue(), "Figma");
  assert.deepEqual(runtimeErrors, []);
  console.log("PASS: Search input overlay keeps the layout fixed, follows the input width, and supports selection.");
} finally {
  await browser.close();
}
