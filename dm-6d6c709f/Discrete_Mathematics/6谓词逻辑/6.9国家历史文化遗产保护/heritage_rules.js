/* 6.9 用全称规则对一处遗迹推理。纯函数，可在 Node 中检验。
   规则 { name, when: [谓词…], then: 谓词 } 表示 ∀x(when 全部成立 → then)。 */
(function (root) {
  'use strict';
  const BASIC = [{ name: '本层规则', when: ['WorldHeritage'], then: 'KeyProtection' }];
  const STANDARD = [
    { name: '规则一', when: ['Unique', 'InDanger'], then: 'Priority' },
    { name: '规则二', when: ['UNESCO'], then: 'Priority' },
  ];
  /** 哪些规则的前件对这处遗迹成立。 */
  const fired = (rules, facts, goal) => rules.filter(r => r.then === goal && r.when.every(p => facts[p]));
  /** 能推出 goal 返回 true；推不出返回 null。前件为假时不能断定 goal 为假。 */
  const conclude = (rules, facts, goal) => fired(rules, facts, goal).length ? true : null;
  const api = { BASIC, STANDARD, fired, conclude };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.HeritageRules = api;
})(typeof window === 'undefined' ? globalThis : window);
