/* (7,4) 汉明码：G = [I₄ | P]，H = [Pᵀ | I₃]，所有运算模 2。纯计算，不接触页面。 */
(function (root) {
  'use strict';
  const P = [[1, 1, 0], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const unit = (n, i) => Array.from({ length: n }, (_, j) => +(i === j));
  const G = P.map((row, i) => unit(4, i).concat(row));
  const H = [0, 1, 2].map(k => P.map(row => row[k]).concat(unit(3, k)));
  const dot = (a, b) => a.reduce((s, v, i) => s ^ (v & b[i]), 0);
  const encode = u => unit(7, 0).map((_, j) => dot(u, G.map(row => row[j])));
  const syndrome = r => H.map(row => dot(row, r));
  const column = j => H.map(row => row[j]);
  /** s 等于 H 的第几列（从 0 数）；s = 0 时为 −1。 */
  const locate = s => [0, 1, 2, 3, 4, 5, 6].findIndex(j => column(j).join() === s.join());
  const flip = (word, at) => word.map((v, i) => v ^ +(at === i));
  /** 按“最多 1 位出错”来纠正。 */
  function correct(r) { const s = syndrome(r), at = locate(s); return { s, at, word: flip(r, at) }; }
  const api = { G, H, encode, syndrome, column, locate, flip, correct };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.HammingMath = api;
})(typeof self !== 'undefined' ? self : this);
