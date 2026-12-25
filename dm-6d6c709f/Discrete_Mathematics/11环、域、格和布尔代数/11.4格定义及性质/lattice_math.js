/* 有限格的计算（教材定义 11.2.1、11.2.3、11.2.4、11.2.5、11.2.6、11.2.8 与定理 11.2.2）。纯计算，不接触页面。
   11.4、11.5、11.6 的基础层和拓展层共用。元素用下标表示，labels[i] 是它的写法，le[i][j] 表示 i ≤ j。
   上、下确界一律按定义在全部上、下界里找，不套用 lcm、gcd，所以缺少元素时会如实得到“没有”。 */
(function (root) {
  'use strict';
  const range = n => Array.from({ length: n }, (_, i) => i);

  function make(name, labels, leq) {
    const ids = range(labels.length);
    return { name, labels, ids, le: ids.map(i => ids.map(j => !!leq(i, j))) };
  }
  /** n 的全部正因数，包括 1 和 n 自身。 */
  function divisors(n) { return range(n + 1).slice(1).filter(d => n % d === 0); }
  function divisorLattice(n) {
    const v = divisors(n), L = make('D(' + n + ')', v.map(String), (i, j) => v[j] % v[i] === 0);
    L.values = v;
    return L;
  }
  /** 幂集格：先按元素个数、再按字母顺序排列子集。 */
  function subsetLattice(letters) {
    const size = m => range(letters.length).filter(k => m >> k & 1).length;
    const masks = range(1 << letters.length).sort((a, b) => size(a) - size(b) || a - b);
    const L = make('P({' + letters.join(',') + '})',
      masks.map(m => m ? '{' + letters.filter((_, k) => m >> k & 1).join(',') + '}' : '∅'), (i, j) => (masks[i] & masks[j]) === masks[i]);
    L.values = masks;
    return L;
  }
  /** 由覆盖关系（下 → 上）生成偏序。 */
  function fromCovers(name, labels, pairs) {
    const up = labels.map(() => new Set());
    pairs.forEach(([lo, hi]) => up[labels.indexOf(lo)].add(labels.indexOf(hi)));
    const reach = i => { const seen = new Set([i]), todo = [i]; while (todo.length) up[todo.pop()].forEach(j => { if (!seen.has(j)) { seen.add(j); todo.push(j); } }); return seen; };
    const above = labels.map((_, i) => reach(i));
    return make(name, labels, (i, j) => above[i].has(j));
  }
  const NAMED = {
    chain: () => fromCovers('链', ['0', 'a', 'b', '1'], [['0', 'a'], ['a', 'b'], ['b', '1']]),
    diamond: () => fromCovers('菱形格 M₃', ['0', 'a', 'b', 'c', '1'], [['0', 'a'], ['0', 'b'], ['0', 'c'], ['a', '1'], ['b', '1'], ['c', '1']]),
    pentagon: () => Object.assign(fromCovers('五边形格 N₅', ['0', 'a', 'b', 'c', '1'], [['0', 'a'], ['a', 'b'], ['b', '1'], ['0', 'c'], ['c', '1']]),
      { place: [[.5, 0], [.28, .34], [.28, .68], [.74, .5], [.5, 1]] }),
    boolean: () => fromCovers('布尔格 B₃', ['0', 'a', 'b', 'c', 'ab', 'ac', 'bc', '1'],
      [['0', 'a'], ['0', 'b'], ['0', 'c'], ['a', 'ab'], ['a', 'ac'], ['b', 'ab'], ['b', 'bc'], ['c', 'ac'], ['c', 'bc'], ['ab', '1'], ['ac', '1'], ['bc', '1']]),
    types: () => fromCovers('类型格', ['never', 'int', 'float', 'str', 'number', 'any'],
      [['never', 'int'], ['never', 'float'], ['never', 'str'], ['int', 'number'], ['float', 'number'], ['number', 'any'], ['str', 'any']])
  };
  const named = type => NAMED[type]();

  /** 最大下界、最小上界；不存在时为 null。 */
  function meet(L, i, j) {
    const low = L.ids.filter(x => L.le[x][i] && L.le[x][j]);
    const g = low.find(x => low.every(y => L.le[y][x]));
    return g === undefined ? null : g;
  }
  function join(L, i, j) {
    const up = L.ids.filter(x => L.le[i][x] && L.le[j][x]);
    const l = up.find(x => up.every(y => L.le[x][y]));
    return l === undefined ? null : l;
  }
  const isLattice = L => L.ids.every(i => L.ids.every(j => meet(L, i, j) !== null && join(L, i, j) !== null));
  const bottom = L => L.ids.find(i => L.ids.every(j => L.le[i][j]));
  const top = L => L.ids.find(i => L.ids.every(j => L.le[j][i]));
  const complements = (L, x) => L.ids.filter(y => meet(L, x, y) === bottom(L) && join(L, x, y) === top(L));

  /** 下面三个函数返回第一处反例；返回 null 表示性质成立。 */
  function distributiveFailure(L) {
    for (const a of L.ids) for (const b of L.ids) for (const c of L.ids) {
      const left = meet(L, a, join(L, b, c)), right = join(L, meet(L, a, b), meet(L, a, c));
      if (left !== right) return { a, b, c, left, right };
    }
    return null;
  }
  function modularFailure(L) {
    for (const a of L.ids) for (const b of L.ids) for (const c of L.ids) {
      if (!L.le[a][c]) continue;
      const left = join(L, a, meet(L, b, c)), right = meet(L, join(L, a, b), c);
      if (left !== right) return { a, b, c, left, right };
    }
    return null;
  }
  function uncomplemented(L) { const x = L.ids.find(i => !complements(L, i).length); return x === undefined ? null : x; }

  /** 定理 11.2.2：非空子集对母格的 ∧、∨ 封闭就是子格。返回 null（是子格）或第一处出界的运算。 */
  function sublatticeFailure(L, subset) {
    if (!subset.length) return { empty: true };
    for (const a of subset) for (const b of subset) for (const [op, f] of [['∧', meet], ['∨', join]]) {
      const value = f(L, a, b);
      if (!subset.includes(value)) return { a, b, op, value };
    }
    return null;
  }
  /** 映射 f（数组：下标 → 下标）是否保序、保 ∧、保 ∨；失败时给出反例。 */
  function mapReport(L, M, f) {
    const find = test => { for (const a of L.ids) for (const b of L.ids) { const r = test(a, b); if (r) return Object.assign({ a, b }, r); } return null; };
    const op = g => find((a, b) => { const left = f[g(L, a, b)], right = g(M, f[a], f[b]); return left === right ? null : { left, right }; });
    const order = find((a, b) => L.le[a][b] && !M.le[f[a]][f[b]] ? {} : null), meets = op(meet), joins = op(join);
    return { order, meets, joins, homomorphism: !meets && !joins };
  }

  /** 哈斯图：覆盖关系，以及每个元素的位置（x、y 在 0 到 1 之间，y = 0 在最下方）。 */
  function covers(L) {
    const lt = (i, j) => i !== j && L.le[i][j], out = [];
    for (const i of L.ids) for (const j of L.ids) if (lt(i, j) && !L.ids.some(k => lt(i, k) && lt(k, j))) out.push([i, j]);
    return out;
  }
  function heights(L) {
    const memo = {}, h = i => memo[i] !== undefined ? memo[i] : (memo[i] = Math.max(0, ...L.ids.filter(j => j !== i && L.le[j][i]).map(j => h(j) + 1)));
    return L.ids.map(h);
  }
  function layout(L) {
    if (L.place) return L.place;
    const h = heights(L), most = Math.max(...h) || 1;
    return L.ids.map(i => { const row = L.ids.filter(j => h[j] === h[i]); return [(row.indexOf(i) + 1) / (row.length + 1), h[i] / most]; });
  }
  const api = { divisors, divisorLattice, subsetLattice, fromCovers, named, meet, join, isLattice, bottom, top, complements, distributiveFailure,
    modularFailure, uncomplemented, sublatticeFailure, mapReport, covers, heights, layout };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LatticeMath = api;
})(typeof self !== 'undefined' ? self : this);
