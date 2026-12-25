import React from "react";
import { createRoot } from "react-dom/client";
import { View } from "./component.jsx";
import { examples } from "../examples/specs.js";
import { decode } from "./protocol.js";
const $ = (id) => document.getElementById(id);
const root = createRoot($("root"));
let n = 0;
function render(spec) {
  $("error").textContent = "";
  $("raw").value = JSON.stringify(spec, null, 2);
  root.render(<View key={++n} spec={spec} streaming={false} />);
}
for (const label of ["旅行预算", "自由绘图", "选座器", "星轨原理"]) {
  const b = document.createElement("button");
  b.textContent = label;
  b.onclick = () => render(examples[label]);
  $("examples").append(b);
}
$("render").onclick = () => {
  const raw = $("raw").value;
  const payload =
    decode(raw) ||
    decode(raw.match(/```(?:openiui|json)?\s*([\s\S]*?)```/i)?.[1]);
  if (payload) render(payload.spec);
  else $("error").textContent = " 请检查 JSON 格式与组件字段。";
};
render(examples.旅行预算);
