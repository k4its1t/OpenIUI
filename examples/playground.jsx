import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { IntelligentUI, parse, validate, summarize } from "../sdk/index.js";
import { examples } from "./specs.js";
const prompts = {
  自由绘图: [
    "能让我亲手调一条贝塞尔曲线吗？",
    "M3 18C8 18 16 6 21 6M3 18V6h3M21 6v12h-3",
  ],
  星轨原理: [
    "为什么长曝光照片里的星轨是弧线？",
    "M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4Z",
  ],
  旅行预算: [
    "一个人去东京旅游，大概要花多少钱？",
    "M3 8h18v12H3zM8 8V5q0-2 2-2h4q2 0 2 2v3M7 9v10m10-10v10",
  ],
  函数绘图: [
    "二次函数里的 a 和 b 会怎样改变图像？",
    "M3 12h18M12 3v18M4 4q8 28 16 0",
  ],
  选座器: [
    "帮我做个能实时计算总价的剧场选座图。",
    "M4 14h16v5H4zM6 14V5h12v9M6 19v2m12-2v2",
  ],
  活动报名: [
    "帮我做一份周末摄影工作坊的报名表。",
    "M5 5h14v17H5zM9 3h6v4H9zM8 14l3 3 5-6",
  ],
};
const paths = {
  ...Object.fromEntries(Object.entries(prompts).map(([k, v]) => [k, v[1]])),
  moon: "M21 14a9 9 0 0 1-11-11A9.4 9.4 0 1 0 21 14Z",
  sun: "M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1",
  code: "M7 6l-6 6 6 6M17 6l6 6-6 6M14 3l-4 18",
  replay: "M3 11a9 9 0 1 1 2 7M3 4v7h7",
  close: "M5 5l14 14M5 19L19 5",
  download: "M12 2v13M7 10l5 5 5-5M4 16v5h16v-5",
  copy: "M8 8h12v13H8zM4 16V3h12",
  stop: "M5 5h14v14H5z",
};
const icon = (k) => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    fill="none"
    aria-hidden="true"
  >
    <path d={paths[k]} />
  </svg>
);
const pretty = (s) => JSON.stringify(s, null, 2);
function Demo() {
  const [name, pick] = useState("自由绘图"),
    [src, edit] = useState(pretty(examples.自由绘图)),
    [revision, setRev] = useState(0),
    [data, show] = useState(null),
    [log, setLog] = useState({}),
    [status, setStatus] = useState(""),
    [dim, theme] = useState(false),
    [open, toggle] = useState(false),
    [playing, setPlaying] = useState(false);
  const [draft, setDraft] = useState(null);
  const timer = useRef(null);
  useEffect(() => {
    const key = (e) => {
      if (e.key === "Escape") toggle(false);
    };
    window.addEventListener("keydown", key);
    return () => {
      clearInterval(timer.current);
      window.removeEventListener("keydown", key);
    };
  }, []);
  function reset(s) {
    setDraft(null);
    clearInterval(timer.current);
    setPlaying(false);
    show(null);
    edit(s);
    setRev((v) => v + 1);
    setLog({});
    setStatus("");
  }
  let spec, error;
  try {
    spec = parse(src);
  } catch (e) {
    error = e.message;
  }
  const program = spec?.blocks.find((b) => b.type === "program");
  function applyCode() {
    if (!program || draft === null) return;
    const next = pretty({
      ...spec,
      blocks: spec.blocks.map((b) =>
        b === program ? { ...b, code: draft } : b,
      ),
    });
    reset(next);
    setDraft(draft);
  }
  function replay() {
    if (!spec) return;
    if (playing) {
      clearInterval(timer.current);
      setPlaying(false);
      show(null);
      return;
    }
    reset(src);
    let i = 0,
      buf = spec.palette
        ? JSON.stringify({ palette: spec.palette }) + "\n"
        : "";
    show(buf);
    setPlaying(true);
    timer.current = setInterval(() => {
      buf += JSON.stringify(spec.blocks[i++]) + "\n";
      show(buf);
      if (i === spec.blocks.length) {
        clearInterval(timer.current);
        setPlaying(false);
        show(null);
      }
    }, 380);
  }
  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([pretty(spec)], { type: "application/json" }),
    );
    a.download = "openiui.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  async function copy() {
    const current = {
      ...spec,
      blocks: spec.blocks.map((b) =>
        Object.hasOwn(log, b.id) ? { ...b, initial: log[b.id] } : b,
      ),
    };
    const text = summarize(current).replaceAll("**", "");
    try {
      await navigator.clipboard.writeText(text);
      setStatus("已复制回答");
    } catch {
      const t = document.createElement("textarea");
      t.value = text;
      document.body.appendChild(t);
      t.select();
      setStatus(
        document.execCommand("copy") ? "已复制回答" : "浏览器未允许复制",
      );
      t.remove();
    }
  }
  return (
    <div className={"shell " + (dim ? "dark " : "") + (open ? "editing" : "")}>
      <header>
        <div className="brand">
          <svg
            viewBox="0 0 32 32"
            width="27"
            height="27"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
          >
            {Array.from({ length: 4 }, (_, i) => (
              <ellipse
                key={i}
                cx="16"
                cy="16"
                rx="6.1"
                ry="14"
                transform={"rotate(" + i * 45 + " 16 16)"}
              />
            ))}
          </svg>
          OpenIUI
        </div>
        <button
          className="icon end"
          title={dim ? "浅色模式" : "深色模式"}
          aria-label="切换明暗主题"
          onClick={() => theme(!dim)}
        >
          {icon(dim ? "sun" : "moon")}
        </button>
        <button
          className="outline"
          onClick={() => toggle(!open)}
          aria-expanded={open}
        >
          {icon("code")}编辑界面
        </button>
      </header>
      <main>
        <nav aria-label="交互示例">
          {Object.keys(prompts).map((n) => (
            <button
              key={n}
              aria-pressed={n === name}
              onClick={() => {
                pick(n);
                reset(pretty(examples[n]));
              }}
            >
              {icon(n)}
              {n}
            </button>
          ))}
        </nav>
        <div className="question">{prompts[name][0]}</div>
        <article>
          {error ? (
            <p role="alert">请检查 JSON 格式。{error}</p>
          ) : (
            <IntelligentUI
              allowPrograms
              key={revision}
              content={data ?? spec}
              streaming={playing}
              theme={dim ? "dark" : "light"}
              onChange={(v) => {
                setLog(v);
                setStatus("");
              }}
              onSubmit={(v) => {
                setLog(v);
                setStatus("已在本地记录，可在编辑器查看。");
              }}
            />
          )}
          {playing && <span className="cursor" />}
        </article>
        <div className="actions">
          <button
            className="icon"
            title="复制当前回答"
            aria-label="复制当前回答"
            disabled={!spec || playing}
            onClick={copy}
          >
            {icon("copy")}
          </button>
          <button
            className="run"
            disabled={!spec?.blocks.length}
            onClick={replay}
          >
            {icon(playing ? "stop" : "replay")}
            {playing ? "跳过回放" : "流式回放"}
          </button>
          <button
            className="icon"
            aria-label="导出 JSON"
            title="导出 JSON"
            disabled={!spec}
            onClick={download}
          >
            {icon("download")}
          </button>
          <small role="status">{status}</small>
        </div>
      </main>
      {open && (
        <aside>
          <div className="row">
            <button
              aria-pressed={draft === null}
              onClick={() => setDraft(null)}
            >
              JSON
            </button>
            {program && (
              <button
                aria-pressed={draft !== null}
                onClick={() => setDraft(draft ?? program.code)}
              >
                JavaScript
              </button>
            )}
            <button
              className="icon end"
              aria-label="关闭编辑器"
              onClick={() => toggle(false)}
            >
              {icon("close")}
            </button>
          </div>
          <textarea
            spellCheck="false"
            aria-label={draft !== null ? "JavaScript" : "OpenIUI JSON"}
            value={draft ?? src}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") applyCode();
            }}
            onChange={(e) =>
              draft !== null ? setDraft(e.target.value) : reset(e.target.value)
            }
          />
          <div className="state">
            {draft !== null
              ? "在隔离沙箱中运行 · ⌘ / Ctrl + Enter"
              : error ||
                "当前状态　" +
                  JSON.stringify({
                    ...validate(data === null ? spec : parse(data, true)),
                    ...log,
                  })}
          </div>
          <div className="row">
            <button onClick={() => reset(pretty(examples[name]))}>重置</button>
            {draft !== null ? (
              <button
                className="apply"
                onClick={applyCode}
                disabled={!draft.trim() || draft.length > 32000}
              >
                运行代码
              </button>
            ) : (
              <button onClick={() => reset(pretty(spec))} disabled={!spec}>
                格式化
              </button>
            )}
            <button
              className="outline end"
              onClick={download}
              disabled={!spec || (draft !== null && draft !== program?.code)}
            >
              导出 JSON
            </button>
          </div>
        </aside>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<Demo />);
