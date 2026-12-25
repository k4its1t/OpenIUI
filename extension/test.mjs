import { chromium } from "playwright-core";
import path from "node:path";
import assert from "node:assert/strict";
import { examples } from "../examples/specs.js";
const ext = path.resolve("../OpenIUI-Extension");
const ctx = await chromium.launchPersistentContext("", {
  executablePath: process.env.CHROME_BIN,
  headless: true,
  args: [
    "--disable-extensions-except=" + ext,
    "--load-extension=" + ext,
    "--disable-background-networking",
  ],
  viewport: { width: 1024, height: 980 },
});
ctx.setDefaultTimeout(5000);
const p = ctx.pages()[0];
p.on("pageerror", (e) => console.log("error", e.message));
p.on("console", (m) => {
  if (m.type() === "error") console.log("console", m.text().slice(0, 180));
});
const sites = [
  [
    "chat.deepseek.com",
    '<textarea id="chat-input">旅行预算</textarea>',
    '<div class="ds-markdown"><div class="md-code-block"><pre><code></code></pre></div></div>',
  ],
  [
    "gemini.google.com",
    '<rich-textarea><div class="ql-editor" contenteditable="true"><p>旅行预算</p></div></rich-textarea>',
    "<model-response><code-block><pre><code></code></pre></code-block></model-response>",
  ],
  [
    "claude.ai",
    '<div class="ProseMirror" contenteditable="true"><p>旅行预算</p></div>',
    '<div class="font-claude-response"><pre><code></code></pre></div>',
  ],
];
let html;
await ctx.route("**/*", (route) =>
  route.request().isNavigationRequest() &&
  route.request().url().startsWith("https:")
    ? route.fulfill({ contentType: "text/html", body: html })
    : route.request().url().startsWith("chrome-extension:")
      ? route.continue()
      : route.abort(),
);
let base;
try {
  for (const [domain, editor, answer] of sites) {
    html =
      "<!doctype html><meta charset=utf-8><style>body{margin:auto;max-width:710px}textarea,[contenteditable]{width:100%;height:80px;overflow:auto}pre{white-space:pre-wrap}</style><main>" +
      editor +
      answer +
      "<pre>ordinary code</pre></main>";
    await p.goto("https://" + domain + "/app");
    const dock = p.locator("[data-openiui=dock]");
    await dock.waitFor();
    const box = await dock.boundingBox();
    await p.mouse.click(box.x + 35, box.y + box.height - 16);
    const draft = await p
      .locator("textarea,[contenteditable]")
      .evaluate((el) => el.value || el.innerText);
    assert.ok(
      draft.startsWith("旅行预算") && draft.includes("[OpenIUI v1]"),
      draft.slice(0, 85),
    );
    const raw = JSON.stringify(examples.旅行预算);
    const update = (value) =>
      p.locator("code").evaluate((el, data) => (el.textContent = data), value);
    await update(raw.slice(0, raw.indexOf('"id":"total"')));
    await p.waitForTimeout(650);
    const find = () => p.frames().find((f) => f.url().endsWith("/view.html"));
    let f = find();
    console.log(
      domain,
      "frames",
      p.frames().map((x) => x.url()),
      "draft",
      draft.length,
    );
    assert.ok(f);
    base = f.url().replace("view.html", "");
    const slider = f.locator("input").first();
    await slider.waitFor();
    await slider.focus();
    await slider.press("ArrowRight");
    await update(raw);
    await f.locator("strong").first().waitFor();
    assert.equal(await slider.inputValue(), "6");
    assert.equal(await p.locator("[data-openiui=answer]").count(), 1);
    assert.equal(await p.locator("pre").first().isVisible(), false);
    const card = p.locator("[data-openiui=answer]");
    await card.scrollIntoViewIfNeeded();
    const area = await card.boundingBox();
    await p.mouse.click(area.x + area.width - 31, area.y + 21);
    assert.equal(await p.locator("pre").first().isVisible(), true);
    await p.mouse.click(area.x + area.width - 31, area.y + 21);
    await update(JSON.stringify(examples.选座器));
    await f.getByText("运行交互").click();
    await f.locator(".oi-program button").first().click();
    await f.getByText(/1 座/).waitFor();
    const ctl = await ctx.newPage();
    await ctl.goto(base + "popup.html");
    await ctl.evaluate(
      (h) => chrome.storage.local.set({ ["enabled:" + h]: false }),
      domain,
    );
    await dock.waitFor({ state: "detached" });
    assert.equal(await card.count(), 0);
    assert.equal(await p.locator("pre").first().isVisible(), true);
    await ctl.evaluate(
      (h) => chrome.storage.local.set({ ["enabled:" + h]: true }),
      domain,
    );
    await ctl.close();
    await dock.waitFor();
    await card.waitFor();
    console.log("passed", domain);
    await update("not json");
    await p.waitForTimeout(450);
    assert.equal(await card.count(), 0);
    assert.ok(await p.locator("pre").first().isVisible());
  }
  await p.goto(base + "demo.html");
  await p.getByText("自由绘图").click();
  await p.getByText("运行交互").click();
  await p.locator(".oi-program svg path").waitFor();
  if (process.env.PREVIEW) await p.screenshot({ path: process.env.PREVIEW });
  console.log("local demo passed");
} finally {
  await ctx.close();
}
