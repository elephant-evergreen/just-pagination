import { expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { catalogResponse } from "../scripts/catalog.ts";

const root = join(import.meta.dir, "..");
const read = (path: string) => readFileSync(join(root, path), "utf8");

test("one stylesheet owns tokens and shared controls", () => {
  const css = read("extension/design-system.css");
  for (const token of [
    "--text",
    "--muted",
    "--border",
    "--link",
    "--surface",
    "--canvas",
    "--control",
    "--on-control",
    "--radius-control",
    "--radius-card",
  ]) {
    expect(css).toContain(`${token}:`);
  }
  for (const selector of [".action {", ".popup {", ".settings {", ".field {", ".window {"]) {
    expect(css).toContain(selector);
  }
  for (const file of ["controls.css", "popup.css", "setup.css"]) {
    expect(existsSync(join(root, "extension", file))).toBe(false);
  }
});

test("extension pages load the design system", () => {
  for (const page of ["popup", "settings"]) {
    const html = read(`extension/${page}.html`);
    expect(html).toContain('<link rel="stylesheet" href="design-system.css" />');
    for (const file of ["controls.css", "popup.css", "setup.css"]) {
      expect(html).not.toContain(`href="${file}"`);
    }
  }
});

test("catalog stays out of the extension and sends no-index headers", async () => {
  const catalog = read("catalog.html");
  expect(catalog).toContain('<meta name="robots" content="noindex, nofollow" />');
  expect(catalog).toContain('href="extension/design-system.css"');
  const manifest = read("extension/manifest.json");
  expect(manifest).not.toContain("catalog");
  const response = catalogResponse("/catalog.html");
  expect(response.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
  expect(await response.text()).toBe(catalog);
  expect(catalogResponse("/extension/design-system.css").headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
  const packaging = read("scripts/package-chrome.ts");
  expect(packaging).toContain('"design-system.css"');
  expect(packaging).not.toContain("catalog.html");
});

test("catalog renders token swatches and component states", () => {
  const catalog = read("catalog.html");
  for (const token of [
    "--text",
    "--muted",
    "--border",
    "--link",
    "--surface",
    "--canvas",
    "--control",
    "--radius-control",
    "--radius-card",
  ]) {
    expect(catalog).toContain(`data-token="${token}"`);
  }
  for (const state of [
    'aria-busy="true"',
    'aria-invalid="true"',
    "form-note error",
    "site-row pending",
    "empty-sites",
    'class="popup active"',
    'class="popup"',
  ]) {
    expect(catalog).toContain(state);
  }
});

test("catalog server serves design assets and rejects other paths", async () => {
  const css = catalogResponse("/extension/design-system.css");
  expect(css.headers.get("Content-Type")).toBe("text/css; charset=utf-8");
  expect((await css.text()).length).toBeGreaterThan(100);
  expect(catalogResponse("/extension/../README.md").status).toBe(404);
  expect(catalogResponse("/extension/assets").status).toBe(404);
});
