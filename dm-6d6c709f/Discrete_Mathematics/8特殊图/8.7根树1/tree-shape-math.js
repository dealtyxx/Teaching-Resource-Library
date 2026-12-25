/* 8.7 根树：随机树形、最大堆、节点数上界、画图位置。只有计算，不碰页面，可在 Node 里直接测试。
   树形写法：数组，第 i 项是 { parent, side }，按层序排列，根的 parent 是 −1，side 是 "left"、"right" 或 null。 */
(function (root) {
  "use strict";

  // 同一个种子总是得到同一串数，改变窗口大小时树不会变
  function seeded(seed) {
    let s = (seed * 7919 + 104729) % 2147483646 + 1;
    return () => (s = s * 48271 % 2147483647) / 2147483647;
  }
  function shuffle(list, random) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  // 任意先后顺序的节点改成层序编号，左孩子在前
  function levelOrder(items) {
    const kids = items.map(() => []);
    items.forEach((it, i) => { if (it.parent >= 0) kids[it.parent].push(i); });
    const order = [0];
    for (let k = 0; k < order.length; k++) order.push(...kids[order[k]].sort((a, b) => items[a].side === items[b].side ? a - b : items[a].side === "left" ? -1 : 1));
    const at = new Map(order.map((old, i) => [old, i]));
    return order.map(old => ({ parent: items[old].parent < 0 ? -1 : at.get(items[old].parent), side: items[old].side }));
  }
  function depths(shape) {
    const d = [];
    shape.forEach((it, i) => { d[i] = it.parent < 0 ? 0 : d[it.parent] + 1; });
    return d;
  }
  // 完全 m 叉树：除最后一层外每层填满，最后一层从左到右排列
  function completeShape(n, m) {
    return Array.from({ length: n }, (_, i) => ({ parent: i ? Math.floor((i - 1) / m) : -1, side: i && m === 2 ? (i % 2 ? "left" : "right") : null }));
  }
  function isComplete(shape) {
    return shape.every((it, i) => i === 0 || it.parent === Math.floor((i - 1) / 2) && it.side === (i % 2 ? "left" : "right"));
  }
  // 二叉树：每次在随机的空位添一个节点，直到得到一棵不是完全二叉树的树
  function binaryShape(n, random, maxHeight) {
    for (;;) {
      const items = [{ parent: -1, side: null, depth: 0 }];
      while (items.length < n) {
        const free = items.flatMap((it, i) => it.depth >= maxHeight ? [] : ["left", "right"].filter(side => !items.some(c => c.parent === i && c.side === side)).map(side => ({ parent: i, side, depth: it.depth + 1 })));
        items.push(free[Math.floor(random() * free.length)]);
      }
      const shape = levelOrder(items);
      if (!isComplete(shape)) return shape;
    }
  }
  // 严格二叉树：每个节点有 0 或 2 个子节点，节点数是奇数
  function strictShape(n, random, maxHeight) {
    const items = [{ parent: -1, side: null, depth: 0 }];
    while (items.length < n) {
      const leaves = items.map((it, i) => i).filter(i => items[i].depth < maxHeight && !items.some(c => c.parent === i));
      const parent = leaves[Math.floor(random() * leaves.length)], depth = items[parent].depth + 1;
      items.push({ parent, side: "left", depth }, { parent, side: "right", depth });
    }
    return levelOrder(items);
  }
  // 根树：孩子个数没有规定，这里每个节点最多取 3 个，图才放得下
  function rootedShape(n, random, maxHeight) {
    const items = [{ parent: -1, side: null, depth: 0 }];
    while (items.length < n) {
      const open = items.map((it, i) => i).filter(i => items[i].depth < maxHeight && items.filter(c => c.parent === i).length < 3);
      const parent = open[Math.floor(random() * open.length)];
      items.push({ parent, side: null, depth: items[parent].depth + 1 });
    }
    return levelOrder(items);
  }
  // 逐个插入并上浮，得到最大堆
  function maxHeap(values) {
    const a = [];
    values.forEach(v => {
      a.push(v);
      for (let i = a.length - 1, p; i > 0 && a[p = Math.floor((i - 1) / 2)] < a[i]; i = p) [a[i], a[p]] = [a[p], a[i]];
    });
    return a;
  }
  // 依次插入各值得到的二叉搜索树的高度
  function searchTreeHeight(values) {
    const child = new Map();
    let best = 0;
    values.slice(1).forEach(v => {
      for (let at = values[0], depth = 1; ; depth++) {
        const key = at + (v < at ? "L" : "R");
        if (!child.has(key)) { child.set(key, v); best = Math.max(best, depth); break; }
        at = child.get(key);
      }
    });
    return best;
  }
  // 每个节点最多 m 个子节点、高度为 h 的树最多有 1 + m + … + m^h 个节点
  function capacity(m, h) {
    let sum = 0;
    for (let k = 0; k <= h; k++) sum += Math.pow(m, k);
    return sum;
  }
  // 横坐标：二叉树按中序排，其他树的叶子依次排开、父节点取孩子的中点。同层节点至少相距 2 个单位
  function layout(shape) {
    const kids = shape.map(() => []), depth = depths(shape), x = [];
    shape.forEach((it, i) => { if (it.parent >= 0) kids[it.parent].push(i); });
    let next = 0;
    if (shape.some(it => it.side)) {
      const go = v => {
        const at = side => kids[v].find(c => shape[c].side === side);
        if (at("left") !== undefined) go(at("left"));
        x[v] = next++;
        if (at("right") !== undefined) go(at("right"));
      };
      go(0);
    } else {
      const go = v => {
        kids[v].forEach(go);
        if (kids[v].length) x[v] = (x[kids[v][0]] + x[kids[v][kids[v].length - 1]]) / 2;
        else { x[v] = next; next += 2; }
      };
      go(0);
    }
    return shape.map((_, i) => ({ x: x[i], depth: depth[i] }));
  }

  const api = { seeded, shuffle, levelOrder, depths, completeShape, isComplete, binaryShape, strictShape, rootedShape, maxHeap, searchTreeHeight, capacity, layout };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.TreeShape = api;
})(typeof window === "undefined" ? globalThis : window);
