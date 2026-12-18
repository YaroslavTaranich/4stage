// Run from repository root after the web build, with a disposable PostgreSQL database.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHmac, randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { setTimeout as delay } from "node:timers/promises";
import { createRequire } from "node:module";

const require = createRequire(process.cwd() + "/apps/web/package.json");
const { chromium } = require("playwright");
const { Pool } = require("pg");
const connectionString = process.env.LEAD_TEST_DATABASE_URL;
assert(connectionString, "Set LEAD_TEST_DATABASE_URL to an isolated database with lead-limit.sql applied");
const db = new Pool({ connectionString });
const origin = "http://127.0.0.1:35480";
const upstream = "http://127.0.0.1:35481";
const key = randomUUID();
const ids = [randomUUID(), randomUUID()];
const calls = [];
let fail = false;
const mock = createServer(async (req, res) => {
  res.setHeader("content-type", "application/json");
  const reply = (value) => res.end(JSON.stringify(value));
  if (req.url.includes("public-index")) {
    return reply({ pages: [{ id: 7, title: "Test", slug: "home", path: "/" }] });
  }
  if (req.url.startsWith("/api/pages/7?")) {
    assert.equal(req.headers["x-form-reader"], createHmac("sha256", key).update("4stage:read-form:v1").digest("base64url"));
    return reply({ slug: "home", _status: "published", layout: [
      { blockType: "shortCta", id: "a", bundleId: ids[0] },
      { blockType: "leadForm", id: "b", bundleId: ids[1] },
      { blockType: "proposalForm", publishedVersion: "1", bundle: {
        id: ids[0], items: [{ roleName: "Звук", roleCode: "sound", baseQuantity: 1, quantityMode: "fixed" }],
      } },
    ] });
  }
  if (!req.url.startsWith("/api/integration/")) return reply({});
  assert.equal(req.headers.authorization, "Bearer " + key);
  assert.equal(req.headers.cookie, undefined);
  let data = "";
  for await (const chunk of req) data += chunk;
  const body = JSON.parse(data);
  calls.push({ path: req.url, body });
  if (fail) { fail = false; return res.destroy(); }
  if (req.url.endsWith("/page-leads")) return reply({ leadId: body.requestId });
  return reply({ estimateId: "test", estimatePath: "/test" });
});
mock.listen(35481, "127.0.0.1");
const web = spawn(process.execPath, [require.resolve("next/dist/bin/next"), "start", "-p", "35480", "-H", "127.0.0.1"], {
  cwd: "apps/web", stdio: "inherit",
  env: { ...process.env, LEAD_DATABASE_URL: connectionString, LEAD_SESSION_SECRET: randomUUID(),
    MAKE_SMETA_URL: upstream, PAYLOAD_URL: upstream, SITE_URL: origin, FOURSTAGE_INTEGRATION_TOKEN: key,
    PAYLOAD_API_TOKEN: "", YANDEX_METRIKA_ID: "" },
});
let browser;
try {
  for (let i = 0; i < 50; i++) {
    if (await fetch(origin).then(r => r.ok).catch(() => false)) break;
    await delay(200);
  }
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  for (const width of [1280, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 850 } });
    page.setDefaultTimeout(6000);
    await page.goto(origin);
    const forms = page.locator("form");
    await forms.nth(2).waitFor();
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const index = width === 390 ? 1 : 0;
    const form = forms.nth(index);
    await form.locator("input").first().fill("Тест");
    await form.locator("[type=tel]").fill("+79991234567");
    if (index) {
      await form.locator("textarea").first().fill("Свадьба");
      await form.locator("textarea").nth(1).fill("Свет, звук");
    }
    await form.locator("[type=checkbox]").evaluate(el => el.click());
    const submit = async () => {
      const response = page.waitForResponse(r => r.url() === origin + "/api/lead");
      await form.locator("[type=submit]").click();
      return await response;
    };
    fail = !!index;
    const first = await submit();
    const input = first.request().postDataJSON();
    if (index) {
      assert.equal(first.status(), 503);
      assert.equal(await form.locator("textarea").first().inputValue(), "Свадьба");
      await delay(3100);
      const retry = await submit();
      assert.equal(retry.status(), 200);
      assert.deepEqual(retry.request().postDataJSON(), input);
      assert.deepEqual(calls.at(-1).body.equipment, ["Свет", "звук"]);
    } else assert.equal(first.status(), 200);
    const last = calls.at(-1);
    assert.equal(last.path, "/api/integration/page-leads");
    assert.equal(last.body.bundleId, ids[index]);
    assert.equal(last.body.pageId, "7");
    assert.equal(last.body.formVariant, index ? "extended" : "short");
    const count = calls.length;
    const post = (data) => page.evaluate(async body => {
      const res = await fetch("/api/lead", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      return { status: res.status, wait: res.headers.get("retry-after") };
    }, data);
    assert.equal((await post(input)).status, 200);
    assert.equal((await post({ ...input, name: "Другой" })).status, 409);
    assert.equal((await post({ ...input, bundleId: ids[1-index] })).status, 400);
    assert.equal((await post({ ...input, token: "bad" })).status, 400);
    const proposal = forms.last();
    await proposal.locator("[name=customerName]").fill("Тест");
    await proposal.locator("[name=phone]").fill("+79991234567");
    await proposal.locator("textarea").first().fill("Тест");
    await proposal.locator("[type=checkbox]").evaluate(el => el.click());
    await page.clock.install();
    const button = proposal.locator("[type=submit]");
    await button.click();
    const timer = proposal.getByRole("timer");
    await timer.waitFor();
    assert.match(await timer.textContent(), /^(5:00|4:5\d)$/);
    assert(await button.isDisabled());
    assert.equal(await page.getByRole("timer").count(), 2);
    await page.clock.fastForward(60000);
    assert.match(await timer.textContent(), /^(4:00|3:5\d)$/);
    assert.equal(await proposal.locator("[name=customerName]").inputValue(), "Тест");
    await page.clock.fastForward(241000);
    await timer.waitFor({ state: "hidden" });
    assert(await button.isEnabled());
    assert.equal(calls.length, count);
    const age = seconds => db.query("UPDATE lead_guard.attempt SET started_at=now()-$1::interval WHERE request_id=$2", [seconds+" seconds", input.requestId]);
    await age(299);
    const fresh = { ...input, requestId: randomUUID() };
    const wait = await post(fresh);
    assert.equal(wait.status, 429);
    assert.equal(wait.wait, "1");
    await age(300);
    if (index) {
      await proposal.locator("[type=submit]").click();
      await page.getByText("Заявка принята. Мы свяжемся с вами для уточнения деталей.").waitFor();
      assert.equal(calls.at(-1).path, "/api/integration/leads");
    } else {
      assert.equal((await post({ ...fresh, consent: false })).status, 400);
      const pair = await Promise.all([post(fresh), post({ ...fresh, requestId: randomUUID() })]);
      assert.deepEqual(pair.map(r => r.status).sort(), [200, 429]);
    }
    assert.equal(calls.length, count + 1);
    if (index) {
      // Hold writes past the guard's statement timeout. Never forward on storage failure.
      const blocker = await db.connect();
      try {
        await blocker.query("BEGIN");
        await blocker.query("LOCK TABLE lead_guard.attempt IN ACCESS EXCLUSIVE MODE");
        assert.equal((await post(input)).status, 503);
      } finally {
        await blocker.query("ROLLBACK");
        blocker.release();
      }
    }
    await page.context().clearCookies();
    assert.equal((await post(fresh)).status, 428);
    await page.context().addCookies([{ name: "lead-session", value: "invalid", url: origin }]);
    assert.equal((await post(fresh)).status, 428);
    assert.equal(calls.length, count + 1);
    await page.close();
    console.log(width, "OK");
  }
} finally {
  await browser?.close();
  web.kill();
  mock.close();
  await db.end();
}
