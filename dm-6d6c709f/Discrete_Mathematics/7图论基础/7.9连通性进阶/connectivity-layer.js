/* 7.9 连通性进阶：基础层（找割点与割边）和拓展层（N−1 准则与备用边）的页面交互。计算都在 connectivity-math.js。 */
(function () {
  "use strict";
  const M = window.ConnectivityMath, NS = "http://www.w3.org/2000/svg";
  const $ = id => document.getElementById(id);
  const robust = $("vizArea").dataset.layer === "robust";
  const AT = { A: [190, 60], B: [190, 200], C: [60, 350], D: [330, 350], E: [600, 350], F: [470, 200], G: [470, 60] };
  const IDS = Object.keys(AT);
  const EDGES = [["A", "B"], ["B", "C"], ["C", "D"], ["B", "D"], ["D", "E"], ["E", "F"], ["D", "F"], ["F", "G"]];
  const MISSING = IDS.flatMap((u, i) => IDS.slice(i + 1).map(v => [u, v])).filter(([u, v]) => !EDGES.some(e => e.includes(u) && e.includes(v)));
  const key = e => e.join("-"), label = e => e.join("–"), list = items => items.join("、") || "无";
  const parts = p => p.map(c => "{" + c.join(",") + "}").join("、");
  const option = (value, text) => `<option value="${value}">${text}</option>`;
  const select = (id, title, small, body) => `<div class="control-group"><label for="${id}"><span>${title}</span><small>${small}</small></label><select id="${id}">${body}</select></div>`;
  const pill = (bad, text) => `<span class="pill ${bad ? "bad" : "good"}">${text}</span>`;
  const tried = new Set();

  const backup = () => robust && $("backup").value !== "none" ? $("backup").value.split("-") : null;
  const network = () => backup() ? EDGES.concat([backup()]) : EDGES;
  // 失效元件：null、顶点名，或边 [u, v]
  function failure() {
    const value = $("action").value;
    return value === "none" ? null : value.includes("-") ? value.split("-") : value;
  }
  function fillActions() {
    const old = $("action") && $("action").value, verb = robust ? "失效" : "删去", edges = network();
    const body = option("none", robust ? "没有元件失效" : "保持原图")
      + `<optgroup label="顶点">${IDS.map(v => option(v, `${verb}顶点 ${v}`)).join("")}</optgroup>`
      + `<optgroup label="边">${edges.map(e => option(key(e), `${verb}边 ${label(e)}`)).join("")}</optgroup>`;
    if (!$("action")) return body;
    $("action").innerHTML = body;
    $("action").value = old && (old === "none" || !old.includes("-") || edges.some(e => key(e) === old)) ? old : "none";
    return body;
  }
  function add(parent, name, attributes, text) {
    const el = document.createElementNS(NS, name);
    Object.entries(attributes).forEach(([k, v]) => el.setAttribute(k, v));
    if (text) el.textContent = text;
    return parent.appendChild(el);
  }
  function draw(edges, gone, pieces) {
    const svg = $("graphSvg"), r = 30, pad = r + 6;
    const xs = IDS.map(v => AT[v][0]), ys = IDS.map(v => AT[v][1]), x = Math.min(...xs) - pad, y = Math.min(...ys) - pad;
    svg.setAttribute("viewBox", `${x} ${y} ${Math.max(...xs) + pad - x} ${Math.max(...ys) + pad - y}`);
    svg.setAttribute("aria-label", `7 个顶点的网络，边为 ${edges.map(label).join("、")}${gone ? `；已去掉 ${Array.isArray(gone) ? "边 " + label(gone) : "顶点 " + gone}` : ""}`);
    svg.replaceChildren();
    edges.forEach(e => {
      const [[x1, y1], [x2, y2]] = e.map(v => AT[v]), off = Array.isArray(gone) ? key(gone) === key(e) : e.includes(gone);
      const spare = backup() && key(backup()) === key(e);
      add(svg, "line", { x1, y1, x2, y2, class: "net-edge" + (spare ? " backup" : "") + (off ? " failed" : "") });
      add(svg, "line", { x1, y1, x2, y2, class: "net-hit", "data-pick": key(e) });
    });
    IDS.forEach(v => {
      const part = pieces.findIndex(c => c.includes(v));
      const g = add(svg, "g", { class: "node-group " + (v === gone ? "failed" : "part-" + Math.min(part, 2)), "data-pick": v, "data-id": v });
      add(g, "circle", { class: "node-circle", cx: AT[v][0], cy: AT[v][1], r });
      add(g, "text", { class: "node-text", x: AT[v][0], y: AT[v][1] }, v);
    });
  }
  // 为什么连通或为什么断开
  function reason(edges, gone, broken) {
    if (Array.isArray(gone)) {
      const [u, v] = gone, way = M.shortestPath(IDS, edges.filter(e => key(e) !== key(gone)), u, v);
      return way ? `去掉 ${label(gone)} 后，${u} 仍可沿 ${way.join("–")} 到达 ${v}。` : `${label(gone)} 是 ${u} 与 ${v} 之间的唯一通路。`;
    }
    const near = IDS.filter(v => edges.some(e => e.includes(v) && e.includes(gone) && v !== gone));
    if (broken) return `${gone} 的相邻顶点是 ${list(near)}，它们之间的通路并不都能绕开 ${gone}。`;
    return near.length < 2 ? `${gone} 只连着 ${near[0]}，其他顶点之间的通路都不经过它。` : `${gone} 的相邻顶点 ${list(near)} 不经过 ${gone} 也能互相到达。`;
  }
  function show(formula, good, verdict, extra) {
    $("formulaText").textContent = formula;
    $("resultValue").innerHTML = verdict ? `<span class="truth-chip${good ? "" : " false"}">${verdict}</span>` : "等待选择";
    $("resultExtra").textContent = extra;
  }

  function renderCut(edges, gone, pieces) {
    if (!gone) return show("p(G)=1", true, "", "原图连通，只有 1 个连通分量。请选择要删去的顶点或边，也可以直接点图上的顶点或边。");
    const isEdge = Array.isArray(gone), name = isEdge ? label(gone) : gone, broken = pieces.length > 1;
    tried.add(isEdge ? key(gone) : gone);
    show(`p(G−${name})=${pieces.length}${broken ? " > " : " = "}p(G)=1`, !broken, `${name} ${broken ? "是" : "不是"}${isEdge ? "割边" : "割点"}`, reason(edges, gone, broken));
  }
  function cutNote(gone, pieces) {
    const cutV = M.cutVertices(IDS, EDGES).filter(v => tried.has(v)), cutE = M.cutEdges(IDS, EDGES).filter(e => tried.has(key(e)));
    const total = IDS.length + EDGES.length, done = tried.size === total;
    return `<b>连通分量：</b>${parts(pieces)}，共 ${pieces.length} 个。<br><b>已检查 ${tried.size}/${total}：</b>找到的割点 ${list(cutV)}；找到的割边 ${list(cutE.map(label))}。${done ? "全部检查完，这就是所有的割点和割边。" : ""}`;
  }
  function renderRobust(edges, gone, pieces) {
    const check = M.nMinusOne(IDS, edges), bad = check.vertices.length + check.edges.length, spare = backup();
    const leaf = IDS.filter(v => edges.filter(e => e.includes(v)).length === 1);
    const extra = check.ok
      ? `原图中 A 和 G 的度数都是 1。要让每个顶点至少连着两条边，又只添加一条边，只能连接 A 和 G。添加 A–G 后，割点 B、D、F 的两侧也都有了绕开它们的通路。`
      : `失效后网络会断开的顶点：${list(check.vertices)}；边：${list(check.edges.map(label))}。${leaf.length ? `${list(leaf)} 的度数是 1，唯一的那条边一失效就被孤立。` : ""}`;
    show(`${check.checked} 个元件，${bad} 个不通过；κ(G)=${M.vertexCut(IDS, edges).size}，λ(G)=${M.edgeCut(IDS, edges).size}`, check.ok, check.ok ? "满足 N−1 准则" : "不满足 N−1 准则", extra);
    const rows = IDS.map(v => pill(check.vertices.includes(v), `${v} ${check.vertices.includes(v) ? "断开" : "通过"}`)).concat(edges.map(e => pill(check.edges.includes(e), `${label(e)} ${check.edges.includes(e) ? "断开" : "通过"}`)));
    const now = gone ? `<b>${Array.isArray(gone) ? "边 " + label(gone) : "顶点 " + gone} 失效：</b>余下 ${parts(pieces)}，${pieces.length > 1 ? "网络断开" : "仍连通"}。${reason(edges, gone, pieces.length > 1)}` : `<b>${spare ? `已添加备用边 ${label(spare)}。` : "还没有备用边。"}</b>可以选择一个失效元件，查看余下的网络。`;
    return `${now}<br><b>逐个失效检查：</b><div class="pill-row">${rows.join("")}</div>`;
  }
  function render() {
    const edges = network(), gone = failure(), isEdge = Array.isArray(gone);
    const ids = IDS.filter(v => v !== gone), rest = edges.filter(e => isEdge ? key(e) !== key(gone) : !e.includes(gone));
    const pieces = M.components(ids, rest);
    draw(edges, gone, pieces);
    let note;
    if (robust) note = renderRobust(edges, gone, pieces);
    else { renderCut(edges, gone, pieces); note = cutNote(gone, pieces); }
    $("vizText").innerHTML = `<div class="graph-summary">${note}</div>`;
  }

  $("controls").innerHTML = (robust ? select("backup", "备用边", "只加一条", option("none", "不添加") + MISSING.map(e => option(key(e), `添加 ${label(e)}`)).join("")) : "")
    + select("action", robust ? "失效元件" : "删去哪个元件", robust ? "模拟一次故障" : "顶点或边", "")
    + `<button type="button" id="nextPart" class="next-part">检查下一个元件</button>`;
  fillActions();
  $("controls").addEventListener("change", event => { if (event.target.id === "backup") fillActions(); render(); });
  // 按“顶点、边”的顺序逐个检查，到末尾后从第一个顶点重新开始
  $("nextPart").addEventListener("click", () => { const menu = $("action"); menu.selectedIndex = menu.selectedIndex % (menu.options.length - 1) + 1; render(); });
  $("graphSvg").addEventListener("click", event => {
    const hit = event.target.closest("[data-pick]");
    if (!hit) return;
    $("action").value = $("action").value === hit.dataset.pick ? "none" : hit.dataset.pick;
    render();
  });
  render();
})();
