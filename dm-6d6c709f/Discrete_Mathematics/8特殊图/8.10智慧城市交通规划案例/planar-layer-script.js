/* 8.10 智慧城市交通规划 · 基础层（画平路网）与拓展层（立交选址）。计算在 planar-geometry.js，这里只负责显示和操作。 */
(function () {
  "use strict";

  const G = window.PlanarGeometry;
  const layer = (window.PLANAR_LAYER_CONFIG || {}).layer || document.body.dataset.layer || "basic";
  const byId = id => document.getElementById(id);
  const controls = byId("controls"), svg = byId("graphSvg"), shell = svg.parentElement;
  const NAMES = "ABCDEFG";
  const view = { w: 820, h: 460 };

  // at 是开始时的位置，flat 是没有交叉的位置，都按画面宽高的比例写；教材 8.3.3 的示例图排在第一个
  const SCENES = {
    basic: [
      { key: "textbook", name: "教材 8.3.3 的路网", note: "5 个路口，6 条路",
        edges: [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [3, 4]],
        at: [[0.2, 0.2], [0.72, 0.78], [0.72, 0.2], [0.24, 0.78], [0.5, 0.88]], flat: [[0.18, 0.5], [0.45, 0.16], [0.62, 0.5], [0.45, 0.84], [0.82, 0.84]] },
      { key: "ring", name: "内环、外环和三条联络路", note: "6 个路口，9 条路",
        edges: [[0, 1], [1, 2], [0, 2], [3, 4], [4, 5], [3, 5], [0, 3], [1, 4], [2, 5]],
        at: [[0.16, 0.2], [0.5, 0.14], [0.84, 0.2], [0.84, 0.8], [0.5, 0.88], [0.16, 0.8]], flat: [[0.5, 0.12], [0.12, 0.88], [0.88, 0.88], [0.5, 0.42], [0.37, 0.68], [0.63, 0.68]] }
    ],
    extend: [
      { key: "k5", name: "五个片区两两直通", note: "5 个片区，10 条路",
        edges: [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]],
        at: [[0.5, 0.12], [0.82, 0.4], [0.7, 0.87], [0.3, 0.87], [0.18, 0.4]] },
      { key: "k33", name: "三个小区各连三个枢纽", note: "6 个点，9 条路",
        edges: [[0, 3], [0, 4], [0, 5], [1, 3], [1, 4], [1, 5], [2, 3], [2, 4], [2, 5]],
        at: [[0.18, 0.16], [0.5, 0.16], [0.82, 0.16], [0.18, 0.84], [0.5, 0.84], [0.82, 0.84]] },
      { key: "station", name: "五区路网加一个中途站", note: "6 个点，11 条路",
        edges: [[0, 5], [5, 1], [0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]],
        at: [[0.5, 0.12], [0.82, 0.4], [0.7, 0.87], [0.3, 0.87], [0.18, 0.4], [0.74, 0.14]] },
      { key: "dense", name: "六个片区的密集路网", note: "6 个片区，12 条路",
        edges: [[0, 1], [0, 2], [0, 4], [0, 5], [1, 2], [1, 3], [1, 5], [2, 3], [2, 4], [3, 4], [3, 5], [4, 5]],
        at: [[0.16, 0.2], [0.5, 0.12], [0.84, 0.2], [0.84, 0.8], [0.5, 0.88], [0.16, 0.8]] }
    ]
  }[layer];
  const STEPS = {
    basic: [
      ["1. 看路网", "路口是顶点，路是边。先数 V 和 E，再看图上有几处交叉。"],
      ["2. 消去交叉", "拖动路口，或选中路口后按方向键移动，相连的路跟着动。移到没有交叉为止。"],
      ["3. 数面", "没有交叉时，路把平面分成几个面，外面那一块也算。沿边界走一圈，走过几段路，面的次数就是几。"],
      ["4. 验证欧拉公式", "连通的平面图满足 V − E + F = 2。再加一条路或拆一条路，看三个数怎样变。"]
    ],
    extend: [
      ["1. 数路口和路", "先数 V 和 E。现在的画法有交叉，不能说明路网一定画不平。"],
      ["2. 用边数上界", "简单连通平面图（V ≥ 3）满足 E ≤ 3V − 6；没有三角形时满足 E ≤ 2V − 4。超过上界就一定画不平，没有超过时还不能下结论。"],
      ["3. 找 K₅ 或 K₃,₃", "库拉托夫斯基定理：画不平的图里，一定有与 K₅ 或 K₃,₃ 同胚的子图。粗线标出找到的子图。"],
      ["4. 选路修立交", "选一条路改成立交，它从上面跨过去，不占地面。看地面上剩下的路网能不能画平。"],
      ["5. 画平并数面", "地面路网能画平时，把它摆成没有交叉的样子，再用 V − E + F = 2 核对。"]
    ]
  }[layer];

  const state = { scene: SCENES[0], step: 0, points: [], edges: [], lifted: [], chosen: 0, face: -1, road: "", drag: null, message: "" };
  const esc = v => String(v).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[ch]));
  const road = ([u, v]) => NAMES[u] + "—" + NAMES[v];
  const same = (e, f) => e[0] === f[0] && e[1] === f[1];
  const place = spots => spots.map(([x, y]) => ({ x: x * view.w, y: y * view.h }));

  function load(scene) {
    Object.assign(state, { scene, step: 0, points: place(scene.at), edges: scene.edges.slice(), lifted: [], chosen: 0, face: -1, road: "", message: "" });
  }
  // 现在这张图的全部结论，画面和文字都从这里取
  function facts() {
    const ground = state.edges.filter(e => !state.lifted.some(f => same(e, f)));
    const V = state.points.length, E = ground.length, parts = G.components(V, ground);
    const cross = G.crossings(state.points, ground);
    const faces = !cross.length && parts === 1 ? G.faces(state.points, ground).sort((a, b) => a.outer - b.outer) : null;
    return { ground, V, E, parts, cross, faces, planar: G.isPlanar(ground), bound: G.edgeBound(V, ground), kura: layer === "extend" ? G.kuratowski(ground) : null };
  }

  /* ---------------- 左栏 ---------------- */
  function group(label, small, body, target) {
    return '<div class="control-group"><label' + (target ? ' for="' + target + '"' : "") + '><span>' + label + '</span><small>' + small + '</small></label>' + body + '</div>';
  }
  const button = (id, text, primary) => '<button type="button" id="' + id + '" class="tool-btn' + (primary ? " primary" : "") + '">' + text + '</button>';
  function roadOptions() {
    const n = state.points.length, all = [];
    if (layer === "extend") all.push(...state.edges);
    else for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) all.push([u, v]);
    if (!all.some(e => e.join() === state.road)) state.road = all[0].join();
    return all.map(e => '<option value="' + e.join() + '"' + (e.join() === state.road ? " selected" : "") + '>' + road(e) +
      (layer === "extend" ? (state.lifted.some(f => same(e, f)) ? "（立交）" : "") : state.edges.some(f => same(e, f)) ? "（已有）" : "") + '</option>').join("");
  }
  function buildControls() {
    controls.innerHTML = group("路网", state.scene.note, '<select id="sceneSelect">' + SCENES.map(s => '<option value="' + s.key + '"' + (s === state.scene ? " selected" : "") + '>' + s.name + '</option>').join("") + '</select>', "sceneSelect") +
      '<div class="layer-meter" style="--step-count:' + STEPS.length + '"><div id="stepTrack" class="step-track"></div><div id="stepTitle" class="step-title"></div></div>' +
      '<div class="button-row three">' + button("prevStep", "← 上一步") + button("nextStep", "→ 下一步", true) + button("resetPlan", "↺ 重置") + '</div>' +
      '<div class="button-row">' + button("flatten", "摆成不交叉", true) + button("nextFace", "数下一个面") + '</div>' +
      group(layer === "extend" ? "修立交" : "改一条路", layer === "extend" ? "可以修不止一座" : "看面数怎样变", '<select id="roadSelect"></select><div class="button-row one">' + button("changeRoad", "") + '</div>', "roadSelect");
    const on = (id, type, run) => byId(id).addEventListener(type, event => { state.message = ""; run(event); render(); });
    on("sceneSelect", "change", event => { load(SCENES.find(s => s.key === event.target.value)); buildControls(); byId("sceneSelect").focus(); });
    on("prevStep", "click", () => { state.step = Math.max(0, state.step - 1); });
    on("nextStep", "click", () => { state.step = Math.min(STEPS.length - 1, state.step + 1); });
    on("resetPlan", "click", () => load(state.scene));
    on("flatten", "click", flatten);
    on("nextFace", "click", () => {
      const f = facts();
      if (f.faces) { state.face = (state.face + 1) % f.faces.length; if (layer === "basic") state.step = Math.max(state.step, 2); }
      else state.message = f.parts > 1 ? "路网断成了几块，先接上再数面。" : "图上还有交叉，先消去交叉再数面。";
    });
    on("roadSelect", "change", event => { state.road = event.target.value; });
    on("changeRoad", "click", changeRoad);
  }
  function changeRoad() {
    const e = state.road.split(",").map(Number), list = layer === "extend" ? "lifted" : "edges";
    const had = state[list].some(f => same(e, f));
    state[list] = had ? state[list].filter(f => !same(e, f)) : state[list].concat([e]);
    state.face = -1;
    if (layer === "extend") { state.step = Math.max(state.step, 3); state.message = road(e) + (had ? " 改回地面道路。" : " 改成立交，从上面跨过去。"); }
    else state.message = had ? "拆掉了 " + road(e) + "。" : "加上了 " + road(e) + "。";
  }
  function flatten() {
    const f = facts(), original = layer === "basic" && state.edges.every(e => state.scene.edges.some(x => same(e, x)));
    const spots = original ? place(state.scene.flat) : G.flatLayout(f.V, f.ground, view.w, view.h);
    state.face = -1;
    if (!spots) { state.message = "这个路网画不平，怎样移动都会有交叉。"; return; }
    state.points = spots;
    state.step = layer === "basic" ? Math.max(state.step, 1) : 4;
    state.message = "已经摆成没有交叉的样子，路口和路的连接关系没有变。";
  }

  /* ---------------- 图 ---------------- */
  const el = (type, attrs, text) => {
    const node = document.createElementNS("http://www.w3.org/2000/svg", type);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    if (text !== undefined) node.textContent = text;
    return node;
  };
  function meeting([i, j], edges) {
    const [p, q, r, s] = [...edges[i], ...edges[j]].map(v => state.points[v]);
    const d = (q.x - p.x) * (s.y - r.y) - (q.y - p.y) * (s.x - r.x);
    if (Math.abs(d) < 1e-6) return null;
    const t = ((r.x - p.x) * (s.y - r.y) - (r.y - p.y) * (s.x - r.x)) / d;
    return { x: p.x + t * (q.x - p.x), y: p.y + t * (q.y - p.y) };
  }
  function drawEdges(f) {
    const box = byId("edgesGroup"), P = state.points, bad = new Set(f.cross.flat());
    const inKura = e => layer === "extend" && state.step === 2 && f.kura && f.kura.edges.some(x => same(x, e));
    box.innerHTML = "";
    const face = f.faces && f.faces[state.face];
    if (face) {
      const ring = "M" + face.walk.map(v => P[v].x + " " + P[v].y).join("L") + "Z";
      box.appendChild(el("path", { d: (face.outer ? "M0 0H" + view.w + "V" + view.h + "H0Z" : "") + ring, class: "face-fill", "fill-rule": "evenodd" }));
    }
    f.ground.forEach((e, i) => {
      const [a, b] = e.map(v => P[v]);
      box.appendChild(el("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: "edge-line " + (bad.has(i) ? "danger" : "safe") + (inKura(e) ? " kuratowski" : "") }));
    });
    state.lifted.forEach(e => {
      const [a, b] = e.map(v => P[v]), mx = (a.x + b.x) / 2 - (b.y - a.y) * 0.22, my = (a.y + b.y) / 2 + (b.x - a.x) * 0.22;
      box.appendChild(el("path", { d: `M${a.x} ${a.y}Q${mx} ${my} ${b.x} ${b.y}`, class: "edge-flyover" }));
      box.appendChild(el("text", { x: (a.x + b.x + 2 * mx) / 4, y: (a.y + b.y + 2 * my) / 4, dy: "0.35em", class: "edge-label" }, "立交"));
    });
    f.cross.map(pair => meeting(pair, f.ground)).forEach(p => { if (p) box.appendChild(el("circle", { cx: p.x, cy: p.y, r: 8, class: "cross-mark" })); });
  }
  function drawNodes(f) {
    const box = byId("nodesGroup"), branch = layer === "extend" && state.step === 2 && f.kura ? f.kura.branch : [];
    const focused = document.activeElement && document.activeElement.closest ? document.activeElement.closest("#nodesGroup .node-group") : null;
    box.innerHTML = "";
    state.points.forEach((p, v) => {
      const g = el("g", { class: "node-group" + (v === state.chosen ? " is-selected" : "") + (branch.includes(v) ? " is-branch" : ""), transform: `translate(${p.x} ${p.y})`, tabindex: "0", role: "button", "data-v": v, "aria-label": "路口 " + NAMES[v] + "，按方向键移动" });
      g.appendChild(el("circle", { r: 22, class: "node-circle" }));
      g.appendChild(el("text", { class: "node-icon", dy: "0.35em" }, NAMES[v]));
      box.appendChild(g);
    });
    if (focused) box.querySelector(`[data-v="${focused.dataset.v}"]`).focus({ preventScroll: true });
  }
  const keep = (value, max) => Math.max(28, Math.min(max - 28, value));
  function move(v, x, y) {
    state.points[v] = { x: keep(x, view.w), y: keep(y, view.h) };
    state.chosen = v;
    state.face = -1;
    state.message = "";
  }
  function pointOf(event) {
    const r = svg.getBoundingClientRect();
    return { x: (event.clientX - r.left) * view.w / r.width, y: (event.clientY - r.top) * view.h / r.height };
  }
  svg.addEventListener("pointerdown", event => {
    const g = event.target.closest(".node-group");
    if (!g) return;
    const v = Number(g.dataset.v), p = pointOf(event);
    event.preventDefault();
    state.drag = { v, dx: state.points[v].x - p.x, dy: state.points[v].y - p.y };
    state.chosen = v;
    svg.setPointerCapture(event.pointerId);
    g.focus({ preventScroll: true });
    render();
  });
  svg.addEventListener("pointermove", event => {
    if (!state.drag) return;
    const p = pointOf(event);
    move(state.drag.v, p.x + state.drag.dx, p.y + state.drag.dy);
    render();
  });
  ["pointerup", "pointercancel"].forEach(type => svg.addEventListener(type, () => { state.drag = null; }));
  svg.addEventListener("keydown", event => {
    const g = event.target.closest(".node-group"), by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!g || !by) return;
    event.preventDefault();
    const v = Number(g.dataset.v), size = event.shiftKey ? 60 : 20;
    move(v, state.points[v].x + by[0] * size, state.points[v].y + by[1] * size);
    render();
  });

  /* ---------------- 文字 ---------------- */
  function chips(f) {
    const F = f.faces ? f.faces.length : null, show = v => v === null ? "—" : v;
    const list = layer === "basic"
      ? [["路口 V", f.V, [0, 3]], ["路 E", f.E, [0, 3]], ["交叉", f.cross.length, [1]], ["面 F", show(F), [2, 3]], ["V − E + F", F === null ? "—" : f.V - f.E + F, [3]]]
      : [["路口 V", f.V, [0]], ["地面道路 E", f.E, [0, 3]], [f.bound.triangle ? "3V − 6" : "2V − 4", f.bound.limit, [1]], ["立交", state.lifted.length, [3]], ["交叉", f.cross.length, [4]], ["面 F", show(F), [4]], ["V − E + F", F === null ? "—" : f.V - f.E + F, [4]]];
    byId("formulaText").innerHTML = '<div class="formula-grid">' + list.map(([label, value, hot]) =>
      '<div class="formula-chip' + (hot.includes(state.step) ? " is-hot" : "") + '"><div class="formula-value">' + value + '</div><div class="formula-label">' + label + '</div></div>').join("") + '</div>';
  }
  const walkText = face => face.walk.concat(face.walk[0]).map(v => NAMES[v]).join("→");
  function faceText(f) {
    const face = f.faces && f.faces[state.face];
    if (!face) return f.faces ? "点“数下一个面”，逐个走一圈。" : "";
    const twice = face.walk.length !== new Set(face.walk).size ? "断头路的两侧都在这个面里，所以走两次。" : "";
    return "第 " + (state.face + 1) + " 个面，共 " + f.faces.length + " 个：" + (face.outer ? "外部面，" : "") + "边界 " + walkText(face) + "，次数是 " + face.size + "。" + twice;
  }
  function verdict(f) {
    if (layer === "basic") {
      if (f.parts > 1) return ["断成 " + f.parts + " 块", false, "路网不连通，欧拉公式中的 2 只适用于连通图。把路接上再看。"];
      if (!f.planar) return ["画不平", false, "加的路太多，这个路网已经不是平面图，怎样移动都有交叉。拆掉一条路再试。"];
      if (f.cross.length) return [f.cross.length + " 处交叉", false, "这一种画法有交叉，还不能说明路网画不平。移动路口试着消去交叉。"];
      const total = f.faces.map(x => x.size);
      return ["没有交叉", true, "V − E + F = " + f.V + " − " + f.E + " + " + f.faces.length + " = 2。各面次数之和 " + total.join(" + ") + " = " + total.reduce((a, b) => a + b, 0) + "，正好是边数 " + f.E + " 的两倍。"];
    }
    const { limit, triangle } = f.bound, over = f.E > limit;
    if (state.step <= 1 || !state.lifted.length && state.step === 3) {
      const why = triangle ? "3V − 6 = 3 × " + f.V + " − 6 = " + limit : "没有三角形，每个面的次数至少是 4，2V − 4 = 2 × " + f.V + " − 4 = " + limit;
      if (state.step === 0) return [f.cross.length + " 处交叉", !f.cross.length, "V = " + f.V + "，E = " + f.E + "。下一步用边数判断。"];
      return over ? ["一定画不平", false, why + "，而 E = " + f.E + "，超过上界。至少要有一条路修成立交。"]
        : ["还不能断定", false, why + "，E = " + f.E + " 没有超过。上界只能用来否定，接着找 K₅ 或 K₃,₃。"];
    }
    if (!f.planar) {
      const k = f.kura, name = k.kind === "K5" ? "K₅" : "K₃,₃";
      return ["画不平", false, "粗线部分与 " + name + " 同胚：" + k.branch.map(v => NAMES[v]).join("、") + " 是它的 " + k.branch.length + " 个顶点" +
        (k.passing.length ? "，" + k.passing.map(v => NAMES[v]).join("、") + " 只是路中间度为 2 的点" : "") + "。由定理 8.1.13，它不是平面图。"];
    }
    const lifted = state.lifted.length ? "把 " + state.lifted.map(road).join("、") + " 修成立交后，" : "";
    if (f.cross.length) return ["能画平", true, lifted + "地面路网里没有与 K₅ 或 K₃,₃ 同胚的子图，能画平。点“摆成不交叉”看画法。"];
    if (f.parts > 1) return ["能画平", true, lifted + "地面路网没有交叉，但断成了 " + f.parts + " 块。"];
    return ["已经画平", true, lifted + "地面路网 V − E + F = " + f.V + " − " + f.E + " + " + f.faces.length + " = 2，没有交叉。"];
  }
  function render() {
    const f = facts(), [title, text] = STEPS[state.step];
    byId("stepTrack").innerHTML = STEPS.map((_, i) => '<span class="step-dot' + (i <= state.step ? " is-active" : "") + '"></span>').join("");
    byId("stepTitle").innerHTML = "<b>" + title + "</b><br>" + text;
    byId("boardTitle").textContent = state.scene.name;
    byId("boardSubtitle").textContent = state.scene.note;
    byId("prevStep").disabled = state.step === 0;
    byId("nextStep").disabled = state.step === STEPS.length - 1;
    byId("roadSelect").innerHTML = roadOptions();
    const e = state.road.split(",").map(Number);
    byId("changeRoad").textContent = layer === "extend" ? (state.lifted.some(x => same(x, e)) ? "改回地面道路" : "修成立交") : state.edges.some(x => same(x, e)) ? "拆掉这条路" : "加上这条路";
    drawEdges(f);
    drawNodes(f);
    chips(f);
    const [label, ok, why] = verdict(f);
    byId("resultValue").innerHTML = '<span class="truth-chip' + (ok ? "" : " false") + '">' + label + '</span>';
    byId("resultExtra").innerHTML = "<b>结论：</b>" + esc(why);
    byId("stepHint").textContent = [state.message, faceText(f)].filter(Boolean).join(" ") || "选中路口 " + NAMES[state.chosen] + "。按方向键移动，按住 Shift 移动得更远。";
  }
  // 窄屏用接近正方的画面，路口和文字不会缩得太小
  function fit() {
    const w = shell.clientWidth < 560 ? 440 : 820;
    if (w !== view.w) { state.points = state.points.map(p => ({ x: keep(p.x * w / view.w, w), y: p.y })); view.w = w; }
    svg.setAttribute("viewBox", "0 0 " + view.w + " " + view.h);
  }

  load(SCENES[0]);
  fit();
  buildControls();
  render();
  window.addEventListener("resize", () => { fit(); render(); });
})();
