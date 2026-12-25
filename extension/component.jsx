import React, { useState } from "react";
import { IntelligentUI } from "../sdk/index.js";

export function View({ spec, streaming }) {
  const [approved, allow] = useState(null);
  const codes = spec.blocks
    .filter((b) => b.type === "program")
    .map((b) => b.code);
  const signature = JSON.stringify(codes);
  const active = approved === signature && !streaming;
  return (
    <>
      <IntelligentUI
        content={spec}
        streaming={streaming}
        allowPrograms={active}
      />
      {codes.length > 0 && !streaming && (
        <div className="consent">
          <small>模型生成的程序 · 仅在本地沙箱运行</small>
          <button
            onClick={(e) => {
              if (e.isTrusted) allow(active ? null : signature);
            }}
          >
            {active ? "停止运行" : "运行交互"}
          </button>
        </div>
      )}
      {spec.blocks.some((b) => b.type === "submit") && (
        <small>此扩展不向聊天发送表单数据。</small>
      )}
    </>
  );
}
