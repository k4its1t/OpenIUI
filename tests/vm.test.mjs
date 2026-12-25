import { Worker } from "node:worker_threads";
import assert from "node:assert/strict";
import test from "node:test";
import source from "../sdk/worker-source.js";
import { checkTree } from "../sdk/scene.js";
import { examples } from "../examples/specs.js";
const adapter = `
const {parentPort}=require('node:worker_threads')
global.self=globalThis
global.location={href:"file:///worker.js"}
global.postMessage=data=>parentPort.postMessage(data)
parentPort.on("message",data=>self.onmessage({data}));
`;
function guest(t, code) {
  const w = new Worker(adapter + source, { eval: true });
  t.after(() => w.terminate());
  return (event = { type: "init" }) =>
    new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(Error("timeout")), 3500);
      function error(e) {
        clearTimeout(timeout);
        reject(e);
      }
      w.once("error", error);
      w.once("message", (r) => {
        clearTimeout(timeout);
        w.off("error", error);
        if (r.error) return reject(Error(r.error));
        try {
          const v = JSON.parse(r.json);
          resolve({ ...v, tree: checkTree(v.tree) });
        } catch (e) {
          reject(e);
        }
      });
      w.postMessage({ code, input: { event, width: 640, dark: false } });
    });
}
test("QuickJS exposes only the guest environment and maintains state", async (t) => {
  const send = guest(
    t,
    `state.count??=0;if(event.id==="go")state.count++;return h("div",{},[typeof window,typeof document,typeof fetch,typeof postMessage,typeof process].join(","),state.count)`,
  );
  assert.deepEqual((await send()).tree.children, [
    "undefined,undefined,undefined,undefined,undefined",
    "0",
  ]);
  assert.equal((await send({ type: "click", id: "go" })).tree.children[1], "1");
});
test("dynamic SVG, pointer movement and frames", async (t) => {
  const send = guest(t, examples.自由绘图.blocks[1].code);
  const first = await send();
  assert.equal(first.animate, false);
  const next = await send({ type: "down", id: "b", x: 106, y: 80 });
  assert.notDeepEqual(next.tree, first.tree);
  assert.ok((await send({ type: "click", id: "play" })).animate);
  assert.ok(
    JSON.stringify(await send({ type: "frame", dt: 50 })).includes("0.43"),
  );
});
test("long-running program is interrupted", async (t) => {
  await assert.rejects(
    guest(t, "while(true){}")(),
    /interrupted|InternalError/,
  );
});
test("invalid output never becomes DOM", () => {
  for (const props of [
    { onClick: "x" },
    { href: "x" },
    { dangerouslySetInnerHTML: {} },
    { style: { background: "url(example)" } },
    { style: { position: "fixed" } },
  ])
    assert.throws(() => checkTree({ tag: "div", props }));
  assert.throws(() => checkTree({ tag: "script" }));
  assert.throws(() =>
    checkTree({ tag: "div", children: Array(1201).fill("x") }),
  );
});
test("another program composes an interactive seat picker without SDK changes", async (t) => {
  const run = guest(t, examples.选座器.blocks[1].code);
  assert.match(JSON.stringify(await run()), /尚未选座/);
  assert.match(JSON.stringify(await run({ type: "click", id: "0" })), /¥180/);
  assert.match(
    JSON.stringify(await run({ type: "click", id: "24" })),
    /2 座　¥300/,
  );
  assert.match(
    JSON.stringify(await run({ type: "click", id: "clear" })),
    /尚未选座/,
  );
});
test("oversized output, syntax and memory errors are contained", async (t) => {
  await assert.rejects(guest(t, 'return "x".repeat(210000)')(), /oversized/);
  await assert.rejects(guest(t, "return }")(), /SyntaxError/);
  await assert.rejects(
    guest(t, "return new Uint8Array(24*1024*1024)")(),
    /memory|allocation|InternalError/i,
  );
});
