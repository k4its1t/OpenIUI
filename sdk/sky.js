import { createElement as h, useRef, useEffect, useState } from "react";

// A fixed seed keeps individual stars and terrain stationary as exposure changes.
function draw(canvas, minutes) {
  const w = canvas.clientWidth;
  if (!w) return;
  const scale = Math.min(devicePixelRatio || 1, 2),
    height = canvas.clientHeight;
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(height * scale);
  const c = canvas.getContext("2d"),
    W = (320 * w) / height,
    X = W * 0.49,
    Y = 111,
    tau = 2 * Math.PI;
  c.scale(canvas.width / W, canvas.height / 320);
  let seed = 19371;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function gradient(y, h, colors) {
    const g = c.createLinearGradient(0, y, 0, h);
    colors.forEach((color, i) =>
      g.addColorStop(i / (colors.length - 1), color),
    );
    return g;
  }
  c.fillStyle = gradient(0, 253, [
    "#040d23",
    "#0d2247",
    "#254679",
    "#637da1",
    "#ffb783",
  ]);
  c.fillRect(0, 0, W, 320);
  const halo = c.createRadialGradient(X, 120, 5, X, 120, W * 0.53);
  halo.addColorStop(0, "#3d86ae40");
  halo.addColorStop(1, "#00021675");
  c.fillStyle = halo;
  c.fillRect(0, 0, W, 257);
  for (let i = 0; i < 16000; i++) {
    c.fillStyle = "rgba(223,235,255," + rnd() * 0.12 + ")";
    c.fillRect(rnd() * W, rnd() * 253, 0.8, 0.8);
  }
  const angle = (minutes * tau) / 1440;
  for (let i = 0; i < 1040; i++) {
    const x = rnd() * W * 1.18 - W * 0.09,
      y = rnd() * 400 - 84,
      r = Math.hypot(x - X, y - Y),
      a = Math.atan2(y - Y, x - X);
    if (r < 7) continue;
    const power = rnd() ** 4;
    c.strokeStyle = ["#c5eaff", "#b7d1ff", "#edf9ff", "#ffe3bc", "#8ccfff"][
      Math.floor(rnd() * 5)
    ];
    c.lineWidth = 0.38 + power * 0.86;
    c.globalAlpha = 0.16 + power * 0.68;
    c.lineCap = "round";
    c.beginPath();
    c.arc(X, Y, r, a - angle, a);
    c.stroke();
    c.fillStyle = c.strokeStyle;
    c.beginPath();
    c.arc(x, y, 0.33 + power * 0.85, 0, tau);
    c.fill();
  }
  c.globalAlpha = 1;
  c.fillStyle = "white";
  c.beginPath();
  c.arc(X, Y, 2, 0, tau);
  c.fill();
  c.strokeStyle = "#ffffff9a";
  c.lineWidth = 0.9;
  c.beginPath();
  c.arc(X, Y, 6, 0, tau);
  c.stroke();
  c.beginPath();
  c.moveTo(X + 5, Y - 5);
  c.lineTo(X + 28, Y - 28);
  c.lineTo(X + 42, Y - 28);
  c.stroke();
  c.font = "500 13px system-ui";
  c.shadowColor = "#02112a";
  c.shadowBlur = 4;
  c.fillText("北天极", X + 47, Y - 24);
  c.shadowBlur = 0;
  function ridge(points, color, trees) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, 260);
    let j = 1;
    for (let x = 0; x <= W + 1; x++) {
      const u = x / W;
      while (j < points.length - 1 && u > points[j][0]) j++;
      const [x0, y0] = points[j - 1],
        [x1, y1] = points[j];
      const y =
        y0 +
        ((u - x0) / (x1 - x0)) * (y1 - y0) +
        Math.sin(x / 8) * 1.7 +
        Math.sin(x / 3) * 0.7 +
        rnd() * 2;
      c.lineTo(x, y);
      if (trees && rnd() < 0.35) {
        const size =
          (2 + rnd() ** 3 * 24) * Math.min(1, Math.abs(u - 0.53) * 2.7);
        c.lineTo(x - size * 0.18, y);
        c.lineTo(x, y - size);
        c.lineTo(x + size * 0.15, y);
      }
    }
    c.lineTo(W, 260);
    c.fill();
  }
  ridge(
    [
      [0, 207],
      [0.16, 175],
      [0.31, 218],
      [0.4, 201],
      [0.48, 223],
      [0.59, 190],
      [0.64, 204],
      [0.71, 183],
      [0.84, 214],
      [1, 172],
    ],
    "#536082",
    false,
  );
  ridge(
    [
      [0, 156],
      [0.08, 183],
      [0.14, 180],
      [0.34, 226],
      [0.39, 218],
      [0.51, 239],
      [0.63, 215],
      [0.68, 223],
      [0.83, 185],
      [0.88, 189],
      [1, 151],
    ],
    "#263c60",
    false,
  );
  ridge(
    [
      [0, 166],
      [0.18, 211],
      [0.27, 214],
      [0.45, 247],
      [0.63, 238],
      [0.86, 209],
      [1, 174],
    ],
    "#102745",
    true,
  );
  ridge(
    [
      [0, 180],
      [0.11, 219],
      [0.23, 232],
      [0.36, 251],
      [0.56, 254],
      [0.73, 245],
      [0.89, 221],
      [1, 184],
    ],
    "#051428",
    true,
  );
  for (let i = 0; i < 44; i++) {
    c.fillStyle = "#ffce8c";
    c.globalAlpha = rnd();
    c.fillRect(W * (0.63 + rnd() * 0.13), 250 + rnd() * 3, 1 + rnd() * 2, 1);
  }
  c.globalAlpha = 1;
  for (let i = 0; i < 64; i++) {
    const dx = (rnd() - 0.5) * (i * 0.36 + 2);
    c.drawImage(
      canvas,
      0,
      ((255 - i * 1.55) * canvas.height) / 320,
      canvas.width,
      canvas.height / 320,
      dx - 14,
      256 + i,
      W + 28,
      1.1,
    );
  }
  c.fillStyle = gradient(256, 320, ["#25527830", "#0618319c"]);
  c.fillRect(0, 256, W, 64);
  for (let i = 0; i < 500; i++) {
    c.fillStyle = "rgba(130,184,227," + rnd() * 0.22 + ")";
    c.fillRect(rnd() * W, 256 + rnd() * 64, 1 + rnd() * 24, 0.6);
  }
}
export function Sky({ minutes, change, label }) {
  const ref = useRef(null),
    [play, setPlay] = useState(false);
  const current = useRef(minutes);
  useEffect(() => {
    current.current = minutes;
    draw(ref.current, minutes);
  }, [minutes]);
  useEffect(() => {
    const observer = new ResizeObserver(() => {
      if (ref.current) draw(ref.current, current.current);
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!play) return;
    if (minutes >= 360) {
      setPlay(false);
      return;
    }
    const id = setTimeout(() => change(Math.min(360, minutes + 5)), 120);
    return () => clearTimeout(id);
  }, [play, minutes, change]);
  return h(
    "figure",
    { className: "oi-sky" },
    h("canvas", {
      ref,
      role: "img",
      "aria-label": label + "，星轨转角约 " + minutes / 4 + " 度",
    }),
    h(
      "figcaption",
      null,
      h(
        "div",
        { className: "oi-row" },
        h("b", null, label),
        h("output", null, minutes + " 分钟"),
      ),
      h(
        "div",
        { className: "oi-row" },
        h(
          "button",
          {
            type: "button",
            "aria-label": play ? "暂停" : "播放曝光变化",
            onClick: () => {
              if (!play && minutes === 360) change(0);
              setPlay(!play);
            },
          },
          play ? "Ⅱ" : "▶",
        ),
        h("input", {
          type: "range",
          style: { "--pos": (minutes * 100) / 360 + "%" },
          "aria-label": label,
          min: 0,
          max: 360,
          step: 5,
          value: minutes,
          onChange: (e) => {
            setPlay(false);
            change(+e.target.value);
          },
        }),
      ),
      h(
        "div",
        { className: "oi-presets" },
        [0, 15, 60, 120, 240, 360].map((t) =>
          h(
            "button",
            {
              key: t,
              type: "button",
              "aria-pressed": minutes === t,
              onClick: () => {
                setPlay(false);
                change(t);
              },
            },
            t === 0 ? "瞬时" : t < 60 ? t + " 分钟" : t / 60 + " 小时",
          ),
        ),
      ),
    ),
  );
}
