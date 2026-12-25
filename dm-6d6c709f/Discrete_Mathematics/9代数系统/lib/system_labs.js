/* 9.9 织锦、9.10 工艺流程、9.11 艺术品数字化：基础层与拓展层的小实验。 */
(function (root) {
  'use strict';
  const M = root.AlgebraMath || require('./algebra_math.js'), L = root.ALGEBRA_LABS = root.ALGEBRA_LABS || {};
  const join = xs => xs.length ? xs.join('、') : '没有', same = (a, b) => a.length === b.length && a.every(x => b.includes(x));
  const SHORT = { e: '不动', r: '右转', r2: '半转', r3: '左转', h: '左右翻', v: '上下翻', d: '主斜翻', u: '副斜翻' };
  const LONG = m => M.MOVES[m].name;

  const PATTERNS = {
    flower: ['四角花', ['●·◆·●', '·■·■·', '◆·●·◆', '·■·■·', '●·◆·●']], wheel: ['风车纹', ['●◆··●', '····◆', '··■··', '◆····', '●··◆●']],
    bird: ['对鸟纹', ['·●·●·', '◆···◆', '··■··', '·◆·◆·', '●···●']], twist: ['绞丝纹', ['·◆··●', '·····', '··■··', '·····', '●··◆·']], branch: ['单枝梅', ['··●··', '··◆··', '·◆■··', '··◆··', '··◆·●']],
  };
  L['brocade-basic'] = {
    controls: [{ id: 'p', label: '纹样', hint: '一个单元', value: 'wheel', options: Object.entries(PATTERNS).map(([k, v]) => [k, v[0]]) }],
    view: (s, K) => [K.el('div', { class: 'lab-patterns' }, K.pattern(PATTERNS[s.p][1], PATTERNS[s.p][0])), K.text('“右转”是顺时针转 90°，“半转”是转 180°，“左转”是逆时针转 90°。主斜翻沿左上到右下的对角线翻，副斜翻沿另一条。')],
    ask: () => [{ id: 'keep', multi: true, prompt: '哪些变换做完以后，纹样和原来一模一样？', options: Object.keys(M.MOVES).map(m => [m, SHORT[m]]) }],
    judge(s, a) {
      const lines = PATTERNS[s.p][1], keep = M.symmetries(lines), wrong = a.keep.filter(m => !keep.includes(m)), missed = keep.filter(m => !a.keep.includes(m)), ok = !wrong.length && !missed.length;
      const cell = x => x === '·' ? '空格' : '“' + x + '”', notes = [];
      for (const m of wrong) { const c = M.changedCell(lines, m); notes.push(LONG(m) + '后，第 ' + (c.r + 1) + ' 行第 ' + (c.c + 1) + ' 列由' + cell(c.from) + '变成' + cell(c.to) + '，不是原样。'); }
      if (ok) {
        const pairs = keep.filter(m => m !== 'e').map(m => [m, M.inverse(M.MoveGroup, m, 'e')]).filter(([x, y]) => x <= y).map(([x, y]) => x === y ? SHORT[x] + '再' + SHORT[x] : SHORT[x] + '与' + SHORT[y]);
        notes.push('这 ' + keep.length + ' 个变换中，任意两个接连做，结果还在这 ' + keep.length + ' 个里面：运算封闭。', '“不动”和谁接连做都不改变谁，是单位元。' + (pairs.length ? '互相抵消、回到“不动”的是：' + pairs.join('，') + '。所以每个变换都有逆元。' : '它的逆元就是自己。'), '变换接连做满足结合律，所以这些变换构成一个群，称为纹样的对称群。');
      } else if (missed.length) notes.push('还有 ' + missed.length + ' 个漏选。逐格比较时，每一格都相同才算原样。' + (missed.includes('e') ? '“不动”也是一个变换。' : ''));
      return { ok, title: ok ? '找全了' : wrong.length ? '有的变换改变了纹样' : '还没有找全', formula: ok ? '对称群 = { ' + keep.map(m => SHORT[m]).join('，') + ' }，共 ' + keep.length + ' 个' : '已选 ' + a.keep.length + ' 个，其中对的 ' + a.keep.filter(m => keep.includes(m)).length + ' 个', notes };
    },
    reveal(s, a, K) {
      const lines = PATTERNS[s.p][1], keep = M.symmetries(lines), wrong = a.keep.filter(m => !keep.includes(m));
      if (wrong.length) return K.el('div', { class: 'lab-patterns' }, wrong.slice(0, 3).map(m => { const now = M.movePattern(lines, m), changed = new Set(); lines.forEach((r, i) => [...r].forEach((x, j) => { if (x !== now[i][j]) changed.add(i + ',' + j); })); return K.pattern(now, SHORT[m] + '以后，粗框是变了的格子', changed); }));
      return same(a.keep, keep) ? K.cayley(keep, M.composeMove, { symbol: '后＼先', label: m => SHORT[m], caption: '先做上面一行的变换，再做左边一列的变换' }) : null;
    },
  };

  const SEEDS = { edge: ['边上一格', ['0,1']], corner: ['角上一格', ['0,0']], axis: ['里面对角线上一格', ['1,1']] };
  L['brocade-extend'] = {
    controls: [{ id: 'seed', label: '种子格', hint: '6×6 纹样', value: 'edge', options: Object.entries(SEEDS).map(([k, v]) => [k, v[0]]) }],
    view: (s, K) => [K.el('div', { class: 'lab-patterns' }, K.pattern(grid(SEEDS[s.seed][1]), '只有一个种子格')), K.text('选几个基本变换，反复使用，把种子格搬到新的位置，就长出整幅纹样。先想清楚：这些变换一共能组合出几种不同的变换。')],
    ask: () => [{ id: 'gens', multi: true, prompt: '选用哪些基本变换？', options: ['r', 'r2', 'h', 'v', 'd'].map(m => [m, SHORT[m]]) }, { id: 'size', prompt: '反复使用它们，一共得到几种不同的变换（连同“不动”）？', options: [1, 2, 4, 8].map(n => [n, n + ' 种']) }],
    judge(s, a) {
      const G = M.generated(M.MoveGroup, a.gens), cells = M.orbit(SEEDS[s.seed][1], a.gens, 6), ok = a.size === G.length;
      const notes = ['由' + (a.gens.length ? join(a.gens.map(m => SHORT[m])) : '“不动”') + '生成的变换是：' + join(G.map(m => SHORT[m])) + '，共 ' + G.length + ' 种。'];
      if (!ok) notes.push('不要只数选中的几个，还要数它们接连做出来的结果。例如右转两次是半转，右转后再左右翻又是一种新的翻转。');
      notes.push('纹样里有 ' + cells.length + ' 个格子。' + (cells.length < G.length ? '种子格在某条对称轴上，几种变换把它送到同一格，所以格数比变换数少。' : ''));
      notes.push(G.length === 8 ? (a.gens.length === 2 ? '两个基本变换就生成了全部 8 种，这是最少的选法。' : '已经得到全部 8 种。试试只用两个基本变换能不能做到。') : '正方形的对称变换一共 8 种，这里得到的是其中的一个子群。试试怎样用最少的基本变换得到全部 8 种。');
      return { ok, title: ok ? '数对了' : '应当是 ' + G.length + ' 种', formula: '⟨' + (a.gens.map(m => SHORT[m]).join('，') || '不动') + '⟩ 有 ' + G.length + ' 个元素', notes };
    },
    reveal: (s, a, K) => K.el('div', { class: 'lab-patterns' }, K.pattern(grid(M.orbit(SEEDS[s.seed][1], a.gens, 6)), '生成的纹样')),
  };
  function grid(cells) { return M.range(6).map(r => M.range(6).map(c => cells.includes(r + ',' + c) ? '◆' : '·').join('')); }

  const SHAPES = ['菱形', '勾纹', '圆点'], DESIGNS = M.range(8).map(v => SHAPES.filter((_, i) => v >> i & 1)), tag = xs => xs.length ? '{' + xs.join('、') + '}' : '∅（空白）', key = xs => xs.join('+') || 'none';
  const uniteKeys = (x, y) => key(SHAPES.filter(n => x.split('+').includes(n) || y.split('+').includes(n))), byKey = k => k === 'none' ? [] : k.split('+');
  L['style-closure'] = {
    controls: [],
    view: (s, K) => [K.text('一个图案只看用了哪几种纹样。两个图案组合，就是把用到的纹样合在一起。选几个图案组成一种“风格”，看看怎样组合都走不走得出去。')],
    ask: () => [{ id: 'H', multi: true, prompt: '这种风格里放哪些图案？', options: DESIGNS.map(d => [key(d), tag(d)]) }, { id: 'yes', prompt: '它对组合封闭吗，也就是说它是子代数吗？', options: [[true, '封闭，是子代数'], [false, '不封闭']] }],
    judge(s, a) {
      const H = DESIGNS.map(key).filter(k => a.H.includes(k)), G = M.system('图案', DESIGNS.map(key), uniteKeys); let leak = null;
      for (const x of H) for (const y of H) if (!leak && !H.includes(G.op(x, y))) leak = [x, y, G.op(x, y)];
      const closed = H.length > 0 && !leak, ok = a.yes === closed, full = H.slice(); for (let i = 0; i < full.length; i++) for (const y of full.slice()) { const z = G.op(full[i], y); if (!full.includes(z)) full.push(z); }
      const notes = !H.length ? ['一个图案也没有选。子代数至少要有一个元素。'] : leak ? [tag(byKey(leak[0])) + ' 和 ' + tag(byKey(leak[1])) + ' 组合，得到 ' + tag(byKey(leak[2])) + '，它不在你选的图案里，组合漏到了风格外面。', '把漏掉的补进来，最小的封闭风格有 ' + full.length + ' 个图案：' + DESIGNS.filter(d => full.includes(key(d))).map(tag).join('，') + '。'] : ['任取两个图案组合，结果都还在里面，封闭；所以它和“组合”一起构成子代数，设计怎样组合都走不出这种风格。', '组合满足结合律、交换律和幂等律，这些性质在子代数里自动成立，不用再查。'];
      return { ok, title: ok ? '判断正确' : closed ? '其实是封闭的' : '再找一对组合试试', formula: closed ? '对 H 中任意 x、y，x∪y ∈ H' : leak ? tag(byKey(leak[0])) + ' ∪ ' + tag(byKey(leak[1])) + ' ∉ H' : 'H = ∅', notes };
    },
  };

  const PARTS = { cut: ['下料'], heat: ['热处理', '钻孔'], drill: ['钻孔'], fit: ['装配'], test: ['检验'] }, EMPTY = '（空工序）', show = xs => xs.join('→') || EMPTY;
  const part = (id, label, value) => ({ id, label, value, hint: '一段工序', options: Object.entries(PARTS).map(([k, v]) => [k, v.join('→')]) });
  L['process-basic'] = {
    controls: [part('x', '工序段 X', 'cut'), part('y', '工序段 Y', 'heat'), part('z', '工序段 Z', 'fit')],
    view: (s, K) => [K.text('X∘Y 表示做完 X 接着做 Y。空工序 ε 表示什么也不做。'), K.el('div', { class: 'lab-flow' }, K.el('span', {}, 'X∘Y∘Z ='), [...PARTS[s.x], ...PARTS[s.y], ...PARTS[s.z]].map((p, i) => [i ? '→' : '', K.el('b', {}, p)]).flat())],
    ask: () => [{ id: 'laws', multi: true, prompt: '对任意工序段，下面哪些说法总是成立？', options: [['assoc', '先合并哪两段都一样：(X∘Y)∘Z = X∘(Y∘Z)'], ['comm', '先后可以调换：X∘Y = Y∘X'], ['id', '接上空工序不变：ε∘X = X∘ε = X'], ['inv', '每段工序都能用另一段抵消成 ε']] }],
    judge(s, a) {
      const [x, y, z] = [PARTS[s.x], PARTS[s.y], PARTS[s.z]], ok = same(a.laws, ['assoc', 'id']), notes = [], xy = show([...x, ...y]), yx = show([...y, ...x]);
      if (a.laws.includes('comm')) notes.push(xy === yx ? '这里 X 和 Y 相同，调换后碰巧一样。换成“下料”和“装配”就不同了：下料→装配，装配→下料。' : '先后不能调换：X∘Y 是 ' + xy + '，Y∘X 是 ' + yx + '。');
      if (a.laws.includes('inv')) notes.push('工序只会越接越长。' + show(x) + ' 后面无论接什么，都不会变回空工序，所以没有逆元。');
      if (!a.laws.includes('assoc')) notes.push('先合并前两段是（' + xy + '）→' + show(z) + '，先合并后两段是 ' + show(x) + '→（' + show([...y, ...z]) + '），做的事和次序完全相同。结合律成立。');
      if (!a.laws.includes('id')) notes.push('空工序什么也不做，接在前面或后面都不改变 X，它是单位元。');
      if (ok) notes.push('工序段接起来仍是工序段，运算封闭；又有结合律和单位元 ε，所以它是独异点。', '没有逆元，所以不是群；先后不能调换，所以也不满足交换律。分段交给不同车间再拼起来没有问题，颠倒工序就不行。');
      return { ok, title: ok ? '判断正确，它是独异点' : '有的说法要再想', formula: '(X∘Y)∘Z = X∘(Y∘Z) = ' + show([...x, ...y, ...z]), notes };
    },
  };

  const PAIRS = [['weld', 'drill', '焊接与打孔'], ['drill', 'fit', '打孔与装配'], ['fit', 'test', '装配与检测'], ['weld', 'test', '焊接与检测']];
  const time = (id, label, value) => ({ id, label: label + '（分钟）', min: 1, max: 9, value });
  const totals = s => ({ best: Math.max(s.w, s.d) + s.a + s.t, line: s.w + s.d + s.a + s.t, all: Math.max(s.w, s.d, s.a, s.t), half: Math.max(s.w, s.d) + Math.max(s.a, s.t) });
  L['process-extend'] = {
    controls: [time('w', '焊接', 5), time('d', '打孔', 2), time('a', '装配', 4), time('t', '检测', 1)],
    view: (s, K) => [K.text('有两台机器。装配要等焊接和打孔都做完，检测要等装配做完。'), K.rows(['工序', '要等谁', '工时'], [['焊接', '不用等', s.w + ' 分钟'], ['打孔', '不用等', s.d + ' 分钟'], ['装配', '焊接、打孔', s.a + ' 分钟'], ['检测', '装配', s.t + ' 分钟']], '工序与先后要求')],
    ask: s => [{ id: 'par', multi: true, prompt: '哪些工序可以同时做？', options: PAIRS.map(p => [p[0] + '+' + p[1], p[2]]) }, { id: 'min', prompt: '最快几分钟做完？', options: [...new Set(Object.values(totals(s)))].sort((x, y) => x - y).map(n => [n, n + ' 分钟']) }],
    judge(s, a) {
      const T = totals(s), good = same(a.par, ['weld+drill']), ok = good && a.min === T.best, notes = [];
      const why = { 'drill+fit': '装配要用到打好孔的零件，不能和打孔同时做。', 'fit+test': '检测的对象是装配好的成品，不能和装配同时做。', 'weld+test': '焊接之后还要装配，检测在装配之后，不能和焊接同时做。' };
      a.par.filter(p => why[p]).forEach(p => notes.push(why[p])); if (!a.par.includes('weld+drill')) notes.push('焊接和打孔互不等待，可以分给两台机器同时做。');
      if (a.min !== T.best) notes.push(a.min === T.line ? a.min + ' 分钟是把四道工序排成一列的时间，没有用上第二台机器。' : a.min + ' 分钟不够：装配、检测必须一道接一道，它们的时间要相加。');
      notes.push('焊接与打孔同时做，用时取较大的：max(' + s.w + '，' + s.d + ')=' + Math.max(s.w, s.d) + '。后面依次相加，共 ' + T.best + ' 分钟。', '把每个安排对应到它的工时：先后做对应相加，同时做对应取较大值。先合并工序再算工时，与先算工时再合并，结果相同，所以这个对应是同态。', '只看工时推不回原来的安排：不同的安排可能用时一样。');
      return { ok, title: ok ? '安排和用时都对' : good ? '可以同时做的选对了，用时再算一次' : '再看一遍谁要等谁', formula: 'T = max(' + s.w + ', ' + s.d + ') + ' + s.a + ' + ' + s.t + ' = ' + T.best, notes };
    },
  };

  const MOTIFS = ['回纹', '缠枝纹', '团花'], WORKS = { ding: ['青铜器拓片', '100'], vase: ['青花瓷瓶', '010'], paper: ['剪纸', '001'], quilt: ['织锦被面', '101'], window: ['木雕花窗', '011'] };
  const names = code => MOTIFS.filter((_, i) => code[i] === '1'), or = (x, y) => [...x].map((v, i) => Math.max(v, y[i])).join(''), ALL = M.range(8).map(v => v.toString(2).padStart(3, '0'));
  const work = (id, label, value) => ({ id, label, value, hint: '藏品', options: Object.entries(WORKS).map(([k, v]) => [k, v[0]]) });
  L['heritage-basic'] = {
    controls: [work('x', '作品甲', 'quilt'), work('y', '作品乙', 'window')],
    view: (s, K) => [K.text('只记一件作品用了哪几种纹样。三位编码依次表示回纹、缠枝纹、团花，用了记 1，没用记 0。'), K.rows(['作品', '用到的纹样', '编码'], [s.x, s.y].map(k => [WORKS[k][0], join(names(WORKS[k][1])), WORKS[k][1]]), '两件作品')],
    ask: () => [{ id: 'code', prompt: '把两件作品的纹样合到一幅新设计里，新设计的编码是什么？', options: ALL.map(c => [c, c]) }],
    judge(s, a) {
      const x = WORKS[s.x][1], y = WORKS[s.y][1], want = or(x, y), ok = a.code === want, notes = [];
      if (!ok) { const i = [...want].findIndex((v, k) => v !== a.code[k]); notes.push('看第 ' + (i + 1) + ' 位（' + MOTIFS[i] + '）：' + (want[i] === '1' ? (x[i] === '1' && y[i] === '1' ? '两件都有，合起来当然还有，记 1。' : '有一件用了，合起来就有，记 1。') : '两件都没有，合起来也没有，记 0。')); }
      else notes.push('先合并纹样再编码：{ ' + join(names(want)) + ' } 记作 ' + want + '。', '先编码再合并：' + x + ' 与 ' + y + ' 每一位取较大的，也是 ' + want + '。两条路结果相同，编码保持了“合并”这个运算，是同态。', '三种纹样共有 8 种组合，正好对应 8 个编码，一一对应，所以还是同构：在编码上算完，能翻译回纹样。', '颜色和工艺没有编进去，就不能从编码里还原。编码之前要先决定哪些特征必须保留。');
      return { ok, title: ok ? '编码正确' : '有一位要再想', formula: 'c(甲∪乙) = max(c(甲), c(乙)) = ' + want.replace(/./g, ok ? '$&' : '?'), notes };
    },
  };

  const RULES = {
    union: { name: '有就保留（并集）', values: ['∅', '{甲}', '{乙}', '{甲, 乙}'], merge: (x, y) => { const u = new Set((x + y).match(/[甲乙]/g) || []); return u.size === 2 ? '{甲, 乙}' : u.size ? '{' + [...u][0] + '}' : '∅'; } },
    max: { name: '权重取较大的', values: [1, 2, 3, 4], merge: Math.max }, mean: { name: '权重取平均', values: [0, 2, 4], merge: (x, y) => (x + y) / 2 }, last: { name: '留下后收到的', values: [1, 2, 3], merge: (x, y) => y }, sum: { name: '权重相加', values: [1, 2, 3], merge: (x, y) => x + y },
  };
  L['heritage-extend'] = {
    controls: [{ id: 'm', label: '馆藏场景', hint: '同一张图谱', value: 'two', options: [['two', '两馆互传一次'], ['many', '多馆反复互传']] }],
    view: (s, K) => [K.text((s.m === 'two' ? '两个馆' : '几个馆') + '各有一份文物知识图谱，把自己的那份发给对方，对方收到后合并。消息可能先后颠倒，也可能重复收到。'), K.text('合并是图谱上的二元运算。要让各馆最后得到同一份图谱，这个运算必须经得起换次序、换分组和重复。')],
    ask: () => [{ id: 'rules', multi: true, prompt: '哪些合并规则能保证各馆最后一致？', options: Object.entries(RULES).map(([k, r]) => [k, r.name]) }],
    judge(s, a) {
      const bad = k => M.lawFails(RULES[k].values, RULES[k].merge), fine = Object.keys(RULES).filter(k => !Object.values(bad(k)).some(Boolean)), ok = same(a.rules, fine), notes = [];
      const explain = k => { const f = bad(k), n = RULES[k].name; return f.comm ? '“' + n + '”不满足交换律：先收 ' + f.comm[0] + ' 后收 ' + f.comm[1] + ' 得 ' + f.comm[2] + '，反过来得 ' + f.comm[3] + '。' : f.idem ? '“' + n + '”不满足幂等律：同一条权重 ' + f.idem[0] + ' 收到两次就成了 ' + f.idem[1] + '。' : '“' + n + '”不满足结合律：(' + f.assoc[0] + '∗' + f.assoc[1] + ')∗' + f.assoc[2] + '=' + f.assoc[3] + '，而 ' + f.assoc[0] + '∗(' + f.assoc[1] + '∗' + f.assoc[2] + ')=' + f.assoc[4] + '。'; };
      a.rules.filter(k => !fine.includes(k)).forEach(k => notes.push(explain(k)));
      fine.filter(k => !a.rules.includes(k)).forEach(k => notes.push('“' + RULES[k].name + '”换次序、换分组、重复收到都不改变结果，也可以用。'));
      if (ok) notes.push('并集和取较大都满足交换律、结合律、幂等律。先后颠倒靠交换律，分批合并靠结合律，重复收到靠幂等律。', ...Object.keys(RULES).filter(k => !fine.includes(k)).map(explain));
      return { ok, title: ok ? '两条规则都找对了' : '有的规则经不起检验', formula: 'x∗y = y∗x，(x∗y)∗z = x∗(y∗z)，x∗x = x', notes };
    },
  };
  if (typeof module === 'object' && module.exports) module.exports = { L, PATTERNS, PARTS, WORKS, RULES, totals, or };
})(typeof window === 'object' ? window : globalThis);
