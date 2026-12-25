import { build } from "esbuild";
import { copyFile, writeFile, readFile } from "node:fs/promises";
const notices = await readFile(
  "node_modules/@jitl/quickjs-singlefile-browser-release-sync/LICENSE",
  "utf8",
);
const runtime = await build({
  entryPoints: ["engine/worker.js"],
  bundle: true,
  platform: "browser",
  write: false,
  format: "iife",
  banner: { js: "/*! " + notices + " */" },
  target: "es2022",
  minify: true,
  legalComments: "inline",
});
await writeFile(
  "sdk/worker-source.js",
  "export default " + JSON.stringify(runtime.outputFiles[0].text),
);
await copyFile("sdk/core.js", "mcp/core.js");
async function page(entry, dest, css) {
  const result = await build({
    entryPoints: [entry],
    bundle: true,
    write: false,
    minify: true,
    define: { "process.env.NODE_ENV": '"production"' },
    format: "iife",
    target: "es2022",
    legalComments: "inline",
  });
  const js = result.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
  await writeFile(
    dest,
    '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>OpenIUI</title><style>' +
      css +
      '</style><div id="root"></div><script>' +
      js +
      "</script></html>",
  );
}
await page(
  "mcp/widget.jsx",
  "mcp/widget.html",
  "body{font:14px system-ui;color-scheme:light dark;margin:16px;color:light-dark(#25314b,#eef1fa)}",
);
await page(
  "examples/playground.jsx",
  "Playground.html",
  await readFile("examples/style.css", "utf8"),
);
await build({
  entryPoints: ["mcp/server.mjs"],
  define: {
    OPENIUI_WIDGET: JSON.stringify(await readFile("mcp/widget.html", "utf8")),
  },
  bundle: true,
  platform: "node",
  format: "esm",
  banner: {
    js: "import{createRequire as __makeRequire}from'node:module';const require=__makeRequire(import.meta.url);",
  },
  outfile: "openiui.mjs",
  target: "node22",
  minify: true,
  legalComments: "eof",
});

await build({
  entryPoints: ["web/element.js"],
  outfile: "web/openiui.js",
  bundle: true,
  format: "iife",
  define: { "process.env.NODE_ENV": '"production"' },
  minify: true,
  target: "es2022",
  legalComments: "inline",
});
const { examples } = await import("./examples/specs.js");
await writeFile(
  "web/examples.js",
  "window.demoSpecs=" +
    JSON.stringify(
      Object.fromEntries(
        ["自由绘图", "选座器", "旅行预算"].map((key) => [key, examples[key]]),
      ),
    ) +
    ";",
);
