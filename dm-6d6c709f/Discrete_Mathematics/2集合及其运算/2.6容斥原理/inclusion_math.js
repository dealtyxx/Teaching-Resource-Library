/* 容斥原理（教材定理 2.2.9）：三个集合的演示数据，以及两个应用——与 n 互素的整数个数、错位排列数。纯计算，不接触页面。 */
(function (root) {
  'use strict';
  function counts(a, b, c, k) {
    const ab = k + 6, ac = Math.max(0, k - 2) + 4, bc = k + 3, abc = Math.floor(k / 2);
    const regions = { a: a - ab - ac + abc, b: b - ab - bc + abc, c: c - ac - bc + abc, ab: ab - abc, ac: ac - abc, bc: bc - abc, abc };
    return { k, ab, ac, bc, abc, regions, union: a + b + c - ab - ac - bc + abc };
  }
  /** 重叠强度超过三个集合能容纳的上限时，取能实现的最大值。 */
  function threeSets(a, b, c, wanted) {
    for (let k = wanted; k >= 0; k--) { const r = counts(a, b, c, k); if (Object.values(r.regions).every(n => n >= 0)) return r; }
    throw new Error('集合太小，没有可行的重叠');
  }
  /** 1 到 n 中与 n 互素的整数个数：n 减去能被 n 的某个素因数整除的数。terms 按素因数的个数分组，符号依次为 −、+、−。 */
  function coprime(n) {
    const primes = [];
    for (let p = 2, m = n; m > 1; p++) if (m % p === 0) { primes.push(p); while (m % p === 0) m /= p; }
    const terms = [];
    for (let mask = 1; mask < 1 << primes.length; mask++) {
      const chosen = primes.filter((_, i) => mask >> i & 1), d = chosen.reduce((x, y) => x * y, 1);
      terms.push({ size: chosen.length, divisor: d, count: n / d });
    }
    terms.sort((a, b) => a.size - b.size || a.divisor - b.divisor);
    return { primes, terms, value: terms.reduce((s, t) => s + (t.size % 2 ? -1 : 1) * t.count, n) };
  }
  /** m 个元素全部不在原位的排列数：Σ (−1)^k C(m,k)(m−k)!，第 k 项是指定 k 个元素留在原位的情形。 */
  function derangements(m) {
    const f = k => k < 2 ? 1 : k * f(k - 1), terms = Array.from({ length: m + 1 }, (_, k) => f(m) / f(k));
    return { terms, value: terms.reduce((s, t, k) => s + (k % 2 ? -t : t), 0) };
  }
  const api = { threeSets, coprime, derangements };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.InclusionMath = api;
})(typeof self !== 'undefined' ? self : this);
