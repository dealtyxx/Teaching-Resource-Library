/* 第 10 章（10.1、10.2、10.6、10.8）与 11.3 的小实验。置换 p∘q 先做 q 再做 p，左陪集 gH={g∘h}。 */
(function (root) {
  'use strict';
  const M = root.AlgebraMath || require('../../9代数系统/lib/algebra_math.js'), L = root.ALGEBRA_LABS = root.ALGEBRA_LABS || {};
  const set = xs => '{' + xs.join(', ') + '}', upto = (a, b) => M.range(b - a + 1).map(i => a + i);

  /* ---- 10.1 ---- */
  const SYSTEMS = { mul: ['乘法 mod n', M.mulMod, '×'], add: ['加法 mod n', M.addMod, '+'], nonzero: ['乘法 mod n，去掉 0', M.mulNonzero, '×'], units: ['乘法 mod n，只取与 n 互素的数', M.units, '×'], sub: ['减法 mod n', M.subMod, '−'], max: ['取两数中较大的', M.maxOn, 'max'] };
  L['group-axioms'] = {
    controls: [{ id: 'op', label: '运算', hint: '集合随之变化', value: 'mul', options: Object.entries(SYSTEMS).map(([k, v]) => [k, v[0]]) }, { id: 'n', label: '模数或范围 n', min: 2, max: 12, value: 6 }],
    view(s, K) { const G = SYSTEMS[s.op][1](s.n); return [K.text('集合是 ' + set(G.els) + '。行是左边的数，列是右边的数。'), K.cayley(G.els, G.op, { symbol: SYSTEMS[s.op][2], caption: SYSTEMS[s.op][0].replace('n', s.n) + ' 的运算表' })]; },
    ask: () => [{ id: 'v', prompt: '依次检查封闭、结合、单位元、逆元，结论是哪一个？', options: [['group', '四条都成立，是群'], ['closure', '运算不封闭'], ['assoc', '封闭，但不满足结合律'], ['identity', '封闭且结合，但没有单位元'], ['inverse', '有单位元，但有元素没有逆元']] }],
    judge(s, a) {
      const G = SYSTEMS[s.op][1](s.n), r = M.axioms(G), want = r.fail || 'group', ok = a.v === want, y = SYSTEMS[s.op][2], f = (p, q) => y === 'max' ? 'max(' + p + ',' + q + ')' : p + y + q, w = r.witness, notes = [];
      if (want === 'group') notes.push('表里的结果都在集合中；' + (y === '+' ? '模加法满足结合律' : y === '−' ? '模 ' + s.n + ' 时减法和加法的结果处处相同，所以也满足结合律' : y === 'max' ? '取较大的数满足结合律' : '模乘法满足结合律') + '；单位元是 ' + r.e + '；每个元素的逆元依次是 ' + G.els.map(x => x + '↔' + M.inverse(G, x, r.e)).join('，') + '。');
      if (want === 'closure') notes.push(f(w[0], w[1]) + ' 除以 ' + s.n + ' 余 ' + w[2] + '，而 ' + w[2] + ' 不在集合里。只要有一格跑出去，就不封闭。');
      if (want === 'assoc') notes.push('(' + f(w[0], w[1]) + ')' + y + w[2] + ' = ' + w[3] + '，而 ' + w[0] + y + '(' + f(w[1], w[2]) + ') = ' + w[4] + '，两边不同。');
      if (want === 'inverse') notes.push('单位元是 ' + r.e + '。' + w + ' 那一行里找不到 ' + r.e + '，所以 ' + w + ' 没有逆元。');
      if (!ok && a.v === 'closure') notes.push('每一格的结果都在集合里，所以运算是封闭的。');
      if (!ok && a.v === 'group' && want === 'inverse') notes.push('封闭、结合、有单位元，只能说明它是独异点。群还要求每一个元素都有逆元。');
      if (want === 'inverse' && s.op === 'mul') notes.push('把没有逆元的数去掉，只留下与 ' + s.n + ' 互素的数，再试一次。');
      return { ok, title: ok ? '判断正确' : '再对照运算表想一想', formula: G.name + (want === 'group' ? ' 是群' : want === 'closure' ? ' 不封闭' : want === 'assoc' ? ' 封闭，但不结合' : want === 'identity' ? ' 没有单位元' : ' 是独异点，不是群'), notes };
    },
  };

  const S = M.S3, REPS = { A: 'e', B: '(13)', C: '(23)' }, H2 = ['e', '(12)'], pick = (id, label, value) => ({ id, label, value, hint: 'S₃ 的元素', options: S.els.map(x => [x, x]) });
  const s3 = (K, o) => K.cayley(S.els, S.op, Object.assign({ symbol: '∘', caption: 'S₃ 的运算表：行∘列，先做列再做行' }, o));
  L['group-equation'] = {
    controls: [{ id: 'side', label: '方程', hint: 'x 在哪一边', value: 'left', options: [['left', 'a∘x = b'], ['right', 'x∘a = b']] }, pick('a', 'a', '(12)'), pick('b', 'b', '(123)')],
    view: (s, K) => [K.text('在三个点的全部置换组成的群 S₃ 里，解方程 ' + (s.side === 'left' ? s.a + '∘x = ' + s.b : 'x∘' + s.a + ' = ' + s.b) + '。p∘q 表示先做 q 再做 p。'), s3(K)],
    ask: () => [{ id: 'x', prompt: 'x 是哪一个？', options: S.els.map(x => [x, x]) }],
    judge(s, a) {
      const inv = M.inverse(S, s.a, 'e'), left = S.op(inv, s.b), right = S.op(s.b, inv), want = s.side === 'left' ? left : right, other = s.side === 'left' ? right : left, ok = a.x === want, notes = [];
      if (!ok) { const got = s.side === 'left' ? S.op(s.a, a.x) : S.op(a.x, s.a); notes.push('代回去：' + (s.side === 'left' ? s.a + '∘' + a.x : a.x + '∘' + s.a) + ' = ' + got + '，不是 ' + s.b + '。'); if (a.x === other) notes.push('逆元乘到另一边去了。a 在哪一边，就在哪一边用 a 的逆元消去它。'); }
      notes.push(s.a + ' 的逆元是 ' + inv + '。两边都在' + (s.side === 'left' ? '左' : '右') + '边用它运算一次，左端剩下 x，得 x = ' + (s.side === 'left' ? inv + '∘' + s.b : s.b + '∘' + inv) + ' = ' + want + '。', '运算表的每一行、每一列里每个元素恰好出现一次，所以解只有一个，消去律也因此成立。', left === right ? '这里两个方程的解相同。换一组 a、b，可以看到它们不同。' : '另一个方程的解是 ' + other + '。群不一定交换，x 在左在右不能混用。');
      return { ok, title: ok ? '解对了' : '代回去不成立', formula: s.side === 'left' ? 'x = a⁻¹∘b' : 'x = b∘a⁻¹', notes };
    },
    reveal: (s, a, K) => { const inv = M.inverse(S, s.a, 'e'), x = s.side === 'left' ? S.op(inv, s.b) : S.op(s.b, inv); return s3(K, { caption: '方程的解在运算表中的位置', mark: (p, q) => (s.side === 'left' ? p === s.a && q === x : p === x && q === s.a) ? '这一格等于 ' + s.b : '' }); },
  };

  /* ---- 10.2 ---- */
  const GROUPS = { z6: M.addMod(6), z8: M.addMod(8), z12: M.addMod(12), u8: M.units(8), k4: M.K4, s3: M.S3 };
  L['subgroup-test'] = {
    controls: [{ id: 'g', label: '群', hint: '从中选一个子集', value: 'z12', options: Object.entries(GROUPS).map(([k, G]) => [k, G.name]) }],
    view: (s, K) => [K.text('从群 ' + GROUPS[s.g].name + ' 里选出一个子集 H，再判断它是不是子群。元素个数能整除群的阶还不够，要看运算。')],
    ask: s => [{ id: 'H', multi: true, prompt: 'H 里放哪些元素？', options: GROUPS[s.g].els.map(x => [x, String(x)]) }, { id: 'yes', prompt: '这个 H 是子群吗？', options: [[true, '是子群'], [false, '不是子群']] }],
    judge(s, a) {
      const G = GROUPS[s.g], H = G.els.filter(x => a.H.includes(x)), t = M.subsetTest(G, H), ok = a.yes === t.ok, e = t.e, notes = [], sign = s.g === 's3' ? '∘' : s.g === 'k4' ? '∗' : s.g === 'u8' ? '×' : '+';
      if (!t.nonempty) notes.push('H 是空集。子群至少要有单位元 ' + e + '。');
      else {
        notes.push(t.closure ? '封闭：不成立。' + t.closure[0] + sign + t.closure[1] + ' = ' + t.closure[2] + '，跑到了 H 外面。' : '封闭：成立，H 中任意两个元素（包括自己和自己）运算的结果都在 H 里。');
        notes.push(t.identity ? '单位元：' + e + ' 在 H 里。' : '单位元：' + e + ' 不在 H 里。'); notes.push(t.inverse ? '逆元：' + t.inverse[0] + ' 的逆元是 ' + t.inverse[1] + '，不在 H 里。' : '逆元：H 中每个元素的逆元都在 H 里。');
        if (t.ok) notes.push('三条都成立，H 是子群。这个群是有限的，其实只要查到 H 非空并且封闭就够了（定理 10.1.5）：反复运算一个元素，迟早回到单位元，前一步就是它的逆元。');
        else { const K2 = M.generated(G, H); notes.push((G.els.length % H.length === 0 ? H.length + ' 整除 ' + G.els.length + '，但这只是必要条件。' : H.length + ' 不整除 ' + G.els.length + '，由拉格朗日定理也能看出它不是子群。') + '把缺的元素补齐，包含 H 的最小子群是 ' + set(K2) + '。'); }
      }
      return { ok, title: ok ? '判断正确' : t.ok ? '其实它是子群' : '它不是子群', formula: 'H = ' + set(H) + (t.ok ? ' ≤ ' : ' 不是子群，G = ') + G.name, notes };
    },
    reveal(s, a, K) { const G = GROUPS[s.g], H = G.els.filter(x => a.H.includes(x)); return H.length ? K.cayley(H, G.op, { caption: 'H 的运算表，粗框是跑到 H 外面的结果', symbol: '∗', mark: (x, y) => H.includes(G.op(x, y)) ? '' : '不在 H 里' }) : null; },
  };

  L['discrete-log'] = {
    controls: [{ id: 'p', label: '素数 p', hint: '模 p 乘法', value: '11', options: ['11', '13', '17', '19', '23'].map(p => [p, p]) }, { id: 'g', label: '底数 g', min: 2, max: 10, value: 2 }, { id: 'y', label: '目标 y', min: 2, max: 10, value: 7 }, { id: 'k', label: '已经试到第几步', min: 0, max: 22, value: 3 }],
    view: (s, K) => { const ps = M.powers(s.g, +s.p); return [K.text('从 1 出发反复乘 ' + s.g + '，每次除以 ' + s.p + ' 取余数。要找 x，使 ' + s.g + ' 的 x 次方等于 ' + s.y + '。拖动“已经试到第几步”，一步一步往后看。'), K.rows(['第几步', ...ps.slice(0, Math.max(1, s.k)).map((_, i) => i + 1)], [['得到', ...ps.slice(0, Math.max(1, s.k)).map((v, i) => s.k ? v : '？')]], ps.length <= s.k ? '第 ' + ps.length + ' 步回到 1，以后开始重复' : '已经算出的幂')]; },
    ask: s => [{ id: 'x', prompt: 'x 是几？', options: [...upto(1, +s.p - 1).map(x => [x, String(x)]), [0, '没有这样的 x']] }],
    judge(s, a) {
      const p = +s.p, x = M.discreteLog(s.g, s.y, p), n = M.powers(s.g, p).length, ok = a.x === 0 ? x === null : M.pow(s.g, a.x, p) === s.y, notes = [];
      if (!ok && a.x) notes.push(s.g + ' 的 ' + a.x + ' 次方除以 ' + p + ' 余 ' + M.pow(s.g, a.x, p) + '，不是 ' + s.y + '。'); if (!ok && !a.x) notes.push('有的。走到第 ' + x + ' 步就得到 ' + s.y + '。');
      notes.push(x === null ? s.g + ' 的阶是 ' + n + '，只能走到 ' + n + ' 个数：' + set(M.powers(s.g, p)) + '。' + s.y + ' 不在里面，因为 ' + s.g + ' 不是生成元。' : s.g + ' 的阶是 ' + n + (n === p - 1 ? '，等于群的阶，它是生成元，每个 y 都能找到 x。' : '，小于群的阶 ' + (p - 1) + '，它不是生成元，有的 y 找不到 x。'));
      notes.push('由 x 算 y，反复平方只要很少几次乘法；由 y 找 x，这里只能一步一步试，最多要试 ' + n + ' 步。素数有几百位时就试不完，这叫离散对数问题，是循环群用于密码的依据。');
      return { ok, title: ok ? '找对了' : '再试', formula: x === null ? s.y + ' ∉ ⟨' + s.g + '⟩' : s.g + '^' + (ok && a.x ? a.x : x) + ' mod ' + p + ' = ' + s.y, notes };
    },
  };

  L['dh'] = {
    controls: [{ id: 'p', label: '公开的素数 p', hint: '两人都知道', value: '23', options: [['23', '23，生成元 g = 5'], ['47', '47，生成元 g = 5'], ['97', '97，生成元 g = 5']] }, { id: 'a', label: '甲的秘密指数 a', min: 2, max: 12, value: 4 }, { id: 'b', label: '乙的秘密指数 b', min: 2, max: 12, value: 7 }],
    view: (s, K) => { const p = +s.p; return [K.text('甲、乙在公开的线路上商定一个密钥。两人各自留一个秘密指数，只把算出的幂发给对方。'), K.rows(['谁', '自己留着', '公开发出'], [['甲', 'a = ' + s.a, 'A = 5^' + s.a + ' mod ' + p + ' = ' + M.pow(5, s.a, p)], ['乙', 'b = ' + s.b, 'B = 5^' + s.b + ' mod ' + p + ' = ' + M.pow(5, s.b, p)]], '各算各的')]; },
    ask: s => { const p = +s.p, A = M.pow(5, s.a, p), B = M.pow(5, s.b, p), opts = [M.pow(B, s.a, p), A * B % p, (A + B) % p, A, B]; return [{ id: 'k', prompt: '两人各自能算出的共同密钥是多少？', options: [...new Set(opts)].sort((x, y) => x - y).map(v => [v, String(v)]) }]; },
    judge(s, a) {
      const p = +s.p, A = M.pow(5, s.a, p), B = M.pow(5, s.b, p), k = M.pow(B, s.a, p), ok = a.k === k, notes = [];
      if (!ok) notes.push(a.k === A * B % p ? 'A·B 等于 5^(a+b)，窃听的人看到 A 和 B 也能算出它，不能当密钥。' : a.k === (A + B) % p ? '把两个公开的数相加，谁都会，不能当密钥。' : '这个数已经公开发出去了，不能当密钥。');
      notes.push('甲收到 B，算 B^a = ' + B + '^' + s.a + ' mod ' + p + ' = ' + k + '。乙收到 A，算 A^b = ' + A + '^' + s.b + ' mod ' + p + ' = ' + M.pow(A, s.b, p) + '。两人都得到 5^(ab)，因为 ab = ba。', '窃听的人只看到 ' + p + '、5、' + A + '、' + B + '。要得到密钥，得先由 A 反求 a，这就是离散对数问题。', '这里的 p 很小，最多试 ' + (p - 1) + ' 次就能找到 a，只能用来看清道理。实际使用的素数有几百位。');
      return { ok, title: ok ? '就是它' : '这个数窃听的人也能得到', formula: 'K = B^a = A^b = g^(ab) mod ' + p + ' = ' + k, notes };
    },
  };

  /* ---- 10.6 ---- */
  const CASES = { s3a: ['S₃ 中的 {e, (123), (132)}', M.S3, ['e', '(123)', '(132)']], s3b: ['S₃ 中的 {e, (12)}', M.S3, ['e', '(12)']], z6: ['Z₆ 中的 {0, 3}', M.addMod(6), [0, 3]],
    d4c: ['D₄ 中的 {e, (13)(24)}', M.D4, ['e', '(13)(24)']], d4r: ['D₄ 中的 {e, (13)}', M.D4, ['e', '(13)']], d4k: ['D₄ 中的 {e, (13), (24), (13)(24)}', M.D4, ['e', '(13)(24)', '(13)', '(24)']] };
  L['normal-check'] = {
    controls: [{ id: 'c', label: '子群 H', hint: '在哪个群里', value: 's3b', options: Object.entries(CASES).map(([k, v]) => [k, v[0]]) }],
    view: (s, K) => [K.text('H 是 ' + CASES[s.c][0] + '。对群里每个 g，左陪集 gH 是先做 H 里的元素再做 g，右陪集 Hg 次序相反。'), K.cayley(CASES[s.c][1].els, CASES[s.c][1].op, { symbol: '∘', caption: CASES[s.c][1].name + ' 的运算表：行∘列' })],
    ask: () => [{ id: 'v', prompt: 'H 是正规子群吗？也就是对每个 g，gH 与 Hg 都相同吗？', options: [[true, '是正规子群'], [false, '不是正规子群']] }],
    judge(s, a) {
      const [name, G, H] = CASES[s.c], bad = M.normalFail(G, H), ok = a.v === !bad, e = M.identity(G), index = G.els.length / H.length, abel = !M.commFail(G), notes = [];
      if (bad) notes.push('取 g = ' + bad.g + '：gH = ' + set(M.leftCoset(G, bad.g, H)) + '，Hg = ' + set(M.rightCoset(G, H, bad.g)) + '，两者不同。', '也可以看共轭：' + bad.g + '∘' + bad.h + '∘' + M.inverse(G, bad.g, e) + ' = ' + bad.x + '，离开了 H。', 'H 本身是交换群也没有用，正规要看它和整个群的关系。');
      else notes.push('下面的表里每一行的左陪集与右陪集都相同。', abel ? '这个群是交换群，左右次序无所谓，所以它的每个子群都正规。' : index === 2 ? 'H 占了整个群的一半，陪集只有 H 和剩下的一半，左右当然相同。' : '对每个 g 和 H 中的 h，g∘h∘g⁻¹ 都还在 H 里。', 'H 共有 ' + index + ' 个陪集。因为正规，这些陪集可以当作元素来运算，得到商群。');
      return { ok, title: ok ? '判断正确' : bad ? '有一个 g 使两边不同' : '每个 g 两边都相同', formula: bad ? 'gH ≠ Hg（g = ' + bad.g + '）' : 'gH = Hg 对每个 g 成立', notes };
    },
    reveal: (s, a, K) => { const [, G, H] = CASES[s.c]; return K.rows(['g', '左陪集 gH', '右陪集 Hg', '相同吗'], G.els.map(g => { const l = set(M.leftCoset(G, g, H)), r = set(M.rightCoset(G, H, g)); return { hot: l !== r, cells: [String(g), l, r, l === r ? '相同' : '不同'] }; }), '逐个 g 比较左右陪集'); },
  };

  const ds = n => upto(2, n - 1).filter(d => n % d === 0), pairs = [8, 9, 12].flatMap(n => ds(n).map(d => [n + '/' + d, n, d]));
  L['quotient'] = {
    controls: [{ id: 'q', label: '商群', hint: '群和正规子群', value: '12/4', options: pairs.map(([k, n, d]) => [k, 'Z' + M.sub(n) + ' / ⟨' + d + '⟩']) }, { id: 'a', label: '代表元 a', min: 0, max: 11, value: 7 }, { id: 'b', label: '代表元 b', min: 0, max: 11, value: 2 }],
    view(s, K) { const [n, d] = s.q.split('/').map(Number), G = M.addMod(n), H = M.generated(G, [d]); return [K.text('H = ⟨' + d + '⟩ = ' + set(H) + '。Z' + M.sub(n) + ' 是交换群，H 正规，可以把每个陪集看成一个元素。'), K.text('计算 (' + s.a % n + '+H) + (' + s.b % n + '+H)。' + (s.a >= n || s.b >= n ? '代表元已经除以 ' + n + ' 取余数。' : ''))]; },
    ask(s) { const [n, d] = s.q.split('/').map(Number), G = M.addMod(n), H = M.generated(G, [d]); return [{ id: 'sum', prompt: '和是哪一个陪集？', options: M.cosets(G, H).map((c, i) => [i, set(c)]) }, { id: 'size', prompt: '商群有几个元素？', options: [...new Set([d, H.length, n])].sort((x, y) => x - y).map(x => [x, x + ' 个']) }]; },
    judge(s, a) {
      const [n, d] = s.q.split('/').map(Number), G = M.addMod(n), H = M.generated(G, [d]), x = s.a % n, y = s.b % n, cs = M.cosets(G, H), want = cs.findIndex(c => c.includes((x + y) % n)), good = a.sum === want, ok = good && a.size === d, x2 = (x + d) % n, y2 = (y + n - d) % n, notes = [];
      notes.push(x + ' + ' + y + ' 除以 ' + n + ' 余 ' + (x + y) % n + '，它所在的陪集是 ' + set(cs[want]) + '。', '换代表元试试：' + x2 + ' 与 ' + x + ' 同在一个陪集，' + y2 + ' 与 ' + y + ' 同在一个陪集，' + x2 + ' + ' + y2 + ' 除以 ' + n + ' 余 ' + (x2 + y2) % n + '，仍在同一个陪集里。结果与选哪个代表元无关，这就是正规性保证的。');
      if (a.size !== d) notes.push('商群的元素是陪集，不是原来的数。' + n + ' 个数每 ' + H.length + ' 个一组，共 ' + d + ' 个陪集。');
      notes.push('每个陪集只记除以 ' + d + ' 的余数，商群和 Z' + M.sub(d) + ' 的运算表一样，两者同构。');
      return { ok, title: ok ? '两问都对' : good ? '和算对了，再数一数元素' : '再找一找和在哪个陪集', formula: '(' + x + '+H) + (' + y + '+H) = ' + (x + y) % n + '+H，|G/H| = ' + n + '/' + H.length + ' = ' + d, notes };
    },
    reveal: (s, a, K) => { const [, d] = s.q.split('/').map(Number); return K.cayley(M.range(d), (x, y) => (x + y) % d, { symbol: '+', label: x => x + '+H', caption: '商群的运算表' }); },
  };

  /* ---- 10.8 ---- */
  const letterOf = c => Object.keys(REPS).find(k => M.leftCoset(S, REPS[k], H2).includes(c));
  const coset = k => (k === 'A' ? 'H' : REPS[k] + 'H') + ' = ' + set(M.leftCoset(S, REPS[k], H2));
  L['coset-code'] = {
    controls: [{ id: 'm', label: '你的任务', hint: '发信或收信', value: 'send', options: [['send', '发信：把字母变成置换'], ['receive', '收信：从置换读出字母']] }, { id: 'k', label: '发信的字母', hint: '发信时用', value: 'B', options: ['A', 'B', 'C'].map(x => [x, x]) }, { id: 'h', label: '在 H 中随意取', hint: '发信时用', value: '(12)', options: H2.map(x => [x, x]) }, { id: 'c', label: '收到的置换', hint: '收信时用', value: '(132)', options: S.els.map(x => [x, x]) }],
    view: (s, K) => [K.text('H = {e, (12)}。字母 A、B、C 各对应一个左陪集：A 是 H，B 是 (13)H，C 是 (23)H。发信的人在对应的陪集里随意取一个元素 g∘h 发出去。'), K.text(s.m === 'send' ? '现在发字母 ' + s.k + '，代表元 g = ' + REPS[s.k] + '，取 h = ' + s.h + '。' : '现在收到 ' + s.c + '，要读出字母。'), s3(K)],
    ask: s => s.m === 'send' ? [{ id: 'c', prompt: '发出去的置换 g∘h 是哪一个？', options: S.els.map(x => [x, x]) }] : [{ id: 'k', prompt: '它是哪个字母？', options: ['A', 'B', 'C'].map(x => [x, x]) }],
    judge(s, a) {
      if (s.m === 'send') {
        const g = REPS[s.k], want = S.op(g, s.h), ok = a.c === want, notes = [];
        if (!ok && a.c === S.op(s.h, g)) notes.push(a.c + ' 是 h∘g，先做了 g 再做 h。左陪集 gH 里的元素是 g∘h，先做 h。'); else if (!ok) notes.push('在运算表里找 ' + g + ' 那一行、' + s.h + ' 那一列。');
        notes.push(g + '∘' + s.h + ' = ' + want + '，它在 ' + coset(s.k) + ' 里。', 'h 换成 H 里的另一个元素，会发出另一个置换，但仍在同一个陪集里，收信的人照样读得出来。');
        return { ok, title: ok ? '发对了' : '不是这一个', formula: 'c = g∘h = ' + g + '∘' + s.h + ' = ' + want, notes };
      }
      const want = letterOf(s.c), ok = a.k === want, g = REPS[want], h = H2.find(x => S.op(g, x) === s.c), notes = [];
      if (!ok) notes.push(coset(a.k) + '，里面没有 ' + s.c + '。');
      notes.push(s.c + ' = ' + g + '∘' + h + '，在 ' + coset(want) + ' 里，所以是 ' + want + '。', '三个陪集互不相交，合起来正好是 S₃ 的六个元素，所以每个置换只对应一个字母。六个元素分成三块，每块两个，6 = 2×3，正是拉格朗日定理说的。', '这只是说明陪集怎样分块。分块方式是公开的，谁都能读出消息，不能当作保密的方法。');
      return { ok, title: ok ? '读对了' : '再找它在哪个陪集', formula: s.c + ' ∈ ' + (want === 'A' ? 'H' : g + 'H') + '，读作 ' + want, notes };
    },
    reveal: (s, a, K) => [K.rows(['字母', '左陪集', '元素'], Object.keys(REPS).map(k => [k, k === 'A' ? 'H' : REPS[k] + 'H', M.leftCoset(S, REPS[k], H2).join('，')]), '三个左陪集')],
  };

  const TEXT = '01101100', KEY = '10110010', ORDINAL = '第一位 第二位 第三位 第四位 第五位 第六位 第七位 第八位'.split(' ');
  const flip = (b, i) => [...b].map((x, k) => k === i ? String(1 - x) : x).join(''), spread = s => { const box = s.box === 'yes', x = M.encryptRounds(TEXT, KEY, s.r, box), y = M.encryptRounds(flip(TEXT, +s.i), KEY, s.r, box); return { x, y, n: M.differ(x[s.r], y[s.r]) }; };
  L['spn'] = {
    controls: [{ id: 'box', label: '每一轮做什么', hint: '都先与密钥异或', value: 'no', options: [['no', '只换位置（置换）'], ['yes', '先查表代换，再换位置']] }, { id: 'r', label: '轮数', min: 1, max: 4, value: 3 }, { id: 'i', label: '改动明文的哪一位', hint: '只改一位', value: '0', options: ORDINAL.map((x, i) => [String(i), x]) }],
    view: (s, K) => [K.text('把 8 位明文加密 ' + s.r + ' 轮。分别加密原来的明文和只改了一位的明文，比较两份密文。'), K.rows(['明文', '八位'], [['原来', TEXT], ['改一位', flip(TEXT, +s.i)]], '两份明文')],
    ask: () => [{ id: 'n', prompt: '两份密文会有几位不同？', options: [['one', '恰好 1 位'], ['more', '2 位或更多']] }],
    judge(s, a) {
      const { n } = spread(s), want = n === 1 ? 'one' : 'more', ok = a.n === want, notes = ['加密 ' + s.r + ' 轮以后，两份密文有 ' + n + ' 位不同。'];
      let p = '12345678'; const step = M.SHUFFLE.map(v => v + 1).join(''); for (let i = 0; i < s.r; i++) p = M.composePerm(step, p);
      if (s.box === 'no') notes.push('异或同一个密钥不改变两份数据的差别，换位置只是把这一位搬到别处。几轮换位置接连做，是置换的复合，仍然是一个置换：' + M.cycles(p) + '。', '所以只换位置，做多少轮都只有一位不同。攻击者改一位、看一位，就能摸清位置的对应。');
      else notes.push('查表代换把四位一组的数据换成另一组四位。改动其中一位，查出来的四位里至少变两位；换位置再把它们分到不同的组，下一轮继续扩散。', ...(n === 1 ? ['这一次轮数少、分组小，改变的几位在后面的轮中又互相抵消，最后恰好只剩 1 位不同。换一位或换一个轮数再看。所以扩散要靠足够多的轮数，不能只看一次结果。'] : []), '现代分组密码就是这样交替使用代换和置换。这里只有 8 位、4 轮，用来看清道理，不能用于保密。');
      return { ok, title: ok ? '判断正确' : '和计算结果不同', formula: s.box === 'no' ? '置换∘置换 = 一个置换' : n === 1 ? '这一次只剩 1 位不同' : '代换 + 置换，逐轮扩散', notes };
    },
    reveal: (s, a, K) => { const { x, y } = spread(s); return K.rows(['轮', '原来的明文', '改一位的明文', '不同的位数'], x.map((v, i) => [i ? '第 ' + i + ' 轮后' : '明文', v, y[i], String(M.differ(v, y[i]))]), '逐轮比较'); },
  };

  /* ---- 11.3 ---- */
  L['ring-map'] = {
    controls: [{ id: 'n', label: '源环 Zₙ 的 n', min: 2, max: 12, value: 6 }, { id: 'm', label: '目标环 Zₘ 的 m', min: 2, max: 12, value: 6 }, { id: 'k', label: '系数 k', min: 0, max: 11, value: 2 }],
    view: (s, K) => [K.text('映射 f：Z' + M.sub(s.n) + ' → Z' + M.sub(s.m) + '，f(x) = ' + s.k + 'x 除以 ' + s.m + ' 的余数。'), K.rows(['x', ...M.range(s.n)], [['f(x)', ...M.ringMap(s.n, s.m, s.k).f]], '每个元素的像')],
    ask: () => [{ id: 'keep', multi: true, prompt: '哪些等式对所有的 a、b 都成立？', options: [['add', 'f(a+b) = f(a)+f(b)'], ['mul', 'f(a·b) = f(a)·f(b)'], ['one', 'f(1) = 1']] }],
    judge(s, a) {
      const r = M.ringMap(s.n, s.m, s.k), keep = [['add', !r.add], ['mul', !r.mul], ['one', r.one]].filter(x => x[1]).map(x => x[0]), ok = keep.length === a.keep.length && keep.every(x => a.keep.includes(x)), notes = [];
      notes.push(r.add ? '加法不保持：f(' + r.add[0] + '+' + r.add[1] + ') = f(' + (r.add[0] + r.add[1]) % s.n + ') = ' + r.add[2] + '，而 f(' + r.add[0] + ')+f(' + r.add[1] + ') = ' + r.add[3] + '。' : '加法保持，对每一对 a、b 都成立。');
      notes.push(r.mul ? '乘法不保持：f(' + r.mul[0] + '·' + r.mul[1] + ') = f(' + r.mul[0] * r.mul[1] % s.n + ') = ' + r.mul[2] + '，而 f(' + r.mul[0] + ')·f(' + r.mul[1] + ') = ' + r.mul[3] + '。' : '乘法保持，对每一对 a、b 都成立。');
      notes.push(r.one ? 'f(1) = 1 成立。' : 'f(1) = ' + r.f[1 % s.n] + '，不等于 1。');
      notes.push(!r.add && !r.mul ? (r.one ? '加法、乘法、1 都保持，是环同态。' : '加法和乘法都保持，但没有把 1 对应到 1。教材对含幺环还要求 f(1)=1，所以按教材它不是环同态。') : !r.add ? '只保持加法，它是加法群的同态，不是环同态。两种运算要分别检查。' : '加法不保持，不是环同态。');
      return { ok, title: ok ? '都判断对了' : '有的等式要再算', formula: 'f(x) = ' + s.k + 'x mod ' + s.m, notes };
    },
  };
  L['crt'] = {
    controls: [{ id: 'a', label: '第一个模 m', min: 2, max: 6, value: 3 }, { id: 'b', label: '第二个模 n', min: 2, max: 6, value: 4 }, { id: 'r', label: '除以 m 的余数', min: 0, max: 5, value: 2 }, { id: 's', label: '除以 n 的余数', min: 0, max: 5, value: 1 }],
    view: (s, K) => [K.text('把 Z' + M.sub(s.a * s.b) + ' 里的每个 x 对应到一对余数（x 除以 ' + s.a + ' 的余数，x 除以 ' + s.b + ' 的余数）。加、减、乘都可以在余数上分别做，所以这是环同态。'), K.text('现在要找余数是（' + s.r % s.a + '，' + s.s % s.b + '）的 x。' + (s.r >= s.a || s.s >= s.b ? '余数已经化到允许的范围内。' : ''))],
    ask: s => [{ id: 'n', prompt: '在 0 到 ' + (s.a * s.b - 1) + ' 里有几个这样的 x？', options: [['0', '没有'], ['1', '恰好一个'], ['2', '不止一个']] }],
    judge(s, a) {
      const r = s.r % s.a, t = s.s % s.b, xs = M.remainders(s.a, s.b, r, t), want = String(Math.min(2, xs.length)), ok = a.n === want, g = M.gcd(s.a, s.b);
      return { ok, title: ok ? '判断正确' : '逐个数一数', formula: xs.length ? 'x = ' + xs.join('，') : '没有满足条件的 x', notes: [xs.length ? '逐个检查 0 到 ' + (s.a * s.b - 1) + '，满足条件的是 ' + xs.join('、') + '。' : '逐个检查 0 到 ' + (s.a * s.b - 1) + '，没有一个满足。两个余数除以 ' + g + ' 的结果互相矛盾。',
        g === 1 ? s.a + ' 和 ' + s.b + ' 互素，' + s.a * s.b + ' 对余数和 ' + s.a * s.b + ' 个 x 一一对应，每一对恰好有一个 x。这就是中国剩余定理，对应是环同构：Z' + M.sub(s.a * s.b) + ' ≅ Z' + M.sub(s.a) + '×Z' + M.sub(s.b) + '。' : s.a + ' 和 ' + s.b + ' 有公因数 ' + g + '，有的余数对没有 x，有的有 ' + g + ' 个。对应仍是环同态，但不是一一对应，不是同构。', '互素时，大模数里的加法和乘法可以拆到两个小模数里分别算，再合起来，什么也不会丢。'] };
    },
    reveal: (s, a, K) => K.rows(['除以 ' + s.a + ' ＼ 除以 ' + s.b, ...M.range(s.b)], M.range(s.a).map(r => [String(r), ...M.range(s.b).map(t => M.remainders(s.a, s.b, r, t).join('，') || '—')]), '每一对余数对应的 x'),
  };
  if (typeof module === 'object' && module.exports) module.exports = { L, spread, letterOf, GROUPS, CASES };
})(typeof window === 'object' ? window : globalThis);
