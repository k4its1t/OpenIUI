"use client";
import { createElement as h, useState, useMemo } from "react";
import { Program } from "./program.js";
import { Sky } from "./sky.js";
import { prose, parse, validate, accepts, evaluate, format } from "./core.js";
export { parse, validate, evaluate, summarize, instructions } from "./core.js";
import { paletteStyle } from "./palette.js";
const modeVars = (mode) =>
  [
    "base",
    "soft",
    "accent",
    "ink",
    "sub",
    "edge",
    ...Array.from({ length: 8 }, (_, i) => "series" + i),
  ]
    .map((k) => "--" + k + ":var(--oi-" + mode + "-" + k + ")")
    .join(";");
const css = `
.oiui{--base:#fff;--ink:#182435;--sub:#516073;--accent:#5947da;--soft:#f1f1fc;--edge:#dce2e9;display:grid;gap:18px;color:var(--ink);font:16px/1.8 system-ui,sans-serif;overflow-wrap:anywhere;min-width:0}
.oiui[data-theme=dark]{--base:#161826;--ink:#fafaff;--sub:#bbc3d6;--accent:#aca3ff;--edge:#465063;--soft:#28273f;color-scheme:dark}
@media(prefers-color-scheme:dark){.oiui[data-theme=auto]{--base:#161826;--ink:#fafaff;--sub:#bbc3d6;--accent:#aca3ff;--edge:#465063;--soft:#28273f;color-scheme:dark}}
.oiui[data-palette]{${modeVars("light")};color-scheme:light}
.oiui[data-palette][data-theme=dark]{${modeVars("dark")};color-scheme:dark}
@media(prefers-color-scheme:dark){.oiui[data-palette][data-theme=auto]{${modeVars("dark")};color-scheme:dark}}
.oiui *{box-sizing:border-box;min-width:0}
.oiui h3,.oiui p{margin:0;white-space:pre-wrap}
.oiui h3{font-size:22px;line-height:1.25;letter-spacing:-.5px}
.oiui small{color:var(--sub)}
.oiui label{display:grid;gap:7px}
.oiui .oi-row{display:flex;align-items:center;justify-content:space-between;gap:10px}
.oiui input,.oiui select,.oiui button{font:inherit;accent-color:var(--accent);cursor:pointer}
.oiui input[type=range]{width:100%;margin:0;height:32px;touch-action:pan-y}
.oiui input[type=text],.oiui select{padding:9px 12px;border:1px solid var(--edge);background:transparent;color:inherit;border-radius:8px;width:100%}
.oiui output{font-weight:650;color:var(--accent)}
.oiui button{background:var(--soft);color:var(--accent);border:0;border-radius:10px;padding:10px;font-weight:600}
.oiui button:hover{filter:brightness(.95)}
.oiui button:disabled{opacity:.55;cursor:default}
.oiui hr{border:0;border-top:1px solid var(--edge);width:100%;margin:0}
.oiui .oi-metric{background:var(--soft);padding:14px 18px;border-radius:12px}
.oiui .oi-metric strong{font-size:28px;letter-spacing:-.7px;display:block;line-height:1.35;font-variant-numeric:tabular-nums}
.oiui .oi-bar{margin:6px 0 12px;height:10px;border-radius:6px;background:var(--soft);position:relative}
.oiui .oi-bar i{position:absolute;height:100%;background:var(--accent);border-radius:6px}
.oiui svg{display:block;width:100%;height:auto;touch-action:pan-y;cursor:crosshair;color:var(--series0,var(--accent))}
.oiui summary{cursor:pointer;color:var(--sub);font-size:13px}

.oiui .oi-panel,.oiui .oi-sky{margin:0;overflow:hidden;border-radius:20px;border:1px solid color-mix(in srgb,var(--ink) 14%,transparent);background:var(--base,transparent);font-size:14px;line-height:1.55}
.oiui .oi-panel{padding:20px;display:grid;gap:16px}
.oiui .oi-sky canvas{display:block;width:100%;aspect-ratio:2.45;height:auto;min-height:215px;max-height:360px}
.oiui .oi-sky figcaption{padding:16px 21px 18px;display:grid;gap:9px}
.oiui .oi-sky button{padding:7px 9px;color:inherit;background:transparent;font-size:13px;border-radius:20px;font-weight:500}
.oiui .oi-sky .oi-row button{width:32px;flex:none;background:var(--ink);color:var(--base,white);height:32px;line-height:16px}
.oiui .oi-presets{display:flex;justify-content:space-between;flex-wrap:wrap;gap:3px}
.oiui .oi-presets button:hover,.oiui .oi-presets button[aria-pressed=true]{background:var(--soft);color:var(--accent)}
.oiui .oi-choices{display:flex;gap:4px;border-radius:14px;background:var(--soft);padding:4px}
.oiui .oi-choices button{flex:1;font-size:14px;color:inherit;font-weight:500}
.oiui .oi-choices button[aria-pressed=true]{box-shadow:0 1px 4px #0002;background:var(--base,white);color:var(--accent)}
.oiui input[type=checkbox]{width:20px;height:20px}
.oiui code{font-size:.91em;background:var(--soft);padding:2px 5px;border-radius:5px}
.oiui button:focus-visible,.oiui input:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.oiui input[type=range]{appearance:none;background:transparent}
.oiui input[type=range]::-webkit-slider-runnable-track{height:5px;border-radius:6px;background:linear-gradient(to right,var(--accent) var(--pos),color-mix(in srgb,var(--ink) 12%,transparent) var(--pos))}
.oiui input[type=range]::-webkit-slider-thumb{appearance:none;border-radius:50%;height:17px;width:17px;margin-top:-6px;background:var(--accent);box-shadow:0 0 0 2px var(--base,white),0 1px 5px #0003}
@media(max-width:520px){.oiui .oi-sky figcaption,.oiui .oi-panel{padding:14px}.oiui .oi-presets{display:grid;grid-template-columns:repeat(3,1fr)}.oiui .oi-presets button{padding:6px 2px}}
@media(prefers-reduced-motion:no-preference){.oiui .oi-bar i{transition:width .15s}.oiui[data-streaming=true]>:not(style){animation:oi-show .18s ease-out}@keyframes oi-show{from{opacity:.25}to{opacity:1}}}
`;
function Chart({ b, state, count }) {
  const [selected, setSelected] = useState(null);
  const index = Math.min(
    selected ?? Math.floor(b.labels.length / 2),
    b.labels.length - 1,
  );
  function scrub(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    setSelected(
      Math.max(
        0,
        Math.min(
          b.labels.length - 1,
          Math.round(
            ((((e.clientX - rect.left) * 400) / rect.width - 6) / 388) *
              (b.labels.length - 1),
          ),
        ),
      ),
    );
  }
  const v = b.values.map((e) => {
      try {
        return evaluate(e, state);
      } catch {
        return NaN;
      }
    }),
    lo = Math.min(0, ...v),
    hi = Math.max(0, ...v),
    span = hi - lo || 1;
  if (!v.every((x) => Number.isFinite(x) && Math.abs(x) <= 1e14))
    return h("p", null, b.label + " · —");
  const value = (i) => format(v[i]) + (b.unit || "");
  const rows = b.labels.map((label, i) =>
    h(
      "div",
      { key: i },
      h(
        "div",
        { className: "oi-row" },
        h("small", null, label),
        h("b", null, value(i)),
      ),
      b.type === "bars" &&
        h(
          "div",
          { className: "oi-bar" },
          h("i", {
            style: {
              background: "var(--series" + (i % count) + ",var(--accent))",
              left: (100 * (Math.min(0, v[i]) - lo)) / span + "%",
              width: (100 * Math.abs(v[i])) / span + "%",
            },
          }),
        ),
    ),
  );
  if (b.type === "bars") return h("div", null, h("b", null, b.label), rows);
  const pts = v.map((a, i) => [
    6 + (388 * i) / (v.length - 1),
    140 - (130 * (a - lo)) / span,
  ]);
  return h(
    "div",
    null,
    h(
      "div",
      { className: "oi-row" },
      h("b", null, b.label),
      h("output", null, b.labels[index] + " · " + value(index)),
    ),
    h(
      "svg",
      {
        viewBox: "0 0 400 150",
        role: "slider",
        tabIndex: 0,
        "aria-valuemin": 0,
        "aria-valuemax": v.length - 1,
        "aria-valuenow": index,
        "aria-valuetext": b.labels[index] + " " + value(index),
        "aria-label": b.label,
        onPointerMove: scrub,
        onPointerDown: scrub,
        onKeyDown: (e) => {
          if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
            e.preventDefault();
            setSelected(
              Math.max(
                0,
                Math.min(
                  v.length - 1,
                  index + (e.key === "ArrowRight" ? 1 : -1),
                ),
              ),
            );
          }
        },
      },
      [10, 53, 96, 140].map((y) =>
        h("path", {
          key: y,
          d: "M6 " + y + "H394",
          stroke: "var(--edge)",
          strokeDasharray: "4 4",
        }),
      ),
      h("polygon", {
        points: "6,140 " + pts.join(" ") + " 394,140",
        fill: "currentColor",
        opacity: 0.09,
      }),
      h("polyline", {
        points: pts.join(" "),
        stroke: "currentColor",
        strokeWidth: 3,
        strokeLinejoin: "round",
        fill: "none",
      }),
      h("line", {
        x1: pts[index][0],
        x2: pts[index][0],
        y1: 8,
        y2: 140,
        stroke: "currentColor",
        opacity: 0.6,
        strokeDasharray: "3 3",
      }),
      pts.map(([cx, cy], i) =>
        h(
          "circle",
          {
            key: i,
            cx,
            cy,
            r: i === index ? 5 : 2.6,
            stroke: "var(--base)",
            strokeWidth: i === index ? 1.5 : 0,
            fill: "currentColor",
          },
          h("title", null, b.labels[i] + " · " + value(i)),
        ),
      ),
    ),
    h(
      "div",
      { className: "oi-row" },
      h("small", null, b.labels[0]),
      h("small", null, b.labels.at(-1)),
    ),
    h("details", null, h("summary", null, "查看全部数据"), rows),
  );
}
export function IntelligentUI({
  allowPrograms = false,
  content,
  streaming = false,
  theme = "auto",
  onChange,
  onSubmit,
  fallback,
}) {
  const [edits, setEdits] = useState({});
  const result = useMemo(() => {
    try {
      let spec = parse(content, streaming);
      return { spec, state: validate(spec) };
    } catch (e) {
      return { error: e.message };
    }
  }, [content, streaming]);
  if (result.error)
    return fallback ?? h("div", { role: "alert" }, "OpenIUI · " + result.error);
  const { spec } = result,
    state = { ...result.state };
  for (const b of spec.blocks)
    if (Object.hasOwn(edits, b.id) && accepts(b, edits[b.id]))
      state[b.id] = edits[b.id];
  function change(id, v) {
    setEdits((old) => ({ ...old, [id]: v }));
    onChange?.({ ...state, [id]: v }, id);
  }
  function block(b) {
    const { type, id: key, label, unit = "" } = b,
      v = state[key];
    const update = (e) =>
      change(
        key,
        type === "checkbox"
          ? e.target.checked
          : type === "slider"
            ? Number(e.target.value)
            : e.target.value,
      );
    switch (type) {
      case "heading":
      case "text":
        return h(
          type === "heading" ? "h3" : "p",
          { key },
          b.text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((chunk, i) => {
            const inline = chunk.startsWith("**")
              ? "strong"
              : chunk.startsWith("`")
                ? "code"
                : null;
            const n = inline === "strong" ? 2 : 1;
            return inline
              ? h(
                  inline,
                  { key: i },
                  prose(chunk.slice(n, -n), spec, state, b.bindings),
                )
              : prose(chunk, spec, state, b.bindings);
          }),
        );
      case "program":
        return h(Program, {
          key: key + b.code,
          block: b,
          theme,
          enabled: allowPrograms && !streaming,
        });
      case "starTrails":
        return h(Sky, {
          key,
          label,
          minutes: v,
          change: (next) => change(key, next),
        });
      case "segments":
        return h(
          "div",
          { key },
          label,
          h(
            "div",
            { className: "oi-choices", role: "group", "aria-label": label },
            b.options.map((x) =>
              h(
                "button",
                {
                  key: x,
                  type: "button",
                  "aria-pressed": x === v,
                  onClick: () => change(key, x),
                },
                x,
              ),
            ),
          ),
        );
      case "divider":
        return h("hr", { key });
      case "slider":
        return h(
          "label",
          { key },
          h(
            "span",
            { className: "oi-row" },
            label,
            h("output", null, format(v, 6) + unit),
          ),
          h("input", {
            type: "range",
            style: { "--pos": ((v - b.min) * 100) / (b.max - b.min) + "%" },
            min: b.min,
            max: b.max,
            step: b.step,
            value: v,
            onChange: update,
          }),
        );
      case "select":
        return h(
          "label",
          { key },
          label,
          h(
            "select",
            { value: v, onChange: update },
            b.options.map((x) => h("option", { value: x, key: x }, x)),
          ),
        );
      case "input":
        return h(
          "label",
          { key },
          label,
          h("input", {
            type: "text",
            maxLength: 500,
            value: v,
            onChange: update,
          }),
        );
      case "checkbox":
        return h(
          "label",
          { key, className: "oi-row" },
          label,
          h("input", { type: "checkbox", checked: v, onChange: update }),
        );
      case "metric":
        return h(
          "div",
          { key, className: "oi-metric" },
          h("small", null, label),
          h(
            "strong",
            { "aria-live": "polite" },
            format(evaluate(b.value, state), b.digits) + unit,
          ),
        );
      case "bars":
      case "line":
        return h(
          "div",
          { key },
          h(Chart, { b, state, count: spec.palette?.series?.length ?? 1 }),
        );
      case "button": {
        const target = spec.blocks.find((x) => x.id === b.target),
          next = evaluate(b.value, state);
        return h(
          "button",
          {
            key,
            type: "button",
            disabled: !accepts(target, next),
            onClick: () => change(b.target, next),
          },
          label,
        );
      }
      case "submit":
        return h(
          "button",
          {
            key,
            type: "button",
            disabled: !onSubmit,
            onClick: () => onSubmit?.({ ...state }, key),
          },
          label,
        );
    }
  }
  try {
    return h(
      "div",
      {
        className: "oiui",
        "data-streaming": streaming,
        "data-theme": theme,
        "data-palette": spec.palette ? "custom" : undefined,
        style: paletteStyle(spec.palette),
      },
      h("style", null, css),
      spec.blocks.map((b, i) => {
        if (!b.panel) return block(b);
        if (spec.blocks[i - 1]?.panel === b.panel) return null;
        let j = i + 1;
        while (spec.blocks[j]?.panel === b.panel) j++;
        return h(
          "section",
          { className: "oi-panel", key: "panel-" + b.id },
          spec.blocks.slice(i, j).map(block),
        );
      }),
    );
  } catch {
    return (
      fallback ?? h("div", { role: "alert" }, "OpenIUI · Invalid expression")
    );
  }
}
