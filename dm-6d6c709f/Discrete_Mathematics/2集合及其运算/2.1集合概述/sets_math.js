/* 两个有限集合的包含与相等（教材定义 2.1.8、2.1.9，定理 2.1.5）。纯计算，不接触页面。 */
(function (root) {
  'use strict';
  /** A ⊆ B 吗？不成立时 outside 列出属于 A 而不属于 B 的元素，任意一个都是反例。 */
  function subset(A, B) { const outside = [...A].filter(x => !B.has(x)); return { holds: !outside.length, outside }; }
  /** kind：equal 相等；aProper、bProper 真子集；none 互不包含。 */
  function compare(A, B) {
    const ab = subset(A, B), ba = subset(B, A);
    return { ab, ba, kind: ab.holds && ba.holds ? 'equal' : ab.holds ? 'aProper' : ba.holds ? 'bProper' : 'none' };
  }
  const api = { subset, compare };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SetsMath = api;
})(typeof self !== 'undefined' ? self : this);
