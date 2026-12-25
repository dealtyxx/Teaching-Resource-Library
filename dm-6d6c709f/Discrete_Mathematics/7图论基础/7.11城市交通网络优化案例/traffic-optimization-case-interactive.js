(function () {
  "use strict";

  if (window.SECTION_META) {
    window.SECTION_META.ideology = { title: "", text: "", dims: [], quote: "" };
  }

  const controls = document.getElementById("controls");
  const canvas = document.getElementById("graphCanvas");
  const vizText = document.getElementById("vizText");
  const formulaText = document.getElementById("formulaText");
  const resultValue = document.getElementById("resultValue");
  const resultExtra = document.getElementById("resultExtra");
  if (!controls || !canvas || !vizText) return;

  const R = window.TrafficRoute;
  const ctx = canvas.getContext("2d");
  const isExtend = location.pathname.includes("extend");
  const rows = 5;
  const cols = 6;
  const views = {
    original: { name: "综合路网", formula: "G1 ∪ G2", hint: "显示全部自行车道、汽车道和共用冲突路段。" },
    intersection: { name: "共用冲突", formula: "G1 ∩ G2", hint: "只看两套网络同时占用的路段，适合排查瓶颈。" },
    bike: { name: "慢行专用", formula: "G1 - G2", hint: "只看自行车/步行优先通道。" },
    car: { name: "机动车专用", formula: "G2 - G1", hint: "只看机动车主干通道。" },
    potential: { name: "潜在改造", formula: "~(G1 ∪ G2)", hint: "只在相邻路口之间的 49 条候选路段中取补，得到还没有利用的路段。" }
  };

  let nodes = [];
  let allEdges = [];
  let state = null;
  let timer = null;
  let hoverEdge = null;
  let scanIndex = -1;
  const modes = { both: "两种都可 · G1 ∪ G2", bike: "骑行 · G1", car: "驾车 · G2" };
  const place = id => { const n = nodes.find(x => x.id === id); return "(" + (n.r + 1) + "," + (n.c + 1) + ")"; };
  const roadName = edge => place(edge.u) + " — " + place(edge.v);

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, ch => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[ch]));
  }
  function edgeId(a, b) { return [a, b].sort().join("-"); }
  function injectStyle() {
    if (document.getElementById("traffic-case-interactive-style")) return;
    const style = document.createElement("style");
    style.id = "traffic-case-interactive-style";
    style.textContent = `
.traffic-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.traffic-action{min-height:42px;border:1px solid rgba(116,55,31,.18);border-radius:8px;background:rgba(255,250,242,.92);color:#4e362d;font-weight:800;cursor:pointer;transition:transform .15s ease,box-shadow .15s ease}
.traffic-action:hover{transform:translateY(-1px);box-shadow:0 8px 18px rgba(116,55,31,.14)}
.traffic-action.primary{border-color:#b8321a;background:#b8321a;color:#fff}
.traffic-action:focus-visible,[data-traffic-case]:focus-visible{outline:3px solid #2f5f9f;outline-offset:2px}
#resultValue .truth-chip{width:auto;min-width:76px;padding:0 14px;white-space:nowrap}
.side-panel .eyebrow{color:#a52c15}
html body .app-container h1{color:#b8321a!important}
.traffic-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:8px 0}
.traffic-pair label{display:block;margin:0;font-size:13px}
.traffic-pair select{margin-top:4px}
.traffic-route{margin-top:10px;padding:10px 12px;border-left:4px solid #b8321a;background:rgba(255,247,237,.95);line-height:1.8}
.traffic-action.warn{border-color:rgba(47,95,159,.3);background:rgba(47,95,159,.1);color:#23436e}
.traffic-metrics{width:100%;margin-top:10px;border-collapse:collapse;font-size:.92rem}
.traffic-metrics td{border-bottom:1px dashed rgba(116,55,31,.16);padding:6px 4px}
.traffic-metrics td:last-child{text-align:right;font-family:"JetBrains Mono",Consolas,monospace;color:#a52c15;font-weight:800}
.traffic-view-chip{display:inline-flex;align-items:center;border-radius:999px;padding:4px 9px;margin:0 5px 5px 0;background:rgba(47,95,159,.09);color:#23436e;font-weight:800}
@media (min-width:1100px){body .app-container>main.glass-pane.visualizer-stage>.logic-board{grid-template-rows:minmax(380px,46vh) auto!important}body .app-container>main.glass-pane.visualizer-stage>.logic-board>.graph-canvas{min-height:380px!important}}
@media (max-width:920px){body .logic-board{grid-template-rows:360px auto!important}body .graph-canvas{min-height:340px!important}}
`;
    document.head.appendChild(style);
  }
  function initNetwork() {
    nodes = [];
    allEdges = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        nodes.push({ id: `n${r}_${c}`, r, c, name: `${r + 1}-${c + 1}` });
      }
    }
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const u = `n${r}_${c}`;
        if (c < cols - 1) allEdges.push({ u, v: `n${r}_${c + 1}`, id: edgeId(u, `n${r}_${c + 1}`), dir: "h" });
        if (r < rows - 1) allEdges.push({ u, v: `n${r + 1}_${c}`, id: edgeId(u, `n${r + 1}_${c}`), dir: "v" });
      }
    }
  }
  function makeSets() {
    const bike = new Set();
    const car = new Set();
    [
      ["n0_0", "n0_1"], ["n0_1", "n0_2"], ["n0_2", "n0_3"],
      ["n2_0", "n2_1"], ["n2_1", "n2_2"], ["n2_2", "n2_3"], ["n2_3", "n2_4"], ["n2_4", "n2_5"],
      ["n0_2", "n1_2"], ["n1_2", "n2_2"], ["n2_2", "n3_2"], ["n3_2", "n4_2"],
      ["n0_4", "n1_4"], ["n1_4", "n2_4"]
    ].forEach(pair => bike.add(edgeId(pair[0], pair[1])));
    [
      ["n4_0", "n4_1"], ["n4_1", "n4_2"], ["n4_2", "n4_3"], ["n4_3", "n4_4"], ["n4_4", "n4_5"],
      ["n2_0", "n2_1"], ["n2_1", "n2_2"], ["n2_2", "n2_3"], ["n2_3", "n2_4"], ["n2_4", "n2_5"],
      ["n0_0", "n1_0"], ["n1_0", "n2_0"], ["n2_0", "n3_0"], ["n3_0", "n4_0"],
      ["n0_5", "n1_5"], ["n1_5", "n2_5"], ["n2_5", "n3_5"], ["n3_5", "n4_5"]
    ].forEach(pair => car.add(edgeId(pair[0], pair[1])));
    if (isExtend) {
      bike.add(edgeId("n1_1", "n1_2"));
      bike.add(edgeId("n1_1", "n2_1"));
      car.add(edgeId("n1_3", "n1_4"));
      car.add(edgeId("n1_3", "n2_3"));
    }
    return { bike, car };
  }
  function edgeType(edge, s) {
    const b = s.bike.has(edge.id);
    const c = s.car.has(edge.id);
    if (b && c) return "shared";
    if (b) return "bike";
    if (c) return "car";
    return "potential";
  }
  function makeState() {
    const sets = makeSets();
    return {
      view: document.getElementById("trafficView")?.value || "original",
      pressure: Number(document.getElementById("trafficPressure")?.value || (isExtend ? 4 : 3)),
      coordinated: !!document.getElementById("trafficCoordinate")?.checked,
      bike: sets.bike,
      car: sets.car,
      mode: "both",
      start: "n0_0",
      end: "n4_5",
      road: allEdges[0].id,
      closed: new Set(),
      last: "已载入城市交通路网。切换视图观察集合运算结果，再选起点和终点求最短路线。"
    };
  }
  // 带权路网：能走的路段配上用时；open 为真时去掉已封闭的路段
  function weighted(s, open) {
    return R.usable(allEdges, s.bike, s.car, s.mode)
      .filter(e => !open || !s.closed.has(e.id))
      .map(e => ({ ...e, w: edgeCost(e, s) }));
  }
  function route(s, open = true) {
    return R.shortestRoute(weighted(s, open), s.start, s.end);
  }
  function resetState() {
    stopAuto();
    scanIndex = -1;
    state = makeState();
  }
  function ensureState() {
    const view = document.getElementById("trafficView")?.value || "original";
    const pressure = Number(document.getElementById("trafficPressure")?.value || (isExtend ? 4 : 3));
    const coordinated = !!document.getElementById("trafficCoordinate")?.checked;
    if (!state || state.view !== view || state.pressure !== pressure || state.coordinated !== coordinated) {
      state = { ...(state || makeState()), view, pressure, coordinated };
      state.last = "参数已更新，路段用时和最短路线已重算。";
    }
    return state;
  }
  function stopAuto() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }
  function metrics(s) {
    let bike = 0, car = 0, shared = 0, potential = 0, visible = 0, load = 0;
    allEdges.forEach(edge => {
      const type = edgeType(edge, s);
      if (type === "bike") bike++;
      if (type === "car") car++;
      if (type === "shared") shared++;
      if (type === "potential") potential++;
      if (isVisible(edge, s)) visible++;
      load += edgeCost(edge, s);
    });
    return {
      bike,
      car,
      shared,
      potential,
      visible,
      avg: (load / allEdges.length).toFixed(1)
    };
  }
  function edgeCost(edge, s) {
    return R.roadTime(edge, edgeType(edge, s), s.pressure, s.coordinated);
  }
  function isVisible(edge, s) {
    const type = edgeType(edge, s);
    if (s.view === "original") return type !== "potential";
    if (s.view === "intersection") return type === "shared";
    if (s.view === "bike") return type === "bike";
    if (s.view === "car") return type === "car";
    if (s.view === "potential") return type === "potential";
    return true;
  }
  function cycleEdge(edge) {
    const s = ensureState();
    const type = edgeType(edge, s);
    if (type === "potential") s.bike.add(edge.id);
    if (type === "bike") { s.bike.delete(edge.id); s.car.add(edge.id); }
    if (type === "car") s.bike.add(edge.id);
    if (type === "shared") { s.bike.delete(edge.id); s.car.delete(edge.id); }
    s.last = `已调整路段 ${roadName(edge)}：${typeName(edgeType(edge, s))}。`;
    render();
  }
  function optimizeConflicts() {
    const s = ensureState();
    const changed = allEdges.filter(edge => edgeType(edge, s) === "shared").slice(0, isExtend ? 4 : 2);
    changed.forEach(edge => (edge.dir === "h" ? s.bike : s.car).delete(edge.id));
    const left = allEdges.filter(edge => edgeType(edge, s) === "shared").length;
    s.last = changed.length
      ? `已分流 ${changed.length} 条共用冲突路段：${changed.map(edge => roadName(edge) + " 改为" + typeName(edgeType(edge, s))).join("，")}。还剩 ${left} 条共用冲突，路段用时已重算。`
      : "当前没有需要分流的共用冲突路段。";
    render();
  }
  function scanStep() {
    const s = ensureState();
    scanIndex = (scanIndex + 1) % allEdges.length;
    const edge = allEdges[scanIndex];
    const type = edgeType(edge, s);
    s.last = `巡检路段 ${roadName(edge)}：${typeName(type)}，${type === "potential" ? "建成后" : ""}用时 ${edgeCost(edge, s)} 分钟。`;
    render();
  }
  function toggleAuto() {
    if (timer) {
      stopAuto();
      render();
      return;
    }
    scanStep();
    timer = setInterval(scanStep, 650);
    render();
  }
  function typeName(type) {
    return ({ bike: "慢行专用", car: "机动车专用", shared: "共用冲突", potential: "潜在改造" })[type] || type;
  }
  function typeColor(type) {
    return ({ bike: "#2f9e62", car: "#2563eb", shared: "#f97316", potential: "#cbd5e1" })[type] || "#94a3b8";
  }
  function canvasSize() {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(280, rect.width);
    const height = Math.max(360, rect.height);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w: width, h: height };
  }
  function nodePosition(n, w, h) {
    const padX = Math.max(34, w * 0.08);
    const top = w < 560 ? 138 : 108;
    return {
      x: padX + n.c * (w - padX * 2) / (cols - 1),
      y: top + n.r * (h - top - 40) / (rows - 1)
    };
  }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
  function draw() {
    const s = ensureState();
    const { w, h } = canvasSize();
    const pos = new Map(nodes.map(n => [n.id, nodePosition(n, w, h)]));
    const best = route(s);
    const onRoute = new Set(best.roads.map(e => e.id));
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.fillStyle = "rgba(255,250,242,0.56)";
    roundRect(12, 12, w - 24, h - 24, 12);
    ctx.fill();
    ctx.strokeStyle = "rgba(116,55,31,0.12)";
    ctx.stroke();
    ctx.fillStyle = "#7c2d12";
    ctx.font = "800 18px 'Noto Serif SC', 'Microsoft YaHei', serif";
    ctx.textAlign = "left";
    ctx.fillText(isExtend ? "智慧交通改道推演" : "城市路网集合建模", 28, 42);
    ctx.fillStyle = "#6b4a38";
    ctx.font = "13px 'Noto Serif SC', 'Microsoft YaHei', serif";
    const guide = ["绿色=慢行，蓝色=机动车，橙色=共用冲突", "灰色=潜在改造，黑边=最短路线，数字=分钟"];
    (w < 560 ? guide : [guide.join("，")]).forEach((line, i) => ctx.fillText(line, 28, 64 + i * 19));

    // 最短路线画成黑边，路段本身的颜色仍然看得见
    ctx.save();
    ctx.strokeStyle = "#2c1810";
    ctx.lineWidth = 12;
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.beginPath();
    best.path.forEach((id, i) => { const p = pos.get(id); if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); });
    ctx.stroke();
    ctx.restore();

    allEdges.forEach((edge, index) => {
      const a = pos.get(edge.u), b = pos.get(edge.v);
      const type = edgeType(edge, s);
      const visible = isVisible(edge, s);
      const active = index === scanIndex || edge.id === hoverEdge;
      ctx.save();
      ctx.globalAlpha = visible || onRoute.has(edge.id) ? 1 : 0.16;
      ctx.strokeStyle = active ? "#d63b1d" : typeColor(type);
      ctx.lineWidth = active ? 6 : type === "shared" ? 5 : type === "potential" ? 2 : 4;
      ctx.setLineDash(type === "potential" ? [8, 7] : []);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.restore();
      if (onRoute.has(edge.id) || s.closed.has(edge.id) || (visible && active) || edge.id === hoverEdge) {
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        const label = s.closed.has(edge.id) ? "封" : String(edgeCost(edge, s));
        ctx.font = "800 12px 'JetBrains Mono', Consolas, monospace";
        const tw = ctx.measureText(label).width + 14;
        roundRect(mx - tw / 2, my - 11, tw, 22, 7);
        ctx.fillStyle = active ? "rgba(214, 59, 29,.96)" : "rgba(255,255,255,.94)";
        ctx.fill();
        ctx.strokeStyle = "rgba(116,55,31,.16)";
        ctx.stroke();
        ctx.fillStyle = active ? "#fff" : "#7c2d12";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, mx, my);
      }
    });
    nodes.forEach(n => {
      const p = pos.get(n.id);
      const mark = n.id === s.start ? "起" : n.id === s.end ? "终" : "";
      ctx.beginPath();
      ctx.arc(p.x, p.y, mark ? 12 : 7, 0, Math.PI * 2);
      ctx.fillStyle = mark ? "#2c1810" : "#fff7ed";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(116,55,31,.32)";
      ctx.stroke();
      ctx.fillStyle = "#5e4338";
      ctx.font = "800 10px 'JetBrains Mono', Consolas, monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(n.r + 1 + "," + (n.c + 1), p.x + (mark ? 11 : 9), p.y - 14);
      if (mark) { ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText(mark, p.x, p.y + 1); }
    });
    ctx.restore();
  }
  function hitEdge(event) {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const pos = new Map(nodes.map(n => [n.id, nodePosition(n, rect.width, rect.height)]));
    let best = null;
    let bestDist = 12;
    allEdges.forEach(edge => {
      const a = pos.get(edge.u), b = pos.get(edge.v);
      const dx = b.x - a.x, dy = b.y - a.y;
      const len2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / len2));
      const px = a.x + t * dx, py = a.y + t * dy;
      const d = Math.hypot(x - px, y - py);
      if (d < bestDist) {
        bestDist = d;
        best = edge;
      }
    });
    return best;
  }
  function renderSummary() {
    const s = ensureState();
    const m = metrics(s);
    const activeView = views[s.view] || views.original;
    const best = route(s);
    const sum = best.roads.map(e => e.w).join(" + ");
    const found = best.time < Infinity;
    let routeText = found
      ? '最短路线 ' + best.path.map(place).join(" → ") + '，用时 <b>' + (best.roads.length > 1 ? sum + ' = ' : '') + best.time + ' 分钟</b>。迪杰斯特拉算法依次确定了 ' + best.settled.length + ' 个路口。'
      : '从 ' + place(s.start) + ' 到 ' + place(s.end) + ' 没有路线：这两个路口在 ' + modes[s.mode].split(" · ")[1] + (s.closed.size ? ' 去掉封闭路段后' : '') + ' 不连通。';
    if (isExtend && s.closed.size) {
      const before = route(s, false);
      const names = allEdges.filter(e => s.closed.has(e.id)).map(roadName).join("、");
      routeText += '<br>已封闭 ' + names + '。不封路时是 ' + before.time + ' 分钟' +
        (found ? best.time > before.time ? '，封路后多用 <b>' + (best.time - before.time) + ' 分钟</b>。' : '，封路后用时不变。' : '，封路后无路可走。');
    }
    vizText.innerHTML = '<div class="graph-summary"><b>网络推演：</b>' + esc(s.last) +
      '<div class="traffic-route" role="status">' + routeText + '</div>' +
      '<span class="traffic-view-chip">' + esc(activeView.formula) + '</span>' + esc(activeView.hint) +
      '<table class="traffic-metrics"><tr><td>共用冲突</td><td>' + m.shared +
      '</td></tr><tr><td>潜在改造</td><td>' + m.potential +
      '</td></tr><tr><td>路段平均用时（分钟）</td><td>' + m.avg +
      '</td></tr></table></div>';
    if (formulaText) formulaText.textContent = found ? "d(" + place(s.start) + ", " + place(s.end) + ") = " + best.time : "d(" + place(s.start) + ", " + place(s.end) + ") = ∞";
    // 判定只看最短路线：经过几段共用冲突，一共多用几分钟
    const jam = best.roads.filter(e => edgeType(e, s) === "shared");
    const delay = jam.reduce((total, e) => total + e.w - R.roadTime(e, "car", s.pressure, s.coordinated), 0);
    if (resultValue) resultValue.innerHTML = !found ? '<span class="truth-chip false">没有路线</span>'
      : '<span class="truth-chip' + (jam.length ? " false" : "") + '">' + (jam.length ? "经过 " + jam.length + " 段共用冲突，多用 " + delay + " 分钟" : "避开了共用冲突") + "</span>";
    if (resultExtra) resultExtra.innerHTML = "网络观察：交、并、差、补找出共用、合并、专用和潜在的路段；路段配上用时，路网就成了带权图，最短路线是用时之和最小的通路。";
    const auto = controls.querySelector('[data-traffic-action="auto"]');
    if (auto) auto.textContent = timer ? "暂停巡检" : "自动巡检";
    const close = controls.querySelector('[data-traffic-action="close"]');
    if (close) close.textContent = s.closed.has(s.road) ? "恢复通行" : "封闭路段";
  }
  // 起点和终点只列出所选出行方式能到的路口；原来的选择不在其中时改为第一个或最后一个
  function fillPlaces() {
    const s = ensureState();
    const ids = R.verticesOf(R.usable(allEdges, s.bike, s.car, s.mode));
    if (!ids.length) { s.start = s.end = nodes[0].id; }
    else {
      if (!ids.includes(s.start)) s.start = ids[0];
      if (!ids.includes(s.end)) s.end = ids[ids.length - 1];
    }
    [["trafficStart", s.start], ["trafficEnd", s.end]].forEach(([id, chosen]) => {
      const list = ids.map(v => '<option value="' + v + '"' + (v === chosen ? " selected" : "") + '>路口 ' + place(v) + '</option>').join("");
      const select = document.getElementById(id);
      if (select.innerHTML !== list) select.innerHTML = list;
      select.value = chosen;
    });
  }
  function render() {
    fillPlaces();
    draw();
    renderSummary();
  }
  function controlsHtml() {
    return '<div class="control-group"><label><span>网络视图</span><small>对应进阶层集合运算</small></label><select id="trafficView" data-traffic-case>' +
      Object.keys(views).map(key => '<option value="' + key + '">' + esc(views[key].name + " · " + views[key].formula) + "</option>").join("") +
      '</select></div>' +
      '<div class="control-group"><label><span>最短路线</span><small>迪杰斯特拉算法</small></label><select id="trafficMode" data-traffic-case aria-label="出行方式">' +
      Object.keys(modes).map(key => '<option value="' + key + '">' + esc(modes[key]) + "</option>").join("") + '</select>' +
      '<div class="traffic-pair"><label>起点<select id="trafficStart" data-traffic-case></select></label><label>终点<select id="trafficEnd" data-traffic-case></select></label></div></div>' +
      '<div class="control-group"><label><span>' + (isExtend ? "交通流压力" : "拥堵压力") + '</span><small>共用路段每级多 1 分钟</small></label><input id="trafficPressure" data-traffic-case type="range" min="1" max="5" step="1" value="' + (isExtend ? 4 : 3) + '"></div>' +
      '<div class="control-group"><label><span>' + "信号协调" + '</span></label><div class="switch-row"><span>共用路段的拥堵用时减半</span><input id="trafficCoordinate" data-traffic-case type="checkbox"></div></div>' +
      '<div class="control-group"><label><span>互动操作</span><small>也可以直接点图上的道路</small></label><select id="trafficRoad" data-traffic-case aria-label="选择路段">' +
      allEdges.map(e => '<option value="' + e.id + '">路段 ' + roadName(e) + '</option>').join("") +
      '</select><div class="traffic-actions" style="margin-top:8px"><button class="traffic-action" type="button" data-traffic-action="cycle">切换归属</button>' +
      (isExtend ? '<button class="traffic-action primary" type="button" data-traffic-action="close">封闭路段</button>' : '') + '<button class="traffic-action primary" type="button" data-traffic-action="scan">巡检一步</button><button class="traffic-action" type="button" data-traffic-action="auto">自动巡检</button><button class="traffic-action warn" type="button" data-traffic-action="optimize">优化冲突</button><button class="traffic-action" type="button" data-traffic-action="reset">重置路网</button></div></div>';
  }

  injectStyle();
  initNetwork();
  controls.innerHTML = controlsHtml();
  resetState();

  const fields = { trafficMode: "mode", trafficStart: "start", trafficEnd: "end", trafficRoad: "road" };
  ["input", "change"].forEach(type => controls.addEventListener(type, event => {
    const field = event.target.closest("[data-traffic-case]");
    if (!field) return;
    event.stopImmediatePropagation();
    const s = ensureState();
    if (fields[field.id]) {
      s[fields[field.id]] = field.value;
      if (field.id === "trafficRoad") s.last = `选中路段 ${roadName(allEdges.find(e => e.id === field.value))}：${typeName(edgeType(allEdges.find(e => e.id === field.value), s))}。`;
    }
    render();
  }, true));
  controls.addEventListener("click", event => {
    const button = event.target.closest("[data-traffic-action]");
    if (!button) return;
    event.preventDefault();
    const action = button.dataset.trafficAction;
    if (action === "scan") scanStep();
    if (action === "auto") toggleAuto();
    if (action === "optimize") optimizeConflicts();
    if (action === "cycle") cycleEdge(allEdges.find(e => e.id === ensureState().road));
    if (action === "close") {
      const s = ensureState();
      const name = roadName(allEdges.find(e => e.id === s.road));
      if (s.closed.delete(s.road)) s.last = `路段 ${name} 恢复通行，最短路线已重算。`;
      else { s.closed.add(s.road); s.last = `路段 ${name} 已封闭，最短路线已重算。`; }
      render();
    }
    if (action === "reset") { resetState(); controls.innerHTML = controlsHtml(); state = makeState(); render(); }
  });
  canvas.addEventListener("click", event => {
    const edge = hitEdge(event);
    if (edge) cycleEdge(edge);
  });
  canvas.addEventListener("mousemove", event => {
    const edge = hitEdge(event);
    const id = edge ? edge.id : null;
    if (id === hoverEdge) return;
    hoverEdge = id;
    canvas.style.cursor = edge ? "pointer" : "default";
    render();
  });
  canvas.addEventListener("mouseleave", () => {
    hoverEdge = null;
    canvas.style.cursor = "default";
    render();
  });
  window.addEventListener("resize", render);
  render();
})();
