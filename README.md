# OpenIUI 0.4.0

一个独立开发的生成式界面原型。React SDK 与 MCP Apps 共用同一套声明式协议。直接打开 Playground.html 可离线编辑、回放和导出六个示例。回放按行模拟模型输出。

## 快速体验

从 [GitHub Releases](https://github.com/k4its1t/OpenIUI/releases) 下载构建好的文件。浏览器扩展版本为 0.1.0，SDK 和 MCP 服务版本为 0.4.0。

| 入口 | 使用方式 |
|---|---|
| Playground.html | 下载后在浏览器打开，体验六个离线示例 |
| [浏览器扩展](extension/README.md) | 解压 OpenIUI-Extension 安装包，在扩展管理页加载目录 |
| [网页组件](web/README.md) | 解压 OpenIUI-Web，打开 index.html 或引用 openiui.js |
| React SDK | 在应用中安装 openiui-react 的 tgz 包 |
| MCP Apps | 使用 Node.js 22+ 启动 openiui.mjs |
| [Tabi](examples/Tabi.html) | 早期独立旅行规划原型，下载 HTML 后离线打开 |

![曲线实验室](docs/preview.png)

源码仓库不跟踪生成的运行时和页面。首次安装依赖后执行下方构建步骤。扩展适配 DeepSeek、Gemini 和 Claude 网页版，已验证模拟页面，真实登录后对话尚未完成验证。

## 通用程序块（0.4.0）

React 端按需开启 `allowPrograms={true}`，默认关闭。MCP 小程序和 Playground 已开启。选择「自由绘图」或「选座器」，打开「编辑界面 → JavaScript」，修改程序，点击「运行代码」或按 ⌘ / Ctrl + Enter。JSON 编辑器仍可编辑整个回答。两个示例的全部业务逻辑都在 examples/specs.js，均可替换成自己的代码。示例由作者编写，页面本身没有调用在线模型。

让宿主模型尝试「调用 render_ui，返回 program 块，做一个用滑块调整波长和振幅的正弦波演示。用 SVG path 画波形，标出两个波峰。」模型收到的工具描述包含编程接口。下面这个最小例子可直接粘贴到 JSON 编辑器。

```json
{
  "version": 1,
  "blocks": [{
    "type": "program",
    "id": "circle",
    "label": "圆的面积",
    "fallback": "半径增大一倍，面积变为四倍。",
    "code": "state.r??=32; if(event.id==='radius') state.r=Number(event.value); return h('div',{style:{padding:16}}, h('b',{},'面积 '+(Math.PI*state.r**2).toFixed(1)), h('svg',{viewBox:'0 0 400 160'},h('circle',{cx:200,cy:80,r:state.r,fill:'#3984e8'})),h('input',{type:'range',min:1,max:75,value:state.r,action:'radius','aria-label':'半径'}));"
  }]
}
```

### 模型编程接口

code 是同步 JavaScript 函数体。每次收到事件，函数体重新计算并返回一棵界面树。用 state 保存跨事件的数据。在宿主切换消息时使用独立的 React key。重新运行、修改代码或卸载视图都会清空沙箱状态。

| 接口 | 含义 |
|---|---|
| h(tag, props, ...children) | 构造布局或 SVG 节点。子节点可为嵌套数组、字符串或数字，忽略布尔值和空值 |
| width、dark | 容器宽度（CSS 像素）和当前深色主题标志 |
| state | 程序私有对象，首次用空值合并赋值初始化 |
| event.type | init、resize、resume、click、input、down、move、up、key、frame |
| action | 给按钮、输入框或图形设置字符串标识，通过 event.id 区分事件 |
| event.value | 输入事件中的字符串，复选框为布尔值。滑块计算前先用 Number 转换 |
| event.x、event.y | 拖动时的坐标，SVG 使用 viewBox 坐标。方向键、空格、Enter 可通过 event.key 处理 |
| frame() | 请求下一帧，下一次 frame 的 event.dt 为毫秒，最大 64。持续动画需逐帧请求，离开视口暂停 |

可组合 div、span、p、b、small、button、input、select、textarea、表格及其他基础元素。矢量层支持 svg、g、path、circle、rect、ellipse、line、polygon、polyline、text 和 tspan。使用驼峰属性名，style 支持受限的 Flex、Grid、颜色和间距等。完整白名单见 sdk/scene.js。没有任意 HTML 注入、外部图片、浏览器 DOM、网络、模块导入或宿主工具调用。程序内输入只在当前虚拟机中使用，不进入普通表单提交。若需与宿主分享表单值，使用独立的声明式控件和 submit。请勿输入敏感信息。

### 运行边界

每个程序在独立 Blob Worker 的 QuickJS WebAssembly 实例内运行。页面只将当前事件和容器信息送入虚拟机。输出经过 JSON 序列化与白名单校验，再交给 React。程序只在完整回答到达后启动，流式预览、关闭程序能力或运行失败时展示 fallback。沙箱运行错误可重新运行。MCP 服务器只传输程序文本，不执行程序。

每条回答至多两个程序，各 32,000 个 UTF-16 代码单元。单次输出最多 196,608 个代码单元、1,200 个节点、24 层嵌套。QuickJS 运行时设置 12 MiB 分配上限和 256 KiB 栈上限，每次计算约 75 ms 后请求中断。另设宿主超时终止 Worker。限额不覆盖浏览器渲染、WASM 本身或整页内存。该原型未经独立安全审计。

客户端要允许 Blob Worker 和 WebAssembly 编译。若宿主策略不允许，保留文字降级，不要放宽站点权限来绕开限制。运行时已内嵌，无需联网加载。相关实现见 [QuickJS Emscripten](https://github.com/justjake/quickjs-emscripten)。

## 在 AI 客户端使用

需要 Node.js 22 或更新版本。openiui.mjs 是独立入口，已内嵌界面和服务器依赖，无需 npm install。支持 MCP Apps 的桌面客户端可以把下面的配置合并到现有 MCP 配置，路径换成实际绝对路径。

```json
{
  "mcpServers": {
    "openiui": {
      "command": "node",
      "args": ["/absolute/path/OpenIUI/openiui.mjs"]
    }
  }
}
```

让宿主模型尝试「调用 render_ui，做一个旅行预算计算器。人数从 1 到 6，每人机票 2600 元，拖动人数时更新总价」。模型负责生成 spec，插件不需要自己的 API 密钥。也可以直接把下面的参数传给 render_ui。

```json
{"spec":{"version":1,"blocks":[
  {"type":"slider","id":"people","label":"人数","min":1,"max":6,"step":1,"initial":2},
  {"type":"metric","id":"cost","label":"机票合计","value":["*","$people",2600],"unit":" 元"}
]}}
```

服务器通过 ui://openiui/view.html 提供 MCP Apps 界面，structuredContent.spec 携带数据，content 返回初始值摘要。普通 MCP 客户端只能看到文字。点击共享按钮才会尝试将全部控件值通过 ui/update-model-context 传给宿主，它不会自动发起下一轮推理。提交需宿主支持，请不要输入密码等敏感信息。组件在 iframe 内运行，表单状态随视图卸载而丢失。

本地 Streamable HTTP 可用以下命令启动。仅绑定环回地址，端点为 http://127.0.0.1:8787/mcp，采用无会话 POST。PORT 可覆盖端口。未配置公网鉴权、HTTPS 和远程部署，云端客户端无法直接连接本机地址。

```sh
node openiui.mjs --http
```

## 接入 React

SDK 需要已有 React 18+ 应用。包尚未发布，在应用目录安装本地压缩包。

```sh
npm install /absolute/path/OpenIUI/openiui-react-0.4.0.tgz
```

```jsx
import { IntelligentUI, instructions } from '@openiui/react'

// 将 instructions 放入模型指令，流式时额外指定每行只输出一个 block。
export function Message({ messageId, textSoFar, generating, onSubmit }) {
  return <IntelligentUI key={messageId} content={textSoFar}
    streaming={generating} theme="auto"
    onChange={(values, id) => console.log(id, values)}
    onSubmit={onSubmit} />
}
```

content 可传 spec 对象、完整 JSON 字符串或累计 NDJSON 字符串。每次传入从开头到当前的全部文本。流式输出每行一个 block，无代码围栏。最后设 streaming=false 以检查未完成的行。稳定的控件 id 保留本地编辑，更换 React key 可清空状态。单个 JSON 对象也能流式传入，已闭合的块会先显示。普通文本支持加粗和行内代码，最长 4000 字符。错误时显示提示，可传 fallback 覆盖。SDK 的 onSubmit 回调参数依次为控件值对象和提交按钮 id。应用自行决定要传递哪些信息。

## 交互式回答

在 Playground 点击示例，拖动星轨时间或在折线上点选数据，也可以用左右方向键移动焦点。右上角可切换明暗模式和编辑界面。导出保存当前编辑的界面定义，复制回答则使用当前控件值。示例不连接模型。星轨按每小时约 15° 绘制，星场、地景为程序生成的示意图。

在 text 内可用 **加粗**、反引号行内代码，以及双花括号引用控件、指标或本段 bindings 中定义的表达式。相邻块使用相同 panel 标识即可组合成一个交互区域。下例无需再次调用模型即可实时更新说明。

```json
{"version":1,"blocks":[
  {"type":"starTrails","id":"time","label":"曝光时间","initial":120},
  {"type":"text","id":"note","text":"曝光 **{{time}}**，星空大约转过 **{{angle}}°**。","bindings":{"angle":["/","$time",4]}}
]}
```

在支持部分输入的 MCP Apps 宿主中，插件尝试提前展示已通过校验的控件。完整工具结果到达前禁用提交。普通 MCP 客户端仍收到初始值摘要。

## 协议 v1

每条消息包含 version 和 blocks。每个块都有唯一 id 和 type，id 用字母开头，可含数字和下划线，最长 48 位。最多 80 块、序列化长度不超过 65536 个 UTF-16 代码单元。完整类型见 sdk/index.d.ts，示例见 examples/specs.js。

| type | 字段 |
|---|---|
| heading / text | text |
| segments | label、options、initial，2 至 5 个短选项 |
| starTrails | label、initial，曝光 0 至 360 分钟，步长 5 |
| divider | 无 |
| slider | label、min、max、step、initial，可选 unit |
| input / checkbox | label、initial，分别为字符串和布尔值 |
| select | label、options、initial |
| metric | label、value，可选 unit 和 digits |
| bars / line | label、labels、values，可选 unit |
| button | label、target、value，修改前面控件的值 |
| submit | label，在 MCP 插件内统一显示共享提示 |

表达式支持数字、布尔值、字符串、以 $ 开头的前序控件引用，以及前缀数组。二元运算包括 +、-、*、/、min、max、>、=，另有 round 和 if。示例为 ["if",[">","$people",3],"团体","个人"]。普通声明式表达式不执行脚本。自定义程序只通过 program 接口执行。SDK 提供 parse、validate、evaluate、summarize 和 instructions。

## 源码构建

```sh
npm ci
npm run build
npm run extension
npm test
npm run pack:all
OPENIUI_BIN=openiui.mjs node --test tests/*.test.mjs
node tests/browser.mjs
```

最后一条生成 test-browser.html，打开后保持前台约 7 秒。motion、seats、preview、context、stream、slider 均为 true 表示动画、沙箱选座、模拟宿主部分输入、表单回传、流式完成与滑块状态保持通过。MCP 源码使用官方 SDK 和 ext-apps。构建会从 sdk/core.js 复制协议实现，修改源码后重新运行 npm run build。实际宿主是否支持 Apps 与上下文更新需分别验证。

参考 [OpenAI MCP 快速入门](https://developers.openai.com/plugins/build/app-quickstart) 和 [MCP Apps](https://modelcontextprotocol.io/extensions/apps/overview)。

## 由模型选择配色

使用 SDK 时，请将导出的 instructions 交给宿主模型，MCP 工具描述也包含同一份配色说明。模型可以依据任务和用户偏好在每个 spec 顶层生成 palette。以下为流式示例，使用完整 JSON 时将 palette 与 version、blocks 放在同一级。

```jsonl
{"palette":{"accent":"#006D65","tint":"#52DCC1","series":["#10857B","#C76426"]}}
{"id":"stats","type":"bars","label":"参与人数","labels":["上午","下午"],"values":[12,18]}
```

提供 palette 时须包含主色 accent。可选 tint 决定卡片浅染色调，series 提供 1 至 8 个图表颜色，条形图循环使用，折线图使用第一个。只接收六位十六进制颜色。渲染器根据明暗模式调整颜色以保持对比度。省略 palette 则保留原有主题。Playground 中的示例静态保存了多种配色，编辑界面 可立即预览，不会自动请求模型。
