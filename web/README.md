# OpenIUI Web

打开 index.html 可直接体验。给自己的网页接入时只需要 openiui.js，已经包含 React 和沙箱运行时。使用普通 script 标签，先加载脚本再写入数据。

```html
<script src="./openiui.js"></script>
<open-iui id="reply" theme="auto"></open-iui>
<script>
const reply = document.getElementById('reply')
reply.content = {version:1,blocks:[
  {id:'n',type:'slider',label:'数量',initial:2,min:1,max:12,step:1},
  {id:'price',type:'metric',label:'总价',unit:' 元',value:['*','$n',25]}
]}
reply.addEventListener('openiui-change',e=>console.log(e.detail))
</script>
```

- content 接受 spec 对象或 JSON 文本。MCP 的完整结果应取 structuredContent.spec。模型提示词可通过 customElements.get('open-iui').instructions 读取。
- 每条新回答建议新建元素，也可更新 message-id 并清空 content。流式响应依次调用 reply.appendChunk(text) 和 reply.finish()。传入解码后的模型文本片段，不含 SSE 帧。
- theme 可取 light、dark、auto。reset() 重置交互状态。样式通过 Shadow DOM 隔离。
- 默认关闭自定义程序。显式添加 allow-programs 属性启用 QuickJS 程序块。浏览器需支持 Blob Worker 和 WebAssembly，否则显示程序的备用说明。布尔属性以是否存在为准，关闭时移除属性。
- 添加 allow-submit 后，可监听 openiui-submit 获取声明式表单的 detail.values，网页自行决定后续操作。沙箱程序内状态不通过该事件传出。不要将模型 API 密钥放在浏览器。
- examples.js 只是演示数据。组件不调用模型、不安装浏览器扩展，也不会修改其他网站。
