// Only data crosses the VM boundary. Never pass guest objects to React as props.
const html = new Set(
  "div span p b strong em small code pre label button input select option textarea ul ol li table thead tbody tr th td h2 h3 hr br".split(
    " ",
  ),
);
const svg = new Set(
  "svg g circle ellipse line polyline polygon rect path text tspan".split(" "),
);
const geom = new Set(
  "x y x1 y1 x2 y2 cx cy r rx ry width height opacity fillOpacity strokeOpacity strokeWidth strokeDashoffset fontSize".split(
    " ",
  ),
);
const paint =
  /^(?:#[a-fA-F0-9]{3,8}|[a-zA-Z]{1,24}|(?:rgb|hsl)a?\([0-9.,% +\-]+\))$/;
const styles = new Set(
  "display flex flexWrap flexDirection justifyContent alignItems alignSelf gridTemplateColumns gridColumn gap rowGap columnGap padding paddingTop paddingBottom paddingLeft paddingRight margin marginTop marginBottom marginLeft marginRight width maxWidth minWidth height maxHeight minHeight borderRadius borderWidth borderStyle fontSize fontWeight textAlign lineHeight letterSpacing opacity whiteSpace overflow overflowWrap position top left right bottom".split(
    " ",
  ),
);
const colors = new Set([
  "color",
  "background",
  "backgroundColor",
  "borderColor",
  "accentColor",
]);
const fail = (msg) => {
  throw Error("OpenIUI · " + msg);
};
function styleMap(style) {
  const out = {};
  for (const [k, v] of Object.entries(style)) {
    if (colors.has(k) && typeof v === "string" && paint.test(v)) {
      out[k] = v;
      continue;
    }
    if (!styles.has(k)) fail("unsupported style " + k);
    if (k === "position" && !["relative", "absolute", "static"].includes(v))
      fail("position");
    if (typeof v === "number" && Number.isFinite(v) && Math.abs(v) <= 4096) {
      out[k] = v;
      continue;
    }
    if (
      typeof v !== "string" ||
      v.length > 100 ||
      !/^[a-zA-Z0-9. %\-]+$/.test(v) ||
      /\d{5}/.test(v)
    )
      fail(k);
    out[k] = v;
  }
  return out;
}
export function checkTree(root) {
  let n = 0;
  function visit(node, depth, inSvg) {
    if (++n > 1200 || depth > 24) fail("view too large");
    if (typeof node === "string" || Number.isFinite(node)) return String(node);
    if (!node || typeof node !== "object") fail("invalid child");
    const { tag, props = {}, children = [] } = node;
    const vector = inSvg || tag === "svg";
    if (
      !(vector ? svg : html).has(tag) ||
      !Array.isArray(children) ||
      !props ||
      typeof props !== "object"
    )
      fail("unsupported element");
    if (["input", "hr", "br", "textarea"].includes(tag) && children.length)
      fail("unexpected children");
    const clean = {};
    let action;
    for (const [k, v] of Object.entries(props)) {
      if (k === "style" && v && typeof v === "object") {
        clean.style = styleMap(v);
        continue;
      }
      if (
        typeof v !== "string" &&
        !Number.isFinite(v) &&
        typeof v !== "boolean"
      )
        fail("invalid property");
      const s = String(v);
      if (k === "action" && s.length <= 64) {
        action = s;
        continue;
      }
      if (["title", "aria-label", "role"].includes(k) && s.length <= 240) {
        clean[k] = s;
        continue;
      }
      if (vector) {
        if (geom.has(k) && typeof v === "number" && Math.abs(v) <= 100000)
          clean[k] = v;
        else if (
          geom.has(k) &&
          /^-?(?:\d+\.?\d*|\.\d+)%?$/.test(s) &&
          Math.abs(parseFloat(s)) <= 100000
        )
          clean[k] = s;
        else if (["fill", "stroke"].includes(k) && paint.test(s)) clean[k] = s;
        else if (
          ["viewBox", "points", "strokeDasharray"].includes(k) &&
          s.length <= 24000 &&
          /^[\d.,eE +\-]+$/.test(s)
        )
          clean[k] = s;
        else if (
          k === "d" &&
          s.length <= 24000 &&
          /^[MmLlHhVvCcSsQqTtAaZz\d.,eE +\-]+$/.test(s)
        )
          clean[k] = s;
        else if (
          k === "transform" &&
          s.length <= 200 &&
          /^(?:(?:translate|rotate|scale|matrix|skewX|skewY)\([\d.,eE +\-]+\) *)+$/.test(
            s,
          )
        )
          clean[k] = s;
        else if (
          [
            "strokeLinecap",
            "strokeLinejoin",
            "textAnchor",
            "fontWeight",
            "dominantBaseline",
            "fillRule",
          ].includes(k) &&
          /^[a-zA-Z0-9-]{1,24}$/.test(s)
        )
          clean[k] = s;
        else fail("unsupported vector property " + k);
      } else if (
        tag === "input" &&
        k === "type" &&
        ["range", "number", "text", "checkbox", "color"].includes(v)
      )
        clean.type = v;
      else if (
        ["input", "option", "select", "textarea", "button"].includes(tag) &&
        [
          "value",
          "checked",
          "min",
          "max",
          "step",
          "placeholder",
          "disabled",
        ].includes(k) &&
        s.length <= 2048
      )
        clean[k] = v;
      else fail("unsupported property " + k);
    }
    if (tag === "button") clean.type = "button";
    if (["input", "textarea"].includes(tag)) {
      clean.autoComplete = "off";
      clean.maxLength = 2048;
    }
    return {
      tag,
      props: clean,
      action,
      children: children.map((child) => visit(child, depth + 1, vector)),
    };
  }
  return visit(root, 0, false);
}
