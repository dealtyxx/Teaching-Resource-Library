/* 7.11 城市交通网络：路段用时、最短路线（Dijkstra）、割边、封路绕行。只有计算，不碰页面，可在 Node 里直接测试。
   路段写法：{ id, u, v }；带权路段再加 w（分钟，正整数）。 */
(function (root) {
  "use strict";

  // 每条路段的基本用时 2 至 5 分钟，由位置决定，刷新后不变；共用路段另加拥堵用时，信号协调后减半（向上取整）
  function roadTime(edge, type, pressure, coordinated) {
    const [r, c] = edge.u.slice(1).split("_").map(Number);
    const base = 2 + (r * 3 + c * 5 + (edge.v === "n" + (r + 1) + "_" + c ? 1 : 0)) % 4;
    return type === "shared" ? base + (coordinated ? Math.ceil(pressure / 2) : pressure) : base;
  }
  // 出行方式决定能走哪些路段：骑行 G1，驾车 G2，两种都可 G1 ∪ G2
  function usable(edges, bike, car, mode) {
    return edges.filter(e => mode === "bike" ? bike.has(e.id) : mode === "car" ? car.has(e.id) : bike.has(e.id) || car.has(e.id));
  }
  function verticesOf(edges) {
    return [...new Set(edges.flatMap(e => [e.u, e.v]))].sort();
  }
  // Dijkstra：每次确定用时最小的路口，再用它更新相邻路口（边权都是正数）
  function shortestRoute(edges, s, t) {
    const dist = new Map([[s, 0]]), via = new Map(), settled = [];
    for (;;) {
      let u = null;
      for (const [v, d] of dist) if (!settled.includes(v) && (u === null || d < dist.get(u) || (d === dist.get(u) && v < u))) u = v;
      if (u === null) return { time: Infinity, path: [], roads: [], settled };
      settled.push(u);
      if (u === t) break;
      for (const e of edges) {
        const v = e.u === u ? e.v : e.v === u ? e.u : null;
        if (v === null || settled.includes(v)) continue;
        const d = dist.get(u) + e.w;
        if (!dist.has(v) || d < dist.get(v)) { dist.set(v, d); via.set(v, { from: u, edge: e }); }
      }
    }
    const path = [t], roads = [];
    while (path[0] !== s) { const step = via.get(path[0]); roads.unshift(step.edge); path.unshift(step.from); }
    return { time: dist.get(t), path, roads, settled };
  }
  // 割边：删去后两端不再相通
  function bridges(edges) {
    return edges.filter(e => {
      const rest = edges.filter(x => x !== e), seen = new Set([e.u]), stack = [e.u];
      while (stack.length) {
        const at = stack.pop();
        for (const x of rest) {
          const next = x.u === at ? x.v : x.v === at ? x.u : null;
          if (next !== null && !seen.has(next)) { seen.add(next); stack.push(next); }
        }
      }
      return !seen.has(e.v);
    });
  }
  // 最短路线上的每条路段单独封闭后的最短用时（没有别的路线时是 Infinity）
  function closures(edges, s, t) {
    const best = shortestRoute(edges, s, t);
    return best.roads.map(road => {
      const other = shortestRoute(edges.filter(e => e !== road), s, t);
      return { road, time: other.time, delay: other.time - best.time };
    });
  }

  const api = { roadTime, usable, verticesOf, shortestRoute, bridges, closures };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.TrafficRoute = api;
})(typeof window === "undefined" ? globalThis : window);
