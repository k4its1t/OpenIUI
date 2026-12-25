import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { RESOURCE_MIME_TYPE } from "@modelcontextprotocol/ext-apps/server";
import { examples } from "../examples/specs.js";
import { parse, evaluate, validate, IntelligentUI } from "@openiui/react";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
const spec = examples["旅行预算"];
test("React renders all example components and escapes text", () => {
  for (const content of Object.values(examples)) {
    const html = renderToStaticMarkup(
      createElement(IntelligentUI, { content }),
    );
    if (content.blocks.some((b) => b.type === "program"))
      assert.ok(
        html.includes(
          content.blocks.find((b) => b.type === "program").fallback,
        ),
      );
    else assert.match(html, /oi-metric|oi-sky/);
    assert.doesNotMatch(html, /role="alert"/);
  }
  assert.match(
    renderToStaticMarkup(
      createElement(IntelligentUI, { content: "<script>bad</script>" }),
    ),
    /&lt;script&gt;/,
  );
});
test("NDJSON with a partial next line", () => {
  const buf =
    JSON.stringify({ palette: spec.palette }) +
    "\n" +
    spec.blocks.map((b) => JSON.stringify(b)).join("\n");
  assert.deepEqual(parse(buf, true), spec);
  assert.deepEqual(parse(buf + '\n{"id":', true), spec);
  assert.throws(() => parse(buf + '\n{"id":'));
});
test("bound expressions", () => {
  const state = validate(spec);
  assert.equal(evaluate(spec.blocks[3].value, state), 6400);
  state.days = 8;
  assert.equal(evaluate(spec.blocks[3].value, state), 9040);
});
test("reject invalid specs", () => {
  for (const b of [
    { id: "n", type: "script" },
    { id: "constructor", type: "text", text: "x" },
    { id: "n", type: "metric", label: "x", value: ["eval", 1, 2] },
    { id: "n", type: "text", text: "x", onClick: "js" },
    spec.blocks[0],
  ])
    assert.throws(() => validate({ version: 1, blocks: [spec.blocks[0], b] }));
});
for (const mode of ["stdio", "http"])
  test("MCP " + mode, { timeout: 15000 }, async (t) => {
    let transport;
    if (mode === "stdio")
      transport = new StdioClientTransport({
        command: process.execPath,
        args: [process.env.OPENIUI_BIN || "mcp/server.mjs"],
      });
    else {
      const proc = spawn(
        process.execPath,
        [process.env.OPENIUI_BIN || "mcp/server.mjs", "--http"],
        { env: { ...process.env, PORT: "0" } },
      );
      t.after(() => {
        proc.kill();
      });
      const [line] = await once(proc.stderr, "data");
      const url = new URL(line.toString().trim());
      assert.equal(
        (
          await fetch(url, {
            method: "POST",
            headers: { Origin: "https://example.com" },
          })
        ).status,
        403,
      );
      transport = new StreamableHTTPClientTransport(url);
    }
    const client = new Client({ name: "test", version: "1" });
    try {
      await client.connect(transport);
      const { tools } = await client.listTools();
      assert.equal(tools[0].name, "render_ui");
      const uri = tools[0]._meta.ui.resourceUri;
      const {
        contents: [resource],
      } = await client.readResource({ uri });
      assert.equal(resource.mimeType, RESOURCE_MIME_TYPE);
      assert.match(resource.text, /<!doctype html>/i);
      for (const s of Object.values(examples)) {
        const r = await client.callTool({
          name: "render_ui",
          arguments: { spec: s },
        });
        assert.deepEqual(r.structuredContent?.spec, s);
        assert.ok(r.content[0].text.includes(s.blocks[0].text));
      }
      assert.equal(
        (
          await client.callTool({
            name: "render_ui",
            arguments: { spec: { version: 1, blocks: [{ type: "bad" }] } },
          })
        ).isError,
        true,
      );
    } finally {
      await client.close();
    }
  });

import { paletteStyle, contrast } from "../sdk/palette.js";
test("AI palette contrast across both modes", () => {
  for (const accent of [
    "#ffffff",
    "#000000",
    "#ffff00",
    "#ff33ff",
    "#0012bc",
    "#838383",
  ]) {
    const style = paletteStyle({ accent, tint: accent, series: [accent] });
    for (const mode of ["light", "dark"]) {
      const color = (k) => style["--oi-" + mode + "-" + k];
      for (const bg of ["base", "soft"])
        for (const fg of ["accent", "sub", "ink", "series0"])
          assert.ok(
            contrast(color(bg), color(fg)) >= (fg === "series0" ? 3 : 4.5),
          );
    }
  }
});
test("palette is optional, typed and streamed independently", () => {
  assert.deepEqual(parse('{"palette":{"accent":"#ffffff"}}', true), {
    version: 1,
    palette: { accent: "#ffffff" },
    blocks: [],
  });
  assert.deepEqual(parse('{"id":"a","type":"divider"}').blocks, [
    { id: "a", type: "divider" },
  ]);
  for (const palette of [
    { accent: "url(test)" },
    { accent: "#fff000", series: [] },
    { accent: "#000000", css: "bad" },
  ])
    assert.throws(() => validate({ ...spec, palette }));
});
test("pretty and compact JSON preserve complete blocks across arbitrary chunk boundaries", () => {
  const s = {
    version: 1,
    blocks: [
      {
        type: "text",
        id: "info",
        text: 'This is a "]}" and { inside a string.',
      },
      ...spec.blocks,
    ],
  };
  for (const text of [JSON.stringify(s), JSON.stringify(s, null, 2)]) {
    let count = 0;
    for (let i = 1; i <= text.length; i++) {
      const partial = parse(text.slice(0, i), true);
      assert.ok(partial.blocks.length >= count);
      count = partial.blocks.length;
    }
    assert.equal(count, s.blocks.length);
  }
});
test("interactive prose, controls and group validation", () => {
  assert.match(
    renderToStaticMarkup(createElement(IntelligentUI, { content: spec })),
    /<strong>6,400 元<\/strong>/,
  );
  for (const b of [
    { type: "starTrails", id: "s", initial: 7, label: "time" },
    { type: "segments", id: "s", initial: "x", options: ["x"], label: "pick" },
    { type: "text", text: "bad", id: "t", panel: "no spaces" },
  ])
    assert.throws(() => validate({ version: 1, blocks: [b] }));
});
