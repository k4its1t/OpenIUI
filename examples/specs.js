export const examples = {
  旅行预算: {
    version: 1,
    palette: {
      accent: "#A14323",
      tint: "#F58B30",
      series: ["#C1552B", "#13796F", "#AB7721"],
    },
    blocks: [
      { id: "title", type: "heading", text: "东京旅行要花多少钱？" },
      {
        id: "days",
        type: "slider",
        label: "旅行天数",
        min: 2,
        max: 12,
        step: 1,
        initial: 5,
        unit: " 天",
      },
      {
        id: "hotel",
        type: "slider",
        label: "每晚房费",
        min: 250,
        max: 1250,
        step: 50,
        initial: 600,
        unit: " 元",
      },
      {
        id: "total",
        type: "metric",
        label: "单人预计支出",
        unit: " 元",
        value: [
          "+",
          2600,
          ["+", ["*", ["-", "$days", 1], "$hotel"], ["*", "$days", 280]],
        ],
      },
      {
        id: "cost",
        type: "bars",
        label: "费用构成",
        labels: ["往返机票", "住宿", "每日开销合计"],
        values: [2600, ["*", ["-", "$days", 1], "$hotel"], ["*", "$days", 280]],
        unit: " 元",
      },
      {
        id: "reset",
        type: "button",
        label: "恢复五天行程",
        target: "days",
        value: 5,
      },
    ],
  },
  函数绘图: {
    version: 1,
    palette: { accent: "#1D52B9", tint: "#477FF8", series: ["#1267C4"] },
    blocks: [
      { id: "title", type: "heading", text: "二次函数的形状" },
      {
        id: "hint",
        type: "text",
        text: "y = ax² + b　调整 a 和 b，观察开口方向和顶点位置。",
      },
      {
        id: "a",
        type: "slider",
        label: "系数 a",
        min: -5,
        max: 5,
        step: 0.5,
        initial: 2,
      },
      {
        id: "b",
        type: "slider",
        label: "截距 b",
        min: -10,
        max: 10,
        step: 1,
        initial: -5,
      },
      {
        id: "plot",
        type: "line",
        label: "函数采样",
        labels: Array.from({ length: 13 }, (_, i) => "x = " + (i - 6)),
        values: Array.from({ length: 13 }, (_, i) => [
          "+",
          ["*", "$a", (i - 6) ** 2],
          "$b",
        ]),
      },
      {
        id: "vertex",
        type: "metric",
        label: "开口方向",
        value: [
          "if",
          ["=", "$a", 0],
          "水平直线",
          ["if", [">", "$a", 0], "向上", "向下"],
        ],
      },
    ],
  },
  活动报名: {
    version: 1,
    palette: { accent: "#006D53", tint: "#12B985" },
    blocks: [
      { id: "title", type: "heading", text: "周末摄影工作坊" },
      { id: "name", type: "input", label: "昵称", initial: "" },
      {
        id: "session",
        type: "select",
        label: "场次",
        options: ["上午 · 街拍", "傍晚 · 夜景"],
        initial: "上午 · 街拍",
      },
      {
        id: "camera",
        type: "checkbox",
        label: "租用相机（加 80 元）",
        initial: false,
      },
      { id: "divider", type: "divider" },
      {
        id: "total",
        type: "metric",
        label: "合计",
        value: ["if", "$camera", 280, 200],
        unit: " 元",
      },
      { id: "send", type: "submit", label: "提交报名信息" },
    ],
  },
};

for (const spec of Object.values(examples)) {
  for (const b of spec.blocks) b.panel = "tool";
}
examples.旅行预算.blocks.push({
  type: "text",
  id: "explain",
  text: "按 **{{days}}**、每晚 **{{hotel}}** 计算，预计共 **{{total}}**。机票和每日开销使用示例价格。",
});
examples.函数绘图.blocks.push({
  type: "text",
  id: "explain",
  text: "当 a = {{a}} 时，图形为 **{{vertex}}**。改变 b 可以让整条曲线上下平移。",
});
examples.活动报名.blocks.find((b) => b.id === "session").type = "segments";
examples.星轨原理 = {
  version: 1,
  palette: { accent: "#225fc7", tint: "#4789ec" },
  blocks: [
    {
      id: "intro",
      type: "text",
      text: "星轨是弯的，因为**地球在自转**。在北半球，把相机固定朝向北方，长时间曝光就能拍到星星绕北天极转动的轨迹。",
    },
    { id: "time", type: "starTrails", label: "曝光时间", initial: 120 },
    {
      id: "note",
      type: "text",
      bindings: { angle: ["/", "$time", 4] },
      text: "曝光 **{{time}}**，星空大约转过 **{{angle}}°**。同样的时间里，离北天极越远的星星，画出的弧线越长。",
    },
  ],
};

