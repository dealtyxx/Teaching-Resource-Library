/* 5.8 拓展层的推理：只有两条规则 F∧A∧C→Z 与 Z→G。纯函数，可在 Node 中检验。 */
(function (root) {
  'use strict';
  /** 由前提能推出什么。推得出为 true；推不出为 null，它不等于“为假”。 */
  function derive(d) { var ok = d.f && d.a && d.c ? true : null; return { Z: ok, G: ok }; }
  function missing(d) { return [['f', '投入 F'], ['a', '攻关 A'], ['c', '协同 C']].filter(function (p) { return !d[p[0]]; }).map(function (p) { return p[1]; }); }
  function passes(d) { return derive(d).G === true && !!d.e && !!d.b; }
  /** 逆否检验一栏的说明。 */
  function contraNote(d) {
    if (derive(d).Z) return '当前 <b>' + d.name + '</b> 的三项前提都成立，两次假言推理得到 Z 与 G。逆否链从 ¬G 出发，这里用不上。';
    return '当前 <b>' + d.name + '</b> 缺少前提：<b>' + missing(d).join('、') + '</b>，F∧A∧C 为假，规则用不上。这时<b>推不出</b> Z 与 G 成立，也<b>推不出</b>它们不成立。由“缺前提”断定“不安全”，是否定前件的错误。';
  }
  var api = { derive: derive, missing: missing, passes: passes, contraNote: contraNote };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.StrategyLogic = api;
})(typeof window === 'undefined' ? globalThis : window);
