/**
 * Capture latest prototype screenshots for the requirements confirmation doc.
 * Usage: node scripts/capture-req-screenshots.mjs
 */
import fs from "node:fs";
import path from "node:path";
import puppeteer from "puppeteer-core";

const BASE = process.env.RST_URL || "http://localhost:5173";
const OUT = process.env.RST_SHOT_DIR || "/tmp/rst_screenshots";
const CHROME =
  process.env.CHROME_PATH ||
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

fs.mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function shot(page, name, opts = {}) {
  const file = path.join(OUT, name);
  await sleep(opts.wait ?? 400);
  if (opts.fullPage !== false) {
    await page.screenshot({ path: file, fullPage: true });
  } else {
    await page.screenshot({ path: file, fullPage: false });
  }
  console.log("✓", name);
}

async function goto(page, query) {
  const url = `${BASE}/?${query}`;
  await page.goto(url, { waitUntil: "networkidle0", timeout: 60000 });
  await sleep(500);
}

async function clickText(page, text, opts = {}) {
  const handle = await page.evaluateHandle((t) => {
    const nodes = [...document.querySelectorAll("button, a, [role='button'], span, div, label")];
    return nodes.find((n) => (n.textContent || "").trim() === t) || null;
  }, text);
  const el = handle.asElement();
  if (!el) {
    if (opts.optional) return false;
    throw new Error(`Click target not found: ${text}`);
  }
  await el.click();
  await sleep(opts.wait ?? 400);
  return true;
}

async function clickContains(page, text, opts = {}) {
  const handle = await page.evaluateHandle((t) => {
    const nodes = [...document.querySelectorAll("button, a, [role='button']")];
    return nodes.find((n) => (n.textContent || "").includes(t)) || null;
  }, text);
  const el = handle.asElement();
  if (!el) {
    if (opts.optional) return false;
    throw new Error(`Click contains not found: ${text}`);
  }
  await el.click();
  await sleep(opts.wait ?? 400);
  return true;
}

