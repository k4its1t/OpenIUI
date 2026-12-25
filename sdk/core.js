export const instructions = `OpenIUI v1: return one JSON object {"version":1,"blocks":[...]} or, for streaming, one complete block per line without fences. Choose a harmonious palette based on the user request and content. Include a top-level "palette":{"accent":"#006D65","tint":"#52DCC1","series":["#10857B","#C76426"]} using your own #RRGGBB colors. tint (surface hue) and series (1-8 chart colors) are optional. For streaming emit {"palette":{...}} alone on the first line before blocks. Give each block a unique id matching [A-Za-z][A-Za-z0-9_]{0,47}. Refer to a control by "$id" after declaring it. Start with a concise text answer, embed controls beside the relevant explanation, then explain the result. In text use **bold**, backticks and {{id}} for earlier controls or metrics. Text can include optional bindings mapping names to expressions, e.g. "bindings":{"twice":["*","$n",2]} with {{twice}} in text. Use segments for 2-5 short choices (same fields as select). For explaining star trails use starTrails with label and initial exposure minutes from 0 to 360 in steps of 5. Each interactive block may have panel (short string id) to group adjacent blocks. For a bespoke experience use one program block {id,type:"program",label,fallback,code}. fallback describes it in plain text. code is a synchronous JavaScript function BODY (no imports, JSX, HTML or browser APIs) rerun on events. Use persistent state, width, dark, event, frame() to request another frame, h(tag,props,...children) to return one tree. event.type is init/resize/resume/frame (dt ms)/click/input/down/move/up/key. Set action:'name' on buttons for clicks, inputs for input (event.value string or checkbox boolean), SVG or shapes for drag (event.x,y in viewBox coordinates) and arrows (event.key). event.id is the action. Use div,span,b,p,button,label,input,select,option,textarea,table,tr,td or svg,g,circle,rect,path,ellipse,line,text,polygon,polyline. Use camelCase SVG attributes, hex colors and style objects (flex/grid, gap,padding,colors,fontSize,borderRadius); no CSS strings, URLs, className, external resources, script or handlers. Up to 1200 nodes. Example code: state.n??=0;if(event.type==='click')state.n++;return h('button',{action:'add'},'Count '+state.n); Fields by type:
heading/text: text. slider: label,min,max,step,initial (numbers), optional unit. checkbox: label,initial (boolean). select: label,options (string[]),initial (one option). input: label,initial (string). metric: label,value, optional unit,digits (0..6). bars/line: label,labels (strings),values (same length),optional unit. button: label,target (prior control id),value. submit: label (explicitly share form values). divider: no additional fields. Each block requires id and type. Values are literals, "$id" or arrays [operator,arg,...]; operators + - * / min max > = (binary), if (three args), round (one). Never emit code, links, or HTML. Example: {"version":1,"blocks":[{"id":"n","type":"slider","label":"People","min":1,"max":10,"step":1,"initial":2},{"id":"cost","type":"metric","label":"Cost","value":["*","$n",25]}]}`;
const own = (o, k) => Object.hasOwn(o, k);
const object = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
const str = (x) => typeof x === "string" && x.length <= 4000;
const num = (x) => Number.isFinite(x) && Math.abs(x) <= 1e14;
function check(ok, msg) {
  if (!ok) throw new Error(msg);
}
export function evaluate(x, state = {}, depth = 0) {
  check(depth <= 12, "Expression too deep");
  if (!Array.isArray(x)) {
    if (str(x) && x.startsWith("$")) {
      check(own(state, x.slice(1)), "Unknown control " + x);
      return state[x.slice(1)];
    }
    check(str(x) || num(x) || typeof x === "boolean", "Invalid expression");
    return x;
  }
  const [op, ...args] = x;
  check(
    args.length === (op === "if" ? 3 : op === "round" ? 1 : 2),
    "Invalid argument count",
  );
  const [a, b, c] = args.map((v) => evaluate(v, state, depth + 1));
  if (op === "if") return a ? b : c;
  if (op === "=") return a === b;
  if (Number.isNaN(a) || Number.isNaN(b)) return NaN;
  check(num(a) && (op === "round" || num(b)), "Expected a number");
  switch (op) {
    case ">":
      return a > b;
    case "+":
      return a + b;
    case "-":
      return a - b;
    case "*":
      return a * b;
    case "/":
      return b === 0 ? NaN : a / b;
    case "min":
      return Math.min(a, b);
    case "max":
      return Math.max(a, b);
    case "round":
      return Math.round(a);
    default:
      throw Error("Unknown operator");
  }
}
export function accepts(b, v) {
  switch (b.type) {
    case "slider":
      return (
        num(v) &&
        v >= b.min &&
        v <= b.max &&
        Math.abs((v - b.min) / b.step - Math.round((v - b.min) / b.step)) < 1e-6
      );
    case "checkbox":
      return typeof v === "boolean";
    case "input":
      return str(v) && v.length <= 500;
    case "starTrails":
      return Number.isInteger(v) && v >= 0 && v <= 360 && v % 5 === 0;
    case "segments":
    case "select":
      return b.options.includes(v);
    default:
      return false;
  }
}
const fields = {
  program: "label fallback code",
  starTrails: "label initial",
  segments: "label options initial",
  heading: "text",
  text: "text bindings",
  metric: "label value unit digits",
  slider: "label min max step initial unit",
  select: "label options initial",
  input: "label initial",
  checkbox: "label initial",
  bars: "label labels values unit",
  line: "label labels values unit",
  button: "label target value",
  submit: "label",
  divider: "",
};
export function validate(spec) {
  check(
    object(spec) &&
      spec.version === 1 &&
      Array.isArray(spec.blocks) &&
      spec.blocks.length <= 80 &&
      Object.keys(spec).every((k) =>
        ["version", "blocks", "palette"].includes(k),
      ),
    "Expected OpenIUI v1, max 80 blocks",
  );
  check(JSON.stringify(spec).length <= 65536, "Spec too large");
  if (own(spec, "palette")) {
    const p = spec.palette,
      hex = (x) => str(x) && /^#[a-fA-F0-9]{6}$/.test(x);
    check(
      object(p) &&
        Object.keys(p).every((k) => ["accent", "tint", "series"].includes(k)) &&
        hex(p.accent) &&
        (!own(p, "tint") || hex(p.tint)) &&
        (!own(p, "series") ||
          (Array.isArray(p.series) &&
            p.series.length >= 1 &&
            p.series.length <= 8 &&
            p.series.every(hex))),
      "Invalid palette · expected #RRGGBB colors",
    );
  }
  const state = Object.create(null),
    seen = new Map();
  check(
    spec.blocks.filter((b) => b?.type === "program").length <= 2,
    "Maximum two programs",
  );
  for (const b of spec.blocks) {
    check(
      object(b) &&
        str(b.id) &&
        /^[A-Za-z][A-Za-z0-9_]{0,47}$/.test(b.id) &&
        !["constructor", "prototype"].includes(b.id) &&
        !seen.has(b.id),
      "Invalid or duplicate id",
    );
    const t = b.type,
      err = "Invalid block " + b.id;
    check(str(t) && own(fields, t), err);
    const allowed = ["type", "id", "panel", ...fields[t].split(" ")];
    check(
      Object.keys(b).every((k) => allowed.includes(k)),
      err,
    );
    for (const k of ["text", "label"])
      if (allowed.includes(k)) check(str(b[k]) && b[k].trim(), err);
    if (t === "program")
      check(
        str(b.fallback) &&
          b.fallback.trim() &&
          typeof b.code === "string" &&
          b.code.trim() &&
          b.code.length <= 32000,
        err,
      );
    if (own(b, "bindings")) {
      check(object(b.bindings) && Object.keys(b.bindings).length <= 16, err);
      for (const [name, expr] of Object.entries(b.bindings)) {
        check(/^[a-zA-Z][a-zA-Z0-9_]{0,47}$/.test(name), err);
        evaluate(expr, state);
      }
    }
    if (own(b, "panel"))
      check(str(b.panel) && /^[a-zA-Z0-9_]{1,48}$/.test(b.panel), err);
    if (own(b, "unit")) check(str(b.unit), err);
    if (own(b, "digits"))
      check(Number.isInteger(b.digits) && b.digits >= 0 && b.digits <= 6, err);
    if (t === "slider")
      check(
        [b.min, b.max, b.step].every(num) &&
          b.max > b.min &&
          b.step > 0 &&
          (b.max - b.min) / b.step <= 1e6,
        err,
      );
    if (t === "segments")
      check(
        Array.isArray(b.options) &&
          b.options.length >= 2 &&
          b.options.length <= 5,
        err,
      );
    if (t === "select" || t === "segments")
      check(
        Array.isArray(b.options) &&
          b.options.length > 0 &&
          b.options.length <= 60 &&
          b.options.every(str) &&
          new Set(b.options).size === b.options.length,
        err,
      );
    if (allowed.includes("initial")) {
      check(accepts(b, b.initial), err);
      state[b.id] = b.initial;
    }
    if (t === "metric" || t === "button") {
      const v = evaluate(b.value, state);
      if (t === "button")
        check(seen.has(b.target) && accepts(seen.get(b.target), v), err);
    }
    if (t === "bars" || t === "line") {
      check(
        Array.isArray(b.labels) &&
          b.labels.every(str) &&
          b.labels.length >= (t === "line" ? 2 : 1) &&
          b.labels.length <= 40 &&
          Array.isArray(b.values) &&
          b.values.length === b.labels.length,
        err,
      );
      for (const e of b.values) check(num(evaluate(e, state)), err);
    }
    seen.set(b.id, b);
  }
  return state;
}
// Read only completed block objects. Brackets in quoted text are not delimiters.
function partialDocument(s) {
  let depth = 0,
    quoted = false,
    end = -1,
    inBlocks = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quoted && ch === "\\") {
      i++;
      continue;
    }
    if (ch === '"') {
      quoted = !quoted;
      continue;
    }
    if (quoted) continue;
    if (ch === "[" || ch === "{") {
      if (depth === 1 && ch === "[" && /"blocks"\s*:\s*$/.test(s.slice(0, i)))
        inBlocks = true;
      depth++;
    } else if (ch === "}" || ch === "]") {
      depth--;
      if (inBlocks && depth === 2 && ch === "}") end = i + 1;
      if (depth === 0) return null;
    }
  }
  if (end < 0) return { version: 1, blocks: [] };
  return JSON.parse(s.slice(0, end) + "]}");
}
export function parse(content, streaming = false) {
  if (typeof content !== "string") {
    validate(content);
    return content;
  }
  check(content.length <= 65536, "Spec too large");
  let s = content.trimStart();
  if (!s) return { version: 1, blocks: [] };
  if (!s.startsWith("{"))
    return {
      version: 1,
      blocks: [{ type: "text", id: "fallback", text: s.slice(0, 4000) }],
    };
  let full;
  try {
    full = JSON.parse(s);
  } catch {}
  if (full && own(full, "version")) {
    validate(full);
    return full;
  }
  if (streaming && !full) {
    const partial = partialDocument(s);
    if (partial) {
      validate(partial);
      return partial;
    }
  }
  let lines = s.split(/\r?\n/);
  if (streaming && !full) {
    try {
      JSON.parse(lines.at(-1));
    } catch {
      lines.pop();
    }
  }
  const spec = {
    version: 1,
    blocks: lines.filter((l) => l.trim()).map((l) => JSON.parse(l)),
  };
  const first = spec.blocks[0];
  if (object(first) && own(first, "palette") && Object.keys(first).length === 1)
    spec.palette = spec.blocks.shift().palette;
  validate(spec);
  return spec;
}
export function format(v, digits = 2) {
  return typeof v === "number"
    ? num(v)
      ? v.toLocaleString("en-US", { maximumFractionDigits: digits })
      : "—"
    : String(v);
}
export function prose(text, spec, state, bindings = {}) {
  return text.replace(/\{\{([a-zA-Z][a-zA-Z0-9_]*)\}\}/g, (token, id) => {
    if (own(bindings, id)) return format(evaluate(bindings[id], state));
    const b = spec.blocks.find((b) => b.id === id);
    if (!b) return token;
    const v = b.type === "metric" ? evaluate(b.value, state) : state[id];
    return v === undefined
      ? token
      : format(v, b.digits) +
          (b.unit ?? (b.type === "starTrails" ? " 分钟" : ""));
  });
}
export function summarize(spec) {
  const state = validate(spec);
  return (
    spec.blocks
      .map((b) => {
        if (b.type === "program") return b.label + " · " + b.fallback;
        if (b.text) return prose(b.text, spec, state, b.bindings);
        if (b.values)
          return (
            b.label +
            " · " +
            b.labels
              .map(
                (l, i) =>
                  l +
                  " " +
                  format(evaluate(b.values[i], state)) +
                  (b.unit || (b.type === "starTrails" ? " 分钟" : "")),
              )
              .join(", ")
          );
        if (b.type === "metric" || own(b, "initial"))
          return (
            b.label +
            " · " +
            format(
              b.type === "metric" ? evaluate(b.value, state) : b.initial,
              b.digits,
            ) +
            (b.unit || (b.type === "starTrails" ? " 分钟" : ""))
          );
        return "";
      })
      .filter(Boolean)
      .join("\n") || "OpenIUI"
  );
}
