/* 进阶层用的四个格、各自的一个子格，以及从格 L 到 L 的几个映射（教材定义 11.2.3、11.2.4）。
   上、下确界和各种判断都由 11.4 的 lattice_math.js 按定义算出，不在这里写死。纯计算，不接触页面。 */
(function (root) {
  'use strict';
  const M = typeof module !== 'undefined' && module.exports ? require('../11.4格定义及性质/lattice_math.js') : root.LatticeMath;
  const UPSIDE = '上下颠倒';
  const EXAMPLES = {
    d4: { type: '链格', features: '全序、分配', labels: ['1', '2', '4'], covers: [['1', '2'], ['2', '4']], subset: ['1', '2'],
      at: [[250, 300], [250, 200], [250, 100]],
      maps: [['恒等映射 f(x) = x', (L, x) => x], ['f(x) = x ∨ 2', (L, x) => M.join(L, x, 1)], [UPSIDE + '：1 与 4 互换', (L, x) => 2 - x]] },
    b2: { type: '布尔格', features: '有补、分配', labels: ['⊥', 'a', 'b', '⊤'], covers: [['⊥', 'a'], ['⊥', 'b'], ['a', '⊤'], ['b', '⊤']], subset: ['⊥', 'a', '⊤'],
      at: [[250, 320], [180, 220], [320, 220], [250, 120]],
      maps: [['恒等映射 f(x) = x', (L, x) => x], ['f(x) = x ∧ a', (L, x) => M.meet(L, x, 1)], ['⊥ 映到 ⊥，其余都映到 ⊤', (L, x) => x ? 3 : 0], [UPSIDE + '：⊥ 与 ⊤ 互换', (L, x) => [3, 1, 2, 0][x]]] },
    chain: { type: '全序格', features: '全序、分配', labels: ['0', '1', '2', '3'], covers: [['0', '1'], ['1', '2'], ['2', '3']], subset: ['0', '1', '2'],
      at: [[250, 320], [250, 240], [250, 160], [250, 80]],
      maps: [['恒等映射 f(x) = x', (L, x) => x], ['f(x) = x ∧ 2', (L, x) => M.meet(L, x, 2)], [UPSIDE + '：f(x) = 3 − x', (L, x) => 3 - x]] },
    diamond: { type: '模格', features: '模格、非分配', labels: ['0', 'a', 'b', 'c', '1'], subset: ['0', 'a', '1'],
      covers: [['0', 'a'], ['0', 'b'], ['0', 'c'], ['a', '1'], ['b', '1'], ['c', '1']], at: [[250, 340], [150, 220], [250, 220], [350, 220], [250, 100]],
      maps: [['恒等映射 f(x) = x', (L, x) => x], ['轮换 a → b → c → a', (L, x) => [0, 2, 3, 1, 4][x]], ['f(x) = x ∨ a', (L, x) => M.join(L, x, 1)], ['f(x) = x ∧ a', (L, x) => M.meet(L, x, 1)]] }
  };
  Object.values(EXAMPLES).forEach(e => {
    e.lattice = M.fromCovers('L', e.labels, e.covers);
    e.members = e.subset.map(s => e.labels.indexOf(s));
    e.maps = e.maps.map(([name, rule]) => ({ name, f: e.lattice.ids.map(x => rule(e.lattice, x)) }));
  });
  const OPS = { '∨': M.join, '∧': M.meet };
  /** 一对元素上比较 f(a∘b) 与 f(a)∘f(b)，写成一句话。 */
  function compare(e, f, op, a, b) {
    const L = e.lattice, n = i => e.labels[i], c = OPS[op](L, a, b), left = f[c], right = OPS[op](L, f[a], f[b]);
    return { left, right, equal: left === right, text: `f(${n(a)} ${op} ${n(b)}) = f(${n(c)}) = ${n(left)}，f(${n(a)}) ${op} f(${n(b)}) = ${n(f[a])} ${op} ${n(f[b])} = ${n(right)}，${left === right ? '相等' : '不相等'}` };
  }
  /** 映射的结论：格同构、格同态，或者不是格同态（附反例）。 */
  function verdict(e, f) {
    const r = M.mapReport(e.lattice, e.lattice, f), one = new Set(f).size === f.length;
    const line = (op, hit) => hit ? `不保 ${op}：${compare(e, f, op, hit.a, hit.b).text}。` : `保 ${op}：对所有元素都成立。`;
    return { kind: r.homomorphism ? (one ? '格同构' : '格同态') : '不是格同态', joins: !r.joins, meets: !r.meets, join: line('∨', r.joins), meet: line('∧', r.meets) };
  }
  const api = { EXAMPLES, OPS, compare, verdict };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LatticeMaps = api;
})(typeof self !== 'undefined' ? self : this);
