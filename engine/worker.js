import variant from "@jitl/quickjs-singlefile-browser-release-sync";
import { newQuickJSWASMModuleFromVariant } from "quickjs-emscripten-core";
let vm, deadline;
function execute(source) {
  deadline = performance.now() + 75;
  const result = vm.evalCode(source, "openiui.js", { type: "global" });
  if (result.error) {
    const e = result.error;
    let msg = "Program failed";
    const toString = vm.getProp(vm.global, "String");
    try {
      const r = vm.callFunction(toString, vm.undefined, e);
      if (r.error) r.error.dispose();
      else {
        try {
          if (vm.typeof(r.value) === "string")
            msg = vm.getString(r.value).slice(0, 260);
        } finally {
          r.value.dispose();
        }
      }
    } finally {
      toString.dispose();
      e.dispose();
    }
    throw Error(msg);
  }
  try {
    return vm.typeof(result.value) === "string"
      ? vm.getString(result.value)
      : null;
  } finally {
    result.value.dispose();
  }
}
self.onmessage = async ({ data }) => {
  try {
    if (!vm) {
      const module = await newQuickJSWASMModuleFromVariant(variant);
      vm = module.newContext();
      vm.runtime.setMemoryLimit(12 * 1024 * 1024);
      vm.runtime.setMaxStackSize(256 * 1024);
      vm.runtime.setInterruptHandler(() => performance.now() > deadline);
      execute(`"use strict";
 const state=Object.create(null);
 const h=(tag,props,...children)=>({tag,props:props||{},children:children.flat(Infinity).filter(x=>x!=null&&typeof x!=="boolean")});
 let animate=false;
 const frame=()=>{animate=true};
 const render=(event,width,dark)=>{\n${data.code}\n};
 const step=(input)=>{animate=false;const tree=render(input.event,input.width,input.dark);return JSON.stringify({tree,animate})};`);
    }
    const json = execute("step(" + JSON.stringify(data.input) + ")");
    if (!json || json.length > 196608) throw Error("Invalid or oversized view");
    self.postMessage({ json });
  } catch (e) {
    self.postMessage({ error: String(e.message || e).slice(0, 300) });
  }
};
