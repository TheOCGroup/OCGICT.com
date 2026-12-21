import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const [playwrightPackage, evidencePath, distPath = "dist/directive-026"] = process.argv.slice(2);
const { chromium } = createRequire(resolve(playwrightPackage))("playwright");
const evidence = resolve(evidencePath);
await mkdir(evidence, { recursive: true });
const socket = createServer();
await new Promise((resolve, reject) => socket.once("error", reject).listen(0, "127.0.0.1", resolve));
const port = socket.address().port;
await new Promise(resolve => socket.close(resolve));
const origin = "http://127.0.0.1:" + port;
const app = spawn(process.execPath, [resolve(distPath, "cloudrun.js")], {
  env: {
    PATH: process.env.PATH,
    SystemRoot: process.env.SystemRoot,
    NODE_ENV: "production",
    PORT: String(port),
    OCG_STATIC_DIR: resolve(distPath, "public"),
  },
  windowsHide: true,
});
let log = "";
for (const stream of [app.stdout, app.stderr]) stream.on("data", chunk => { log += chunk; });
const report = { routes: [], viewports: [], assertions: [], pageErrors: [], failedAssets: [] };
const check = (value, label) => {
  assert.ok(value, label);
  report.assertions.push(label);
};
const routes = [
  "/", "/about", "/services", "/invest", "/strategies", "/how-it-works",
  "/how-ocg-works", "/marketplace", "/lender-network", "/case-studies",
  "/contact", "/submit-deal", "/sell", "/privacy", "/terms", "/g",
];
let browser;
try {
  let health;
  for (let i = 0; i < 35 && !health; i++) {
    health = await fetch(origin + "/health", { signal: AbortSignal.timeout(1500) }).then(async r => r.ok && await r.json()).catch(() => false);
    if (!health && app.exitCode === null) await delay(200);
  }
  check(health?.service === "ocg-g-cloudrun", "Local production Cloud Run bundle responds");
  const noStore = await fetch(origin + "/", {
    method: "POST", body: new URLSearchParams({ "form-name": "ocg-contact", email: "test@example.invalid" }),
  });
  check(noStore.status === 404 && !noStore.headers.has("X-OCG-Intake"), "Real local intake without Firestore refuses honestly");
  browser = await chromium.launch({ headless: true });
  report.browser = browser.version();
  let receipt = "html";
  let chatAvailable = false;
  let requestFields;
  for (const [name, width, height] of [["desktop", 1440, 900], ["tablet", 768, 1024], ["mobile", 390, 844]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, serviceWorkers: "block", hasTouch: name !== "desktop", isMobile: name === "mobile" });
    const page = await context.newPage();
    page.setDefaultTimeout(7000);
    page.on("pageerror", error => report.pageErrors.push({ name, path: new URL(page.url()).pathname, message: error.message }));
    page.on("response", response => {
      if (response.status() >= 400 && ["image", "script", "stylesheet", "font"].includes(response.request().resourceType())) {
        report.failedAssets.push({ name, path: new URL(response.url()).pathname, status: response.status() });
      }
    });
    await context.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) {
        if (route.request().method() === "GET" && ["image", "stylesheet", "font"].includes(route.request().resourceType())) return route.continue();
        return route.abort();
      }
      if (route.request().method() === "POST" && url.pathname === "/") {
        requestFields = Object.fromEntries(new URLSearchParams(route.request().postData()));
        if (receipt === "html") return route.fulfill({ status: 200, contentType: "text/html", body: "<h1>Site</h1>" });
        if (receipt === "error") return route.fulfill({ status: 503, body: "Unavailable" });
        return route.fulfill({ status: 200, headers: { "X-OCG-Intake": receipt }, body: "OK" });
      }
      if (url.pathname === "/api/g/chat") return route.fulfill({
        status: chatAvailable ? 200 : 503, json: chatAvailable ? { replyText: "OCG handles real estate inquiries in Wichita." } : { error: "Unavailable" },
      });
      if (url.pathname === "/api/marketplace/listings") return route.fulfill({ status: 200, json: { listings: [] } });
      if (url.pathname.startsWith("/api/")) return route.fulfill({ status: 503, json: { error: "Disabled for local verification" } });
      return route.continue();
    });
    await page.goto(origin + "/", { waitUntil: "domcontentloaded" });
    const hero = page.locator("#project-evolution");
    await page.waitForFunction(() => {
      const image = document.querySelector("#project-evolution img");
      return image?.complete && image.naturalWidth > 1000;
    });
    const lcp = await page.evaluate(() => new Promise(resolve => {
      const observer = new PerformanceObserver(entries => {
        const entry = entries.getEntries().at(-1);
        observer.disconnect();
        resolve(entry?.startTime ?? null);
      });
      observer.observe({ type: "largest-contentful-paint", buffered: true });
      setTimeout(() => { observer.disconnect(); resolve(null); }, 1000);
    }));
    await page.screenshot({ path: join(evidence, name + ".png"), timeout: 12000 });
    check(await hero.getByRole("heading", { level: 1 }).isVisible(), name + " hero heading");
    check(await hero.getByRole("link", { name: "Get My Preliminary Offer" }).isVisible(), name + " seller CTA");
    check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), name + " home fits viewport");
    const stages = hero.getByRole("group", { name: "Architectural dissection stages" }).getByRole("button");
    check(await stages.count() === 9, name + " nine stage controls");
    await stages.nth(4).click();
    await page.waitForFunction(() => document.querySelectorAll('[aria-label="Architectural dissection stages"] button')[4]?.getAttribute("aria-current") === "step");
    await page.waitForFunction(() => Array.from(document.querySelectorAll("#project-evolution img")).some(image => image.complete && image.naturalWidth > 0 && !image.src.endsWith("golden-hour.webp")));
    check(true, name + " stage jump loads another frame");
    if (name === "desktop") {
      await page.waitForFunction(() => {
        const images = document.querySelectorAll("#project-evolution img");
        return images.length === 1 && images[0].src.endsWith("exploded.webp") && Number(getComputedStyle(images[0]).opacity) > 0.99;
      });
      await page.screenshot({ path: join(evidence, "desktop-stage.png") });
    }
    await hero.getByRole("button", { name: "Skip", exact: true }).click();
    check(await page.evaluate(() => document.activeElement?.id === "ocg-ict-overview"), name + " skip transfers focus to the business overview");
    report.viewports.push({ name, width, height, lcpMs: lcp, viewportHeapBytes: await page.evaluate(() => performance.memory?.usedJSHeapSize ?? null) });
    if (name === "desktop") {
      const keyboard = await context.newPage();
      await keyboard.goto(origin + "/", { waitUntil: "domcontentloaded" });
      const skip = keyboard.getByRole("link", { name: "Skip to main content" });
      await skip.waitFor({ state: "attached" });
      await keyboard.keyboard.press("Tab");
      check(await skip.evaluate(element => element === document.activeElement), "Keyboard can bypass navigation");
      await keyboard.keyboard.press("Enter");
      check(await keyboard.evaluate(() => document.activeElement?.id === "main-content"), "Keyboard bypass focuses main");
      await keyboard.close();
      const links = new Set();
      for (const path of routes) {
        const response = await page.goto(origin + path, { waitUntil: "domcontentloaded" });
        await page.locator("main").waitFor();
        await page.waitForFunction(() => document.querySelector("main")?.textContent.trim().length > 60);
        const heading = await page.locator("main h1").first().textContent().catch(() => "");
        check(response.status() === 200 && heading?.trim(), "Renders public route " + path);
        check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "No desktop overflow on " + path);
        for (const link of await page.locator("a[href]").evaluateAll(anchors => anchors.map(anchor => anchor.getAttribute("href")))) if (/^\/(?!\/)/.test(link)) links.add(link.split(/[?#]/)[0]);
        report.routes.push({ path, heading: heading.trim() });
      }
      check(Array.from(links).every(link => routes.includes(link)), "All discovered public internal link destinations exist");
      await page.goto(origin + "/contact");
      await page.locator("#contact-name").fill("Directive Test");
      await page.locator("#contact-phone").fill("202-555-0101");
      await page.locator("#contact-email").fill("test@example.invalid");
      await page.locator("#contact-message").fill("x".repeat(4000));
      for (const status of ["html", "error", "created"]) {
        receipt = status;
        await page.getByRole("button", { name: "Send Strategy Request" }).click();
        if (status === "created") {
          await page.getByRole("heading", { name: "Your request was recorded" }).waitFor();
        } else {
          await page.getByRole("alert").getByRole("link", { name: "Email OCG" }).waitFor();
          check(await page.locator("#contact-message").inputValue() === "x".repeat(4000), status + " failure preserves form input");
        }
        check(requestFields["form-name"] === "ocg-contact" && requestFields.message.length === 4000 && !requestFields.details.includes("@"), status + " submits correctly bounded contact payload");
      }
      await page.goto(origin + "/lender-network");
      await page.getByRole("button", { name: "Become a Lending Partner" }).click();
      for (const [key, value] of [["name", "Directive Test"], ["company", "Example Company"], ["email", "lender@example.invalid"], ["phone", "202-555-0101"]]) {
        await page.locator("#lender-" + key).fill(value);
      }
      await page.locator("#lender-lenderType").selectOption("private");
      receipt = "html";
      await page.getByRole("button", { name: "Submit Application" }).click();
      await page.getByRole("alert").getByRole("link", { name: "email OCG" }).waitFor();
      receipt = "duplicate";
      await page.getByRole("button", { name: "Submit Application" }).click();
      await page.getByText("Your lending partner application was recorded for review.").waitFor();
      check(requestFields.role === "capital" && JSON.parse(requestFields.details).company === "Example Company", "Lender inquiry rejects HTML, sends details to capital intake and accepts a duplicate receipt");
    }
    if (name === "mobile") {
      await page.goto(origin + "/");
      await page.getByRole("button", { name: "Toggle navigation" }).click();
      await page.getByRole("link", { name: "Contact Us", exact: true }).first().click();
      await page.waitForURL(origin + "/contact");
      check(await page.locator("#contact-name").isVisible(), "Mobile menu opens the contact route");
      await page.goto(origin + "/");
      await page.getByRole("button", { name: "Open G Concierge" }).click();
      const input = page.getByRole("textbox", { name: "Message G" });
      await input.fill("What does OCG do?");
      await page.getByRole("button", { name: "Send message" }).click();
      await page.getByText(/having trouble connecting right now/).waitFor();
      check(await page.getByRole("link", { name: "Email The OC Group" }).first().isVisible(), "Mobile concierge offers an email handoff when chat fails");
      chatAvailable = true;
      await input.fill("Where do you work?");
      await page.getByRole("button", { name: "Send message" }).click();
      await page.getByText("OCG handles real estate inquiries in Wichita.").waitFor();
      check(true, "Mobile concierge displays a successful gateway response");
      await page.getByRole("button", { name: "Close G", exact: true }).click();

    }
    await context.close();
  }
  const modelPage = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  modelPage.setDefaultTimeout(12000);
  await modelPage.goto(origin + "/", { waitUntil: "domcontentloaded" });
  const webgl = await modelPage.evaluate(() => {
    const renderer = document.createElement("canvas").getContext("webgl2");
    renderer?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(renderer);
  });
  report.webgl2 = webgl;
  if (webgl) {
    await modelPage.getByRole("button", { name: "Explore the interactive model" }).click();
    await modelPage.locator("#project-evolution canvas").waitFor({ state: "visible" });
    await modelPage.getByRole("button", { name: "Layers (11)" }).click();
    const layer = modelPage.getByRole("complementary", { name: "Modular Residence Assemblies" }).locator('button[aria-pressed]').first();
    await layer.click();
    check(await layer.getAttribute("aria-pressed") === "false", "WebGL assembly visibility control responds");
    await modelPage.getByRole("button", { name: "Show rendered views" }).click();
    await modelPage.locator("#project-evolution canvas").waitFor({ state: "detached" });
    check(true, "WebGL model exits to still-driven views and releases its canvas");
  }
  await modelPage.close();

  const fallbackContext = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  await fallbackContext.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return /webgl/i.test(type) ? null : getContext.call(this, type, ...args);
    };
  });
  await fallbackContext.route("**/images/hero/wichita/*.webp", route => route.abort());
  const fallback = await fallbackContext.newPage();
  fallback.setDefaultTimeout(9000);
  await fallback.goto(origin + "/", { waitUntil: "domcontentloaded" });
  await fallback.waitForFunction(() => {
    const image = document.querySelector("#project-evolution img");
    return image?.complete && image.naturalWidth > 0 && image.src.endsWith("wichita-residence-poster.jpg");
  });
  check(await fallback.locator("#project-evolution canvas").count() === 0, "Reduced motion recovers from missing hero frame without loading WebGL");
  await fallback.getByRole("button", { name: "Explore the interactive model" }).click();
  await fallback.getByRole("link", { name: "Continue to OCG ICT" }).waitFor();
  check(true, "Missing WebGL returns to the usable poster fallback");
  await fallback.screenshot({ path: join(evidence, "mobile-fallback.png") });
  check(report.pageErrors.length === 0, "No uncaught page errors on tested routes");
  console.log(JSON.stringify({ assertions: report.assertions.length, routes: report.routes.length, browser: report.browser }));
} catch (error) {
  report.failure = error.stack;
  throw error;
} finally {
  await browser?.close();
  app.kill();
  await writeFile(join(evidence, "cloudrun-local.log"), log);
  await writeFile(join(evidence, "browser-report.json"), JSON.stringify(report, null, 2) + "\n");
}
