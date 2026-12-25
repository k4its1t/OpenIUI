import { sites } from "./sites.js";
import { guide, marker, decode } from "./protocol.js";
const host = location.hostname,
  site = sites[host],
  pref = "enabled:" + host;
const url = chrome.runtime.getURL("view.html"),
  origin = new URL(url).origin;
const records = new Map();
let active = false,
  job,
  bar;
const skip =
  "[contenteditable=true], textarea, user-query, [data-testid=user-message], [data-message-author-role=user], [data-role=user], .user-query, [data-openiui]";
function editor() {
  for (const sel of site.editor)
    for (const el of document.querySelectorAll(sel)) {
      if (
        !el.closest(".ql-clipboard,[aria-hidden=true]") &&
        !el.disabled &&
        !el.readOnly &&
        el.getClientRects().length &&
        !el.closest("[role=dialog], [data-openiui]")
      )
        return el;
    }
}
function insert() {
  const el = editor();
  if (!el) return "未识别输入框，可在扩展菜单复制指令。";
  const plain = el instanceof HTMLTextAreaElement;
  const text = plain ? el.value : el.innerText;
  if (text.includes(marker)) return "已添加过指令，请检查后手动发送。";
  if (!text.trim()) return "请先输入你的问题。";
  const extra = "\n\n" + guide;
  el.focus();
  if (plain) {
    if (el.maxLength > 0 && el.maxLength < text.length + extra.length)
      return "输入框长度不足。";
    const setter = Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      "value",
    ).set;
    setter.call(el, text + extra);
    el.dispatchEvent(
      new InputEvent("input", {
        inputType: "insertText",
        data: extra,
        bubbles: true,
        composed: true,
      }),
    );
    el.setSelectionRange(el.value.length, el.value.length);
  } else {
    const r = document.createRange();
    r.selectNodeContents(el);
    r.collapse(false);
    const s = window.getSelection();
    s.removeAllRanges();
    s.addRange(r);
    document.execCommand("insertText", false, extra);
  }
  return (plain ? el.value : el.innerText).includes(marker)
    ? "已添加指令，请检查后手动发送。"
    : "未能写入，请在扩展菜单复制指令。";
}
function button(label, fn) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  b.onclick = (e) => {
    if (e.isTrusted) fn();
  };
  return b;
}
function panel() {
  const node = document.createElement("div");
  node.dataset.openiui = "";
  const shadow = node.attachShadow({ mode: "closed" });
  const style = document.createElement("style");
  style.textContent = `:host{all:initial;display:block;font:13px/1.5 system-ui,sans-serif;color-scheme:light dark;color:light-dark(#292929,#eee)}button{cursor:pointer;background:transparent;border:0;border-radius:18px;color:inherit;font:inherit;padding:6px 10px}button:hover{background:#8882}.dock{border:1px solid #8884;background:light-dark(white,#222);box-shadow:0 3px 18px #0002;border-radius:22px;display:flex;align-items:center;padding:2px 5px}.note{background:#202326;color:white;padding:9px 13px;border-radius:12px;margin-bottom:6px;max-width:225px}.note:empty{display:none}.line{display:flex;align-items:center;justify-content:space-between;color:light-dark(#606060,#aaa);margin:8px 0}iframe{width:100%;border:0;display:block;color-scheme:normal}`;
  shadow.append(style);
  return { node, shadow };
}
function dock() {
  const { node, shadow } = panel();
  bar = node;
  node.dataset.openiui = "dock";
  node.style.cssText =
    "position:fixed;bottom:18px;right:18px;z-index:2147483000;max-width:80vw";
  const note = document.createElement("div"),
    row = document.createElement("div");
  note.className = "note";
  row.className = "dock";
  let timeout;
  const add = button("✦  OpenIUI", () => {
    note.textContent = insert();
    clearTimeout(timeout);
    timeout = setTimeout(() => (note.textContent = ""), 5200);
  });
  add.title = "将交互界面生成指令附加到问题末尾";
  const hide = button("×", () => node.remove());
  hide.title = "本页隐藏，可从扩展菜单恢复";
  row.append(add, hide);
  shadow.append(note, row);
  document.body.append(node);
}
function restore(r) {
  r.box.hidden = r.wasHidden;
  if (r.original) r.box.style.setProperty("display", r.original, r.priority);
  else r.box.style.removeProperty("display");
}
function dispose(r) {
  r.port?.close();
  r.node.remove();
  restore(r);
  records.delete(r.box);
}
function create(box) {
  const { node, shadow } = panel();
  node.dataset.openiui = "answer";
  const frame = document.createElement("iframe"),
    line = document.createElement("div"),
    tag = document.createElement("span");
  const r = {
    box,
    node,
    frame,
    tag,
    original: box.style.display,
    priority: box.style.getPropertyPriority("display"),
    wasHidden: box.hidden,
    raw: false,
    ready: false,
  };
  line.className = "line";
  tag.textContent = "OpenIUI · 正在加载";
  const toggle = button("查看原文", () => {
    r.raw = !r.raw;
    visibility();
  });
  function visibility() {
    frame.style.display = r.raw ? "none" : "block";
    toggle.textContent = r.raw ? "查看交互" : "查看原文";
    if (r.raw || !r.ready) restore(r);
    else box.style.setProperty("display", "none", "important");
  }
  line.append(tag, toggle);
  shadow.append(line, frame);
  frame.title = "OpenIUI 交互回答";
  frame.style.height = "80px";
  frame.referrerPolicy = "no-referrer";
  frame.onload = () => {
    if (!node.isConnected) return;
    r.port?.close();
    const channel = new MessageChannel();
    r.port = channel.port1;
    r.port.onmessage = ({ data }) => {
      if (!node.isConnected) return;
      if (data?.ready) {
        r.ready = true;
        visibility();
        r.update();
      }
      if (Number.isFinite(data?.height))
        frame.style.height =
          Math.min(1500, Math.max(44, Math.ceil(data.height))) + "px";
    };
    frame.contentWindow.postMessage("openiui-connect", origin, [channel.port2]);
  };
  r.update = () => {
    if (!r.ready || !r.payload) return;
    tag.textContent = r.payload.streaming ? "OpenIUI · 生成中" : "OpenIUI";
    r.port.postMessage(r.payload);
  };
  setTimeout(() => {
    if (node.isConnected && !r.ready) {
      tag.textContent = "未能加载交互，请使用扩展的本地体验页";
      frame.style.display = "none";
    }
  }, 7000);
  records.set(box, r);
  frame.src = url;
  box.before(node);
  return r;
}
function scan() {
  if (!active) return;
  const seen = new Set();
  for (const el of document.querySelectorAll(site.code)) {
    if (el.closest(skip)) continue;
    const box = el.closest(site.shell) || el;
    if (seen.has(box)) continue;
    const code =
      box.querySelector("pre code,.cm-content,.ds-code-block-content") ||
      box.querySelector("pre,code") ||
      box;
    const raw = (
      code.classList.contains("cm-content")
        ? Array.from(
            code.querySelectorAll(".cm-line"),
            (line) => line.textContent,
          ).join("\n")
        : code.textContent
    ).trim();
    const prev = records.get(box);
    if (
      prev?.text === raw &&
      prev.node.isConnected &&
      prev.node.parentElement === box.parentElement
    ) {
      seen.add(box);
      continue;
    }
    const known =
      box.closest(site.answer) ||
      /openiui/i.test(
        code.className +
          " " +
          box.className +
          " " +
          box.textContent.slice(0, 40),
      );
    if (!known && !box.closest("main,[role=main]")) continue;
    const payload = decode(raw, true);
    if (!payload) continue;
    if (
      prev &&
      (!prev.node.isConnected || prev.node.parentElement !== box.parentElement)
    )
      dispose(prev);
    const r = records.get(box) || create(box);
    seen.add(box);
    r.text = raw;
    r.payload = payload;
    r.update();
  }
  for (const r of records.values())
    if (!seen.has(r.box) || !r.box.isConnected) dispose(r);
}
function schedule() {
  if (!job && active)
    job = setTimeout(() => {
      job = null;
      scan();
    }, 160);
}
const observer = new MutationObserver(schedule);
function setEnabled(value) {
  active = value;
  if (active) {
    if (!bar?.isConnected) dock();
    observer.observe(document.body, {
      childList: true,
      characterData: true,
      subtree: true,
    });
    scan();
  } else {
    observer.disconnect();
    bar?.remove();
    for (const r of records.values()) dispose(r);
  }
}
chrome.storage.local.get(pref).then((s) => setEnabled(s[pref] !== false));
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes[pref])
    setEnabled(changes[pref].newValue !== false);
});
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (sender.id !== chrome.runtime.id) return;
  if (m.cmd === "rescan" && active) setEnabled(true);
  reply({ host, active, count: records.size, editor: !!editor() });
});
