# OpenIUI 浏览器扩展 0.1.0

本地开发预览版，基于 OpenIUI SDK 0.4.0。适配 chat.deepseek.com、gemini.google.com 和 claude.ai。没有发布到扩展商店，也不需要 API 密钥。

## 安装

1. 使用已解压的 OpenIUI-Extension 文件夹，或将安装包解压并保留目录。
2. 在 Chrome 打开 `chrome://extensions`，在 Edge 打开 `edge://extensions`。开启开发者模式，点击“加载已解压的扩展程序”，选择含 manifest.json 的目录。不要选择源码目录。
3. 刷新已打开的 AI 对话页。首次使用也可以从扩展图标打开“本地体验页”，无需登录即可检查图表及沙箱程序。

## 生成交互回答

在对话框中先写问题，例如“做一个交互式旅行预算计算器，让我调整人数、天数和酒店房价，显示总价与分项条形图”。点右下角 OpenIUI，检查草稿，再手动发送。试试“做一条能拖动两个控制点的三次贝塞尔曲线，使用 program 块，显示辅助线”。

浮钮会把约 3100 字符的协议说明添加在当前问题后，发送后这些文字也会进入聊天记录并占用上下文。扩展不会自动发送，也不影响未附加指令的提问。站点可能保存草稿。只有回答中包含符合协议的 JSON 代码块时，扩展才会原位渲染。普通文本不会自动转成图表。若模型已熟悉协议，后续可以直接要求它继续用 OpenIUI 格式。

- 点“查看原文”可切换回模型输出，点“查看交互”恢复。未识别输入框时可用扩展菜单“复制生成指令”，在自己的问题末尾粘贴。
- 找不到浮钮时，打开扩展菜单，确认当前网站已启用，再点“重新扫描 · 显示浮钮”。切换站点开关会重置当前交互状态。
- 若页面结构改变、平台展示独立预览或代码块不完整，复制 JSON 到扩展的“本地体验页”手动预览。若 JSON 无效，要求模型只修复 JSON，返回一个带 version 和 blocks 的对象。
- 自定义程序只在点“运行交互”后进入内置 QuickJS Worker，点“停止运行”可结束程序。该沙箱未经独立安全审计。请勿在模型生成的界面中输入凭据或敏感信息。扩展不向聊天回传表单。
- 浏览器需要授予三个域名的页面访问权限。扩展在本机读取候选代码块，点浮钮时读取和修改当前草稿。仅站点开关写入扩展本地存储。不会调用外部模型、上传聊天记录或读写 Cookie。

## 验证范围

Chrome for Testing 159 在独立配置中加载扩展，通过三个模拟站点的编辑器、流式内容、滑块状态、原文切换、运行选座程序、关闭和重启站点功能测试。公开网页检查识别到 Gemini 编辑器。DeepSeek 显示登录页，Claude 显示访问验证页。没有向任何平台发送消息，没有完成登录后模型生成测试。Edge 未实机测试。网站界面更新可能需要修改 sites.js。

## 源码构建

在源码包的 OpenIUI 目录使用 Node.js 22+，执行 npm ci 和 npm run extension。构建输出为同级的 OpenIUI-Extension。指定 CHROME_BIN 为 Chrome for Testing 可执行文件的绝对路径后，可执行 npm run test:extension。测试使用临时浏览器配置，站点文档均由本地测试样本提供。

[Chrome 安装说明](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world) · [Edge 安装说明](https://learn.microsoft.com/en-us/microsoft-edge/extensions/getting-started/extension-sideloading)
