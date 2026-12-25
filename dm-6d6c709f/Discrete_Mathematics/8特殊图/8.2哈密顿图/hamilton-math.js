/* 8.2 哈密顿图：按类型随机出图、回溯搜索、割点。只有计算，不碰页面，可在 Node 里直接测试。
   顶点是 0 至 n−1，边是 [u, v]。 */
(function (root) {
  "use strict";

  function neighbours(n, edges) {
    const adj = Array.from({ length: n }, () => []);
    edges.forEach(([u, v]) => { adj[u].push(v); adj[v].push(u); });
    return adj.map(list => list.sort((a, b) => a - b));
  }
  // 从 start 出发回溯搜索；circuit 为真时要求最后能回到起点。tries 是试走的步数
  function search(n, edges, start, circuit) {
    const adj = neighbours(n, edges), path = [start];
    let tries = 0;
    const go = v => {
      if (path.length === n) return !circuit || adj[v].includes(start);
      for (const w of adj[v]) {
        if (path.includes(w)) continue;
        tries++;
        path.push(w);
        if (go(w)) return true;
        path.pop();
      }
      return false;
    };
    return go(start) ? { path: path.slice(), tries } : { path: null, tries };
  }
  function anyPath(n, edges) {
    for (let s = 0; s < n; s++) { const { path } = search(n, edges, s, false); if (path) return path; }
    return null;
  }
  function cutVertices(n, edges) {
    const adj = neighbours(n, edges);
    const pieces = gone => {
      const seen = new Set();
      let count = 0;
      for (let s = 0; s < n; s++) {
        if (s === gone || seen.has(s)) continue;
        count++;
        seen.add(s);
        const stack = [s];
        while (stack.length) for (const w of adj[stack.pop()]) if (w !== gone && !seen.has(w)) { seen.add(w); stack.push(w); }
      }
      return count;
    };
    const before = pieces(-1);
    return adj.map((_, v) => v).filter(v => pieces(v) > before);
  }
  function shuffle(list, random) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  // circuit：一条随机回路加弦；path：从 0 出发的通路，终点度为 1，所以没有回路；none：两个圈共用一个割点，所以没有回路
  function randomGraph(kind, random) {
    const n = kind === "none" ? 7 : 6, set = new Map();
    const key = (u, v) => Math.min(u, v) + "-" + Math.max(u, v);
    const add = (u, v) => set.set(key(u, v), [Math.min(u, v), Math.max(u, v)]);
    const ring = list => list.forEach((v, i) => add(v, list[(i + 1) % list.length]));
    const chords = (list, k) => {
      const free = list.flatMap((u, i) => list.slice(i + 1).filter(v => !set.has(key(u, v))).map(v => [u, v]));
      shuffle(free, random).slice(0, k).forEach(([u, v]) => add(u, v));
    };
    if (kind === "circuit") {
      const order = shuffle([0, 1, 2, 3, 4, 5], random);
      ring(order);
      chords(order, 2 + Math.floor(random() * 2));
    } else if (kind === "path") {
      const order = [0].concat(shuffle([1, 2, 3, 4, 5], random));
      order.slice(1).forEach((v, i) => add(order[i], v));
      chords(order.slice(0, 5), 2);
    } else {
      const order = shuffle([0, 1, 2, 3, 4, 5, 6], random), k = 3 + Math.floor(random() * 2);
      const one = order.slice(0, k), two = [order[0]].concat(order.slice(k));
      ring(one);
      ring(two);
      chords(one.length > two.length ? one : two, 1);
    }
    return { n, edges: [...set.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]) };
  }

  const api = { neighbours, search, anyPath, cutVertices, randomGraph };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.HamiltonMath = api;
})(typeof window === "undefined" ? globalThis : window);
