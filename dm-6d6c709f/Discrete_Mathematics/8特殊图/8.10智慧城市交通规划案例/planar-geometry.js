/* 8.10 智慧城市交通规划：交叉、面、欧拉公式、平面性。只有计算，不碰页面，可在 Node 里直接测试。
   points 是 [{x, y}]，edges 是 [[u, v]]，顶点是 0 至 n−1；每条路画成一条直线段。 */
(function (root) {
  "use strict";

  const turn = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  const side = (p, q, r) => { const t = turn(p, q, r); return Math.abs(t) < 1e-7 ? 0 : Math.sign(t); };
  const within = (p, q, r) => side(p, q, r) === 0 && r.x >= Math.min(p.x, q.x) - 1e-7 && r.x <= Math.max(p.x, q.x) + 1e-7 &&
    r.y >= Math.min(p.y, q.y) - 1e-7 && r.y <= Math.max(p.y, q.y) + 1e-7;

  // 两条路在公共路口以外相遇就算交叉（有公共路口的两条路，只有叠在一起才算）
  function roadsMeet(points, e, f) {
    const shared = e.filter(v => f.includes(v));
    if (shared.length === 2) return true;
    if (shared.length === 1) {
      const a = e.find(v => v !== shared[0]), b = f.find(v => v !== shared[0]);
      return within(points[shared[0]], points[a], points[b]) || within(points[shared[0]], points[b], points[a]);
    }
    const [p, q, r, s] = [...e, ...f].map(v => points[v]);
    if (within(p, q, r) || within(p, q, s) || within(r, s, p) || within(r, s, q)) return true;
    return side(p, q, r) !== side(p, q, s) && side(r, s, p) !== side(r, s, q);
  }
  function crossings(points, edges) {
    const out = [];
    edges.forEach((e, i) => edges.forEach((f, j) => { if (i < j && roadsMeet(points, e, f)) out.push([i, j]); }));
    return out;
  }
  function components(n, edges) {
    const label = Array.from({ length: n }, (_, i) => i);
    const find = x => label[x] === x ? x : (label[x] = find(label[x]));
    edges.forEach(([u, v]) => { label[find(u)] = find(v); });
    return new Set(label.map((_, i) => find(i))).size;
  }
  // 沿着每条路的两侧各走一遍，走出每个面的边界。只用于没有交叉的连通图。outer 是外部面，size 是面的次数（割边计两次）
  function faces(points, edges) {
    const around = points.map((p, v) => edges.flatMap(([a, b]) => a === v ? [b] : b === v ? [a] : [])
      .sort((a, b) => Math.atan2(points[a].y - p.y, points[a].x - p.x) - Math.atan2(points[b].y - p.y, points[b].x - p.x)));
    const used = new Set(), out = [];
    edges.flatMap(([u, v]) => [[u, v], [v, u]]).forEach(first => {
      if (used.has(first.join())) return;
      const walk = [];
      let [u, v] = first;
      while (!used.has([u, v].join())) {
        used.add([u, v].join());
        walk.push(u);
        const list = around[v];
        [u, v] = [v, list[(list.indexOf(u) + list.length - 1) % list.length]];
      }
      const area = walk.reduce((sum, a, i) => { const p = points[a], q = points[walk[(i + 1) % walk.length]]; return sum + p.x * q.y - q.x * p.y; }, 0) / 2;
      out.push({ walk, size: walk.length, area });
    });
    if (!out.length) out.push({ walk: [], size: 0, area: 0 });
    // 走向统一，内部面的面积同号，外部面反号；树只有一个面，它就是外部面
    const outer = out.length === 1 ? out[0] : out.reduce((a, b) => b.area < a.area ? b : a);
    out.forEach(f => { f.outer = f === outer; });
    return out;
  }

  const bits = edges => { const m = []; edges.forEach(([u, v]) => { m[u] = (m[u] || 0) | 1 << v; m[v] = (m[v] || 0) | 1 << u; }); return m; };
  function* choose(items, k, from = 0, chosen = []) {
    if (chosen.length === k) { yield chosen; return; }
    for (let i = from; i <= items.length - (k - chosen.length); i++) yield* choose(items, k, i + 1, chosen.concat(items[i]));
  }
  function holdsK5orK33(edges) {
    const adj = bits(edges), vs = Object.keys(adj).map(Number);
    const mask = list => list.reduce((m, v) => m | 1 << v, 0);
    for (const five of choose(vs.filter(v => adj[v]), 5)) if (five.every(v => ((adj[v] | 1 << v) & mask(five)) === mask(five))) return true;
    for (const three of choose(vs, 3)) {
      const common = vs.filter(v => !three.includes(v) && three.every(t => adj[v] >> t & 1));
      if (common.length >= 3) return true;
    }
    return false;
  }
  // 平面性：把边逐条收缩，只要收缩出 K5 或 K3,3 就不是平面图（与库拉托夫斯基定理等价，适合小图）
  function isPlanar(edges) {
    const seen = new Set();
    const clean = list => [...new Set(list.filter(([u, v]) => u !== v).map(([u, v]) => u < v ? u + "," + v : v + "," + u))].sort();
    const search = keys => {
      const id = keys.join(";");
      if (seen.has(id) || keys.length < 9) return false;
      seen.add(id);
      const list = keys.map(k => k.split(",").map(Number));
      return holdsK5orK33(list) || list.some(([u, v]) => search(clean(list.map(([a, b]) => [a === v ? u : a, b === v ? u : b]))));
    };
    return !search(clean(edges));
  }
  // 不是平面图时，逐条试着拿走不需要的路，剩下的就是与 K5 或 K3,3 同胚的子图
  function kuratowski(edges) {
    if (isPlanar(edges)) return null;
    let keep = edges.slice();
    edges.forEach(e => { const rest = keep.filter(x => x !== e); if (!isPlanar(rest)) keep = rest; });
    const degree = new Map();
    keep.flat().forEach(v => degree.set(v, (degree.get(v) || 0) + 1));
    const branch = [...degree].filter(([, d]) => d > 2).map(([v]) => v).sort((a, b) => a - b);
    return { kind: branch.length === 5 ? "K5" : "K33", edges: keep, branch, passing: [...degree].filter(([, d]) => d === 2).map(([v]) => v) };
  }
  function hasTriangle(edges) {
    const adj = bits(edges);
    return edges.some(([u, v]) => (adj[u] & adj[v]) !== 0);
  }
  // 简单连通平面图（V ≥ 3）的边数上界：一般 3V−6；没有三角形时每个面的次数至少是 4，上界是 2V−4
  function edgeBound(n, edges) {
    const triangle = hasTriangle(edges);
    return { triangle, general: 3 * n - 6, limit: triangle ? 3 * n - 6 : 2 * n - 4 };
  }
  // 路口离不相干的路太近，看上去像是路穿过了路口。数出这样的情形
  function tooClose(points, edges, gap) {
    const distance = (p, a, b) => {
      const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
    };
    return points.reduce((sum, p, v) => sum + edges.filter(([a, b]) => a !== v && b !== v && distance(p, points[a], points[b]) < gap).length, 0);
  }
  // 给平面图找一种没有交叉的直线画法：在格点上换位置，变好就保留。随机数固定，每次结果相同。
  // 先要求没有交叉，再要求路不贴着别的路口；后一条做不到时，用贴得最少的画法。不是平面图时返回 null
  function flatLayout(n, edges, width, height) {
    if (!isPlanar(edges)) return null;
    let seed = 20270419;
    const random = k => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 2147483648 * k); };
    const spots = [];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) spots.push({ x: width * (0.08 + 0.14 * c), y: height * (0.1 + 0.19 * r) + (c % 2 ? height * 0.03 : 0) });
    const cost = points => crossings(points, edges).length * 100 + tooClose(points, edges, 34);
    let best = null, least = 100;
    for (let round = 0; round < 40 && least; round++) {
      const order = spots.map((_, i) => i);
      for (let i = order.length - 1; i > 0; i--) { const j = random(i + 1); [order[i], order[j]] = [order[j], order[i]]; }
      const layout = () => Array.from({ length: n }, (_, v) => ({ ...spots[order[v]] }));
      let now = cost(layout());
      for (let step = 0; step < 700 && now; step++) {
        const a = random(n), b = random(spots.length);
        [order[a], order[b]] = [order[b], order[a]];
        const next = cost(layout());
        if (next > now && random(1000) >= 30) [order[a], order[b]] = [order[b], order[a]];
        else now = next;
      }
      if (now < least) { least = now; best = layout(); }
    }
    return best;
  }

  const api = { crossings, components, faces, isPlanar, kuratowski, hasTriangle, edgeBound, tooClose, flatLayout };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.PlanarGeometry = api;
})(typeof window === "undefined" ? globalThis : window);