async function main() {
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: "new",
    defaultViewport: { width: 1440, height: 900 },
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });
  const page = await browser.newPage();

  // ── Agent ──
  await goto(page, "role=agent&screen=session");
  await shot(page, "image1.png");
  await clickText(page, "Paused Sessions", { optional: true });
  await shot(page, "image2.png", { fullPage: false });
  await page.keyboard.press("Escape").catch(() => {});
  await goto(page, "role=agent&screen=list");
  await shot(page, "image3.png");

  // ── Supervisor: empty toolkit guide ──
  await goto(page, "role=supervisor&screen=access");
  // force empty toolkit by clearing via local UI is hard; open without auto toolkit:
  // our bootstrap auto-selects when role=supervisor — capture guide by navigating without toolkit param and without screen? 
  // Override: use JS to clear — for image4, open dialog manage when no toolkit.
  // Capture unconfigured state: reload with special query if available.
  // Fallback: capture workspace empty modules by opening Manage Toolkit empty state from settings.
  await goto(page, "role=supervisor");
  // With no screen/toolkit params, toolkit stays empty → guide page
  await shot(page, "image4.png");

  await goto(page, "role=supervisor&toolkit=auto&dialog=toolkits");
  await shot(page, "image5.png", { fullPage: false });

  await clickText(page, "Add Toolkit", { optional: true });
  await sleep(500);
  await shot(page, "image6.png", { fullPage: false });
  await page.keyboard.press("Escape").catch(() => {});
  await clickText(page, "×", { optional: true });

  await goto(page, "role=supervisor&toolkit=auto&screen=access");
  await shot(page, "image7.png"); // current toolkit set
  await shot(page, "image8.png"); // workspace (same)

  await goto(page, "role=supervisor&toolkit=auto&screen=exercise");
  await shot(page, "image9.png");

  await goto(page, "role=supervisor&toolkit=auto&screen=setup");
  await shot(page, "image10.png");

  await goto(page, "role=supervisor&toolkit=auto&screen=tms");
  await shot(page, "image11.png");

  await goto(page, "role=supervisor&toolkit=auto&screen=support");
  await shot(page, "image12.png");

  await goto(page, "role=supervisor&toolkit=auto&screen=calendar");
  await shot(page, "image13.png");

  await goto(page, "role=supervisor&toolkit=auto&screen=volume");
  await shot(page, "image14.png");
  await clickText(page, "Daily", { optional: true });
  await shot(page, "image15.png");
  await clickText(page, "Per-slot", { optional: true }) || (await clickText(page, "Slot", { optional: true }));
  await shot(page, "image16.png");

  await goto(page, "role=supervisor&toolkit=auto&screen=access&dialog=create-exercise");
  await shot(page, "image17.png", { fullPage: false });
  await page.keyboard.press("Escape").catch(() => {});

  await goto(page, "role=supervisor&toolkit=auto&screen=exercise-info");
  await shot(page, "image18.png");
  await clickContains(page, "Toolkit", { optional: true });
  // try info icon / Toolkit Info
  const toolkitInfo = await page.$("button[title*='Toolkit'], button[aria-label*='Toolkit']");
  if (toolkitInfo) {
    await toolkitInfo.click();
    await sleep(400);
  }
  await shot(page, "image19.png", { fullPage: false });
  await page.keyboard.press("Escape").catch(() => {});

  // Scenario flows
  await goto(page, "role=supervisor&toolkit=auto&screen=exercise-info");
  await clickText(page, "New Scenario", { optional: true });
  await sleep(400);
  await shot(page, "image20.png", { fullPage: false });
  const confirmBtns = await page.$$("button");
  for (const b of confirmBtns) {
    const t = await page.evaluate((el) => el.textContent || "", b);
    if (t.trim() === "Confirm" || t.trim() === "Create") {
      await b.click();
      break;
    }
  }
  await sleep(600);
  // may navigate to scenario-form
  await shot(page, "image21.png");

  // Associated data tabs on scenario page
  for (const [label, file] of [
    ["Team Setup", "image22.png"],
    ["TMS", "image24.png"],
    ["Production Support", "image28.png"],
    ["Calendar", "image30.png"],
    ["Volume Input", "image32.png"],
  ]) {
    await clickText(page, label, { optional: true });
    await shot(page, file);
  }

  // Edit dialogs from associated data
  await clickText(page, "Team Setup", { optional: true });
  await clickText(page, "Edit", { optional: true });
  await sleep(500);
  await shot(page, "image23.png", { fullPage: false });
  await page.keyboard.press("Escape").catch(() => {});

  await clickText(page, "TMS", { optional: true });
  await clickText(page, "Edit", { optional: true });
  await sleep(500);
  await shot(page, "image25.png", { fullPage: false });
  await page.keyboard.press("Escape").catch(() => {});

  await clickText(page, "Manual median input", { optional: true });
  await shot(page, "image26.png");
  await clickContains(page, "Support File", { optional: true });
  await clickContains(page, "Upload", { optional: true });
  await shot(page, "image27.png", { fullPage: false });

  await clickText(page, "Production Support", { optional: true });
  await clickText(page, "Edit", { optional: true });
  await sleep(500);
  await shot(page, "image29.png", { fullPage: false });
  await page.keyboard.press("Escape").catch(() => {});

  await clickText(page, "Calendar", { optional: true });
  await clickText(page, "Edit", { optional: true });
  await sleep(500);
  await shot(page, "image31.png", { fullPage: false });
  await page.keyboard.press("Escape").catch(() => {});

  await clickText(page, "Volume Input", { optional: true });
  await clickText(page, "Edit", { optional: true });
  await sleep(500);
  await shot(page, "image33.png", { fullPage: false });
  await page.keyboard.press("Escape").catch(() => {});

  // Simulation sections
  await clickContains(page, "Sizing", { optional: true });
  await shot(page, "image34.png");
  await clickText(page, "Run Simulation", { optional: true });
  await sleep(500);
  await shot(page, "image35.png");
  await clickContains(page, "Slot", { optional: true });
  await shot(page, "image36.png");
  await clickText(page, "Run Simulation", { optional: true });
  await sleep(500);
  await shot(page, "image37.png");

  await goto(page, "role=supervisor&toolkit=auto&screen=scenarios");
  await shot(page, "image38.png");

  await goto(page, "role=supervisor&toolkit=auto&screen=exercise-info");
  await clickText(page, "Save Official Scenario", { optional: true });
  await sleep(400);
  await shot(page, "image39.png", { fullPage: false });
  await page.keyboard.press("Escape").catch(() => {});

  await clickText(page, "Submit For Validation", { optional: true });
  await sleep(400);
  await shot(page, "image40.png", { fullPage: false });
  await page.keyboard.press("Escape").catch(() => {});

  await goto(page, "role=supervisor&toolkit=auto&screen=submission-details");
  await shot(page, "image41.png");
  await clickText(page, "Approval", { optional: true });
  await shot(page, "image42-approval-tab.png");
  // map to image42 for approval tab — keep naming for builder
  fs.copyFileSync(path.join(OUT, "image42-approval-tab.png"), path.join(OUT, "image42a.png"));
  await clickText(page, "Submitted Exercise", { optional: true });
  await clickContains(page, "Snapshot", { optional: true });
  await sleep(400);
  await shot(page, "image43.png", { fullPage: false });
  await page.keyboard.press("Escape").catch(() => {});

  // Rename mapping for submitted details (builder expects specific names)
  fs.copyFileSync(path.join(OUT, "image41.png"), path.join(OUT, "submitted-exercise.png"));
  fs.copyFileSync(path.join(OUT, "image42a.png"), path.join(OUT, "submitted-approval.png"));

  await goto(page, "role=supervisor&toolkit=auto&screen=exercise");
  await clickText(page, "Under Review", { optional: true });
  await shot(page, "image44-under-review.png");
  await clickText(page, "Archived", { optional: true });
  await shot(page, "image45-archived.png");

  // ── Approver ──
  await goto(page, "role=approver&screen=queue");
  await shot(page, "ap-queue.png");
  await clickText(page, "Review", { optional: true });
  await sleep(600);
  await shot(page, "ap-review.png");
  await clickText(page, "Approval", { optional: true });
  await shot(page, "ap-decision.png");
  await clickContains(page, "Snapshot", { optional: true });
  await sleep(400);
  await shot(page, "ap-snapshot.png", { fullPage: false });
  await page.keyboard.press("Escape").catch(() => {});

  await goto(page, "role=approver&screen=repository");
  await shot(page, "ap-repository.png");
  await goto(page, "role=approver&screen=supportrepo");
  await shot(page, "ap-supportrepo.png");
  await goto(page, "role=approver&screen=approvals");
  await shot(page, "ap-validation.png");

  // ── HO ──
  await goto(page, "role=ho&screen=dashboard");
  await shot(page, "ho-dashboard.png");
  await goto(page, "role=ho&screen=repository");
  await shot(page, "ho-repository.png");
  await goto(page, "role=ho&screen=supportrepo");
  await shot(page, "ho-supportrepo.png");
  await goto(page, "role=ho&screen=benchmark");
  await shot(page, "ho-benchmark.png");

  // Normalize to imageN.png expected by builder where possible
  const map = {
    "image41.png": "image41.png", // submitted exercise tab
    "image42a.png": "image42-su-approval.png",
    "image44-under-review.png": "image44.png",
    "image45-archived.png": "image45.png",
    "ap-queue.png": "image46.png",
    "ap-review.png": "image47.png",
    "ap-decision.png": "image48.png",
    "ap-snapshot.png": "image49.png",
    "ap-repository.png": "image50.png",
    "ap-supportrepo.png": "image51.png",
    "ap-validation.png": "image52.png",
    "ho-dashboard.png": "image53.png",
    "ho-repository.png": "image54.png",
    "ho-supportrepo.png": "image55.png",
    "ho-benchmark.png": "image56.png",
  };
  for (const [src, dest] of Object.entries(map)) {
    const from = path.join(OUT, src);
    const to = path.join(OUT, dest);
    if (fs.existsSync(from)) fs.copyFileSync(from, to);
  }
  // submitted details for SU-19
  if (fs.existsSync(path.join(OUT, "submitted-exercise.png"))) {
    fs.copyFileSync(path.join(OUT, "submitted-exercise.png"), path.join(OUT, "image41.png"));
  }
  if (fs.existsSync(path.join(OUT, "submitted-approval.png"))) {
    fs.copyFileSync(path.join(OUT, "submitted-approval.png"), path.join(OUT, "image42.png"));
  }

  await browser.close();
  console.log("Done. Screenshots in", OUT);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
