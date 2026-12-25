import { guide } from "./protocol.js";
import { sites } from "./sites.js";
const $ = (id) => document.getElementById(id);
let tab;
async function check(cmd) {
  try {
    const info = await chrome.tabs.sendMessage(tab.id, { cmd });
    $("site").textContent = sites[info.host].name;
    $("enabled").disabled = false;
    $("enabled").checked = info.active;
    $("scan").disabled = !info.active;
    $("status").textContent = info.active
      ? (info.editor ? "已识别输入框" : "暂未发现输入框，可手动粘贴指令") +
        " · " +
        info.count +
        " 个交互回答"
      : "已暂停当前网站。";
    $("enabled").onchange = async () => {
      await chrome.storage.local.set({
        ["enabled:" + info.host]: $("enabled").checked,
      });
      setTimeout(() => check("status"), 100);
    };
  } catch {
    $("status").textContent =
      "请在 DeepSeek、Gemini 或 Claude 聊天页使用。安装或更新后请先刷新页面。";
  }
}
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(guide);
    $("copy").textContent = "已复制 · 粘贴到问题末尾";
  } catch {
    $("copy").textContent = "复制失败，请使用页面浮钮";
  }
};
$("scan").onclick = () => check("rescan");
$("demo").onclick = () =>
  chrome.tabs.create({ url: chrome.runtime.getURL("demo.html") });
chrome.tabs.query({ active: true, currentWindow: true }).then(([t]) => {
  tab = t;
  check("status");
});
