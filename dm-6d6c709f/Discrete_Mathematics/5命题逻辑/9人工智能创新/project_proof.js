/* 5.9 进阶层：深度学习项目的自然演绎（教材 5.4.2）。纯函数，可在 Node 中检验。 */
(function (root) {
  'use strict';
  const RULES = [
    { f: 'A ∧ B → H', d: '有数据和网络，就能训练模型' },
    { f: 'D ∧ C → H', d: '有算力和算法，也能训练模型' },
    { f: 'H ∧ E → F', d: '训练后团队协作，就能验证结果' },
    { f: 'F → G', d: '验证完成，项目就成功' },
  ];
  const FACTS = [
    { f: 'A', d: '已知：数据已准备' }, { f: 'B', d: '已知：网络已设计' }, { f: 'C', d: '已知：优化算法已选定' },
    { f: 'D', d: '已知：算力已到位' }, { f: 'E', d: '已知：团队能协作' },
  ];
  /* 得到 H 的两条路，走通一条就够 */
  const ROUTES = {
    AB: { pair: ['A', 'B'], label: 'A ∧ B → H', words: '数据 A 与网络 B' },
    DC: { pair: ['D', 'C'], label: 'D ∧ C → H', words: '算力 D 与算法 C' },
  };
  /** 一份证明：refs 是引用的行号（从 1 起），前提行没有 refs。 */
  function buildProof(route) {
    const [x, y] = ROUTES[route].pair, words = ROUTES[route].words, note = f => FACTS.find(p => p.f === f).d.replace('已知：', '');
    return [
      { f: x, rule: '前提', refs: [], tok: x, hint: '引入前提 ' + x + '（' + note(x) + '）。' },
      { f: y, rule: '前提', refs: [], tok: y, hint: '引入前提 ' + y + '（' + note(y) + '）。' },
      { f: x + ' ∧ ' + y, rule: '合取引入 ∧I', refs: [1, 2], tok: 'XY', hint: '用合取引入 ∧I，把 ' + x + ' 和 ' + y + ' 合成 ' + x + '∧' + y + '。' },
      { f: ROUTES[route].label, rule: '前提', refs: [], hint: '引入前提 ' + ROUTES[route].label + '（' + words + '齐备就能训练模型）。' },
      { f: 'H', rule: '假言推理 MP', refs: [3, 4], tok: 'H', ms: 'H', hint: '🤖 用假言推理 MP 推出 H（模型训练完成）。' },
      { f: 'E', rule: '前提', refs: [], tok: 'E', hint: '引入前提 E（团队能协作）。' },
      { f: 'H ∧ E', rule: '合取引入 ∧I', refs: [5, 6], tok: 'HE', hint: '用合取引入 ∧I，把 H 和 E 合成 H∧E。' },
      { f: 'H ∧ E → F', rule: '前提', refs: [], hint: '引入前提 H∧E→F（训练后团队协作能完成验证）。' },
      { f: 'F', rule: '假言推理 MP', refs: [7, 8], tok: 'F', ms: 'F', hint: '✅ 用假言推理 MP 推出 F（结果验证完成）。' },
      { f: 'F → G', rule: '前提', refs: [], hint: '引入前提 F→G（验证完成项目就成功）。' },
      { f: 'G', rule: '假言推理 MP', refs: [9, 10], tok: 'G', ms: 'G', hint: '🎯 用假言推理 MP 推出 G（项目成功）。证明完成。' },
    ];
  }
  const finalText = route => '🎉 证明完成。这一路只用到' + ROUTES[route].words + '、团队 E 和三条规则，就推出了 G。另一条路 '
    + ROUTES[route === 'AB' ? 'DC' : 'AB'].label + ' 也能得到 H，走通一条就够。每一步都可以追溯依据。';
  const api = { RULES, FACTS, ROUTES, buildProof, finalText };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ProjectProof = api;
})(typeof window === 'undefined' ? globalThis : window);
