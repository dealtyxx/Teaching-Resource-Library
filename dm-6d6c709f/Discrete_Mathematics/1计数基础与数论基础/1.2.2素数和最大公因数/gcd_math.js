/* 辗转相除、贝祖系数、模逆元与一次同余方程（教材算法 1.2.4、1.2.5，定义 1.2.7）。纯计算，不接触页面；1.2.2 和 1.2.3 的进阶层共用。 */
(function (root) {
  'use strict';
  /** 辗转相除的每一步 a = b·q + r，直到余数为 0。两个数都是正整数。 */
  function euclidSteps(a, b) {
    const steps = [];
    while (b) { const q = Math.floor(a / b), r = a % b; steps.push({ a, b, q, r }); a = b; b = r; }
    return steps;
  }
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  /** 贝祖系数：a·x + b·y = gcd(a, b)。 */
  function bezout(a, b) {
    if (!b) return { g: a, x: 1, y: 0 };
    const r = bezout(b, a % b);
    return { g: r.g, x: r.y, y: r.x - Math.floor(a / b) * r.y };
  }
  const mod = (n, m) => ((n % m) + m) % m;
  /** a 模 m 的逆元（0 到 m−1）；不互素时为 null。 */
  function inverse(a, m) { const r = bezout(a, m); return r.g === 1 ? mod(r.x, m) : null; }
  /** a·x ≡ b (mod m)：约去 g = gcd(a, m) 后用逆元求解。无解时 solvable 为 false。 */
  function solve(a, b, m) {
    const g = gcd(a, m);
    if (b % g) return { solvable: false, g };
    const a1 = a / g, b1 = b / g, m1 = m / g, r = bezout(a1, m1), inv = mod(r.x, m1), first = mod(inv * b1, m1);
    return { solvable: true, g, a1, b1, m1, s: r.x, t: r.y, inv, first, solutions: Array.from({ length: g }, (_, k) => first + k * m1) };
  }
  const api = { euclidSteps, gcd, bezout, inverse, solve };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GcdMath = api;
})(typeof self !== 'undefined' ? self : this);
