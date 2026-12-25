import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "@modelcontextprotocol/ext-apps";
import { validate, IntelligentUI } from "../sdk/index.js";
const app = new App(
  { name: "OpenIUI", version: "0.4.0" },
  {},
  { autoResize: true },
);
const root = createRoot(document.getElementById("root"));
function View({ spec, streaming }) {
  const [theme, setTheme] = React.useState(
    () => app.getHostContext()?.theme ?? "auto",
  );
  React.useEffect(() => {
    app.onhostcontextchanged = (ctx) => {
      if (ctx.theme) setTheme(ctx.theme);
    };
    return () => {
      app.onhostcontextchanged = undefined;
    };
  }, []);
  React.useEffect(() => {
    document.body.style.colorScheme = theme === "auto" ? "light dark" : theme;
  }, [theme]);
  const [notice, setNotice] = React.useState("");
  async function send(state) {
    try {
      await app.updateModelContext({
        content: [
          { type: "text", text: JSON.stringify({ formValues: state }) },
        ],
      });
      setNotice("已同步到对话上下文");
    } catch {
      setNotice("当前宿主未能接收表单数据。");
    }
  }
  return (
    <>
      <IntelligentUI
        allowPrograms
        content={{
          ...spec,
          blocks: spec.blocks.map((b) =>
            b.type === "submit" ? { ...b, label: "共享全部表单值到对话" } : b,
          ),
        }}
        onChange={() => setNotice("")}
        theme={theme}
        streaming={streaming}
        onSubmit={streaming ? undefined : send}
      />
      {spec.blocks.some((b) => b.type === "submit") && (
        <p>点击提交按钮将向宿主共享全部表单值。</p>
      )}
      <div role="status">{notice}</div>
    </>
  );
}
let turn = 0;
function preview(params) {
  const incoming = params.arguments?.spec;
  if (!Array.isArray(incoming?.blocks) || incoming.blocks.length > 80) return;
  const spec = { ...incoming, version: 1 };
  try {
    validate(spec);
  } catch {
    spec.blocks = spec.blocks.slice(0, -1);
    try {
      validate(spec);
    } catch {
      return;
    }
  }
  if (!spec.blocks.length) return;

  root.render(<View spec={spec} streaming={true} key={turn} />);
}
app.ontoolinputpartial = preview;
app.ontoolinput = preview;
app.ontoolresult = (r) => {
  const spec = r.structuredContent?.spec;
  root.render(
    spec ? (
      <View spec={spec} key={turn} streaming={false} />
    ) : (
      <p>{r.content?.[0]?.text || "Invalid result"}</p>
    ),
  );
  turn++;
};
app.connect().catch(() => root.render(<p>无法连接 MCP Apps 宿主</p>));
