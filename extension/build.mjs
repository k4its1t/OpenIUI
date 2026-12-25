import { build } from "esbuild";
import { readFile, copyFile, mkdir, writeFile } from "node:fs/promises";
const out = "../OpenIUI-Extension";
await mkdir(out, { recursive: true });
for (const f of [
  "icon16.png",
  "icon32.png",
  "icon48.png",
  "icon128.png",
  "manifest.json",
  "README.md",
  "view.html",
  "popup.html",
  "demo.html",
  "style.css",
])
  await copyFile("extension/" + f, out + "/" + f);
const notices = await readFile(
  "node_modules/@jitl/quickjs-singlefile-browser-release-sync/LICENSE",
  "utf8",
);
await build({
  entryPoints: ["engine/worker.js"],
  outfile: out + "/worker.js",
  bundle: true,
  format: "iife",
  target: "chrome120",
  minify: true,
  banner: { js: "/*! " + notices + " */" },
});
await build({
  entryPoints: [
    "extension/content.js",
    "extension/view.jsx",
    "extension/popup.js",
    "extension/demo.jsx",
  ],
  outdir: out,
  platform: "browser",
  bundle: true,
  format: "iife",
  target: "chrome120",
  minify: true,
  legalComments: "inline",
  define: { "process.env.NODE_ENV": '"production"' },
  plugins: [
    {
      name: "packaged-worker",
      setup(builder) {
        builder.onLoad({ filter: /sdk\/program\.js$/ }, async ({ path }) => {
          const input = await readFile(path, "utf8");
          const contents = input
            .replace(/import source from .*?;/, "")
            .replace(
              /url = URL\.createObjectURL\([\s\S]*?worker = new Worker\(url\);/,
              'worker=new Worker(chrome.runtime.getURL("worker.js"));',
            );
          if (
            contents.includes("new Blob(") ||
            !contents.includes("chrome.runtime.getURL")
          )
            throw Error("packaged worker missing");
          return { contents, loader: "js" };
        });
      },
    },
  ],
});