// The SDK knows nothing about Bézier curves. This source is sent as data.
examples.自由绘图 = {
  version: 1,
  palette: { accent: "#3753be", tint: "#658bff" },
  blocks: [
    {
      id: "why",
      type: "text",
      text: "拖动两个橙色控制点，看看它们怎样改变**贝塞尔曲线**的弯曲方向。播放时，绿色圆点会沿着曲线移动。",
    },
    {
      type: "program",
      id: "curve",
      label: "三次贝塞尔曲线",
      fallback: "曲线连接两个固定端点。两端切线分别由相邻的控制点决定。",
      code: `const e=event;
const reset=()=>Object.assign(state,{b:[150,32],c:[420,254],t:.42,play:false,guide:true,drag:null});
if(!state.b || e.id==='reset')reset();
if(e.id==='play')state.play=!state.play;
if(e.id==='guide')state.guide=!state.guide;
const {b,c}=state,a=[48,220],d=[552,60];
const dist=p=>Math.hypot(e.x-p[0],e.y-p[1]);
if(e.type==='down')state.drag=dist(b)<dist(c)?'b':'c';
if(e.type==='up')state.drag=null;
if(state.drag && ['down','move'].includes(e.type)){
 const p=state[state.drag];
 p[0]=Math.round(Math.min(580,Math.max(20,e.x)));
 p[1]=Math.round(Math.min(260,Math.max(20,e.y)));
}
if(e.type==='key'){
 const p=e.id==='c'?c:b;
 p[0]=Math.max(20,Math.min(580,p[0]+5*((e.key==='ArrowRight')-(e.key==='ArrowLeft'))));
 p[1]=Math.max(20,Math.min(260,p[1]+5*((e.key==='ArrowDown')-(e.key==='ArrowUp'))));
}
if(e.id==='seek'){state.t=+e.value/100;state.play=false}
if(state.play){
 if(e.type==='frame')state.t=(state.t+e.dt/5000)%1;
 frame();
}
const t=state.t,blue=dark?'#8db4ff':'#3d58cb',ink=dark?'#edf1ff':'#18234a',gray=dark?'#535774':'#bbc6e6';
const mix=(p,q)=>p.map((v,i)=>v*(1-t)+q[i]*t);
const u=mix(a,b),v=mix(b,c),w=mix(c,d),l=mix(u,v),r=mix(v,w),p=mix(l,r);
const dot=(p,r,fill,action)=>h('circle',{cx:p[0],cy:p[1],r,fill,stroke:dark?'#15182b':'#fff',strokeWidth:2,action});
const line=(ps,color)=>h('polyline',{points:ps.join(' '),stroke:color,strokeWidth:1.6,fill:'none',strokeDasharray:'5 5'});
const btn=(action,title,active)=>h('button',{action,style:{background:active?blue:dark?'#333954':'#e6ecfc',color:active?'#fff':ink,fontSize:13}},title);
return h('div',{style:{background:dark?'#1e2238':'#f6f8ff',padding:width<500?12:20,color:ink}},
 h('div',{style:{display:'flex',justifyContent:'space-between',alignItems:'center'}},
 h('b',{},'曲线实验室'),h('code',{},'t = '+t.toFixed(2))),
 h('svg',{viewBox:'0 0 600 280',action:'plane','aria-label':'拖动控制点或使用方向键'},
 h('rect',{width:600,height:280,fill:'transparent'}),
 Array.from({length:21},(_,i)=>h('line',{x1:i*30,x2:i*30,y1:0,y2:280,stroke:gray,opacity:.34})),
 Array.from({length:10},(_,i)=>h('line',{y1:i*30,y2:i*30,x1:0,x2:600,stroke:gray,opacity:.34})),
 state.guide && line([a,b,c,d],gray),
 state.guide && line([u,v,w],'#efa450'),
 state.guide && line([l,r],'#16ae90'),
 h('path',{d:'M'+a+' C'+b+' '+c+' '+d,fill:'none',stroke:blue,strokeWidth:4,strokeLinecap:'round'}),
 dot(a,6,ink),dot(d,6,ink),
 dot(b,11,'#ed762b','b'),dot(c,11,'#ed762b','c'),
 state.guide && [u,v,w,l,r].map(q=>dot(q,4,ink)),
 dot(p,9,'#0faf83')),
 h('div',{style:{display:'flex',gap:7,alignItems:'center',flexWrap:'wrap'}},
 btn('play',state.play?'暂停':'播放',true),btn('guide',state.guide?'隐藏辅助线':'显示辅助线'),btn('reset','重置'),
 h('input',{action:'seek',type:'range',min:0,max:100,value:Math.round(t*100),'aria-label':'曲线进度',style:{flex:'1 1 120px',minWidth:70}})))`,
    },
    {
      id: "tip",
      type: "text",
      text: "打开辅助线后，可以看到每一层线段都按同一个比例 t 取点。重复三次，最后得到的点就落在曲线上。",
    },
  ],
};
examples.选座器 = {
  version: 1,
  blocks: [
    {
      id: "start",
      type: "text",
      text: "点选座位，试试在不同票价区组合座位。选中的座位会显示在清单里，费用按座位所在的区域计算。",
    },
    {
      id: "hall",
      type: "program",
      label: "剧场选座 · 模拟票价",
      fallback:
        "前两排每座 180 元，中间两排 120 元，后两排 80 元。仅演示选座，无法实际购票。",
      code: `const picked=state.seats??=[];
const booked=[1,2,6,15,16,21,23,25,28,33,34,40,46,48,52,59,60,65];
if(event.type==='click'){
 if(event.id==='clear')picked.length=0;
 else{
 const i=Number(event.id),at=picked.indexOf(i);
 if(at<0)picked.push(i);
 else picked.splice(at,1);
 }
}
const prices=[180,120,80];
const zone=i=>Math.floor(i/24);
const name=i=>'ABCDEF'[Math.floor(i/12)]+(i%12+1);
const colors=dark?['#ffb05a','#92bbff','#c49aff']:['#ee993a','#5284cf','#a576de'];
const ink=dark?'#f4f4f4':'#252629';
const row={display:'flex',alignItems:'center',gap:6,flexWrap:'wrap'};
const seat=i=>{
 const used=booked.includes(i),on=picked.includes(i);
 return h('button',{action:String(i),disabled:used,'aria-label':name(i)+(used?' 已售':on?' 已选':' 可选'),style:{padding:0,borderRadius:6,marginLeft:i%12===6?10:0,height:width<460?22:32,flex:1,fontSize:12,background:used?'#adb2bb':on?'#06816a':colors[zone(i)],color:'#ffffff'}},on?'✓':'');
};
return h('div',{style:{padding:width<460?12:22,color:ink}},
 h('div',{style:{...row,justifyContent:'center'}},prices.map((p,i)=>h('span',{style:{fontSize:12}},h('b',{style:{color:colors[i]}},'● '),'¥'+p+'　')),h('small',{},'灰色已售')),
 h('div',{style:{textAlign:'center',borderRadius:10,background:dark?'#303341':'#eff0f3',margin:'16px 15% 20px',padding:6,fontSize:12}},'舞　台'),
 Array.from({length:6},(_,i)=>h('div',{style:{...row,flexWrap:'nowrap',marginBottom:6,gap:width<460?3:7}},
 h('small',{style:{width:12}},'ABCDEF'[i]),Array.from({length:12},(_,j)=>seat(i*12+j)))),
 h('div',{style:{...row,justifyContent:'space-between',marginTop:20}},
 h('b',{},picked.length+' 座　¥'+picked.reduce((a,i)=>a+prices[zone(i)],0)),
 h('button',{action:'clear',disabled:!picked.length},'清空选择')),
 h('p',{style:{fontSize:13,marginTop:8}},picked.length?picked.map(name).join(' · '):'尚未选座'))`,
    },
  ],
};
