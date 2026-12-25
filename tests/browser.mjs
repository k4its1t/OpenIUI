import { readFileSync, writeFileSync } from "node:fs";
import { examples } from "../examples/specs.js";
const html = (path) =>
  JSON.stringify(readFileSync(path, "utf8")).replaceAll("<", "\\u003c");
writeFileSync(
  process.argv[2] || "test-browser.html",
  `<!doctype html><meta charset="utf-8"><pre id="result">Waiting</pre><iframe id="demo" width="800" height="700"></iframe><iframe id="app" width="440" height="700"></iframe>
<script>
let seats=false,motion=false,preview=false,context=false,stream=false,slider=false
function report(){result.textContent=JSON.stringify({motion,seats,preview,context,stream,slider})}
const spec=${JSON.stringify(examples["活动报名"])}
window.onmessage=e=>{
if(e.source!==app.contentWindow)return
const {method,id,params}=e.data
function send(o){e.source.postMessage({jsonrpc:'2.0',...o},'*')}
if(method==='ui/initialize')send({id,result:{protocolVersion:params.protocolVersion,hostInfo:{name:'test',version:'1'},hostCapabilities:{updateModelContext:{text:{}}},hostContext:{theme:'light'}}})
if(method==='ui/notifications/initialized'){
send({method:'ui/notifications/tool-input-partial',params:{arguments:{spec:{...spec,blocks:spec.blocks.slice(0,4)}}}})
setTimeout(()=>{
const d=app.contentDocument
const box=d.querySelector('input[type=checkbox]')
preview=!!box
box?.click()
setTimeout(()=>{
send({method:'ui/notifications/tool-result',params:{structuredContent:{spec},content:[{type:'text',text:'form'}]}})
setTimeout(()=>d.querySelector('button[type=button]:not([aria-pressed])').click(),300)
},150)
},350)}
if(method==='ui/update-model-context'){context=JSON.parse(params.content[0].text).formValues.camera===true;send({id,result:{}});report()
send({method:'ui/notifications/tool-result',params:{structuredContent:{spec:${JSON.stringify(examples["选座器"])}},content:[{type:'text',text:'seats'}]}})
setTimeout(()=>{const d=app.contentDocument;d.querySelector('.oi-program button')?.click()
setTimeout(()=>{seats=d.body.innerText.includes('1 座')&&d.body.innerText.includes('¥180');report()},300)},750)}
}
demo.onload=()=>setTimeout(()=>{
const d=demo.contentDocument
d.querySelector('.oi-program button')?.click()
setTimeout(()=>{motion=d.querySelector('.oi-program code')?.textContent!=='t = 0.42'&&!!d.querySelector('.oi-program svg path');d.querySelectorAll('nav button')[2].click();setTimeout(()=>d.querySelector('.run').click(),100)
setTimeout(()=>{const input=d.querySelector('input');Object.getOwnPropertyDescriptor(d.defaultView.HTMLInputElement.prototype,'value').set.call(input,'8');input.dispatchEvent(new d.defaultView.Event('input',{bubbles:true}))},1450)
setTimeout(()=>{stream=!!d.querySelector('.oiui button');slider=d.querySelector('strong')?.textContent==='9,040 元';report()},5000)
},400)
},750)

demo.srcdoc=${html("Playground.html")}
app.srcdoc=${html("mcp/widget.html")}
</script>`,
);
