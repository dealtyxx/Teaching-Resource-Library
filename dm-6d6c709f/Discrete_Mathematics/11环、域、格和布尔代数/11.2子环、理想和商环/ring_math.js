/* 四个环及其子环、理想、商环的例子（教材定义 11.1.8、11.1.10、11.1.11，定理 11.1.6）。纯计算，不接触页面。
   subring.has、ideal.has 判断一个元素是否属于所给的子环、理想；sample 是页面上画出的几个元素。
   extension 给出一个扩环（以 R 为子环的环）：inner 是 R 中的几个元素，outer 是扩环中不属于 R 的几个元素。
   整系数 2×2 矩阵写成 [a,b,c,d]，即第一行 a b，第二行 c d；多项式写成系数表，从常数项开始。 */
(function (root) {
  'use strict';
  const N = 12, mod = n => ((n % N) + N) % N, even = n => Math.abs(n) % 2 === 0;
  const trim = p => { p = p.slice(); while (p.length > 1 && !p[p.length - 1]) p.pop(); return p; };
  const SUP = ['', '', '²', '³', '⁴'];
  function showPoly(p) {
    let out = '';
    for (let i = p.length - 1; i >= 0; i--) {
      if (!p[i]) continue;
      const c = Math.abs(p[i]), body = (i && c === 1 ? '' : c) + (i ? 'x' + SUP[i] : '');
      out += out ? (p[i] < 0 ? ' − ' : ' + ') + body : (p[i] < 0 ? '−' : '') + body;
    }
    return out || '0';
  }
  const showMatrix = m => '[' + m[0] + ' ' + m[1] + '; ' + m[2] + ' ' + m[3] + ']';
  const RINGS = {
    integers: {
      name: '整数环 ℤ', one: '1', add: (a, b) => a + b, neg: a => -a, mul: (a, b) => a * b, show: String,
      elements: [0, 1, -1, 2, -2, 3, -3, 4, -4, 5],
      subring: { text: '2ℤ = {0, ±2, ±4, …}，全体偶数', sample: [0, 2, -2, 4], has: even },
      ideal: { text: '2ℤ = {0, ±2, ±4, …}，全体偶数', sample: [0, 2, -2, 4], has: even },
      quotient: 'ℤ/2ℤ 有 2 个陪集：偶数和奇数',
      extension: { text: 'ℤ ⊆ ℝ，整数环是实数环的子环', inner: [0, 1, -1], outer: ['√2', 'π', '1/2', 'e'] }
    },
    modular: {
      name: '模环 ℤ/12ℤ', one: '1', add: (a, b) => mod(a + b), neg: a => mod(-a), mul: (a, b) => mod(a * b), show: String,
      elements: Array.from({ length: N }, (_, i) => i),
      subring: { text: '{0, 3, 6, 9}', sample: [0, 3, 6, 9], has: a => a % 3 === 0 },
      ideal: { text: '{0, 2, 4, 6, 8, 10}', sample: [0, 2, 4, 6, 8, 10], has: a => a % 2 === 0 },
      quotient: '模去 {0, 2, …, 10}，有 12÷6=2 个陪集',
      extension: { text: 'ℤ/12ℤ ⊆ (ℤ/12ℤ)[x]，看作常数多项式', inner: [0, 1, 11], outer: ['x', 'x + 1', '5x', 'x²'] }
    },
    polynomial: {
      name: '多项式环 ℝ[x]', one: '1',
      add: (a, b) => trim(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => (a[i] || 0) + (b[i] || 0))), neg: a => a.map(c => -c || 0),
      mul: (a, b) => trim(Array.from({ length: a.length + b.length - 1 }, (_, k) => a.reduce((s, c, i) => s + c * (b[k - i] || 0), 0))), show: showPoly,
      elements: [[0], [1], [0, 1], [0, 0, 1], [0, 2], [1, 1], [1, 0, 1], [3, 2]],
      subring: { text: 'ℝ，全体常数多项式', sample: [[0], [1], [-2], [3]], has: a => trim(a).length === 1 },
      ideal: { text: '⟨x⟩，常数项为 0 的多项式', sample: [[0], [0, 1], [0, 2], [0, 0, 1], [0, 1, 1]], has: a => !a[0] },
      quotient: 'ℝ[x]/⟨x⟩ 的陪集由常数项决定，与 ℝ 同构',
      extension: { text: 'ℝ[x] ⊆ ℂ[x]，系数可以取复数', inner: [[0], [1], [0, 1]], outer: ['i', 'ix', 'x + i', 'x² + i'] }
    },
    matrix: {
      name: '矩阵环 M₂(ℤ)', one: '[1 0; 0 1]', add: (a, b) => a.map((v, i) => v + b[i]), neg: a => a.map(v => -v || 0),
      mul: (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3]], show: showMatrix,
      elements: [[0, 0, 0, 0], [1, 0, 0, 1], [1, 1, 0, 1], [1, 0, 1, 1], [0, 1, 0, 0], [0, 1, 1, 0], [2, 0, 0, 2]],
      subring: { text: '上三角整数矩阵，左下角为 0', sample: [[0, 0, 0, 0], [1, 0, 0, 1], [1, 1, 0, 1], [0, 1, 0, 0]], has: m => m[2] === 0 },
      ideal: { text: 'M₂(2ℤ)，四个数都是偶数的矩阵', sample: [[0, 0, 0, 0], [2, 0, 0, 2], [0, 2, 0, 0], [2, 4, 0, 2]], has: m => m.every(even) },
      quotient: '模去 M₂(2ℤ)，陪集由四个数的奇偶决定，共 2⁴=16 个',
      extension: { text: 'M₂(ℤ) ⊆ M₂(ℝ)，四个数可以取实数', inner: [[0, 0, 0, 0], [1, 0, 0, 1], [1, 1, 0, 1]], outer: ['[π 0; 0 1]', '[√2 0; 0 1]', '[1/2 0; 0 1]', '[0 e; 0 0]'] }
    }
  };
  /** 把输入读成环中的元素：整数，或者页面上列出的写法。读不懂时返回 null。 */
  function read(ring, text) {
    const R = RINGS[ring], t = String(text).trim(), hit = R.elements.concat(R.subring.sample, R.ideal.sample).find(e => R.show(e).replace(/\s/g, '') === t.replace(/\s/g, ''));
    if (hit !== undefined) return hit;
    if (!/^[-−]?\d{1,6}$/.test(t)) return null;
    const n = Number(t.replace('−', '-'));
    return ring === 'integers' ? n : ring === 'modular' ? mod(n) : ring === 'polynomial' ? [n] : null;
  }
  const api = { RINGS, read };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RingMath = api;
})(typeof self !== 'undefined' ? self : this);
