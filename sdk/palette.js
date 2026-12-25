const rgb = (hex) =>
  hex
    .slice(1)
    .match(/../g)
    .map((v) => parseInt(v, 16));
function mix(a, b, t) {
  const target = rgb(b);
  return (
    "#" +
    rgb(a)
      .map((v, i) =>
        Math.round(v + (target[i] - v) * t)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
function luminance(hex) {
  const [r, g, b] = rgb(hex)
    .map((n) => n / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a, b) {
  const x = luminance(a) + 0.05,
    y = luminance(b) + 0.05;
  return Math.max(x, y) / Math.min(x, y);
}
export function paletteStyle(p) {
  if (!p) return undefined;
  const style = {};
  for (const mode of ["light", "dark"]) {
    const dark = mode === "dark",
      base = dark ? "#161826" : "#ffffff",
      ink = dark ? "#ffffff" : "#000000";
    const soft = mix(base, p.tint ?? p.accent, dark ? 0.14 : 0.09);
    function fit(color, ratio) {
      for (let i = 0; i < 50; i++) {
        const c = mix(color, ink, i / 50);
        if (contrast(c, base) >= ratio && contrast(c, soft) >= ratio) return c;
      }
      return ink;
    }
    const tokens = {
      base,
      soft,
      accent: fit(p.accent, 4.5),
      ink: mix(ink, p.accent, 0.15),
      sub: fit(mix(ink, p.accent, 0.45), 4.5),
      edge: mix(base, ink, 0.32),
    };
    for (let i = 0; i < 8; i++)
      tokens["series" + i] = fit(
        p.series?.[i % p.series.length] ?? p.accent,
        3,
      );
    for (const [key, value] of Object.entries(tokens))
      style["--oi-" + mode + "-" + key] = value;
  }
  return style;
}
