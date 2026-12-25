/* 团队技能集合的并、两两的交、差。三个层次的页面共用这一份成员数据。纯计算，不接触页面。 */
(function (root) {
  'use strict';
  const SKILLS = {
    '算法': ['建模', '算法', '论文'],
    '硬件': ['传感器', '嵌入式', '测试'],
    '数据': ['采集', '清洗', '可视化', '建模'],
    '产品': ['需求', '交互', '汇报', '可视化'],
    '安全': ['加密', '风控', '合规', '测试']
  };
  const REQUIRED = ['建模', '算法', '传感器', '采集', '可视化', '交互', '合规'];
  /** capability 是并集 C；shared 是至少两人共有的技能，即所有两两交集 Sᵢ ∩ Sⱼ 的并；missing 是差集 U − C。 */
  function analyse(names) {
    const capability = [...new Set(names.flatMap(n => SKILLS[n]))], pairs = [];
    names.forEach((a, i) => names.slice(i + 1).forEach(b => {
      const common = SKILLS[a].filter(s => SKILLS[b].includes(s));
      if (common.length) pairs.push({ a, b, common });
    }));
    const shared = capability.filter(s => names.filter(n => SKILLS[n].includes(s)).length > 1);
    return { capability, shared, pairs, missing: REQUIRED.filter(s => !capability.includes(s)) };
  }
  /** 把非空的两两交集写成一句话。 */
  function pairText(names) {
    if (names.length < 2) return '选两名或更多成员，才能求两两的交集。';
    const { pairs } = analyse(names);
    return pairs.length ? pairs.map(p => p.a + ' ∩ ' + p.b + ' = {' + p.common.join('、') + '}').join('，') + '。' : '已选成员的技能两两不相交，交集都是 ∅。';
  }
  const api = { SKILLS, REQUIRED, analyse, pairText };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TeamMath = api;
})(typeof self !== 'undefined' ? self : this);
