import { instructions, parse } from "../sdk/core.js";
export const marker = "[OpenIUI v1]";
export const guide =
  marker +
  " 请用我提问的语言回答。请在简短说明后，输出一个标记为 openiui 的 Markdown 代码块，内容只放一个严格 JSON 对象。使用双引号，禁止注释、尾逗号和未转义换行。把 version 放在首位。请勿使用工具、文件、独立预览或 Artifact。不要输出示例本身。不要使用 submit。\n" +
  instructions
    .replace(
      " or, for streaming, one complete block per line without fences",
      "",
    )
    .replace(
      'For streaming emit {"palette":{...}} alone on the first line before blocks. ',
      "",
    );
export function decode(raw, partial = false) {
  if (typeof raw !== "string" || raw.length > 66000) return null;
  const text = raw
    .trim()
    .replace(/^```(?:json|openiui)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
  if (
    !text.startsWith("{") ||
    !/"version"\s*:\s*1\b/.test(text) ||
    !/"blocks"\s*:\s*\[/.test(text)
  )
    return null;
  try {
    const spec = parse(text);
    return spec.blocks.length ? { spec, streaming: false } : null;
  } catch {
    if (!partial) return null;
    try {
      const spec = parse(text, true);
      return spec.blocks.length ? { spec, streaming: true } : null;
    } catch {
      return null;
    }
  }
}
