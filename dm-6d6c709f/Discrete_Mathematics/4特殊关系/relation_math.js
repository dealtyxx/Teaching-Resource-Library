/* 第 4 章互动页共用的计算：映射、次序、排队。纯函数，不接触页面。 */
(function (root) {
  'use strict';

  // ---- 映射：对象 {x: y}，没有像的 x 不出现 ----

  /** 先 f 后 g，即 g∘f。中途断开的 x 没有像。 */
  const compose = (f, g, domain) =>
    Object.fromEntries(domain.filter(x => f[x] !== undefined && g[f[x]] !== undefined).map(x => [x, g[f[x]]]));

  /** 检查 f: domain → codomain。undefinedAt 是没有像的元素，collision 是像相同的两个元素，missed 是没有原像的元素。 */
  function kind(f, domain, codomain) {
    const first = new Map();
    let collision = null;
    for (const x of domain) {
      if (f[x] === undefined) continue;
      if (!first.has(f[x])) first.set(f[x], x);
      else if (!collision) collision = { a: first.get(f[x]), b: x, y: f[x] };
    }
    const undefinedAt = domain.filter(x => f[x] === undefined), missed = codomain.filter(y => !first.has(y));
    const total = !undefinedAt.length;
    return { total, undefinedAt, collision, missed, injective: total && !collision, surjective: total && !missed.length,
      bijective: total && !collision && !missed.length };
  }

  /** 关系 f（x 对应一个数组）为什么不是函数：lost 是没有输出的输入，twice 是输出不止一个的输入。 */
  const functionFaults = (f, domain) => ({ lost: domain.filter(x => !f[x].length), twice: domain.filter(x => f[x].length > 1) });
  /** 从 a 个元素到 b 个元素造一个指定类型的函数，第 i 个输入对应第 out[i] 个输出；造不出来时返回 null。 */
  function buildMap(type, a, b) {
    const inputs = Array.from({ length: a }, (_, i) => i);
    if (type === 'injective') return a > b ? null : inputs;
    if (type === 'surjective') return a < b ? null : inputs.map(i => i % b);
    if (type === 'bijective') return a === b ? inputs : null;
    return a < 2 || b < 2 ? null : inputs.map(i => i < 2 ? 0 : Math.min(i - 1, b - 2));
  }

  const inverse = f => Object.fromEntries(Object.entries(f).map(([x, y]) => [y, x]));

  // ---- 次序：items 上的关系 rel(a, b) ----

  function orderProps(items, rel) {
    const pairs = items.flatMap(a => items.map(b => [a, b])), differ = pairs.filter(([a, b]) => a !== b);
    return {
      reflexive: items.every(a => rel(a, a)), irreflexive: items.every(a => !rel(a, a)),
      mutual: differ.find(([a, b]) => rel(a, b) && rel(b, a)) || null,
      incomparable: differ.find(([a, b]) => !rel(a, b) && !rel(b, a)) || null,
      transitive: pairs.every(([a, b]) => !rel(a, b) || items.every(c => !rel(b, c) || rel(a, c)))
    };
  }
  const below = (rel, a, b) => a !== b && rel(a, b);
  const minimal = (items, rel) => items.filter(b => !items.some(a => below(rel, a, b)));
  const maximal = (items, rel) => items.filter(a => !items.some(b => below(rel, a, b)));
  /** 最小元：与其余每个元素可比，并且在它们之前。没有时为 undefined。 */
  const least = (items, rel) => items.find(a => items.every(b => a === b || rel(a, b)));
  const greatest = (items, rel) => items.find(a => items.every(b => a === b || rel(b, a)));
  function subsetWithoutLeast(items, rel) {
    for (let mask = 1; mask < 1 << items.length; mask++) {
      const subset = items.filter((_, i) => mask >> i & 1);
      if (least(subset, rel) === undefined) return subset;
    }
    return null;
  }
  const covers = (items, rel) => items.flatMap(a => items.filter(b =>
    below(rel, a, b) && !items.some(c => below(rel, a, c) && below(rel, c, b))).map(b => [a, b]));
  const join = (items, rel, a, b) => least(items.filter(x => rel(a, x) && rel(b, x)), rel);
  const meet = (items, rel, a, b) => greatest(items.filter(x => rel(x, a) && rel(x, b)), rel);
  /** 不是格时给出一对元素和缺少的界。 */
  function latticeGap(items, rel) {
    for (const a of items) for (const b of items) {
      if (join(items, rel, a, b) === undefined) return { a, b, missing: '最小上界', bounds: items.filter(x => rel(a, x) && rel(b, x)) };
      if (meet(items, rel, a, b) === undefined) return { a, b, missing: '最大下界', bounds: items.filter(x => rel(x, a) && rel(x, b)) };
    }
    return null;
  }
  /** 做 x 之前还没有完成的前置元素。 */
  const waiting = (items, rel, done, x) => items.filter(a => below(rel, a, x) && !done.includes(a));

  // ---- 排队：把无限集合的元素依次编号 ----

  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  /** 自然数对 (i, j) 按 i+j 从小到大、同一条对角线上 i 从小到大编号，从 0 起。 */
  const pairNumber = (i, j) => (i + j) * (i + j + 1) / 2 + i;
  /** 前 n 条对角线上的正分数 p/q（p+q 从 2 起）。约分后出现过的不再编号，repeats 记下它等于哪个数。 */
  function fractions(n) {
    const out = [];
    let number = 0;
    for (let s = 2; s < n + 2; s++) for (let p = 1; p < s; p++) {
      const q = s - p, d = gcd(p, q);
      out.push(d === 1 ? { p, q, number: number++ } : { p, q, number: null, repeats: q === d ? String(p / d) : p / d + '/' + q / d });
    }
    return out;
  }
  /** 整数格点 (x, y) 绕原点一圈一圈编号：原点是 0，第 k 圈有 8k 格，从右边一列 y = 1−k 处起逆时针走。 */
  function ringNumber(x, y) {
    const k = Math.max(Math.abs(x), Math.abs(y));
    if (!k) return 0;
    const start = (2 * k - 1) ** 2;
    if (x === k && y > -k) return start + y + k - 1;
    if (y === k) return start + 3 * k - 1 - x;
    if (x === -k) return start + 5 * k - 1 - y;
    return start + 7 * k - 1 + x;
  }
  /** 一整行排完再排下一行：从 (0, 0) 向右。只有 y = 0、x ≥ 0 的格点轮得到。 */
  const rowNumber = (x, y) => y === 0 && x >= 0 ? x : null;

  /** 新数 digits 与第 n 行在第 n 位上相同的行号（从 1 起）。全都不同时返回空列表。 */
  const diagonalClashes = (rows, digits) => rows.map((row, i) => row[i] === digits[i] ? i + 1 : 0).filter(Boolean);

  const api = { compose, kind, functionFaults, buildMap, inverse, orderProps, minimal, maximal, least, greatest, subsetWithoutLeast, covers, join, meet,
    latticeGap, waiting, gcd, pairNumber, fractions, ringNumber, rowNumber, diagonalClashes };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RelationMath = api;
})(typeof window !== 'undefined' ? window : globalThis);
