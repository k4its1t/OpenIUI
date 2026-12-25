# OpenIUI

把 AI 回答变成可以直接操作的图表、表单和小工具。模型生成界面描述，OpenIUI 在浏览器里绘制界面、处理交互。拖动滑块、调整曲线或重新选座时，无需再次调用模型。

**[下载离线演示](https://github.com/k4its1t/OpenIUI/releases/download/v0.4.0/Playground.html)** · [安装浏览器扩展](#浏览器扩展) · [接入 MCP](#mcp-apps) · [开发指南](docs/guide.md) · [全部发行文件](https://github.com/k4its1t/OpenIUI/releases/tag/v0.4.0)

## 演示效果

![在 Playground 中拖动橙色控制点改变贝塞尔曲线，然后在剧场选座器中增减座位并查看实时票价](docs/demo.gif)

这段动图录自 **Playground v0.4.0**。前半段拖动控制点，再播放曲线动画。后半段选中三个座位，再取消其中一个，合计从 480 元变为 300 元。

下载上方的 `Playground.html`，用桌面浏览器打开即可体验六个示例。无需安装依赖、登录或填写 API 密钥。示例使用本地数据，「流式回放」模拟模型逐步返回内容。

| 想试什么 | 在 Playground 中操作 |
| --- | --- |
| 看图形和文字一起变化 | 打开「星轨原理」，把曝光从 2 小时改成 4 小时，观察星轨变长，正文中的角度从 30° 变为 60° |
| 测试流式交互 | 打开「旅行预算」，点击「流式回放」，滑块出现后立刻调整天数，后续图表会沿用新值 |
| 修改生成的程序 | 打开「自由绘图」或「选座器」，点击「编辑界面 → JavaScript」，修改代码后点「运行代码」 |

## 安装教程

只需选择一种接入方式。使用聊天网站选[浏览器扩展](#浏览器扩展)，桌面 AI 客户端选 [MCP Apps](#mcp-apps)，开发自己的应用选[普通网页](#普通网页)或 [React](#react)。

### 浏览器扩展

适配 [DeepSeek](https://chat.deepseek.com/)、[Gemini](https://gemini.google.com/app) 和 [Claude](https://claude.ai/new) 网页版。当前为本地加载的开发预览版。

1. 下载 [OpenIUI-Extension-0.1.0.zip](https://github.com/k4its1t/OpenIUI/releases/download/v0.4.0/OpenIUI-Extension-0.1.0.zip)，解压到准备长期保留的目录。
2. 在 Chrome 地址栏输入 `chrome://extensions`，或在 Edge 输入 `edge://extensions`，打开「开发者模式」。
3. 点击「加载已解压的扩展程序」，选择直接包含 `manifest.json` 的 **OpenIUI-Extension** 文件夹。GitHub 自动生成的 Source code 压缩包需要先构建。
4. 点击工具栏中的 OpenIUI 图标，选择「打开本地体验页」。选中「自由绘图」并点击「运行交互」，试着拖动橙色控制点。
5. 刷新聊天网页，先在输入框中写下问题，再点页面右下角的 **✦ OpenIUI**。检查追加的生成指令后，手动发送。

可以用这个问题开始：

> 帮我做一个旅行预算计算器。人数从 1 到 6，每人往返机票 2600 元，住宿每晚 600 元。让我调整人数和天数，用条形图展示各项费用。

扩展识别回答中的 OpenIUI JSON 代码块，原位显示交互界面。点击「查看原文」可切换回代码。自定义程序要点击「运行交互」才会启动。扩展不会代发消息，追加的指令会随问题一起发送并占用上下文。

**验证范围** — Chrome for Testing 通过了三个模拟站点的交互测试。尚未完成真实账号登录后的端到端验证或 Edge 实机验证。页面改版时可用扩展菜单复制指令，或将返回的 JSON 粘贴到本地体验页。[权限与故障排查](extension/README.md)

### MCP Apps

1. 安装 Node.js 22 或更新版本，用 `node --version` 检查版本。下载独立服务 [openiui.mjs](https://github.com/k4its1t/OpenIUI/releases/download/v0.4.0/openiui.mjs)，无需额外安装 npm 依赖。
2. 在支持本地 stdio 的客户端中添加服务。下例适用于使用 `mcpServers` 的客户端。将 `args` 改为下载文件的**绝对路径**，并合并到已有配置中。
3. 重启或重新连接客户端，检查工具列表里是否出现 `render_ui`。

```json
{
  "mcpServers": {
    "openiui": {
      "command": "node",
      "args": ["/absolute/path/openiui.mjs"]
    }
  }
}
```

试着要求模型「调用 render_ui，做一个带人数滑块的机票总价计算器」。支持 **MCP Apps** 的宿主可以嵌入界面，仅支持基础 MCP 的客户端可以读到文字摘要。[工具参数与本地 HTTP 模式](docs/guide.md#在-ai-客户端使用)

### 普通网页

下载并解压 [OpenIUI-Web.zip](https://github.com/k4its1t/OpenIUI/releases/download/v0.4.0/OpenIUI-Web.zip)，打开 `web/index.html` 试用。接入已有网页时，将 `openiui.js` 和下面的 HTML 文件放在同一目录。

```html
<!doctype html>
<meta charset="utf-8">
<script src="./openiui.js"></script>
<open-iui id="answer"></open-iui>
<script>
  document.getElementById("answer").content = {
    version: 1,
    blocks: [
      { id: "n", type: "slider", label: "人数", min: 1, max: 6, step: 1, initial: 2 },
      { id: "cost", type: "metric", label: "机票合计", value: ["*", "$n", 2600], unit: " 元" }
    ]
  }
</script>
```

将人数从 2 调到 3，合计应从 5,200 元变成 7,800 元。[流式输入与网页事件](web/README.md)

### React

在已有的 React 18+ 项目中安装发行包。包尚未发布到 npm 注册表。

```sh
npm install https://github.com/k4its1t/OpenIUI/releases/download/v0.4.0/openiui-react-0.4.0.tgz
```

```jsx
import { IntelligentUI } from "@openiui/react"

export default function Answer() {
  return <IntelligentUI content={{
    version: 1,
    blocks: [
      { id: "hours", type: "slider", label: "曝光时间", min: 1, max: 6, step: 1, initial: 2, unit: " 小时" },
      { id: "angle", type: "metric", label: "星空转角约", value: ["*", "$hours", 15], unit: "°" }
    ]
  }} />
}
```

接入模型时，将包导出的 `instructions` 加入模型指令，把返回的界面描述传给 `content`。流式生成期间传入累计文本并设置 `streaming={true}`，完成后改为 `false`。[状态保持、组件协议与配色](docs/guide.md#接入-react)

## 自定义程序与安全边界

普通组件由声明式 JSON 驱动。需要自定义绘图、动画或交互逻辑时，模型可生成 `program` 块。程序在独立 Worker 的 QuickJS 实例内运行，输出经过校验后交给 React 渲染。

React 和网页组件默认关闭自定义程序，分别通过 `allowPrograms` 和 `allow-programs` 开启。Playground 与 MCP 视图默认启用。沙箱未经独立安全审计，请勿在生成的界面中输入密码、密钥或其他敏感信息。[可用接口与资源限制](docs/guide.md#运行边界)

## 从源码构建

需要 Git 和 Node.js 22+。源码仓库不跟踪生成的页面与运行时。

```sh
git clone https://github.com/k4its1t/OpenIUI.git
cd OpenIUI
npm ci
npm run build
npm test
npm run extension
```

构建后打开项目根目录的 `Playground.html`。扩展输出到项目的**同级目录** `../OpenIUI-Extension`。设置 `CHROME_BIN` 为 Chrome for Testing 可执行文件的绝对路径后，可运行 `npm run test:extension`。

[开发指南](docs/guide.md) · [示例源码](examples/specs.js) · [TypeScript 类型](sdk/index.d.ts) · [发行文件校验值](https://github.com/k4its1t/OpenIUI/releases/download/v0.4.0/SHA256SUMS.txt)
