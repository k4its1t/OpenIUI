import { createElement as h, useState, useRef, useEffect } from "react";
import source from "./worker-source.js";
import { checkTree } from "./scene.js";
const css = `
.oiui .oi-program{position:relative;isolation:isolate;contain:layout paint style;overflow:auto;max-height:760px;border-radius:18px;border:1px solid color-mix(in srgb,currentColor 14%,transparent);line-height:1.5;font-size:14px}
.oiui .oi-program svg{display:block;height:auto;width:100%;color:inherit;cursor:auto;touch-action:pan-y}
.oiui .oi-program [data-drag]{touch-action:none;cursor:grab}
.oiui .oi-program button{font-size:inherit;line-height:1.35;padding:8px 14px;white-space:normal}
.oiui .oi-program input[type=range]{appearance:auto;accent-color:var(--accent);height:25px}
.oiui .oi-program input[type=range]::-webkit-slider-runnable-track{background:revert;height:revert}
.oiui .oi-program input[type=range]::-webkit-slider-thumb{appearance:auto;margin:revert;box-shadow:none}
.oiui .oi-program :is(input,textarea,select){max-width:100%;font:inherit}
.oiui .oi-runtime{display:flex;gap:8px;align-items:center;justify-content:space-between;font-size:12px;color:var(--sub);padding:5px 2px}.oiui .oi-runtime>div{display:flex;gap:3px}
.oiui .oi-runtime button{background:transparent;color:inherit;padding:4px 8px}
.oiui .oi-runtime button:hover{background:var(--soft)}
`;
function mount(node, send, key = 0) {
  if (typeof node === "string") return node;
  const { tag, props, action, children } = node;
  const attrs = { ...props, key };
  if (action) {
    const emit = (type, data = {}) => send({ type, id: action, ...data });
    if (["input", "textarea", "select"].includes(tag)) {
      // Uncontrolled inputs keep the browser caret and native drag while the VM replies.
      const incoming = attrs.value,
        checked = attrs.checked;
      attrs.ref = (el) => {
        if (!el) return;
        if (
          incoming != null &&
          el.value !== String(incoming) &&
          (!el.matches(":focus") ||
            ["range", "color", "select-one"].includes(el.type))
        )
          el.value = incoming;
        if (checked != null && el.checked !== checked) el.checked = checked;
      };
      if (Object.hasOwn(attrs, "value")) {
        attrs.defaultValue = attrs.value;
        delete attrs.value;
      }
      if (Object.hasOwn(attrs, "checked")) {
        attrs.defaultChecked = attrs.checked;
        delete attrs.checked;
      }
      attrs.onChange = (e) =>
        emit("input", {
          value:
            e.target.type === "checkbox"
              ? e.target.checked
              : e.target.value.slice(0, 2048),
        });
    } else if (tag === "button") attrs.onClick = () => emit("click");
    else {
      attrs["data-drag"] = "";
      function pointer(type, e) {
        e.stopPropagation();
        const el = e.currentTarget,
          svg = el.ownerSVGElement || (el.tagName === "svg" ? el : null);
        if (type === "down" && e.isTrusted) el.setPointerCapture(e.pointerId);
        if (type === "move" && !el.hasPointerCapture(e.pointerId)) return;
        const box = el.getBoundingClientRect(),
          matrix = svg?.getScreenCTM();
        if (matrix && matrix.a * matrix.d === matrix.b * matrix.c) return;
        const pt = matrix
          ? new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse())
          : { x: e.clientX - box.left, y: e.clientY - box.top };
        emit(type, { x: pt.x, y: pt.y });
      }
      attrs.onPointerDown = (e) => pointer("down", e);
      attrs.onPointerMove = (e) => pointer("move", e);
      attrs.onPointerUp = attrs.onPointerCancel = (e) => pointer("up", e);
      attrs.tabIndex = 0;
      attrs.onKeyDown = (e) => {
        if (
          [
            "ArrowLeft",
            "ArrowRight",
            "ArrowUp",
            "ArrowDown",
            "Enter",
            " ",
          ].includes(e.key)
        ) {
          e.preventDefault();
          emit("key", { key: e.key });
        }
      };
    }
  }
  return h(tag, attrs, ...children.map((child, i) => mount(child, send, i)));
}
export function Program({ block, theme, enabled }) {
  const [active, setActive] = useState(false);
  const [tree, setTree] = useState(null),
    [problem, setProblem] = useState(""),
    [epoch, restart] = useState(0),
    [paused, pause] = useState(false);
  const container = useRef(null),
    dispatch = useRef(null),
    mode = useRef(theme),
    hold = useRef(false);
  useEffect(() => {
    mode.current = theme;
    dispatch.current?.({ type: "resize" });
  }, [theme]);
  useEffect(() => {
    hold.current = paused;
    if (!paused) dispatch.current?.({ type: "resume" });
  }, [paused]);
  useEffect(() => {
    if (!enabled) return;
    let worker,
      url,
      raf,
      watch,
      closed = false,
      busy = false,
      ready = false,
      visible = true,
      last = 0,
      animate = false;
    const queue = [],
      host = container.current,
      media = matchMedia("(prefers-color-scheme:dark)");
    const stop = () => {
      closed = true;
      worker?.terminate();
      clearTimeout(watch);
      cancelAnimationFrame(raf);
      if (url) URL.revokeObjectURL(url);
      dispatch.current = null;
    };
    function fail(msg) {
      stop();
      setProblem(msg);
    }
    function pump() {
      if (busy || closed) return;
      cancelAnimationFrame(raf);
      const event = queue.shift();
      if (!event) {
        if (animate && !hold.current && visible)
          raf = requestAnimationFrame((now) => {
            if (closed || !visible || hold.current) return;
            const dt = last ? Math.min(64, now - last) : 16;
            last = now;
            send({ type: "frame", dt });
          });
        return;
      }
      busy = true;
      watch = setTimeout(() => fail("运行超时"), ready ? 700 : 6000);
      worker.postMessage({
        code: ready ? undefined : block.code,
        input: {
          event,
          width: Math.round(host.clientWidth),
          dark:
            mode.current === "dark" ||
            (mode.current === "auto" && media.matches),
        },
      });
    }
    function send(event) {
      if (closed) return;
      if (
        ["move", "resize", "input"].includes(event.type) &&
        queue.at(-1)?.type === event.type &&
        queue.at(-1)?.id === event.id
      )
        queue.pop();
      if (queue.length >= 32) return fail("事件过多");
      queue.push(event);
      pump();
    }
    const resize = () => send({ type: "resize" });
    const observer = new ResizeObserver((entries) => {
      const w = Math.round(entries[0].contentRect.width);
      if (w !== size) {
        size = w;
        resize();
      }
    });
    let size = host.clientWidth;
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) pump();
    });
    try {
      url = URL.createObjectURL(
        new Blob([source], { type: "text/javascript" }),
      );
      worker = new Worker(url);
      worker.onerror = (e) => {
        e.preventDefault();
        fail("当前环境无法启动独立 Worker");
      };
      worker.onmessage = ({ data }) => {
        if (closed) return;
        clearTimeout(watch);
        if (data.error) return fail(data.error);
        try {
          const view = JSON.parse(data.json);
          const checked = checkTree(view.tree);
          setTree(checked);
          animate = view.animate === true;
          setActive(animate);
          ready = true;
          busy = false;
          pump();
        } catch (e) {
          fail(e.message);
        }
      };
      dispatch.current = send;
      send({ type: "init" });
      observer.observe(host);
      intersection.observe(host);
      media.addEventListener("change", resize);
    } catch (e) {
      fail("当前环境无法创建隔离运行时");
    }
    return () => {
      stop();
      observer.disconnect();
      intersection.disconnect();
      media.removeEventListener("change", resize);
    };
  }, [block.code, epoch, enabled]);
  const reset = () => {
    setTree(null);
    setProblem("");
    pause(false);
    restart((n) => n + 1);
  };
  return h(
    "div",
    null,
    h("style", null, css),
    h(
      "div",
      {
        ref: container,
        className: "oi-program",
        role: "group",
        "aria-label": block.label,
      },
      !enabled || problem
        ? h(
            "div",
            { style: { padding: 18 } },
            block.fallback,
            problem && h("div", { role: "alert" }, problem),
          )
        : tree === null
          ? h("div", { style: { padding: 18 } }, "正在准备交互视图…")
          : mount(tree, (e) => dispatch.current?.(e)),
    ),
    enabled &&
      h(
        "div",
        { className: "oi-runtime" },
        h("span", null, block.label + " · 本地沙箱"),
        h(
          "div",
          null,
          active &&
            !problem &&
            h(
              "button",
              { type: "button", onClick: () => pause((v) => !v) },
              paused ? "继续动画" : "暂停动画",
            ),
          h(
            "button",
            { type: "button", onClick: reset },
            problem ? "重试" : "重新运行",
          ),
        ),
      ),
  );
}
