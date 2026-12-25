/* 7.9 连通性进阶：割点、割边、N−1 检查、连通度、扩大路径法、有向图连通类型。只有计算，不碰页面，可在 Node 里直接测试。
   图的写法：ids 是顶点名数组，edges 是 [u, v] 数组。 */
(function (root) {
  "use strict";

  function neighbours(ids, edges, directed) {
    const adj = new Map(ids.map(v => [v, []]));
    edges.forEach(([u, v]) => { adj.get(u).push(v); if (!directed) adj.get(v).push(u); });
    return adj;
  }
  function reach(adj, start) {
    const seen = new Set([start]), stack = [start];
    while (stack.length) for (const w of adj.get(stack.pop())) if (!seen.has(w)) { seen.add(w); stack.push(w); }
    return seen;
  }
  function connected(ids, edges) {
    return ids.length < 2 || reach(neighbours(ids, edges), ids[0]).size === ids.length;
  }
  // 连通分量：每个分量是一组顶点名
  function components(ids, edges) {
    const adj = neighbours(ids, edges), left = new Set(ids), parts = [];
    for (const v of ids) if (left.has(v)) { const part = reach(adj, v); part.forEach(w => left.delete(w)); parts.push(ids.filter(w => part.has(w))); }
    return parts;
  }
  const without = (ids, edges, v) => [ids.filter(w => w !== v), edges.filter(e => !e.includes(v))];
  // 割点、割边：删去以后连通分量数增加
  function cutVertices(ids, edges) {
    const before = components(ids, edges).length;
    return ids.filter(v => components(...without(ids, edges, v)).length > before);
  }
  function cutEdges(ids, edges) {
    const before = components(ids, edges).length;
    return edges.filter((_, i) => components(ids, edges.filter((_, j) => j !== i)).length > before);
  }
  // N−1 准则：图连通，并且任一顶点或任一条边失效后，余下的图仍连通
  function nMinusOne(ids, edges) {
    const vertices = ids.filter(v => !connected(...without(ids, edges, v)));
    const links = edges.filter((_, i) => !connected(ids, edges.filter((_, j) => j !== i)));
    return { ok: connected(ids, edges) && !vertices.length && !links.length, vertices, edges: links, checked: ids.length + edges.length };
  }
  // 边数最少的通路（广度优先），没有通路时返回 null
  function shortestPath(ids, edges, from, to) {
    const adj = neighbours(ids, edges), paths = new Map([[from, [from]]]), queue = [from];
    while (queue.length) { const v = queue.shift(); if (v === to) return paths.get(v); for (const w of adj.get(v)) if (!paths.has(w)) { paths.set(w, paths.get(v).concat(w)); queue.push(w); } }
    return null;
  }
  function* subsets(items, k, from = 0, chosen = []) {
    if (chosen.length === k) { yield chosen.slice(); return; }
    for (let i = from; i <= items.length - (k - chosen.length); i++) yield* subsets(items, k, i + 1, chosen.concat([items[i]]));
  }
  // κ：最少删几个顶点，使剩下的图不连通或只剩一个顶点（完全图约定 κ = n−1）
  function vertexCut(ids, edges) {
    if (!connected(ids, edges)) return { size: 0, cut: [], disconnects: true };
    for (let k = 1; k < ids.length - 1; k++) {
      for (const cut of subsets(ids, k)) {
        const rest = ids.filter(v => !cut.includes(v));
        if (!connected(rest, edges.filter(([u, v]) => rest.includes(u) && rest.includes(v)))) return { size: k, cut, disconnects: true };
      }
    }
    return { size: Math.max(0, ids.length - 1), cut: ids.slice(0, Math.max(0, ids.length - 1)), disconnects: false };
  }
  // λ：最少删几条边，使图不连通
  function edgeCut(ids, edges) {
    if (ids.length < 2 || !connected(ids, edges)) return { size: 0, cut: [] };
    for (let k = 1; k <= edges.length; k++) {
      for (const cut of subsets(edges.map((_, i) => i), k)) {
        if (!connected(ids, edges.filter((_, i) => !cut.includes(i)))) return { size: k, cut: cut.map(i => edges[i]) };
      }
    }
    return { size: 0, cut: [] };
  }
  function minDegree(ids, edges) {
    return Math.min(...ids.map(v => edges.filter(e => e[0] === v || e[1] === v).length));
  }
  // 扩大路径法（教材算法 7.2.1）：先在终点一端、再在起点一端添加没有走过的相邻顶点，直到两端都不能扩展
  function maximalPath(ids, edges, start) {
    const adj = neighbours(ids, edges), path = [start], steps = [{ end: "start", added: start, path: [start] }];
    for (const end of ["tail", "head"]) {
      for (;;) {
        const at = end === "tail" ? path[path.length - 1] : path[0];
        const next = adj.get(at).find(v => !path.includes(v));
        if (next === undefined) break;
        if (end === "tail") path.push(next); else path.unshift(next);
        steps.push({ end, added: next, path: path.slice() });
      }
    }
    return { path, steps };
  }
  // 最长初级通路的边数（逐一搜索，只用于小图）
  function longestPathLength(ids, edges) {
    const adj = neighbours(ids, edges);
    const walk = (v, used) => Math.max(0, ...adj.get(v).filter(w => !used.has(w)).map(w => 1 + walk(w, new Set(used).add(w))));
    return Math.max(...ids.map(v => walk(v, new Set([v]))));
  }
  // 有向图：强连通 ⇒ 单向连通 ⇒ 弱连通
  function directedKind(ids, edges) {
    const adj = neighbours(ids, edges, true), to = new Map(ids.map(v => [v, reach(adj, v)]));
    const pairs = ids.flatMap((u, i) => ids.slice(i + 1).map(v => [u, v]));
    if (pairs.every(([u, v]) => to.get(u).has(v) && to.get(v).has(u))) return "strong";
    if (pairs.every(([u, v]) => to.get(u).has(v) || to.get(v).has(u))) return "unilateral";
    return connected(ids, edges) ? "weak" : "none";
  }

  const api = { vertexCut, edgeCut, minDegree, maximalPath, longestPathLength, directedKind, connected, components, cutVertices, cutEdges, nMinusOne, shortestPath };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.ConnectivityMath = api;
})(typeof window === "undefined" ? globalThis : window);
