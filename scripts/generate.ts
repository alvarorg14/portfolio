import { spawnSync } from "node:child_process";
import { rename, rm } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import {
  renderSharingAssets,
  writeDiscoveryAndError,
} from "./production-files.ts";
import { output, serveOutput } from "./static-server.ts";

await rm(output, { recursive: true, force: true });
const nuxt = spawnSync("nuxt", ["generate"], { stdio: "inherit" });
if (nuxt.error) throw nuxt.error;
if (nuxt.status !== 0)
  throw new Error(`Nuxt generation failed (${nuxt.status ?? nuxt.signal}).`);

await rm(join(output, "200.html"), { force: true });
await writeDiscoveryAndError();
const server = await serveOutput();
const temporary = join(output, ".resume.pdf.tmp");
try {
  const browser = await chromium.launch();
  try {
    const artwork = await browser.newPage();
    try {
      await renderSharingAssets(artwork, server.origin);
    } finally {
      await artwork.close();
    }
    const page = await browser.newPage({
      reducedMotion: "reduce",
    });
    const errors: string[] = [];
    await page.route("**/*", (route) => {
      if (new URL(route.request().url()).origin === server.origin)
        return route.continue();
      errors.push(`External resource: ${route.request().url()}`);
      return route.abort();
    });
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("requestfailed", (request) => errors.push(request.url()));
    page.on("response", (response) => {
      if (!response.ok()) errors.push(`${response.status()} ${response.url()}`);
    });

    await page.emulateMedia({ media: "print" });
    const response = await page.goto(`${server.origin}/resume/`);
    if (response?.status() !== 200)
      throw new Error("The generated résumé page did not return HTTP 200.");
    await page
      .locator("[data-resume-document] h1")
      .waitFor({ state: "visible" });
    await page.waitForFunction(() => document.fonts.status === "loaded");
    await page.locator("[data-resume-document]").boundingBox();
    await page.pdf({
      path: temporary,
      preferCSSPageSize: true,
      displayHeaderFooter: false,
      tagged: true,
    });
    if (errors.length)
      throw new Error(`Résumé resources failed: ${errors.join(", ")}`);
    await rename(temporary, join(output, "resume.pdf"));
    console.log("Generated .output/public/resume.pdf from /resume/.");
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
  await rm(temporary, { force: true });
}
