import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const base = process.env.TEST_ORIGIN || "http://127.0.0.1:3160/";
if (!base.startsWith("http://127.0.0.1:")) throw Error();
const browser = await chromium.launch({ channel: "chrome", headless: true });
const errors = [];
const dir = process.env.TEST_SCREEN_DIR || "../../work";
async function page(width = 1440, height = 920) {
  const p = await browser.newPage({ viewport: { width, height } });
  p.setDefaultTimeout(20000);
  p.on("pageerror", (e) => {
    console.log(e);
    errors.push(e.message);
  });
  p.on("response", async (r) => {
    if (r.status() === 400 || r.status() === 403)
      console.log("Error", await r.text());
  });
  await p.goto(base);
  await p.getByText("Tizimga kirish", { exact: true }).waitFor();
  await p.evaluate(() => document.fonts.ready);
  return p;
}
const snap = async (p, n) => {
  await p.waitForTimeout(500);
  await p.screenshot({ path: dir + "/" + n + ".png" });
};
const click = (p, s) =>
  p.getByRole("button", { name: s, exact: true }).first().click();
const id = Date.now();
async function register(p, role) {
  await p.locator(".lang select").selectOption("2");
  await click(p, "Create account");
  await p.locator("input[type=email]").fill(role + id + "@example.org");
  await p.locator("input[type=password]").fill("test-only-password");
  await click(p, "Continue");
  await p.locator("input[name=name]").fill(role);
  await click(p, role === "Owner" ? "Create workspace" : "Join team");
  await p.locator("h1").getByText("Dashboard").waitFor();
}
let p;
try {
  p = await page();
  await snap(p, "login");
  await register(p, "Owner");
  await snap(p, "dashboard");
  await click(p, "Invite employee");
  await p
    .locator("[role=dialog] input[type=email]")
    .fill("Employee" + id + "@example.org");
  await click(p, "Save");
  const url = await p.locator("input[readonly]").inputValue();
  await p.keyboard.press("Escape");
  const e = await page(390, 844);
  await snap(e, "phone");
  await e.goto(url);
  await e.getByText("Tizimga kirish", { exact: true }).waitFor();
  await register(e, "Employee");
  await snap(e, "mobiledash");
  await click(e, "Add expense");
  await e.locator("[role=dialog] input[type=number]").first().fill("500000");
  await click(e, "Save");
  await snap(e, "employeeSave");
  await p.getByText("500 000", { exact: false }).first().waitFor();
  await snap(p, "synced");
  await click(p, "Add income");
  await p.locator("[role=dialog] input[type=number]").first().fill("10000000");
  await p.locator("[role=dialog] input[type=number]").nth(1).fill("6000000");
  await click(p, "Save");
  await p.getByText("10 000 000", { exact: false }).first().waitFor();
  await snap(p, "chart");
  await click(p, "Prices");
  await click(p, "Add");
  await snap(p, "priceform");
  const form = p.locator("[role=dialog]");
  await form.locator("input[type=number]").first().fill("150");
  await form.locator("input[type=number]").nth(1).fill("250");
  await click(p, "Save");
  await form.waitFor({ state: "hidden" });
  await click(p, "Calculator");
  await p.getByText("250 UZS", { exact: true }).waitFor();
  await snap(p, "calc");
  await click(e, "Create order");
  await e.getByText("250 UZS", { exact: true }).waitFor();
  assert.equal(await e.getByText("Gross profit", { exact: true }).count(), 0);
  await click(e, "Create order");
  await e.locator("[role=dialog] input[name=name]").fill("Test Customer");
  await click(e, "Save");
  await e.getByText("MP-00001", { exact: true }).waitFor();
  await click(p, "Orders");
  await p.getByText("MP-00001", { exact: true }).waitFor();
  const set = async (k, v) => form.locator("[name=" + k + "]").fill(String(v));
  const select = async (k, v) =>
    form.locator("[name=" + k + "]").selectOption(v);
  const save = async () => {
    await click(p, "Save");
    await form.waitFor({ state: "hidden" });
  };
  await click(p, "Metal coils");
  await click(p, "Add");
  for (const [k, v] of Object.entries({
    name: "R1",
    supplier: "Test mill",
    length: 10,
    weight: 12,
    width: 1.2,
    purchase: 1200,
    location: "A",
  }))
    await set(k, v);
  await select("color", "ral1028");
  await select("thickness", "thickness0");
  await save();
  await click(p, "Orders");
  await click(p, "Confirmed");
  await save();
  await click(p, "Machines");
  await click(p, "Start");
  await select("order", { index: 1 });
  await select("index", { index: 1 });
  await save();
  await click(p, "Finish");
  await select("roll", { index: 1 });
  await set("meters", "1");
  await set("waste", "0.1");
  await save();
  await click(p, "Orders");
  await click(p, "Delivered");
  await save();
  await click(p, "Payment");
  await save();
  await click(p, "Prices");
  await click(p, "Edit");
  await set("cash", "450");
  await set("cost", "220");
  await save();
  const event = p.waitForEvent("download");
  await click(p, "XLSX");
  const excel = await event;
  assert.equal(await excel.failure(), null);
  await click(p, "Net profit");
  await p.getByText("4 000 100", { exact: true }).first().waitFor();
  await snap(p, "report");
  await click(p, "Sign out");
  await p.locator("input[type=email]").fill("Owner" + id + "@example.org");
  await p.locator("input[type=password]").fill("test-only-password");
  await p.locator(".authbody .primary").click();
  await p.getByText("4 000 100", { exact: true }).first().waitFor();
  for (const b of await p.locator("nav button").all()) {
    const label = await b.innerText();
    if (label === "Sign out") continue;
    await b.click();
    await p.waitForTimeout(100);
    assert.ok(await p.locator("h1").count(), label);
  }
  assert.deepEqual(errors, []);
  console.log(
    "Two independent browsers, real-time expense, income, pricing, employee order, production, payment, price snapshot, Excel export, login and navigation passed",
  );
} catch (err) {
  if (p) await snap(p, "error");
  throw err;
} finally {
  await browser.close();
}
