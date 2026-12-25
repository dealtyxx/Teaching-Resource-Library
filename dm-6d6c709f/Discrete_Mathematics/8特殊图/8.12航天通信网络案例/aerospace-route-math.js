/* 8.12 航天通信网络：最小生成树（Kruskal）、最短路（Dijkstra）、骨干树上的唯一通路。只有计算，可在 Node 里直接测试。
   链路写法：{ u, v, weight }，顶点是 0 至 n−1。 */
(function (root) {
  "use strict";

  function kruskal(n, edges) {
    const parent = Array.from({ length: n }, (_, i) => i);
    const find = x => parent[x] === x ? x : (parent[x] = find(parent[x]));
    return [...edges].sort((a, b) => a.weight - b.weight).filter(e => {
      const a = find(e.u), b = find(e.v);
      if (a === b) return false;
      parent[a] = b;
      return true;
    });
  }
  function shortestPath(n, edges, s, t) {
    const dist = Array(n).fill(Infinity), prev = Array(n).fill(null), open = new Set(dist.keys());
    dist[s] = 0;
    while (open.size) {
      const u = [...open].reduce((a, b) => dist[b] < dist[a] ? b : a);
      open.delete(u);
      if (dist[u] === Infinity || u === t) break;
      edges.forEach(e => {
        const v = e.u === u ? e.v : e.v === u ? e.u : -1;
        if (v >= 0 && open.has(v) && dist[u] + e.weight < dist[v]) { dist[v] = dist[u] + e.weight; prev[v] = u; }
      });
    }
    if (dist[t] === Infinity) return { cost: Infinity, path: [] };
    const path = [t];
    while (path[0] !== s) path.unshift(prev[path[0]]);
    return { cost: dist[t], path };
  }
  // 树上两点之间只有一条通路，所以在树的边里求最短路得到的就是它
  function compare(n, edges, s, t) {
    return { network: shortestPath(n, edges, s, t), tree: shortestPath(n, kruskal(n, edges), s, t) };
  }

  const api = { kruskal, shortestPath, compare };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.AerospaceRoute = api;
})(typeof window === "undefined" ? globalThis : window);
