/* 5.1 命题的判断（教材定义 5.1.1 至 5.1.4）。上半部分是纯函数，可在 Node 中检验；下半部分只在浏览器运行。 */
(function (root) {
  'use strict';

  /* form：句子的语气。陈述句的真假按来源给出：calc 直接计算；open 是含变元 x 的开语句；
     self 是谈论自身的句子（输入假定的真值，得到它应有的真值）；known 为 true / false，null 表示现在还不知道。 */
  const SENTENCES = [
    { text: '地球绕太阳公转。', form: '陈述', known: true, why: '这是完整的陈述，而且为真。它不含联结词，是原子命题。' },
    { text: '8 − 6 > 5。', form: '陈述', calc: () => 8 - 6 > 5, why: '8 − 6 = 2，2 > 5 不成立，所以它为假。假命题也是命题。' },
    { text: '你今天去图书馆吗？', form: '疑问', why: '疑问句只提出问题，没有作出判断，谈不上真假。' },
    { text: '请把门关上。', form: '祈使', why: '祈使句要求别人做事，没有作出判断，谈不上真假。' },
    { text: '这道题真难啊！', form: '感叹', why: '感叹句抒发感受，没有给出可以判断真假的陈述。' },
    { text: 'x 大于 3。', form: '陈述', open: x => x > 3, why: 'x 没有指定，真假随 x 变化，不能唯一确定。这样的句子叫开语句，给 x 指定一个值以后才成为命题。' },
    { text: '这句话是假的。', form: '陈述', self: v => !v, why: '假设它真，它说的就成立，于是它假；假设它假，“它是假的”就说对了，于是它真。哪种真值都站不住，这是悖论。' },
    { text: '明年元旦北京会下雪。', form: '陈述', known: null, why: '到了那一天，它不是真就是假，真值是唯一的，只是现在还不知道。' },
    { text: '每个大于 2 的偶数都能写成两个素数之和。', form: '陈述', known: null, why: '这是哥德巴赫猜想。它的真假是确定的，只是数学上至今没有证明，也没有推翻。' },
    { text: '雪是白的，并且草是绿的。', form: '陈述', known: true, why: '“雪是白的”“草是绿的”是两个原子命题，用联结词“并且”连成复合命题。两部分都真，整句为真。' },
  ];
  const ANSWERS = [['T', '真命题'], ['F', '假命题'], ['U', '是命题，现在还不知道真假'], ['N', '不是命题']];

  /** 按定义 5.1.1 求一句话的答案：T 真命题，F 假命题，U 真假未知的命题，N 不是命题。 */
  function classify(s) {
    if (s.form !== '陈述') return 'N';
    if (s.open) { const seen = new Set(); for (let x = -20; x <= 20; x++) seen.add(s.open(x)); return seen.size > 1 ? 'N' : seen.has(true) ? 'T' : 'F'; }
    if (s.self) { const fit = [true, false].filter(v => s.self(v) === v); return fit.length === 1 ? (fit[0] ? 'T' : 'F') : 'N'; }
    const value = s.calc ? s.calc() : s.known;
    return value === null ? 'U' : value ? 'T' : 'F';
  }
  const isProposition = s => classify(s) !== 'N';

  /** 判断一次作答，返回是否正确、针对错因的提示和理由。 */
  function judge(s, answer) {
    const key = classify(s);
    if (answer === key) return { ok: true, key, hint: '判断正确。', why: s.why };
    const hint = key === 'N' ? '它不是命题。命题要有唯一确定的真假。'
      : answer === 'N' ? (key === 'F' ? '“说错了”和“不是命题”是两回事。' : key === 'U' ? '不知道真假，不等于没有真假。' : '它是完整的陈述，能够判断真假。')
      : key === 'U' ? '它是命题，但现在还没有依据说它真或假。'
      : answer === 'U' ? '它是命题，而且现在就能判断。' : '它是命题，但真假判断反了。';
    return { ok: false, key, hint, why: s.why };
  }

  /** 可以动手试的取值：开语句代入 x，悖论假定一个真值。其余句子没有。 */
  const probes = s => s.open ? [1, 3, 5] : s.self ? [true, false] : [];
  function probe(s, v) {
    if (s.open) return '代入 x = ' + v + '，得到“' + v + ' 大于 3”，这是' + (s.open(v) ? '真' : '假') + '命题。';
    return '假定它为' + (v ? '真' : '假') + '，由它自己的内容又得到它为' + (s.self(v) ? '真' : '假') + '，矛盾。';
  }

  const api = { SENTENCES, ANSWERS, classify, isProposition, judge, probes, probe };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;

  /* ====================== 以下仅浏览器运行 ====================== */
  const box = document.getElementById('propJudge'), badge = document.getElementById('pjBadge');
  if (!box) return;
  const el = (tag, attrs, ...kids) => { const n = document.createElement(tag); for (const k in attrs) n.setAttribute(k, attrs[k]); n.append(...kids); return n; };
  const given = SENTENCES.map(() => null), nameOf = Object.fromEntries(ANSWERS);
  let at = 0;
  const go = i => { at = (i + SENTENCES.length) % SENTENCES.length; draw(); };
  const press = (label, attrs, on) => { const b = el('button', Object.assign({ type: 'button', class: 'il-btn' }, attrs), label); b.addEventListener('click', on); return b; };

  const tabs = SENTENCES.map((s, i) => press(String(i + 1), { class: 'il-btn pj-no' }, () => go(i)));
  const line = el('p', { class: 'pj-line', id: 'pjLine' });
  const choices = ANSWERS.map(([id, label]) => press(label, { class: 'il-btn pj-choice' }, () => { given[at] = id; draw(); }));
  const why = el('div', { class: 'il-status', role: 'status' }), tries = el('div', { class: 'pj-row', role: 'group', 'aria-label': '动手试一试' });
  box.replaceChildren(
    el('p', { class: 'pj-def' }, el('b', {}, '定义 5.1.1 '), '命题是可唯一判断真假的陈述句。判断为真的是真命题，判断为假的是假命题。先看是不是陈述句，再看真假是不是唯一确定。'),
    el('div', { class: 'pj-row', role: 'group', 'aria-label': '选择第几句' }, ...tabs), line,
    el('div', { class: 'pj-choices', role: 'group', 'aria-labelledby': 'pjLine' }, ...choices), why, tries,
    el('div', { class: 'pj-row pj-move' }, press('◀ 上一句', {}, () => go(at - 1)), press('下一句 ▶', { class: 'il-btn primary' }, () => go(at + 1))));

  function summary() {
    const list = SENTENCES.map((s, i) => [s, i + 1]).filter(([s]) => isProposition(s)).map(([, n]) => n);
    const right = given.filter((g, i) => g === classify(SENTENCES[i])).length;
    return ' 十句都判断完了，答对 ' + right + ' 句。是命题的有第 ' + list.join('、') + ' 句，共 ' + list.length + ' 句。';
  }
  function draw() {
    const s = SENTENCES[at], answer = given[at], done = given.filter(Boolean).length;
    line.textContent = '“' + s.text + '”';
    tabs.forEach((b, i) => { const g = given[i], ok = g && g === classify(SENTENCES[i]);
      b.classList.toggle('ok', !!ok); b.classList.toggle('no', !!g && !ok); b.setAttribute('aria-current', String(i === at));
      b.setAttribute('aria-label', '第 ' + (i + 1) + ' 句，' + (!g ? '还没判断' : ok ? '判断正确' : '判断有误')); b.textContent = (i + 1) + (g ? (ok ? ' ✓' : ' ✗') : ''); });
    choices.forEach((b, k) => b.setAttribute('aria-pressed', String(answer === ANSWERS[k][0])));
    badge.textContent = '已判断 ' + done + ' / ' + SENTENCES.length;
    if (!answer) why.textContent = '选一个判断，这里会说明理由。';
    else { const r = judge(s, answer); why.replaceChildren(el('b', {}, r.hint), (r.ok ? ' ' : ' 应当选“' + nameOf[r.key] + '”。') + r.why + (done === SENTENCES.length ? summary() : '')); }
    tries.replaceChildren(...(answer ? probes(s) : []).map(v => press(s.open ? '试试 x = ' + v : '假定它为' + (v ? '真' : '假'), {}, () => { why.textContent = probe(s, v); })));
  }
  draw();
})(typeof window === 'undefined' ? globalThis : window);
