import React from "react";
import { createRoot } from "react-dom/client";
import { validate } from "../sdk/index.js";
import { sites } from "./sites.js";
const target = document.querySelector("#root");
const root = createRoot(target);
import { View } from "./component.jsx";
let connected = false;
window.addEventListener("message", (e) => {
  if (
    connected ||
    parent === window ||
    e.source !== parent ||
    e.data !== "openiui-connect" ||
    !e.ports[0] ||
    !Object.keys(sites).some((h) => e.origin === "https://" + h)
  )
    return;
  connected = true;
  const port = e.ports[0];
  port.onmessage = ({ data }) => {
    try {
      validate(data.spec);
      root.render(
        <View spec={data.spec} streaming={data.streaming === true} />,
      );
    } catch {
      root.render(<p>无法显示此回答，请查看原文。</p>);
    }
  };
  new ResizeObserver(() =>
    port.postMessage({ height: target.getBoundingClientRect().height + 12 }),
  ).observe(target);
  port.postMessage({ ready: true });
});
